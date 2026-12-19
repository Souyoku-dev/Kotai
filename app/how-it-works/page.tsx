import type { Metadata } from "next";
import Link from "next/link";
import { FadeIn } from "@/components/info/fade-in";

export const metadata: Metadata = {
  title: "How it works · KŌTAI",
  description:
    "How KŌTAI's team of AI agents fetches real space data, writes the answer, and checks every number.",
};

const STEPS = [
  {
    number: "01",
    title: "Understand",
    body: "The Guide works out what you're asking and which data it needs.",
  },
  {
    number: "02",
    title: "Fetch",
    body: "The Fetcher pulls live data from NASA, ISRO and Launch Library.",
  },
  {
    number: "03",
    title: "Explain",
    body: "The Explainer writes the answer with placeholders for every number, so it never writes a number itself.",
  },
  {
    number: "04",
    title: "Verify",
    body: "The Checker fills each number from the real data and rejects the answer if any number isn't backed by a source.",
  },
] as const;

const TRUST_POINTS = [
  "The AI never types a number.",
  "Code fills them in from fetched data.",
  "Every number links to its source and the time it was fetched.",
  "If a source fails, we say so instead of guessing.",
] as const;

export default function HowItWorksPage() {
  return (
    <main className="mx-auto w-full max-w-[960px] flex-1 px-6 pt-28 pb-24 sm:pt-32">
      <FadeIn>
        <p className="font-mono text-xs tracking-[0.2em] uppercase text-[var(--twilight-lilac)]">
          Process
        </p>
        <h1
          className="mt-3 text-3xl font-normal tracking-[0.08em] text-[var(--starlight)] uppercase sm:text-5xl"
          style={{ fontFamily: "var(--font-display), sans-serif" }}
        >
          HOW IT WORKS
        </h1>
        <p className="mt-5 max-w-[640px] font-sans text-base leading-relaxed text-[color-mix(in_srgb,var(--starlight)_82%,transparent)] sm:text-lg">
          You ask. A team of AI agents fetches real data, writes the answer, and
          checks every number.
        </p>
      </FadeIn>

      <FadeIn delay={0.05} className="mt-14">
        <div className="grid grid-cols-1 border-y border-white/15 md:grid-cols-4 md:divide-x md:divide-white/15">
          {STEPS.map((step, index) => (
            <div
              key={step.number}
              className={`py-8 md:px-6 md:first:pl-0 md:last:pr-0 ${
                index > 0 ? "border-t border-white/15 md:border-t-0" : ""
              }`}
            >
              <span className="font-mono text-xs tracking-[0.18em] text-[var(--twilight-lilac)]">
                {step.number}
              </span>
              <h2
                className="mt-3 text-base font-normal tracking-[0.08em] text-[var(--starlight)] uppercase"
                style={{ fontFamily: "var(--font-display), sans-serif" }}
              >
                {step.title}
              </h2>
              <p className="mt-3 font-sans text-sm leading-relaxed text-[color-mix(in_srgb,var(--starlight)_78%,transparent)]">
                {step.body}
              </p>
            </div>
          ))}
        </div>
      </FadeIn>

      <FadeIn delay={0.1} className="mt-14">
        <section
          aria-labelledby="trust-heading"
          className="rounded-xl border border-white/15 bg-[color-mix(in_srgb,var(--ink)_45%,transparent)] p-6 sm:p-8"
        >
          <p className="font-mono text-xs tracking-[0.2em] uppercase text-[var(--twilight-lilac)]">
            Verification
          </p>
          <h2
            id="trust-heading"
            className="mt-2 text-lg font-normal tracking-[0.08em] text-[var(--starlight)] uppercase sm:text-xl"
            style={{ fontFamily: "var(--font-display), sans-serif" }}
          >
            Why you can trust it
          </h2>
          <ul className="mt-5 grid grid-cols-1 gap-3 font-sans text-sm leading-relaxed text-[color-mix(in_srgb,var(--starlight)_84%,transparent)] sm:grid-cols-2 sm:gap-x-8 sm:gap-y-4 sm:text-base">
            {TRUST_POINTS.map((point) => (
              <li key={point} className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--twilight-lilac)]"
                />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </section>
      </FadeIn>

      <FadeIn delay={0.14} className="mt-12">
        <Link
          href="/ask"
          className="inline-flex items-center justify-center rounded-xl bg-[var(--starlight)] px-7 py-3.5 font-sans text-base font-semibold text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--twilight-lilac)] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--twilight-lilac)] motion-reduce:transition-none"
        >
          Try Ask KŌTAI →
        </Link>
      </FadeIn>
    </main>
  );
}
