"use client";

import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { Label, TextInput, TextArea, Select, Alert } from "@/components/ui/field";
import { buildPayload, contrastRatio, type QrKind } from "@/lib/browser/qr-payload";

/**
 * Free QR code generator — runs entirely in the browser.
 * The text you type (including a Wi-Fi password) is never sent to a
 * server: the QR image is drawn locally with the qrcode library and
 * downloaded straight from this page.
 */
const KINDS: { id: QrKind; label: string }[] = [
  { id: "link", label: "Link / menu" },
  { id: "wifi", label: "Wi-Fi" },
  { id: "text", label: "Text" },
  { id: "email", label: "Email" },
  { id: "phone", label: "Phone" },
];

export function QrTool() {
  const [kind, setKind] = useState<QrKind>("link");
  const [fields, setFields] = useState<Record<string, string>>({ security: "WPA" });
  const [dark, setDark] = useState("#111111");
  const [light, setLight] = useState("#ffffff");
  // The QR image is stored with the exact inputs it was drawn for, so
  // a stale image is never shown for new inputs (and no state is set
  // synchronously inside the effect below).
  const [png, setPng] = useState<{ key: string; url: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const set = (k: string, v: string) => setFields((f) => ({ ...f, [k]: v }));

  const built = useMemo(() => buildPayload(kind, fields), [kind, fields]);
  const payload = "payload" in built ? built.payload : null;
  const ratio = contrastRatio(dark, light);
  const lowContrast = ratio !== null && ratio < 3;

  const pngKey = payload ? `${payload}|${dark}|${light}` : null;
  const pngUrl = png && pngKey && png.key === pngKey ? png.url : null;

  useEffect(() => {
    if (!payload || !pngKey) return;
    let cancelled = false;
    QRCode.toDataURL(payload, { width: 512, margin: 2, errorCorrectionLevel: "M", color: { dark, light } })
      .then((url) => { if (!cancelled) { setPng({ key: pngKey, url }); setError(null); } })
      .catch(() => { if (!cancelled) setError("That content could not be turned into a QR code. Shorten it and try again."); });
    return () => { cancelled = true; };
  }, [payload, pngKey, dark, light]);

  async function download(kindOut: "png" | "svg") {
    if (!payload) return;
    try {
      let href: string;
      if (kindOut === "png") {
        href = await QRCode.toDataURL(payload, { width: 1024, margin: 2, errorCorrectionLevel: "M", color: { dark, light } });
      } else {
        const svg = await QRCode.toString(payload, { type: "svg", margin: 2, errorCorrectionLevel: "M", color: { dark, light } });
        href = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
      }
      const a = document.createElement("a");
      a.href = href;
      a.download = `qr-code.${kindOut}`;
      a.click();
      if (kindOut === "svg") setTimeout(() => URL.revokeObjectURL(href), 4000);
    } catch {
      setError("Download failed in this browser. Try the other format.");
    }
  }

  return (
    <div className="mt-8 grid gap-6 md:grid-cols-2">
      <div className="border-2 border-line bg-white p-6 dark:bg-slate-900">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="QR code type">
          {KINDS.map((k) => (
            <button key={k.id} type="button" role="tab" aria-selected={kind === k.id}
              onClick={() => setKind(k.id)}
              className={`min-h-[44px] rounded-[3px] border-2 px-3 py-2 font-semibold ${kind === k.id ? "border-brand-dark bg-brand-dark text-white" : "border-line bg-white dark:bg-slate-900"}`}>
              {k.label}
            </button>
          ))}
        </div>

        <div className="mt-5 space-y-4">
          {kind === "link" && (
            <div>
              <Label htmlFor="qr-link">Link (website, menu, social page…)</Label>
              <TextInput id="qr-link" inputMode="url" placeholder="example.com/menu" value={fields.link ?? ""} onChange={(e) => set("link", e.target.value)} />
            </div>
          )}
          {kind === "text" && (
            <div>
              <Label htmlFor="qr-text">Text</Label>
              <TextArea id="qr-text" rows={4} placeholder="Type the text people will see when they scan…" value={fields.text ?? ""} onChange={(e) => set("text", e.target.value)} />
            </div>
          )}
          {kind === "wifi" && (
            <>
              <div>
                <Label htmlFor="qr-ssid">Wi-Fi name (SSID)</Label>
                <TextInput id="qr-ssid" placeholder="Cafe Wi-Fi" value={fields.ssid ?? ""} onChange={(e) => set("ssid", e.target.value)} />
              </div>
              <div>
                <Label htmlFor="qr-security">Security</Label>
                <Select id="qr-security" value={fields.security ?? "WPA"} onChange={(e) => set("security", e.target.value)}>
                  <option value="WPA">WPA / WPA2 / WPA3</option>
                  <option value="WEP">WEP (old routers)</option>
                  <option value="nopass">Open — no password</option>
                </Select>
              </div>
              {fields.security !== "nopass" && (
                <div>
                  <Label htmlFor="qr-wifi-pass">Wi-Fi password</Label>
                  <TextInput id="qr-wifi-pass" type="text" autoComplete="off" placeholder="Password guests will join with" value={fields.password ?? ""} onChange={(e) => set("password", e.target.value)} />
                  <p className="mt-1 text-sm text-muted-fg dark:text-slate-400">The password stays in your browser — it is only drawn into the QR code, never uploaded.</p>
                </div>
              )}
            </>
          )}
          {kind === "email" && (
            <>
              <div>
                <Label htmlFor="qr-email">Email address</Label>
                <TextInput id="qr-email" type="email" placeholder="hello@example.com" value={fields.email ?? ""} onChange={(e) => set("email", e.target.value)} />
              </div>
              <div>
                <Label htmlFor="qr-subject">Subject (optional)</Label>
                <TextInput id="qr-subject" value={fields.subject ?? ""} onChange={(e) => set("subject", e.target.value)} />
              </div>
            </>
          )}
          {kind === "phone" && (
            <div>
              <Label htmlFor="qr-phone">Phone number</Label>
              <TextInput id="qr-phone" type="tel" placeholder="+977 98XXXXXXXX" value={fields.phone ?? ""} onChange={(e) => set("phone", e.target.value)} />
            </div>
          )}

          <div className="flex flex-wrap gap-4">
            <div>
              <Label htmlFor="qr-dark">Code colour</Label>
              <input id="qr-dark" type="color" value={dark} onChange={(e) => setDark(e.target.value)} className="h-[44px] w-16 cursor-pointer border-2 border-line bg-white p-1 dark:bg-slate-900" />
            </div>
            <div>
              <Label htmlFor="qr-light">Background</Label>
              <input id="qr-light" type="color" value={light} onChange={(e) => setLight(e.target.value)} className="h-[44px] w-16 cursor-pointer border-2 border-line bg-white p-1 dark:bg-slate-900" />
            </div>
          </div>
          {lowContrast && (
            <Alert kind="error">These two colours are too close together — many phone cameras will fail to scan this code. Pick a much darker code colour on a light background.</Alert>
          )}
        </div>
      </div>

      <div className="border-2 border-line bg-white p-6 dark:bg-slate-900">
        <h2 className="text-lg font-bold">Your QR code</h2>
        {pngUrl ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- data URL generated in-browser */}
            <img src={pngUrl} alt="QR code preview" width={320} height={320} className="mx-auto mt-4 h-auto w-full max-w-[320px] border-2 border-line" />
            <p className="mt-3 break-all text-sm text-muted-fg dark:text-slate-400">Scans to: {payload}</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button type="button" onClick={() => download("png")} className="min-h-[44px] rounded-[3px] border-2 border-brand-dark bg-brand-dark px-5 py-2.5 font-semibold text-white">Download PNG (1024px)</button>
              <button type="button" onClick={() => download("svg")} className="min-h-[44px] rounded-[3px] border-2 border-line bg-white px-5 py-2.5 font-semibold dark:bg-slate-900">Download SVG</button>
              <button type="button" onClick={() => { if (payload) void navigator.clipboard?.writeText(payload).then(() => setCopied(true)).catch(() => {}); }}
                className="min-h-[44px] rounded-[3px] border-2 border-line bg-white px-5 py-2.5 font-semibold dark:bg-slate-900">
                {copied ? "Copied" : "Copy content"}
              </button>
            </div>
            <p className="mt-3 text-sm text-muted-fg dark:text-slate-400">Test it with your phone camera before printing. Print at least 2 cm × 2 cm, bigger for tables and posters.</p>
          </>
        ) : (
          <p className="mt-4 text-muted-fg dark:text-slate-300">
            {"error" in built ? built.error : "Fill in the form and your QR code appears here instantly."}
          </p>
        )}
        {error && <div className="mt-4"><Alert kind="error">{error}</Alert></div>}
      </div>
    </div>
  );
}
