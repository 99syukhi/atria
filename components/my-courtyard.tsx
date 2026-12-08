"use client";

import { useEffect, useRef } from "react";
import { progressOf } from "@/lib/grades";
import { useStore } from "@/lib/store";
import { TREASURES, countsOf, reached, type TreasureId } from "@/lib/treasures";
import { habitStats } from "@/lib/util";
import { Courtyard, PlantShape } from "./courtyard";
import { useScale } from "./grades";

/** Everything you own. What you just reached counts right away, even before it's saved. */
export function useTreasures() {
  const { data } = useStore();
  const scale = useScale();
  const counts = countsOf(data, scale);
  const saved = data.profile.treasures;
  const now = reached(counts);
  return { counts, saved, has: TREASURES.map((t) => t.id).filter((id) => saved[id] || now.includes(id)) };
}

/** Your own courtyard, with your habit plants between the arches. */
export function MyCourtyard({ hour }: { hour: number }) {
  const { data, today } = useStore();
  const { has } = useTreasures();
  const { terms } = progressOf(data.subjects, data.course_blocks, data.course_parts, useScale());
  const spots = [-13, 182, 378, 573];
  return (
    <Courtyard hour={hour} has={has} gold={has.includes("gold") ? Math.max(1, terms) : 0}>
      {data.habits.slice(0, 4).map((h, i) => (
        <g key={h.id} transform={`translate(${spots[[1, 2, 3, 0][i]] + [0, 0, -14, 14][i]} 198)`}>
          <PlantShape stage={habitStats(h, data.logs, today).stage} variant={h.plant} />
        </g>
      ))}
    </Courtyard>
  );
}

/** Keeps watch on every page and says hello when something new arrives. */
export function NewTreasures() {
  const { today, updateProfile, setToast } = useStore();
  const { saved, has } = useTreasures();
  const tried = useRef(new Set<TreasureId>());
  const fresh = has.filter((id) => !saved[id]);
  const key = fresh.join();
  useEffect(() => {
    const news = fresh.filter((id) => !tried.current.has(id));
    if (!news.length) return;
    news.forEach((id) => tried.current.add(id));
    void updateProfile({ treasures: { ...saved, ...Object.fromEntries(fresh.map((id) => [id, today])) } });
    setToast(news.length === 1 ? TREASURES.find((t) => t.id === news[0])!.arrives : `${news.length} new things in your courtyard. Go and have a look!`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return null;
}
