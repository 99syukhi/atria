"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Courtyard, Logo, PlantShape } from "./courtyard";

export function AuthFrame({ children }: { children: ReactNode }) {
  const [hour, setHour] = useState(10);
  useEffect(() => setHour(new Date().getHours() + new Date().getMinutes() / 60), []);
  return (
    <main className="auth">
      <div className="auth-scene">
        <p>Your own space for work and school.</p>
        <Courtyard hour={hour} has={["cat", "lemon", "birds"]}>
          {[[182, 5, 0], [378, 4, 2], [560, 5, 1]].map(([x, stage, v]) => <g key={x} transform={`translate(${x} 198)`}><PlantShape stage={stage} variant={v} /></g>)}
        </Courtyard>
      </div>
      <div className="auth-panel"><Logo />{children}</div>
    </main>
  );
}
