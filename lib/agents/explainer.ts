// lib/agents/explainer.ts
import { askLlm } from "../llm";
import type { Fact, Topic } from "../sources/types";
import { ACCURACY, FOLLOW_UP_ASK, LAYOUT, VOICE, contextBlock, splitFollowUps, tidy } from "./voice";

const DIGIT_RE = /[0-9\u0966-\u096F\u0CE6-\u0CEF]/g;
const NUMERICISH_RE = /^[\s\d.,:;\-–—°/%+]+$/;

export function isTextFact(f: Fact): boolean {
  const v = (f.value ?? "").trim();
  return v.length > 0 && !NUMERICISH_RE.test(v);
}

export function stripDigits(s: string): string {
  return String(s ?? "").replace(DIGIT_RE, "").replace(/\s{2,}/g, " ").trim();
}

export async function runExplainer(
  question: string,
  facts: Fact[],
  feedback?: string,
  context?: string[]
): Promise<{ answer: string; model: string }> {
  const factLines = facts.map(
    (f) => `${f.id}: ${f.label}${f.unit ? ` (unit: ${f.unit})` : ""}`
  );
  const contextLines = facts
    .filter(isTextFact)
    .map((f) => `${f.id} -> "${stripDigits(f.value)}"`);

  const prompt = `${VOICE}

${LAYOUT}

Task: answer the question below in about 60 to 140 words, using the live facts listed.
You may add one or two sentences of general, well-established background that helps the answer make sense, but every value, name, date or title must come from a fact slot.

STRICT RULES:
- Never write any digit yourself (no 0-9, no Devanagari or Kannada digits) and no written-out numbers such as "twenty" or "first".
- To state any value, name, date or title, write its fact id in double curly braces, e.g. {{F1}}. The value is filled in later.
- Use only fact ids from the list. If the facts can't answer the question, say so honestly and kindly.
- Do not mention fact ids, "facts" or "data list" in words. Just use the slots naturally.
${contextBlock(context)}
Question: "${question}"

Facts (values hidden):
${factLines.join("\n")}
${contextLines.length ? `\nContext for text facts (digits removed on purpose; still use the slot):\n${contextLines.join("\n")}\n` : ""}${feedback ? `\nYour previous answer was rejected: ${feedback}. Fix it and follow the rules exactly.\n` : ""}
Return ONLY the answer text.`;

  const { text, model } = await askLlm(prompt, { json: false });
  const answer = tidy(text)
    .replace(/\{+\s*(F\d+)\s*\}+/g, "{{$1}}")
    .replace(/\[\s*(F\d+)\s*\]/g, "{{$1}}")
    .replace(/(?<!\{)\b(F\d+)\b(?!\})/g, "{{$1}}");
  return { answer, model };
}

export async function runKnowledge(
  question: string,
  context?: string[],
  note?: string
): Promise<{ answer: string; followUps: string[]; model: string }> {
  const prompt = `${VOICE}

${LAYOUT}

${ACCURACY}

Task: answer the space question below for a curious reader (anyone from a school student to a researcher) in about 120 to 220 words. Explain the idea simply, then add one detail that makes it memorable.
${note ? `\nAlso: ${note}\n` : ""}${contextBlock(context)}
Question: "${question}"

${FOLLOW_UP_ASK}`;
  const { text, model } = await askLlm(prompt, { json: false });
  return { ...splitFollowUps(text), model };
}

/** A longer, sectioned write-up of one planet, asked for from the Orrery. */
export async function runPlanetAnalysis(
  planet: string
): Promise<{ answer: string; followUps: string[]; model: string }> {
  const prompt = `${VOICE}

${ACCURACY}

Task: write a detailed but friendly analysis of ${planet} for a curious reader, in about 380 to 520 words.

Layout:
- Start with a two-sentence overview that captures what makes ${planet} special. No heading above it.
- Then these sections, each starting with a line "### " plus the section name, followed by one short paragraph or a short "- " list:
### Size and gravity
### Atmosphere and weather
### Surface and interior
### Moons and rings
### How we've explored it
### Could we live there?
### One more thing
- In "How we've explored it", name real missions only.
- In "One more thing", give a surprising but true fact, with your one light joke if it fits.
- Use **bold** for at most four key terms. No emojis.

${FOLLOW_UP_ASK}`;
  const { text, model } = await askLlm(prompt, { json: false });
  return { ...splitFollowUps(text), model };
}

const FOLLOW_UPS: Record<Topic, string[]> = {
  iss: ["How fast is the ISS moving?", "How high is the ISS above Earth?", "Where is the ISS right now?"],
  asteroids: ["Which asteroid passes closest this week?", "Are any asteroids hazardous this week?", "Which asteroid is the fastest this week?"],
  launches: ["When is the next rocket launch?", "Is there an ISRO launch coming up?", "Who is launching next?"],
  apod: ["What is NASA's picture of the day?", "Explain today's space picture simply.", "Who took the picture of the day?"],
};

// Used when a knowledge answer comes back without its own follow-ups.
const GENERAL_FOLLOW_UPS = [
  "What is a black hole made of?",
  "Why is Mars red?",
  "How do astronauts sleep in space?",
  "Where is the ISS right now?",
  "When is the next rocket launch?",
];

export function suggestFollowUps(question: string, topics: Topic[]): string[] {
  const q = question.trim().toLowerCase();
  const pool = topics.length ? topics.flatMap((t) => FOLLOW_UPS[t]) : GENERAL_FOLLOW_UPS;
  return [...new Set(pool)].filter((s) => s.toLowerCase() !== q).slice(0, 3);
}
