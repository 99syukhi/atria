import type { DiaryKind, Paper } from "./types";

/* Fonts, colours and diary styles people can pick from. The colour values live in app/rich.css. */

export const FONTS: Record<string, { label: string; css: string; scale?: number }> = {
  figtree: { label: "Clean", css: "Figtree Variable" },
  lora: { label: "Bookish", css: "Lora Variable" },
  marcellus: { label: "Classic", css: "Marcellus" },
  caveat: { label: "Handwritten", css: "Caveat Variable", scale: 1.3 },
  patrick: { label: "Neat hand", css: "Patrick Hand", scale: 1.12 },
  dancing: { label: "Curly", css: "Dancing Script Variable", scale: 1.18 },
  elite: { label: "Typewriter", css: "Special Elite" },
  fredoka: { label: "Bubbly", css: "Fredoka Variable" },
  pixel: { label: "Pixel", css: "Pixelify Sans Variable", scale: 1.05 },
};
export const fontCss = (key: string) => `"${(FONTS[key] ?? FONTS.figtree).css}"`;

/** Some handwriting fonts are drawn small, so they get a little extra. */
export const fontScale = (key: string) => FONTS[key]?.scale ?? 1;

export const SIZES = [["14px", "Small"], ["", "Normal"], ["24px", "Large"], ["34px", "Huge"]] as const;
export const INKS = ["red", "orange", "gold", "green", "teal", "blue", "purple", "pink", "grey"];
export const MARKS = ["yellow", "orange", "pink", "purple", "blue", "green"];

export const KINDS: Record<DiaryKind, { label: string; name: string; prompt: string; cover: string; paper: Paper; font: string }> = {
  daily: { label: "Daily", name: "My diary", prompt: "How was today?", cover: "clay", paper: "lined", font: "caveat" },
  gratitude: { label: "Gratitude", name: "Good things", prompt: "Three good things about today", cover: "sun", paper: "dotted", font: "patrick" },
  dreams: { label: "Dreams", name: "Dream diary", prompt: "What did you dream?", cover: "night", paper: "plain", font: "dancing" },
  travel: { label: "Travel", name: "Places", prompt: "Where are you, and what did you see?", cover: "tile", paper: "grid", font: "elite" },
  reading: { label: "Reading", name: "Reading diary", prompt: "What are you reading, and what stayed with you?", cover: "green", paper: "lined", font: "lora" },
  free: { label: "Anything", name: "Notebook", prompt: "Start writing", cover: "rose", paper: "plain", font: "fredoka" },
};
export const COVERS: Record<string, string> = {
  clay: "Clay", rose: "Rose", sun: "Sun", leaf: "Leaf", green: "Deep green", tile: "Tile blue", plum: "Plum", night: "Night",
};
export const PAPERS: Record<Paper, string> = { lined: "Lined", dotted: "Dotted", grid: "Grid", plain: "Plain" };
