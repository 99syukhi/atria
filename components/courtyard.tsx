import type { ReactNode } from "react";
import type { TreasureId } from "@/lib/treasures";
import { Birds, Butterflies, Cat, Flags, Fountain, Lantern, Lemon, Owl, Tiles } from "./treasures";

/* The drawings: Atria's arches, sun and potted plants. Colours come from globals.css. */

const ARCHES = [26, 222, 418];
const W = 176;
const FLOOR = 252;
const arch = (x: number, w: number, top: number, bottom: number) =>
  `M${x} ${bottom}V${top + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w} ${top + w / 2}V${bottom}Z`;

const Cypress = ({ x, y, h }: { x: number; y: number; h: number }) => (
  <path d={`M${x} ${y}C${x - h * 0.2} ${y - h * 0.15} ${x - h * 0.13} ${y - h * 0.7} ${x} ${y - h}C${x + h * 0.13} ${y - h * 0.7} ${x + h * 0.2} ${y - h * 0.15} ${x} ${y}Z`} />
);

/** Three arches looking out on the sky. The sun or moon stands where it is at `hour`. */
export function Courtyard({ hour, has = [], gold = 0, children }: { hour: number; has?: TreasureId[]; gold?: number; children?: ReactNode }) {
  const isDay = hour >= 5.5 && hour < 19;
  const t = isDay ? (hour - 5.5) / 13.5 : ((hour + 5) % 24) / 10.5;
  const x = 50 + t * 520;
  const y = 208 - Math.sin(t * Math.PI) * 140;
  const lean = (0.5 - t) * 110;
  const put = (id: TreasureId, x: number, y: number, art: ReactNode) => has.includes(id) && <g transform={`translate(${x} ${y})`}>{art}</g>;

  return (
    <svg className="courtyard" viewBox="0 0 620 300" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--sky-top)" />
          <stop offset="1" stopColor="var(--sky-low)" />
        </linearGradient>
        <radialGradient id="glow">
          <stop offset="0" stopColor="var(--sun)" stopOpacity=".55" />
          <stop offset="1" stopColor="var(--sun)" stopOpacity="0" />
        </radialGradient>
        <clipPath id="openings">{ARCHES.map((a) => <path key={a} d={arch(a, W, 34, FLOOR)} />)}</clipPath>
      </defs>
      <rect width="620" height="300" fill="var(--wall)" />
      <rect y={FLOOR} width="620" height="48" fill="var(--floor)" />
      {ARCHES.map((a, i) => <path key={a} d={arch(a - 9, W + 18, 25, FLOOR)} fill={i < gold ? "var(--gold)" : "var(--wall-lit)"} />)}
      <g clipPath="url(#openings)">
        <rect width="620" height="300" fill="url(#sky)" />
        <g className="stars">
          {[[60, 90], [110, 62], [165, 120], [262, 70], [318, 104], [372, 82], [452, 112], [500, 60], [560, 96], [90, 150], [350, 150], [540, 140]].map(([sx, sy], i) => (
            <circle key={i} cx={sx} cy={sy} r={i % 3 ? 1.3 : 2} />
          ))}
        </g>
        <circle cx={x} cy={y} r="110" fill="url(#glow)" />
        <circle cx={x} cy={y} r={isDay ? 27 : 19} fill="var(--sun)" />
        {put("birds", 128, 92, <Birds />)}
        <path d="M0 206C90 168 170 178 260 200S450 160 620 192V300H0Z" fill="var(--hill-far)" />
        <path d="M0 226C120 198 210 226 320 218S520 200 620 224V300H0Z" fill="var(--hill)" />
        <g fill="var(--leaf-dark)">
          <Cypress x={58} y={236} h={92} /><Cypress x={84} y={238} h={62} />
          <Cypress x={366} y={234} h={78} /><Cypress x={548} y={234} h={104} /><Cypress x={520} y={238} h={66} />
        </g>
        {put("lemon", 146, 244, <Lemon />)}
        {put("fountain", 298, 246, <Fountain />)}
        {put("lantern", 506, 34, <Lantern />)}
        {/* shaded inner edge of each opening */}
        {ARCHES.map((a) => (
          <path key={a} d={`${arch(a, W, 34, FLOOR)}${arch(a + (lean > 0 ? 12 : 0), W - 12, 40, FLOOR)}`} fillRule="evenodd" fill="var(--wall-shade)" />
        ))}
      </g>
      {ARCHES.map((a) => (
        <path key={a} d={`M${a} ${FLOOR}H${a + W}L${a + W + lean} 300H${a + lean}Z`} fill="var(--light)" />
      ))}
      {put("tiles", 0, FLOOR, <Tiles from={-1204} count={176} />)}
      {put("flags", 10, 4, <Flags />)}
      {put("owl", 212, 138, <Owl />)}
      {children}
      {put("cat", 488, 290, <Cat />)}
      {put("butterflies", 262, 196, <Butterflies />)}
    </svg>
  );
}

const POTS = ["var(--pot-clay)", "var(--pot-blue)", "var(--pot-lime)", "var(--pot-sun)"];
const BLOOMS = ["var(--bloom-pink)", "var(--bloom-sun)", "var(--bloom-blue)", "var(--bloom-white)"];
const HEIGHT = [0, 13, 26, 38, 50, 56];

/** A potted plant, 60 wide and 92 tall. Stage 0 is bare soil, 5 is in full bloom. */
export function PlantShape({ stage, variant }: { stage: number; variant: number }) {
  const h = HEIGHT[stage];
  const pairs = [0, 1, 2, 3, 5, 6][stage];
  const top = 62 - h;
  return (
    <g>
      {stage > 0 && <path d={`M30 64Q${28 + (variant % 2) * 4} ${64 - h / 2} 30 ${top}`} stroke="var(--leaf-dark)" strokeWidth="2.4" fill="none" strokeLinecap="round" />}
      {Array.from({ length: pairs }, (_, i) => {
        const y = 60 - ((i + (stage === 1 ? 1 : 0.6)) / pairs) * h;
        const size = (stage === 1 ? 11 : 19) - (i / Math.max(1, pairs)) * 7;
        return [-1, 1].map((side) => (
          <path key={`${i}${side}`} transform={`translate(30 ${y}) rotate(${side * (46 + ((i + variant) % 3) * 9)})`}
            d={`M0 0C${-size * 0.42} ${-size * 0.35} ${-size * 0.32} ${-size * 0.85} 0 ${-size}C${size * 0.32} ${-size * 0.85} ${size * 0.42} ${-size * 0.35} 0 0Z`}
            fill={(i + (side > 0 ? 1 : 0)) % 2 ? "var(--leaf)" : "var(--leaf-mid)"} />
        ));
      })}
      {stage >= 4 && [[30, top], ...(stage === 5 ? [[15, top + 15], [45, top + 12], [19, top + 32], [43, top + 30]] : [])].map(([cx, cy], i) => (
        <g key={i} transform={`translate(${cx} ${cy})`}>
          {[0, 72, 144, 216, 288].map((r) => <ellipse key={r} cy="-4.4" rx="3" ry="4.4" transform={`rotate(${r})`} fill={BLOOMS[variant]} />)}
          <circle r="2.1" fill="var(--bloom-eye)" />
        </g>
      ))}
      <ellipse cx="30" cy="64" rx="14" ry="3" fill="var(--soil)" />
      <path d="M15 64H45L41 91H19Z" fill={POTS[variant]} />
      <path d="M34 64H45L41 91H32Z" fill="#000" opacity=".12" />
      <rect x="12.5" y="62.5" width="35" height="7" rx="2" fill={POTS[variant]} />
      <rect x="12.5" y="67.5" width="35" height="2" fill="#000" opacity=".14" />
    </g>
  );
}

export const Plant = ({ stage, variant }: { stage: number; variant: number }) => (
  <svg className="plant" viewBox="0 -6 60 98" aria-hidden="true"><PlantShape stage={stage} variant={variant} /></svg>
);

export const Logo = () => (
  <span className="logo">
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path d={arch(3, 26, 2, 30)} fill="var(--brand)" />
      <path d={arch(8, 16, 8, 30)} fill="var(--bg)" />
      <circle cx="16" cy="20" r="5" fill="var(--sun-mark)" />
    </svg>
    Atria
  </span>
);
