"use client";

import { ArrowLeft, Plus, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { DeleteButton, SpacePicker, SpaceTag, StarButton } from "@/components/ui";
import type { Editor } from "@tiptap/react";
import { RichEditor, Toolbar } from "@/components/rich-editor";
import { useStore } from "@/lib/store";

export default function Notes() {
  const { data, inSpace, newSpace, newPage, editPage, flushPages, saveState, remove } = useStore();
  const [id, setId] = useState<string | null>(null);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [find, setFind] = useState("");
  const title = useRef<HTMLInputElement>(null);
  const justMade = useRef(false);

  useEffect(() => setId(new URLSearchParams(window.location.search).get("id")), []);
  useEffect(() => {
    if (justMade.current) title.current?.focus();
    justMade.current = false;
  }, [id]);

  const q = find.trim().toLowerCase();
  const notes = data.notes
    .filter((n) => (inSpace(n) || n.id === id) && (!q || `${n.title} ${n.body}`.toLowerCase().includes(q)))
    .sort((a, b) => Number(b.important) - Number(a.important) || b.updated_at.localeCompare(a.updated_at));
  const note = data.notes.find((n) => n.id === id);

  const create = () => { justMade.current = true; setFind(""); setId(newPage("notes", { space: newSpace, important: false })); };

  return (
    <div className="notes" data-open={Boolean(note)}>
      <section className="note-list">
        <header className="page-head"><h1>Notes</h1><button className="btn" onClick={create}><Plus />New note</button></header>
        <label className="search"><Search /><input type="search" aria-label="Search notes" placeholder="Search notes" value={find} onChange={(e) => setFind(e.target.value)} /></label>
        <ul>
          {notes.map((n) => (
            <li key={n.id}>
              <button aria-current={n.id === id} onClick={() => setId(n.id)}>
                <strong>{n.important && <span className="mini-star" aria-label="Important">★</span>}{n.title || "Untitled"}</strong>
                <span>{n.body.trim().slice(0, 120) || "Empty note"}</span>
                <SpaceTag space={n.space} />
              </button>
            </li>
          ))}
        </ul>
        {!notes.length && <p className="empty">{q ? "No notes match that." : "No notes here yet."}</p>}
      </section>

      <section className="note-editor panel">
        {note ? (
          <>
            <div className="note-bar">
              <button className="icon-btn only-phone" aria-label="Back to notes" onClick={() => setId(null)}><ArrowLeft /></button>
              <SpacePicker name="note-space" value={note.space} onChange={(space) => editPage("notes", note.id, { space })} />
              <span className="save-state" role="status">
                {saveState === "saved" ? "Saved" : saveState === "saving" ? "Saving…" : <>Not saved yet. <button className="text-btn" onClick={flushPages}>Try again</button></>}
              </span>
              <StarButton on={note.important} onClick={() => editPage("notes", note.id, { important: !note.important })} />
              <DeleteButton key={note.id} what="note" onDelete={() => { void remove("notes", note.id); setId(null); }} />
            </div>
            <Toolbar editor={editor} />
            <div className="note-scroll">
            <input ref={title} className="note-title" aria-label="Title" placeholder="Title" maxLength={300} value={note.title} onChange={(e) => editPage("notes", note.id, { title: e.target.value })} />
            <RichEditor key={note.id} doc={note.doc} text={note.body} label="Note" placeholder="Start writing. It saves by itself."
              onEditor={setEditor} onChange={(doc, body) => editPage("notes", note.id, { doc, body })} />
            </div>
          </>
        ) : (
          <div className="note-none"><p>Pick a note, or start a new one.</p><button className="btn" onClick={create}><Plus />New note</button></div>
        )}
      </section>
    </div>
  );
}
