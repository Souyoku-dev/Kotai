// lib/agents/checker.ts
import type { Fact } from "../sources/types";

export const DIGIT_RE = /[0-9\u0966-\u096F\u0CE6-\u0CEF]/;
const SLOT_RE = /\{\{\s*(F\d+)\s*\}\}/g;

export type CheckResult = { ok: true } | { ok: false; reason: string };

export function checkAnswer(answer: string, facts: Fact[]): CheckResult {
  const text = String(answer ?? "").trim();
  if (!text) return { ok: false, reason: "empty answer" };

  const ids = new Set(facts.map((f) => f.id));
  const used = [...text.matchAll(SLOT_RE)].map((m) => m[1]);

  for (const id of used) {
    if (!ids.has(id)) return { ok: false, reason: `unknown slot ${id}` };
  }

  const outside = text.replace(SLOT_RE, "");
  const m = outside.match(DIGIT_RE);
  if (m && m.index !== undefined) {
    const i = m.index;
    const snippet = outside.slice(Math.max(0, i - 15), i + 15).trim();
    return { ok: false, reason: `digit outside slot: "${snippet}"` };
  }

  if (facts.length > 0 && used.length === 0) {
    return { ok: false, reason: "no facts referenced" };
  }
  return { ok: true };
}

export function templateAnswer(facts: Fact[]): string {
  if (facts.length === 0) {
    return "I couldn't reach the data sources right now. Please try again in a minute.";
  }
  const parts = facts.slice(0, 4).map((f) => `${f.label}: {{${f.id}}}`);
  return `Here's what the live data shows: ${parts.join("; ")}.`;
}
