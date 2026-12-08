"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import type { Project } from "@/lib/types";
import { relativeDay } from "@/lib/util";
import { SpaceTag } from "./ui";

/** Nearest deadline first, then the one you touched last. */
export const byDue = (a: Project, b: Project) =>
  (a.due ?? "9999").localeCompare(b.due ?? "9999") || b.updated_at.localeCompare(a.updated_at);

/** Makes a project and opens its note right away. */
export function useNewProject() {
  const { newPage, newSpace } = useStore();
  const router = useRouter();
  return () => router.push(`/projects?open=${newPage("projects", { space: newSpace, status: "active", due: null })}`);
}

export function ProjectRow({ project: p }: { project: Project }) {
  const { today } = useStore();
  const text = p.body.trim().split("\n")[0];
  return (
    <li>
      <Link href={`/projects?open=${p.id}`}>
        <i className="initial" data-space={p.space} aria-hidden="true">{(p.title.trim()[0] ?? "?").toUpperCase()}</i>
        <span><strong>{p.title || "Untitled project"}</strong>{text && <small>{text}</small>}</span>
        <span className="project-end">
          {p.due && <span className={p.due < today && p.status !== "done" ? "late" : ""}>{relativeDay(p.due, today)}</span>}
          <SpaceTag space={p.space} />
        </span>
      </Link>
    </li>
  );
}
