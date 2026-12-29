import type { Metadata } from "next";
import { ContactForm } from "./ContactForm";
export const metadata: Metadata = { title: "Contact", description: "Contact AI Studio about the logo generator or photo enhancer." };
export default function Contact() {
  return (
    <div className="max-w-3xl">
      <h1 className="font-display text-4xl font-bold italic">Contact</h1>
      <p className="mt-3 text-lg text-muted-fg dark:text-slate-300">
        Tell us what went wrong, what you would like added, or anything else about AI Studio.
        Messages go to the support inbox for an admin reply when the inbox is set up. If the
        inbox is not set up right now, the form will tell you after you send — your message is
        never lost silently. No automated email is sent from this
        site — an admin replies from their own email app.
      </p>
      <h2 className="mt-8 text-2xl font-bold">What to include</h2>
      <p className="mt-3 text-muted-fg dark:text-slate-300">
        For a bug: the tool you used, your device and browser, what you clicked or uploaded, and what
        happened instead of what you expected. For a logo or photo result you are unhappy with, describe
        the prompt or photo type — please do not attach private photos. For Premium or billing questions,
        include the email you used at Paddle checkout; never send card details, passwords or one-time
        codes, because we will never ask for them. Before writing, check the FAQ page: free-tier limits,
        file deletion, logo ownership and standard-quality labels are all answered there.
      </p>
      <ContactForm />
    </div>
  );
}
