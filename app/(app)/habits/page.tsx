"use client";

import { Check, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Plant } from "@/components/courtyard";
import { DeleteButton, Dialog } from "@/components/ui";
import { useStore } from "@/lib/store";
import type { Habit } from "@/lib/types";
import { addDays, fromKey, habitStats, longDay, plural, startOf, weekday } from "@/lib/util";

export default function Habits() {
  const { data, today, toggleHabit } = useStore();
  const [open, setOpen] = useState<Partial<Habit> | null>(null);
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  return (
    <>
      <header className="page-head"><h1>Habits</h1><button className="btn" onClick={() => setOpen({ plant: data.habits.length % 4 })}><Plus />New habit</button></header>
      {data.habits.length ? (
        <ul className="garden">
          {data.habits.map((h) => {
            const s = habitStats(h, data.logs, today);
            return (
              <li key={h.id}>
                <div className="niche"><Plant stage={s.stage} variant={h.plant} /></div>
                <div className="habit-info">
                  <header><h2>{h.name}</h2><button className="text-btn" onClick={() => setOpen(h)}>Edit</button></header>
                  <p>{s.streak ? `${plural(s.streak, "day")} in a row` : "No streak yet"}, {s.toNext ? `grows in ${plural(s.toNext, "check-in")}` : "fully grown"}</p>
                  <div className="week-ticks">
                    {days.map((d) => (
                      <button key={d} role="checkbox" aria-checked={s.days.has(d)} aria-label={`${h.name}, ${longDay(d)}`} data-today={d === today}
                        disabled={d < startOf(h) && !s.days.has(d)} title={d < startOf(h) ? "Before you started this habit" : undefined} onClick={() => void toggleHabit(h.id, d)}>
                        <span>{weekday(d).slice(0, 2)}</span><i>{s.days.has(d) ? <Check /> : fromKey(d).getDate()}</i>
                      </button>
                    ))}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      ) : <p className="empty panel">Each habit is a plant. Tick it off and it grows. Miss a day and the streak resets, but the plant stays.</p>}
      {open && <HabitDialog habit={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function HabitDialog({ habit, onClose }: { habit: Partial<Habit>; onClose: () => void }) {
  const { add, update, remove } = useStore();
  const [name, setName] = useState(habit.name ?? "");
  const [plant, setPlant] = useState(habit.plant ?? 0);
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const row = { name: name.trim(), plant };
    if (habit.id) void update("habits", habit.id, row);
    else add("habits", row);
    onClose();
  }
  return (
    <Dialog title={habit.id ? "Edit habit" : "New habit"} onClose={onClose}>
      <form onSubmit={submit} className="form">
        <label>What do you want to do every day?<input required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} /></label>
        <div className="field">Plant
          <div className="plant-pick" role="radiogroup" aria-label="Plant">
            {["Pink", "Yellow", "Blue", "White"].map((l, i) => (
              <label key={l}><input type="radio" name="plant" checked={plant === i} onChange={() => setPlant(i)} /><Plant stage={5} variant={i} />{l}</label>
            ))}
          </div>
        </div>
        <footer>
          {habit.id && <DeleteButton what="habit" onDelete={() => { void remove("habits", habit.id!); onClose(); }} />}
          <button className="btn">{habit.id ? "Save" : "Plant it"}</button>
        </footer>
      </form>
    </Dialog>
  );
}
