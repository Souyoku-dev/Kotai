import type { Metadata } from "next";
import { FadeIn } from "@/components/info/fade-in";

export const metadata: Metadata = {
  title: "Credits · KŌTAI",
  description:
    "Data sources, AI tools, and the team behind KŌTAI.",
};

const DATA_SOURCES = [
  {
    source: "NASA Open APIs (APOD, NeoWs)",
    usedFor: "Picture of the day, asteroids",
    label: "api.nasa.gov",
    href: "https://api.nasa.gov",
  },
  {
    source: "Where the ISS at?",
    usedFor: "ISS position and speed",
    label: "wheretheiss.at",
    href: "https://wheretheiss.at",
  },
  {
    source: "Launch Library 2 (The Space Devs)",
    usedFor: "Upcoming launches",
    label: "thespacedevs.com",
    href: "https://thespacedevs.com",
  },
  {
    source: "ISRO API (community, unofficial)",
    usedFor: "ISRO spacecraft and missions",
    label: "isro.vercel.app",
    href: "https://isro.vercel.app",
  },
] as const;

const AI_TOOLS = [
  {
    name: "Google Antigravity (Gemini)",
    role: "UI implementation, component scaffolding, refactoring, and verification.",
  },
  {
    name: "Claude",
    role: "Architecture review, copy tightening, and spec drafting.",
  },
  {
    name: "Google AI Studio",
    role: "Prompt prototyping and agent flow experiments.",
  },
] as const;

export default function CreditsPage() {
  return (
    <main className="mx-auto w-full max-w-[960px] flex-1 px-6 pt-28 pb-24 sm:pt-32">
      <FadeIn>
        <p className="font-mono text-xs tracking-[0.2em] uppercase text-[var(--twilight-lilac)]">
          Attribution
        </p>
        <h1
          className="mt-3 text-3xl font-normal tracking-[0.08em] text-[var(--starlight)] uppercase sm:text-5xl"
          style={{ fontFamily: "var(--font-display), sans-serif" }}
        >
          CREDITS
        </h1>
      </FadeIn>

      <FadeIn delay={0.05} className="mt-14">
        <section aria-labelledby="sources-heading">
          <h2
            id="sources-heading"
            className="text-lg font-normal tracking-[0.08em] text-[var(--starlight)] uppercase"
            style={{ fontFamily: "var(--font-display), sans-serif" }}
          >
            Data sources
          </h2>

          {/* Desktop table */}
          <div className="mt-5 hidden overflow-hidden border-y border-white/15 md:block">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-white/15 font-mono text-xs tracking-[0.16em] uppercase text-[var(--twilight-lilac)]">
                  <th className="py-3.5 pr-6 font-normal">Source</th>
                  <th className="px-6 py-3.5 font-normal">Used for</th>
                  <th className="py-3.5 pl-6 text-right font-normal">Link</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 font-sans text-sm">
                {DATA_SOURCES.map((row) => (
                  <tr key={row.source}>
                    <td className="py-4 pr-6 text-[var(--starlight)]">
                      {row.source}
                    </td>
                    <td className="px-6 py-4 text-[color-mix(in_srgb,var(--starlight)_78%,transparent)]">
                      {row.usedFor}
                    </td>
                    <td className="py-4 pl-6 text-right font-mono text-xs">
                      <a
                        href={row.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[var(--twilight-lilac)] underline underline-offset-4 transition-colors duration-150 hover:text-[var(--starlight)] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--twilight-lilac)] motion-reduce:transition-none"
                      >
                        {row.label}
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile stacked cards */}
          <div className="mt-5 flex flex-col gap-3 md:hidden">
            {DATA_SOURCES.map((row) => (
              <div
                key={row.source}
                className="rounded-xl border border-white/15 bg-[color-mix(in_srgb,var(--ink)_45%,transparent)] p-4"
              >
                <p className="font-sans text-sm font-medium text-[var(--starlight)]">
                  {row.source}
                </p>
                <p className="mt-1 font-sans text-sm text-[color-mix(in_srgb,var(--starlight)_75%,transparent)]">
                  {row.usedFor}
                </p>
                <a
                  href={row.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-block font-mono text-xs text-[var(--twilight-lilac)] underline underline-offset-4 hover:text-[var(--starlight)] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--twilight-lilac)]"
                >
                  {row.label}
                </a>
              </div>
            ))}
          </div>
        </section>
      </FadeIn>

      <FadeIn delay={0.1} className="mt-14">
        <section aria-labelledby="ai-heading">
          <h2
            id="ai-heading"
            className="text-lg font-normal tracking-[0.08em] text-[var(--starlight)] uppercase"
            style={{ fontFamily: "var(--font-display), sans-serif" }}
          >
            Built with AI
          </h2>
          <ul className="mt-5 divide-y divide-white/10 border-y border-white/15">
            {AI_TOOLS.map((tool) => (
              <li
                key={tool.name}
                className="flex flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
              >
                <span className="font-sans text-sm font-medium text-[var(--starlight)]">
                  {tool.name}
                </span>
                <span className="font-sans text-sm text-[color-mix(in_srgb,var(--starlight)_76%,transparent)] sm:text-right">
                  {tool.role}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-4 font-sans text-sm text-[color-mix(in_srgb,var(--starlight)_78%,transparent)]">
            Every prompt and iteration is in our{" "}
            <a
              href="https://github.com/Souyoku-dev/Kotai/blob/main/docs/AI-DEVELOPMENT-LOG.md"
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-xs text-[var(--twilight-lilac)] underline underline-offset-4 transition-colors duration-150 hover:text-[var(--starlight)] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--twilight-lilac)] motion-reduce:transition-none"
            >
              AI development log
            </a>
            .
          </p>
        </section>
      </FadeIn>

      <FadeIn delay={0.14} className="mt-14">
        <section
          aria-labelledby="team-heading"
          className="border-t border-white/15 pt-10"
        >
          <h2
            id="team-heading"
            className="text-lg font-normal tracking-[0.08em] text-[var(--starlight)] uppercase"
            style={{ fontFamily: "var(--font-display), sans-serif" }}
          >
            Team Souyoku
          </h2>
          <p className="mt-3 font-sans text-base text-[var(--starlight)]">
            Trishanth N and Harshita Sahu
          </p>
          <p className="mt-6 font-mono text-xs tracking-[0.04em] text-[color-mix(in_srgb,var(--starlight)_62%,transparent)]">
            KŌTAI is not affiliated with NASA or ISRO.
          </p>
        </section>
      </FadeIn>
    </main>
  );
}
