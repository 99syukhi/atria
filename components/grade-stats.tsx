"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { statsOf } from "@/lib/grades";
import { useStore } from "@/lib/store";
import type { Course } from "@/lib/types";
import { fromKey, oneDecimal, shortDay } from "@/lib/util";
import { gradeText, useScale } from "./grades";

export function GradeStats({ courses, total, children }: { courses: Course[]; total: number; children?: ReactNode }) {
  const { data } = useStore();
  const scale = useScale();
  const s = statsOf(courses, data.course_blocks, data.course_parts, scale);
  return (
    <>
      <section className="panel">
        <header><h2>Stats</h2></header>
        <div className="stat-row">
          {total > 0 && <div><b>{gradeText(s.earned)}</b><span>of {gradeText(total)} EC earned</span></div>}
          <div><b>{s.passed} of {courses.length}</b><span>courses passed</span></div>
          <div><b>{s.average === null ? "–" : oneDecimal(s.average)}</b><span>average grade</span></div>
          <div><b>{s.firstTime === null ? "–" : `${s.firstTime}%`}</b><span>passed first time</span></div>
          <div><b>{s.resits}</b><span>{s.resits === 1 ? "resit to do" : "resits to do"}</span></div>
        </div>
        {!s.graded && <p className="empty">Fill in your first grade and the numbers start moving.</p>}
      </section>
      {children}
      {new Set(s.history.map((h) => h.day)).size > 2 && (
        <section className="panel"><header><h2>Your grades over time</h2></header><Timeline points={s.history} max={scale.max} pass={scale.pass} /></section>
      )}
    </>
  );
}

type Point = ReturnType<typeof statsOf>["history"][number];

/** Every grade as a dot, with the pass mark as a line. Resits are open dots. */
function Timeline({ points, max, pass }: { points: Point[]; max: number; pass: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  const [on, setOn] = useState<number | null>(null);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(box.current!);
    return () => ro.disconnect();
  }, []);
  const H = 210, L = 30, R = 14, T = 12, Bt = 28;
  const from = fromKey(points[0].day).getTime(), to = fromKey(points.at(-1)!.day).getTime();
  const x = (day: string) => L + ((fromKey(day).getTime() - from) / Math.max(1, to - from)) * (w - L - R);
  const y = (v: number) => T + (1 - v / max) * (H - T - Bt);
  const hit = on === null ? null : points[on];
  return (
    <div className="timeline" ref={box} onMouseLeave={() => setOn(null)}>
      {w > 0 && (
        <svg role="img" aria-label={`${points.length} grades from ${shortDay(points[0].day)} to ${shortDay(points.at(-1)!.day)}`}>
          {[0, max / 2, max].map((v) => <g key={v}><line x1={L} x2={w - R} y1={y(v)} y2={y(v)} stroke="var(--line)" strokeOpacity=".6" /><text x={L - 8} y={y(v) + 4} textAnchor="end">{gradeText(v)}</text></g>)}
          <line x1={L} x2={w - R} y1={y(pass)} y2={y(pass)} stroke="var(--ink)" strokeWidth="2" strokeDasharray="5 5" />
          <text x={L} y={H - 6}>{shortDay(points[0].day)}</text><text x={w - R} y={H - 6} textAnchor="end">{shortDay(points.at(-1)!.day)}</text>
          {points.map((p, i) => (
            <g key={i} tabIndex={0} role="img" aria-label={`${p.course}, ${p.name}: ${gradeText(p.value)}`} onMouseEnter={() => setOn(i)} onFocus={() => setOn(i)} onBlur={() => setOn(null)} onClick={() => setOn(i)}>
              <circle cx={x(p.day)} cy={y(p.value)} r="13" fill="transparent" />
              <circle cx={x(p.day)} cy={y(p.value)} r="5.5" fill={p.resit ? "var(--surface)" : "var(--leaf)"} stroke={p.resit ? "var(--leaf)" : "var(--surface)"} strokeWidth={p.resit ? 2.5 : 2} />
            </g>
          ))}
        </svg>
      )}
      {hit && <div className="tip" style={{ left: Math.min(Math.max(x(hit.day), 100), w - 100), top: Math.max(y(hit.value), 62) }}><b>{gradeText(hit.value)}</b> {hit.name}{hit.resit && " (resit)"}<br />{hit.course}, {shortDay(hit.day)}</div>}
    </div>
  );
}
