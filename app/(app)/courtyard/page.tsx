"use client";

import { LookBack } from "@/components/look-back";
import { MyCourtyard, useTreasures } from "@/components/my-courtyard";
import { TreasureIcon } from "@/components/treasures";
import { TREASURES } from "@/lib/treasures";
import { shortDay } from "@/lib/util";

export default function CourtyardPage() {
  const { counts, saved, has } = useTreasures();
  const now = new Date();
  return (
    <>
      <header className="page-head"><h1>Your courtyard</h1><span>{has.length} of {TREASURES.length} found</span></header>
      <div className="big-scene"><MyCourtyard hour={now.getHours() + now.getMinutes() / 60} /></div>
      <ul className="treasures">
        {TREASURES.map((t) => {
          const got = has.includes(t.id);
          const n = Math.min(t.goal, Math.floor(counts[t.of]));
          return (
            <li key={t.id} data-got={got}>
              <TreasureIcon id={t.id} />
              <strong>{t.name}</strong>
              <span>{t.how}</span>
              {got ? <span className="got">{saved[t.id] ? `Yours since ${shortDay(saved[t.id])}` : "Yours"}</span>
                : <><progress max={t.goal} value={Math.min(t.goal, counts[t.of])} aria-label={t.name} /><span>{n} of {t.goal}{t.of === "hours" ? (t.goal === 1 ? " hour" : " hours") : ""}</span></>}
            </li>
          );
        })}
      </ul>
      <LookBack />
    </>
  );
}
