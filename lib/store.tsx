"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createClient } from "./supabase/client";
import type { Block, Course, FocusSession, Habit, HabitLog, Link, Note, Part, Profile, Project, Space, SpaceView, Study, Task } from "./types";
import { daysBetween, shiftDay } from "./repeat";
import { addDays, dayKey, newId, startOf } from "./util";

type Rows = { tasks: Task[]; notes: Note[]; links: Link[]; habits: Habit[]; projects: Project[]; studies: Study[]; subjects: Course[]; course_blocks: Block[]; course_parts: Part[]; logs: HabitLog[]; sessions: FocusSession[]; /** minutes, ever */ focusTotal: number };
type Data = Rows & { profile: Profile };
type ListName = "tasks" | "notes" | "links" | "habits" | "projects" | "studies" | "subjects" | "course_blocks" | "course_parts";
/** Lists that save while you type. */
type PageList = "notes" | "projects";
type Page = Note | Project;
type Row<L extends ListName> = Rows[L][number];
type SaveState = "saved" | "saving" | "error";

/** Same content, whatever order the database returns the fields in. */
const stable = (v: unknown): string =>
  Array.isArray(v) ? `[${v.map(stable)}]`
    : v && typeof v === "object" ? `{${Object.entries(v).filter(([, x]) => x !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => `${k}:${stable(x)}`)}}`
    : JSON.stringify(v) ?? "null";

const PROFILE_COLS = "user_id,name,focus_min,short_min,long_min,grade_max,grade_pass,sound,appearance,timer,treasures";

function useAtriaStore(userId: string, email: string, signupName: string) {
  const db = useMemo(() => createClient(), []);
  const [data, setData] = useState<Data | null>(null);
  const [loadError, setLoadError] = useState("");
  const [toast, setToast] = useState("");
  const [today, setToday] = useState(() => dayKey(new Date()));
  const [space, setSpaceState] = useState<SpaceView>("all");
  const [saveState, setSaveState] = useState<SaveState>("saved");

  const dataRef = useRef<Data | null>(null);
  dataRef.current = data;
  const patch = useCallback((fn: (d: Data) => Data) => {
    if (!dataRef.current) return;
    dataRef.current = fn(dataRef.current);
    setData(dataRef.current);
  }, []);

  /* ---------- writing: one at a time, in order ---------- */
  const chain = useRef<Promise<unknown>>(Promise.resolve());
  const writes = useRef({ started: 0, pending: 0 });
  const enqueue = useCallback(<T,>(job: () => Promise<T>): Promise<T> => {
    writes.current.started++;
    writes.current.pending++;
    const run = chain.current.then(job).finally(() => { writes.current.pending--; });
    chain.current = run.catch(() => {});
    return run;
  }, []);

  /** Shows the change right away, saves it, and puts it back if saving fails. */
  const save = useCallback(async (
    apply: (d: Data) => Data, undo: (d: Data) => Data,
    job: () => PromiseLike<{ error: { message: string } | null }>,
  ) => {
    patch(apply);
    try {
      const { error } = await enqueue(async () => await job());
      if (error) throw error;
      return true;
    } catch (e) {
      console.error(e);
      patch(undo);
      setToast("That didn't save. Check your connection and try again.");
      return false;
    }
  }, [enqueue, patch]);

  /* ---------- notes and projects: saved as you type, kept if the connection drops ---------- */
  const dirty = useRef(new Map<string, { list: PageList; changes: Partial<Page> }>());
  const flushTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const getPage = (list: PageList, id: string) => (dataRef.current?.[list] as Page[] | undefined)?.find((p) => p.id === id);
  const mapPages = useCallback((list: PageList, fn: (p: Page) => Page[]) =>
    patch((d) => ({ ...d, [list]: (d[list] as Page[]).flatMap(fn) })), [patch]);

  const flushPages = useCallback(() => {
    clearTimeout(flushTimer.current);
    if (!dirty.current.size) return;
    setSaveState("saving");
    void enqueue(async () => {
      let failed = false;
      for (const [id, job] of [...dirty.current]) {
        const { list, changes } = job;
        const page = getPage(list, id);
        if (!page) { dirty.current.delete(id); continue; }
        const setVersion = (version: number) => mapPages(list, (p) => [p.id === id ? { ...p, version } : p]);
        try {
          if (page.version === 0) {
            // Brand new, not in the database yet.
            const res = await db.from(list).upsert({ ...page, version: 1 }, { onConflict: "id" });
            if (res.error) throw res.error;
            setVersion(1);
          } else {
            const version = page.version + 1;
            const res = await db.from(list)
              .update({ ...changes, version, updated_at: page.updated_at })
              .eq("id", id).eq("version", page.version).select("version");
            if (res.error) throw res.error;
            if (res.data.length) setVersion(version);
            else if ((await resolveConflict(list, page, changes)) === "retry") continue;
          }
          // Only clear it if nothing new was typed while saving.
          if (dirty.current.get(id) === job) dirty.current.delete(id);
        } catch (e) {
          console.error(e);
          failed = true;
        }
      }
      setSaveState(failed ? "error" : dirty.current.size ? "saving" : "saved");
      if (!failed && dirty.current.size) {
        clearTimeout(flushTimer.current);
        flushTimer.current = setTimeout(flushPages, 700);
      }
    });

    /** Another device changed this page first. Never throw away what was written here. */
    async function resolveConflict(list: PageList, page: Page, changes: Partial<Page>) {
      const remote = await db.from(list).select("*").eq("id", page.id).maybeSingle();
      if (remote.error) throw remote.error;
      const theirs = remote.data as Page | null;
      const written = "title" in changes || "body" in changes || "doc" in changes;
      if (theirs && !written) {
        // Only the star, space, status or deadline changed here: take their text and try again.
        mapPages(list, (p) => [p.id === page.id ? ({ ...theirs, ...dirty.current.get(page.id)?.changes } as Page) : p]);
        return "retry";
      }
      if (!theirs || theirs.title !== page.title || theirs.body !== page.body || stable(theirs.doc) !== stable(page.doc)) {
        const mine = getPage(list, page.id) ?? page;
        const copy = { ...mine, id: newId(), version: 0, title: theirs ? `${mine.title || "Untitled"} (other version)`.slice(0, 300) : mine.title };
        patch((d) => ({ ...d, [list]: [...d[list], copy] }));
        dirty.current.set(copy.id, { list, changes: {} });
        setToast(theirs
          ? "This page was also changed on another device, so both versions were kept."
          : "This page was deleted on another device. What you wrote was kept as a new one.");
      }
      mapPages(list, (p) => (p.id !== page.id ? [p] : theirs ? [theirs] : []));
      dirty.current.delete(page.id);
      return "done";
    }
  }, [db, enqueue, mapPages, patch]);

  const editPage = useCallback((list: PageList, id: string, changes: Partial<Note> | Partial<Project>) => {
    mapPages(list, (p) => [p.id === id ? ({ ...p, ...changes, updated_at: new Date().toISOString() } as Page) : p]);
    dirty.current.set(id, { list, changes: { ...dirty.current.get(id)?.changes, ...changes } as Partial<Page> });
    setSaveState("saving");
    clearTimeout(flushTimer.current);
    flushTimer.current = setTimeout(flushPages, 700);
  }, [flushPages, mapPages]);

  const newPage = (list: PageList, extra: { space: Space; important: boolean } | { space: Space; status: Project["status"]; due: string | null }) => {
    const now = new Date().toISOString();
    const page = { id: newId(), title: "", body: "", doc: null, ...extra, version: 0, updated_at: now, created_at: now };
    patch((d) => ({ ...d, [list]: [...d[list], page] }));
    dirty.current.set(page.id, { list, changes: {} });
    flushPages();
    return page.id;
  };

  /* ---------- loading ---------- */
  const loading = useRef(false);
  const refresh = useCallback(async () => {
    if (loading.current || writes.current.pending || dirty.current.size) return;
    loading.current = true;
    const startedAt = writes.current.started;
    // Supabase returns at most 1000 rows at a time, so keep asking until there are no more.
    async function all<T>(table: string, order: string[], since?: [string, string], columns = "*"): Promise<T[]> {
      const out: T[] = [];
      for (;;) {
        let q = db.from(table).select(columns);
        if (since) q = q.gte(since[0], since[1]);
        for (const o of order) q = q.order(o);
        const { data: rows, error } = await q.range(out.length, out.length + 999);
        if (error) throw error;
        out.push(...(rows as T[]));
        if (rows.length < 1000) return out;
      }
    }
    // Notes and projects can get big, so after the first time only fetch the ones that changed.
    async function pages<T extends Page>(list: PageList): Promise<T[]> {
      const have = dataRef.current?.[list] as T[] | undefined;
      if (!have) return all<T>(list, ["created_at", "id"]);
      const heads = await all<{ id: string; version: number }>(list, ["created_at", "id"], undefined, "id,version");
      const found = new Map(have.map((p) => [p.id, p]));
      const stale = heads.filter((h) => found.get(h.id)?.version !== h.version).map((h) => h.id);
      for (let i = 0; i < stale.length; i += 80) {
        const { data: rows, error } = await db.from(list).select("*").in("id", stale.slice(i, i + 80));
        if (error) throw error;
        (rows as T[]).forEach((p) => found.set(p.id, p));
      }
      return heads.flatMap((h) => found.get(h.id) ?? []);
    }
    try {
      const now = dayKey(new Date());
      const getProfile = async () => {
        const found = await db.from("profiles").select(PROFILE_COLS).maybeSingle();
        if (found.error) throw found.error;
        if (found.data) return found.data as Profile;
        const made = await db.from("profiles")
          .upsert({ user_id: userId, name: signupName.slice(0, 60) }, { onConflict: "user_id" }).select(PROFILE_COLS).single();
        if (made.error) throw made.error;
        return made.data as Profile;
      };
      const [profile, tasks, notes, links, habits, projects, studies, subjects, course_blocks, course_parts, logs, sessions, focusTotal] = await Promise.all([
        getProfile(),
        all<Task>("tasks", ["created_at", "id"]),
        pages<Note>("notes"),
        all<Link>("links", ["created_at", "id"]),
        all<Habit>("habits", ["created_at", "id"]),
        pages<Project>("projects"),
        all<Study>("studies", ["created_at", "id"]),
        all<Course>("subjects", ["created_at", "id"]),
        all<Block>("course_blocks", ["created_at", "id"]),
        all<Part>("course_parts", ["created_at", "id"]),
        all<HabitLog>("habit_logs", ["day", "habit_id"], ["day", addDays(now, -400)]),
        all<FocusSession>("focus_sessions", ["ended_at", "id"], ["ended_at", new Date(Date.now() - 35 * 864e5).toISOString()]),
        db.rpc("focus_total").then(({ data: n, error }) => { if (error) throw error; return Number(n); }),
      ]);
      // If something was changed here while loading, what we fetched may be old. Skip it.
      if (writes.current.started === startedAt && !dirty.current.size) {
        dataRef.current = { profile, tasks, notes, links, habits, projects, studies, subjects, course_blocks, course_parts, logs, sessions, focusTotal };
        setData(dataRef.current);
      }
      setLoadError("");
    } catch (e) {
      console.error(e);
      const code = (e as { code?: string })?.code;
      setLoadError(code === "PGRST205" || code === "42P01" ? "tables" : "connection");
    } finally {
      loading.current = false;
    }
  }, [db, signupName, userId]);

  useEffect(() => {
    void refresh();
    try {
      const s = localStorage.getItem("atria-space");
      if (s === "school" || s === "work") setSpaceState(s);
    } catch {}
    let last = Date.now();
    const wake = () => {
      setToday(dayKey(new Date()));
      if (document.visibilityState !== "visible") { flushPages(); return; }
      if (dirty.current.size) { flushPages(); return; }
      if (Date.now() - last < 3000) return;
      last = Date.now();
      void refresh();
    };
    const online = () => { last = 0; wake(); };
    const tick = setInterval(() => {
      setToday(dayKey(new Date()));
      if (dirty.current.size) flushPages();
    }, 15000);
    const leaving = (e: BeforeUnloadEvent) => { if (dirty.current.size || writes.current.pending) e.preventDefault(); };
    window.addEventListener("focus", wake);
    window.addEventListener("online", online);
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("beforeunload", leaving);
    const { data: sub } = db.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") window.location.replace("/login");
      else if (session && session.user.id !== userId) window.location.reload();
    });
    return () => {
      clearInterval(tick);
      window.removeEventListener("focus", wake);
      window.removeEventListener("online", online);
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("beforeunload", leaving);
      sub.subscription.unsubscribe();
    };
  }, [db, flushPages, refresh, userId]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  /* ---------- changing things ---------- */
  const setList = <L extends ListName>(d: Data, list: L, fn: (rows: Row<L>[]) => Row<L>[]): Data =>
    ({ ...d, [list]: fn(d[list] as Row<L>[]) });

  const add = <L extends Exclude<ListName, PageList>>(list: L, row: Omit<Row<L>, "id" | "created_at"> & { created_at?: string }) => {
    const full = { created_at: new Date().toISOString(), ...row, id: newId() } as unknown as Row<L>;
    const done = save(
      (d) => setList(d, list, (rows) => [...rows, full]),
      (d) => setList(d, list, (rows) => rows.filter((r) => r.id !== full.id)),
      () => db.from(list).insert(full),
    );
    return { id: full.id, done };
  };

  const update = <L extends Exclude<ListName, PageList>>(list: L, id: string, changes: Partial<Row<L>>) => {
    const before = (dataRef.current?.[list] as Row<L>[] | undefined)?.find((r) => r.id === id);
    if (!before) return Promise.resolve(false);
    const old = Object.fromEntries(Object.keys(changes).map((k) => [k, before[k as keyof Row<L>]])) as Partial<Row<L>>;
    const merge = (c: Partial<Row<L>>) => (d: Data) => setList(d, list, (rows) => rows.map((r) => (r.id === id ? { ...r, ...c } : r)));
    return save(merge(changes), merge(old), () => db.from(list).update(changes as object).eq("id", id));
  };

  const remove = async (list: ListName, id: string) => {
    const before = dataRef.current;
    const row = (before?.[list] as { id: string }[] | undefined)?.find((r) => r.id === id);
    if (!before || !row) return false;
    // What disappears along with it: a habit's check-ins, a course's blocks and parts, a block's parts.
    const logs = list === "habits" ? before.logs.filter((l) => l.habit_id === id) : [];
    const blocks = list === "subjects" ? before.course_blocks.filter((b) => b.subject_id === id) : [];
    const parts = list === "subjects" || list === "course_blocks" ? before.course_parts.filter((x) => x.subject_id === id || x.block_id === id) : [];
    dirty.current.delete(id);
    if (!dirty.current.size) setSaveState("saved");
    return save(
      (d) => {
        const next = setList(d, list, (rows) => rows.filter((r) => r.id !== id));
        return {
          ...next, logs: next.logs.filter((l) => !logs.includes(l)),
          course_blocks: next.course_blocks.filter((b) => b.subject_id !== id),
          course_parts: next.course_parts.filter((x) => x.subject_id !== id && x.block_id !== id),
        };
      },
      (d) => {
        const next = setList(d, list, (rows) => [...rows, row as Row<typeof list>]);
        return { ...next, logs: [...next.logs, ...logs], course_blocks: [...next.course_blocks, ...blocks], course_parts: [...next.course_parts, ...parts] };
      },
      () => db.from(list).delete().eq("id", id),
    );
  };

  /* A repeating class or shift: every date is its own task, so one can be moved or skipped. */
  const addSeries = (row: Omit<Task, "id" | "created_at" | "series_id">, days: string[]) => {
    const series_id = newId(), created_at = new Date().toISOString();
    const rows: Task[] = days.map((day) => ({ ...row, day, id: newId(), series_id, created_at }));
    return save(
      (d) => ({ ...d, tasks: [...d.tasks, ...rows] }), (d) => ({ ...d, tasks: d.tasks.filter((t) => t.series_id !== series_id) }),
      () => db.from("tasks").insert(rows),
    );
  };
  /** Changes this one and everything after it. If the day changed, the rest moves along. */
  const updateSeries = (task: Task, changes: Partial<Task>) => {
    const before = (dataRef.current?.tasks ?? []).filter((t) => t.series_id === task.series_id && t.day! >= task.day!);
    const move = changes.day ? daysBetween(task.day!, changes.day) : 0;
    const after = before.map((t) => ({ ...t, ...changes, day: shiftDay(t.day!, move) }));
    const put = (rows: Task[]) => (d: Data): Data => ({ ...d, tasks: d.tasks.map((t) => rows.find((r) => r.id === t.id) ?? t) });
    // The database fills in whose it is.
    const bare = after.map((t) => { const { user_id: _, ...rest } = t as Task & { user_id?: string }; return rest; });
    return save(put(after), put(before), () => db.from("tasks").upsert(bare, { onConflict: "id" }));
  };
  const removeSeries = (task: Task) => {
    const gone = (dataRef.current?.tasks ?? []).filter((t) => t.series_id === task.series_id && t.day! >= task.day!);
    return save(
      (d) => ({ ...d, tasks: d.tasks.filter((t) => !gone.some((g) => g.id === t.id)) }), (d) => ({ ...d, tasks: [...d.tasks, ...gone] }),
      () => db.from("tasks").delete().eq("series_id", task.series_id!).gte("day", task.day!),
    );
  };

  /** Saves a new course with all its blocks and parts in one go. */
  const addCourse = (course: Omit<Course, "id" | "created_at">, groups: { name: string | null; weight: number; parts: Pick<Part, "name" | "kind" | "weight" | "credits">[] }[]) => {
    const created_at = new Date().toISOString();
    const full: Course = { ...course, id: newId(), created_at };
    const blocks: Block[] = [], parts: Part[] = [];
    groups.forEach((g, i) => {
      const block = g.name ? { id: newId(), subject_id: full.id, name: g.name, weight: g.weight, position: i, created_at } : null;
      if (block) blocks.push(block);
      g.parts.forEach((x, position) => parts.push({ ...x, id: newId(), subject_id: full.id, block_id: block?.id ?? null, position, attempts: [], created_at }));
    });
    void save(
      (d) => ({ ...d, subjects: [...d.subjects, full], course_blocks: [...d.course_blocks, ...blocks], course_parts: [...d.course_parts, ...parts] }),
      (d) => ({
        ...d, subjects: d.subjects.filter((c) => c.id !== full.id), course_blocks: d.course_blocks.filter((b) => b.subject_id !== full.id),
        course_parts: d.course_parts.filter((x) => x.subject_id !== full.id),
      }),
      async () => {
        let res = await db.from("subjects").insert(full);
        if (!res.error && blocks.length) res = await db.from("course_blocks").insert(blocks);
        if (!res.error && parts.length) res = await db.from("course_parts").insert(parts);
        if (res.error) await db.from("subjects").delete().eq("id", full.id); // never leave half a course behind
        return res;
      },
    );
    return full.id;
  };

  const toggleHabit = (habit_id: string, day: string) => {
    const on = dataRef.current?.logs.some((l) => l.habit_id === habit_id && l.day === day);
    const habit = dataRef.current?.habits.find((h) => h.id === habit_id);
    if (!habit || (!on && day < startOf(habit))) return Promise.resolve(false);
    const put = (d: Data): Data => ({ ...d, logs: [...d.logs, { habit_id, day }] });
    const take = (d: Data): Data => ({ ...d, logs: d.logs.filter((l) => !(l.habit_id === habit_id && l.day === day)) });
    return on
      ? save(take, put, () => db.from("habit_logs").delete().eq("habit_id", habit_id).eq("day", day))
      : save(put, take, () => db.from("habit_logs").upsert({ habit_id, day }, { onConflict: "habit_id,day", ignoreDuplicates: true }));
  };

  const updateProfile = useCallback((changes: Partial<Profile>) => {
    const before = dataRef.current?.profile;
    if (!before) return Promise.resolve(false);
    const old = Object.fromEntries(Object.keys(changes).map((k) => [k, before[k as keyof Profile]])) as Partial<Profile>;
    const merge = (c: Partial<Profile>) => (d: Data): Data => ({ ...d, profile: { ...d.profile, ...c } });
    return save(merge(changes), merge(old), () => db.from("profiles").update(changes).eq("user_id", userId));
  }, [db, save, userId]);

  /** Ends a timer. If another device already moved on to a new one, that one wins. */
  const finishTimer = useCallback(async (oldId: string, next: Profile["timer"], session: FocusSession | null) => {
    patch((d) => ({
      ...d, profile: { ...d.profile, timer: next },
      ...(session && !d.sessions.some((s) => s.id === session.id) ? { sessions: [...d.sessions, session], focusTotal: d.focusTotal + session.minutes } : {}),
    }));
    try {
      const moved = await enqueue(async () => {
        if (session) {
          const r = await db.from("focus_sessions").upsert(session, { onConflict: "id", ignoreDuplicates: true });
          if (r.error) throw r.error;
        }
        const r = await db.from("profiles").update({ timer: next }).eq("user_id", userId).eq("timer->>id", oldId).select("user_id");
        if (r.error) throw r.error;
        return r.data.length === 0;
      });
      if (moved) void refresh();
    } catch (e) {
      console.error(e);
      setToast("Your focus session didn't save. Check your connection.");
    }
  }, [db, enqueue, patch, refresh, userId]);

  const setSpace = (s: SpaceView) => {
    setSpaceState(s);
    try { localStorage.setItem("atria-space", s); } catch {}
  };
  const inSpace = (row: { space: Space }) => space === "all" || row.space === space;
  const newSpace: Space = space === "all" ? "general" : space;

  return {
    db, userId, email, data, loadError, refresh, today, toast, setToast,
    space, setSpace, inSpace, newSpace,
    add, update, remove, addSeries, updateSeries, removeSeries, addCourse, toggleHabit, updateProfile, finishTimer,
    newPage, editPage, flushPages, saveState,
  };
}

type Store = ReturnType<typeof useAtriaStore>;
const Ctx = createContext<Store | null>(null);

export function StoreProvider(p: { userId: string; email: string; signupName: string; children: ReactNode }) {
  return <Ctx.Provider value={useAtriaStore(p.userId, p.email, p.signupName)}>{p.children}</Ctx.Provider>;
}

/** Use inside app pages. The shell only shows pages once the data is there. */
export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore needs StoreProvider");
  return s as Store & { data: NonNullable<Store["data"]> };
}
export const useRawStore = () => useContext(Ctx)!;
