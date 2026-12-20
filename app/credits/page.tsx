import type { Metadata } from "next";
import { FadeIn } from "@/components/info/fade-in";
import { SideArt } from "@/components/site/side-art";

export const metadata: Metadata = {
  title: "Credits · KŌTAI",
  description: "Data sources, AI tools, images, and the team behind KŌTAI.",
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
    role: "Concept art generation, prompt prototyping, and agent flow experiments.",
  },
] as const;

export default function CreditsPage() {
  return (
    <main className="mx-auto w-full max-w-[1360px] flex-1 px-5 pt-28 pb-24 md:px-6 lg:px-12 lg:pt-32">
      <FadeIn>
        <p className="font-mono text-[13px] tracking-[0.2em] uppercase text-[var(--twilight-lilac)]">
          Attribution
        </p>
        <h1
          className="mt-3 text-[clamp(32px,4vw,56px)] font-normal leading-tight tracking-[0.08em] text-[var(--starlight)] uppercase"
          style={{ fontFamily: "var(--font-display), sans-serif" }}
        >
          CREDITS
        </h1>
      </FadeIn>

      {/* Data sources + b5-black-hole on the right */}
      <FadeIn delay={0.05} className="mt-24">
        <section aria-labelledby="sources-heading">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div>
              <h2
                id="sources-heading"
                className="text-[24px] font-normal tracking-[0.08em] text-[var(--starlight)] uppercase sm:text-[28px]"
                style={{ fontFamily: "var(--font-display), sans-serif" }}
              >
                Data sources
              </h2>
              <p className="mt-4 max-w-[680px] font-sans text-[17px] leading-relaxed text-[color-mix(in_srgb,var(--starlight)_85%,transparent)]">
                Every number on KŌTAI comes from these public sources. We fetch
                live, cache briefly, and show the source and time next to every
                value.
              </p>

              {/* Desktop table */}
              <div className="mt-8 hidden overflow-hidden border-y border-white/15 md:block">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-white/15 font-mono text-[13px] tracking-[0.14em] uppercase text-[var(--twilight-lilac)]">
                      <th className="py-4 pr-6 font-normal">Source</th>
                      <th className="px-6 py-4 font-normal">Used for</th>
                      <th className="py-4 pl-6 text-right font-normal">Link</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 font-sans text-[17px]">
                    {DATA_SOURCES.map((row) => (
                      <tr key={row.source}>
                        <td className="py-6 pr-6 text-[var(--starlight)]">
                          {row.source}
                        </td>
                        <td className="px-6 py-6 text-[color-mix(in_srgb,var(--starlight)_85%,transparent)]">
                          {row.usedFor}
                        </td>
                        <td className="py-6 pl-6 text-right font-mono text-[14px]">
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
              <div className="mt-6 flex flex-col gap-3 md:hidden">
                {DATA_SOURCES.map((row) => (
                  <div
                    key={row.source}
                    className="rounded-xl border border-white/15 bg-[color-mix(in_srgb,var(--ink)_45%,transparent)] p-5"
                  >
                    <p className="font-sans text-[17px] font-medium text-[var(--starlight)]">
                      {row.source}
                    </p>
                    <p className="mt-1.5 font-sans text-[15px] text-[color-mix(in_srgb,var(--starlight)_85%,transparent)]">
                      {row.usedFor}
                    </p>
                    <a
                      href={row.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-block font-mono text-[14px] text-[var(--twilight-lilac)] underline underline-offset-4 hover:text-[var(--starlight)] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--twilight-lilac)]"
                    >
                      {row.label}
                    </a>
                  </div>
                ))}
              </div>
            </div>

            <SideArt
              src="/assets/b5-black-hole.png"
              width={300}
              height={300}
              mask="radial"
              className="mx-auto h-[280px] w-[280px]"
            />
          </div>
        </section>
      </FadeIn>

      {/* Built with AI + a6-nebula on the left */}
      <FadeIn delay={0.1} className="mt-24">
        <section aria-labelledby="ai-heading">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[300px_minmax(0,1fr)]">
            <SideArt
              src="/assets/a6-nebula.png"
              width={300}
              height={300}
              mask="radial"
              className="mx-auto h-[260px] w-[280px] lg:order-first"
              imgClassName="object-cover"
            />

            <div>
              <h2
                id="ai-heading"
                className="text-[24px] font-normal tracking-[0.08em] text-[var(--starlight)] uppercase sm:text-[28px]"
                style={{ fontFamily: "var(--font-display), sans-serif" }}
              >
                Built with AI
              </h2>
              <p className="mt-4 max-w-[680px] font-sans text-[17px] leading-relaxed text-[color-mix(in_srgb,var(--starlight)_85%,transparent)]">
                Our full prompt and iteration history is public in the{" "}
                <a
                  href="https://github.com/Souyoku-dev/Kotai/blob/main/docs/AI-DEVELOPMENT-LOG.md"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-[14px] text-[var(--twilight-lilac)] underline underline-offset-4 transition-colors duration-150 hover:text-[var(--starlight)] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--twilight-lilac)] motion-reduce:transition-none"
                >
                  AI development log
                </a>
                .
              </p>
              <ul className="mt-8 divide-y divide-white/10 border-y border-white/15">
                {AI_TOOLS.map((tool) => (
                  <li
                    key={tool.name}
                    className="flex flex-col gap-1.5 py-6 sm:flex-row sm:items-baseline sm:justify-between sm:gap-8"
                  >
                    <span className="font-sans text-[17px] font-medium text-[var(--starlight)]">
                      {tool.name}
                    </span>
                    <span className="font-sans text-[16px] text-[color-mix(in_srgb,var(--starlight)_85%,transparent)] sm:text-right">
                      {tool.role}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </FadeIn>

      {/* Images */}
      <FadeIn delay={0.12} className="mt-24">
        <section aria-labelledby="images-heading" className="border-t border-white/15 pt-14">
          <h2
            id="images-heading"
            className="text-[24px] font-normal tracking-[0.08em] text-[var(--starlight)] uppercase sm:text-[28px]"
            style={{ fontFamily: "var(--font-display), sans-serif" }}
          >
            Images
          </h2>
          <p className="mt-4 max-w-[720px] font-sans text-[17px] leading-relaxed text-[color-mix(in_srgb,var(--starlight)_85%,transparent)]">
            Concept art generated with Google AI Studio by Team Souyoku. Hero
            video: Earth from orbit loop, served from media.kolpusites.com.
          </p>
        </section>
      </FadeIn>

      {/* Team */}
      <FadeIn delay={0.14} className="mt-24">
        <section
          aria-labelledby="team-heading"
          className="border-t border-white/15 pt-14"
        >
          <h2
            id="team-heading"
            className="text-[24px] font-normal tracking-[0.08em] text-[var(--starlight)] uppercase sm:text-[28px]"
            style={{ fontFamily: "var(--font-display), sans-serif" }}
          >
            Team Souyoku
          </h2>
          <ul className="mt-4 space-y-2 font-sans text-[17px] text-[var(--starlight)]">
            <li>Trishanth N, frontend and data</li>
            <li>Harshita Sahu, backend and AI agents</li>
          </ul>
          <p className="mt-8 font-mono text-[13px] tracking-[0.04em] text-[color-mix(in_srgb,var(--starlight)_75%,transparent)]">
            KŌTAI is not affiliated with NASA or ISRO.
          </p>
        </section>
      </FadeIn>
    </main>
  );
}
