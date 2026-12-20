// lib/agents/guide.ts
import { askLlm } from "../llm";
import type { Topic } from "../sources/types";

export interface GuideOutput {
  topics: Topic[];
  inScope: boolean;
}

const ALL: Topic[] = ["iss", "asteroids", "launches", "apod"];

function keywordGuess(q: string): GuideOutput {
  const s = q.toLowerCase();
  const t: Topic[] = [];
  if (/\biss\b|space station/.test(s)) t.push("iss");
  if (/asteroid|neo\b|near[- ]earth|meteor/.test(s)) t.push("asteroids");
  if (/launch|rocket|isro|spacex|lift ?off/.test(s)) t.push("launches");
  if (/picture|apod|image of the day|photo of the day/.test(s)) t.push("apod");
  return { topics: t, inScope: t.length > 0 };
}

export async function runGuide(question: string): Promise<GuideOutput> {
  const prompt = `Classify this space question for a student app.
Allowed topics: "iss" (International Space Station position/speed/altitude),
"asteroids" (near-Earth asteroids this week), "launches" (upcoming rocket
launches, including ISRO), "apod" (NASA astronomy picture of the day).
Pick one or more topics that are needed to answer it. If none fit, inScope is false.
Question: "${question}"
Reply ONLY with JSON: {"topics":["..."],"inScope":true}`;

  try {
    const { text } = await askLlm(prompt, { json: true });
    const raw = JSON.parse(text.replace(/^```(json)?|```$/g, "").trim());
    const topics = (Array.isArray(raw?.topics) ? raw.topics : [])
      .map((x: unknown) => String(x).toLowerCase())
      .filter((x: string): x is Topic => (ALL as string[]).includes(x));
    const unique = [...new Set(topics)] as Topic[];
    const inScope = Boolean(raw?.inScope) && unique.length > 0;
    if (!inScope) {
      const kw = keywordGuess(question);
      return kw.inScope ? kw : { topics: [], inScope: false };
    }
    return { topics: unique, inScope: true };
  } catch {
    return keywordGuess(question);
  }
}
