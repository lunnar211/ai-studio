// Experiential Labs adapter tests: no-key 503, mocked OpenAI-compatible
// success (URL + default/override model), SAFE/UNSAFE moderation parsing,
// unparseable moderation throws, and registry priority after Groq/Gemini.
// All fetch calls are stubbed — no real provider is ever contacted.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetBreakers } from "../lib/ai/circuit";
import { explabsChat, explabsModel, explabsModerateText } from "../lib/ai/adapters/explabs";
import { priorityFor, providerEnabled } from "../lib/ai/registry";
import { routeModerationText, routeText } from "../lib/ai/router";

function jsonResponse(status: number, body: unknown) {
  return { ok: status >= 200 && status < 300, status, json: async () => body };
}

describe("explabs adapter", () => {
  const realFetch = globalThis.fetch;
  beforeEach(() => {
    resetBreakers();
    delete process.env.EXPLABS_API_KEY;
    delete process.env.EXPLABS_MODEL;
  });
  afterEach(() => {
    globalThis.fetch = realFetch;
    delete process.env.EXPLABS_API_KEY;
    delete process.env.EXPLABS_MODEL;
    delete process.env.GROQ_API_KEY;
    delete process.env.GEMINI_API_KEY;
    delete process.env.NVIDIA_API_KEY;
    delete process.env.OPENROUTER_API_KEY;
    resetBreakers();
    vi.unstubAllGlobals();
  });

  it("throws AI_NOT_CONFIGURED 503 without a key and never fetches", async () => {
    globalThis.fetch = (async () => {
      throw new Error("fetch must not be called without a key");
    }) as unknown as typeof fetch;
    await expect(explabsChat({ user: "hi" })).rejects.toMatchObject({
      code: "AI_NOT_CONFIGURED",
      status: 503,
    });
    await expect(explabsModerateText({ text: "hi" })).rejects.toMatchObject({
      code: "AI_NOT_CONFIGURED",
      status: 503,
    });
    expect(providerEnabled("explabs", {})).toBe(false);
  });

  it("posts to the OpenAI-compatible endpoint with the default model", async () => {
    process.env.EXPLABS_API_KEY = "test-key";
    let seenUrl = "";
    let seenBody: { model?: string } = {};
    globalThis.fetch = (async (url: string, init?: { body?: string }) => {
      seenUrl = url;
      seenBody = JSON.parse(init?.body ?? "{}") as { model?: string };
      return jsonResponse(200, { choices: [{ message: { content: "hello back" } }] });
    }) as unknown as typeof fetch;
    const result = await explabsChat({ user: "hi" });
    expect(seenUrl).toBe("https://api.experientiallabs.ai/v1/chat/completions");
    expect(seenBody.model).toBe("experiential-medium");
    expect(result).toMatchObject({ provider: "explabs", text: "hello back", model: "experiential-medium" });
    expect(providerEnabled("explabs", {})).toBe(true);
    expect(providerEnabled("explabs", { "ai.provider.explabs": "false" })).toBe(false);
  });

  it("honours the EXPLABS_MODEL override", async () => {
    process.env.EXPLABS_API_KEY = "test-key";
    process.env.EXPLABS_MODEL = "experiential-large";
    expect(explabsModel()).toBe("experiential-large");
    globalThis.fetch = (async () =>
      jsonResponse(200, { choices: [{ message: { content: "ok" } }] })) as unknown as typeof fetch;
    const result = await explabsChat({ user: "hi" });
    expect(result.model).toBe("experiential-large");
  });

  it("classifies SAFE/UNSAFE and throws on an unparseable answer", async () => {
    process.env.EXPLABS_API_KEY = "test-key";
    globalThis.fetch = (async () =>
      jsonResponse(200, { choices: [{ message: { content: "SAFE" } }] })) as unknown as typeof fetch;
    expect(await explabsModerateText({ text: "a blue logo" })).toMatchObject({
      flagged: false,
      categories: [],
      provider: "explabs",
    });

    globalThis.fetch = (async () =>
      jsonResponse(200, { choices: [{ message: { content: "UNSAFE harassment" } }] })) as unknown as typeof fetch;
    const unsafe = await explabsModerateText({ text: "something nasty" });
    expect(unsafe.flagged).toBe(true);
    expect(unsafe.categories).toEqual(["unsafe"]);

    globalThis.fetch = (async () =>
      jsonResponse(200, { choices: [{ message: { content: "maybe?" } }] })) as unknown as typeof fetch;
    await expect(explabsModerateText({ text: "hi" })).rejects.toMatchObject({ code: "EXPLABS_EMPTY" });
  });

  it("sits after groq/gemini in text priority, ahead of openrouter", () => {
    expect(priorityFor("text", "FREE")).toEqual(["groq", "gemini", "explabs", "openrouter"]);
    expect(priorityFor("text", "PREMIUM")).toEqual(["groq", "gemini", "explabs", "openrouter"]);
    expect(priorityFor("moderation-text", "FREE")).toEqual(["nvidia", "groq", "explabs", "openrouter"]);
  });

  it("routeText reaches explabs when groq/gemini are unconfigured", async () => {
    process.env.EXPLABS_API_KEY = "test-key";
    globalThis.fetch = (async (url: string) => {
      if (url.includes("api.experientiallabs.ai")) {
        return jsonResponse(200, { choices: [{ message: { content: "via explabs" } }] });
      }
      throw new Error(`unexpected fetch: ${url}`);
    }) as unknown as typeof fetch;
    const result = await routeText({ user: "hello", timeoutMs: 5000 });
    expect(result).toMatchObject({ provider: "explabs", text: "via explabs" });
  });

  it("routeModerationText falls back to explabs when NVIDIA fails", async () => {
    process.env.NVIDIA_API_KEY = "test-key";
    process.env.EXPLABS_API_KEY = "test-key";
    globalThis.fetch = (async (url: string) => {
      if (url.includes("integrate.api.nvidia.com")) return jsonResponse(500, {});
      if (url.includes("api.experientiallabs.ai")) {
        return jsonResponse(200, { choices: [{ message: { content: "SAFE" } }] });
      }
      throw new Error(`unexpected fetch: ${url}`);
    }) as unknown as typeof fetch;
    const result = await routeModerationText({ text: "a blue logo" });
    expect(result).toMatchObject({ checked: true, flagged: false, provider: "explabs" });
  });
});
