"use client";

import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  STARTER_QUESTIONS,
  mockAsk,
  type AskResponse,
  type Fact,
  type Step,
} from "@/lib/mock/ask";
import { FactChip } from "@/components/ask/fact-chip";
import { AnswerCharts } from "@/components/ask/answer-charts";
import { SideArt } from "@/components/site/side-art";

const AGENTS: Step["agent"][] = ["Guide", "Fetcher", "Explainer", "Checker"];

// Space kept clear above and below the conversation. The fixed navbar ends
// 80px from the top (top-5 + 60px pill); the sticky chat box takes about 60px
// plus its 16px offset from the bottom. Each gets 16px of breathing room.
const NAV_CLEARANCE = "96px";
const CHAT_CLEARANCE = "96px";

type Message =
  | { id: string; role: "user"; text: string }
  | { id: string; role: "assistant"; response: AskResponse };

function renderAnswerWithFacts(answer: string, facts: Fact[]): ReactNode[] {
  const factMap = new Map(facts.map((fact) => [fact.id, fact]));
  const parts = answer.split(/(\{\{[^}]+\}\})/g);

  return parts.map((part, index) => {
    const match = /^\{\{([^}]+)\}\}$/.exec(part);
    if (!match) return <span key={index}>{part}</span>;
    const fact = factMap.get(match[1]);
    if (!fact) return <span key={index}>{part}</span>;
    return <FactChip key={`${fact.id}-${index}`} fact={fact} />;
  });
}

function AnswerCard({
  response,
  onSelectFollowUp,
  disabled,
  anchorId,
}: {
  response: AskResponse;
  onSelectFollowUp: (question: string) => void;
  disabled: boolean;
  anchorId?: string;
}) {
  const [logOpen, setLogOpen] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      id={anchorId}
      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
      animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
      className="max-w-[92%] self-start rounded-2xl border p-4 sm:p-5"
      style={{
        backgroundColor: "color-mix(in srgb, var(--ink) 62%, var(--dusk-blue))",
        borderColor: "color-mix(in srgb, var(--starlight) 14%, transparent)",
        color: "var(--starlight)",
      }}
    >
      <p className="font-sans text-[15px] leading-relaxed sm:text-base">
        {renderAnswerWithFacts(response.answer, response.facts)}
      </p>

      {response.verified ? (
        <p
          className="font-mono mt-3 text-[11px] tracking-[0.06em]"
          style={{ color: "var(--twilight-lilac)" }}
        >
          ✓ Every number verified by the Checker
        </p>
      ) : null}

      <AnswerCharts charts={response.charts} />

      {response.followUps.length > 0 ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {response.followUps.map((question) => (
            <button
              key={question}
              type="button"
              disabled={disabled}
              onClick={() => onSelectFollowUp(question)}
              className="font-sans cursor-pointer rounded-full border px-3 py-1.5 text-xs transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{
                backgroundColor: "color-mix(in srgb, var(--violet-dusk) 14%, transparent)",
                borderColor: "color-mix(in srgb, var(--starlight) 18%, transparent)",
                color: "var(--starlight)",
                outlineColor: "var(--twilight-lilac)",
              }}
            >
              {question}
            </button>
          ))}
        </div>
      ) : null}

      <div
        className="mt-4 border-t pt-3"
        style={{ borderColor: "color-mix(in srgb, var(--starlight) 12%, transparent)" }}
      >
        <button
          type="button"
          aria-expanded={logOpen}
          onClick={() => setLogOpen((prev) => !prev)}
          className="font-mono inline-flex cursor-pointer items-center gap-1.5 rounded-sm text-[11px] tracking-[0.08em] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2"
          style={{
            color: "color-mix(in srgb, var(--starlight) 78%, transparent)",
            outlineColor: "var(--twilight-lilac)",
          }}
        >
          <span>Transmission log {logOpen ? "▾" : "▸"}</span>
        </button>

        <AnimatePresence initial={false}>
          {logOpen ? (
            <motion.ul
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
              animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 2 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}
              className="mt-3 space-y-2"
            >
              {response.steps.map((step, idx) => {
                const isRejected = step.status === "rejected";
                const accent = isRejected
                  ? "var(--horizon-pink)"
                  : step.status === "retry"
                    ? "var(--twilight-lilac)"
                    : "var(--starlight)";

                return (
                  <li
                    key={`${step.agent}-${step.status}-${idx}`}
                    className="rounded-lg border px-3 py-2 text-xs"
                    style={{
                      backgroundColor: "color-mix(in srgb, var(--ink) 70%, transparent)",
                      borderColor: isRejected
                        ? "color-mix(in srgb, var(--horizon-pink) 45%, transparent)"
                        : "color-mix(in srgb, var(--starlight) 12%, transparent)",
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className="font-mono text-[11px] font-medium"
                        style={{ color: accent }}
                      >
                        {step.agent} · {step.status}
                      </span>
                      <span
                        className="font-mono text-[10px]"
                        style={{ color: "color-mix(in srgb, var(--starlight) 60%, transparent)" }}
                      >
                        {step.ms} ms
                      </span>
                    </div>
                    <p
                      className="font-sans mt-1 leading-snug"
                      style={{ color: isRejected ? "var(--horizon-pink)" : "color-mix(in srgb, var(--starlight) 82%, transparent)" }}
                    >
                      {step.note}
                    </p>
                  </li>
                );
              })}
            </motion.ul>
          ) : null}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

export function AskClient() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeAgentIndex, setActiveAgentIndex] = useState(0);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const idCounter = useRef(0);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!loading) return;

    const interval = setInterval(() => {
      setActiveAgentIndex((prev) => (prev + 1) % AGENTS.length);
    }, 360);

    return () => clearInterval(interval);
  }, [loading]);

  // Keep answers clear of the fixed navbar and the sticky chat box: the page
  // scrolls with padding equal to both, so scrollIntoView never lands under them.
  useEffect(() => {
    const root = document.documentElement;
    const { scrollPaddingTop, scrollPaddingBottom } = root.style;
    root.style.scrollPaddingTop = NAV_CLEARANCE;
    root.style.scrollPaddingBottom = CHAT_CLEARANCE;
    return () => {
      root.style.scrollPaddingTop = scrollPaddingTop;
      root.style.scrollPaddingBottom = scrollPaddingBottom;
    };
  }, []);

  useEffect(() => {
    const behavior = prefersReducedMotion ? "auto" : "smooth";
    const last = messages[messages.length - 1];
    // A new answer is shown from its first line; otherwise follow the end.
    if (!loading && last?.role === "assistant") {
      document.getElementById(`answer-${last.id}`)?.scrollIntoView({ behavior, block: "start" });
      return;
    }
    endRef.current?.scrollIntoView({ behavior, block: "end" });
  }, [messages, loading, prefersReducedMotion]);

  async function submitQuestion(raw: string) {
    const question = raw.trim();
    if (!question || loading) return;

    const userId = `u-${++idCounter.current}`;
    setInput("");
    setMessages((prev) => [...prev, { id: userId, role: "user", text: question }]);
    setActiveAgentIndex(0);
    setLoading(true);
    setLiveAnnouncement("KŌTAI agents are working on your question.");

    try {
      let response: Awaited<ReturnType<typeof mockAsk>>;

      try {
        const apiResponse = await fetch("/api/ask", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question }),
        });

        if (!apiResponse.ok) throw new Error("Ask API failed");

        response = await apiResponse.json();
      } catch {
        response = await mockAsk(question);
        response.model = `${response.model} SAMPLE`;
      }
      const assistantId = `a-${++idCounter.current}`;
      setMessages((prev) => [
        ...prev,
        { id: assistantId, role: "assistant", response },
      ]);
      const status = response.verified
        ? "New verified answer from KŌTAI."
        : "New answer from KŌTAI.";
      setLiveAnnouncement(status);
    } finally {
      setLoading(false);
    }
  }

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submitQuestion(input);
  }

  const isEmpty = messages.length === 0 && !loading;

  const renderSearchForm = (centered: boolean) => (
    <form
      onSubmit={handleFormSubmit}
      className={
        centered
          ? "mt-8 flex h-16 w-full max-w-[720px] items-center gap-3 rounded-[18px] border px-5 backdrop-blur-md"
          : "sticky bottom-4 z-20 mt-auto flex items-center gap-2 rounded-full border p-1.5 pl-4 backdrop-blur-md"
      }
      style={{
        backgroundColor: "color-mix(in srgb, var(--ink) 80%, var(--dusk-blue))",
        borderColor: "color-mix(in srgb, var(--starlight) 20%, transparent)",
      }}
    >
      <input
        type="text"
        value={input}
        disabled={loading}
        onChange={(event) => setInput(event.target.value)}
        placeholder="Ask KŌTAI anything about space…"
        aria-label="Ask KŌTAI anything about space"
        className={`font-sans min-w-0 flex-1 bg-transparent placeholder:opacity-65 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 ${
          centered ? "text-[18px]" : "text-[15px]"
        }`}
        style={{
          color: "var(--starlight)",
          outlineColor: "var(--twilight-lilac)",
        }}
      />
      <button
        type="submit"
        disabled={loading || !input.trim()}
        className="font-mono shrink-0 cursor-pointer rounded-full border px-5 py-2.5 text-[13px] font-medium tracking-[0.06em] uppercase transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2"
        style={{
          backgroundColor: "color-mix(in srgb, var(--twilight-lilac) 22%, var(--ink))",
          borderColor: "color-mix(in srgb, var(--twilight-lilac) 50%, transparent)",
          color: "var(--starlight)",
          outlineColor: "var(--twilight-lilac)",
        }}
      >
        Send
      </button>
    </form>
  );

  if (isEmpty) {
    return (
      <div className="mx-auto flex min-h-[calc(100dvh-4rem)] w-full max-w-[1360px] items-center justify-center px-5 pt-24 pb-12 md:px-6 lg:px-12">
        <div aria-live="polite" className="sr-only">
          {liveAnnouncement}
        </div>
        <div className="grid w-full grid-cols-1 items-center gap-8 lg:grid-cols-[260px_minmax(0,1fr)_260px] lg:gap-12">
          <SideArt
            src="/assets/astronaut.png"
            width={280}
            height={420}
            mask="radial"
            className="mx-auto max-h-[60vh] w-full max-w-[260px]"
          />

          <div className="flex flex-col items-center text-center">
            <header>
              <h1
                className="text-[clamp(32px,4vw,56px)] leading-tight tracking-[0.08em] uppercase"
                style={{
                  fontFamily: "var(--font-display), var(--font-geist-sans), sans-serif",
                  color: "var(--starlight)",
                }}
              >
                ASK KŌTAI
              </h1>
              <p
                className="font-sans mx-auto mt-4 max-w-[580px] text-[17px] leading-relaxed sm:text-[18px]"
                style={{ color: "color-mix(in srgb, var(--starlight) 85%, transparent)" }}
              >
                Space questions answered with live NASA and ISRO data. Every number
                verified.
              </p>
            </header>

            {renderSearchForm(true)}

            <motion.div
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
              className="mt-6 flex flex-wrap justify-center gap-3"
            >
              {STARTER_QUESTIONS.map((question) => (
                <button
                  key={question}
                  type="button"
                  onClick={() => void submitQuestion(question)}
                  className="font-sans inline-flex h-11 cursor-pointer items-center rounded-full border px-5 text-[15px] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2"
                  style={{
                    backgroundColor: "color-mix(in srgb, var(--ink) 55%, var(--dusk-blue))",
                    borderColor: "color-mix(in srgb, var(--starlight) 18%, transparent)",
                    color: "var(--starlight)",
                    outlineColor: "var(--twilight-lilac)",
                  }}
                >
                  {question}
                </button>
              ))}
            </motion.div>
          </div>

          <SideArt
            src="/assets/b2-bloom.png"
            width={260}
            height={260}
            mask="radial"
            className="mx-auto h-[260px] w-[260px]"
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className="mx-auto flex min-h-[calc(100svh-4rem)] w-full max-w-[1360px] flex-col px-5 pt-[var(--ask-nav-clearance)] pb-8 md:px-6 lg:px-12"
      style={{ "--ask-nav-clearance": NAV_CLEARANCE } as CSSProperties}
    >
      <div className="mx-auto flex w-full max-w-[820px] flex-1 flex-col">
        <header className="mb-8 text-center">
          <h1
            className="text-3xl tracking-[0.08em] uppercase sm:text-4xl"
            style={{
              fontFamily: "var(--font-display), var(--font-geist-sans), sans-serif",
              color: "var(--starlight)",
            }}
          >
            ASK KŌTAI
          </h1>
          <p
            className="font-sans mx-auto mt-3 max-w-[560px] text-[17px] leading-relaxed"
            style={{ color: "color-mix(in srgb, var(--starlight) 85%, transparent)" }}
          >
            Space questions answered with live NASA and ISRO data. Every number
            verified.
          </p>
        </header>

        <div aria-live="polite" className="sr-only">
          {liveAnnouncement}
        </div>

        <section className="flex flex-1 flex-col gap-4 pb-6">
          <div className="flex flex-col gap-4">
            {messages.map((message) =>
              message.role === "user" ? (
                <motion.div
                  key={message.id}
                  initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                  animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                  transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}
                  className="font-sans max-w-[85%] self-end rounded-2xl rounded-br-sm border px-4 py-2.5 text-[17px]"
                  style={{
                    backgroundColor: "color-mix(in srgb, var(--violet-dusk) 26%, var(--ink))",
                    borderColor: "color-mix(in srgb, var(--twilight-lilac) 35%, transparent)",
                    color: "var(--starlight)",
                  }}
                >
                  {message.text}
                </motion.div>
              ) : (
                <AnswerCard
                  key={message.id}
                  anchorId={`answer-${message.id}`}
                  response={message.response}
                  onSelectFollowUp={(q) => void submitQuestion(q)}
                  disabled={loading}
                />
              )
            )}

            {loading ? (
              <motion.div
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}
                className="font-mono flex flex-wrap items-center gap-2 self-start rounded-2xl border px-4 py-3 text-[13px] tracking-[0.06em]"
                style={{
                  backgroundColor: "color-mix(in srgb, var(--ink) 62%, var(--dusk-blue))",
                  borderColor: "color-mix(in srgb, var(--starlight) 14%, transparent)",
                }}
              >
                {AGENTS.map((agent, index) => {
                  const isActive = index === activeAgentIndex;
                  return (
                    <span key={agent} className="inline-flex items-center gap-2">
                      <span
                        className="transition-opacity duration-150"
                        style={{
                          color: isActive
                            ? "var(--twilight-lilac)"
                            : "color-mix(in srgb, var(--starlight) 70%, transparent)",
                        }}
                      >
                        {agent}
                      </span>
                      {index < AGENTS.length - 1 ? (
                        <span
                          aria-hidden="true"
                          style={{
                            color: "color-mix(in srgb, var(--starlight) 50%, transparent)",
                          }}
                        >
                          →
                        </span>
                      ) : null}
                    </span>
                  );
                })}
              </motion.div>
            ) : null}
          </div>
          <div ref={endRef} />
        </section>

        {renderSearchForm(false)}
      </div>
    </div>
  );
}
