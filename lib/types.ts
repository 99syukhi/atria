export type Space = "school" | "work" | "general";
export type SpaceView = "all" | "school" | "work";
export type Kind = "task" | "assignment" | "exam" | "meeting";
export type Appearance = "auto" | "light" | "dark";

export type Task = {
  id: string; title: string; details: string; space: Space; kind: Kind;
  day: string | null; time: string | null; done_at: string | null; created_at: string;
};
/** What the editor saves: text with its formatting and tables. */
export type RichDoc = { type?: string; attrs?: Record<string, unknown>; content?: RichDoc[]; [key: string]: unknown };
export type Note = {
  id: string; title: string; body: string; doc: RichDoc | null; space: Space; important: boolean;
  version: number; updated_at: string; created_at: string;
};
export type DiaryKind = "daily" | "gratitude" | "dreams" | "travel" | "reading" | "free";
export type Paper = "lined" | "dotted" | "grid" | "plain";
export type Diary = { id: string; name: string; kind: DiaryKind; cover: string; paper: Paper; font: string; created_at: string };
export type Entry = {
  id: string; diary_id: string; day: string; title: string; body: string; doc: RichDoc | null;
  version: number; updated_at: string; created_at: string;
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
  sound: boolean; appearance: Appearance; timer: Timer | null;
};

export const SPACE_LABEL: Record<Space, string> = { school: "School", work: "Work", general: "General" };
export const KIND_LABEL: Record<Kind, string> = { task: "Task", assignment: "Assignment", exam: "Exam", meeting: "Meeting" };
