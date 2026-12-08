/* Works out the days of something that repeats. */

export type Every = "day" | "week" | "twoweeks" | "month";
export const EVERY: Record<Every, string> = { day: "Every day", week: "Every week", twoweeks: "Every 2 weeks", month: "Every month" };
export const MAX_REPEATS = 400;

const DAY = 864e5;
const utc = (key: string) => Date.parse(`${key}T00:00:00Z`);
const key = (ms: number) => new Date(ms).toISOString().slice(0, 10);
/** Monday is 0, Sunday is 6. */
export const weekdayOf = (day: string) => (new Date(utc(day)).getUTCDay() + 6) % 7;

/** All days from start up to and including until. `on` picks the weekdays for weekly things. */
export function repeatDays(start: string, every: Every, on: number[], until: string): string[] {
  const out: string[] = [];
  const end = utc(until), from = utc(start);
  if (!(from <= end)) return out;
  if (every === "day") for (let t = from; t <= end && out.length <= MAX_REPEATS; t += DAY) out.push(key(t));
  else if (every === "month") {
    const [y, m, d] = start.split("-").map(Number);
    for (let i = 0; out.length <= MAX_REPEATS; i++) {
      // The 31st becomes the last day in shorter months.
      const last = new Date(Date.UTC(y, m + i, 0)).getUTCDate();
      const t = Date.UTC(y, m - 1 + i, Math.min(d, last));
      if (t > end) break;
      out.push(key(t));
    }
  } else {
    const monday = from - weekdayOf(start) * DAY;
    for (let w = monday; w <= end && out.length <= MAX_REPEATS; w += (every === "week" ? 7 : 14) * DAY)
      for (const n of [...on].sort((a, b) => a - b)) if (w + n * DAY >= from && w + n * DAY <= end) out.push(key(w + n * DAY));
  }
  return out;
}
export const shiftDay = (day: string, by: number) => key(utc(day) + by * DAY);
export const daysBetween = (a: string, b: string) => Math.round((utc(b) - utc(a)) / DAY);
