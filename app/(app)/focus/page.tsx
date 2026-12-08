"use client";

import { Pause, Play, RotateCcw, SkipForward } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { readySound, timeLeft, useTick, useTimer } from "@/lib/timer";
import { isEvent, type TimerMode } from "@/lib/types";
import { addDays, byWhen, clock, dayKey, duration, mondayOf, plural, weekday } from "@/lib/util";

const MODES: [TimerMode, string][] = [["focus", "Focus"], ["short", "Short break"], ["long", "Long break"]];

export default function Focus() {
  const { data, today, space, inSpace, newSpace } = useStore();
  const { timer, start, pause, reset, finish, setMode, setLabel } = useTimer();
  const now = useTick(timer.status === "running");
  const left = timeLeft(timer, now);
  const done = timer.total ? 1 - left / timer.total : 0;
  const running = timer.status === "running";

  // The sun rises on the left and sets on the right as the time passes.
  const angle = Math.PI * (1 - done);
  const sun = { x: 200 + Math.cos(angle) * 138, y: 262 - Math.sin(angle) * 168 };

  const tasks = data.tasks.filter((t) => !t.done_at && !isEvent(t) && (inSpace(t) || t.title === timer.label)).sort(byWhen).slice(0, 50);
  const sameName = (name: string) => data.subjects.filter((c) => c.name === name).length > 1;
  const choices = [
    ...data.projects.filter((p) => p.status === "active" && p.title && inSpace(p)).map((p) => ({ group: "Projects" as const, label: p.title, space: p.space })),
    ...(space === "work" ? [] : data.subjects.map((c) => ({ group: "Courses" as const, label: sameName(c.name) && c.term ? `${c.name}, ${c.term}` : c.name, space: "school" as const }))),
    ...tasks.map((t) => ({ group: "Tasks" as const, label: t.title, space: t.space })),
  ].filter((c, i, all) => all.findIndex((x) => x.label === c.label) === i);
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((d) => {
    const s = data.sessions.filter((x) => dayKey(new Date(x.ended_at)) === d);
    return { d, count: s.length, minutes: s.reduce((n, x) => n + x.minutes, 0) };
  });
  const most = Math.max(60, ...week.map((d) => d.minutes));
  const day = week[6];

  return (
    <>
      <header className="page-head"><h1>Focus</h1><Link href="/settings">Change lengths</Link></header>
      <div className="focus">
        <section className="focus-main" data-mode={timer.mode}>
          <div className="segmented" role="radiogroup" aria-label="Timer">
            {MODES.map(([m, l]) => (
              <label key={m}><input type="radio" name="mode" checked={timer.mode === m} disabled={timer.status !== "idle"} onChange={() => void setMode(m)} />{l}</label>
            ))}
          </div>
          <div className="dial">
            <svg viewBox="0 0 400 350" aria-hidden="true">
              <defs><clipPath id="dial"><path d="M28 340V196A172 172 0 0 1 372 196V340Z" /></clipPath></defs>
              <path d="M16 340V196A184 184 0 0 1 384 196V340Z" fill="var(--wall-lit)" />
              <g clipPath="url(#dial)">
                <rect width="400" height="350" fill="var(--dial-sky)" />
                <path d="M62 262A138 168 0 0 1 338 262" fill="none" stroke="var(--dial-ink)" strokeOpacity=".35" strokeWidth="2.5" strokeDasharray="1 9" strokeLinecap="round" />
                <circle cx={sun.x} cy={sun.y} r="38" fill="var(--dial-sun)" opacity=".25" />
                <circle cx={sun.x} cy={sun.y} r="24" fill="var(--dial-sun)" />
                <path d="M0 290C90 262 150 282 220 276S330 258 400 280V350H0Z" fill="var(--dial-hill)" />
              </g>
            </svg>
            <b className="digits" role="timer">{clock(left)}</b>
          </div>
          <div className="focus-actions">
            <button className="icon-btn" aria-label="Start over" title="Start over" disabled={timer.status === "idle"} onClick={() => void reset()}><RotateCcw /></button>
            <button className="btn large" onClick={() => { readySound(); void (running ? pause() : start()); }}>
              {running ? <Pause /> : <Play />}{running ? "Pause" : timer.status === "paused" ? "Continue" : "Start"}
            </button>
            <button className="icon-btn" aria-label={timer.mode === "focus" ? "Finish early" : "Skip break"} title={timer.mode === "focus" ? "Finish early" : "Skip break"}
              disabled={timer.mode === "focus" && timer.status === "idle"} onClick={() => void finish()}><SkipForward /></button>
          </div>
          <label className="working-on">Working on
            <select value={choices.some((c) => c.label === timer.label) ? timer.label : ""} onChange={(e) => {
              const c = choices.find((x) => x.label === e.target.value);
              void setLabel(c?.label ?? "", c?.space ?? newSpace);
            }}>
              <option value="">Nothing in particular</option>
              {(["Projects", "Courses", "Tasks"] as const).map((g) => {
                const rows = choices.filter((c) => c.group === g);
                return rows.length > 0 && <optgroup key={g} label={g}>{rows.map((c) => <option key={c.label} value={c.label}>{c.label}</option>)}</optgroup>;
              })}
            </select>
          </label>
          <p className="rounds">Round {timer.round} of 4{timer.round === 4 ? ", then a long break" : ""}</p>
        </section>

        <div className="focus-side">
        <section className="panel">
          <header><h2>{day.minutes ? `${duration(day.minutes)} today` : "Last 7 days"}</h2></header>
          <ul className="bars">
            {week.map(({ d, count, minutes }) => (
              <li key={d} data-today={d === today}>
                <span>{d === today ? "Today" : weekday(d)}</span>
                <i aria-hidden="true"><b style={{ width: `${(minutes / most) * 100}%` }} /></i>
                <span title={plural(count, "session")}>{minutes ? duration(minutes) : "–"}</span>
              </li>
            ))}
          </ul>
          <p className="empty">The timer is part of your account. Start it on your laptop and it keeps counting on your phone.</p>
        </section>
        <WhereItGoes />
        </div>
      </div>
    </>
  );
}

/** Your focus time, grouped by what you were working on. */
function WhereItGoes() {
  const { data, today } = useStore();
  const [span, setSpan] = useState<"week" | "month">("week");
  const from = span === "week" ? mondayOf(today) : addDays(today, -29);
  const groups = new Map<string, number>();
  for (const s of data.sessions) if (dayKey(new Date(s.ended_at)) >= from) groups.set(s.label, (groups.get(s.label) ?? 0) + s.minutes);
  const rows = [...groups].sort((a, b) => b[1] - a[1]);
  const total = rows.reduce((n, r) => n + r[1], 0);
  return (
    <section className="panel">
      <header><h2>Where your time goes</h2></header>
      <div className="segmented" role="radiogroup" aria-label="Period">
        <label><input type="radio" name="span" checked={span === "week"} onChange={() => setSpan("week")} />This week</label>
        <label><input type="radio" name="span" checked={span === "month"} onChange={() => setSpan("month")} />Last 30 days</label>
      </div>
      {rows.length ? (
        <>
          <p className="time-total">{duration(total)} in total</p>
          <ul className="time-list">
            {rows.slice(0, 8).map(([label, minutes]) => (
              <li key={label}><span>{label || "Nothing in particular"}</span><b>{duration(minutes)}</b><i aria-hidden="true"><i style={{ width: `${(minutes / rows[0][1]) * 100}%` }} /></i></li>
            ))}
          </ul>
        </>
      ) : <p className="empty time-total">Pick what you're working on before you press Start, and it adds up here.</p>}
    </section>
  );
}
