"use client";

import { CalendarDays, FolderKanban, GraduationCap, House, Link2, NotebookPen, Settings, Sprout, Timer as TimerIcon } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { StoreProvider, useRawStore, useStore } from "@/lib/store";
import { chime, timeLeft, useTick, useTimer } from "@/lib/timer";
import { clock, phaseAt } from "@/lib/util";
import { Logo } from "./courtyard";
import { NewTreasures } from "./my-courtyard";
import { SpaceSwitch } from "./ui";

const NAV = [
  ["/", "Dashboard", House], ["/planner", "Planner", CalendarDays], ["/notes", "Notes", NotebookPen],
  ["/projects", "Projects", FolderKanban], ["/grades", "Grades", GraduationCap], ["/links", "Links", Link2], ["/focus", "Focus", TimerIcon], ["/habits", "Habits", Sprout],
] as const;

export function Shell(p: { userId: string; email: string; signupName: string; children: ReactNode }) {
  return <StoreProvider userId={p.userId} email={p.email} signupName={p.signupName}><Frame>{p.children}</Frame></StoreProvider>;
}

function Frame({ children }: { children: ReactNode }) {
  const { data, loadError, refresh, toast } = useRawStore();
  if (!data) {
    return (
      <main className="splash">
        <Logo />
        {loadError ? (
          <>
            <p>{loadError === "tables"
              ? "You're logged in, but some database tables are missing. Run the files in the supabase folder in the Supabase SQL Editor, schema.sql first."
              : "Atria can't reach your data right now. Check your connection."}</p>
            <button className="btn" onClick={() => void refresh()}>Try again</button>
          </>
        ) : <p role="status">Opening your space…</p>}
      </main>
    );
  }
  return (
    <div className="app">
      <Sidebar />
      <main className="page">{children}</main>
      <Background />
      <NewTreasures />
      <div className="toast" role="status">{toast && <p>{toast}</p>}</div>
    </div>
  );
}

function Sidebar() {
  const path = usePathname();
  const router = useRouter();
  const { space } = useStore();
  // Grades are for school, so they step aside while you're at work.
  const nav = NAV.filter(([href]) => href !== "/grades" || space !== "work");
  useEffect(() => { if (space === "work" && path === "/grades") router.replace("/"); }, [space, path, router]);
  const { timer } = useTimer();
  const now = useTick(timer.status === "running");
  return (
    <aside className="side">
      <div className="side-top">
        <Link href="/" aria-label="Atria dashboard"><Logo /></Link>
        <Link href="/settings" className="icon-btn only-phone" aria-label="Settings"><Settings /></Link>
      </div>
      <SpaceSwitch />
      <nav aria-label="Main">
        {nav.map(([href, label, Icon]) => (
          <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>
            <Icon /><span data-short={href === "/" ? "Home" : undefined}>{label}</span>
            {href === "/focus" && timer.status !== "idle" && <b className="nav-clock">{clock(timeLeft(timer, now))}</b>}
          </Link>
        ))}
      </nav>
      <Link href="/settings" className="side-settings" aria-current={path === "/settings" ? "page" : undefined}><Settings /><span>Settings</span></Link>
    </aside>
  );
}

/** Things that keep running on every page: the end of the timer, and the colours of the day. */
function Background() {
  const { data } = useStore();
  const { appearance, sound } = data.profile;
  const { timer, complete } = useTimer();
  const latest = useRef({ timer, complete, sound });
  latest.current = { timer, complete, sound };
  const finished = useRef("");

  useEffect(() => {
    if (timer.status !== "running") return;
    const check = () => {
      const { timer: t, complete: done, sound: loud } = latest.current;
      const left = timeLeft(t);
      document.title = `${clock(left)} ${t.mode === "focus" ? "Focus" : "Break"} · Atria`;
      if (left > 0 || t.status !== "running" || finished.current === t.id) return;
      finished.current = t.id;
      // Stay quiet when opening Atria long after the timer ended.
      if (loud && Date.now() - (t.endsAt ?? 0) < 90000) chime();
      void done();
    };
    check();
    // Browsers slow down timers in background tabs, but not inside a worker.
    let worker: Worker | undefined, interval: ReturnType<typeof setInterval> | undefined;
    const url = URL.createObjectURL(new Blob(["setInterval(()=>postMessage(0),1000)"], { type: "text/javascript" }));
    try {
      worker = new Worker(url);
      worker.onmessage = check;
    } catch { interval = setInterval(check, 1000); }
    return () => { worker?.terminate(); clearInterval(interval); URL.revokeObjectURL(url); document.title = "Atria"; };
  }, [timer.id, timer.status]);

  useEffect(() => {
    const paint = () => {
      const d = new Date();
      const phase = phaseAt(d.getHours() + d.getMinutes() / 60);
      document.documentElement.dataset.phase =
        appearance === "dark" ? "night" : appearance === "light" && phase === "night" ? "day" : phase;
    };
    try { localStorage.setItem("atria-look", appearance); } catch {}
    paint();
    const t = setInterval(paint, 60000);
    return () => clearInterval(t);
  }, [appearance]);

  return null;
}
