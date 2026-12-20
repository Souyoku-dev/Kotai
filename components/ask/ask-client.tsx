"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
} from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowUp, BadgeCheck, CircleAlert } from "lucide-react";
import {
  STARTER_QUESTIONS,
  mockAsk,
  type AskResponse,
  type Fact,
  type Step,
} from "@/lib/mock/ask";
import { FactChip } from "@/components/ask/fact-chip";
import { AnswerCharts } from "@/components/ask/answer-charts";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { CosmicButton } from "@/components/ui/cosmic-button";

const AGENTS: Step["agent"][] = ["Guide", "Fetcher", "Explainer", "Checker"];

// Four starter questions for the empty state (one per live data source).
const SUGGESTED = [
  STARTER_QUESTIONS[0],
  STARTER_QUESTIONS[1],
  STARTER_QUESTIONS[3],
  STARTER_QUESTIONS[4],
] as const;

// Space kept clear above and below the conversation. The fixed navbar ends
// 80px from the top (top-5 + 60px pill); the sticky chat box is about 64px tall
// and sits 16px above the bottom edge. Each gets extra breathing room.
const NAV_CLEARANCE = "112px";
const CHAT_CLEARANCE = "112px";

const FOCUS_RING =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--twilight-lilac)]";

const MUTED = "text-[color-mix(in_srgb,var(--starlight)_72%,transparent)]";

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

function StepList({ steps }: { steps: Step[] }) {
  return (
    <ol className="flex flex-col gap-2">
      {steps.map((step, idx) => {
        const isRejected = step.status === "rejected";
        const accent = isRejected
          ? "text-[var(--horizon-pink)]"
          : step.status === "retry"
            ? "text-[var(--twilight-lilac)]"
            : "text-[var(--starlight)]";

        return (
          <li
            key={`${step.agent}-${step.status}-${idx}`}
            className={`rounded-xl border px-3 py-2.5 ${
              isRejected
                ? "border-[color-mix(in_srgb,var(--horizon-pink)_45%,transparent)]"
                : "border-[var(--glass-border)]"
            } bg-[color-mix(in_srgb,var(--ink)_55%,transparent)]`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={`font-mono text-[12px] font-medium ${accent}`}>
                {step.agent} · {step.status}
              </span>
              <span className="font-mono text-[11px] text-[color-mix(in_srgb,var(--starlight)_60%,transparent)]">
                {step.ms} ms
              </span>
            </div>
            <p
              className={`mt-1 font-sans text-[14px] leading-snug ${
                isRejected ? "text-[var(--horizon-pink)]" : MUTED
              }`}
            >
              {step.note}
            </p>
          </li>
        );
      })}
    </ol>
  );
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
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      id={anchorId}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className="w-full self-start"
    >
      <Card className="gap-0 rounded-2xl rounded-tl-md border-[var(--glass-border)] bg-[var(--glass-bg-strong)] py-0 backdrop-blur-[18px]">
        <div className="flex items-center justify-between gap-3 px-6 pt-5 max-md:px-4 max-md:pt-4">
          <span className="font-mono text-[12px] tracking-[0.18em] text-[var(--twilight-lilac)] uppercase">
            KŌTAI
          </span>
          {response.verified ? (
            <Badge
              variant="outline"
              className="border-[color-mix(in_srgb,var(--verified)_50%,transparent)] bg-[color-mix(in_srgb,var(--verified)_12%,transparent)] font-mono text-[11px] tracking-[0.06em] text-[var(--verified)]"
            >
              <BadgeCheck aria-hidden="true" />
              Every number verified
            </Badge>
          ) : (
            <Badge
              variant="outline"
              className="border-[color-mix(in_srgb,var(--warning)_50%,transparent)] bg-[color-mix(in_srgb,var(--warning)_12%,transparent)] font-mono text-[11px] tracking-[0.06em] text-[var(--warning)]"
            >
              <CircleAlert aria-hidden="true" />
              Not verified
            </Badge>
          )}
        </div>

        <div className="px-6 pt-3 max-md:px-4">
          <p className="font-sans text-[16px] leading-relaxed text-[var(--starlight)]">
            {renderAnswerWithFacts(response.answer, response.facts)}
          </p>

          <AnswerCharts charts={response.charts} />

          {response.followUps.length > 0 ? (
            <div className="mt-5 flex flex-wrap gap-2">
              {response.followUps.map((question) => (
                <button
                  key={question}
                  type="button"
                  disabled={disabled}
                  onClick={() => onSelectFollowUp(question)}
                  className={`cursor-pointer rounded-full border border-[color-mix(in_srgb,var(--starlight)_18%,transparent)] bg-[color-mix(in_srgb,var(--violet-dusk)_14%,transparent)] px-3.5 py-1.5 font-sans text-[13px] text-[var(--starlight)] transition-colors duration-150 hover:border-[var(--glass-border-hover)] disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none ${FOCUS_RING}`}
                >
                  {question}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <Separator className="mt-5 bg-[var(--glass-border)]" />

        <Accordion className="px-6 max-md:px-4">
          <AccordionItem value="steps" className="border-b-0">
            <AccordionTrigger
              className={`font-mono text-[12px] tracking-[0.08em] text-[color-mix(in_srgb,var(--starlight)_80%,transparent)] uppercase hover:text-[var(--starlight)] ${FOCUS_RING}`}
            >
              How this was checked ({response.steps.length} steps)
            </AccordionTrigger>
            <AccordionContent>
              <StepList steps={response.steps} />
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </Card>
    </motion.div>
  );
}

function TypingIndicator({ agent }: { agent: Step["agent"] }) {
  return (
    <div className="glass inline-flex items-center gap-3 self-start rounded-2xl rounded-tl-md px-4 py-3">
      <span aria-hidden="true" className="flex items-center gap-1">
        {[0, 1, 2].map((dot) => (
          <span
            key={dot}
            className="typing-dot size-1.5 rounded-full bg-[var(--twilight-lilac)]"
            style={{ animationDelay: `${dot * 0.15}s` }}
          />
        ))}
      </span>
      <span className={`font-mono text-[12px] tracking-[0.06em] ${MUTED}`}>
        {agent} is working…
      </span>
    </div>
  );
}

export function AskClient() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeAgentIndex, setActiveAgentIndex] = useState(0);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const idCounter = useRef(0);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!loading) return;

    const interval = setInterval(() => {
      setActiveAgentIndex((prev) => (prev + 1) % AGENTS.length);
    }, 900);

    return () => clearInterval(interval);
  }, [loading]);

  // A link like /ask?q=… (from Explore) fills in the question box; it is not
  // sent until the person presses send.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q")?.trim();
    if (!q) return;
    const frame = requestAnimationFrame(() => {
      setInput(q.slice(0, 300));
      inputRef.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  // Give focus back to the chat box once an answer arrives.
  useEffect(() => {
    if (!loading && messages.length > 0) inputRef.current?.focus();
  }, [loading, messages.length]);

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
    if (messages.length === 0) return;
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
  const canSend = !loading && input.trim().length > 0;

  return (
    <div
      className="mx-auto flex min-h-[100svh] w-full max-w-3xl flex-col px-6 pt-[var(--ask-nav-clearance)] pb-6 max-md:px-3"
      style={{ "--ask-nav-clearance": NAV_CLEARANCE } as CSSProperties}
    >
      <div aria-live="polite" className="sr-only">
        {liveAnnouncement}
      </div>

      {isEmpty ? (
        <motion.section
          aria-labelledby="ask-heading"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="glass my-auto flex flex-col items-center rounded-3xl px-10 py-12 text-center max-md:px-5 max-md:py-8"
        >
          <p className="font-mono text-[12px] tracking-[0.2em] text-[var(--twilight-lilac)] uppercase">
            Ask KŌTAI
          </p>
          <h1
            id="ask-heading"
            className="mt-3 text-[clamp(28px,3.6vw,44px)] leading-tight tracking-[0.08em] uppercase"
          >
            What do you want to know?
          </h1>
          <p className={`mx-auto mt-4 max-w-[520px] font-sans text-[17px] leading-relaxed ${MUTED}`}>
            Space questions answered with live NASA and ISRO data. Every number
            verified.
          </p>

          <ul className="mt-8 grid w-full grid-cols-2 gap-3 max-sm:grid-cols-1">
            {SUGGESTED.map((question) => (
              <li key={question}>
                <button
                  type="button"
                  onClick={() => void submitQuestion(question)}
                  className={`flex h-full min-h-12 w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-[var(--glass-border)] bg-[color-mix(in_srgb,var(--ink)_45%,transparent)] px-4 py-3 text-left font-sans text-[15px] text-[var(--starlight)] transition-colors duration-150 hover:border-[var(--glass-border-hover)] hover:bg-[color-mix(in_srgb,var(--violet-dusk)_16%,transparent)] motion-reduce:transition-none ${FOCUS_RING}`}
                >
                  {question}
                  <span aria-hidden="true" className="text-[var(--twilight-lilac)]">
                    →
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </motion.section>
      ) : (
        <section aria-label="Conversation" className="flex flex-col gap-6 pt-2 pb-8">
          {messages.map((message) =>
            message.role === "user" ? (
              <motion.div
                key={message.id}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16 }}
                className="max-w-[85%] self-end rounded-2xl rounded-br-md border border-[color-mix(in_srgb,var(--twilight-lilac)_35%,transparent)] bg-[color-mix(in_srgb,var(--violet-dusk)_30%,var(--ink))] px-4 py-3 font-sans text-[16px] text-[var(--starlight)]"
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

          {loading ? <TypingIndicator agent={AGENTS[activeAgentIndex]} /> : null}
          <div ref={endRef} />
        </section>
      )}

      <form
        onSubmit={handleFormSubmit}
        aria-busy={loading}
        className="glass-strong sticky bottom-4 z-20 mt-auto flex w-full items-center gap-2 rounded-2xl p-2 pl-5 shadow-[0_12px_40px_color-mix(in_srgb,var(--ink)_45%,transparent)] focus-within:ring-2 focus-within:ring-[var(--glass-border-hover)] max-md:bottom-3 max-md:pl-4"
      >
        <input
          ref={inputRef}
          type="text"
          value={input}
          disabled={loading}
          enterKeyHint="send"
          onChange={(event) => setInput(event.target.value)}
          placeholder={loading ? "KŌTAI is checking the data…" : "Ask KŌTAI anything about space…"}
          aria-label="Ask KŌTAI anything about space"
          className="min-w-0 flex-1 bg-transparent py-2 font-sans text-[16px] text-[var(--starlight)] outline-none placeholder:text-[color-mix(in_srgb,var(--starlight)_55%,transparent)] disabled:opacity-60"
        />
        <CosmicButton type="submit" disabled={!canSend} ariaLabel="Send question" className="shrink-0">
          <ArrowUp aria-hidden="true" className="size-4" />
          <span className="max-sm:hidden">Send</span>
        </CosmicButton>
      </form>
    </div>
  );
}
