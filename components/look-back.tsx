"use client";

import { habitStats, addDays, dayKey, duration, mondayOf, plural, relativeDay, fromKey, shortDay } from "@/lib/util";
import { useStore } from "@/lib/store";
import { isEvent } from "@/lib/types";

/** Your week in one card. It's on the dashboard every Sunday, and always on the courtyard page. */
export function LookBack() {
  const { data, today } = useStore();
  const monday = mondayOf(today), sunday = addDays(monday, 6);
  const within = (iso: string, from: string, to: string) => { const d = dayKey(new Date(iso)); return d >= from && d <= to; };
  const done = data.tasks.filter((t) => t.done_at && !isEvent(t) && within(t.done_at, monday, sunday)).length;
  const focus = (from: string, to: string) => data.sessions.filter((s) => within(s.ended_at, from, to)).reduce((n, s) => n + s.minutes, 0);
  const minutes = focus(monday, sunday), before = focus(addDays(monday, -7), addDays(monday, -1));
  const ticks = data.logs.filter((l) => l.day >= monday && l.day <= sunday).length;
  const streaks = data.habits.map((h) => ({ name: h.name, n: habitStats(h, data.logs, today).streak })).sort((a, b) => b.n - a.n);
  const grades = data.course_parts.reduce((n, p) => n + p.attempts.filter((a) => a.day >= monday && a.day <= sunday).length, 0);
  const isSunday = fromKey(today).getDay() === 0;
  const next = data.tasks.filter((t) => t.day && t.day > sunday && t.day <= addDays(sunday, 7) && !t.done_at && !(t.series_id && isEvent(t)))
    .sort((a, b) => a.day!.localeCompare(b.day!) || (a.time ?? "99").localeCompare(b.time ?? "99"));
  const classes = data.tasks.filter((t) => t.day && t.day > sunday && t.day <= addDays(sunday, 7) && t.series_id && isEvent(t)).length;
  const quiet = !done && !minutes && !ticks;
  return (
    <section className="panel lookback">
      <header><h2>{isSunday ? "Your week" : "Your week so far"}</h2><span>{shortDay(monday)} – {shortDay(sunday)}</span></header>
      {quiet ? <p className="empty">{isSunday ? "A quiet week. Those count too." : "Nothing yet this week. It fills up as you go."}</p> : (
        <div className="look-stats">
          <div><b>{done}</b><span>{done === 1 ? "thing finished" : "things finished"}</span></div>
          <div><b>{minutes ? duration(minutes) : "–"}</b><span>{minutes && minutes > before && before ? `focus time, ${duration(minutes - before)} more than last week` : "focus time"}</span></div>
          <div><b>{ticks}</b><span>{ticks === 1 ? "habit ticked off" : "habits ticked off"}</span></div>
          {streaks[0]?.n > 1 && <div><b>{plural(streaks[0].n, "day")}</b><span>in a row: {streaks[0].name}</span></div>}
          {grades > 0 && <div><b>{grades}</b><span>{grades === 1 ? "grade added" : "grades added"}</span></div>}
        </div>
      )}
      <h3>Next week</h3>
      <ul>
        {next.slice(0, 3).map((t) => <li key={t.id}>{relativeDay(t.day!, today)}: {t.title}</li>)}
        {next.length > 3 && <li>{next.length - 3} more</li>}
        {classes > 0 && <li>{classes} on your weekly schedule, like classes and shifts</li>}
        {!next.length && !classes && <li>Nothing planned yet</li>}
      </ul>
    </section>
  );
}
