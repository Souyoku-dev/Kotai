import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { FadeIn } from "@/components/info/fade-in";
import { RevealList, RevealLi } from "@/components/info/reveal";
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

const REPO = "https://github.com/Souyoku-dev/Kotai";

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

const HACKATHON = [
  { label: "Team", value: "Souyoku" },
  { label: "Event", value: "ATLAS Hackathon 2026, \u201cPrompt to Product\u201d" },
  { label: "Problem", value: "SC5: Climate and Space Data Explorer" },
] as const;

type Link = { label: string; href: string };

const DATA_SOURCES: {
  name: string;
  provides: string;
  refresh: string;
  links: Link[];
}[] = [
  {
    name: "wheretheiss.at",
    provides:
      "Where the International Space Station is right now: latitude, longitude, altitude, speed and the track it has flown over the last few minutes.",
    refresh: "Every 30 seconds",
    links: [{ label: "wheretheiss.at", href: "https://wheretheiss.at/w/developer" }],
  },
  {
    name: "NASA NeoWs",
    provides:
      "Near-Earth asteroids passing by this week: how close each one comes, how fast it is moving, its size and whether NASA marks it as potentially hazardous.",
    refresh: "Every hour",
    links: [{ label: "api.nasa.gov", href: "https://api.nasa.gov" }],
  },
  {
    name: "NASA APOD",
    provides:
      "The Astronomy Picture of the Day, with its title, credit and the explanation written by a professional astronomer.",
    refresh: "Every 6 hours",
    links: [{ label: "science.nasa.gov/apod", href: "https://science.nasa.gov/apod/" }],
  },
  {
    name: "NASA Image and Video Library",
    provides:
      "Photos, galleries and videos from NASA missions, with their captions and credits, for the Explore page and the videos under Ask answers.",
    refresh: "Every 30 minutes",
    links: [{ label: "images.nasa.gov", href: "https://images.nasa.gov" }],
  },
  {
    name: "Launch Library 2",
    provides:
      "Upcoming rocket launches from every agency and company, including ISRO: the rocket, the mission, the pad and the launch window.",
    refresh: "Every 30 minutes",
    links: [{ label: "thespacedevs.com", href: "https://thespacedevs.com/llapi" }],
  },
  {
    name: "Spaceflight News API",
    provides:
      "The latest spaceflight news articles, blog posts and reports, gathered from many news sites, for the Explore page.",
    refresh: "Every 30 minutes",
    links: [{ label: "spaceflightnewsapi.net", href: "https://spaceflightnewsapi.net" }],
  },
  {
    name: "YouTube",
    provides:
      "Recent videos from official space channels, read from each channel's public feed, for Explore and the videos under Ask answers. Only videos about space are kept. When the site has a YouTube Data API key, Ask also searches YouTube for videos that match the question.",
    refresh: "Every 30 minutes",
    links: [
      { label: "NASA", href: "https://www.youtube.com/channel/UCLA_DiR1FfKNvjuUpBHmylQ" },
      { label: "ISRO", href: "https://www.youtube.com/channel/UCw5hEVOTfz_AfzsNFWyNlNg" },
      { label: "ESA", href: "https://www.youtube.com/channel/UCIBaDdAbGlFDeS33shmlD0A" },
      { label: "NASA JPL", href: "https://www.youtube.com/channel/UCryGec9PdUCLjpJW2mgCuLw" },
      { label: "SpaceX", href: "https://www.youtube.com/channel/UCtI0Hodo5o5dUb67FeUjDeA" },
      { label: "Rocket Lab", href: "https://www.youtube.com/channel/UCsWq7LZaizhIi-c-Yo_bcpw" },
      { label: "ESO", href: "https://www.youtube.com/channel/UCIhYoC2VIAJqCkoIWNHBQ3Q" },
      { label: "Webb", href: "https://www.youtube.com/channel/UCfi4_aCc2nEhtUMSGqaim_Q" },
    ],
  },
];

// Taken from docs/AI-DEVELOPMENT-LOG.md. DeepSeek is named by the team but
// the log has no entry for it yet.
const AI_BUILT = [
  {
    name: "Claude",
    role: "Planning, architecture, research briefs and writing the build prompts; reviewed the diff of every pull request; wrote the Fetcher's launches and APOD sources.",
  },
  {
    name: "Claude Duet",
    role: "Deep research on datasets, free models and how to verify numbers; then built the Charter agent and charts, Explore media, the home page sections, the sky background and the UI polish. Later sped up page changes and built the new Ask page, its video picks and the planet guide.",
  },
  {
    name: "Antigravity",
    role: "Turned prompts into code with Gemini: the Ask page, Explore, How it works, Credits, the theme and the fonts. Ran the builds, checked pages in a browser, took screenshots and opened pull requests.",
  },
  {
    name: "ChatGPT",
    role: "Wrote the first half of the Fetcher: the shared data types, the ISS and asteroid sources and the Fetcher agent itself.",
  },
  {
    name: "DeepSeek",
    role: "Used by the team during the build. Its part is not in the development log yet.",
  },
] as const;

const AI_RUNS = [
  {
    name: "Guide",
    kind: "AI",
    body: "Reads your question, decides if it is about space and picks which live sources are needed.",
  },
  {
    name: "Fetcher",
    kind: "Plain code",
    body: "Calls the picked sources at the same time, caches them, and turns each value into a fact with its source and fetch time.",
  },
  {
    name: "Explainer",
    kind: "AI",
    body: "Writes the answer in plain words. It is never shown the numbers, so it can only point to them with slots like {{F1}}.",
  },
  {
    name: "Checker",
    kind: "Plain code",
    body: "Rejects any answer with a number that did not come from a source, asks for one retry, then falls back to a safe template.",
  },
] as const;

const MODELS = [
  { name: "Gemini", detail: "Google, tried first", href: "https://ai.google.dev/gemini-api/docs" },
  { name: "Groq", detail: "gpt-oss-120b, used if Gemini is busy", href: "https://groq.com" },
] as const;

const BUILT_WITH = [
  { name: "Next.js", href: "https://nextjs.org" },
  { name: "TypeScript", href: "https://www.typescriptlang.org" },
  { name: "Tailwind CSS v4", href: "https://tailwindcss.com" },
  { name: "shadcn/ui (Base UI)", href: "https://ui.shadcn.com" },
  { name: "Motion", href: "https://motion.dev" },
  { name: "Lenis", href: "https://github.com/darkroomengineering/lenis" },
  { name: "Recharts", href: "https://recharts.github.io" },
  { name: "world-atlas", href: "https://github.com/topojson/world-atlas" },
  { name: "Vercel", href: "https://vercel.com" },
] as const;

const UI_RESOURCES = [
  { name: "Smooth UI", href: "https://smoothui.dev" },
  { name: "Watermelon UI", href: "https://ui.watermelon.sh" },
  { name: "Motion Primitives", href: "https://motion-primitives.com" },
  { name: "Impeccable", href: "https://github.com/pbakaus/impeccable" },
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

function Pill({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="block rounded-full focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--twilight-lilac)]"
    >
      <Badge variant="outline" className={PILL}>
        {children}
      </Badge>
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
            The people who built KŌTAI, the public data it reads, the AI that
            helped build it, the AI that runs it, and the tools it stands on.
          </p>
        </header>
      </FadeIn>

      {/* Team */}
      <section aria-labelledby="team-heading" className="mt-20 max-md:mt-14">
        <FadeIn>
          <SectionHeading
            id="team-heading"
            eyebrow="Team Souyoku"
            title="The team"
            subtext="Two students, one weekend, and a question: can space data be easy to read and still be exact?"
          />
        </FadeIn>
        <RevealList className="mt-8 grid grid-cols-3 gap-6 max-lg:grid-cols-2 max-md:grid-cols-1 max-md:gap-4">
          {TEAM.map((member) => (
            <RevealLi key={member.name}>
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
                <CardContent className="mt-auto">
                  <ExternalLink href={member.github}>GitHub · {member.handle}</ExternalLink>
                </CardContent>
              </Card>
            </RevealLi>
          ))}
          <RevealLi className="max-lg:col-span-2 max-md:col-span-1">
            <Card className={`${GLASS_CARD} h-full`}>
              <CardHeader>
                <CardTitle className="font-sans text-[18px] text-[var(--starlight)]">
                  The hackathon
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <dl className="flex flex-col gap-2 font-sans text-[15px]">
                  {HACKATHON.map((row) => (
                    <div key={row.label} className="flex gap-2">
                      <dt className="w-[72px] shrink-0 font-mono text-[12px] leading-[22px] tracking-[0.12em] text-[var(--twilight-lilac)] uppercase">
                        {row.label}
                      </dt>
                      <dd className="text-[var(--starlight)]">{row.value}</dd>
                    </div>
                  ))}
                </dl>
                <ExternalLink href={REPO}>Source code on GitHub</ExternalLink>
              </CardContent>
            </Card>
          </RevealLi>
        </RevealList>
      </section>

      {/* Data sources */}
      <section aria-labelledby="sources-heading" className="mt-24 max-md:mt-16">
        <FadeIn>
          <SectionHeading
            id="sources-heading"
            eyebrow="Data"
            title="Data sources"
            subtext="Every source is free and public. We fetch it live, keep a short copy so we don't overload it, and show the source and fetch time beside every value."
          />
        </FadeIn>
        <RevealList className="mt-8 grid grid-cols-3 gap-6 max-lg:grid-cols-2 max-md:grid-cols-1 max-md:gap-4">
          {DATA_SOURCES.map((source) => (
            <RevealLi
              key={source.name}
              className={source.links.length > 1 ? "col-span-2 max-md:col-span-1" : undefined}
            >
              <Card className={`${GLASS_CARD} h-full`}>
                <CardHeader>
                  <CardTitle className="font-sans text-[18px] text-[var(--starlight)]">
                    {source.name}
                  </CardTitle>
                  <CardDescription className={`font-sans text-[15px] leading-relaxed ${MUTED}`}>
                    {source.provides}
                  </CardDescription>
                </CardHeader>
                <CardContent className="mt-auto flex flex-col gap-3">
                  <p className="font-mono text-[12px] tracking-[0.12em] text-[var(--starlight)] uppercase">
                    <span className="text-[var(--twilight-lilac)]">Refreshes · </span>
                    {source.refresh}
                  </p>
                  <div className="flex flex-wrap gap-x-4 gap-y-2">
                    {source.links.map((link) => (
                      <ExternalLink key={link.label} href={link.href}>
                        {link.label}
                      </ExternalLink>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </RevealLi>
          ))}
        </RevealList>
      </section>

      {/* AI that built it */}
      <section aria-labelledby="built-ai-heading" className="mt-24 max-md:mt-16">
        <FadeIn>
          <SectionHeading
            id="built-ai-heading"
            eyebrow="Made with AI"
            title="AI that built it"
            subtext="We planned and built KŌTAI with AI tools, and logged every prompt. This is what each one did, taken from our development log."
          />
        </FadeIn>
        <RevealList className="mt-8 grid grid-cols-2 gap-x-10 gap-y-6 max-md:grid-cols-1">
          {AI_BUILT.map((tool) => (
            <RevealLi
              key={tool.name}
              className="border-t border-[var(--glass-border)] pt-5"
            >
              <h3 className="font-sans text-[18px] font-semibold normal-case tracking-normal text-[var(--starlight)]">
                {tool.name}
              </h3>
              <p className={`mt-2 font-sans text-[16px] leading-relaxed ${MUTED}`}>
                {tool.role}
              </p>
            </RevealLi>
          ))}
        </RevealList>
      </section>

      {/* AI that runs it */}
      <section aria-labelledby="runs-ai-heading" className="mt-24 max-md:mt-16">
        <FadeIn>
          <SectionHeading
            id="runs-ai-heading"
            eyebrow="Inside KŌTAI"
            title="AI that runs it"
            subtext="Only two of the four agents use AI. The two that touch numbers are plain code, so a model can never invent a figure."
          />
        </FadeIn>
        <RevealList
          ordered
          className="mt-8 grid grid-cols-4 gap-6 max-lg:grid-cols-2 max-md:grid-cols-1 max-md:gap-4"
        >
          {AI_RUNS.map((agent, index) => (
            <RevealLi key={agent.name}>
              <Card className={`${GLASS_CARD} h-full`}>
                <CardHeader>
                  <p className="font-mono text-[12px] tracking-[0.18em] text-[var(--twilight-lilac)]">
                    0{index + 1} · {agent.kind.toUpperCase()}
                  </p>
                  <CardTitle className="font-sans text-[18px] text-[var(--starlight)]">
                    {agent.name}
                  </CardTitle>
                  <CardDescription className={`font-sans text-[15px] leading-relaxed ${MUTED}`}>
                    {agent.body}
                  </CardDescription>
                </CardHeader>
              </Card>
            </RevealLi>
          ))}
        </RevealList>
        <FadeIn className="mt-8">
          <p className={`font-sans text-[16px] leading-relaxed ${MUTED}`}>
            The Guide and the Explainer run on:
          </p>
          <ul className="mt-3 flex flex-wrap gap-3">
            {MODELS.map((model) => (
              <li key={model.name}>
                <Pill href={model.href}>
                  {model.name}
                  <span className="ml-2 text-[var(--twilight-lilac)]">{model.detail}</span>
                </Pill>
              </li>
            ))}
          </ul>
        </FadeIn>
      </section>

      {/* Built with + UI resources + font */}
      <section aria-labelledby="tools-heading" className="mt-24 max-md:mt-16">
        <FadeIn>
          <SectionHeading
            id="tools-heading"
            eyebrow="Tools"
            title="Built with"
            subtext="The framework, styling, animation, charts, map data and hosting behind KŌTAI."
          />
        </FadeIn>
        <RevealList className="mt-8 flex flex-wrap gap-3">
          {BUILT_WITH.map((tool) => (
            <RevealLi key={tool.name}>
              <Pill href={tool.href}>{tool.name}</Pill>
            </RevealLi>
          ))}
        </RevealList>

        <Separator className="my-12 bg-[var(--glass-border)] max-md:my-10" />

        <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-10 max-md:grid-cols-1">
          <FadeIn>
            <h3 className="font-mono text-[12px] tracking-[0.2em] text-[var(--twilight-lilac)] uppercase">
              UI resources
            </h3>
            <ul className="mt-5 flex flex-wrap gap-3">
              {UI_RESOURCES.map((resource) => (
                <li key={resource.name}>
                  <Pill href={resource.href}>{resource.name}</Pill>
                </li>
              ))}
            </ul>
          </FadeIn>
          <FadeIn delay={0.05}>
            <h3 className="font-mono text-[12px] tracking-[0.2em] text-[var(--twilight-lilac)] uppercase">
              Font
            </h3>
            <p
              className="mt-5 text-[28px] leading-none tracking-[0.08em] text-[var(--starlight)] uppercase"
              style={{ fontFamily: "var(--font-display), sans-serif" }}
            >
              Bedog
            </p>
            <p className={`mt-2 font-sans text-[15px] ${MUTED}`}>
              Used for every heading on the site.
            </p>
          </FadeIn>
        </div>
      </section>

      <FadeIn>
        <div className={`${GLASS_CARD} mt-20 border p-6 max-md:mt-14`}>
          <p className="font-sans text-[17px] leading-relaxed text-[var(--starlight)]">
            Every number on KŌTAI comes from these public sources, and our API
            keys are never exposed to your browser.
          </p>
          <p className={`mt-3 font-mono text-[13px] leading-relaxed tracking-[0.04em] ${MUTED}`}>
            Our full prompt history is in the{" "}
            <a
              href={`${REPO}/blob/main/docs/AI-DEVELOPMENT-LOG.md`}
              target="_blank"
              rel="noopener noreferrer"
              className={LINK}
            >
              AI development log
            </a>
            . KŌTAI is not affiliated with NASA, ISRO, ESA or any channel listed here.
          </p>
        </div>
      </FadeIn>
    </main>
  );
}
