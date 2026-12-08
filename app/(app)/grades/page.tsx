"use client";

import { ArrowLeft, Plus } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { GradeStats } from "@/components/grade-stats";
import { CourseDialog, CourseRow, CreditsDialog, PartDialog, PartRow, RULES, gradeText, useScale } from "@/components/grades";
import { ComingUp, Road, StudyDialog, studyOf } from "@/components/studies";
import { DeleteButton, Dialog } from "@/components/ui";
import { coursesOf, creditsOf, groupAverage, groupsOf, needs, outcome, statsOf, termsOf, type Group } from "@/lib/grades";
import { useStore } from "@/lib/store";
import type { Block, Course, Study } from "@/lib/types";
import { oneDecimal, plural, toNumber } from "@/lib/util";

export default function Grades() {
  const { data } = useStore();
  const router = useRouter();
  const query = useSearchParams();
  const [adding, setAdding] = useState(query.has("new"));
  const [studyDialog, setStudyDialog] = useState<Study | "new" | "first" | null>(null);
  const { studies } = data;
  const scale = useScale();
  // No study picked means everything together.
  const study = studies.find((s) => s.id === query.get("study"));
  const open = data.subjects.find((c) => c.id === query.get("open"));
  if (open) return <CourseView key={open.id} course={open} />;

  const mine = study ? coursesOf(study, studies, data.subjects) : data.subjects;
  const groups = (study ? [study] : studies.length ? studies : [undefined])
    .map((s) => ({ study: s, courses: coursesOf(s, studies, data.subjects) })).filter((g) => g.courses.length);
  // The credits you set for a study, or else what its courses add up to.
  const total = groups.reduce((n, g) => n + (g.study?.credits ?? statsOf(g.courses, data.course_blocks, data.course_parts, scale).credits), 0);
  return (
    <>
      <header className="page-head">
        <h1>Grades</h1>
        {studies.length > 0 && (
          <select aria-label="Study" value={study?.id ?? ""} onChange={(e) => router.replace(e.target.value ? `/grades?study=${e.target.value}` : "/grades")}>
            <option value="">Everything</option>{studies.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        )}
        {data.subjects.length > 0 && <button className="btn quiet" onClick={() => setStudyDialog("new")}>Add a study</button>}
        <button className="btn" onClick={() => setAdding(true)}><Plus />New course</button>
      </header>
      {mine.length ? (
        <div className="grades-page">
          <div>
            <ComingUp study={study} />
            {groups.map((g) => {
              const terms = termsOf(g.courses).reverse();
              return (
                <div key={g.study?.id ?? "all"} className="study-group">
                  {g.study && !study && <h2 className="study-name">{g.study.name}</h2>}
                  {terms.map((t) => (
                    <section key={t} className="panel">
                      <header><h2>{t || (terms.length > 1 ? "No semester" : "Courses")}</h2></header>
                      <ul className="courses">{g.courses.filter((c) => c.term === t).map((c) => <CourseRow key={c.id} course={c} from={study?.id} />)}</ul>
                    </section>
                  ))}
                </div>
              );
            })}
          </div>
          <div>
            <GradeStats courses={mine} total={total}>
              {groups.map((g) => <Road key={g.study?.id ?? "all"} study={g.study} named={groups.length > 1} onEdit={() => setStudyDialog(g.study ?? "first")} />)}
            </GradeStats>
          </div>
        </div>
      ) : (
        <p className="empty panel">
          Add a course and say how it's graded: with blocks, with fixed parts like exams and reports, or grade by grade. Your next course can copy the same setup.
          {study && <> <button className="text-btn" onClick={() => setStudyDialog(study)}>Change this study</button></>}
        </p>
      )}
      {adding && <CourseDialog course={null} study={study ?? studies[0]} onClose={() => setAdding(false)} onMade={(id) => router.push(`/grades?open=${id}${study ? `&study=${study.id}` : ""}`)} />}
      {studyDialog && <StudyDialog study={studyDialog} onClose={() => setStudyDialog(null)} onShow={(id) => router.replace(id ? `/grades?study=${id}` : "/grades")} />}
    </>
  );
}

function CourseView({ course }: { course: Course }) {
  const { data, add } = useStore();
  const router = useRouter();
  const scale = useScale();
  const [editing, setEditing] = useState(false);
  const [credits, setCredits] = useState(false);
  const [partId, setPartId] = useState<string | null>(null);
  const [block, setBlock] = useState<Block | null>(null);
  const groups = groupsOf(course, data.course_blocks, data.course_parts);
  const part = data.course_parts.find((p) => p.id === partId);
  const hasBlocks = groups.some((g) => g.block);
  const shown: Group[] = groups.length ? groups : [{ block: null, parts: [] }];
  const study = studyOf(course, data.studies);
  // Back to the list you came from.
  const from = useSearchParams().get("study");
  const back = () => router.push(from ? `/grades?study=${from}` : "/grades");

  return (
    <>
      <header className="page-head course-head">
        <button className="icon-btn" aria-label="All grades" title="All grades" onClick={back}><ArrowLeft /></button>
        <h1>{course.name}</h1>
        <span>{[course.term, course.credits ? `${gradeText(course.credits)} EC` : ""].filter(Boolean).join(", ")}</span>
        {course.rule === "each" && groups.some((g) => g.parts.length) && <button className="btn quiet" onClick={() => setCredits(true)}>EC per part</button>}
        <button className="btn quiet" onClick={() => setEditing(true)}>Change course</button>
      </header>
      <Verdict course={course} groups={groups} />
      <div className="course-blocks">
        {shown.map((g) => (
          <section key={g.block?.id ?? "loose"} className="panel">
            <header>
              <h2>{g.block?.name ?? (hasBlocks ? "Other parts" : "Grades")}</h2>
              <BlockAverage course={course} group={g} show={hasBlocks} pass={scale.pass} />
              {g.block && <button className="text-btn" onClick={() => setBlock(g.block)}>Edit</button>}
            </header>
            <ul>{g.parts.map((p) => <PartRow key={p.id} part={p} course={course} onEdit={() => setPartId(p.id)} />)}</ul>
            <AddLine label={course.state === "planned" ? "Add a part" : "What's the grade for?"} onAdd={(name) =>
              add("course_parts", { subject_id: course.id, block_id: g.block?.id ?? null, name, kind: "number", weight: 1, credits: null, position: Math.max(-1, ...g.parts.map((p) => p.position)) + 1, attempts: [] })} />
          </section>
        ))}
        <section className="panel">
          <header><h2>Add a block</h2></header>
          <p className="empty">For periods, or for categories like homework and tests.</p>
          <AddLine label="Name of the block" onAdd={(name) =>
            add("course_blocks", { subject_id: course.id, name: name.slice(0, 80), weight: 1, position: Math.max(-1, ...groups.map((g) => g.block?.position ?? -1)) + 1 })} />
        </section>
      </div>
      {editing && <CourseDialog course={course} study={study} onClose={() => setEditing(false)} onGone={back} />}
      {credits && <CreditsDialog course={course} onClose={() => setCredits(false)} />}
      {part && <PartDialog key={part.id} part={part} course={course} onClose={() => setPartId(null)} />}
      {block && <BlockDialog block={block} course={course} onClose={() => setBlock(null)} />}
    </>
  );
}

function BlockAverage({ course, group, show, pass }: { course: Course; group: Group; show: boolean; pass: number }) {
  const a = groupAverage(group);
  if (!show || course.rule === "each" || a === null) return null;
  return <b className="mark" data-state={course.rule === "blocks" && Number(oneDecimal(a)) < pass ? "failed" : "plain"} title="Average so far">{oneDecimal(a)}</b>;
}

/** The answer to "how am I doing, and what do I need?" */
function Verdict({ course, groups }: { course: Course; groups: Group[] }) {
  const scale = useScale();
  const r = outcome(course, groups, scale);
  const ec = creditsOf(course, groups, scale);
  const wanted = needs(course, groups, scale);
  const nameOf = (id: string) => {
    const g = groups.find((x) => x.parts.some((p) => p.id === id))!;
    return `${g.parts.find((p) => p.id === id)!.name}${g.block ? ` (${g.block.name})` : ""}`;
  };
  const other = r.open.filter((p) => p.kind === "passfail").length;

  const title = r.state === "passed" ? `Passed${ec.total ? `, ${gradeText(ec.total)} EC earned` : ""}`
    : r.state === "failed" ? (r.failed.length ? "Not passed yet" : `Not passed: your average is ${course.rule === "blocks" ? "too low in a block" : oneDecimal(r.average!)}`)
    : !r.total ? "No grades yet"
    : course.rule === "each" ? `${r.passed} of ${r.total} parts passed`
    : r.average === null ? `${plural(r.open.length, "part")} to go` : `${oneDecimal(r.average)} on average so far`;

  return (
    <section className="verdict" role="status">
      <h2>{title}</h2>
      {r.state !== "passed" && ec.inParts > 0 && <p>{gradeText(ec.earned)} of {gradeText(ec.total)} EC earned.</p>}
      {r.failed.length > 0 && <p>Resit needed: {r.failed.map((p) => nameOf(p.id)).join(", ")}.</p>}
      {wanted.map((n) => {
        const on = `${n.count === 1 ? "the part that's still open" : course.rule === "each" ? `each of the ${n.count} parts still open` : `the ${n.count} open parts`}${n.where ? ` in ${n.where}` : ""}`;
        return (
          <p key={n.where}>
            {!n.possible ? `You can't reach ${gradeText(scale.pass)} any more with ${on}. You'd need a resit.`
              : n.grade <= 0 ? `You already have enough${n.where ? ` in ${n.where}` : ""}, whatever you get on ${on}.`
              : `You need ${course.rule === "each" || n.count === 1 ? "at least" : "an average of about"} ${oneDecimal(n.grade)} on ${on}.`}
          </p>
        );
      })}
      {other > 0 && <p>{plural(other, "pass or fail part")} still to pass.</p>}
      {course.state === "ongoing" && r.total > 0 && <p>When no more grades are coming, set this course to finished under “Change course”.</p>}
      <small>{RULES[course.rule]}{course.rule === "minimum" ? ` (${gradeText(course.min_part ?? 0)})` : ""}. Pass mark {gradeText(scale.pass)}.</small>
    </section>
  );
}

function AddLine({ label, onAdd }: { label: string; onAdd: (name: string) => void }) {
  const [name, setName] = useState("");
  return (
    <form className="add-line" onSubmit={(e) => { e.preventDefault(); if (name.trim()) onAdd(name.trim()); setName(""); }}>
      <input aria-label={label} placeholder={label} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
      <button className="icon-btn solid" aria-label={`${label}: add`}><Plus /></button>
    </form>
  );
}

function BlockDialog({ block, course, onClose }: { block: Block; course: Course; onClose: () => void }) {
  const { update, remove } = useStore();
  const [name, setName] = useState(block.name);
  const [weight, setWeight] = useState(gradeText(block.weight));
  const [error, setError] = useState("");
  function submit(e: FormEvent) {
    e.preventDefault();
    const w = toNumber(weight);
    if (!w || w > 1000) return setError("“Counts” should be a number like 1, 2 or 40.");
    void update("course_blocks", block.id, { name: name.trim() || block.name, weight: w });
    onClose();
  }
  return (
    <Dialog title={block.name} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <label>Name<input required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} /></label>
        {(course.rule === "average" || course.rule === "minimum") && <label>Counts<small>2 counts twice. Percentages like 40 work too.</small><input required inputMode="decimal" value={weight} onChange={(e) => { setWeight(e.target.value); setError(""); }} /></label>}
        {error && <p className="error" role="alert">{error}</p>}
        <footer><DeleteButton what="block and its grades" onDelete={() => { onClose(); void remove("course_blocks", block.id); }} /><button className="btn">Save</button></footer>
      </form>
    </Dialog>
  );
}
