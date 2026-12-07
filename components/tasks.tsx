"use client";

import { useState, type FormEvent } from "react";
import { useStore } from "@/lib/store";
import { KIND_LABEL, type Kind, type Task } from "@/lib/types";
import { relativeDay } from "@/lib/util";
import { DeleteButton, Dialog, SpacePicker, SpaceTag, Tick } from "./ui";

export type TaskDraft = Partial<Task>;

export function TaskDialog({ task, onClose }: { task: TaskDraft; onClose: () => void }) {
  const { add, update, remove, newSpace } = useStore();
  const [f, setF] = useState({
    title: task.title ?? "", details: task.details ?? "", space: task.space ?? newSpace,
    kind: task.kind ?? ("task" as Kind), day: task.day ?? "", time: task.time?.slice(0, 5) ?? "",
  });
  const set = (c: Partial<typeof f>) => setF({ ...f, ...c });

  function submit(e: FormEvent) {
    e.preventDefault();
    const title = f.title.trim();
    if (!title) return;
    const row = { ...f, title, day: f.day || null, time: f.day && f.time ? f.time : null };
    if (task.id) void update("tasks", task.id, row);
    else add("tasks", { ...row, done_at: null });
    onClose();
  }

  return (
    <Dialog title={task.id ? "Edit" : "Add to planner"} onClose={onClose}>
      <form onSubmit={submit} className="form">
        <label>What is it?<input required maxLength={300} value={f.title} onChange={(e) => set({ title: e.target.value })} /></label>
        <div className="row">
          <label>Day<input type="date" value={f.day} onChange={(e) => set({ day: e.target.value })} /></label>
          <label>Time<input type="time" value={f.time} disabled={!f.day} onChange={(e) => set({ time: e.target.value })} /></label>
          <label>Type
            <select value={f.kind} onChange={(e) => set({ kind: e.target.value as Kind })}>
              {Object.entries(KIND_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </label>
        </div>
        <div className="field">Space<SpacePicker name="task-space" value={f.space} onChange={(space) => set({ space })} /></div>
        <label>Details<textarea rows={4} maxLength={5000} value={f.details} onChange={(e) => set({ details: e.target.value })} /></label>
        <footer>
          {task.id && <DeleteButton what="item" onDelete={() => { void remove("tasks", task.id!); onClose(); }} />}
          <button className="btn">{task.id ? "Save" : "Add"}</button>
        </footer>
      </form>
    </Dialog>
  );
}

export function TaskRow({ task, onOpen, showDay, movable }: { task: Task; onOpen: (t: Task) => void; showDay?: boolean; movable?: boolean }) {
  const { today } = useStore();
  const late = task.day && task.day < today && !task.done_at;
  const when = [showDay && task.day ? relativeDay(task.day, today) : late ? "Overdue" : "", task.time?.slice(0, 5) ?? ""].filter(Boolean).join(", ");
  return (
    <li className="task" data-done={Boolean(task.done_at)} draggable={movable} onDragStart={(e) => e.dataTransfer.setData("text/plain", task.id)}>
      <Tick task={task} />
      <button type="button" className="task-main" onClick={() => onOpen(task)}>
        <span className="task-title">{task.title}</span>
        {(when || task.kind !== "task" || task.space !== "general") && (
          <span className="task-meta">
            {when && <span className={late ? "late" : ""}>{when}</span>}
            {task.kind !== "task" && <span>{KIND_LABEL[task.kind]}</span>}
            <SpaceTag space={task.space} />
          </span>
        )}
      </button>
    </li>
  );
}
