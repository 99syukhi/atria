"use client";

import { Pencil, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { DeleteButton, Dialog, SpacePicker, SpaceTag, StarButton } from "@/components/ui";
import { useStore } from "@/lib/store";
import type { Link } from "@/lib/types";
import { cleanUrl, hostOf } from "@/lib/util";

export default function Links() {
  const { data, inSpace, update } = useStore();
  const [open, setOpen] = useState<Partial<Link> | null>(null);
  const links = data.links.filter(inSpace).sort((a, b) => Number(b.important) - Number(a.important) || a.title.localeCompare(b.title));
  return (
    <>
      <header className="page-head"><h1>Links</h1><button className="btn" onClick={() => setOpen({})}><Plus />Add link</button></header>
      {links.length ? (
        <ul className="tiles big">
          {links.map((l) => (
            <li key={l.id}>
              <a href={l.url} target="_blank" rel="noopener noreferrer">
                <i className="initial" data-space={l.space} aria-hidden="true">{l.title[0].toUpperCase()}</i>
                <span><strong>{l.title}</strong><small>{hostOf(l.url)}</small><SpaceTag space={l.space} /></span>
              </a>
              <div className="tile-actions">
                <StarButton on={l.important} onClick={() => void update("links", l.id, { important: !l.important })} />
                <button className="icon-btn" aria-label={`Edit ${l.title}`} onClick={() => setOpen(l)}><Pencil /></button>
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="empty panel">Save your school portal, email, shared folders or work tools. Starred links show on your dashboard.</p>}
      {open && <LinkDialog link={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function LinkDialog({ link, onClose }: { link: Partial<Link>; onClose: () => void }) {
  const { add, update, remove, newSpace } = useStore();
  const [f, setF] = useState({ url: link.url ?? "", title: link.title ?? "", space: link.space ?? newSpace, important: link.important ?? false });
  const [error, setError] = useState("");

  function submit(e: FormEvent) {
    e.preventDefault();
    const url = cleanUrl(f.url);
    if (!url) return setError("That doesn't look like a web address. Try something like school.com");
    const row = { ...f, url, title: f.title.trim() || hostOf(url) };
    if (link.id) void update("links", link.id, row);
    else add("links", row);
    onClose();
  }
  return (
    <Dialog title={link.id ? "Edit link" : "Add link"} onClose={onClose}>
      <form onSubmit={submit} className="form">
        <label>Web address<input required inputMode="url" autoCapitalize="none" maxLength={1900} value={f.url} aria-invalid={Boolean(error)} onChange={(e) => { setF({ ...f, url: e.target.value }); setError(""); }} /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <label>Name<input maxLength={200} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></label>
        <div className="field">Space<SpacePicker name="link-space" value={f.space} onChange={(space) => setF({ ...f, space })} /></div>
        <label className="check"><input type="checkbox" checked={f.important} onChange={(e) => setF({ ...f, important: e.target.checked })} />Show on my dashboard</label>
        <footer>
          {link.id && <DeleteButton what="link" onDelete={() => { void remove("links", link.id!); onClose(); }} />}
          <button className="btn">{link.id ? "Save" : "Add"}</button>
        </footer>
      </form>
    </Dialog>
  );
}
