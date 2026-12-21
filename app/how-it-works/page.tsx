import type { Metadata } from "next";
import Link from "next/link";
import { FadeIn } from "@/components/info/fade-in";
import { RevealList, RevealLi } from "@/components/info/reveal";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export const metadata: Metadata = {
  title: "How it works · KŌTAI",
  description:
    "How KŌTAI answers any space question: a team of agents fetches live data, writes the answer in plain words, checks every number against its source and finds videos to watch next.",
};

const MUTED = "text-[color-mix(in_srgb,var(--starlight)_80%,transparent)]";
const LABEL =
  "font-mono text-[12px] tracking-[0.2em] text-[var(--twilight-lilac)] uppercase";
const GLASS =
  "rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg)] backdrop-blur-[14px]";
const DISPLAY = { fontFamily: "var(--font-display), sans-serif" } as const;

const PIPELINE = [
  {
    number: "01",
    name: "Guide",
    kind: "AI",
    verb: "Understands",
    body: "Reads your question, checks it is about space, and picks any live topics it needs: the ISS, asteroids, launches or the picture of the day. Questions that need no live data go straight to the Explainer.",
  },
  {
    number: "02",
    name: "Fetcher",
    kind: "Code",
    verb: "Fetches",
    body: "Calls every picked source at the same time and keeps a short cached copy. Each value becomes a fact with its source, link and fetch time.",
  },
  {
    number: "03",
    name: "Explainer",
    kind: "AI",
    verb: "Explains",
    body: "Writes the answer in plain words. It never sees or types a number: it can only point to a fact with a slot like {{F1}}.",
  },
  {
    number: "04",
    name: "Checker",
    kind: "Code",
    verb: "Verifies",
    body: "Rejects any answer with a number that did not come from a source. It asks for one retry, and if that fails too it uses a safe template built only from the facts.",
  },
] as const;

const EXTRAS = [
  {
    name: "Charter",
    tag: "Plain code",
    body: "After the Checker passes, the Charter picks up to three charts that fit the question, such as a map of the ISS or a bar chart comparing speeds, and draws them only from the verified facts. Fixed comparisons, like the speed of sound, are labelled as reference values with their own source.",
  },
  {
    name: "Knowledge mode",
    tag: "Not live",
    body: "Most space questions need no live data, like \u201cWhy is Mars red?\u201d or \u201cWhat is dark matter?\u201d. Then the Explainer answers from general space knowledge and the answer is labelled \u201cFrom space knowledge\u201d, so you never mistake it for a measured value.",
  },
  {
    name: "Planet guide",
    tag: "From the Orrery",
    body: "Press Explore on any planet in the Orrery and Ask opens a full guide to it: size and gravity, air and weather, what lies under the surface, moons, missions and whether people could live there, with the Orrery's key numbers on top.",
  },
  {
    name: "Video picks",
    tag: "Plain code",
    body: "Under each answer, code looks for a few videos on the same subject from NASA's video library and the space agencies' channels, so you can watch what you just read about.",
  },
] as const;

const EXAMPLE = [
  {
    agent: "Guide",
    did: "Sees a question about the space station's speed. It is about space, so it picks one topic: the ISS.",
    output: 'topics: ["iss"]',
  },
  {
    agent: "Fetcher",
    did: "Asks wheretheiss.at where the ISS is right now. Four facts come back, each with the source and the time it was fetched.",
    output: "F1 latitude · F2 longitude · F3 altitude · F4 speed",
  },
  {
    agent: "Explainer",
    did: "Writes the sentence without a single digit, pointing to the facts it needs.",
    output: "\u201cThe ISS is racing around Earth at {{F4}} km/h, about {{F3}} km above the ground.\u201d",
  },
  {
    agent: "Checker",
    did: "Finds no digit outside the slots and every slot points to a real fact. It passes, and code fills each slot with the live value.",
    output: "Verified",
  },
  {
    agent: "Charter",
    did: "Adds a bar chart comparing the ISS's live speed with a passenger jet and the speed of sound, and works out how long one orbit takes.",
    output: "1 chart",
  },
] as const;

const TRUST_POINTS = [
  "The AI never types a number. Code fills every number in from fetched data.",
  "Each number shows its source and the exact time it was fetched.",
  "An answer that slips in an unsourced number is rejected before you see it.",
  "If a source is down, KŌTAI says so instead of guessing.",
] as const;

const NEXT = [
  {
    name: "Analyst",
    body: "Spots patterns over time, like how many launches each agency flew this year.",
  },
  {
    name: "Quizzer",
    body: "Turns any answer into a short quiz to check what you learned.",
  },
  {
    name: "Classroom mode",
    body: "A teacher view with simpler answers and questions to set for a class.",
  },
  {
    name: "More languages",
    body: "Answers in more Indian and world languages, with the same verified numbers.",
  },
] as const;

const FAQ = [
  {
    q: "Where does the data come from?",
    a: "From free, public sources: wheretheiss.at for the ISS, NASA NeoWs for asteroids, NASA APOD for the picture of the day, and Launch Library 2 for launches. The Credits page lists each source and how often it refreshes.",
  },
  {
    q: "How live is \u201clive\u201d?",
    a: "Each source has its own refresh time. The ISS position updates every 30 seconds, launches every 30 minutes, asteroids every hour and the picture of the day every 6 hours. Every number shows the time it was fetched.",
  },
  {
    q: "Can the AI make up a number?",
    a: "No. The Explainer never sees the numbers and is not allowed to type a digit. The Checker rejects any answer that has a number outside a fact slot, and code fills each slot from the fetched data.",
  },
  {
    q: "What happens if a source is down?",
    a: "The Fetcher carries on with the sources that answered and tells you which ones failed. If nothing comes back, KŌTAI says it couldn't reach the data instead of guessing.",
  },
  {
    q: "Why are some answers marked \u201cNot verified\u201d?",
    a: "An answer is marked \u201cNot verified\u201d when it uses live figures but the Checker could not confirm every one, for example when a source stops answering halfway. Questions with no live figures at all, like how black holes form, are labelled \u201cFrom space knowledge\u201d instead.",
  },
  {
    q: "Which AI models does KŌTAI use?",
    a: "The Guide and the Explainer run on Google's Gemini, with Groq as a backup. The Fetcher, the Checker and the Charter are plain code.",
  },
  {
    q: "Can I ask about anything?",
    a: "Anything to do with space: planets, stars, black holes, rockets, astronauts, the ISS, space history, life beyond Earth, even the science behind your favourite sci-fi. Questions with nothing to do with space get a friendly nudge back towards the stars.",
  },
  {
    q: "Is KŌTAI from NASA or ISRO?",
    a: "No. KŌTAI is a student project by Team Souyoku for the ATLAS Hackathon 2026. It reads public data from these agencies but is not affiliated with them.",
  },
] as const;

function Arrow() {
  return (
    <span
      aria-hidden="true"
      className="flex items-center justify-center text-[22px] text-[var(--twilight-lilac)] max-lg:rotate-90 max-lg:py-1"
    >
      →
    </span>
  );
}

export default function HowItWorksPage() {
  return (
    <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-6 pt-32 pb-24 max-md:px-5 max-md:pt-28 max-md:pb-16">
      <FadeIn>
        <header className="max-w-[760px]">
          <p className={LABEL}>Process</p>
          <h1
            className="mt-3 text-[clamp(32px,4vw,56px)] leading-tight font-normal tracking-[0.08em] text-[var(--starlight)] uppercase"
            style={DISPLAY}
          >
            How it works
          </h1>
          <p className={`mt-5 font-sans text-[18px] leading-relaxed ${MUTED}`}>
            You ask a question. A small team of agents fetches real space data,
            writes the answer in plain words, and checks every number before you
            see it.
          </p>
        </header>
      </FadeIn>

      {/* The problem */}
      <FadeIn className="mt-20 max-md:mt-14">
        <section aria-labelledby="problem-heading" className={`${GLASS} p-8 max-md:p-6`}>
          <p className={LABEL}>The problem</p>
          <h2
            id="problem-heading"
            className="mt-3 text-[clamp(22px,2.4vw,30px)] leading-tight font-normal tracking-[0.08em] text-[var(--starlight)] uppercase"
            style={DISPLAY}
          >
            Space data is real, public and hard to read
          </h2>
          <div className="mt-5 grid grid-cols-2 gap-8 max-md:grid-cols-1 max-md:gap-4">
            <p className={`font-sans text-[17px] leading-relaxed ${MUTED}`}>
              NASA and other agencies publish live data every minute: where the
              space station is, which asteroids are passing, which rockets
              launch next. But it arrives as raw JSON, long tables and units
              most people never use.
            </p>
            <p className={`font-sans text-[17px] leading-relaxed ${MUTED}`}>
              Chatbots can make it readable, but they also make numbers up. A
              student can&apos;t tell a real figure from an invented one. KŌTAI keeps
              the words friendly and the numbers exact.
            </p>
          </div>
        </section>
      </FadeIn>

      {/* Pipeline */}
      <section aria-labelledby="pipeline-heading" className="mt-24 max-md:mt-16">
        <FadeIn>
          <p className={LABEL}>The pipeline</p>
          <h2
            id="pipeline-heading"
            className="mt-3 text-[clamp(24px,2.6vw,34px)] leading-tight font-normal tracking-[0.08em] text-[var(--starlight)] uppercase"
            style={DISPLAY}
          >
            Four agents, one answer
          </h2>
          <p className={`mt-3 max-w-[680px] font-sans text-[17px] leading-relaxed ${MUTED}`}>
            Two agents use AI for words. Two are plain code for numbers.
          </p>
        </FadeIn>

        <FadeIn className="mt-8">
          <figure>
            <div
              role="img"
              aria-label="Diagram: Your question goes to the Guide, then the Fetcher, then the Explainer, then the Checker, which gives a verified answer."
              className="flex items-stretch gap-3 max-lg:flex-col"
            >
              <div className="flex items-center justify-center rounded-2xl border border-dashed border-[var(--glass-border-hover)] px-4 py-3 font-mono text-[13px] tracking-[0.12em] text-[var(--starlight)] uppercase">
                Your question
              </div>
              {PIPELINE.map((step) => (
                <div key={step.name} className="contents">
                  <Arrow />
                  <div className={`${GLASS} flex flex-1 flex-col justify-center px-4 py-3 text-center`}>
                    <span className="font-mono text-[11px] tracking-[0.18em] text-[var(--twilight-lilac)] uppercase">
                      {step.kind}
                    </span>
                    <span className="mt-1 font-sans text-[17px] font-semibold text-[var(--starlight)]">
                      {step.name}
                    </span>
                  </div>
                </div>
              ))}
              <Arrow />
              <div className="flex items-center justify-center rounded-2xl border border-[var(--verified)] px-4 py-3 font-mono text-[13px] tracking-[0.12em] text-[var(--verified)] uppercase">
                Verified answer
              </div>
            </div>
            <figcaption className={`mt-3 font-mono text-[12px] tracking-[0.08em] ${MUTED}`}>
              If the Checker rejects an answer, the Explainer gets one retry with
              the reason. A second failure falls back to a safe template.
            </figcaption>
          </figure>
        </FadeIn>

        <RevealList
          ordered
          className="mt-10 grid grid-cols-4 border-y border-[var(--glass-border)] max-lg:grid-cols-2 max-md:grid-cols-1"
        >
          {PIPELINE.map((step, index) => (
            <RevealLi
              key={step.name}
              className={`flex flex-col gap-4 p-7 max-md:px-0 ${
                index > 0 ? "border-l border-[var(--glass-border)] max-md:border-t max-md:border-l-0" : ""
              } ${index === 2 ? "max-lg:border-t max-lg:border-l-0" : ""} ${
                index === 3 ? "max-lg:border-t" : ""
              }`}
            >
              <span className="font-mono text-[13px] tracking-[0.18em] text-[var(--twilight-lilac)]">
                {step.number} · {step.verb.toUpperCase()}
              </span>
              <h3
                className="text-[24px] leading-tight font-normal tracking-[0.06em] text-[var(--starlight)] uppercase"
                style={DISPLAY}
              >
                {step.name}
              </h3>
              <p className={`font-sans text-[16px] leading-relaxed ${MUTED}`}>{step.body}</p>
            </RevealLi>
          ))}
        </RevealList>
      </section>

      {/* Charter + knowledge mode */}
      <RevealList className="mt-16 grid grid-cols-2 gap-6 max-md:grid-cols-1">
        {EXTRAS.map((extra) => (
          <RevealLi key={extra.name} className={`${GLASS} p-7`}>
            <div className="flex items-center gap-3">
              <h2
                className="text-[22px] leading-tight font-normal tracking-[0.06em] text-[var(--starlight)] uppercase"
                style={DISPLAY}
              >
                {extra.name}
              </h2>
              <span className="rounded-full border border-[var(--glass-border-hover)] px-3 py-1 font-mono text-[11px] tracking-[0.14em] text-[var(--twilight-lilac)] uppercase">
                {extra.tag}
              </span>
            </div>
            <p className={`mt-4 font-sans text-[16px] leading-relaxed ${MUTED}`}>{extra.body}</p>
          </RevealLi>
        ))}
      </RevealList>

      {/* Worked example */}
      <section aria-labelledby="example-heading" className="mt-24 max-md:mt-16">
        <FadeIn>
          <p className={LABEL}>Worked example</p>
          <h2
            id="example-heading"
            className="mt-3 text-[clamp(24px,2.6vw,34px)] leading-tight font-normal tracking-[0.08em] text-[var(--starlight)] uppercase"
            style={DISPLAY}
          >
            &ldquo;How fast is the ISS moving?&rdquo;
          </h2>
        </FadeIn>
        <RevealList ordered className="mt-8 flex flex-col gap-4">
          {EXAMPLE.map((row) => (
            <RevealLi
              key={row.agent}
              className={`${GLASS} grid grid-cols-[140px_minmax(0,1fr)_minmax(0,1fr)] items-start gap-6 p-6 max-lg:grid-cols-[120px_minmax(0,1fr)] max-md:grid-cols-1 max-md:gap-3`}
            >
              <span className="font-sans text-[17px] font-semibold text-[var(--starlight)]">
                {row.agent}
              </span>
              <p className={`font-sans text-[16px] leading-relaxed ${MUTED}`}>{row.did}</p>
              <code className="rounded-lg border border-[var(--glass-border)] bg-[color-mix(in_srgb,var(--ink)_55%,transparent)] px-3 py-2 font-mono text-[13px] leading-relaxed break-words text-[var(--starlight)] max-lg:col-start-2 max-md:col-start-1">
                {row.output}
              </code>
            </RevealLi>
          ))}
        </RevealList>
        <FadeIn className="mt-4">
          <p className={`font-mono text-[12px] tracking-[0.06em] ${MUTED}`}>
            The slot names here are shortened for reading. On the Ask page you
            see the real numbers, each with its source and fetch time.
          </p>
        </FadeIn>
      </section>

      {/* Trust + what's next */}
      <div className="mt-24 grid grid-cols-2 gap-6 max-md:mt-16 max-md:grid-cols-1">
        <FadeIn className="h-full">
          <section aria-labelledby="trust-heading" className={`${GLASS} h-full p-8 max-md:p-6`}>
            <p className={LABEL}>Verification</p>
            <h2
              id="trust-heading"
              className="mt-3 text-[clamp(22px,2.4vw,28px)] font-normal tracking-[0.08em] text-[var(--starlight)] uppercase"
              style={DISPLAY}
            >
              Why you can trust it
            </h2>
            <ul className="mt-6 flex flex-col gap-4 font-sans text-[17px] leading-relaxed text-[var(--starlight)]">
              {TRUST_POINTS.map((point) => (
                <li key={point} className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--verified)]"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </section>
        </FadeIn>
        <FadeIn delay={0.05} className="h-full">
          <section aria-labelledby="next-heading" className={`${GLASS} h-full p-8 max-md:p-6`}>
            <p className={LABEL}>Roadmap</p>
            <h2
              id="next-heading"
              className="mt-3 text-[clamp(22px,2.4vw,28px)] font-normal tracking-[0.08em] text-[var(--starlight)] uppercase"
              style={DISPLAY}
            >
              What&apos;s next
            </h2>
            <ul className="mt-6 flex flex-col gap-4">
              {NEXT.map((item) => (
                <li key={item.name} className="font-sans text-[16px] leading-relaxed">
                  <span className="font-semibold text-[var(--starlight)]">{item.name}: </span>
                  <span className={MUTED}>{item.body}</span>
                </li>
              ))}
            </ul>
          </section>
        </FadeIn>
      </div>

      {/* FAQ */}
      <section aria-labelledby="faq-heading" className="mt-24 max-md:mt-16">
        <FadeIn>
          <p className={LABEL}>FAQ</p>
          <h2
            id="faq-heading"
            className="mt-3 text-[clamp(24px,2.6vw,34px)] leading-tight font-normal tracking-[0.08em] text-[var(--starlight)] uppercase"
            style={DISPLAY}
          >
            Questions people ask
          </h2>
        </FadeIn>
        <FadeIn className={`${GLASS} mt-8 px-6 max-md:px-4`}>
          <Accordion>
            {FAQ.map((item) => (
              <AccordionItem
                key={item.q}
                value={item.q}
                className="border-[var(--glass-border)]"
              >
                <AccordionTrigger className="py-5 font-sans text-[17px] font-medium text-[var(--starlight)] hover:text-[var(--twilight-lilac)] focus-visible:ring-[var(--twilight-lilac)]">
                  {item.q}
                </AccordionTrigger>
                <AccordionContent className={`font-sans text-[16px] leading-relaxed ${MUTED}`}>
                  {item.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </FadeIn>
      </section>

      <FadeIn className="mt-16">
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
