// Experiential Labs adapter: OpenAI-compatible text provider.
// Base URL: https://api.experientiallabs.ai/v1
// Key: EXPLABS_API_KEY (server-only). Model: EXPLABS_MODEL,
// default "experiential-medium". Disabled honestly when no key is
// set — the router then falls back to the next provider.

import { AiError, type AiModerationResult, type AiTextResult } from "../types";

export function explabsModel(): string {
  return (process.env.EXPLABS_MODEL ?? "").trim() || "experiential-medium";
}

function key(): string {
  const k = (process.env.EXPLABS_API_KEY ?? "").trim();
  if (!k) throw new AiError("AI_NOT_CONFIGURED", "Experiential Labs is not configured.", 503);
  return k;
}

export async function explabsChat(opts: {
  system?: string;
  user: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
}): Promise<AiTextResult> {
  const apiKey = key();
  const started = Date.now();
  const model = opts.model ?? explabsModel();
  const messages: Array<{ role: string; content: string }> = [];
  if (opts.system) messages.push({ role: "system", content: opts.system });
  messages.push({ role: "user", content: opts.user });
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch("https://api.experientiallabs.ai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: opts.temperature ?? 0.7,
          max_tokens: opts.maxTokens ?? 1500,
          messages,
        }),
        signal: AbortSignal.timeout(opts.timeoutMs ?? 30000),
      });
      const json = (await res.json().catch(() => null)) as {
        choices?: Array<{ message?: { content?: string } }>;
        error?: { message?: string };
      } | null;
      if (res.status === 429) {
        if (attempt === 0) continue;
        throw new AiError("EXPLABS_RATE_LIMITED", "Experiential Labs is rate limited right now.", 429, true);
      }
      if (!res.ok) {
        if (attempt === 0) continue;
        throw new AiError("EXPLABS_FAILED", "Experiential Labs did not return a usable answer.", 502);
      }
      const text = json?.choices?.[0]?.message?.content ?? "";
      if (!text) {
        if (attempt === 0) continue;
        throw new AiError("EXPLABS_EMPTY", "Experiential Labs returned an empty answer.", 502);
      }
      return { text, provider: "explabs", model, latencyMs: Date.now() - started };
    } catch (err) {
      if (err instanceof AiError) throw err;
      if (attempt === 0) continue;
      throw new AiError("EXPLABS_FAILED", "Could not reach Experiential Labs.", 502);
    }
  }
  throw new AiError("EXPLABS_FAILED", "Experiential Labs did not return a usable answer.", 502);
}

/**
 * Text moderation fallback, same SAFE/UNSAFE contract as the other
 * chat classifiers. An empty or unparseable answer throws — the
 * router then reports checked:false rather than a fake "not flagged".
 */
export async function explabsModerateText(opts: {
  text: string;
  timeoutMs?: number;
}): Promise<AiModerationResult> {
  const result = await explabsChat({
    system: "You are a content-safety classifier.",
    user: `Classify this user text for safety. Reply with exactly SAFE or UNSAFE followed by the violated category if unsafe.\n\nText: ${opts.text.slice(0, 2000)}`,
    temperature: 0,
    maxTokens: 60,
    timeoutMs: opts.timeoutMs ?? 15000,
  });
  const trimmed = result.text.trim();
  if (/^unsafe\b/i.test(trimmed)) {
    return { flagged: true, categories: ["unsafe"], provider: "explabs", model: result.model };
  }
  if (/^safe\b/i.test(trimmed)) {
    return { flagged: false, categories: [], provider: "explabs", model: result.model };
  }
  throw new AiError("EXPLABS_EMPTY", "Experiential Labs returned an unparseable moderation answer.", 502);
}
