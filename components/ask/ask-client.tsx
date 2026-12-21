"use client";

// Ask KŌTAI: a chat about anything in space. Questions about live things (the
// ISS, asteroids, launches, NASA's picture of the day) are answered from live
// feeds with every number checked; everything else is answered from general
// space knowledge. A link like /ask?planet=Mars (from the Orrery) opens a
// detailed analysis of that planet straight away.
import "./ask.css";
import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowUp,
  BadgeCheck,
  BookOpen,
  Check,
  CircleAlert,
  Copy,
  Orbit,
  Rocket,
  SquarePen,
  Sparkles,
  Telescope,
} from "lucide-react";
import { mockAsk, type AskResponse, type Step } from "@/lib/mock/ask";
import { AnswerText, answerPlainText } from "@/components/ask/answer-text";
import { AnswerVideos } from "@/components/ask/answer-videos";
import { PlanetStats } from "@/components/ask/planet-stats";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

// Charts pull in a large chart library, so it loads only when an answer has charts.
const AnswerCharts = dynamic(() => import("@/components/ask/answer-charts").then((m) => m.AnswerCharts), {
  ssr: false,
  loading: () => <div className="mt-6 h-56 rounded-[var(--ask-radius-sm)] bg-[var(--ask-line)] motion-safe:animate-pulse" />,
});

const AGENTS: Step["agent"][] = ["Guide", "Fetcher", "Explainer", "Checker"];
const AGENT_NOTE: Record<string, string> = {
  Guide: "Reading your question",
  Fetcher: "Pulling the latest data",
  Explainer: "Writing it up",
  Checker: "Checking every number",
};

// Starter ideas on the empty screen: two live-data questions and two big ones.
const STARTERS = [
  { icon: Orbit, title: "Where is the ISS right now?", hint: "Live position" },
  { icon: Rocket, title: "When is the next rocket launch?", hint: "Live schedule" },
  { icon: Telescope, title: "What would happen if I fell into a black hole?", hint: "Big questions" },
  { icon: BookOpen, title: "Why is Mars red?", hint: "Planets" },
] as const;

const PLANET_NAMES = ["Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];

// The fixed navbar ends about 80px from the top of the page.
const NAV_CLEARANCE = "112px";
const COMPOSER_CLEARANCE = "180px";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ask-accent)]";

type Message =
  | { id: string; role: "user"; text: string }
  | { id: string; role: "assistant"; question: string; response: AskResponse };

function Avatar({ size = 28 }: { size?: number }) {
  return <span aria-hidden="true" className="ask-avatar inline-block shrink-0 rounded-full" style={{ width: size, height: size }} />;
}

function SourceBadge({ response }: { response: AskResponse }) {
  const base = "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px]";
  if (response.facts.length === 0) {
    return (
      <span className={`${base} border-[var(--ask-line)] text-[var(--ask-muted)]`}>
        <Sparkles size={13} aria-hidden="true" />
        {response.planet ? "Planet guide" : "From space knowledge"}
      </span>
    );
  }
  if (response.verified) {
    return (
      <span className={`${base} border-[color-mix(in_srgb,var(--verified)_45%,transparent)] bg-[color-mix(in_srgb,var(--verified)_10%,transparent)] text-[var(--verified)]`}>
        <BadgeCheck size={13} aria-hidden="true" />
        Every number verified
      </span>
    );
  }
  return (
    <span className={`${base} border-[color-mix(in_srgb,var(--warning)_45%,transparent)] bg-[color-mix(in_srgb,var(--warning)_10%,transparent)] text-[var(--warning)]`}>
      <CircleAlert size={13} aria-hidden="true" />
      Not verified
    </span>
  );
}

/** True on devices with a mouse or trackpad, where focusing the box won't pop an on-screen keyboard. */
function hasFinePointer() {
  return typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}

/**
 * How far the on-screen keyboard covers the bottom of the page. Android resizes
 * the page itself (see the viewport export in app/layout.tsx), so this is 0
 * there; iOS overlays the keyboard, so the docked box is lifted by this much.
 */
function useKeyboardInset() {
  const [inset, setInset] = useState(0);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const covered = Math.round(window.innerHeight - vv.height - vv.offsetTop);
        setInset(covered > 80 ? covered : 0);
      });
    };
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      cancelAnimationFrame(frame);
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
    };
  }, []);
  return inset;
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard?.writeText(text).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        });
      }}
      aria-label={copied ? "Copied" : "Copy answer"}
      className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[12.5px] text-[var(--ask-faint)] max-md:min-h-11 max-md:px-3 transition-colors hover:bg-[var(--ask-line)] hover:text-[var(--starlight)] motion-reduce:transition-none ${FOCUS}`}
    >
      {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

function StepList({ steps }: { steps: Step[] }) {
  return (
    <ol className="flex flex-col gap-1.5">
      {steps.map((step, i) => (
        <li key={`${step.agent}-${i}`} className="flex gap-3 text-[13.5px] leading-snug">
          <span
            className={`w-20 shrink-0 font-mono text-[12px] ${
              step.status === "rejected" ? "text-[var(--horizon-pink)]" : step.status === "retry" ? "text-[var(--ask-accent)]" : "text-[var(--ask-faint)]"
            }`}
          >
            {step.agent}
          </span>
          <span className={step.status === "rejected" ? "text-[var(--horizon-pink)]" : "text-[var(--ask-muted)]"}>{step.note}</span>
          <span className="ml-auto shrink-0 font-mono text-[11px] text-[var(--ask-faint)]">{step.ms} ms</span>
        </li>
      ))}
    </ol>
  );
}

function Answer({
  id,
  question,
  response,
  onFollowUp,
  busy,
}: {
  id: string;
  question: string;
  response: AskResponse;
  onFollowUp: (q: string) => void;
  busy: boolean;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.article
      id={id}
      initial={reduce ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className="flex gap-4 max-sm:gap-3"
    >
      <div className="pt-1 max-sm:hidden">
        <Avatar />
      </div>
      <div className="min-w-0 flex-1">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="text-[14px] font-semibold text-[var(--starlight)]">KŌTAI</span>
          <SourceBadge response={response} />
        </div>

        {response.planet ? <PlanetStats planet={response.planet} /> : null}
        <AnswerText answer={response.answer} facts={response.facts} />
        {response.charts?.length ? <AnswerCharts charts={response.charts} /> : null}
        <AnswerVideos query={response.planet ?? question} />

        {response.followUps.length > 0 ? (
          <div className="mt-6">
            <h4 className="mb-2 text-[12px] font-medium tracking-[0.1em] text-[var(--ask-faint)] uppercase">Keep exploring</h4>
            <div className="flex flex-col items-start gap-1.5">
              {response.followUps.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={busy}
                  onClick={() => onFollowUp(q)}
                  className={`rounded-xl border border-[var(--ask-line)] px-3.5 py-2 text-left text-[14px] max-md:min-h-11 max-md:py-2.5 max-md:text-[15px] text-[var(--starlight)] transition-colors hover:border-[var(--ask-line-strong)] hover:bg-[var(--ask-surface-2)] disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none ${FOCUS}`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="mt-5 flex items-center gap-1 border-t border-[var(--ask-line)] pt-2">
          <CopyButton text={answerPlainText(response.answer, response.facts)} />
          {response.steps.length > 0 ? (
            <Accordion className="min-w-0 flex-1">
              <AccordionItem value="steps" className="border-b-0">
                <AccordionTrigger className={`justify-end gap-2 py-1 text-[12.5px] max-md:min-h-11 max-md:items-center font-normal text-[var(--ask-faint)] hover:text-[var(--starlight)] hover:no-underline ${FOCUS}`}>
                  How this was checked
                </AccordionTrigger>
                <AccordionContent>
                  <StepList steps={response.steps} />
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          ) : null}
        </div>
      </div>
    </motion.article>
  );
}

function Thinking({ agent }: { agent: number }) {
  return (
    <div className="flex gap-4 max-sm:gap-3" aria-hidden="true">
      <div className="pt-0.5 max-sm:hidden">
        <Avatar />
      </div>
      <div>
        <p className="ask-shimmer text-[15px]">{AGENT_NOTE[AGENTS[agent]]}…</p>
        <div className="mt-2 flex gap-1.5">
          {AGENTS.map((a, i) => (
            <span
              key={a}
              className={`rounded-full border px-2 py-0.5 font-mono text-[11px] transition-colors motion-reduce:transition-none ${
                i === agent ? "border-[var(--ask-line-strong)] text-[var(--starlight)]" : "border-[var(--ask-line)] text-[var(--ask-faint)]"
              }`}
            >
              {a}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function Composer({
  value,
  onChange,
  onSend,
  busy,
  inputRef,
  autoFocus,
}: {
  value: string;
  onChange: (v: string) => void;
  onSend: () => void;
  busy: boolean;
  inputRef: React.RefObject<HTMLTextAreaElement | null>;
  autoFocus?: boolean;
}) {
  useEffect(() => {
    if (autoFocus && hasFinePointer()) inputRef.current?.focus({ preventScroll: true });
  }, [autoFocus, inputRef]);

  // The box grows with the question, up to about six lines.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 168)}px`;
  }, [value, inputRef]);

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      onSend();
    }
  }

  const canSend = !busy && value.trim().length > 0;
  return (
    <form
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        onSend();
      }}
      aria-busy={busy}
      className="flex items-end gap-2 rounded-[var(--ask-radius)] border border-[var(--ask-line)] bg-[var(--glass-bg-strong)] p-2 pl-5 shadow-[0_16px_50px_color-mix(in_srgb,var(--ink)_55%,transparent)] backdrop-blur-[18px] transition-colors focus-within:border-[var(--ask-line-strong)] motion-reduce:transition-none max-md:pl-4"
    >
      <textarea
        ref={inputRef}
        rows={1}
        value={value}
        maxLength={300}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        enterKeyHint="send"
        placeholder={busy ? "KŌTAI is thinking…" : "Ask anything about space…"}
        aria-label="Ask KŌTAI anything about space"
        className="min-w-0 flex-1 resize-none bg-transparent py-2.5 text-[16px] leading-6 text-[var(--starlight)] outline-none placeholder:text-[var(--ask-faint)]"
      />
      <button
        type="submit"
        disabled={!canSend}
        aria-label="Send question"
        className={`grid size-10 shrink-0 place-items-center rounded-full max-md:size-11 bg-[var(--starlight)] text-[var(--ink)] transition-opacity disabled:cursor-not-allowed disabled:opacity-30 motion-reduce:transition-none ${FOCUS}`}
      >
        <ArrowUp size={18} aria-hidden="true" />
      </button>
    </form>
  );
}

export function AskClient() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [agent, setAgent] = useState(0);
  const [announce, setAnnounce] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const ids = useRef(0);
  const started = useRef(false);
  const reduce = useReducedMotion();
  const keyboardInset = useKeyboardInset();

  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setAgent((a) => Math.min(a + 1, AGENTS.length - 1)), 1100);
    return () => clearInterval(t);
  }, [busy]);

  const ask = useCallback(
    async (raw: string, planet?: string) => {
      const question = raw.trim();
      if (!question || busy) return;
      const context = messages.filter((m) => m.role === "user").slice(-3).map((m) => (m as { text: string }).text);

      setInput("");
      setMessages((prev) => [...prev, { id: `u-${++ids.current}`, role: "user", text: question }]);
      setAgent(0);
      setBusy(true);
      setAnnounce("KŌTAI is working on your question.");

      let response: AskResponse;
      try {
        const res = await fetch("/api/ask", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question, context, ...(planet ? { planet } : {}) }),
        });
        if (!res.ok) throw new Error("Ask API failed");
        response = await res.json();
      } catch {
        response = await mockAsk(question);
        response.model = `${response.model} SAMPLE`;
      }
      setMessages((prev) => [...prev, { id: `a-${++ids.current}`, role: "assistant", question, response }]);
      setAnnounce(response.verified ? "New verified answer from KŌTAI." : "New answer from KŌTAI.");
      setBusy(false);
    },
    [busy, messages],
  );

  // /ask?planet=Mars runs a planet analysis at once; /ask?q=… only fills the box.
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const params = new URLSearchParams(window.location.search);
    const planetParam = params.get("planet")?.trim().toLowerCase();
    const planet = PLANET_NAMES.find((p) => p.toLowerCase() === planetParam);
    const frame = requestAnimationFrame(() => {
      if (planet) {
        void ask(`Give me a detailed analysis of ${planet}`, planet);
        return;
      }
      const q = params.get("q")?.trim();
      if (q) {
        setInput(q.slice(0, 300));
        inputRef.current?.focus();
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [ask]);

  // Keep answers clear of the navbar and the docked question box.
  useEffect(() => {
    const root = document.documentElement;
    const { scrollPaddingTop, scrollPaddingBottom } = root.style;
    root.style.scrollPaddingTop = NAV_CLEARANCE;
    root.style.scrollPaddingBottom = COMPOSER_CLEARANCE;
    return () => {
      root.style.scrollPaddingTop = scrollPaddingTop;
      root.style.scrollPaddingBottom = scrollPaddingBottom;
    };
  }, []);

  useEffect(() => {
    if (messages.length === 0) return;
    const behavior = reduce ? "auto" : "smooth";
    const last = messages[messages.length - 1];
    if (!busy && last.role === "assistant") {
      document.getElementById(`answer-${last.id}`)?.scrollIntoView({ behavior, block: "start" });
      if (hasFinePointer()) inputRef.current?.focus({ preventScroll: true });
      return;
    }
    endRef.current?.scrollIntoView({ behavior, block: "end" });
  }, [messages, busy, reduce]);

  const empty = messages.length === 0 && !busy;

  return (
    <div className="ask relative mx-auto flex min-h-[100svh] w-full max-w-[var(--ask-max)] flex-col px-6 pt-[112px] max-md:px-4">
      <div aria-live="polite" className="sr-only">
        {announce}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {empty ? (
          <motion.section
            key="empty"
            aria-labelledby="ask-heading"
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="my-auto flex flex-col items-center pb-16 text-center"
          >
            <Avatar size={52} />
            <h1 id="ask-heading" className="mt-6 font-sans text-[clamp(28px,3.4vw,40px)] font-semibold tracking-tight normal-case">
              What are you curious about?
            </h1>
            <p className="mt-3 max-w-[30rem] text-[16px] leading-relaxed text-[var(--ask-muted)]">
              Ask me anything about space. Live things like the ISS, asteroids and launches come with checked numbers, and I&rsquo;ll find you a video or two.
            </p>
            <div className="mt-8 w-full">
              <Composer value={input} onChange={setInput} onSend={() => void ask(input)} busy={busy} inputRef={inputRef} autoFocus />
            </div>
            <ul className="mt-4 grid w-full grid-cols-2 gap-2.5 max-sm:grid-cols-1">
              {STARTERS.map(({ icon: Icon, title, hint }) => (
                <li key={title}>
                  <button
                    type="button"
                    onClick={() => void ask(title)}
                    className={`group flex h-full w-full items-start gap-3 rounded-[var(--ask-radius-sm)] border border-[var(--ask-line)] bg-[var(--ask-surface)] px-4 py-3.5 text-left transition-colors hover:border-[var(--ask-line-strong)] hover:bg-[var(--ask-surface-2)] motion-reduce:transition-none ${FOCUS}`}
                  >
                    <Icon size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--ask-accent)]" />
                    <span>
                      <span className="block text-[14.5px] leading-snug text-[var(--starlight)]">{title}</span>
                      <span className="mt-0.5 block text-[12px] text-[var(--ask-faint)]">{hint}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </motion.section>
        ) : (
          <motion.section
            key="chat"
            aria-label="Conversation"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-1 flex-col gap-10 pt-4 pb-[200px] max-md:gap-8 max-md:pt-2 max-md:pb-[calc(190px+env(safe-area-inset-bottom))]"
          >
            <div className="flex justify-end">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setMessages([]);
                  setInput("");
                  window.history.replaceState(null, "", "/ask");
                }}
                className={`inline-flex items-center gap-1.5 rounded-full border border-[var(--ask-line)] px-3 py-1.5 text-[13px] max-md:min-h-11 max-md:px-4 text-[var(--ask-muted)] transition-colors hover:text-[var(--starlight)] disabled:opacity-40 motion-reduce:transition-none ${FOCUS}`}
              >
                <SquarePen size={14} aria-hidden="true" />
                New chat
              </button>
            </div>
            {messages.map((m) =>
              m.role === "user" ? (
                <motion.div
                  key={m.id}
                  initial={reduce ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18 }}
                  className="max-w-[80%] self-end rounded-[1.25rem] [overflow-wrap:anywhere] max-sm:max-w-[88%] rounded-br-md bg-[var(--ask-user-bubble)] px-4 py-2.5 text-[15.5px] leading-relaxed text-[var(--starlight)]"
                >
                  {m.text}
                </motion.div>
              ) : (
                <Answer
                  key={m.id}
                  id={`answer-${m.id}`}
                  question={m.question}
                  response={m.response}
                  onFollowUp={(q) => void ask(q)}
                  busy={busy}
                />
              ),
            )}
            {busy ? <Thinking agent={agent} /> : null}
            <div ref={endRef} />
          </motion.section>
        )}
      </AnimatePresence>

      {!empty ? (
        <div
          className="fixed inset-x-0 bottom-0 z-20 px-6 pt-10 pb-5 max-md:px-3 max-md:pt-8 max-md:pb-[calc(env(safe-area-inset-bottom)+0.625rem)] [background:linear-gradient(to_top,var(--ink)_35%,transparent)]"
          style={keyboardInset ? { bottom: keyboardInset } : undefined}
        >
          <div className="mx-auto max-w-[var(--ask-max)]">
            <Composer value={input} onChange={setInput} onSend={() => void ask(input)} busy={busy} inputRef={inputRef} />
            <p className={`mt-2 text-center text-[11.5px] text-[var(--ask-faint)] max-md:text-[11px] max-md:leading-snug ${keyboardInset ? "max-md:hidden" : ""}`}>
              Numbers from live feeds are checked against their source. General answers can still be wrong now and then.
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
