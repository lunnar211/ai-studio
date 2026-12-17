import type { Metadata } from "next";
import { QrTool } from "./QrTool";

export const metadata: Metadata = {
  title: "Free QR Code Generator — Link, Wi-Fi, Text, Email, Phone",
  description:
    "Make a QR code for a link, restaurant menu, Wi-Fi network, text, email or phone number. Free and unlimited, no account, no watermark, no expiry — the code is made in your browser and never uploaded.",
  openGraph: {
    title: "Free QR Code Generator | AI Studio",
    description: "Link, Wi-Fi, text, email and phone QR codes. Free, no account, no expiry. Made in your browser.",
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "AI Studio QR code generator" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Free QR Code Generator | AI Studio",
    description: "Link, Wi-Fi, text, email and phone QR codes. Free, no account, no expiry.",
    images: ["/og.jpg"],
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "AI Studio QR Code Generator",
  applicationCategory: "UtilitiesApplication",
  operatingSystem: "Web",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
};

const FAQS = [
  { q: "Is the QR code generator really free?", a: "Yes — free and unlimited, with no account, no watermark and no daily limit. The code is generated in your browser, so it does not even touch our server." },
  { q: "Does my QR code expire?", a: "No. These are static QR codes: the link, Wi-Fi details or text are drawn directly into the code itself. There is no redirect service in between, so nothing can expire or be switched off. The trade-off is that you cannot edit the destination later — make a new code if the link changes." },
  { q: "Is my Wi-Fi password uploaded anywhere?", a: "No. Everything you type stays in your browser and is only drawn into the QR image on your own device. Anyone who scans the printed code can join that network, so only share it where you want guests to connect." },
  { q: "PNG or SVG — which should I download?", a: "PNG (1024px) is best for screens, documents and small prints. SVG is best for posters and professional printing because it stays sharp at any size." },
];

const faqLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
};

export default function QrCodeGeneratorPage() {
  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <h1 className="font-display text-4xl font-bold italic">QR Code Generator</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted-fg dark:text-slate-300">
        Make a QR code for a link or restaurant menu, your Wi-Fi, a short text, an email address or a
        phone number. Free and unlimited, no account, no watermark — and the code never expires,
        because it is drawn in your browser with nothing uploaded.
      </p>
      <QrTool />
      <section aria-labelledby="qr-uses" className="mt-12 border-2 border-line bg-white p-6 dark:bg-slate-900">
        <h2 id="qr-uses" className="font-display text-2xl font-bold italic">Good uses</h2>
        <ul className="mt-3 list-disc space-y-2 pl-6">
          <li>Restaurant and cafe tables: one code opens your menu or ordering page.</li>
          <li>Shop counter: guests join your Wi-Fi without typing the password.</li>
          <li>Posters and packaging: link to your page, price list or social profile.</li>
          <li>Business cards: a phone or email code people can scan instead of typing.</li>
        </ul>
        <p className="mt-4 text-sm text-muted-fg dark:text-slate-400">
          Always scan your printed code with your own phone first. Keep the code dark on a light
          background, leave a clear margin around it, and print at least 2 cm × 2 cm.
        </p>
      </section>
      <section aria-labelledby="qr-faq" className="mt-8">
        <h2 id="qr-faq" className="font-display text-2xl font-bold italic">Questions</h2>
        <div className="mt-4 space-y-4">
          {FAQS.map((f) => (
            <div key={f.q} className="border-2 border-line bg-white p-5 dark:bg-slate-900">
              <h3 className="font-bold">{f.q}</h3>
              <p className="mt-1 text-muted-fg dark:text-slate-300">{f.a}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
