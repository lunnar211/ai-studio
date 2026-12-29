// Colour palette presets + preview backgrounds for the logo generator.
// Competitors (Looka, Canva, Brandmark, Wixel, Design.com) all let the
// visitor pick a palette by sight and preview the logo on light and
// dark backgrounds; free-text colours alone ("pink and cyan") are hard
// to picture. Picking a palette only fills the existing colours field —
// the visitor can still edit the words afterwards.

export interface LogoPalette {
  id: string;
  name: string;
  /** Words sent to the generator in the colours field. */
  colours: string;
  /** Swatch hexes shown on the picker button. */
  swatches: [string, string, string];
}

export const LOGO_PALETTES: LogoPalette[] = [
  { id: "forest", name: "Forest", colours: "deep green and warm cream", swatches: ["#1b4332", "#40916c", "#fefae0"] },
  { id: "ocean", name: "Ocean", colours: "navy blue and sky blue", swatches: ["#0b3954", "#087e8b", "#bfd7ea"] },
  { id: "sunset", name: "Sunset", colours: "burnt orange and maroon", swatches: ["#9d0208", "#dc2f02", "#ffba08"] },
  { id: "royal", name: "Royal", colours: "royal purple and gold", swatches: ["#3c096c", "#7b2cbf", "#ffcf56"] },
  { id: "mono", name: "Black & white", colours: "black and white only", swatches: ["#111111", "#6b7280", "#ffffff"] },
  { id: "earth", name: "Earth", colours: "terracotta and sand", swatches: ["#7f4f24", "#bc6c25", "#dda15e"] },
  { id: "berry", name: "Berry", colours: "raspberry pink and plum", swatches: ["#590d22", "#c9184a", "#ffb3c1"] },
  { id: "teal-pop", name: "Teal pop", colours: "teal and coral", swatches: ["#006d77", "#83c5be", "#ffddd2"] },
];

export function paletteByColours(colours: string): LogoPalette | null {
  const wanted = colours.trim().toLowerCase();
  return LOGO_PALETTES.find((p) => p.colours === wanted) ?? null;
}

// Backgrounds the generated logo can be previewed on and downloaded
// with. "transparent" keeps the SVG's own transparent background;
// the others fill the PNG so the logo can be dropped straight onto a
// dark slide or a white document.
export interface LogoPreviewBackground {
  id: string;
  name: string;
  /** CSS background for the preview tile; null = checkerboard. */
  css: string | null;
  /** Fill colour for PNG downloads; null = keep transparency. */
  fill: string | null;
}

// Transparent first and default: PNG downloads stay transparent (as
// before this feature) unless the visitor picks a solid background.
export const LOGO_PREVIEW_BACKGROUNDS: LogoPreviewBackground[] = [
  { id: "transparent", name: "Transparent", css: null, fill: null },
  { id: "white", name: "White", css: "#ffffff", fill: "#ffffff" },
  { id: "cream", name: "Cream", css: "#fdf6ec", fill: "#fdf6ec" },
  { id: "dark", name: "Dark", css: "#111827", fill: "#111827" },
];

export const CHECKERBOARD_CSS =
  "repeating-conic-gradient(#e5e7eb 0% 25%, #ffffff 0% 50%) 50% / 16px 16px";

export function previewBackgroundById(id: string): LogoPreviewBackground {
  return LOGO_PREVIEW_BACKGROUNDS.find((b) => b.id === id) ?? LOGO_PREVIEW_BACKGROUNDS[0];
}

export function logoPngFileNameWithBackground(
  index: number,
  px: number,
  backgroundId: string,
): string {
  const base = px === 1024 ? `logo-${index + 1}` : `logo-${index + 1}-${px}px`;
  return backgroundId === "transparent"
    ? `${base}.png`
    : `${base}-on-${backgroundId}.png`;
}
