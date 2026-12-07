"use client";

import { Plus } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Book } from "@/components/book";
import { BookCover } from "@/components/book-cover";
import { DeleteButton, Dialog } from "@/components/ui";
import { COVERS, FONTS, KINDS, PAPERS, fontCss } from "@/lib/looks";
import { useStore } from "@/lib/store";
import type { Diary, DiaryKind, Paper } from "@/lib/types";
import { plural } from "@/lib/util";

export default function DiaryPage() {
  const { data } = useStore();
  const router = useRouter();
  const openId = useSearchParams().get("open");
  const [edit, setEdit] = useState<Partial<Diary> | null>(null);
  const diary = data.diaries.find((d) => d.id === openId);

  return (
    <>
      {diary ? (
        <Book key={diary.id} diary={diary} onClose={() => router.push("/diary")} onEdit={() => setEdit(diary)} />
      ) : (
        <>
          <header className="page-head"><h1>Diary</h1><button className="btn" onClick={() => setEdit({})}><Plus />New diary</button></header>
          <ul className="shelf">
            {data.diaries.map((d) => {
              const pages = data.diary_entries.filter((e) => e.diary_id === d.id).length;
              return (
                <li key={d.id}>
                  <button aria-label={`Open ${d.name}, ${plural(pages, "page")}`} onClick={() => router.push(`/diary?open=${d.id}`)}><BookCover {...d} pages={pages} /></button>
                </li>
              );
            })}
            {!data.diaries.length && <li className="shelf-empty"><p>Your shelf is empty. Make a diary for your days, dreams, trips or anything else.</p></li>}
          </ul>
        </>
      )}
      {edit && <DiaryDialog diary={edit} onClose={() => setEdit(null)} onMade={(id) => router.push(`/diary?open=${id}`)} onGone={() => router.push("/diary")} />}
    </>
  );
}

function DiaryDialog({ diary, onClose, onMade, onGone }: { diary: Partial<Diary>; onClose: () => void; onMade: (id: string) => void; onGone: () => void }) {
  const { add, update, remove } = useStore();
  const [f, setF] = useState({
    name: diary.name ?? "", kind: diary.kind ?? ("daily" as DiaryKind),
    cover: diary.cover ?? KINDS.daily.cover, paper: diary.paper ?? KINDS.daily.paper, font: diary.font ?? KINDS.daily.font,
  });
  const set = (c: Partial<typeof f>) => setF({ ...f, ...c });
  const name = f.name.trim() || KINDS[f.kind].name;
  // A new diary takes on the style that suits its type. You can still change everything.
  const setKind = (kind: DiaryKind) => {
    const { cover, paper, font } = KINDS[kind];
    set(diary.id ? { kind } : { kind, cover, paper, font });
  };

  function submit(e: FormEvent) {
    e.preventDefault();
    if (diary.id) void update("diaries", diary.id, { ...f, name });
    else onMade(add("diaries", { ...f, name }).id);
    onClose();
  }
  return (
    <Dialog title={diary.id ? "Change diary" : "New diary"} onClose={onClose}>
      <form onSubmit={submit} className="form">
        <div className="diary-form">
          <BookCover {...f} name={name} pages={20} />
          <div className="form">
            <label>Name<input maxLength={60} placeholder={KINDS[f.kind].name} value={f.name} onChange={(e) => set({ name: e.target.value })} /></label>
            <label>Type
              <select value={f.kind} onChange={(e) => setKind(e.target.value as DiaryKind)}>{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
            </label>
            <label>Handwriting
              <select value={f.font} style={{ fontFamily: fontCss(f.font) }} onChange={(e) => set({ font: e.target.value })}>{Object.entries(FONTS).map(([k, v]) => <option key={k} value={k} style={{ fontFamily: v.css }}>{v.label}</option>)}</select>
            </label>
          </div>
        </div>
        <div className="field">Cover
          <div className="cover-pick" role="radiogroup" aria-label="Cover">
            {Object.entries(COVERS).map(([k, l]) => <label key={k} title={l} data-cover={k}><input type="radio" name="cover" aria-label={l} checked={f.cover === k} onChange={() => set({ cover: k })} /></label>)}
          </div>
        </div>
        <div className="field">Paper
          <div className="paper-pick" role="radiogroup" aria-label="Paper">
            {(Object.entries(PAPERS) as [Paper, string][]).map(([k, l]) => <label key={k}><input type="radio" name="paper" checked={f.paper === k} onChange={() => set({ paper: k })} /><i className="paper" data-paper={k} />{l}</label>)}
          </div>
        </div>
        <footer>
          {diary.id && <DeleteButton what="diary and all its pages" onDelete={() => { onGone(); void remove("diaries", diary.id!); onClose(); }} />}
          <button className="btn">{diary.id ? "Save" : "Make diary"}</button>
        </footer>
      </form>
    </Dialog>
  );
}
