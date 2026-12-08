import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  BACKGROUND_MODEL_BYTES,
  BACKGROUND_MODEL_URL,
  MODEL_INPUT_SIZE,
  ONNX_WASM_PATHS,
  maskToAlpha,
  normalizeToTensor,
} from "@/lib/browser/background-remove";

describe("background remover — pure helpers", () => {
  it("normalizes RGBA pixels to a CHW ImageNet tensor", () => {
    // One white pixel + one black pixel, 2x1.
    const rgba = new Uint8ClampedArray([255, 255, 255, 255, 0, 0, 0, 255]);
    const out = normalizeToTensor(rgba, 2, 1);
    expect(out.length).toBe(6);
    // White pixel, red channel: (1 - 0.485) / 0.229.
    expect(out[0]).toBeCloseTo(2.2489, 3);
    // Black pixel, red channel: (0 - 0.485) / 0.229.
    expect(out[1]).toBeCloseTo(-2.1179, 3);
    // White pixel, green channel lives in the second plane.
    expect(out[2]).toBeCloseTo((1 - 0.456) / 0.224, 3);
  });

  it("turns a mask into alpha, cleaning faint haze and near-solid areas", () => {
    const alpha = maskToAlpha(new Float32Array([0, 0.01, 0.02, 0.5, 0.98, 0.99, 1]));
    expect(Array.from(alpha)).toEqual([0, 0, 0, 128, 255, 255, 255]);
  });

  it("points at the rembg Silueta release asset (never a fake or local model)", () => {
    expect(BACKGROUND_MODEL_URL).toBe(
      "https://github.com/danielgatis/rembg/releases/download/v0.0.0/silueta.onnx",
    );
    expect(BACKGROUND_MODEL_BYTES).toBeGreaterThan(40_000_000);
    expect(MODEL_INPUT_SIZE).toBe(320);
  });
});

describe("background remover — deployment wiring", () => {
  it("wasm files load from the installed onnxruntime-web version", () => {
    // If onnxruntime-web is upgraded, the pinned CDN path must follow
    // or the tool breaks in the browser with no error on the page.
    const pkg = JSON.parse(
      readFileSync(join(process.cwd(), "node_modules/onnxruntime-web/package.json"), "utf8"),
    ) as { version: string };
    expect(ONNX_WASM_PATHS).toBe(`https://cdn.jsdelivr.net/npm/onnxruntime-web@${pkg.version}/dist/`);
  });

  it("CSP allows the model download (github.com redirects to objects.githubusercontent.com)", () => {
    // A missing origin fails silently: fetch is refused and the tool
    // shows only its generic connection error.
    const config = readFileSync(join(process.cwd(), "next.config.ts"), "utf8");
    expect(config).toContain("https://github.com");
    expect(config).toContain("https://objects.githubusercontent.com");
    expect(config).toContain("https://cdn.jsdelivr.net");
    // The comment above the CSP explains why 'unsafe-eval' is NOT
    // used, so check the directive itself: wasm only, never JS eval.
    const scriptSrc = config.match(/"script-src[^"]*"/)?.[0] ?? "";
    expect(scriptSrc).toContain("'wasm-unsafe-eval'");
    expect(scriptSrc).not.toContain("'unsafe-eval'");
  });

  it("the tool is linked from the header, footer, sitemap and homepage", () => {
    for (const file of [
      "components/site/Header.tsx",
      "components/site/Footer.tsx",
      "app/sitemap.ts",
      "app/page.tsx",
    ]) {
      const src = readFileSync(join(process.cwd(), file), "utf8");
      expect(src).toContain("/background-remover");
    }
  });
});
