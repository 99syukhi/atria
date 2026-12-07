"use client";

import type { Editor } from "@tiptap/react";
import { ArrowLeft, ChevronLeft, ChevronRight, Feather, Palette } from "lucide-react";
import { useEffect, useState, useSyncExternalStore, type CSSProperties } from "react";
import { KINDS, fontCss, fontScale } from "@/lib/looks";
import { useStore } from "@/lib/store";
import type { Diary, Entry } from "@/lib/types";
import { fromKey, longDay, monthName, shortDay } from "@/lib/util";
import { RichEditor, Toolbar } from "./rich-editor";
import { DeleteButton } from "./ui";

const WIDE = "(min-width: 1101px)";
const watchWide = (cb: () => void) => {
  const m = window.matchMedia(WIDE);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

/** An open diary: two pages side by side, or one on a small screen. The last page is always empty. */
export function Book({ diary, onClose, onEdit }: { diary: Diary; onClose: () => void; onEdit: () => void }) {
  const { data, today, newPage, saveState, flushPages } = useStore();
  const wide = useSyncExternalStore(watchWide, () => window.matchMedia(WIDE).matches, () => true);
  const entries = data.diary_entries
    .filter((e) => e.diary_id === diary.id)
    .sort((a, b) => a.day.localeCompare(b.day) || a.created_at.localeCompare(b.created_at));

  // Opens on the newest page. "new" is the empty one at the end.
  const [at, setAt] = useState(() => entries.at(-1)?.id ?? "new");
  const [turn, setTurn] = useState({ n: 0, dir: "" });
  const [editors, setEditors] = useState<Record<string, Editor | null>>({});
  const [active, setActive] = useState("");

  const found = entries.findIndex((e) => e.id === at);
  const index = found < 0 ? entries.length : found;
  const step = wide ? 2 : 1;
  const first = index - (index % step);
  const shown: (Entry | undefined)[] = Array.from({ length: step }, (_, i) => entries[first + i]);
  const editor = editors[active] && shown.some((e) => e?.id === active) ? editors[active] : editors[shown.findLast((e) => e)?.id ?? ""] ?? null;

  const goTo = (i: number) => {
    if (i < 0 || i > entries.length) return;
    const start = i - (i % step);
    if (start !== first) setTurn({ n: turn.n + 1, dir: start > first ? "next" : "back" });
    setAt(entries[i]?.id ?? "new");
  };
  const write = () => {
    const id = newPage("diary_entries", { diary_id: diary.id, day: today });
    setAt(id);
    setActive(id);
  };

  useEffect(() => {
    // Arrow keys turn pages when you're not typing.
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, select, textarea, [contenteditable=true], dialog, .segmented")) return;
      if (e.key === "ArrowRight") goTo(first + step);
      if (e.key === "ArrowLeft") goTo(first - step);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  return (
    <div className="diary">
      <header className="book-bar">
        <button className="icon-btn" aria-label="Back to the shelf" title="Back to the shelf" onClick={onClose}><ArrowLeft /></button>
        <h1>{diary.name}</h1>
        <span className="save-state" role="status">
          {saveState === "saved" ? "Saved" : saveState === "saving" ? "Saving…" : <>Not saved yet. <button className="text-btn" onClick={flushPages}>Try again</button></>}
        </span>
        {entries.length > 1 && (
          <select aria-label="Go to page" value={entries[index]?.id ?? "new"} onChange={(e) => goTo(e.target.value === "new" ? entries.length : entries.findIndex((x) => x.id === e.target.value))}>
            {entries.map((e, i) => <option key={e.id} value={e.id}>{`${i + 1}. ${shortDay(e.day)}${e.title ? `: ${e.title.slice(0, 40)}` : ""}`}</option>)}
            <option value="new">Empty page</option>
          </select>
        )}
        <button className="icon-btn" aria-label="Change diary" title="Cover, paper and handwriting" onClick={onEdit}><Palette /></button>
      </header>
      <Toolbar editor={editor} />

      <div className="book" data-cover={diary.cover} data-wide={wide} style={{ "--hand": fontCss(diary.font), "--scale": fontScale(diary.font) } as CSSProperties}>
        <button className="turn back" aria-label="Previous page" disabled={first === 0} onClick={() => goTo(first - step)}><ChevronLeft /></button>
        <div className="pages">
          {shown.map((e, i) => e ? (
            <PageView key={e.id} entry={e} diary={diary} number={first + i + 1}
              onEditor={(ed) => { setEditors((all) => (all[e.id] === ed ? all : { ...all, [e.id]: ed })); }} onUse={() => setActive(e.id)}
              onDelete={() => { const j = first + i; setAt(entries[j + 1]?.id ?? entries[j - 1]?.id ?? "new"); }} />
          ) : (
            <section key={`empty${i}`} className="paper sheet empty-sheet" data-paper={diary.paper} aria-label="Empty page">
              {first + i === entries.length && (
                <button className="btn" onClick={write}><Feather />{entries.some((x) => x.day === today) ? "Write another page" : "Write today's page"}</button>
              )}
            </section>
          ))}
          {turn.n > 0 && <i key={turn.n} className="leaf paper" data-dir={turn.dir} data-paper={diary.paper} aria-hidden="true" />}
        </div>
        <button className="turn next" aria-label="Next page" disabled={first + step > entries.length} onClick={() => goTo(first + step)}><ChevronRight /></button>
      </div>
    </div>
  );
}

function PageView({ entry, diary, number, onEditor, onUse, onDelete }: {
  entry: Entry; diary: Diary; number: number; onEditor: (e: Editor | null) => void; onUse: () => void; onDelete: () => void;
}) {
  const { editPage, remove } = useStore();
  const date = fromKey(entry.day);
  return (
    <section className="paper sheet" data-paper={diary.paper} aria-label={`Page ${number}, ${longDay(entry.day)}`} onFocusCapture={onUse} onPointerDownCapture={onUse}>
      <label className="sheet-date" title="Change the date">
        <b>{date.getDate()}</b>
        <span>{longDay(entry.day).split(",")[0]}<br />{monthName(entry.day)}</span>
        <input type="date" aria-label="Date" required value={entry.day}
          onClick={(e) => { try { e.currentTarget.showPicker(); } catch {} }}
          onChange={(e) => e.target.value && editPage("diary_entries", entry.id, { day: e.target.value })} />
      </label>
      <div className="sheet-scroll">
        <input className="sheet-title" aria-label="Title" placeholder="Title" maxLength={300} value={entry.title} onChange={(e) => editPage("diary_entries", entry.id, { title: e.target.value })} />
        <RichEditor doc={entry.doc} text={entry.body} label="Diary page" placeholder={KINDS[diary.kind].prompt}
          onEditor={onEditor} onChange={(doc, body) => editPage("diary_entries", entry.id, { doc, body })} />
      </div>
      <footer><span>{number}</span><DeleteButton what="page" onDelete={() => { onDelete(); void remove("diary_entries", entry.id); }} /></footer>
    </section>
  );
}
