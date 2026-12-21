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
  const space = /space|planet|star|galax|universe|moon|lunar|sun\b|solar|orbit|astronaut|cosmonaut|rocket|nasa|isro|esa\b|jaxa|spacex|black hole|nebula|comet|meteor|mars|jupiter|saturn|venus|mercury|neptune|uranus|pluto|earth|telescope|hubble|webb|jwst|cosmos|cosmic|gravity|light.?year|alien|exoplanet|satellite|eclipse|asteroid|iss\b|big bang|dark matter|dark energy|quasar|pulsar|supernova|aurora|constellation|zodiacal|climate|ozone|astronom|astrophys|cosmolog|chandrayaan|gaganyaan|artemis|apollo/.test(s);
  return { topics: t, inScope: t.length > 0 || space };
}

export async function runGuide(question: string): Promise<GuideOutput> {
  const prompt = `Classify this space question for a student app.
Allowed topics: "iss" (International Space Station position/speed/altitude),
"asteroids" (near-Earth asteroids this week), "launches" (upcoming rocket
launches, including ISRO), "apod" (NASA astronomy picture of the day).
Pick the topics whose LIVE data is needed to answer it (zero or more). Pick none when the question is general knowledge.
inScope is true for ANY question touching space in any way: astronomy, astrophysics, cosmology, planets, moons, stars, galaxies, black holes, the Sun, the sky at night, eclipses, rockets, spaceflight, astronauts, space agencies and their history, satellites, Earth and its climate as seen from space, life beyond Earth, space careers, and the real science behind space in films or books. When in doubt, it is in scope.
inScope is false only if the question has nothing to do with space at all.
Question: "${question}"
Reply ONLY with JSON: {"topics":["..."],"inScope":true}`;

  try {
    const { text } = await askLlm(prompt, { json: true });
    const raw = JSON.parse(text.replace(/^```(json)?|```$/g, "").trim());
    const topics = (Array.isArray(raw?.topics) ? raw.topics : [])
      .map((x: unknown) => String(x).toLowerCase())
      .filter((x: string): x is Topic => (ALL as string[]).includes(x));
    const unique = [...new Set(topics)] as Topic[];
    const inScope = Boolean(raw?.inScope) || unique.length > 0;
    if (!inScope) {
      const kw = keywordGuess(question);
      return kw.inScope ? kw : { topics: [], inScope: false };
    }
    return { topics: unique, inScope: true };
  } catch {
    return keywordGuess(question);
  }
}
