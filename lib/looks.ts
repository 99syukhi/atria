/* Fonts and colours people can pick from in notes. The colour values live in app/rich.css. */

export const FONTS: Record<string, { label: string; css: string }> = {
  figtree: { label: "Clean", css: "Figtree Variable" },
  lora: { label: "Bookish", css: "Lora Variable" },
  marcellus: { label: "Classic", css: "Marcellus" },
  caveat: { label: "Handwritten", css: "Caveat Variable" },
  patrick: { label: "Neat hand", css: "Patrick Hand" },
  dancing: { label: "Curly", css: "Dancing Script Variable" },
  elite: { label: "Typewriter", css: "Special Elite" },
  fredoka: { label: "Bubbly", css: "Fredoka Variable" },
  pixel: { label: "Pixel", css: "Pixelify Sans Variable" },
};
export const SIZES = [["14px", "Small"], ["", "Normal"], ["24px", "Large"], ["34px", "Huge"]] as const;
export const INKS = ["red", "orange", "gold", "green", "teal", "blue", "purple", "pink", "grey"];
export const MARKS = ["yellow", "orange", "pink", "purple", "blue", "green"];
