import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  LOGO_PALETTES,
  LOGO_PREVIEW_BACKGROUNDS,
  logoPngFileNameWithBackground,
  paletteByColours,
  previewBackgroundById,
} from "@/lib/browser/logo-palettes";

describe("logo colour palettes", () => {
  it("offers distinct palettes with words and three swatches each", () => {
    expect(LOGO_PALETTES.length).toBeGreaterThanOrEqual(6);
    const ids = new Set(LOGO_PALETTES.map((p) => p.id));
    expect(ids.size).toBe(LOGO_PALETTES.length);
    for (const palette of LOGO_PALETTES) {
      expect(palette.colours.length).toBeGreaterThan(3);
      expect(palette.colours.length).toBeLessThanOrEqual(120);
      expect(palette.swatches).toHaveLength(3);
      for (const hex of palette.swatches) expect(hex).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it("matches the active palette from the colours field, case-insensitively", () => {
    expect(paletteByColours("deep green and warm cream")?.id).toBe("forest");
    expect(paletteByColours("  Deep Green And Warm Cream ")?.id).toBe("forest");
    expect(paletteByColours("pink and cyan")).toBeNull();
  });
});

describe("logo preview backgrounds", () => {
  it("defaults to transparent so PNG downloads keep transparency", () => {
    expect(LOGO_PREVIEW_BACKGROUNDS[0]).toMatchObject({ id: "transparent", fill: null });
    expect(previewBackgroundById("dark").fill).toBe("#111827");
    expect(previewBackgroundById("nonsense").id).toBe("transparent");
  });

  it("names background-filled PNGs after the background", () => {
    expect(logoPngFileNameWithBackground(0, 1024, "transparent")).toBe("logo-1.png");
    expect(logoPngFileNameWithBackground(1, 512, "transparent")).toBe("logo-2-512px.png");
    expect(logoPngFileNameWithBackground(0, 1024, "dark")).toBe("logo-1-on-dark.png");
    expect(logoPngFileNameWithBackground(2, 32, "white")).toBe("logo-3-32px-on-white.png");
  });

  it("the tool wires palettes, background preview and phone layout", () => {
    const src = readFileSync(
      join(process.cwd(), "app/logo-generator/LogoTool.tsx"),
      "utf8",
    );
    expect(src).toContain("LOGO_PALETTES");
    expect(src).toContain("setColors(palette.colours)");
    expect(src).toContain("LOGO_PREVIEW_BACKGROUNDS");
    expect(src).toContain("svgToPngBlob(svg, pngSize, bg.fill)");
    expect(src).toContain("grid-cols-1 gap-3 min-[520px]:grid-cols-3");
  });
});
