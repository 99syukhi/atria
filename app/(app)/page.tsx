"use client";

import { Pause, Play, Plus } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Plant } from "@/components/courtyard";
import { LookBack } from "@/components/look-back";
import { MyCourtyard } from "@/components/my-courtyard";
import { ProjectRow, byDue, useNewProject } from "@/components/projects";
import { TaskDialog, TaskRow, type TaskDraft } from "@/components/tasks";
import { SpaceTag } from "@/components/ui";
import { useStore } from "@/lib/store";
import { isEvent } from "@/lib/types";
import { readySound, timeLeft, useTick, useTimer } from "@/lib/timer";
import { addDays, byWhen, clock, dayKey, duration, fromKey, greetingAt, habitStats, hostOf, isLate, longDay, plural } from "@/lib/util";

export default function Dashboard() {
  const { data, today, inSpace, newSpace, space, add } = useStore();
  const [open, setOpen] = useState<TaskDraft | null>(null);
  const [quick, setQuick] = useState("");

  const tasks = data.tasks.filter(inSpace).sort(byWhen);
  const late = tasks.filter((t) => isLate(t, today));
  const now = tasks.filter((t) => t.day === today);
  const left = now.filter((t) => !t.done_at && !isEvent(t)).length;
  const events = now.filter(isEvent).length;
  const soon = tasks.filter((t) => t.day && t.day > today && t.day <= addDays(today, 14) && !t.done_at && !(t.series_id && isEvent(t))).slice(0, 6);
  const notes = data.notes.filter((n) => n.important && inSpace(n)).sort((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, 4);
  const projects = data.projects.filter((p) => p.status === "active" && inSpace(p)).sort(byDue);
  const newProject = useNewProject();
  const links = data.links.filter((l) => l.important && inSpace(l));

  const summary = [
    left ? `${plural(left, "thing")} left today` : now.length > events ? "Everything for today is done" : events ? "Nothing to finish today" : "Nothing planned for today",
    events ? `${events}\u00a0on your schedule` : "",
    late.length ? `${late.length}\u00a0overdue` : "",
  ].filter(Boolean).join(", ") + ".";

  function quickAdd(e: FormEvent) {
    e.preventDefault();
    const title = quick.trim();
    if (!title) return;
    add("tasks", { title, details: "", space: newSpace, kind: "task", day: today, time: null, end_time: null, done_at: null, subject_id: null, series_id: null });
    setQuick("");
  }

  return (
    <>
      <Hero summary={summary} />
      {fromKey(today).getDay() === 0 && <LookBack />}
      <div className="dash">
        <div>
        <section className="panel today">
          <header><h2>Today</h2><Link href="/planner">Open planner</Link></header>
          <form className="quick" onSubmit={quickAdd}>
            <input aria-label="Add something for today" placeholder="Add something for today" maxLength={300} value={quick} onChange={(e) => setQuick(e.target.value)} />
            <button className="icon-btn solid" aria-label="Add"><Plus /></button>
          </form>
          <ul className="tasks">
            {[...late, ...now].map((t) => <TaskRow key={t.id} task={t} onOpen={setOpen} showDay={t.day !== today} />)}
          </ul>
          {!late.length && !now.length && <p className="empty">A clear day. Add something above, or enjoy it.</p>}
          <h3>Coming up</h3>
          {soon.length
            ? <ul className="tasks">{soon.map((t) => <TaskRow key={t.id} task={t} onOpen={setOpen} showDay />)}</ul>
            : <p className="empty">Nothing in the next two weeks. <button className="text-btn" onClick={() => setOpen({ day: addDays(today, 1) })}>Add a deadline</button></p>}
        </section>

        <section className="panel">
          <header><h2>Projects</h2><Link href="/projects">All projects</Link></header>
          {projects.length
            ? <ul className="projects">{projects.map((p) => <ProjectRow key={p.id} project={p} />)}</ul>
            : <p className="empty">What are you working on? <button className="text-btn" onClick={newProject}>Start a project</button></p>}
        </section>

        <section className="panel">
          <header><h2>Important notes</h2><Link href="/notes">All notes</Link></header>
          {notes.length ? (
            <ul className="slips">
              {notes.map((n) => (
                <li key={n.id}><Link href={`/notes?id=${n.id}`}>
                  <strong>{n.title || "Untitled"}</strong><span>{n.body}</span><SpaceTag space={n.space} />
                </Link></li>
              ))}
            </ul>
          ) : <p className="empty">Star a{space === "all" ? "" : ` ${space}`} note and it stays here.</p>}
        </section>
        </div>

        <div>
          <FocusCard />
          <HabitCard />
        <section className="panel">
          <header><h2>Important links</h2><Link href="/links">All links</Link></header>
          {links.length ? (
            <ul className="tiles">
              {links.map((l) => (
                <li key={l.id}><a href={l.url} target="_blank" rel="noopener noreferrer">
                  <i className="initial" data-space={l.space} aria-hidden="true">{l.title[0].toUpperCase()}</i>
                  <span><strong>{l.title}</strong><small>{hostOf(l.url)}</small></span>
                </a></li>
              ))}
            </ul>
          ) : <p className="empty">Star a{space === "all" ? "" : ` ${space}`} link and it stays here.</p>}
        </section>
        </div>
      </div>
      {open && <TaskDialog task={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function Hero({ summary }: { summary: string }) {
  const { data, today } = useStore();
  const [time, setTime] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 60000);
    return () => clearInterval(t);
  }, []);
  const hour = time.getHours() + time.getMinutes() / 60;
  const name = data.profile.name.trim();
  return (
    <section className="hero">
      <div className="hero-text">
        <h1>{greetingAt(hour)}{name && <>, <br />{name}</>}</h1>
        <p>{longDay(today)}. {summary}</p>
        <Link className="hero-link" href="/courtyard">Your courtyard</Link>
      </div>
      <MyCourtyard hour={hour} />
    </section>
  );
}

function FocusCard() {
  const { data, today } = useStore();
  const { timer, start, pause } = useTimer();
  const now = useTick(timer.status === "running");
  const minutes = data.sessions.filter((s) => dayKey(new Date(s.ended_at)) === today).reduce((n, s) => n + s.minutes, 0);
  const running = timer.status === "running";
  return (
    <section className="panel focus-card">
      <header><h2>{timer.mode === "focus" ? "Focus" : "Break"}</h2><Link href="/focus">Open timer</Link></header>
      <div className="focus-row">
        <b className="digits">{clock(timeLeft(timer, now))}</b>
        <button className="btn" onClick={() => { readySound(); void (running ? pause() : start()); }}>
          {running ? <Pause /> : <Play />}{running ? "Pause" : timer.status === "paused" ? "Continue" : "Start"}
        </button>
      </div>
      <p className="empty">{minutes ? `${duration(minutes)} of focus today` : "No focus time yet today"}</p>
    </section>
  );
}

function HabitCard() {
  const { data, today, toggleHabit } = useStore();
  return (
    <section className="panel">
      <header><h2>Habits</h2><Link href="/habits">All habits</Link></header>
      {data.habits.length ? (
        <ul className="habit-list">
          {data.habits.map((h) => {
            const s = habitStats(h, data.logs, today);
            const done = s.days.has(today);
            return (
              <li key={h.id}>
                <button role="checkbox" aria-checked={done} onClick={() => void toggleHabit(h.id, today)}>
                  <Plant stage={s.stage} variant={h.plant} />
                  <span>{h.name}</span>
                  <small>{done ? "Done" : s.streak ? plural(s.streak, "day") : "Not yet"}</small>
                </button>
              </li>
            );
          })}
        </ul>
      ) : <p className="empty">Add a habit and a plant starts growing in your courtyard. <Link href="/habits">Plant one</Link></p>}
    </section>
  );
}
