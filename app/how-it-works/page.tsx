import type { Metadata } from "next";
import Link from "next/link";
import { FadeIn } from "@/components/info/fade-in";
import { SideArt } from "@/components/site/side-art";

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
    <main className="mx-auto w-full max-w-[1360px] flex-1 px-5 pt-28 pb-24 md:px-6 lg:px-12 lg:pt-32">
      {/* Title area with faded a6-nebula behind */}
      <FadeIn className="relative overflow-hidden py-6 lg:py-12">
        <SideArt
          src="/assets/a6-nebula.png"
          width={900}
          height={420}
          mask="radial"
          showOnMobile
          className="absolute inset-0 -z-10 h-full w-full opacity-50"
          imgClassName="object-cover"
        />
        <p className="font-mono text-[13px] tracking-[0.2em] uppercase text-[var(--twilight-lilac)]">
          Process
        </p>
        <h1
          className="mt-3 text-[clamp(32px,4vw,56px)] font-normal leading-tight tracking-[0.08em] text-[var(--starlight)] uppercase"
          style={{ fontFamily: "var(--font-display), sans-serif" }}
        >
          HOW IT WORKS
        </h1>
        <p className="mt-5 max-w-[720px] font-sans text-[17px] leading-relaxed text-[color-mix(in_srgb,var(--starlight)_85%,transparent)] sm:text-[18px]">
          You ask. A team of AI agents fetches real data, writes the answer, and
          checks every number.
        </p>
      </FadeIn>

      {/* 4 tall columns */}
      <FadeIn delay={0.05} className="mt-24">
        <div className="grid grid-cols-1 border-y border-white/15 md:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <div
              key={step.number}
              className={`flex min-h-[280px] flex-col gap-6 p-8 ${
                index > 0
                  ? "border-t border-white/15 lg:border-t-0 lg:border-l"
                  : ""
              } ${index === 1 ? "md:border-t-0 md:border-l" : ""} ${
                index === 3 ? "md:border-l" : ""
              }`}
            >
              <span className="font-mono text-[14px] tracking-[0.18em] text-[var(--twilight-lilac)]">
                {step.number}
              </span>
              <h2
                className="text-[26px] font-normal leading-tight tracking-[0.06em] text-[var(--starlight)] uppercase"
                style={{ fontFamily: "var(--font-display), sans-serif" }}
              >
                {step.title}
              </h2>
              <p className="font-sans text-[17px] leading-relaxed text-[color-mix(in_srgb,var(--starlight)_85%,transparent)]">
                {step.body}
              </p>
            </div>
          ))}
        </div>
      </FadeIn>

      {/* Trust box + b5-black-hole side art */}
      <FadeIn delay={0.1} className="mt-24">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,1fr)_320px]">
          <section
            aria-labelledby="trust-heading"
            className="rounded-2xl border border-white/15 bg-[color-mix(in_srgb,var(--ink)_45%,transparent)] p-8 lg:p-10"
          >
            <p className="font-mono text-[13px] tracking-[0.2em] uppercase text-[var(--twilight-lilac)]">
              Verification
            </p>
            <h2
              id="trust-heading"
              className="mt-3 text-[24px] font-normal tracking-[0.08em] text-[var(--starlight)] uppercase sm:text-[28px]"
              style={{ fontFamily: "var(--font-display), sans-serif" }}
            >
              Why you can trust it
            </h2>
            <ul className="mt-6 grid grid-cols-1 gap-5 font-sans text-[18px] leading-relaxed text-[var(--starlight)] lg:grid-cols-2 lg:gap-x-10">
              {TRUST_POINTS.map((point) => (
                <li key={point} className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--twilight-lilac)]"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </section>

          <SideArt
            src="/assets/b5-black-hole.png"
            width={320}
            height={320}
            mask="radial"
            className="mx-auto h-[300px] w-[300px]"
          />
        </div>
      </FadeIn>

      <FadeIn delay={0.14} className="mt-16">
        <Link
          href="/ask"
          className="inline-flex items-center justify-center rounded-xl bg-[var(--starlight)] px-8 py-4 font-sans text-[17px] font-semibold text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--twilight-lilac)] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--twilight-lilac)] motion-reduce:transition-none"
        >
          Try Ask KŌTAI →
        </Link>
      </FadeIn>
    </main>
  );
}
