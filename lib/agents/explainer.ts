// lib/agents/explainer.ts
import { askLlm } from "../llm";
import type { Fact, Topic } from "../sources/types";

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
  feedback?: string
): Promise<{ answer: string; model: string }> {
  const factLines = facts.map(
    (f) => `${f.id}: ${f.label}${f.unit ? ` (unit: ${f.unit})` : ""}`
  );
  const contextLines = facts
    .filter(isTextFact)
    .map((f) => `${f.id} -> "${stripDigits(f.value)}"`);

  const prompt = `You are KŌTAI, a friendly space tutor for school students.
Answer the question in 2 to 4 short, simple sentences using ONLY the facts below.

STRICT RULES:
- Never write any digit yourself (no 0-9, no Devanagari or Kannada digits, no written-out numbers like "twenty").
- To state any value, name, date or title, write its fact id in double curly braces, e.g. {{F1}}. The value is filled in later.
- Use only fact ids from the list. If the
