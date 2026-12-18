// Background colours for a cut-out photo. Competitors (Photoroom,
// Pixelcut) let you replace the removed background, not just download
// transparency; this is the honest in-browser version: a solid colour
// composited on the visitor's device. No upload, no server cost.

export interface BackgroundColour {
  id: string;
  label: string;
  /** null = keep transparency (checkerboard preview). */
  hex: string | null;
}

export const BACKGROUND_COLOURS: BackgroundColour[] = [
  { id: "transparent", label: "Transparent", hex: null },
  { id: "white", label: "White", hex: "#ffffff" },
  { id: "black", label: "Black", hex: "#000000" },
  { id: "cream", label: "Cream", hex: "#fff7ed" },
  { id: "sky", label: "Sky blue", hex: "#dbeafe" },
  { id: "mint", label: "Mint", hex: "#dcfce7" },
  { id: "pink", label: "Pink", hex: "#fce7f3" },
  { id: "grey", label: "Grey", hex: "#e5e7eb" },
];

/** Accept only #rgb / #rrggbb; return lowercase #rrggbb or null. */
export function normaliseHexColour(value: string): string | null {
  const v = value.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(v)) return v;
  if (/^#[0-9a-f]{3}$/.test(v)) {
    return `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}`;
  }
  return null;
}

/** File name for a coloured download, e.g. photo-no-background-ffffff.jpg */
export function colouredFileName(pngName: string, hex: string, ext: "jpg" | "png"): string {
  const clean = normaliseHexColour(hex);
  const suffix = clean ? clean.slice(1) : "colour";
  const base = pngName.replace(/\.png$/i, "") || "photo-no-background";
  return `${base}-${suffix}.${ext}`;
}
