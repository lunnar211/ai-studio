"use client";
import { useEffect, useRef, useState } from "react";
import { Download, Loader2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/field";
import { trackEvent } from "@/lib/analytics";
import {
  BACKGROUND_MODEL_BYTES,
  getBackgroundSession,
  hasCachedModel,
  removeBackground,
} from "@/lib/browser/background-remove";
import {
  BACKGROUND_COLOURS,
  colouredFileName,
  normaliseHexColour,
} from "@/lib/browser/background-colour";

const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
// Decimal megabytes, matching the "about 44 MB" copy: the model file
// is 44,173,029 bytes, i.e. 44.2 MB. (Binary MiB would print 42 and
// disagree with the page text.)
const MB = 1_000_000;

const TOO_LARGE_ERROR =
  "That photo is too large. Try a photo under 10 MB.";
const WRONG_TYPE_ERROR =
  "That file is not a JPG, PNG or WebP photo. Try a photo in one of those formats.";
const CONNECTION_ERROR =
  "The connection broke before the result came back. Check your connection and try again.";

type Stage = "idle" | "model" | "removing" | "done";

export function BackgroundRemoverTool() {
  const [file, setFile] = useState<File | null>(null);
  const [beforeUrl, setBeforeUrl] = useState("");
  const [afterUrl, setAfterUrl] = useState("");
  const [afterName, setAfterName] = useState("no-background.png");
  const [outSize, setOutSize] = useState("");
  const [stage, setStage] = useState<Stage>("idle");
  const [stageNote, setStageNote] = useState("");
  const [modelProgress, setModelProgress] = useState<{ loaded: number; total: number | null } | null>(null);
  const [modelCached, setModelCached] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [dragOver, setDragOver] = useState(false);
  // Solid colour to put behind the cut-out (null = transparent).
  const [bgHex, setBgHex] = useState<string | null>(null);
  const [customHex, setCustomHex] = useState("#2563eb");
  const inputRef = useRef<HTMLInputElement>(null);
  // Every blob URL the tool creates, so they are all released when
  // the page is left. Re-picking a file revokes the old URLs at once
  // (see pick) — never in an effect that watches the URLs, because
  // that would revoke the before-image the moment the after-image
  // appears.
  const createdUrls = useRef<string[]>([]);
  useEffect(() => {
    const urls = createdUrls.current;
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  // If the model is already saved on this device, say so up front —
  // the first run needs no download at all.
  useEffect(() => {
    let cancelled = false;
    hasCachedModel().then((cached) => {
      if (!cancelled) setModelCached(cached);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  function pick(f: File | undefined) {
    if (!f) return;
    setError("");
    if (beforeUrl) URL.revokeObjectURL(beforeUrl);
    if (afterUrl) URL.revokeObjectURL(afterUrl);
    setAfterUrl("");
    setOutSize("");
    setStage("idle");
    setStageNote("");
    setModelProgress(null);
    setBgHex(null);
    if (!ACCEPTED_TYPES.includes(f.type)) {
      setError(WRONG_TYPE_ERROR);
      return;
    }
    if (f.size > MAX_BYTES) {
      setError(TOO_LARGE_ERROR);
      return;
    }
    setFile(f);
    const url = URL.createObjectURL(f);
    createdUrls.current.push(url);
    setBeforeUrl(url);
    const base = f.name.replace(/\.[^.]+$/, "") || "photo";
    setAfterName(`${base}-no-background.png`);
  }

  async function run() {
    if (!file || !beforeUrl || loading) return;
    setLoading(true);
    setError("");
    setAfterUrl("");
    try {
      setStage("model");
      setStageNote(
        modelCached
          ? "Loading the background model saved on this device…"
          : "Downloading the background model once (about 44 MB) — it is then saved on this device, so the next photo starts at once.",
      );
      const session = await getBackgroundSession((loaded, total) => {
        setModelProgress({ loaded, total });
      });
      setModelProgress(null);
      setModelCached(true);
      setStage("removing");
      setStageNote("Finding the subject and cutting out the background…");
      const result = await removeBackground(beforeUrl, session);
      const url = URL.createObjectURL(result.blob);
      createdUrls.current.push(url);
      setAfterUrl(url);
      setOutSize(`${result.width} × ${result.height}px`);
      setStage("done");
      setStageNote("");
      trackEvent("background_remove");
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      setError(
        message.includes("downloaded") || message.includes("connection") || message.includes("network")
          ? CONNECTION_ERROR
          : message || "Something went wrong. Your original is unchanged — please try again.",
      );
      setStage("idle");
      setStageNote("");
    } finally {
      setLoading(false);
    }
  }

  function downloadPng() {
    if (!afterUrl) return;
    const a = document.createElement("a");
    a.href = afterUrl;
    a.download = afterName;
    a.click();
    trackEvent("background_download");
  }

  async function downloadColoured(ext: "jpg" | "png") {
    if (!afterUrl) return;
    const hex = normaliseHexColour(bgHex ?? "#ffffff") ?? "#ffffff";
    try {
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("load"));
        img.src = afterUrl;
      });
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = hex;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, ext === "jpg" ? "image/jpeg" : "image/png", 0.92),
      );
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = colouredFileName(afterName, hex, ext);
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      trackEvent("background_download");
    } catch {
      setError("That download could not be made. The transparent PNG download still works.");
    }
  }

  function reset() {
    setFile(null);
    setBeforeUrl("");
    setAfterUrl("");
    setOutSize("");
    setStage("idle");
    setStageNote("");
    setError("");
    setModelProgress(null);
    inputRef.current?.click();
  }

  const modelMb = (BACKGROUND_MODEL_BYTES / MB).toFixed(0);
  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        aria-label="Drop a photo here or choose a file"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          pick(e.dataTransfer.files?.[0]);
        }}
        className={`mt-5 flex min-h-[160px] flex-col items-center justify-center gap-2 rounded-[3px] border-2 border-dashed p-6 text-center ${
          dragOver ? "border-brand bg-cream dark:bg-slate-800" : "border-line"
        }`}
      >
        <Upload size={28} className="text-brand" aria-hidden="true" />
        <p className="font-semibold">{file ? file.name : "Drop your photo here, or choose a file"}</p>
        <p className="text-sm text-muted-fg dark:text-slate-400">
          JPG, PNG or WebP, up to 10 MB. Your photo never leaves your device — the background is
          removed in your browser. No account, no watermark, no daily limit.
        </p>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          aria-label="Choose a photo file"
          onChange={(e) => pick(e.target.files?.[0])}
        />
      </div>

      {modelCached && !afterUrl && (
        <p className="mt-3 text-sm text-muted-fg dark:text-slate-400" role="status">
          The background model is already saved on this device — no download needed.
        </p>
      )}

      {error && (
        <div className="mt-4">
          <Alert kind="error">{error}</Alert>
        </div>
      )}

      {loading && (
        <div className="mt-4" role="status" aria-live="polite">
          <p className="font-semibold">
            {stage === "model" ? "Getting the background model ready…" : "Removing the background…"}
          </p>
          {stage === "model" && modelProgress && (
            <div className="mt-2">
              <div className="h-3 w-full overflow-hidden rounded-[3px] bg-cream dark:bg-slate-800">
                <div
                  className="h-3 rounded-[3px] bg-brand transition-all"
                  style={{
                    width: modelProgress.total
                      ? `${Math.min(100, (modelProgress.loaded / modelProgress.total) * 100)}%`
                      : "33%",
                  }}
                />
              </div>
              <p className="mt-1 text-sm text-muted-fg dark:text-slate-400">
                Downloaded {(modelProgress.loaded / MB).toFixed(1)} MB
                {modelProgress.total ? ` of ${(modelProgress.total / MB).toFixed(0)} MB` : ` of about ${modelMb} MB`}…
              </p>
            </div>
          )}
          {stageNote && <p className="mt-1 text-sm text-muted-fg dark:text-slate-400">{stageNote}</p>}
          {stage === "removing" && (
            <p className="mt-1 flex items-center gap-2 text-sm text-muted-fg dark:text-slate-400">
              <Loader2 size={16} className="animate-spin" aria-hidden="true" />
              This usually takes about 10–20 seconds.
            </p>
          )}
        </div>
      )}

      <p className="mt-4 text-sm text-muted-fg dark:text-slate-400" role="status">
        Free, unlimited background removal. The first photo on a device downloads the model once
        (about {modelMb} MB); after that it is saved and later photos start at once.
      </p>
      <Button type="button" onClick={run} disabled={!file || loading} className="mt-3 w-full sm:w-auto">
        {loading && <Loader2 size={18} className="animate-spin" aria-hidden="true" />}
        {loading ? "Working…" : "Remove background — free, unlimited"}
      </Button>

      {stage === "done" && afterUrl && (
        <div className="mt-4">
          <Alert kind="success">Background removed{outSize ? ` — Done. Output ${outSize}.` : "."}</Alert>
        </div>
      )}

      {beforeUrl && (
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <figure className="border-2 border-line bg-white p-4 dark:bg-slate-900">
            <figcaption className="mb-2 font-semibold">Before</figcaption>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={beforeUrl}
              alt="Original photo before background removal"
              className="max-h-[420px] w-full object-contain bg-cream dark:bg-slate-800"
            />
          </figure>
          <figure className="border-2 border-line bg-white p-4 dark:bg-slate-900">
            <figcaption className="mb-2 font-semibold">
              After — {bgHex ? `on ${bgHex}` : "transparent background"}
            </figcaption>
            {afterUrl ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={afterUrl}
                  alt="Photo with the background removed"
                  className="max-h-[420px] w-full object-contain"
                  style={
                    bgHex
                      ? { backgroundColor: bgHex }
                      : {
                          backgroundImage:
                            "repeating-conic-gradient(#d1d5db 0% 25%, #ffffff 0% 50%)",
                          backgroundSize: "24px 24px",
                        }
                  }
                />
                <div className="mt-4">
                  <p className="font-semibold" id="bg-colour-label">
                    Put it on a colour
                  </p>
                  <p className="mt-1 text-sm text-muted-fg dark:text-slate-400">
                    Pick a colour to preview the cut-out on it — good for shop listings and
                    profile pictures. Transparent keeps no background at all.
                  </p>
                  <div
                    className="mt-2 flex flex-wrap items-center gap-2"
                    role="group"
                    aria-labelledby="bg-colour-label"
                  >
                    {BACKGROUND_COLOURS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        aria-pressed={bgHex === c.hex}
                        aria-label={`Background: ${c.label}`}
                        title={c.label}
                        onClick={() => setBgHex(c.hex)}
                        className={`flex min-h-[44px] items-center gap-2 rounded-[3px] border-2 px-3 font-medium ${
                          bgHex === c.hex
                            ? "border-brand bg-cream dark:bg-slate-800"
                            : "border-line bg-white dark:bg-slate-900"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="inline-block h-5 w-5 rounded-[3px] border border-line"
                          style={
                            c.hex
                              ? { backgroundColor: c.hex }
                              : {
                                  backgroundImage:
                                    "repeating-conic-gradient(#d1d5db 0% 25%, #ffffff 0% 50%)",
                                  backgroundSize: "10px 10px",
                                }
                          }
                        />
                        {c.label}
                      </button>
                    ))}
                    <label className="flex min-h-[44px] items-center gap-2 rounded-[3px] border-2 border-line bg-white px-3 font-medium dark:bg-slate-900">
                      <input
                        type="color"
                        aria-label="Custom background colour"
                        value={customHex}
                        onChange={(e) => {
                          const hex = normaliseHexColour(e.target.value);
                          if (hex) {
                            setCustomHex(hex);
                            setBgHex(hex);
                          }
                        }}
                        className="h-8 w-10 cursor-pointer"
                      />
                      Custom
                    </label>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-3">
                  <Button type="button" variant="secondary" onClick={downloadPng}>
                    <Download size={18} aria-hidden="true" /> Download PNG (transparent)
                  </Button>
                  <Button type="button" variant="outline" onClick={() => downloadColoured("jpg")}>
                    <Download size={18} aria-hidden="true" /> Download JPG on {bgHex ?? "#ffffff"}
                  </Button>
                  {bgHex && (
                    <Button type="button" variant="outline" onClick={() => downloadColoured("png")}>
                      <Download size={18} aria-hidden="true" /> Download PNG on {bgHex}
                    </Button>
                  )}
                </div>
              </>
            ) : (
              <div className="flex min-h-[200px] items-center justify-center text-muted-fg dark:text-slate-400">
                {loading ? "Removing the background…" : "Your photo with no background will appear here."}
              </div>
            )}
          </figure>
        </div>
      )}

      {afterUrl && (
        <div className="mt-4">
          <Button type="button" variant="outline" onClick={reset}>
            Remove the background from another photo
          </Button>
        </div>
      )}
    </div>
  );
}
