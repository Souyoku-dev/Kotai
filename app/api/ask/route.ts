
import { NextRequest, NextResponse } from "next/server";
import { runGuide } from "@/lib/agents/guide";
import { runFetcher } from "@/lib/agents/fetcher";
import { runExplainer, runKnowledge, runPlanetAnalysis, suggestFollowUps } from "@/lib/agents/explainer";
import { checkAnswer, templateAnswer } from "@/lib/agents/checker";
import { buildCharts, type Chart } from "@/lib/agents/charter";
import type { Fact, Series } from "@/lib/sources/types";
import type { Step, AskResponse } from "@/lib/mock/ask";

// Planets the Orrery can send here for a full analysis.
const PLANETS = ["Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];

// Said when no language model can be reached, so the page never shows an error.
const OFFLINE_ANSWER =
  "My line to the stars is a little crackly right now, so I can't write a proper answer this second.\n\nGive it a minute and ask again. The live data questions, like where the ISS is or the next launch, usually still work.";

/** Earlier questions from the same chat, trimmed and capped. */
function readContext(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((q): q is string => typeof q === "string")
    .map((q) => q.trim().slice(0, 300))
    .filter(Boolean)
    .slice(-3);
}


const rateLimits = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (rateLimits.get(ip) ?? []).filter(
    (time) => now - time < 60_000
  );

  if (recent.length >= 10) {
    rateLimits.set(ip, recent);
    return true;
  }

  recent.push(now);
  rateLimits.set(ip, recent);
  return false;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const question = body?.question;

    if (
      typeof question !== "string" ||
      question.trim().length < 1 ||
      question.length > 300
    ) {
      return NextResponse.json(
        { error: "Question must be between 1 and 300 characters." },
        { status: 400 }
      );
    }

    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
      || "unknown";

    if (isRateLimited(ip)) {
      return NextResponse.json(
        { error: "Rate limit exceeded. Try again later." },
        { status: 429 }
      );
    }

    const context = readContext(body?.context);
    const steps: Step[] = [];
    let model = "unknown";
    let facts: Fact[] = [];
    let series: Series[] = [];

    // From the Orrery: a sectioned analysis of one planet.
    const planet = typeof body?.planet === "string" ? PLANETS.find((p) => p === body.planet) : undefined;
    if (planet) {
      const start = Date.now();
      let answer = OFFLINE_ANSWER;
      let followUps = [`How big is ${planet} compared with Earth?`, `What is the weather like on ${planet}?`, "Which planet has the most moons?"];
      let wrote = false;
      try {
        const k = await runPlanetAnalysis(planet);
        answer = k.answer;
        model = k.model;
        wrote = true;
        if (k.followUps.length) followUps = k.followUps;
      } catch {
        /* keep the offline answer */
      }
      steps.push({
        agent: "Explainer",
        status: wrote ? "done" : "rejected",
        note: wrote
          ? `Wrote a full analysis of ${planet} from space knowledge.`
          : "Could not reach a language model, so there is no write-up this time.",
        ms: Date.now() - start,
      });
      const response: AskResponse = { answer, facts: [], steps, verified: false, followUps, model, planet };
      return NextResponse.json(response);
    }

    const guideStart = Date.now();
    const guide = await runGuide(question);

    steps.push({
      agent: "Guide",
      status: "done",
      note: guide.inScope
        ? guide.topics.length
          ? `Selected live-data topics: ${guide.topics.join(", ")}.`
          : "Space knowledge question; no live data needed."
        : "Question is not about space.",
      ms: Date.now() - guideStart,
    });

    const followUps = suggestFollowUps(question, guide.topics);

    // A knowledge answer: used for general questions, and when live feeds are down.
    const knowledge = async (note?: string): Promise<AskResponse> => {
      const kStart = Date.now();
      let answer = OFFLINE_ANSWER;
      let ups = followUps;
      try {
        const k = await runKnowledge(question, context, note);
        answer = k.answer;
        model = k.model;
        if (k.followUps.length) ups = k.followUps;
      } catch {
        /* keep the offline answer */
      }
      steps.push({
        agent: "Explainer",
        status: "done",
        note: note
          ? "Live feeds were unavailable, so this was answered from space knowledge."
          : "Answered from space knowledge (no live figures involved).",
        ms: Date.now() - kStart,
      });
      return { answer, facts: [], steps, verified: false, followUps: ups, model };
    };

    if (guide.inScope && guide.topics.length === 0) {
      return NextResponse.json(await knowledge());
    }

    if (!guide.inScope) {
      const response: AskResponse = {
        answer:
          "I'm strictly a space nerd, so that one's outside my orbit.\n\nAsk me about planets, stars, black holes, rockets, astronauts, the ISS, or how Earth looks from up there, and I'm all yours.",
        facts: [],
        steps,
        verified: true,
        followUps,
        model,
      };

      return NextResponse.json(response);
    }

    const fetchStart = Date.now();
    const fetched = await runFetcher(guide.topics);
    facts = fetched.facts;
    series = fetched.series;

    steps.push({
      agent: "Fetcher",
      status: "done",
      note: `Retrieved ${facts.length} facts. Failed sources: ${
        fetched.failedSources.length
          ? fetched.failedSources.join(", ")
          : "none"
      }.`,
      ms: Date.now() - fetchStart,
    });

    if (facts.length === 0) {
      return NextResponse.json(
        await knowledge(
          "the live data feeds for this question could not be reached just now. Say so briefly and kindly in one sentence, without giving any current figures, then answer what you can from general knowledge."
        )
      );
    }

    const explain = async (feedback?: string) => {
      const start = Date.now();
      const result = await runExplainer(question, facts, feedback, context);
      model = result.model;

      steps.push({
        agent: "Explainer",
        status: feedback ? "retry" : "done",
        note: feedback
          ? "Retried answer using checker feedback."
          : "Generated student-friendly answer.",
        ms: Date.now() - start,
      });

      return result.answer;
    };

    let answer: string;
    try {
      answer = await explain();
    } catch {
      answer = "";
    }
    let checkStart = Date.now();
    let check = checkAnswer(answer, facts);

    steps.push({
      agent: "Checker",
      status: check.ok ? "done" : "rejected",
      note: check.ok
        ? "Answer passed verification."
        : check.reason,
      ms: Date.now() - checkStart,
    });

    if (!check.ok && answer) {
      answer = await explain(check.reason).catch(() => "");
      checkStart = Date.now();
      check = checkAnswer(answer, facts);

      steps.push({
        agent: "Checker",
        status: check.ok ? "done" : "rejected",
        note: check.ok
          ? "Retry passed verification."
          : check.reason,
        ms: Date.now() - checkStart,
      });
    }

    const verified = check.ok;

    if (!verified) {
      answer = templateAnswer(facts);
    }

    // Charter runs only after the Checker passes, and only on fetched facts.
    let charts: Chart[] = [];
    if (verified) {
      const chartStart = Date.now();
      charts = buildCharts(question, guide.topics, facts, series);
      steps.push({
        agent: "Charter",
        status: "done",
        note: `Built ${charts.length} chart${charts.length === 1 ? "" : "s"} from verified facts`,
        ms: Date.now() - chartStart,
      });
    }

    const response: AskResponse = {
      answer,
      facts,
      steps,
      verified,
      followUps,
      model,
      charts,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("Ask API error:", error);

    return NextResponse.json(
      { error: "Internal server error." },
      { status: 500 }
    );
  }
}
