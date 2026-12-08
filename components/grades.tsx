"use client";

import { Check, Plus, RotateCcw, X } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { best, coursesOf, creditsOf, groupsOf, outcome, partState, termsOf, type PartState } from "@/lib/grades";
import { useStore } from "@/lib/store";
import type { Attempt, Course, Part, Rule, Study } from "@/lib/types";
import { oneDecimal, plural, toNumber } from "@/lib/util";
import { DeleteButton, Dialog } from "./ui";

export const RULES: Record<Rule, string> = {
  each: "Pass every part",
  average: "Pass on the average",
  minimum: "Average, with a minimum per part",
  blocks: "Pass every block on its average",
};
const ORDER: Course["state"][] = ["planned", "ongoing", "finished"];
const STATES = { planned: "All parts are in the list", ongoing: "I add grades as I get them", finished: "Finished, no more grades" };

export function useScale() {
  const { grade_max: max, grade_pass: pass } = useStore().data.profile;
  return { max, pass };
}
export const gradeText = (n: number) => String(Math.round(n * 100) / 100);

/** One little arch per part: ticked is passed, a cross needs a resit, empty is still to come. */
function Dots({ course }: { course: Course }) {
  const { data } = useStore();
  const { pass } = useScale();
  return (
    <span className="dots" aria-hidden="true">
      {groupsOf(course, data.course_blocks, data.course_parts).filter((g) => g.parts.length).map((g, i) => (
        <span key={g.block?.id ?? i}>{g.parts.map((p) => { const s = partState(p, pass); return <i key={p.id} data-state={s} title={p.name}>{s === "passed" ? "✓" : s === "failed" ? "×" : ""}</i>; })}</span>
      ))}
    </span>
  );
}

export function CourseRow({ course, from }: { course: Course; from?: string }) {
  const { data } = useStore();
  const scale = useScale();
  const groups = groupsOf(course, data.course_blocks, data.course_parts);
  const r = outcome(course, groups, scale);
  const ec = creditsOf(course, groups, scale);
  const text = r.state === "passed" ? "Passed" : r.state === "failed" && !r.failed.length ? "Not passed" : r.failed.length ? plural(r.failed.length, "resit")
    : !r.total ? "No grades yet" : course.state === "ongoing" ? plural(r.total - r.open.length, "grade") : `${r.passed} of ${r.total} passed`;
  return (
    <li>
      <Link href={`/grades?open=${course.id}${from ? `&study=${from}` : ""}`}>
        <strong>{course.name}</strong>
        <small className={r.failed.length || r.state === "failed" ? "late" : ""}>{text}{ec.total ? `, ${ec.inParts && r.state !== "passed" ? `${gradeText(ec.earned)} of ` : ""}${gradeText(ec.total)} EC` : ""}</small>
        {course.state === "planned" && r.total > 0 && <Dots course={course} />}
        {course.rule !== "each" && r.average !== null && <b className="mark" data-state={r.state === "failed" ? "failed" : r.state === "passed" ? "passed" : "plain"}>{oneDecimal(r.average)}</b>}
      </Link>
    </li>
  );
}

/* ---------- making and changing a course ---------- */

type Setup = "copy" | "parts" | "open";

export function CourseDialog({ course, study, onClose, onMade, onGone }: { course: Course | null; study?: Study; onClose: () => void; onMade?: (id: string) => void; onGone?: () => void }) {
  const { data, addCourse, update, remove } = useStore();
  const { max } = useScale();
  const newest = [...coursesOf(study, data.studies, data.subjects)].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const copyable = newest.filter((c) => data.course_parts.some((p) => p.subject_id === c.id) && c.state === "planned");
  const [f, setF] = useState({
    name: course?.name ?? "", term: course?.term ?? newest[0]?.term ?? "", credits: course?.credits == null ? "" : gradeText(course.credits),
    rule: course?.rule ?? copyable[0]?.rule ?? ("each" as Rule), min: course?.min_part == null ? (copyable[0]?.min_part == null ? "" : gradeText(copyable[0].min_part)) : gradeText(course.min_part),
    state: course?.state ?? ("planned" as Course["state"]), study_id: study?.id ?? "",
  });
  const [setup, setSetup] = useState<Setup>(copyable.length ? "copy" : "parts");
  const [from, setFrom] = useState(copyable[0]?.id ?? "");
  const [blocks, setBlocks] = useState(2);
  const [names, setNames] = useState("Exam, Report, Professional product");
  const [error, setError] = useState("");
  const set = (c: Partial<typeof f>) => { setF({ ...f, ...c }); setError(""); };
  const list = names.split(",").map((n) => n.trim().slice(0, 120)).filter(Boolean).slice(0, 30);

  function choose(next: Setup, id = from) {
    setSetup(next);
    setFrom(id);
    const source = data.subjects.find((c) => c.id === id);
    if (next === "copy" && source) set({ rule: source.rule, min: source.min_part == null ? "" : gradeText(source.min_part) });
    if (next === "open") set({ rule: "average" });
    if (next === "parts") set({ rule: "each" });
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const credits = f.credits.trim() ? toNumber(f.credits) : null;
    const min_part = f.rule === "minimum" ? toNumber(f.min) : null;
    if (!f.name.trim()) return setError("Give the course a name.");
    if (f.credits.trim() && (credits === null || credits > 1000)) return setError("Credits should be a number, like 5.");
    if (f.rule === "minimum" && (min_part === null || min_part > max)) return setError(`Fill in the lowest grade a part may have, from 0 to ${max}.`);
    const row = { study_id: f.study_id || null, name: f.name.trim(), term: f.term.trim(), credits, rule: f.rule, min_part };
    if (course) {
      void update("subjects", course.id, { ...row, state: f.state });
      return onClose();
    }
    if (setup === "parts" && !list.length) return setError("Fill in at least one part, like Exam.");
    const part = (name: string) => ({ name, kind: "number" as const, weight: 1, credits: null });
    const source = data.subjects.find((c) => c.id === from);
    const groups = setup === "open" ? []
      : setup === "copy" && source ? groupsOf(source, data.course_blocks, data.course_parts).map((g) => ({
        name: g.block?.name ?? null, weight: g.block?.weight ?? 1, parts: g.parts.map(({ name, kind, weight, credits: ec }) => ({ name, kind, weight, credits: ec })),
      }))
      : blocks < 2 ? [{ name: null, weight: 1, parts: list.map(part) }]
      : Array.from({ length: blocks }, (_, i) => ({ name: `Block ${i + 1}`, weight: 1, parts: list.map(part) }));
    const id = addCourse({ ...row, state: setup === "open" ? "ongoing" : "planned" }, groups);
    onClose();
    onMade?.(id);
  }

  return (
    <Dialog title={course ? "Change course" : "New course"} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <label>Course<input required maxLength={80} value={f.name} onChange={(e) => set({ name: e.target.value })} /></label>
        {data.studies.length > 1 && <label>Study<select value={f.study_id} onChange={(e) => set({ study_id: e.target.value })}>{data.studies.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>}
        <div className="row">
          <label>Semester or year<input list="terms" maxLength={60} placeholder="Semester 1" value={f.term} onChange={(e) => set({ term: e.target.value })} /></label>
          <label>Credits (EC)<input inputMode="decimal" placeholder="Optional" value={f.credits} onChange={(e) => set({ credits: e.target.value })} /></label>
        </div>
        <datalist id="terms">{termsOf(newest).filter(Boolean).map((t) => <option key={t} value={t} />)}</datalist>

        {!course && (
          <div className="field">How is it graded?
            <div className="segmented" role="radiogroup" aria-label="How is it graded?">
              {([["copy", "Like another"], ["parts", "Fixed parts"], ["open", "As I go"]] as [Setup, string][]).filter(([k]) => k !== "copy" || copyable.length).map(([k, l]) => (
                <label key={k}><input type="radio" name="setup" checked={setup === k} onChange={() => choose(k)} />{l}</label>
              ))}
            </div>
          </div>
        )}
        {!course && setup === "copy" && (
          <label>Same setup as<select value={from} onChange={(e) => choose("copy", e.target.value)}>{copyable.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        )}
        {!course && setup === "parts" && (
          <>
            <label>Blocks or periods
              <select value={blocks} onChange={(e) => setBlocks(Number(e.target.value))}><option value={1}>No blocks</option>{[2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n} blocks</option>)}</select>
            </label>
            <label>{blocks > 1 ? "Parts in each block" : "Parts"}<small>Separate them with commas. You can change each one later.</small>
              <input maxLength={600} value={names} onChange={(e) => { setNames(e.target.value); setError(""); }} />
            </label>
          </>
        )}
        {!course && setup === "open" && <p className="empty">You start with an empty course and add each grade when you get it.</p>}

        <label>To pass
          <select value={f.rule} onChange={(e) => set({ rule: e.target.value as Rule })}>{Object.entries(RULES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        </label>
        {f.rule === "minimum" && <label>Lowest grade a part may have<input inputMode="decimal" value={f.min} onChange={(e) => set({ min: e.target.value })} /></label>}
        {course && (
          <label>Grades
            <select value={f.state} onChange={(e) => set({ state: e.target.value as Course["state"] })}>{ORDER.map((k) => <option key={k} value={k}>{STATES[k]}</option>)}</select>
          </label>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <footer>
          {course && <DeleteButton what="course and its grades" onDelete={() => { onClose(); onGone?.(); void remove("subjects", course.id); }} />}
          <button className="btn">{course ? "Save" : "Add course"}</button>
        </footer>
      </form>
    </Dialog>
  );
}

/* ---------- one part: an exam, a report... ---------- */

/** Type a grade, or press passed / not passed. */
function GiveGrade({ part, onDone }: { part: Part; onDone?: () => void }) {
  const { today, update, setToast } = useStore();
  const { max } = useScale();
  const [text, setText] = useState("");
  const give = (a: Attempt) => { void update("course_parts", part.id, { attempts: [...part.attempts, a] }); onDone?.(); };
  if (part.kind === "passfail") {
    return (
      <span className="give">
        <button className="btn quiet" onClick={() => give({ ok: true, day: today })}>Passed</button>
        <button className="icon-btn" aria-label={`${part.name}: not passed`} title="Not passed" onClick={() => give({ ok: false, day: today })}><X /></button>
      </span>
    );
  }
  return (
    <form className="give" onSubmit={(e) => {
      e.preventDefault();
      const v = toNumber(text);
      if (v === null || v > max) return setToast(`Fill in a grade from 0 to ${max}. You can change the highest grade in Settings.`);
      give({ v, day: today });
    }}>
      <input autoFocus={Boolean(onDone)} inputMode="decimal" autoComplete="off" aria-label={`Grade for ${part.name}`} placeholder="Grade" value={text} onChange={(e) => setText(e.target.value)} />
      <button className="icon-btn solid" aria-label={`Save grade for ${part.name}`}><Check /></button>
    </form>
  );
}

export function PartRow({ part, course, onEdit }: { part: Part; course: Course; onEdit: () => void }) {
  const { pass } = useScale();
  const [again, setAgain] = useState(false);
  const state: PartState = partState(part, pass);
  const value = best(part);
  const details = [
    course.rule === "each" && part.credits ? `${gradeText(part.credits)} EC` : "",
    course.rule !== "each" && part.kind === "number" && part.weight !== 1 ? `Counts ${gradeText(part.weight)}` : "",
    part.attempts.length > 1 ? part.attempts.map((a) => (part.kind === "passfail" ? (a.ok ? "passed" : "not passed") : gradeText(a.v ?? 0))).join(", then ") : "",
    part.kind === "passfail" && state === "open" ? "Pass or fail" : "",
  ].filter(Boolean).join(". ");
  return (
    <li className="part">
      <button className="part-name" onClick={onEdit}><span>{part.name}</span>{details && <small>{details}</small>}</button>
      {state === "open" || again ? <GiveGrade part={part} onDone={again ? () => setAgain(false) : undefined} /> : (
        <>
          {state === "failed" && <button className="btn quiet" onClick={() => setAgain(true)}><RotateCcw />Resit</button>}
          <b className="mark" data-state={state}>{part.kind === "passfail" ? (state === "passed" ? "Passed" : "Not passed") : gradeText(value!)}</b>
        </>
      )}
    </li>
  );
}

export function PartDialog({ part, course, onClose }: { part: Part; course: Course; onClose: () => void }) {
  const { today, update, remove } = useStore();
  const { max } = useScale();
  const [f, setF] = useState({ name: part.name, kind: part.kind, weight: gradeText(part.weight), credits: part.credits == null ? "" : gradeText(part.credits) });
  const [tries, setTries] = useState(part.attempts.map((a) => ({ v: a.v == null ? "" : gradeText(a.v), ok: Boolean(a.ok), day: a.day })));
  const [error, setError] = useState("");
  const change = (i: number, c: Partial<(typeof tries)[number]>) => { setTries(tries.map((t, j) => (j === i ? { ...t, ...c } : t))); setError(""); };

  function submit(e: FormEvent) {
    e.preventDefault();
    const weight = toNumber(f.weight);
    if (!weight || weight > 1000) return setError("“Counts” should be a number like 1, 2 or 40.");
    const credits = f.credits.trim() ? toNumber(f.credits) : null;
    if (f.credits.trim() && (credits === null || credits > 1000)) return setError("EC should be a number, like 5 or 2.5.");
    const attempts: Attempt[] = [];
    for (const t of tries) {
      const v = toNumber(t.v);
      if (f.kind === "number" && (v === null || v > max)) return setError(`Fill in grades from 0 to ${max}.`);
      attempts.push(f.kind === "number" ? { v: v!, day: t.day || today } : { ok: t.ok, day: t.day || today });
    }
    void update("course_parts", part.id, { name: f.name.trim() || part.name, kind: f.kind, weight, credits, attempts });
    onClose();
  }
  return (
    <Dialog title={part.name} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <label>Name<input required maxLength={120} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
        <div className="row">
          <label>Result<select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as Part["kind"] })}><option value="number">A grade</option><option value="passfail">Passed or not</option></select></label>
          {course.rule === "each" && <label>EC<input inputMode="decimal" placeholder="Optional" value={f.credits} onChange={(e) => { setF({ ...f, credits: e.target.value }); setError(""); }} /></label>}
          {course.rule !== "each" && f.kind === "number" && <label>Counts<input required inputMode="decimal" title="2 counts twice. Percentages like 40 work too." value={f.weight} onChange={(e) => { setF({ ...f, weight: e.target.value }); setError(""); }} /></label>}
        </div>
        <div className="field">Attempts
          <ul className="attempts">
            {tries.map((t, i) => (
              <li key={i}>
                <span>{i ? `Resit${tries.length > 2 ? ` ${i}` : ""}` : "First"}</span>
                {f.kind === "number"
                  ? <input inputMode="decimal" aria-label={`Grade, attempt ${i + 1}`} value={t.v} onChange={(e) => change(i, { v: e.target.value })} />
                  : <select aria-label={`Result, attempt ${i + 1}`} value={t.ok ? "1" : ""} onChange={(e) => change(i, { ok: Boolean(e.target.value) })}><option value="1">Passed</option><option value="">Not passed</option></select>}
                <input type="date" aria-label={`Day, attempt ${i + 1}`} value={t.day} onChange={(e) => change(i, { day: e.target.value })} />
                <button type="button" className="icon-btn" aria-label={`Remove attempt ${i + 1}`} onClick={() => setTries(tries.filter((_, j) => j !== i))}><X /></button>
              </li>
            ))}
          </ul>
          {tries.length < 10 && <div><button type="button" className="btn quiet" onClick={() => setTries([...tries, { v: "", ok: true, day: today }])}><Plus />{tries.length ? "Add resit" : "Add grade"}</button></div>}
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <footer>
          <DeleteButton what="part" onDelete={() => { onClose(); void remove("course_parts", part.id); }} />
          <button className="btn">Save</button>
        </footer>
      </form>
    </Dialog>
  );
}

/** Fill in the EC of every part in one go. */
export function CreditsDialog({ course, onClose }: { course: Course; onClose: () => void }) {
  const { data, update } = useStore();
  const groups = groupsOf(course, data.course_blocks, data.course_parts).filter((g) => g.parts.length);
  const parts = groups.flatMap((g) => g.parts);
  const [f, setF] = useState<Record<string, string>>(() => Object.fromEntries(parts.map((p) => [p.id, p.credits == null ? "" : gradeText(p.credits)])));
  const value = (id: string) => ((f[id] ?? "").trim() ? toNumber(f[id]) : null);
  const wrong = parts.filter((p) => (f[p.id] ?? "").trim() && (value(p.id) === null || value(p.id)! > 1000));
  const sum = parts.reduce((n, p) => n + (value(p.id) ?? 0), 0);
  const diff = course.credits == null ? 0 : Math.round((course.credits - sum) * 100) / 100;

  function submit(e: FormEvent) {
    e.preventDefault();
    if (wrong.length) return;
    for (const p of parts) if (value(p.id) !== p.credits) void update("course_parts", p.id, { credits: value(p.id) });
    onClose();
  }
  return (
    <Dialog title="EC per part" onClose={onClose}>
      <form className="form" onSubmit={submit}>
        {groups.map((g) => (
          <div key={g.block?.id ?? "loose"} className="ec-list">
            {g.block && <h3>{g.block.name}</h3>}
            {g.parts.map((p) => (
              <label key={p.id}><span>{p.name}</span><input inputMode="decimal" autoComplete="off" aria-invalid={wrong.includes(p)} value={f[p.id] ?? ""} onChange={(e) => setF({ ...f, [p.id]: e.target.value })} /></label>
            ))}
          </div>
        ))}
        {wrong.length > 0 ? <p className="error" role="alert">EC should be a number, like 5 or 2.5. Check {wrong[0].name}.</p> : (
          <p className="info" role="status">
            {gradeText(sum)}{course.credits == null ? " EC together" : ` of ${gradeText(course.credits)} EC filled in`}.
            {diff > 0 && ` ${gradeText(diff)} left.`}{diff < 0 && ` That's ${gradeText(-diff)} too many.`}
          </p>
        )}
        <footer><button className="btn" disabled={wrong.length > 0}>Save</button></footer>
      </form>
    </Dialog>
  );
}
