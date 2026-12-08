"use client";

import { useState, type FormEvent } from "react";
import { useStore } from "@/lib/store";
import { EVERY, MAX_REPEATS, repeatDays, weekdayOf, type Every } from "@/lib/repeat";
import { KIND_LABEL, isEvent, type Kind, type Task } from "@/lib/types";
import { addDays, isLate, plural, relativeDay, shortDay, timeText } from "@/lib/util";
import { CourseOptions } from "./studies";
import { DeleteButton, Dialog, SpacePicker, SpaceTag, Tick } from "./ui";

export type TaskDraft = Partial<Task>;

const WEEK = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const WEEK_LONG = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export function TaskDialog({ task, onClose }: { task: TaskDraft; onClose: () => void }) {
  const { data, today, add, update, remove, addSeries, updateSeries, removeSeries, newSpace } = useStore();
  const course = data.subjects.find((c) => c.id === task.subject_id);
  const [f, setF] = useState({
    title: task.title ?? "", details: task.details ?? "", space: task.space ?? newSpace,
    kind: task.kind ?? ("task" as Kind), day: task.day ?? "", time: task.time?.slice(0, 5) ?? "", end_time: task.end_time?.slice(0, 5) ?? "", subject_id: course?.id ?? "",
  });
  const [every, setEvery] = useState<Every | "">("");
  const [on, setOn] = useState<number[]>([]);
  const [until, setUntil] = useState(addDays(task.day ?? today, 16 * 7));
  const [later, setLater] = useState(false);
  const [error, setError] = useState("");
  const set = (c: Partial<typeof f>) => { setF({ ...f, ...c }); setError(""); };

  const series = task.id && task.series_id ? (task as Task) : null;
  const weekly = every === "week" || every === "twoweeks";
  const picked = on.length ? on : f.day ? [weekdayOf(f.day)] : [];
  const days = every && f.day && until ? repeatDays(f.day, every, picked, until) : [];

  // Classes are for school and shifts are for work. You can still change it.
  const setKind = (kind: Kind) => set({ kind, ...(kind === "class" ? { space: "school" } : kind === "shift" ? { space: "work" } : {}) });

  function submit(e: FormEvent) {
    e.preventDefault();
    const title = f.title.trim();
    if (!title) return;
    const time = f.day && f.time ? f.time : null;
    const end_time = time && f.end_time ? f.end_time : null;
    const row = { ...f, title, day: f.day || null, time, end_time, subject_id: f.subject_id || null };
    if (every && !task.id) {
      if (!f.day) return setError("Pick the first day.");
      if (!days.length) return setError("That gives no days. Check the last day.");
      if (days.length > MAX_REPEATS) return setError(`That's more than ${MAX_REPEATS} times. Pick an earlier last day.`);
      void addSeries({ ...row, done_at: null }, days);
    } else if (series && later) {
      if (!row.day) return setError("Something that repeats needs a day.");
      void updateSeries(series, row);
    } else if (task.id) void update("tasks", task.id, row);
    else add("tasks", { ...row, done_at: null, series_id: null });
    onClose();
  }

  return (
    <Dialog title={task.id ? "Edit" : "Add to planner"} onClose={onClose}>
      <form onSubmit={submit} className="form">
        <label>What is it?<input required maxLength={300} value={f.title} onChange={(e) => set({ title: e.target.value })} /></label>
        <div className="row two">
          <label>Type
            <select value={f.kind} onChange={(e) => setKind(e.target.value as Kind)}>
              {Object.entries(KIND_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </label>
          <label>{every ? "First day" : "Day"}<input type="date" value={f.day} onChange={(e) => set({ day: e.target.value })} /></label>
          <label>Starts<input type="time" value={f.time} disabled={!f.day} onChange={(e) => set({ time: e.target.value })} /></label>
          <label>Ends<input type="time" value={f.end_time} disabled={!f.day || !f.time} onChange={(e) => set({ end_time: e.target.value })} /></label>
        </div>
        {!task.id && (
          <div className="row two">
            <label>Repeat<select value={every} onChange={(e) => { setEvery(e.target.value as Every | ""); setError(""); }}><option value="">Doesn't repeat</option>{Object.entries(EVERY).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
            {every && <label>Last day<input type="date" required value={until} min={f.day || undefined} onChange={(e) => { setUntil(e.target.value); setError(""); }} /></label>}
          </div>
        )}
        {weekly && (
          <div className="field">On
            <div className="weekdays" role="group" aria-label="On">
              {WEEK.map((d, i) => <button key={d} type="button" aria-label={WEEK_LONG[i]} aria-pressed={picked.includes(i)} onClick={() => setOn(picked.includes(i) && picked.length > 1 ? picked.filter((x) => x !== i) : [...new Set([...picked, i])])}>{d}</button>)}
            </div>
          </div>
        )}
        {every && days.length > 0 && days.length <= MAX_REPEATS && <p className="info">{plural(days.length, "time")}, from {shortDay(days[0])} to {shortDay(days.at(-1)!)}. You can still move or skip one.</p>}
        {data.subjects.length > 0 && (f.kind === "exam" || f.kind === "assignment" || f.kind === "class" || course) && (
          <label>Course<select value={f.subject_id} onChange={(e) => set({ subject_id: e.target.value })}><option value="">No course</option><CourseOptions /></select></label>
        )}
        <div className="field">Space<SpacePicker name="task-space" value={f.space} onChange={(space) => set({ space })} /></div>
        <label>Details<textarea rows={3} maxLength={5000} value={f.details} onChange={(e) => set({ details: e.target.value })} /></label>
        {series && (
          <div className="field">Change or delete
            <div className="segmented" role="radiogroup" aria-label="Change or delete">
              <label><input type="radio" name="which" checked={!later} onChange={() => setLater(false)} />Only this one</label>
              <label><input type="radio" name="which" checked={later} onChange={() => setLater(true)} />This and later</label>
            </div>
          </div>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <footer>
          {task.id && <DeleteButton key={String(later)} what={series && later ? "one and all later ones" : "item"} onDelete={() => { void (series && later ? removeSeries(series) : remove("tasks", task.id!)); onClose(); }} />}
          <button className="btn">{task.id ? "Save" : "Add"}</button>
        </footer>
      </form>
    </Dialog>
  );
}

export function TaskRow({ task, onOpen, showDay, movable }: { task: Task; onOpen: (t: Task) => void; showDay?: boolean; movable?: boolean }) {
  const { data, today } = useStore();
  const course = data.subjects.find((c) => c.id === task.subject_id);
  const late = isLate(task, today);
  const clock = new Date();
  const over = isEvent(task) && task.day === today && Boolean(task.time) && (task.end_time ?? task.time!).slice(0, 5) < `${String(clock.getHours()).padStart(2, "0")}:${String(clock.getMinutes()).padStart(2, "0")}`;
  const when = [showDay && task.day ? relativeDay(task.day, today) : late ? "Overdue" : "", timeText(task)].filter(Boolean).join(", ");
  return (
    <li className="task" data-done={Boolean(task.done_at) && !isEvent(task)} data-past={over} draggable={movable} onDragStart={(e) => e.dataTransfer.setData("text/plain", task.id)}>
      <Tick task={task} />
      <button type="button" className="task-main" onClick={() => onOpen(task)}>
        <span className="task-title">{task.title}</span>
        {(when || task.kind !== "task" || task.space !== "general" || course) && (
          <span className="task-meta">
            {when && <span className={late ? "late" : ""}>{when}</span>}
            {task.kind !== "task" && <span>{KIND_LABEL[task.kind]}</span>}
            {course && <span>{course.name}</span>}
            <SpaceTag space={task.space} />
          </span>
        )}
      </button>
    </li>
  );
}
