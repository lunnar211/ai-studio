"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Alert } from "@/components/ui/field";

// Live colorize/restore status, read from /api/photo/capabilities —
// the same flag the photo enhancer gates on. The banner renders the
// "unavailable" state immediately, including in the server-rendered HTML,
// so a visitor sees it before JS runs and with JS off — the page never
// promises colorize works while it 503s. It flips to the "available"
// message only when the live check confirms colorize is on, so it heals
// itself the day the server is set up (DATABASE_URL + prisma db push)
// with no code change. A failed fetch keeps the unavailable banner, which
// is the honest state for that visitor.
export function PhotoAvailability() {
  const [colorize, setColorize] = useState<boolean>(false);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/photo/capabilities")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancelled && d && typeof d.colorize === "boolean") setColorize(d.colorize);
      })
      .catch(() => null);
    return () => {
      cancelled = true;
    };
  }, []);
  if (colorize) {
    return (
      <div className="mt-4 max-w-2xl">
        <Alert kind="success">Colorize and restore are available right now — free and unlimited on the free tier.</Alert>
      </div>
    );
  }
  return (
    <div className="mt-4 max-w-2xl">
      <Alert kind="info">
        <strong>Colorize and restore are unavailable right now</strong> — the server behind
        them isn&apos;t set up yet. They are part of the free tier and will be free and
        unlimited when they are back. Until then, these tools work free right now:{" "}
        <Link className="underline" href="/photo-enhancer">Photo Enhancer</Link>,{" "}
        <Link className="underline" href="/photo-upscaler">Photo Upscaler</Link> and{" "}
        <Link className="underline" href="/ai-logo-maker">AI Logo Maker</Link>.
      </Alert>
    </div>
  );
}
