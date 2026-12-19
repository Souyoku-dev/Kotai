export type AgentId =
  | "guide"
  | "fetcher"
  | "analyst"
  | "charter"
  | "explainer"
  | "checker"
  | "quizzer";

export type AgentStatus = "queued" | "running" | "done" | "failed" | "retrying";

export interface AgentDefinition {
  id: AgentId;
  name: string;
  role: string;
  colorVar: string;
  /** X coordinate inside the 780x340 SVG map viewBox */
  x: number;
  /** Y coordinate inside the 780x340 SVG map viewBox */
  y: number;
}

export interface EdgeDefinition {
  id: string;
  from: AgentId;
  to: AgentId;
  path: string;
  isRetryLoop?: boolean;
}

export interface ChatMessage {
  id: string;
  atMs: number;
  from: AgentId;
  to: AgentId | "user";
  text: string;
  isRejection?: boolean;
  isVerified?: boolean;
}

export interface HandoffPulse {
  id: string;
  edgeId: string;
  startMs: number;
  durationMs: number;
  colorVar: string;
}

export interface TimelineSpan {
  agentId: AgentId;
  startMs: number;
  endMs: number;
  outcome: "normal" | "failed" | "retry";
}

export interface FactRecord {
  id: string;
  value: string;
  label: string;
  sourceRow: string;
}

export interface ResultSegment {
  text: string;
  factId?: string;
}

export type RunEvent =
  | {
      atMs: number;
      type: "status";
      agentId: AgentId;
      status: AgentStatus;
    }
  | {
      atMs: number;
      type: "message";
      message: ChatMessage;
    }
  | {
      atMs: number;
      type: "handoff";
      pulse: HandoffPulse;
    }
  | {
      atMs: number;
      type: "result";
      draft: "draft1" | "final";
    }
  | {
      atMs: number;
      type: "verify";
      verified: boolean;
    };

export const REQUEST_TEXT = "Is Mysuru getting hotter since 1940?";
export const TOTAL_DURATION_MS = 12000;

export const AGENTS: readonly AgentDefinition[] = [
  {
    id: "guide",
    name: "Guide",
    role: "Intent & plan",
    colorVar: "var(--twilight-lilac)",
    x: 82,
    y: 162,
  },
  {
    id: "fetcher",
    name: "Fetcher",
    role: "Open-Meteo",
    colorVar: "var(--dusk-blue)",
    x: 204,
    y: 162,
  },
  {
    id: "analyst",
    name: "Analyst",
    role: "Stats & facts",
    colorVar: "var(--violet-dusk)",
    x: 326,
    y: 162,
  },
  {
    id: "charter",
    name: "Charter",
    role: "Visual spec",
    colorVar: "var(--twilight-lilac)",
    x: 458,
    y: 86,
  },
  {
    id: "explainer",
    name: "Explainer",
    role: "Fact slots",
    colorVar: "var(--last-light)",
    x: 458,
    y: 222,
  },
  {
    id: "checker",
    name: "Checker",
    role: "Numeric audit",
    colorVar: "var(--horizon-pink)",
    x: 590,
    y: 222,
  },
  {
    id: "quizzer",
    name: "Quizzer",
    role: "3 questions",
    colorVar: "var(--twilight-lilac)",
    x: 702,
    y: 152,
  },
] as const;

export const AGENT_BY_ID: Record<AgentId, AgentDefinition> = AGENTS.reduce(
  (acc, agent) => {
    acc[agent.id] = agent;
    return acc;
  },
  {} as Record<AgentId, AgentDefinition>
);

export const EDGES: readonly EdgeDefinition[] = [
  {
    id: "guide-fetcher",
    from: "guide",
    to: "fetcher",
    path: "M 110 162 L 176 162",
  },
  {
    id: "fetcher-analyst",
    from: "fetcher",
    to: "analyst",
    path: "M 232 162 L 298 162",
  },
  {
    id: "analyst-charter",
    from: "analyst",
    to: "charter",
    path: "M 350 148 C 392 120, 404 92, 430 88",
  },
  {
    id: "analyst-explainer",
    from: "analyst",
    to: "explainer",
    path: "M 350 176 C 392 204, 404 218, 430 222",
  },
  {
    id: "charter-quizzer",
    from: "charter",
    to: "quizzer",
    path: "M 486 86 C 578 86, 636 108, 678 136",
  },
  {
    id: "explainer-checker",
    from: "explainer",
    to: "checker",
    path: "M 486 222 L 562 222",
  },
  {
    id: "checker-explainer-retry",
    from: "checker",
    to: "explainer",
    path: "M 590 290 C 562 326, 486 326, 458 290",
    isRetryLoop: true,
  },
  {
    id: "checker-quizzer",
    from: "checker",
    to: "quizzer",
    path: "M 614 208 C 646 188, 658 176, 678 164",
  },
] as const;

export const EDGE_BY_ID: Record<string, EdgeDefinition> = EDGES.reduce(
  (acc, edge) => {
    acc[edge.id] = edge;
    return acc;
  },
  {} as Record<string, EdgeDefinition>
);

export const TIMELINE_SPANS: readonly TimelineSpan[] = [
  { agentId: "guide", startMs: 0, endMs: 1100, outcome: "normal" },
  { agentId: "fetcher", startMs: 1300, endMs: 2900, outcome: "normal" },
  { agentId: "analyst", startMs: 3100, endMs: 4900, outcome: "normal" },
  { agentId: "charter", startMs: 5100, endMs: 6250, outcome: "normal" },
  { agentId: "explainer", startMs: 5100, endMs: 6600, outcome: "normal" },
  { agentId: "checker", startMs: 6800, endMs: 7800, outcome: "failed" },
  { agentId: "explainer", startMs: 8050, endMs: 9100, outcome: "retry" },
  { agentId: "checker", startMs: 9300, endMs: 10200, outcome: "normal" },
  { agentId: "quizzer", startMs: 10400, endMs: 11600, outcome: "normal" },
] as const;

export const FACTS: Record<string, FactRecord> = {
  F1: {
    id: "F1",
    value: "2024",
    label: "Hottest calendar year on record in Mysuru",
    sourceRow: "open_meteo_mysuru_daily.csv • agg_year=2024 • n=366",
  },
  F2: {
    id: "F2",
    value: "34.8°C",
    label: "Mean daily max temperature during 2024",
    sourceRow: "open_meteo_mysuru_daily.csv • mean(temperature_2m_max) • 2024",
  },
  F3: {
    id: "F3",
    value: "30.9°C",
    label: "Baseline mean daily max (1940–1969)",
    sourceRow: "open_meteo_mysuru_daily.csv • rows 1–10,958 • baseline_30y",
  },
  F4: {
    id: "F4",
    value: "+1.4°C",
    label: "Net warming comparing 2016–2025 vs 1940–1969",
    sourceRow: "analyst_summary.json • delta_decadal_mean • p<0.001",
  },
  F5: {
    id: "F5",
    value: "+0.17°C/decade",
    label: "Linear ordinary-least-squares warming trend",
    sourceRow: "analyst_summary.json • ols_slope • r2=0.64 • 1940–2025",
  },
  F6: {
    id: "F6",
    value: "8 of 10",
    label: "Hottest years on record occurred after 2010",
    sourceRow: "open_meteo_mysuru_daily.csv • top10_years_rank",
  },
  F7: {
    id: "F7",
    value: "41.2°C",
    label: "Peak single-day max temperature recorded in 2024",
    sourceRow: "open_meteo_mysuru_daily.csv • row 30,809 • 2024-04-28",
  },
};

export const RESULT_SEGMENTS: readonly ResultSegment[] = [
  { text: "Yes — Mysuru has warmed steadily since 1940. Compared with the 1940–1969 baseline mean daily maximum of " },
  { text: "30.9°C", factId: "F3" },
  { text: ", the most recent decade sits " },
  { text: "+1.4°C", factId: "F4" },
  { text: " higher, following a sustained trend of " },
  { text: "+0.17°C/decade", factId: "F5" },
  { text: ". The hottest year in the archive was " },
  { text: "2024", factId: "F1" },
  { text: ", averaging " },
  { text: "34.8°C", factId: "F2" },
  { text: " and reaching a single-day peak of " },
  { text: "41.2°C", factId: "F7" },
  { text: ". Overall, " },
  { text: "8 of 10", factId: "F6" },
  { text: " warmest years on record have occurred after 2010." },
];

export const QUIZ_QUESTIONS: readonly string[] = [
  "Which calendar year set Mysuru's highest average daily maximum temperature since 1940?",
  "By how many degrees Celsius did the recent decade exceed the 1940–1969 baseline?",
  "How many of Mysuru's ten warmest years occurred after 2010?",
];

export const RUN_EVENTS: readonly RunEvent[] = [
  { atMs: 0, type: "status", agentId: "guide", status: "running" },
  {
    atMs: 220,
    type: "message",
    message: {
      id: "m1",
      atMs: 220,
      from: "guide",
      to: "fetcher",
      text: "Need daily max temperature for Mysuru, 1940 to today.",
    },
  },
  { atMs: 1100, type: "status", agentId: "guide", status: "done" },
  {
    atMs: 1100,
    type: "handoff",
    pulse: {
      id: "p1",
      edgeId: "guide-fetcher",
      startMs: 1100,
      durationMs: 360,
      colorVar: "var(--last-light)",
    },
  },
  { atMs: 1300, type: "status", agentId: "fetcher", status: "running" },
  {
    atMs: 1700,
    type: "message",
    message: {
      id: "m2",
      atMs: 1700,
      from: "fetcher",
      to: "analyst",
      text: "Pulling Open-Meteo archive (12.2958°N, 76.6394°E) — 31,402 daily Tmax rows ready.",
    },
  },
  { atMs: 2900, type: "status", agentId: "fetcher", status: "done" },
  {
    atMs: 2900,
    type: "handoff",
    pulse: {
      id: "p2",
      edgeId: "fetcher-analyst",
      startMs: 2900,
      durationMs: 360,
      colorVar: "var(--last-light)",
    },
  },
  { atMs: 3100, type: "status", agentId: "analyst", status: "running" },
  {
    atMs: 3600,
    type: "message",
    message: {
      id: "m3",
      atMs: 3600,
      from: "analyst",
      to: "explainer",
      text: "7 facts ready: F1 hottest year 2024, F2 34.8°C avg max, F3 baseline 30.9°C, F4 +1.4°C net rise, F5 +0.17°C/decade, F6 8 of 10 post-2010, F7 peak 41.2°C.",
    },
  },
  { atMs: 4900, type: "status", agentId: "analyst", status: "done" },
  {
    atMs: 4900,
    type: "handoff",
    pulse: {
      id: "p3a",
      edgeId: "analyst-charter",
      startMs: 4900,
      durationMs: 420,
      colorVar: "var(--twilight-lilac)",
    },
  },
  {
    atMs: 4900,
    type: "handoff",
    pulse: {
      id: "p3b",
      edgeId: "analyst-explainer",
      startMs: 4900,
      durationMs: 420,
      colorVar: "var(--last-light)",
    },
  },
  { atMs: 5100, type: "status", agentId: "charter", status: "running" },
  { atMs: 5100, type: "status", agentId: "explainer", status: "running" },
  {
    atMs: 5600,
    type: "message",
    message: {
      id: "m4",
      atMs: 5600,
      from: "charter",
      to: "quizzer",
      text: "Selected annual Tmax line chart with 10-year trend line and 1940–1969 baseline band.",
    },
  },
  { atMs: 6250, type: "status", agentId: "charter", status: "done" },
  {
    atMs: 6250,
    type: "handoff",
    pulse: {
      id: "p4",
      edgeId: "charter-quizzer",
      startMs: 6250,
      durationMs: 520,
      colorVar: "var(--twilight-lilac)",
    },
  },
  {
    atMs: 6100,
    type: "message",
    message: {
      id: "m5",
      atMs: 6100,
      from: "explainer",
      to: "checker",
      text: "Draft #1 composed using {{F1}}–{{F7}} fact slots. Ready for numeric verification.",
    },
  },
  { atMs: 6600, type: "status", agentId: "explainer", status: "done" },
  { atMs: 6600, type: "result", draft: "draft1" },
  {
    atMs: 6600,
    type: "handoff",
    pulse: {
      id: "p5",
      edgeId: "explainer-checker",
      startMs: 6600,
      durationMs: 360,
      colorVar: "var(--last-light)",
    },
  },
  { atMs: 6800, type: "status", agentId: "checker", status: "running" },
  {
    atMs: 7450,
    type: "message",
    message: {
      id: "m6",
      atMs: 7450,
      from: "checker",
      to: "explainer",
      text: "Rejected: found '1.7' outside a fact slot in sentence 2. Re-ground using {{F4}} and resubmit.",
      isRejection: true,
    },
  },
  { atMs: 7800, type: "status", agentId: "checker", status: "failed" },
  {
    atMs: 7800,
    type: "handoff",
    pulse: {
      id: "p6-retry",
      edgeId: "checker-explainer-retry",
      startMs: 7800,
      durationMs: 520,
      colorVar: "var(--horizon-pink)",
    },
  },
  { atMs: 8050, type: "status", agentId: "explainer", status: "retrying" },
  {
    atMs: 8400,
    type: "message",
    message: {
      id: "m7",
      atMs: 8400,
      from: "explainer",
      to: "checker",
      text: "Removed stray '1.7', bound sentence 2 to {{F4}} (+1.4°C). Sending Draft #2.",
    },
  },
  { atMs: 9100, type: "status", agentId: "explainer", status: "done" },
  {
    atMs: 9100,
    type: "handoff",
    pulse: {
      id: "p7",
      edgeId: "explainer-checker",
      startMs: 9100,
      durationMs: 360,
      colorVar: "var(--horizon-pink)",
    },
  },
  { atMs: 9300, type: "status", agentId: "checker", status: "running" },
  {
    atMs: 9900,
    type: "message",
    message: {
      id: "m8",
      atMs: 9900,
      from: "checker",
      to: "quizzer",
      text: "All 7 numbers match fact slots F1–F7. Zero stray values. ✓ Verified.",
      isVerified: true,
    },
  },
  { atMs: 10200, type: "status", agentId: "checker", status: "done" },
  { atMs: 10200, type: "result", draft: "final" },
  { atMs: 10200, type: "verify", verified: true },
  {
    atMs: 10200,
    type: "handoff",
    pulse: {
      id: "p8",
      edgeId: "checker-quizzer",
      startMs: 10200,
      durationMs: 420,
      colorVar: "var(--twilight-lilac)",
    },
  },
  { atMs: 10400, type: "status", agentId: "quizzer", status: "running" },
  {
    atMs: 11100,
    type: "message",
    message: {
      id: "m9",
      atMs: 11100,
      from: "quizzer",
      to: "user",
      text: "3 verification-backed questions ready from F1, F4, and F6.",
    },
  },
  { atMs: 11600, type: "status", agentId: "quizzer", status: "done" },
] as const;
