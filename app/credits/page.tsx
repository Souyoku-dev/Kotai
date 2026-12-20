import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { FadeIn } from "@/components/info/fade-in";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

export const metadata: Metadata = {
  title: "Credits · KŌTAI",
  description: "The team behind KŌTAI, the data sources it reads, and the tools it is built with.",
};

const TEAM = [
  {
    name: "Trishanth N",
    detail: "1st PUC, HMR NPU",
    github: "https://github.com/Zyvrae",
    handle: "Zyvrae",
  },
  {
    name: "Harshita Sahu",
    detail: "Class 12, Abhyuday International School",
    github: "https://github.com/harshitasahu06659-spec",
    handle: "harshitasahu06659-spec",
  },
] as const;

const DATA_SOURCES = [
  {
    name: "wheretheiss.at",
    provides: "Live ISS position, altitude, speed and its ground track.",
    href: "https://wheretheiss.at/w/developer",
    label: "wheretheiss.at",
  },
  {
    name: "NASA NeoWs",
    provides: "Near-Earth asteroids: close approaches, miss distance, speed and size.",
    href: "https://api.nasa.gov",
    label: "api.nasa.gov",
  },
  {
    name: "NASA APOD",
    provides: "Astronomy Picture of the Day, with its title and explanation.",
    href: "https://apod.nasa.gov/apod/",
    label: "apod.nasa.gov",
  },
  {
    name: "NASA Image Library",
    provides: "Photos and videos from NASA missions for the Explore page.",
    href: "https://images.nasa.gov",
    label: "images.nasa.gov",
  },
  {
    name: "Launch Library 2",
    provides: "Upcoming rocket launches, providers and launch windows.",
    href: "https://thespacedevs.com/llapi",
    label: "thespacedevs.com",
  },
  {
    name: "Spaceflight News",
    provides: "The latest spaceflight news articles from many outlets.",
    href: "https://spaceflightnewsapi.net",
    label: "spaceflightnewsapi.net",
  },
  {
    name: "YouTube: NASA, ISRO, ESA",
    provides: "Recent videos from the official agency channels.",
    href: "https://www.youtube.com/channel/UCLA_DiR1FfKNvjuUpBHmylQ",
    label: "youtube.com",
    extra: [
      { label: "NASA", href: "https://www.youtube.com/channel/UCLA_DiR1FfKNvjuUpBHmylQ" },
      { label: "ISRO", href: "https://www.youtube.com/channel/UCw5TLrz3qADabwezTEcOmgQ" },
      { label: "ESA", href: "https://www.youtube.com/channel/UCIBaDdAbGlFDeS33shmlD0A" },
    ],
  },
] as const;

const BUILT_WITH = [
  { name: "Next.js", href: "https://nextjs.org" },
  { name: "Tailwind CSS", href: "https://tailwindcss.com" },
  { name: "shadcn/ui", href: "https://ui.shadcn.com" },
  { name: "Motion", href: "https://motion.dev" },
  { name: "Recharts", href: "https://recharts.org" },
  { name: "Groq", href: "https://groq.com" },
  { name: "Gemini", href: "https://ai.google.dev" },
  { name: "Vercel", href: "https://vercel.com" },
] as const;

const UI_RESOURCES = [
  { name: "Smooth UI", href: "https://smoothui.dev" },
  { name: "Watermelon UI", href: "https://ui.watermelon.sh" },
  { name: "Motion Primitives", href: "https://motion-primitives.com" },
  { name: "Impeccable", href: "https://impeccable.style" },
] as const;

const GLASS_CARD =
  "rounded-2xl border-[var(--glass-border)] bg-[var(--glass-bg)] backdrop-blur-[14px]";

const LINK =
  "inline-flex items-center gap-1 rounded-sm font-mono text-[14px] text-[var(--twilight-lilac)] underline underline-offset-4 transition-colors duration-150 hover:text-[var(--starlight)] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--twilight-lilac)] motion-reduce:transition-none";

const PILL =
  "rounded-full border-[var(--glass-border)] bg-[var(--glass-bg)] px-4 py-2 font-sans text-[15px] text-[var(--starlight)] backdrop-blur-[14px] transition-colors duration-150 hover:border-[var(--glass-border-hover)] motion-reduce:transition-none";

const MUTED = "text-[color-mix(in_srgb,var(--starlight)_78%,transparent)]";

function SectionHeading({
  id,
  eyebrow,
  title,
  subtext,
}: {
  id: string;
  eyebrow: string;
  title: string;
  subtext?: string;
}) {
  return (
    <div className="max-w-[680px]">
      <p className="font-mono text-[12px] tracking-[0.2em] text-[var(--twilight-lilac)] uppercase">
        {eyebrow}
      </p>
      <h2
        id={id}
        className="mt-3 text-[clamp(24px,2.6vw,34px)] leading-tight font-normal tracking-[0.08em] uppercase"
      >
        {title}
      </h2>
      {subtext ? (
        <p className={`mt-3 font-sans text-[17px] leading-relaxed ${MUTED}`}>{subtext}</p>
      ) : null}
    </div>
  );
}

function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={LINK}>
      {children}
      <ArrowUpRight aria-hidden="true" className="size-3.5" />
    </a>
  );
}

export default function CreditsPage() {
  return (
    <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-6 pt-32 pb-24 max-md:px-5 max-md:pt-28 max-md:pb-16">
      <FadeIn>
        <header className="max-w-[720px]">
          <p className="font-mono text-[12px] tracking-[0.2em] text-[var(--twilight-lilac)] uppercase">
            Attribution
          </p>
          <h1 className="mt-3 text-[clamp(32px,4vw,56px)] leading-tight font-normal tracking-[0.08em] uppercase">
            Credits
          </h1>
          <p className={`mt-4 font-sans text-[17px] leading-relaxed ${MUTED}`}>
            The people who built KŌTAI, the public data it reads, and the tools
            it stands on.
          </p>
        </header>
      </FadeIn>

      {/* Team */}
      <FadeIn delay={0.05}>
        <section aria-labelledby="team-heading" className="mt-20 max-md:mt-14">
          <SectionHeading id="team-heading" eyebrow="Team Souyoku" title="The team" />
          <ul className="mt-8 grid grid-cols-2 gap-6 max-md:grid-cols-1 max-md:gap-4">
            {TEAM.map((member) => (
              <li key={member.name}>
                <Card className={`${GLASS_CARD} h-full`}>
                  <CardHeader>
                    <CardTitle
                      className="text-[22px] font-normal tracking-[0.06em] text-[var(--starlight)] uppercase"
                      style={{ fontFamily: "var(--font-display), sans-serif" }}
                    >
                      {member.name}
                    </CardTitle>
                    <CardDescription className={`font-sans text-[16px] ${MUTED}`}>
                      {member.detail}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ExternalLink href={member.github}>
                      GitHub · {member.handle}
                    </ExternalLink>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      </FadeIn>

      {/* Data sources */}
      <FadeIn delay={0.1}>
        <section aria-labelledby="sources-heading" className="mt-24 max-md:mt-16">
          <SectionHeading
            id="sources-heading"
            eyebrow="Data"
            title="Data sources"
            subtext="Every number on KŌTAI comes from these public sources. We fetch live, cache briefly, and show the source and time next to every value."
          />
          <ul className="mt-8 grid grid-cols-3 gap-6 max-lg:grid-cols-2 max-md:grid-cols-1 max-md:gap-4">
            {DATA_SOURCES.map((source) => (
              <li key={source.name}>
                <Card className={`${GLASS_CARD} h-full`}>
                  <CardHeader>
                    <CardTitle className="font-sans text-[18px] text-[var(--starlight)]">
                      {source.name}
                    </CardTitle>
                    <CardDescription className={`font-sans text-[15px] leading-relaxed ${MUTED}`}>
                      {source.provides}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="mt-auto flex flex-wrap gap-x-4 gap-y-2">
                    {"extra" in source ? (
                      source.extra.map((link) => (
                        <ExternalLink key={link.label} href={link.href}>
                          {link.label}
                        </ExternalLink>
                      ))
                    ) : (
                      <ExternalLink href={source.href}>{source.label}</ExternalLink>
                    )}
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      </FadeIn>

      {/* Built with + UI resources */}
      <FadeIn delay={0.15}>
        <section aria-labelledby="tools-heading" className="mt-24 max-md:mt-16">
          <SectionHeading
            id="tools-heading"
            eyebrow="Tools"
            title="Built with"
            subtext="The framework, styling, charts, AI models and hosting behind KŌTAI."
          />
          <ul className="mt-8 flex flex-wrap gap-3">
            {BUILT_WITH.map((tool) => (
              <li key={tool.name}>
                <a
                  href={tool.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--twilight-lilac)]"
                >
                  <Badge variant="outline" className={PILL}>
                    {tool.name}
                  </Badge>
                </a>
              </li>
            ))}
          </ul>

          <Separator className="my-12 bg-[var(--glass-border)] max-md:my-10" />

          <h3 className="font-mono text-[12px] tracking-[0.2em] text-[var(--twilight-lilac)] uppercase">
            UI resources
          </h3>
          <ul className="mt-5 flex flex-wrap gap-3">
            {UI_RESOURCES.map((resource) => (
              <li key={resource.name}>
                <a
                  href={resource.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--twilight-lilac)]"
                >
                  <Badge variant="outline" className={PILL}>
                    {resource.name}
                  </Badge>
                </a>
              </li>
            ))}
          </ul>
        </section>
      </FadeIn>

      <FadeIn delay={0.2}>
        <p className="mt-20 font-mono text-[13px] leading-relaxed tracking-[0.04em] text-[color-mix(in_srgb,var(--starlight)_70%,transparent)] max-md:mt-14">
          Our full prompt history is in the{" "}
          <a
            href="https://github.com/Souyoku-dev/Kotai/blob/main/docs/AI-DEVELOPMENT-LOG.md"
            target="_blank"
            rel="noopener noreferrer"
            className={LINK}
          >
            AI development log
          </a>
          . KŌTAI is not affiliated with NASA, ISRO or ESA.
        </p>
      </FadeIn>
    </main>
  );
}
