"use client";

import { useId, useState, type FormEvent } from "react";
import { coursesOf, road, termsOf, type Arch } from "@/lib/grades";
import { useStore } from "@/lib/store";
import { KIND_LABEL, type Course, type Study } from "@/lib/types";
import { addDays, fromKey, oneDecimal, relativeDay, timeText, toNumber } from "@/lib/util";
import { gradeText, useScale } from "./grades";
import { TaskDialog, type TaskDraft } from "./tasks";
import { DeleteButton, Dialog } from "./ui";

export const studyOf = (course: Course | undefined, studies: Study[]) => studies.find((s) => s.id === course?.study_id) ?? studies[0];

/** Every course as options for a select, sorted by study and newest term first. */
export function CourseOptions() {
  const { data } = useStore();
  const options = (courses: Course[]) => termsOf(courses).reverse().flatMap((t) => courses.filter((c) => c.term === t))
    .map((c) => <option key={c.id} value={c.id}>{c.name}</option>);
  return data.studies.length > 1
    ? data.studies.map((s) => <optgroup key={s.id} label={s.name}>{options(coursesOf(s, data.studies, data.subjects))}</optgroup>)
    : options(data.subjects);
}

/* ---------- coming up ---------- */

/** The next exams and deadlines from the planner. With two studies, only the ones that belong here. */
export function ComingUp({ study }: { study: Study | undefined }) {
  const { data, today } = useStore();
  const [open, setOpen] = useState<TaskDraft | null>(null);
  const mine = coursesOf(study, data.studies, data.subjects);
  const rows = data.tasks
    .filter((t) => (t.kind === "exam" || t.kind === "assignment") && t.day && t.day >= today && !t.done_at)
    .filter((t) => !data.subjects.some((c) => c.id === t.subject_id) || mine.some((c) => c.id === t.subject_id))
    .sort((a, b) => a.day!.localeCompare(b.day!) || (a.time ?? "99").localeCompare(b.time ?? "99"));
  const days = (key: string) => Math.round((fromKey(key).getTime() - fromKey(today).getTime()) / 864e5);
  const add = () => setOpen({ kind: "exam", space: "school", day: addDays(today, 7) });
  return (
    <section className="panel">
      <header><h2>Coming up</h2>{rows.length > 0 && <button className="text-btn" onClick={add}>Add</button>}</header>
      {rows.length ? (
        <ul className="soon">
          {rows.slice(0, 5).map((t) => {
            const n = days(t.day!);
            const course = data.subjects.find((c) => c.id === t.subject_id);
            return (
              <li key={t.id}>
                <button onClick={() => setOpen(t)}>
                  <span className="countdown" data-near={n <= 3}>{n === 0 ? <strong>Today</strong> : <><b>{n}</b>{n === 1 ? "day" : "days"}</>}</span>
                  <span><strong>{t.title}</strong><small>{[KIND_LABEL[t.kind], course?.name, `${relativeDay(t.day!, today)}${t.time ? ` ${timeText(t)}` : ""}`].filter(Boolean).join(", ")}</small></span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : <p className="empty">No exams or deadlines planned. <button className="text-btn" onClick={add}>Add one</button> and it counts down here and shows in your planner.</p>}
      {rows.length > 5 && <p className="empty">{rows.length - 5} more in your planner.</p>}
      {open && <TaskDialog task={open} onClose={() => setOpen(null)} />}
    </section>
  );
}

/* ---------- the road to graduation ---------- */

export function Road({ study, named, onEdit }: { study: Study | undefined; named: boolean; onEdit: () => void }) {
  const { data } = useStore();
  const arches = road(coursesOf(study, data.studies, data.subjects), data.course_blocks, data.course_parts, useScale());
  const earned = arches.reduce((n, a) => n + a.earned, 0);
  const total = study?.credits ?? arches.reduce((n, a) => n + a.credits, 0);
  const passed = arches.reduce((n, a) => n + a.passed, 0), courses = arches.reduce((n, a) => n + a.courses, 0);
  const left = total - earned;
  const line = !total ? `${passed} of ${courses} courses passed.`
    : `${gradeText(earned)} of ${gradeText(total)} EC. ${left <= 0 ? "You made it!" : earned === 0 ? "The first ones are on their way." : earned * 2 === total ? "You're exactly halfway!" : `${gradeText(left)} to go.`}`;
  return (
    <section className="panel">
      <header><h2>Road to graduation</h2><button className="text-btn" onClick={onEdit}>Edit</button></header>
      {named && study && <p className="road-name">{study.name}</p>}
      <ul className="road">{arches.map((a) => <ArchView key={a.term} arch={a} />)}</ul>
      <p className="road-sum">{line}</p>
    </section>
  );
}

const OUTER = "M4 126V54A46 46 0 0 1 96 54V126Z", INNER = "M11 126V54A39 39 0 0 1 89 54V126Z";

/** Fills with green as credits come in. A finished term opens up to the sun. */
function ArchView({ arch: a }: { arch: Arch }) {
  const id = useId();
  const top = (share: number) => 126 - share * 111;
  return (
    <li>
      <svg viewBox="0 0 100 128" aria-hidden="true">
        <defs><clipPath id={id}><path d={INNER} /></clipPath></defs>
        <path d={OUTER} fill={a.done ? "var(--wall)" : "var(--line)"} />
        <g clipPath={`url(#${id})`}>
          {a.done ? (
            <>
              <rect width="100" height="128" fill="var(--dial-sky)" />
              <circle cx="50" cy="56" r="17" fill="var(--dial-sun)" />
              <path d="M0 98C22 84 40 94 58 91S84 84 100 92V128H0Z" fill="var(--dial-hill)" />
            </>
          ) : (
            <>
              <rect width="100" height="128" fill="var(--soft)" />
              <rect y={top(Math.max(a.busy, a.fill))} width="100" height="128" fill="var(--leaf)" opacity=".28" />
              <rect y={top(a.fill)} width="100" height="128" fill="var(--leaf)" />
            </>
          )}
        </g>
      </svg>
      <b>{a.average === null ? "–" : oneDecimal(a.average)}</b>
      <span className="term">{a.term || "No semester"}</span>
      <span>{a.credits ? `${gradeText(a.earned)} of ${gradeText(a.credits)} EC` : `${a.passed} of ${a.courses} passed`}</span>
    </li>
  );
}

/* ---------- making and changing a study ---------- */

/** "first" names the study you've been using all along. "new" adds another one next to it. */
export function StudyDialog({ study, onClose, onShow }: { study: Study | "new" | "first"; onClose: () => void; onShow: (id: string | null) => void }) {
  const { data, add, update, remove } = useStore();
  const old = typeof study === "string" ? null : study;
  const needsName = study === "new" && !data.studies.length;
  const [f, setF] = useState({ name: old?.name ?? "", credits: old?.credits == null ? "" : gradeText(old.credits), current: "" });
  const [error, setError] = useState("");
  const set = (c: Partial<typeof f>) => { setF({ ...f, ...c }); setError(""); };
  const heir = data.studies.find((s) => s.id !== old?.id);

  function submit(e: FormEvent) {
    e.preventDefault();
    const credits = f.credits.trim() ? toNumber(f.credits) : null;
    if (f.credits.trim() && (!credits || credits > 10000)) return setError("Credits should be a number, like 240.");
    const row = { name: f.name.trim(), credits };
    if (!row.name) return setError("Give the study a name.");
    if (old) void update("studies", old.id, row);
    else {
      // Your existing courses belong to the first study, so that one has to exist first.
      if (needsName) add("studies", { name: f.current.trim() || "My study", credits: null, created_at: new Date(Date.now() - 1000).toISOString() });
      const { id } = add("studies", row);
      if (study === "new") onShow(id);
    }
    onClose();
  }
  return (
    <Dialog title={study === "new" ? "Add a study" : "Your study"} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        {needsName && <label>The study you have now<small>All your current courses go here.</small><input required maxLength={80} value={f.current} onChange={(e) => set({ current: e.target.value })} /></label>}
        <label>{study === "new" ? "The new study" : "Name"}<input required maxLength={80} value={f.name} onChange={(e) => set({ name: e.target.value })} /></label>
        <label>Credits for the whole study<small>Leave it empty to add up your courses.</small><input inputMode="decimal" value={f.credits} onChange={(e) => set({ credits: e.target.value })} /></label>
        {old && heir && <p className="empty">If you delete this study, its courses and grades are kept and move to {heir.name}.</p>}
        {error && <p className="error" role="alert">{error}</p>}
        <footer>
          {old && heir && <DeleteButton what="study" onDelete={() => { onClose(); onShow(null); void remove("studies", old.id); }} />}
          <button className="btn">{study === "new" ? "Add study" : "Save"}</button>
        </footer>
      </form>
    </Dialog>
  );
}
