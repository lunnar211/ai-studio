import type { Metadata } from "next";
import { PhotoAvailability } from "@/components/site/PhotoAvailability";
export const metadata: Metadata = { title: "About", description: "AI Studio makes two free AI tools: an original logo generator and a photo enhancer. No account needed for the free tier." };
export default function About() {
  return (
    <div className="max-w-3xl">
      <h1 className="font-display text-4xl font-bold italic">About AI Studio</h1>
      <p className="mt-4 text-lg text-muted-fg dark:text-slate-300">
        AI Studio is a small set of free AI tools for people who need one thing done well: a logo for
        a new business, or a photo made sharper. There is no account to create for the free tier, and
        no payment details are collected.
      </p>
      <h2 className="mt-8 text-2xl font-bold">What we offer</h2>
      <ul className="mt-3 list-disc space-y-2 pl-6">
        <li><strong>AI Logo Generator:</strong> original SVG logos from a short description, downloadable as SVG or 1024px PNG.</li>
        <li><strong>AI Photo Enhancer:</strong> sharper, upscaled photos with a before/after comparison and an honest AI or standard-quality label.</li>
        <li><strong>Background Remover:</strong> a transparent PNG from your photo, processed in your browser so the photo is never uploaded.</li>
        <li><strong>Image Generator:</strong> a finished picture from a text description (sign-in required, daily free allowance).</li>
        <li><strong>QR Code Generator:</strong> codes for links, menus, Wi-Fi, text, email or phone, drawn in your browser and downloadable as PNG or SVG.</li>
        <li><strong>Audio Cleaner:</strong> noise gate, trim and normalize in your browser, downloaded as WAV; the file never leaves your device.</li>
      </ul>
      <h2 className="mt-8 text-2xl font-bold">Who makes AI Studio, and how to judge it</h2>
      <p className="mt-3 text-muted-fg dark:text-slate-300">
        AI Studio is built and run by Dipesh Karki from Nepal. The honest-labelling rule runs through
        every tool: if a photo result used standard sharpening instead of AI upscaling, the page says
        so; if colorize and restore are unavailable, the page says that too instead of pretending.
        Guides for common jobs — a logo for a coffee shop, tech startup or fitness studio, colorizing
        a black-and-white photo, restoring old photos — are linked from the home page and explain what
        each tool can and cannot do before you upload anything. Questions and bug reports go through
        the contact page; common questions are answered on the FAQ page.
      </p>
      <h2 className="mt-8 text-2xl font-bold">How we handle your files</h2>
      <p className="mt-3 text-muted-fg dark:text-slate-300">
        Files are processed on our server and deleted immediately after processing (max 60 minutes in any case).
        We never list, share, sell or train models on them. See the Privacy Policy for the full picture.
      </p>
      <h2 className="mt-8 text-2xl font-bold">Free tier and premium</h2>
      <p className="mt-3 text-muted-fg dark:text-slate-300">
        The free tier allows unlimited logo requests
        per visitor and unlimited photo enhance via the free routes (free server
        route + local sharpening). Colorize and restore are part of the free tier;
        the photo enhancer shows their live status below.
        Signing in keeps the same free
        use and adds saved logo history,
        favorites, and account features — it does not raise free limits. A Premium plan
        (fast paid-GPU
        photo processing, HD 4x up to 4096px, face enhance, priority generation, no ads) is sold through Paddle
        (merchant of record) once checkout is configured — this site never asks you to type card
        details into a form here.
      </p>
      <PhotoAvailability />
      <h2 className="mt-8 text-2xl font-bold">AI Studio on Android</h2>
      <p className="mt-3 text-muted-fg dark:text-slate-300">
        The Android app is this website in an app: the same logo maker and photo tools, the same login, the same data. Download the APK, allow install from unknown sources once on your phone, then sign in with your usual account.
      </p>
      <a href="https://github.com/lunnar211/android-apps/releases/latest/download/ai-studio-debug.apk" className="mt-4 inline-flex min-h-[44px] items-center rounded-[3px] border-2 border-brand-dark bg-brand-dark px-4 font-semibold text-white">
        Download for Android (.apk)
      </a>
      <p className="mt-3">
        <a href="https://github.com/lunnar211/android-apps/releases" className="underline">All Android apps on GitHub</a>
      </p>
    </div>
  );
}
