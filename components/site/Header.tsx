"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X, Sparkles, ChevronDown } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

// All 10 tools, alphabetical. The header used to link only 4 of them —
// the other 4 were reachable only from homepage cards, never from a tool
// page. Labels match the footer so the two navs never disagree.
const TOOLS_NAV = [
  { href: "/ai-logo-maker", label: "AI Logo Maker" },
  { href: "/audio-cleaner", label: "Audio Cleaner" },
  { href: "/background-remover", label: "Background Remover" },
  { href: "/colorize-black-and-white-photo", label: "Colorize Black-and-White Photos" },
  { href: "/image-generator", label: "Image Generator" },
  { href: "/logo-generator", label: "Logo Generator" },
  { href: "/photo-enhancer", label: "Photo Enhancer" },
  { href: "/photo-upscaler", label: "Photo Upscaler" },
  { href: "/qr-code-generator", label: "QR Code Generator" },
  { href: "/restore-old-photos", label: "Restore Old Photos" },
];

const BASE_NAV = [
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

// Other-project links live in the FOOTER only (Phase 3): the header
// never links away to sister sites. "My account" is shown only when
// signed in, "Admin" only when signed in AND an admin, and "Sign in"
// only when signed out; while the session check is pending, neither
// account link is shown (no wrong link flashes). The check is a tiny
// /api/auth/me call that returns only { signedIn, isAdmin } — no
// personal data — so public pages stay static.
export function Header() {
  const [open, setOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/me", { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (cancelled) return;
        if (d && typeof d.signedIn === "boolean") {
          setSignedIn(d.signedIn);
          setIsAdmin(d.isAdmin === true);
        } else {
          setSignedIn(false);
        }
      })
      .catch(() => {
        if (!cancelled) setSignedIn(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);
  // Escape closes the Tools dropdown; it also closes on any link click
  // and on a click outside (transparent overlay below).
  useEffect(() => {
    if (!toolsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setToolsOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [toolsOpen]);
  const nav = [
    ...BASE_NAV,
    // Discoverability only: linking to /admin never grants access —
    // the admin pages and APIs still enforce admin role + fresh TOTP
    // server-side, fail-closed, exactly as before.
    ...(signedIn ? [{ href: "/account", label: "My account" }] : []),
    ...(signedIn && isAdmin ? [{ href: "/admin", label: "Admin" }] : []),
    ...(signedIn === false ? [{ href: "/signin", label: "Sign in" }] : []),
  ];
  return (
    <header className="border-b-2 border-line bg-white dark:bg-slate-950">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="flex min-h-[44px] items-center gap-2 font-display text-2xl font-bold italic" aria-label="AI Studio home">
          <span className="flex h-9 w-9 items-center justify-center rounded-[3px] bg-brand text-white" aria-hidden="true">
            <Sparkles size={20} />
          </span>
          AI Studio
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {/* Tools dropdown: 8 tool links never fit the flat nav, and a
              flat list of all 8 + About + Contact overflows max-w-6xl. */}
          <div className="relative">
            <button
              type="button"
              className="inline-flex min-h-[44px] items-center gap-1 rounded-[3px] px-3 font-medium hover:bg-cream dark:hover:bg-slate-800"
              aria-haspopup="menu"
              aria-expanded={toolsOpen}
              aria-controls="tools-menu"
              onClick={() => setToolsOpen((v) => !v)}
            >
              Tools
              <ChevronDown size={16} aria-hidden="true" className={toolsOpen ? "rotate-180" : ""} />
            </button>
            {toolsOpen && (
              <>
                <div className="fixed inset-0 z-10 cursor-default" aria-hidden="true" onClick={() => setToolsOpen(false)} />
                <div
                  id="tools-menu"
                  role="menu"
                  aria-label="Tools"
                  className="absolute right-0 z-20 mt-1 w-72 rounded-[3px] border-2 border-line bg-white py-1 shadow-lg dark:bg-slate-950"
                >
                  {TOOLS_NAV.map((item) => (
                    <Link
                      key={item.href}
                      role="menuitem"
                      href={item.href}
                      className="block min-h-[44px] rounded-[3px] px-3 py-2.5 font-medium hover:bg-cream dark:hover:bg-slate-800"
                      onClick={() => setToolsOpen(false)}
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </>
            )}
          </div>
          {nav.map((item) => (
            <Link key={item.href} href={item.href} className="inline-flex min-h-[44px] items-center rounded-[3px] px-3 font-medium hover:bg-cream dark:hover:bg-slate-800">
              {item.label}
            </Link>
          ))}
          <ThemeToggle />
        </nav>
        <button
          type="button"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[3px] border-2 border-line lg:hidden"
          aria-expanded={open}
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
      {open && (
        <nav aria-label="Mobile" className="border-t-2 border-line px-4 py-3 lg:hidden">
          <p className="px-2 pb-1 text-xs font-semibold uppercase tracking-[0.12em] text-muted-fg dark:text-slate-400">Tools</p>
          {TOOLS_NAV.map((item) => (
            <Link key={item.href} href={item.href} className="block min-h-[44px] rounded-[3px] px-2 py-2.5 font-medium hover:bg-cream dark:hover:bg-slate-800" onClick={() => setOpen(false)}>
              {item.label}
            </Link>
          ))}
          {nav.map((item) => (
            <Link key={item.href} href={item.href} className="block min-h-[44px] rounded-[3px] px-2 py-2.5 font-medium hover:bg-cream dark:hover:bg-slate-800" onClick={() => setOpen(false)}>
              {item.label}
            </Link>
          ))}
          <div className="pt-2"><ThemeToggle /></div>
        </nav>
      )}
    </header>
  );
}
