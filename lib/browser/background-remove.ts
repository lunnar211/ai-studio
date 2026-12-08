// Background removal that runs entirely in the visitor's browser —
// no upload, no server cost, no sign-in, no daily cap. The model is
// the Silueta (U2Net-family) segmentation model published by the
// rembg project; it is downloaded once from the rembg GitHub release
// and then cached in IndexedDB on the visitor's device.
//
// PROVEN 2026-12-08 (Node probe with this repo's own onnxruntime-web
// 1.31.1 + sharp, on public/gallery/man-19th-century.jpg): input
// name "input.1", first output is a 320x320 mask in [0,1] (sigmoid
// already applied), and Silueta's mask is a clean person-only
// silhouette while the smaller u2netp (4.5 MB) kept half the chair
// beside him. That is why Silueta (44 MB) is the model, not u2netp.
// The probe script is not kept in the repo; the vitest suite below
// covers the pure helpers, and the live tool is verified in a browser.
import * as ort from "onnxruntime-web";

export const BACKGROUND_MODEL_URL =
  "https://github.com/danielgatis/rembg/releases/download/v0.0.0/silueta.onnx";
/** Size of the release asset, in bytes — shown honestly in the UI. */
export const BACKGROUND_MODEL_BYTES = 44_173_029;
/** The model only ever sees a 320x320 image. */
export const MODEL_INPUT_SIZE = 320;
/** onnxruntime-web wasm files load from the pinned CDN version —
 * the same pattern the old browser colorize used (see next.config.ts:
 * jsDelivr is in script-src/connect-src for exactly this). The
 * version must match the installed onnxruntime-web (see the test). */
export const ONNX_WASM_PATHS =
  "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/";

const MODEL_CACHE_KEY = "silueta-v1";
const DB_NAME = "ai-studio-models";
const DB_STORE = "models";

const MEAN = [0.485, 0.456, 0.406];
const STD = [0.229, 0.224, 0.225];

export type ModelProgress = (loadedBytes: number, totalBytes: number | null) => void;

/**
 * ImageNet-normalize RGBA pixels (row-major, 4 channels) into a CHW
 * float tensor for the model: (pixel/255 - mean) / std, channel-first.
 */
export function normalizeToTensor(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
): Float32Array {
  const pixels = width * height;
  const out = new Float32Array(3 * pixels);
  for (let i = 0; i < pixels; i++) {
    for (let c = 0; c < 3; c++) {
      out[c * pixels + i] = (rgba[i * 4 + c] / 255 - MEAN[c]) / STD[c];
    }
  }
  return out;
}

/**
 * Turn a 0..1 mask into alpha bytes. Faint haze (<= 2% — background
 * the model was unsure about) becomes fully transparent and near-solid
 * (>= 98%) becomes fully opaque, so the cut-out has no grey film;
 * soft edges in between are kept as-is.
 */
export function maskToAlpha(mask: ArrayLike<number>): Uint8ClampedArray {
  const out = new Uint8ClampedArray(mask.length);
  for (let i = 0; i < mask.length; i++) {
    const v = mask[i];
    out[i] = v <= 0.02 ? 0 : v >= 0.98 ? 255 : Math.round(v * 255);
  }
  return out;
}

function openModelDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(DB_STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Could not open the model store."));
  });
}

/** True when the model is already saved on this device (no bytes read). */
export async function hasCachedModel(): Promise<boolean> {
  try {
    const db = await openModelDb();
    try {
      return await new Promise<boolean>((resolve, reject) => {
        const req = db
          .transaction(DB_STORE, "readonly")
          .objectStore(DB_STORE)
          .getKey(MODEL_CACHE_KEY);
        req.onsuccess = () => resolve(req.result !== undefined);
        req.onerror = () => reject(req.error ?? new Error("Model store read failed."));
      });
    } finally {
      db.close();
    }
  } catch {
    return false;
  }
}

export async function getCachedModel(): Promise<ArrayBuffer | null> {
  const db = await openModelDb();
  try {
    return await new Promise<ArrayBuffer | null>((resolve, reject) => {
      const req = db.transaction(DB_STORE, "readonly").objectStore(DB_STORE).get(MODEL_CACHE_KEY);
      req.onsuccess = () => resolve((req.result as ArrayBuffer | undefined) ?? null);
      req.onerror = () => reject(req.error ?? new Error("Model store read failed."));
    });
  } finally {
    db.close();
  }
}

async function putCachedModel(bytes: ArrayBuffer): Promise<void> {
  const db = await openModelDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const req = db.transaction(DB_STORE, "readwrite").objectStore(DB_STORE).put(bytes, MODEL_CACHE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error ?? new Error("Model store write failed."));
    });
  } finally {
    db.close();
  }
}

/**
 * Fetch the model (with real byte progress), saving it to the
 * on-device cache on success. A failed cache write never blocks the
 * tool — the model still works for this visit.
 */
export async function fetchModel(onProgress?: ModelProgress): Promise<ArrayBuffer> {
  const res = await fetch(BACKGROUND_MODEL_URL);
  if (!res.ok || !res.body) {
    throw new Error("The background model could not be downloaded. Check your connection and try again.");
  }
  const total = Number(res.headers.get("content-length")) || null;
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loaded += value.length;
    onProgress?.(loaded, total);
  }
  const bytes = new Uint8Array(loaded);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  const buffer = bytes.buffer as ArrayBuffer;
  try {
    await putCachedModel(buffer);
  } catch {
    // Cache failure is not a tool failure.
  }
  return buffer;
}

let sessionPromise: Promise<ort.InferenceSession> | null = null;

/** Load (or reuse) the background-removal session. First call on a
 *  device downloads the model; later calls reuse the saved copy. */
export function getBackgroundSession(onProgress?: ModelProgress): Promise<ort.InferenceSession> {
  if (!sessionPromise) {
    ort.env.wasm.wasmPaths = ONNX_WASM_PATHS;
    sessionPromise = (async () => {
      const cached = await getCachedModel().catch(() => null);
      const bytes = cached ?? (await fetchModel(onProgress));
      return ort.InferenceSession.create(bytes, { executionProviders: ["wasm"] });
    })().catch((err: unknown) => {
      sessionPromise = null;
      throw err;
    });
  }
  return sessionPromise;
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("That file could not be opened as a photo. Try a JPG, PNG or WebP photo."));
    img.src = url;
  });
}

function canvasOf(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("This browser could not start the photo tool.");
  return [canvas, ctx];
}

/**
 * Remove the background of an image already loaded in the browser.
 * Returns a PNG blob (transparent background) at the photo's original
 * size, plus its dimensions.
 */
export async function removeBackground(
  imageUrl: string,
  session: ort.InferenceSession,
): Promise<{ blob: Blob; width: number; height: number }> {
  const img = await loadImage(imageUrl);
  const width = img.naturalWidth;
  const height = img.naturalHeight;

  // 1. The model sees a 320x320 copy (stretched, as rembg does).
  const [, smallCtx] = canvasOf(MODEL_INPUT_SIZE, MODEL_INPUT_SIZE);
  smallCtx.drawImage(img, 0, 0, MODEL_INPUT_SIZE, MODEL_INPUT_SIZE);
  const small = smallCtx.getImageData(0, 0, MODEL_INPUT_SIZE, MODEL_INPUT_SIZE);
  const tensor = new ort.Tensor(
    "float32",
    normalizeToTensor(small.data, MODEL_INPUT_SIZE, MODEL_INPUT_SIZE),
    [1, 3, MODEL_INPUT_SIZE, MODEL_INPUT_SIZE],
  );
  const results = await session.run({ [session.inputNames[0]]: tensor });
  const mask = results[session.outputNames[0]].data as Float32Array;

  // 2. Grow the 320x320 mask back to the photo's size (smooth).
  const [maskCanvas, maskCtx] = canvasOf(MODEL_INPUT_SIZE, MODEL_INPUT_SIZE);
  const maskImage = maskCtx.createImageData(MODEL_INPUT_SIZE, MODEL_INPUT_SIZE);
  const alpha = maskToAlpha(mask);
  for (let i = 0; i < MODEL_INPUT_SIZE * MODEL_INPUT_SIZE; i++) {
    maskImage.data[i * 4] = alpha[i];
    maskImage.data[i * 4 + 1] = alpha[i];
    maskImage.data[i * 4 + 2] = alpha[i];
    maskImage.data[i * 4 + 3] = 255;
  }
  maskCtx.putImageData(maskImage, 0, 0);
  const [, fullMaskCtx] = canvasOf(width, height);
  fullMaskCtx.imageSmoothingEnabled = true;
  fullMaskCtx.imageSmoothingQuality = "high";
  fullMaskCtx.drawImage(maskCanvas, 0, 0, width, height);
  const fullMask = fullMaskCtx.getImageData(0, 0, width, height).data;

  // 3. Cut out: original colours, mask as the alpha channel.
  const [outCanvas, outCtx] = canvasOf(width, height);
  outCtx.drawImage(img, 0, 0, width, height);
  const outImage = outCtx.getImageData(0, 0, width, height);
  for (let i = 0; i < width * height; i++) {
    outImage.data[i * 4 + 3] = fullMask[i * 4];
  }
  outCtx.putImageData(outImage, 0, 0);
  const blob = await new Promise<Blob>((resolve, reject) => {
    outCanvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("The result could not be saved as a PNG."))),
      "image/png",
    );
  });
  return { blob, width, height };
}
