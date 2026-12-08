import { progressOf, type Scale } from "./grades";
import type { Block, Course, Habit, HabitLog, Part, Project, Task } from "./types";
import { isEvent } from "./types";

/* What can move into your courtyard, and what it takes. Once earned, it stays. */

export type TreasureId = "lantern" | "cat" | "fountain" | "birds" | "tiles" | "lemon" | "butterflies" | "flags" | "owl" | "gold";
export type Counts = { hours: number; tasks: number; checkins: number; streak: number; projects: number; parts: number; terms: number };

export const TREASURES: { id: TreasureId; name: string; how: string; arrives: string; of: keyof Counts; goal: number }[] = [
  { id: "lantern", name: "Lantern", how: "Focus for 1 hour", arrives: "A lantern now hangs in your courtyard.", of: "hours", goal: 1 },
  { id: "birds", name: "Swallows", how: "Finish 25 tasks", arrives: "Swallows are flying over your courtyard.", of: "tasks", goal: 25 },
  { id: "butterflies", name: "Butterflies", how: "Keep a habit going for 7 days", arrives: "Butterflies found your plants.", of: "streak", goal: 7 },
  { id: "cat", name: "Cat", how: "Focus for 5 hours", arrives: "A cat moved into your courtyard.", of: "hours", goal: 5 },
  { id: "flags", name: "Party flags", how: "Finish a project", arrives: "Party flags are up. You finished a project!", of: "projects", goal: 1 },
  { id: "owl", name: "Owl", how: "Pass 10 exams, reports or other parts", arrives: "A wise owl came to live with you.", of: "parts", goal: 10 },
  { id: "lemon", name: "Lemon tree", how: "Tick off 30 habits", arrives: "A lemon tree is growing in your courtyard.", of: "checkins", goal: 30 },
  { id: "gold", name: "Golden arch", how: "Finish a study year or semester", arrives: "One of your arches turned to gold.", of: "terms", goal: 1 },
  { id: "tiles", name: "Painted tiles", how: "Finish 100 tasks", arrives: "Your floor has painted tiles now.", of: "tasks", goal: 100 },
  { id: "fountain", name: "Fountain", how: "Focus for 25 hours", arrives: "There's a fountain in your courtyard.", of: "hours", goal: 25 },
];

type Data = {
  tasks: Task[]; habits: Habit[]; logs: HabitLog[]; projects: Project[]; studies: { id: string }[];
  subjects: Course[]; course_blocks: Block[]; course_parts: Part[]; focusTotal: number;
};

/** The longest run of days in a row, for any habit. */
export function bestStreak(logs: HabitLog[]): number {
  const days = new Map<string, number[]>();
  for (const l of logs) days.set(l.habit_id, [...(days.get(l.habit_id) ?? []), Date.parse(`${l.day}T00:00:00Z`) / 864e5]);
  let best = 0;
  for (const list of days.values()) {
    list.sort((a, b) => a - b);
    let run = 0;
    list.forEach((d, i) => { run = i && d - list[i - 1] === 1 ? run + 1 : 1; best = Math.max(best, run); });
  }
  return best;
}

export function countsOf(d: Data, scale: Scale): Counts {
  const { passed, terms } = progressOf(d.subjects, d.course_blocks, d.course_parts, scale);
  return {
    hours: d.focusTotal / 60,
    tasks: d.tasks.filter((t) => t.done_at && !isEvent(t)).length,
    checkins: d.logs.length, streak: bestStreak(d.logs),
    projects: d.projects.filter((p) => p.status === "done").length,
    parts: passed, terms,
  };
}
export const reached = (c: Counts) => TREASURES.filter((t) => c[t.of] >= t.goal).map((t) => t.id);
