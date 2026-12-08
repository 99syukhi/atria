import type { Attempt, Block, Course, Part, Study } from "./types";

/* All the rules about passing live here, so every screen gives the same answer. */

export type Scale = { max: number; pass: number };
export type PartState = "passed" | "failed" | "open";
export type CourseState = "passed" | "failed" | "busy";
export type Group = { block: Block | null; parts: Part[] };

const byPosition = (a: { position: number; created_at: string }, b: { position: number; created_at: string }) =>
  a.position - b.position || a.created_at.localeCompare(b.created_at);

export const round1 = (n: number) => Math.round((n + Number.EPSILON) * 10) / 10;

/** The highest grade so far. Resits count if they're better. */
export const best = (p: Part): number | null =>
  p.kind === "number" ? p.attempts.reduce<number | null>((m, a) => (a.v == null ? m : m == null ? a.v : Math.max(m, a.v)), null) : null;

export function partState(p: Part, pass: number): PartState {
  if (!p.attempts.length) return "open";
  if (p.kind === "passfail") return p.attempts.some((a) => a.ok) ? "passed" : "failed";
  const b = best(p);
  return b == null ? "open" : b >= pass ? "passed" : "failed";
}
export const attemptPassed = (p: Part, a: Attempt, pass: number) => (p.kind === "passfail" ? Boolean(a.ok) : (a.v ?? 0) >= pass);

/** Parts sorted into their blocks. Parts without a block come first. */
export function groupsOf(course: Course, blocks: Block[], parts: Part[]): Group[] {
  const mine = parts.filter((p) => p.subject_id === course.id).sort(byPosition);
  const loose = mine.filter((p) => !p.block_id);
  return [
    ...(loose.length ? [{ block: null, parts: loose }] : []),
    ...blocks.filter((b) => b.subject_id === course.id).sort(byPosition).map((block) => ({ block, parts: mine.filter((p) => p.block_id === block.id) })),
  ];
}

const mean = (rows: [value: number, weight: number][]): number | null => {
  const w = rows.reduce((n, r) => n + r[1], 0);
  return w ? rows.reduce((n, r) => n + r[0] * r[1], 0) / w : null;
};
/** Average of the numbers in a block. `fill` pretends every open part gets that grade. */
export const groupAverage = (g: Group, fill?: number) =>
  mean(g.parts.flatMap((p): [number, number][] => {
    const v = p.kind === "number" ? best(p) ?? fill : undefined;
    return v === undefined ? [] : [[v, p.weight]];
  }));
export const courseAverage = (groups: Group[], fill?: number) =>
  mean(groups.flatMap((g): [number, number][] => {
    const v = groupAverage(g, fill);
    return v == null ? [] : [[v, g.block?.weight ?? 1]];
  }));

export type Outcome = { state: CourseState; average: number | null; passed: number; failed: Part[]; open: Part[]; total: number };

/** Where a course stands. `failed` holds the parts that need a resit under this course's rule. */
export function outcome(course: Course, groups: Group[], { pass }: Scale): Outcome {
  const parts = groups.flatMap((g) => g.parts);
  const average = courseAverage(groups);
  const states = new Map(parts.map((p) => [p.id, partState(p, pass)]));
  const open = parts.filter((p) => states.get(p.id) === "open");
  const floor = course.rule === "each" ? pass : course.rule === "minimum" ? course.min_part ?? 0 : -1;
  const failed = parts.filter((p) => (p.kind === "passfail" ? states.get(p.id) === "failed" : (best(p) ?? Infinity) < floor));
  const enough = (a: number | null) => a == null || round1(a) >= pass;
  const averageOk = course.rule === "each" || (course.rule === "blocks" ? groups.every((g) => enough(groupAverage(g))) : enough(average));
  // Nothing is "passed" while parts are still open, or while more grades may follow.
  const complete = parts.length > 0 && !open.length && course.state !== "ongoing";
  return {
    state: !complete ? "busy" : failed.length || !averageOk ? "failed" : "passed",
    average, failed, open, total: parts.length, passed: parts.filter((p) => states.get(p.id) === "passed").length,
  };
}

/** Credits of a course: earned so far, the total, and what its parts add up to. */
export function creditsOf(course: Course, groups: Group[], scale: Scale) {
  const parts = course.rule === "each" ? groups.flatMap((g) => g.parts) : [];
  const sum = (rows: Part[]) => Math.round(rows.reduce((n, p) => n + (p.credits ?? 0), 0) * 100) / 100;
  const inParts = sum(parts);
  const total = course.credits ?? inParts;
  const earned = outcome(course, groups, scale).state === "passed" ? total : Math.min(total, sum(parts.filter((p) => partState(p, scale.pass) === "passed")));
  return { earned, total, inParts };
}

/** The same grade on every open part that brings an average exactly to the pass mark. */
function solve(at: (fill: number) => number | null, pass: number): number | null {
  const zero = at(0), one = at(1);
  if (zero == null || one == null || one - zero < 1e-9) return null;
  return (pass - zero) / (one - zero);
}
const up1 = (n: number) => Math.ceil(n * 10 - 1e-6) / 10;

export type Need = { where: string; grade: number; possible: boolean; count: number };

/** What you need on the parts that are still open. */
export function needs(course: Course, groups: Group[], { max, pass }: Scale): Need[] {
  const low = course.rule === "minimum" ? course.min_part ?? 0 : 0;
  const openIn = (gs: Group[]) => gs.flatMap((g) => g.parts).filter((p) => p.kind === "number" && best(p) == null).length;
  const need = (where: string, gs: Group[], at: (fill: number) => number | null): Need[] => {
    const count = openIn(gs);
    if (!count) return [];
    const x = course.rule === "each" ? pass : solve(at, pass);
    if (x == null) return [];
    const grade = Math.max(up1(x), low, 0);
    return [{ where, grade, possible: grade <= max, count }];
  };
  return course.rule === "blocks"
    ? groups.flatMap((g) => need(g.block?.name ?? "", [g], (f) => groupAverage(g, f)))
    : need("", groups, (f) => courseAverage(groups, f));
}

/* ---------- stats ---------- */

export function statsOf(courses: Course[], blocks: Block[], parts: Part[], scale: Scale) {
  const rows = courses.map((c) => {
    const groups = groupsOf(c, blocks, parts);
    return { result: outcome(c, groups, scale), credits: creditsOf(c, groups, scale) };
  });
  const ids = new Set(courses.map((c) => c.id));
  const mine = parts.filter((p) => ids.has(p.subject_id));
  const graded = mine.filter((p) => p.attempts.length);
  const numbers = mine.flatMap((p) => best(p) ?? []);
  const first = graded.filter((p) => attemptPassed(p, p.attempts[0], scale.pass)).length;

  return {
    credits: rows.reduce((n, r) => n + r.credits.total, 0),
    earned: rows.reduce((n, r) => n + r.credits.earned, 0),
    passed: rows.filter((r) => r.result.state === "passed").length,
    resits: rows.reduce((n, r) => n + r.result.failed.length, 0),
    average: numbers.length ? numbers.reduce((a, b) => a + b, 0) / numbers.length : null,
    graded: graded.length,
    firstTime: graded.length ? Math.round((first / graded.length) * 100) : null,
    history: mine.flatMap((p) => (p.kind === "number" ? p.attempts.flatMap((a, i) => (a.v == null ? [] : [{ day: a.day, value: a.v, name: p.name, resit: i > 0, course: courses.find((c) => c.id === p.subject_id)!.name }])) : []))
      .sort((a, b) => a.day.localeCompare(b.day)),
  };
}

/* ---------- studies and terms ---------- */

/** Courses of one study. Courses without a study belong to the first one. */
export const coursesOf = (study: Study | undefined, studies: Study[], courses: Course[]) =>
  studies.length < 2 || !study ? courses
    : courses.filter((c) => (studies.some((s) => s.id === c.study_id) ? c.study_id : studies[0].id) === study.id);

/** Terms from first to last. "Year 1, Year 2" goes by number, anything else by when you added it. */
export function termsOf(courses: Course[]): string[] {
  const first = new Map<string, string>();
  for (const c of courses) if (!first.has(c.term) || c.created_at < first.get(c.term)!) first.set(c.term, c.created_at);
  const named = [...first].filter(([t]) => t);
  const numbered = new Set(named.map(([t]) => t.replace(/\d+/g, "#").toLowerCase())).size === 1;
  named.sort((a, b) => (numbered ? a[0].localeCompare(b[0], "en", { numeric: true }) : a[1].localeCompare(b[1])));
  return [...named.map(([t]) => t), ...(first.has("") ? [""] : [])];
}

export type Arch = { term: string; credits: number; earned: number; passed: number; courses: number; average: number | null; done: boolean; fill: number; busy: number };

/** One arch per term. fill: how much is earned. busy: how far you are, counting parts you've already passed. */
export function road(courses: Course[], blocks: Block[], parts: Part[], scale: Scale): Arch[] {
  return termsOf(courses).map((term) => {
    const mine = courses.filter((c) => c.term === term);
    const s = statsOf(mine, blocks, parts, scale);
    const size = (c: Course) => (s.credits ? creditsOf(c, groupsOf(c, blocks, parts), scale).total : 1);
    const total = mine.reduce((n, c) => n + size(c), 0);
    const share = mine.reduce((n, c) => {
      const r = outcome(c, groupsOf(c, blocks, parts), scale);
      // With grades added along the way, nobody knows yet how many parts there will be.
      return n + size(c) * (r.state === "passed" ? 1 : c.state === "ongoing" || !r.total ? 0 : r.passed / r.total);
    }, 0);
    const done = s.passed === mine.length;
    const fill = done ? 1 : s.credits ? s.earned / s.credits : s.passed / mine.length;
    return {
      term, credits: s.credits, earned: s.earned, passed: s.passed, courses: mine.length, average: s.average, done,
      // Parts with their own credits already show in the solid fill.
      fill, busy: total ? share / total : 0,
    };
  });
}

/** Passed parts, and terms (per study) where every course is passed. */
export function progressOf(courses: Course[], blocks: Block[], parts: Part[], scale: Scale) {
  const groups = new Map<string, Course[]>();
  for (const c of courses) if (c.term) groups.set(`${c.study_id}/${c.term}`, [...(groups.get(`${c.study_id}/${c.term}`) ?? []), c]);
  return {
    passed: parts.filter((p) => partState(p, scale.pass) === "passed").length,
    terms: [...groups.values()].filter((g) => g.every((c) => outcome(c, groupsOf(c, blocks, parts), scale).state === "passed")).length,
  };
}
