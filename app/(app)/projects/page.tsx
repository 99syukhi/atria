"use client";

import type { Editor } from "@tiptap/react";
import { ArrowLeft, Plus } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ProjectRow, byDue, useNewProject } from "@/components/projects";
import { RichEditor, Toolbar } from "@/components/rich-editor";
import { DeleteButton, SpacePicker } from "@/components/ui";
import { useStore } from "@/lib/store";
import { STATUS_LABEL, type Project, type ProjectStatus } from "@/lib/types";

export default function Projects() {
  const { data, inSpace } = useStore();
  const openId = useSearchParams().get("open");
  const newProject = useNewProject();
  const open = data.projects.find((p) => p.id === openId);
  if (open) return <ProjectNote key={open.id} project={open} />;

  const projects = data.projects.filter(inSpace).sort(byDue);
  const groups = (Object.keys(STATUS_LABEL) as ProjectStatus[]).map((s) => [s, projects.filter((p) => p.status === s)] as const);
  return (
    <>
      <header className="page-head"><h1>Projects</h1><button className="btn" onClick={newProject}><Plus />New project</button></header>
      {projects.length ? (
        <div className="project-lists">
          {groups.filter(([, rows]) => rows.length).map(([s, rows]) => (
            <section key={s} className="panel">
              <header><h2>{STATUS_LABEL[s]}</h2></header>
              <ul className="projects">{rows.map((p) => <ProjectRow key={p.id} project={p} />)}</ul>
            </section>
          ))}
        </div>
      ) : <p className="empty panel">No projects here yet. Each project has its own note for plans, checklists and tables.</p>}
    </>
  );
}

function ProjectNote({ project: p }: { project: Project }) {
  const { editPage, flushPages, saveState, remove } = useStore();
  const router = useRouter();
  const [editor, setEditor] = useState<Editor | null>(null);
  const title = useRef<HTMLInputElement>(null);
  const isNew = useRef(!p.title && !p.body);
  const edit = (changes: Partial<Project>) => editPage("projects", p.id, changes);

  useEffect(() => { if (isNew.current) title.current?.focus(); }, []);

  return (
    <section className="note-editor panel project-note">
      <div className="note-bar">
        <button className="icon-btn" aria-label="All projects" title="All projects" onClick={() => router.push("/projects")}><ArrowLeft /></button>
        <select aria-label="Status" value={p.status} onChange={(e) => edit({ status: e.target.value as ProjectStatus })}>
          {Object.entries(STATUS_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <label className="due">Deadline<input type="date" value={p.due ?? ""} onChange={(e) => edit({ due: e.target.value || null })} /></label>
        <SpacePicker name="project-space" value={p.space} onChange={(space) => edit({ space })} />
        <span className="save-state" role="status">
          {saveState === "saved" ? "Saved" : saveState === "saving" ? "Saving…" : <>Not saved yet. <button className="text-btn" onClick={flushPages}>Try again</button></>}
        </span>
        <DeleteButton what="project" onDelete={() => { router.push("/projects"); void remove("projects", p.id); }} />
      </div>
      <Toolbar editor={editor} />
      <div className="note-scroll">
        <input ref={title} className="note-title" aria-label="Project name" placeholder="Project name" maxLength={300} value={p.title} onChange={(e) => edit({ title: e.target.value })} />
        <RichEditor doc={p.doc} text={p.body} label="Project note" placeholder="Plans, steps, ideas. It saves by itself."
          onEditor={setEditor} onChange={(doc, body) => edit({ doc, body })} />
      </div>
    </section>
  );
}
