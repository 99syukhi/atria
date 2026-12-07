import { fontCss } from "@/lib/looks";
import type { DiaryKind } from "@/lib/types";

/* The little drawing in the arch on each cover. */
const EMBLEM: Record<DiaryKind, React.ReactNode> = {
  daily: <><circle cx="40" cy="52" r="13" />{Array.from({ length: 12 }, (_, i) => <path key={i} d="M40 33V27" transform={`rotate(${i * 30} 40 52)`} />)}</>,
  gratitude: <>{[0, 60, 120, 180, 240, 300].map((r) => <ellipse key={r} cx="40" cy="34" rx="6.5" ry="10" transform={`rotate(${r} 40 45)`} />)}<circle cx="40" cy="45" r="4" className="solid" /><path d="M40 58V84M40 76Q52 74 54 64Q42 64 40 76" /></>,
  dreams: <><path d="M48 32A20 20 0 1 0 60 62A17 17 0 0 1 48 32Z" /><path d="M58 34v8M54 38h8M26 30v6M23 33h6M62 74v6M59 77h6" /></>,
  travel: <><path d="M14 80L33 46L44 64L52 52L67 80Z" /><path d="M27 57l6 5 5-6" /><circle cx="54" cy="36" r="6" /></>,
  reading: <><path d="M40 44C32 37 22 37 15 40V72C22 69 32 69 40 76C48 69 58 69 65 72V40C58 37 48 37 40 44ZM40 44V76" /><path d="M40 34V26M30 33L27 27M50 33L53 27" /></>,
  free: <><path d="M26 78L30 64L54 34L62 41L38 70Z" /><path d="M49 40L57 47M26 78L33 75" /></>,
};

type Look = { name: string; kind: DiaryKind; cover: string; font: string };

export function BookCover({ name, kind, cover, font, pages = 0 }: Look & { pages?: number }) {
  return (
    <span className="cover" data-cover={cover} style={{ "--thick": `${Math.min(14, 5 + pages / 6)}px` } as React.CSSProperties}>
      <svg viewBox="0 0 80 96" aria-hidden="true"><path className="window" d="M8 92V40A32 32 0 0 1 72 40V92Z" />{EMBLEM[kind]}</svg>
      <span className="cover-label" style={{ fontFamily: fontCss(font) }}>{name || "Untitled"}</span>
    </span>
  );
}
