// PNG sizes a small business actually needs from a logo. Competitors
// sell a "brand kit"; these are the same files, made free in the
// browser from the SVG the visitor already generated.

export interface LogoPngSize {
  px: number;
  label: string;
  use: string;
}

export const LOGO_PNG_SIZES: LogoPngSize[] = [
  { px: 1024, label: "1024 px", use: "print and documents" },
  { px: 512, label: "512 px", use: "social profile picture" },
  { px: 180, label: "180 px", use: "phone home-screen icon" },
  { px: 32, label: "32 px", use: "website favicon" },
];

export function isLogoPngSize(px: number): boolean {
  return LOGO_PNG_SIZES.some((s) => s.px === px);
}

export function logoPngFileName(index: number, px: number): string {
  return px === 1024 ? `logo-${index + 1}.png` : `logo-${index + 1}-${px}px.png`;
}
