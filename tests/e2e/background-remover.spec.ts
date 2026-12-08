import { test, expect } from "@playwright/test";
import * as path from "node:path";

/**
 * Background remover: runs entirely in the browser (Silueta ONNX
 * model, fetched once from the rembg GitHub release and cached in
 * IndexedDB). The full-flow test below downloads the 44 MB model on
 * first run, so it carries a long timeout — it is the proof the tool
 * actually works in a real browser, not just that the page renders.
 */

test("background remover page renders with free-unlimited copy", async ({ page }) => {
  await page.goto("/background-remover");
  await expect(page.getByRole("heading", { name: "Background Remover" })).toBeVisible();
  await expect(page.getByText(/never leaves your device/i).first()).toBeVisible();
  await expect(page.getByRole("button", { name: /Drop a photo here/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Remove background — free, unlimited" })).toBeVisible();
  // Header + footer link the new tool.
  await expect(page.getByRole("link", { name: "Background Remover" }).first()).toBeVisible();
});

test("background remover cuts out a real portrait end to end", async ({ page }) => {
  test.setTimeout(180_000);
  const fixture = path.join(process.cwd(), "public/gallery/man-19th-century.jpg");
  await page.goto("/background-remover");
  await page.getByLabel("Choose a photo file").setInputFiles(fixture);
  await expect(page.getByText("man-19th-century.jpg")).toBeVisible();
  await page.getByRole("button", { name: "Remove background — free, unlimited" }).click();
  // First run downloads the model once, then removes the background.
  await expect(page.getByText(/Background removed/)).toBeVisible({ timeout: 150_000 });
  await expect(page.getByRole("img", { name: "Photo with the background removed" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Download PNG \(transparent\)/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Download JPG \(white background\)/ })).toBeVisible();
});
