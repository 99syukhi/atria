"use client";

import { Check, Clock, Star, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useStore } from "@/lib/store";
import { SPACE_LABEL, isEvent, type Space, type SpaceView, type Task } from "@/lib/types";

export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (!el.open) el.showModal();
    el.querySelector<HTMLInputElement>("form input")?.focus();
    return () => el.close();
  }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }}
      onMouseDown={(e) => { if (e.target === ref.current) onClose(); }}>
      <div className="dialog-body">
        <header><h2>{title}</h2><button type="button" className="icon-btn" aria-label="Close" onClick={onClose}><X /></button></header>
        {children}
      </div>
    </dialog>
  );
}

/** A delete button that asks once more before it does anything. */
export function DeleteButton({ onDelete, what }: { onDelete: () => void; what: string }) {
  const [sure, setSure] = useState(false);
  useEffect(() => {
    if (!sure) return;
    const t = setTimeout(() => setSure(false), 4000);
    return () => clearTimeout(t);
  }, [sure]);
  return (
    <button type="button" className={`btn quiet ${sure ? "danger" : ""}`} onClick={() => (sure ? onDelete() : setSure(true))}>
      {sure ? `Yes, delete this ${what}` : "Delete"}
    </button>
  );
}

export function SpacePicker({ value, onChange, name }: { value: Space; onChange: (s: Space) => void; name: string }) {
  return (
    <div className="segmented" role="radiogroup" aria-label="Space">
      {(["school", "work", "general"] as const).map((s) => (
        <label key={s} data-space={s}>
          <input type="radio" name={name} checked={value === s} onChange={() => onChange(s)} />{SPACE_LABEL[s]}
        </label>
      ))}
    </div>
  );
}

export function SpaceSwitch() {
  const { space, setSpace } = useStore();
  const options: [SpaceView, string][] = [["all", "All"], ["school", "School"], ["work", "Work"]];
  return (
    <div className="segmented switch" role="radiogroup" aria-label="Show">
      {options.map(([v, label]) => (
        <label key={v} data-space={v}>
          <input type="radio" name="space-view" checked={space === v} onChange={() => setSpace(v)} />{label}
        </label>
      ))}
    </div>
  );
}

export const SpaceTag = ({ space }: { space: Space }) =>
  space === "general" ? null : <span className="tag" data-space={space}>{SPACE_LABEL[space]}</span>;

export const StarButton = ({ on, onClick }: { on: boolean; onClick: () => void }) => (
  <button type="button" className="icon-btn star" aria-pressed={on} aria-label="Important" title={on ? "On your dashboard" : "Mark as important"} onClick={onClick}><Star /></button>
);

export function Tick({ task }: { task: Task }) {
  const { update } = useStore();
  if (isEvent(task)) return <span className="tick event" aria-hidden="true"><Clock /></span>;
  return (
    <button type="button" className="tick" role="checkbox" aria-checked={Boolean(task.done_at)} aria-label={`Done: ${task.title}`}
      onClick={() => update("tasks", task.id, { done_at: task.done_at ? null : new Date().toISOString() })}><Check /></button>
  );
}
