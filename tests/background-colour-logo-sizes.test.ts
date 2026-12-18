import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  BACKGROUND_COLOURS,
  colouredFileName,
  normaliseHexColour,
} from "@/lib/browser/background-colour";
import { LOGO_PNG_SIZES, isLogoPngSize, logoPngFileName } from "@/lib/browser/logo-sizes";

describe("background colours", () => {
  it("starts transparent, then offers white and other solid colours", () => {
    expect(BACKGROUND_COLOURS[0]).toMatchObject({ id: "transparent", hex: null });
    expect(BACKGROUND_COLOURS.find((c) => c.id === "white")?.hex).toBe("#ffffff");
    for (const c of BACKGROUND_COLOURS.slice(1)) {
      expect(normaliseHexColour(c.hex ?? "")).toBe(c.hex);
    }
  });

  it("normalises hex colours and rejects junk", () => {
    expect(normaliseHexColour("#FFF")).toBe("#ffffff");
    expect(normaliseHexColour(" #AbC123 ")).toBe("#abc123");
    expect(normaliseHexColour("red")).toBeNull();
    expect(normaliseHexColour("#12345")).toBeNull();
    expect(normaliseHexColour("javascript:alert(1)")).toBeNull();
  });

  it("names coloured downloads after the colour", () => {
    expect(colouredFileName("photo-no-background.png", "#ffffff", "jpg")).toBe(
      "photo-no-background-ffffff.jpg",
    );
    expect(colouredFileName("photo-no-background.png", "#000", "png")).toBe(
      "photo-no-background-000000.png",
    );
  });

  it("the tool wires colour choice into preview and download", () => {
    const src = readFileSync(
      join(process.cwd(), "app/background-remover/BackgroundRemoverTool.tsx"),
      "utf8",
    );
    expect(src).toContain("BACKGROUND_COLOURS");
    expect(src).toContain("Put it on a colour");
    expect(src).toContain('type="color"');
    // Transparent PNG download must stay.
    expect(src).toContain("Download PNG (transparent)");
  });
});

describe("logo PNG sizes", () => {
  it("covers print, profile, home-screen and favicon sizes", () => {
    expect(LOGO_PNG_SIZES.map((s) => s.px)).toEqual([1024, 512, 180, 32]);
    expect(isLogoPngSize(512)).toBe(true);
    expect(isLogoPngSize(999)).toBe(false);
  });

  it("keeps the old 1024 file name, suffixes other sizes", () => {
    expect(logoPngFileName(0, 1024)).toBe("logo-1.png");
    expect(logoPngFileName(1, 32)).toBe("logo-2-32px.png");
  });

  it("the logo tool offers the size choice", () => {
    const src = readFileSync(join(process.cwd(), "app/logo-generator/LogoTool.tsx"), "utf8");
    expect(src).toContain("LOGO_PNG_SIZES");
    expect(src).toContain("PNG size");
  });
});

describe("ai studio visual fixes (18 Dec 2026 health check)", () => {
  it("example logo labels wrap instead of truncating", () => {
    const src = readFileSync(join(process.cwd(), "components/LogoGallery.tsx"), "utf8");
    expect(src).not.toContain("truncate");
    expect(src).toContain("break-words");
  });
  it("hero slider crops around the portrait subject, not the backdrop", () => {
    const src = readFileSync(join(process.cwd(), "components/site/DarkroomSlider.tsx"), "utf8");
    expect(src).toContain("object-[50%_22%]");
    expect(src).not.toContain("object-top");
  });
  it("qr tool sets no state synchronously in its effect", () => {
    const src = readFileSync(join(process.cwd(), "app/qr-code-generator/QrTool.tsx"), "utf8");
    expect(src).not.toContain("setPngUrl(null)");
  });
});

describe("logo PNG size fallback (live 512px failure, 18 Dec 2026)", () => {
  it("server PNG route accepts only the offered sizes", () => {
    const src = readFileSync(join(process.cwd(), "app/api/logo/png/route.ts"), "utf8");
    expect(src).toContain("z.literal(512)");
    expect(src).toContain("parsed.data.size ?? 1024");
  });
  it("client pins raster size and falls back to server at picked size", () => {
    const src = readFileSync(join(process.cwd(), "app/logo-generator/LogoTool.tsx"), "utf8");
    expect(src).toContain('width="${px}"');
    expect(src).toContain("size: pngSize");
  });
});
