import type { Metadata } from "next";
import { BackgroundRemoverTool } from "./BackgroundRemoverTool";

export const metadata: Metadata = {
  title: "Free Background Remover — Remove Photo Background in Your Browser",
  description:
    "Remove the background from any photo, free and unlimited. The photo never leaves your device — removal runs in your browser. Download a transparent PNG, or put the cut-out on a colour (white, black, or your own) and download that. No account, no watermark.",
  openGraph: {
    title: "Free Background Remover | AI Studio",
    description:
      "Remove the background from any photo, free and unlimited. Runs in your browser — your photo is never uploaded. Transparent PNG download.",
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "AI Studio background remover" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Free Background Remover | AI Studio",
    description:
      "Remove the background from any photo, free and unlimited. Runs in your browser — your photo is never uploaded.",
    images: ["/og.jpg"],
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "AI Studio Background Remover",
  applicationCategory: "MultimediaApplication",
  operatingSystem: "Web",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
};

const faqLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "Is the background remover really free?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Yes. Background removal is free and unlimited, with no account and no daily limit. The only limit anywhere on the site is abuse protection: 5 requests per minute per visitor on the server tools. This tool runs in your browser, so it does not even touch the server.",
      },
    },
    {
      "@type": "Question",
      name: "Is my photo uploaded anywhere?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "No. The photo is processed in your browser on your own device and is never uploaded, stored or shown to anyone else. The first photo on a device downloads a 44 MB background model once; after that the model is saved on your device.",
      },
    },
    {
      "@type": "Question",
      name: "What photos work best?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Photos with one clear subject — a person, a product, a pet — against a background that looks different from the subject. Fine hair, glass, and very busy backgrounds may leave rough edges; a plain background gives the cleanest cut-out.",
      },
    },
  ],
};

export default function BackgroundRemoverPage() {
  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <h1 className="font-display text-4xl font-bold italic">Background Remover</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted-fg dark:text-slate-300">
        Drop in a photo and get the same photo with no background — a transparent PNG, ready for a
        shop listing, a profile picture, or a design. Your photo never leaves your device: the
        removal runs in your browser. Free and unlimited, no account, no watermark.
      </p>
      <p className="mt-3 max-w-2xl border-2 border-line bg-white p-3 text-sm dark:bg-slate-900">
        <strong>How it works:</strong> the first photo on a device downloads a background model
        once (about 44 MB) and saves it on your device, so later photos start at once. After that,
        everything runs on your device — nothing is uploaded, stored or shared. Best on photos with
        one clear subject; fine hair and busy backgrounds may leave rough edges.
      </p>
      <BackgroundRemoverTool />
      <section aria-labelledby="how-remove" className="mt-12 border-2 border-line bg-white p-6 dark:bg-slate-900">
        <h2 id="how-remove" className="font-display text-2xl font-bold italic">How to get the best result</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-6">
          <li>Use a photo where the subject stands out from the background — a person against a wall, a product on a table.</li>
          <li>Plain backgrounds give the cleanest edge. A background the same colour as the subject confuses any remover.</li>
          <li>Download the PNG when you need transparency (shop listings, designs, stickers). Or pick a background colour under the result — white for a clean shop listing, your brand colour for a profile picture — and download the JPG or PNG on that colour.</li>
        </ol>
        <h3 className="mt-6 text-lg font-bold">Good uses</h3>
        <p className="mt-1 text-muted-fg dark:text-slate-300">
          Product photos for a shop page, profile pictures, stickers and thumbnails, slides and
          posters, and cleaning up a photo before enhancing it.
        </p>
        <p className="mt-4 text-sm text-muted-fg dark:text-slate-400">
          Please do not upload abusive or illegal content — see the Acceptable Use page. The photo
          is processed on your device and never leaves it.
        </p>
      </section>
      <section aria-labelledby="faq-remove" className="mt-8">
        <h2 id="faq-remove" className="font-display text-2xl font-bold italic">Questions</h2>
        <div className="mt-4 space-y-4">
          <div className="border-2 border-line bg-white p-5 dark:bg-slate-900">
            <h3 className="font-bold">Is it really free?</h3>
            <p className="mt-1 text-muted-fg dark:text-slate-300">
              Yes — free and unlimited, no account and no daily limit.
            </p>
          </div>
          <div className="border-2 border-line bg-white p-5 dark:bg-slate-900">
            <h3 className="font-bold">Is my photo uploaded?</h3>
            <p className="mt-1 text-muted-fg dark:text-slate-300">
              No. The photo is processed in your browser and never leaves your device.
            </p>
          </div>
          <div className="border-2 border-line bg-white p-5 dark:bg-slate-900">
            <h3 className="font-bold">What photos work best?</h3>
            <p className="mt-1 text-muted-fg dark:text-slate-300">
              One clear subject against a different-looking background. Fine hair, glass and very busy
              backgrounds may leave rough edges.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
