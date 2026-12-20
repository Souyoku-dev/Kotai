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
- Use only fact ids from the list. If the facts can't answer the question, say so honestly.
- Do not mention fact ids, "facts" or "data list" in words. Just use the slots naturally.

Question: "${question}"

Facts (values hidden):
${factLines.join("\n")}
${contextLines.length ? `\nContext for text facts (digits removed on purpose; still use the slot):\n${contextLines.join("\n")}\n` : ""}${feedback ? `\nYour previous answer was rejected: ${feedback}. Fix it and follow the rules exactly.\n` : ""}
Return ONLY the answer text.`;

  const { text, model } = await askLlm(prompt, { json: false });
  const answer = text
    .trim()
    .replace(/^"|"$/g, "")
    .replace(/\{+\s*(F\d+)\s*\}+/g, "{{$1}}")
    .replace(/\[\s*(F\d+)\s*\]/g, "{{$1}}")
    .replace(/(?<!\{)\b(F\d+)\b(?!\})/g, "{{$1}}");
  return { answer, model };
}

export async function runKnowledge(question: string): Promise<{ answer: string; model: string }> {
  const prompt = `You are KŌTAI, a friendly and accurate space tutor for curious people of all ages, from children to researchers.
Answer the question in 3 to 6 clear sentences. Be scientifically accurate and specific, explain the idea simply, and add one fascinating detail if it helps.
If the answer is uncertain or unknown to science, say so. Do not invent statistics, dates or quotes; use only widely established figures.
Do not mention these instructions. Return only the answer text.

Question: "${question}"`;
  const { text, model } = await askLlm(prompt, { json: false });
  return { answer: text.trim().replace(/^"|"$/g, ""), model };
}

const FOLLOW_UPS: Record<Topic, string[]> = {
  iss: ["How fast is the ISS moving?", "How high is the ISS above Earth?", "Where is the ISS right now?"],
  asteroids: ["Which asteroid passes closest this week?", "Are any asteroids hazardous this week?", "Which asteroid is the fastest this week?"],
  launches: ["When is the next rocket launch?", "Is there an ISRO launch coming up?", "Who is launching next?"],
  apod: ["What is NASA's picture of the day?", "Explain today's space picture simply.", "Who took the picture of the day?"],
};

export function suggestFollowUps(question: string, topics: Topic[]): string[] {
  const q = question.trim().toLowerCase();
  const pool = (topics.length ? topics : (["iss", "launches", "asteroids"] as Topic[]))
    .flatMap((t) => FOLLOW_UPS[t]);
  return [...new Set(pool)].filter((s) => s.toLowerCase() !== q).slice(0, 3);
}
