import type { TreasureId } from "@/lib/treasures";

/* The drawings. Each one stands on 0,0 (its feet) or hangs from 0,0, so it can go in the scene and in the collection. */

export const Lantern = () => (
  <g>
    <radialGradient id="lamp-light"><stop stopColor="var(--lamp)" stopOpacity=".7" /><stop offset="1" stopColor="var(--lamp)" stopOpacity="0" /></radialGradient>
    <circle cy="32" r="46" fill="url(#lamp-light)" className="lamp-glow" />
    <path d="M0 0V17" stroke="var(--metal)" strokeWidth="1.8" />
    <path d="M-7 20L0 14L7 20Z" fill="var(--metal)" /><rect x="-8.5" y="20" width="17" height="22" rx="2" fill="var(--lamp)" />
    <path d="M-8.5 20V42M-2.8 20V42M2.8 20V42M8.5 20V42M-9.5 42H9.5M-9.5 20H9.5" stroke="var(--metal)" strokeWidth="1.8" /><path d="M-4 43H4L2 48H-2Z" fill="var(--metal)" />
  </g>
);

export const Cat = () => (
  <g>
    <ellipse cy="-1" rx="29" ry="4" fill="#000" opacity=".16" />
    <path d="M-25 -2C-30 -17 -11 -25 5 -22C20 -20 27 -11 25 -2Z" fill="var(--cat)" />
    <path d="M24 -4C30 -6 30 -1 22 0H-9C-15 0 -15 -5 -9 -5H14" fill="none" stroke="var(--cat-dark)" strokeWidth="5" strokeLinecap="round" />
    <path d="M2 -22L4 -13M10 -21L11 -12M17 -18L17 -11" stroke="var(--cat-dark)" strokeWidth="2.6" strokeLinecap="round" />
    <path d="M-29 -20L-27 -28L-21 -23H-15L-9 -28L-7 -19C-5 -10 -11 -4 -18 -4S-31 -10 -29 -20Z" fill="var(--cat)" />
    <path d="M-25 -14Q-23 -12 -21 -14M-15 -14Q-13 -12 -11 -14" fill="none" stroke="#3b2417" strokeWidth="1.5" strokeLinecap="round" /><path d="M-19.4 -10.6H-16.6L-18 -9Z" fill="#3b2417" />
  </g>
);

export const Fountain = () => (
  <g>
    <path d="M-30 -9H30L24 0H-24Z" fill="var(--stone-dark)" /><ellipse cy="-9" rx="31" ry="5.5" fill="var(--stone)" /><ellipse cy="-9" rx="26" ry="3.6" fill="var(--water)" />
    <path d="M-3 -10L-2 -32H2L3 -10Z" fill="var(--stone-dark)" /><path d="M-15 -35H15L7 -28H-7Z" fill="var(--stone-dark)" /><ellipse cy="-35" rx="15.5" ry="3" fill="var(--stone)" /><ellipse cy="-35" rx="12" ry="1.9" fill="var(--water)" />
    <path d="M0 -36V-52M0 -52C-6 -56 -10 -46 -10 -37M0 -52C6 -56 10 -46 10 -37M-15 -34C-20 -30 -21 -18 -21 -11M15 -34C20 -30 21 -18 21 -11" fill="none" stroke="var(--water)" strokeWidth="2" strokeLinecap="round" />
  </g>
);

export const Birds = () => (
  <g fill="none" stroke="var(--bird)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M-30 2C-24 -6 -18 -5 -14 1C-11 -6 -5 -8 1 -4" /><path d="M6 -14C11 -20 15 -19 18 -14C21 -19 25 -21 30 -18" /><path d="M10 10C14 5 17 6 20 10C22 6 26 4 30 6" />
  </g>
);

const Butterfly = ({ x, y, r, c }: { x: number; y: number; r: number; c: string }) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`}>
    <path d="M0 0C-4 -9 -13 -8 -11 -1C-10 3 -4 3 0 0C4 3 10 3 11 -1C13 -8 4 -9 0 0Z" fill={c} /><path d="M0 0C-3 1 -8 4 -6 8C-3 9 0 5 0 0C0 5 3 9 6 8C8 4 3 1 0 0Z" fill={c} opacity=".75" /><path d="M0 -4V6" stroke="#3b2417" strokeWidth="1.6" strokeLinecap="round" />
  </g>
);
export const Butterflies = () => <g><Butterfly x={-14} y={6} r={-18} c="var(--bloom-sun)" /><Butterfly x={13} y={-10} r={22} c="var(--bloom-blue)" /></g>;

export const Owl = () => (
  <g>
    <path d="M-15 0H15V3.5H-15Z" fill="var(--wall-shade)" /><path d="M-9 3.5H9L4 9H-4Z" fill="var(--wall-shade)" />
    <path d="M-11 -18C-11 -24 -11 -29 -10 -33L-4 -29H4L10 -33C11 -29 11 -24 11 -18C11 -7 7 0 0 0S-11 -7 -11 -18Z" fill="var(--owl)" />
    <path d="M-6 -13C-6 -5 -3 -2 0 -2S6 -5 6 -13Z" fill="var(--owl-light)" /><circle cx="-4.6" cy="-21" r="4.5" fill="#fff8ea" /><circle cx="4.6" cy="-21" r="4.5" fill="#fff8ea" /><circle cx="-4.2" cy="-21" r="2" fill="#2b1a10" /><circle cx="4.2" cy="-21" r="2" fill="#2b1a10" />
    <path d="M-1.8 -18.5H1.8L0 -14.5Z" fill="#f2a51f" /><path d="M-4 0V2M-1.5 0V2M1.5 0V2M4 0V2" stroke="#f2a51f" strokeWidth="1.5" strokeLinecap="round" />
  </g>
);

export const Lemon = () => (
  <g>
    <path d="M-3 0L-2 -38H2L3 0Z" fill="var(--trunk)" /><path d="M0 -24L10 -38M0 -20L-9 -34" stroke="var(--trunk)" strokeWidth="2.4" />
    <path d="M-31 -52C-35 -66 -23 -79 -11 -78C-3 -89 15 -86 19 -75C32 -73 35 -57 28 -48C27 -36 11 -31 2 -36C-9 -29 -29 -35 -31 -52Z" fill="var(--leaf)" /><path d="M-24 -58C-26 -68 -15 -75 -8 -72C-2 -79 10 -77 12 -70C2 -70 -14 -70 -24 -58Z" fill="var(--leaf-mid)" />
    {[[-18, -47], [-5, -60], [10, -46], [19, -61], [3, -73], [-1, -42]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="4" ry="5" fill="var(--lemon)" />)}
  </g>
);

const FLAGS = ["var(--bloom-pink)", "var(--pot-sun)", "var(--pot-blue)", "var(--leaf-mid)"];
/** Hangs between two points, in as many swags as given. */
export const Flags = ({ width = 600, swags = 3 }: { width?: number; swags?: number }) => {
  const w = width / swags, n = Math.max(4, Math.round(w / 25));
  return (
    <g>
      {Array.from({ length: swags }, (_, s) => (
        <g key={s} transform={`translate(${s * w} 0)`}>
          <path d={`M0 0Q${w / 2} 22 ${w} 0`} fill="none" stroke="var(--metal)" strokeWidth="1.4" />
          {Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n, x = t * w, y = 44 * t * (1 - t); return <path key={i} d={`M${x - 6} ${y - 0.5}H${x + 6}L${x} ${y + 13}Z`} fill={FLAGS[(i + s) % 4]} />; })}
        </g>
      ))}
    </g>
  );
};

export const Tiles = ({ from = 0, count = 24 }: { from?: number; count?: number }) => (
  <g>
    {Array.from({ length: count }, (_, i) => (
      <g key={i} transform={`translate(${from + i * 14} 0)`}>
        <rect width="14" height="12" fill="#fdf6ea" /><path d="M7 1L13 6L7 11L1 6Z" fill="var(--pot-blue)" /><circle cx="7" cy="6" r="1.8" fill="var(--pot-sun)" /><path d="M0 0V12" stroke="#c9b8a3" strokeWidth=".7" />
      </g>
    ))}
  </g>
);

const GoldArch = () => <g><path d="M-30 0V-44A30 30 0 0 1 30 -44V0Z" fill="var(--gold)" /><path d="M-22 0V-44A22 22 0 0 1 22 -44V0Z" fill="var(--dial-sky)" /><circle cy="-36" r="9" fill="var(--dial-sun)" /><path d="M-22 -12C-8 -20 6 -10 22 -16V0H-22Z" fill="var(--dial-hill)" /></g>;

/** One treasure on its own, for the collection. */
export function TreasureIcon({ id }: { id: TreasureId }) {
  const art: Record<TreasureId, React.ReactNode> = {
    lantern: <g transform="translate(50 18) scale(1.35)"><Lantern /></g>, cat: <g transform="translate(51 76) scale(1.4)"><Cat /></g>,
    fountain: <g transform="translate(50 84) scale(1.2)"><Fountain /></g>, birds: <g transform="translate(50 52) scale(1.2)"><Birds /></g>,
    butterflies: <g transform="translate(50 52) scale(1.6)"><Butterflies /></g>, owl: <g transform="translate(50 74) scale(1.6)"><Owl /></g>,
    lemon: <g transform="translate(50 94)"><Lemon /></g>, flags: <g transform="translate(6 38)"><Flags width={88} swags={1} /></g>,
    tiles: <g transform="translate(8 42) scale(1.5)"><Tiles count={4} /></g>, gold: <g transform="translate(50 92)"><GoldArch /></g>,
  };
  return <svg viewBox="0 0 100 100" aria-hidden="true">{art[id]}</svg>;
}
