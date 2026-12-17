// Pure QR payload builders for the in-browser QR generator.
// Nothing here touches the network or DOM, so it is unit-tested.

export const QR_MAX_CHARS = 1000;

export type QrKind = "link" | "text" | "wifi" | "email" | "phone";

function clean(v: string): string { return v.trim(); }

/** Normalise a user-typed link. Returns null for unsafe/empty input. */
export function normalizeLink(raw: string): string | null {
  const v = clean(raw);
  if (!v) return null;
  if (/^(javascript|data|vbscript|file):/i.test(v)) return null;
  if (/^https?:\/\//i.test(v)) return v;
  // Domain-like input (example.com, shop.example.com/menu) -> https.
  if (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(v)) return `https://${v}`;
  return null;
}

export function escapeWifi(v: string): string {
  return v.replace(/([\\;,:"'])/g, "\\$1");
}

export function wifiPayload(ssid: string, password: string, security: "WPA" | "WEP" | "nopass", hidden = false): string | null {
  const s = clean(ssid);
  if (!s) return null;
  if (security !== "nopass" && !password) return null;
  const parts = [`T:${security}`, `S:${escapeWifi(s)}`];
  if (security !== "nopass") parts.push(`P:${escapeWifi(password)}`);
  if (hidden) parts.push("H:true");
  return `WIFI:${parts.join(";")};;`;
}

export function emailPayload(to: string, subject = "", body = ""): string | null {
  const addr = clean(to);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addr)) return null;
  const q = new URLSearchParams();
  if (clean(subject)) q.set("subject", clean(subject));
  if (clean(body)) q.set("body", clean(body));
  const qs = q.toString();
  return `mailto:${addr}${qs ? `?${qs}` : ""}`;
}

export function phonePayload(raw: string): string | null {
  const v = clean(raw).replace(/[\s()-]/g, "");
  if (!/^\+?\d{5,15}$/.test(v)) return null;
  return `tel:${v}`;
}

export function buildPayload(kind: QrKind, fields: Record<string, string>): { payload: string } | { error: string } {
  let payload: string | null = null;
  if (kind === "link") {
    payload = normalizeLink(fields.link ?? "");
    if (!payload) return { error: "Enter a valid link, like example.com or https://example.com/menu" };
  } else if (kind === "text") {
    payload = clean(fields.text ?? "") || null;
    if (!payload) return { error: "Type the text for your QR code first." };
  } else if (kind === "wifi") {
    const sec = (fields.security === "WEP" || fields.security === "nopass") ? fields.security : "WPA";
    payload = wifiPayload(fields.ssid ?? "", fields.password ?? "", sec, fields.hidden === "true");
    if (!payload) return { error: "Enter the Wi-Fi name, and the password unless the network is open." };
  } else if (kind === "email") {
    payload = emailPayload(fields.email ?? "", fields.subject ?? "", fields.body ?? "");
    if (!payload) return { error: "Enter a valid email address." };
  } else {
    payload = phonePayload(fields.phone ?? "");
    if (!payload) return { error: "Enter a valid phone number (digits, optional + country code)." };
  }
  if (payload.length > QR_MAX_CHARS) return { error: `That is too long for a reliable QR code (max ${QR_MAX_CHARS} characters). Shorten it and try again.` };
  return { payload };
}

function luminance(hex: string): number | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

/** Contrast ratio between two hex colours; scanners need dark on light. */
export function contrastRatio(a: string, b: string): number | null {
  const la = luminance(a), lb = luminance(b);
  if (la === null || lb === null) return null;
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}
