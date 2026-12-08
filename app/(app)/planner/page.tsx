"use client";

import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useState, type DragEvent } from "react";
import { TaskDialog, TaskRow, type TaskDraft } from "@/components/tasks";
import { useStore } from "@/lib/store";
import type { Task } from "@/lib/types";
import { addDays, addMonths, byWhen, fromKey, isLate, longDay, mondayOf, monthName, plural, timeText, weekday } from "@/lib/util";

const SHOWN = 3; // how many things fit in one day of the calendar

export default function Planner() {
  const { data, today, inSpace, update } = useStore();
  const [picked, setPicked] = useState(today);
  const [open, setOpen] = useState<TaskDraft | null>(null);
  const [over, setOver] = useState<string | null>(null);

  // The calendar shows the month of the picked day, in whole weeks from Monday to Sunday.
  const month = picked.slice(0, 7);
  const first = mondayOf(`${month}-01`);
  const last = addDays(addMonths(picked, 1), -1);
  const days: string[] = [];
  for (let d = first; d <= last || days.length % 7; d = addDays(d, 1)) days.push(d);

  const tasks = data.tasks.filter(inSpace).sort(byWhen);
  const on = (d: string) => tasks.filter((t) => t.day === d);
  const late = tasks.filter((t) => isLate(t, today) && t.day !== picked);
  const undated = tasks.filter((t) => !t.day && !t.done_at);
  const finished = tasks.filter((t) => !t.day && t.done_at);
  const dayTasks = on(picked);

  const turn = (n: number) => {
    const to = addMonths(picked, n);
    setPicked(today.startsWith(to.slice(0, 7)) ? today : to);
  };

  // Drag something onto another day to move it.
  const grab = (t: Task) => (e: DragEvent) => e.dataTransfer.setData("text/plain", t.id);
  const drop = (day: string | null) => ({
    "data-over": over === (day ?? "none"),
    onDragOver: (e: DragEvent) => { e.preventDefault(); setOver(day ?? "none"); },
    onDragLeave: (e: DragEvent) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(null); },
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      setOver(null);
      const task = data.tasks.find((t) => t.id === e.dataTransfer.getData("text/plain"));
      if (task && task.day !== day) void update("tasks", task.id, { day, ...(day ? {} : { time: null, end_time: null }) });
    },
  });
  const list = (rows: Task[], showDay = false) => (
    <ul className="tasks">{rows.map((t) => <TaskRow key={t.id} task={t} onOpen={setOpen} showDay={showDay} movable />)}</ul>
  );

  return (
    <>
      <header className="page-head">
        <h1>Planner</h1>
        <div className="month-nav">
          {picked !== today && <button className="btn quiet" onClick={() => setPicked(today)}>Today</button>}
          <button className="icon-btn" aria-label="Previous month" onClick={() => turn(-1)}><ChevronLeft /></button>
          <span aria-live="polite">{monthName(picked)}</span>
          <button className="icon-btn" aria-label="Next month" onClick={() => turn(1)}><ChevronRight /></button>
        </div>
        <button className="btn" onClick={() => setOpen({ day: picked })}><Plus />Add</button>
      </header>

      <div className="planner">
        <section className="month" aria-label={monthName(picked)}>
          {days.slice(0, 7).map((d) => <span key={d} className="month-head" aria-hidden="true">{weekday(d)}</span>)}
          {days.map((d) => {
            // Weekly classes and shifts go last, so an exam is never hidden behind them.
            const rows = on(d).sort((a, b) => Number(Boolean(a.series_id)) - Number(Boolean(b.series_id)));
            return (
              <div key={d} className="cell" data-out={!d.startsWith(month)} data-today={d === today} data-picked={d === picked} {...drop(d)}>
                <button className="cell-day" aria-pressed={d === picked} aria-label={`${longDay(d)}, ${rows.length ? plural(rows.length, "item") : "nothing planned"}`} onClick={() => setPicked(d)}>
                  <b>{fromKey(d).getDate()}</b>
                </button>
                {rows.slice(0, rows.length > SHOWN ? SHOWN - 1 : SHOWN).map((t) => (
                  <button key={t.id} className="chip" data-space={t.space} data-done={Boolean(t.done_at)} data-series={Boolean(t.series_id)} title={`${timeText(t)} ${t.title}`.trim()} draggable onDragStart={grab(t)} onClick={() => setOpen(t)}>
                    {t.title}
                  </button>
                ))}
                {rows.length > SHOWN && <span className="more">+{rows.length - SHOWN + 1} more</span>}
              </div>
            );
          })}
        </section>

        <div className="planner-side">
          <section className="panel" {...drop(picked)}>
            <header><h2 className="day-title">{picked === today ? "Today" : longDay(picked)}</h2><button className="text-btn" onClick={() => setOpen({ day: picked })}>Add</button></header>
            {dayTasks.length ? list(dayTasks) : <p className="empty">Nothing planned.</p>}
          </section>
          {late.length > 0 && <section className="panel"><header><h2>Overdue</h2></header>{list(late, true)}</section>}
          <section className="panel" {...drop(null)}>
            <header><h2>No date yet</h2><button className="text-btn" onClick={() => setOpen({})}>Add</button></header>
            {undated.length ? list(undated) : <p className="empty">Ideas and to-dos without a day go here. Drag them onto a day when you're ready.</p>}
            {finished.length > 0 && <details><summary>{finished.length} done</summary>{list(finished)}</details>}
          </section>
        </div>
      </div>
      {open && <TaskDialog task={open} onClose={() => setOpen(null)} />}
    </>
  );
}
