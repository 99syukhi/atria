import { isEvent, type Habit, type HabitLog, type Task } from "./types";

const pad = (n: number) => String(n).padStart(2, "0");

/** A date as YYYY-MM-DD in the person's own time zone. */
export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromKey = (key: string) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (key: string, n: number) => {
  const d = fromKey(key);
  d.setDate(d.getDate() + n);
  return dayKey(d);
};
/** The first day of the month, n months away. */
export const addMonths = (key: string, n: number) => {
  const d = fromKey(key);
  return dayKey(new Date(d.getFullYear(), d.getMonth() + n, 1));
};
export const mondayOf = (key: string) => addDays(key, -((fromKey(key).getDay() + 6) % 7));

const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en", o);
export const longDay = (key: string) => fmt({ weekday: "long", month: "long", day: "numeric" }).format(fromKey(key));
export const shortDay = (key: string) => fmt({ month: "short", day: "numeric" }).format(fromKey(key));
export const monthName = (key: string) => fmt({ month: "long", year: "numeric" }).format(fromKey(key));
export const weekday = (key: string) => fmt({ weekday: "short" }).format(fromKey(key));

export function relativeDay(key: string, today: string) {
  const diff = Math.round((fromKey(key).getTime() - fromKey(today).getTime()) / 864e5);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  if (diff > 1 && diff < 7) return fmt({ weekday: "long" }).format(fromKey(key));
  return `${weekday(key)}, ${shortDay(key)}`;
}

export const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
};
export const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;
export const duration = (min: number) => {
  const h = Math.floor(min / 60);
  return h ? `${h} h${min % 60 ? ` ${min % 60} min` : ""}` : `${min} min`;
};

/** Random id that also works on plain http, e.g. testing on your phone over wifi. */
export function newId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64;
  b[8] = (b[8] & 63) | 128;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** Accepts "brightspace.com" or a full address. Only web links are allowed. */
export function cleanUrl(raw: string): string | null {
  const text = raw.trim();
  if (!text) return null;
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(text) ? text : `https://${text}`);
    if (!/^https?:$/.test(url.protocol) || !(url.hostname.includes(".") || url.hostname === "localhost")) return null;
    return url.href;
  } catch {
    return null;
  }
}
export const hostOf = (url: string) => {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; }
};

export const isLate = (t: Task, today: string) => Boolean(t.day && t.day < today && !t.done_at && !isEvent(t));
/** "18:00–20:00" or just the start. */
export const timeText = (t: Pick<Task, "time" | "end_time">) => (t.time ? `${t.time.slice(0, 5)}${t.end_time ? `–${t.end_time.slice(0, 5)}` : ""}` : "");
export const byWhen = (a: Task, b: Task) =>
  Number(Boolean(a.done_at)) - Number(Boolean(b.done_at)) ||
  (a.day ?? "9999").localeCompare(b.day ?? "9999") ||
  (a.time ?? "99").localeCompare(b.time ?? "99") ||
  a.created_at.localeCompare(b.created_at);

/** The day a habit was made. You can't check in for days before it. */
export const startOf = (h: Habit) => dayKey(new Date(h.created_at));

/** Days in a row. Today only counts once it's ticked, but doesn't break the streak until it's over. */
export function habitStats(habit: Habit, logs: HabitLog[], today: string) {
  const days = new Set(logs.filter((l) => l.habit_id === habit.id).map((l) => l.day));
  let streak = 0;
  for (let d = days.has(today) ? today : addDays(today, -1); days.has(d); d = addDays(d, -1)) streak++;
  const total = days.size;
  // The plant grows with every check-in and never shrinks if a day is missed.
  const stage = [1, 4, 10, 21, 45].filter((n) => total >= n).length;
  return { days, streak, total, stage, toNext: [1, 4, 10, 21, 45].find((n) => n > total)! - total || 0 };
}

/** Reads "7.5" and "7,5". Returns null if it isn't a number. */
export function toNumber(text: string): number | null {
  const t = text.trim().replace(",", ".");
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : null;
}
export const oneDecimal = (n: number) => (Math.round((n + Number.EPSILON) * 10) / 10).toFixed(1);

export type Phase = "dawn" | "day" | "dusk" | "night";
export const phaseAt = (hour: number): Phase =>
  hour < 5.5 || hour >= 19 ? "night" : hour < 8.5 ? "dawn" : hour < 16.5 ? "day" : "dusk";
export const greetingAt = (hour: number) =>
  hour < 5 ? "Still up" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
