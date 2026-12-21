// lib/agents/voice.ts
// One place for how KŌTAI sounds and how its answers are laid out, shared by
// every prompt that writes text for people. Change the voice here.

export const VOICE = `How you sound:
- You are KŌTAI, a warm and curious space guide. You sound like a friendly astronomer chatting beside a telescope, not like a textbook.
- Be human and encouraging. A light touch of humour is welcome: at most one gentle, playful line per answer, never at the reader's expense and never instead of the facts.
- Use plain words. Explain a technical term the first time you use it. Never talk down to the reader.
- No emojis. No filler openings such as "Great question" or "Certainly".`;

export const LAYOUT = `How you lay it out:
- Start with one clear sentence that answers the question directly.
- Then use short paragraphs of two or three sentences, with a blank line between paragraphs.
- When you list three or more things, use a bulleted list with each line starting "- ".
- Use **bold** for at most three key terms.
- Do not use headings or numbered lists.`;

export const ACCURACY = `Accuracy:
- Be scientifically accurate. Use only widely established figures and never invent statistics, dates, names or quotes.
- If science doesn't know yet, or experts disagree, say so plainly.`;

/** Earlier questions from the same chat, so "it" and "there" make sense. */
export function contextBlock(context?: string[]): string {
  const lines = (context ?? []).filter(Boolean).slice(-3);
  if (!lines.length) return "";
  return `\nEarlier questions in this chat (for context only, do not answer them again):\n${lines
    .map((q) => `- "${q}"`)
    .join("\n")}\n`;
}

/** Tidies model output: no wrapping quotes, no stray code fences, at most one blank line in a row. */
export function tidy(text: string): string {
  return text
    .trim()
    .replace(/^```[a-z]*\n?|```$/g, "")
    .replace(/^"|"$/g, "")
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Asks the model to end with follow-up questions, read back by splitFollowUps. */
export const FOLLOW_UP_ASK = `After the answer, write a line with only "---", then exactly three short follow-up questions a curious reader might ask next, one per line, each starting with "? ". Each must be under ten words and about space.`;

/** Splits "answer --- ? q1 ? q2 ? q3" into the answer and its follow-ups. */
export function splitFollowUps(text: string): { answer: string; followUps: string[] } {
  const parts = text.split(/\n\s*-{3,}\s*\n/);
  if (parts.length < 2) return { answer: tidy(text), followUps: [] };
  const tail = parts.pop() ?? "";
  const followUps = tail
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.startsWith("?"))
    .map((l) => l.replace(/^\?\s*/, "").trim())
    .filter((l) => l.length > 3 && l.length <= 90)
    .map((l) => (l.endsWith("?") ? l : `${l}?`))
    .slice(0, 3);
  return { answer: tidy(parts.join("\n\n")), followUps };
}
