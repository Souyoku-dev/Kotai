
import { NextRequest, NextResponse } from "next/server";
import { runGuide } from "@/lib/agents/guide";
import { runFetcher } from "@/lib/agents/fetcher";
import { runExplainer, runKnowledge, suggestFollowUps } from "@/lib/agents/explainer";
import { checkAnswer, templateAnswer } from "@/lib/agents/checker";
import { buildCharts, type Chart } from "@/lib/agents/charter";
import type { Fact, Series } from "@/lib/sources/types";
import type { Step, AskResponse } from "@/lib/mock/ask";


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

    const steps: Step[] = [];
    let model = "unknown";
    let facts: Fact[] = [];
    let series: Series[] = [];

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

    if (guide.inScope && guide.topics.length === 0) {
      const kStart = Date.now();
      const k = await runKnowledge(question);
      model = k.model;
      steps.push({
        agent: "Explainer",
        status: "done",
        note: "Answered from space knowledge (no live figures involved).",
        ms: Date.now() - kStart,
      });
      const response: AskResponse = {
        answer: k.answer,
        facts: [],
        steps,
        verified: false,
        followUps,
        model,
      };
      return NextResponse.json(response);
    }

    if (!guide.inScope) {
      const response: AskResponse = {
        answer:
          "KŌTAI is all about space. Ask me anything about planets, stars, rockets, astronauts, the ISS or the universe.",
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
      const response: AskResponse = {
        answer: templateAnswer([]),
        facts: [],
        steps,
        verified: false,
        followUps,
        model,
      };

      return NextResponse.json(response);
    }

    const explain = async (feedback?: string) => {
      const start = Date.now();
      const result = await runExplainer(question, facts, feedback);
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

    let answer = await explain();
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

    if (!check.ok) {
      answer = await explain(check.reason);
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
