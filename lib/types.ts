export type Space = "school" | "work" | "general";
export type SpaceView = "all" | "school" | "work";
export type Kind = "task" | "assignment" | "exam" | "meeting" | "class" | "shift";
export type Appearance = "auto" | "light" | "dark";

export type Task = {
  id: string; title: string; details: string; space: Space; kind: Kind;
  day: string | null; time: string | null; end_time: string | null; done_at: string | null; subject_id: string | null;
  /** The same for every class or shift in one repeating series. */
  series_id: string | null; created_at: string;
};
/** What the editor saves: text with its formatting and tables. */
export type RichDoc = { type?: string; attrs?: Record<string, unknown>; content?: RichDoc[]; [key: string]: unknown };
export type Note = {
  id: string; title: string; body: string; doc: RichDoc | null; space: Space; important: boolean;
  version: number; updated_at: string; created_at: string;
};
/** A project is a note with a status and a deadline. */
export type ProjectStatus = "active" | "paused" | "done";
export type Project = {
  id: string; title: string; body: string; doc: RichDoc | null; space: Space; status: ProjectStatus; due: string | null;
  version: number; updated_at: string; created_at: string;
};
/** What it takes to pass: every part, the average, the average with a minimum per part, or each block's average. */
export type Rule = "each" | "average" | "minimum" | "blocks";
export type Study = { id: string; name: string; credits: number | null; created_at: string };
export type Course = {
  id: string; study_id: string | null; name: string; term: string; credits: number | null; rule: Rule; min_part: number | null;
  /** planned: all parts are known. ongoing: grades are added along the way. finished: no more will come. */
  state: "planned" | "ongoing" | "finished"; created_at: string;
};
export type Block = { id: string; subject_id: string; name: string; weight: number; position: number; created_at: string };
export type Attempt = { v?: number; ok?: boolean; day: string };
export type Part = {
  id: string; subject_id: string; block_id: string | null; name: string; kind: "number" | "passfail";
  /** Earned as soon as this part is passed. Only for courses where every part must be passed. */
  credits: number | null;
  weight: number; position: number; attempts: Attempt[]; created_at: string;
};
export type Link = {
  id: string; title: string; url: string; space: Space; important: boolean; created_at: string;
};
export type Habit = { id: string; name: string; plant: number; created_at: string };
export type HabitLog = { habit_id: string; day: string };
export type FocusSession = { id: string; minutes: number; label: string; space: Space; ended_at: string };

export type TimerMode = "focus" | "short" | "long";
export type Timer = {
  id: string; mode: TimerMode; status: "idle" | "running" | "paused";
  total: number; left: number; endsAt: number | null;
  round: number; label: string; space: Space;
};
export type Profile = {
  user_id: string; name: string; focus_min: number; short_min: number; long_min: number;
  grade_max: number; grade_pass: number; sound: boolean; appearance: Appearance; timer: Timer | null; treasures: Record<string, string>;
};

export const SPACE_LABEL: Record<Space, string> = { school: "School", work: "Work", general: "General" };
export const KIND_LABEL: Record<Kind, string> = { task: "Task", assignment: "Assignment", exam: "Exam", meeting: "Meeting", class: "Class", shift: "Work shift" };
/** You go to these instead of finishing them, so there is nothing to tick and they're never overdue. */
export const isEvent = (t: { kind: Kind }) => t.kind === "class" || t.kind === "shift" || t.kind === "meeting";
export const STATUS_LABEL: Record<ProjectStatus, string> = { active: "Working on it", paused: "Paused", done: "Done" };
