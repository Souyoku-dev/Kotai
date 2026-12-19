export type AgentId =
  | "guide"
  | "fetcher"
  | "analyst"
  | "charter"
  | "explainer"
  | "checker"
  | "quizzer";

export type StarState = "idle" | "working" | "done" | "rejected";

export interface StarAgent {
  id: AgentId;
  name: string;
  role: string;
  /** X inside 820x390 SVG viewBox */
  x: number;
  /** Y inside 820x390 SVG viewBox */
  y: number;
  /** Label offset relative to star center */
  labelDx: number;
  labelDy: number;
  textAnchor: "start" | "middle" | "end";
  /** Twinkle phase offset in seconds */
  twinkleDelay: number;
  /** Core star radius in px (1.6 to 2.5 -> 3.2px to 5px diameter) */
  radius: number;
  /** Timestamp when agent finishes (for mission clock tick) */
  finishedAtMs: number;
}

export interface ConstellationEdge {
  id: string;
  from: AgentId;
  to: AgentId;
  startMs: number;
  drawMs: number;
}

export interface TransmissionEntry {
  id: string;
  atMs: number;
  from: AgentId;
  to: AgentId | "you";
  text: string;
  isRejection?: boolean;
}

export interface FactRecord {
  id: string;
  label: string;
  source: string;
}

export interface AnswerSegment {
  text: string;
  factId?: string;
}

export type RunEvent =
  | { atMs: number; type: "state"; agentId: AgentId; state: StarState }
  | { atMs: number; type: "log"; entry: TransmissionEntry }
  | { atMs: number; type: "complete" };

export const REQUEST_QUESTION = "Is Mysuru getting hotter since 1940?";
export const TOTAL_DURATION_MS = 12000;

/**
 * Rejection drama timeline on the Explainer -> Checker edge:
 * - [7300..7750] flicker in --horizon-pink
 * - [7750..8150] snap back toward Explainer
 * - [8150..8850] Explainer reworks, then at 8850 line redraws to Checker
 */
export const REJECTION_WINDOW = {
  flickerStartMs: 7300,
  snapBackStartMs: 7750,
  snapBackEndMs: 8150,
  redrawStartMs: 8850,
  redrawEndMs: 9450,
} as const;

export const STARS: readonly StarAgent[] = [
  {
    id: "guide",
    name: "Guide",
    role: "intent & plan",
    x: 96,
    y: 256,
    labelDx: 0,
    labelDy: 22,
    textAnchor: "middle",
    twinkleDelay: 0,
    radius: 2.0,
    finishedAtMs: 1150,
  },
  {
    id: "fetcher",
    name: "Fetcher",
    role: "open-meteo archive",
    x: 232,
    y: 138,
    labelDx: -10,
    labelDy: -16,
    textAnchor: "middle",
    twinkleDelay: 0.7,
    radius: 2.1,
    finishedAtMs: 2950,
  },
  {
    id: "analyst",
    name: "Analyst",
    role: "trend & facts",
    x: 382,
    y: 198,
    labelDx: 0,
    labelDy: 22,
    textAnchor: "middle",
    twinkleDelay: 1.4,
    radius: 2.4,
    finishedAtMs: 4900,
  },
  {
    id: "charter",
    name: "Charter",
    role: "line chart spec",
    x: 486,
    y: 78,
    labelDx: 14,
    labelDy: 3,
    textAnchor: "start",
    twinkleDelay: 2.1,
    radius: 1.9,
    finishedAtMs: 6200,
  },
  {
    id: "explainer",
    name: "Explainer",
    role: "fact-slot prose",
    x: 516,
    y: 278,
    labelDx: 0,
    labelDy: 22,
    textAnchor: "middle",
    twinkleDelay: 0.4,
    radius: 2.2,
    finishedAtMs: 8850,
  },
  {
    id: "checker",
    name: "Checker",
    role: "numeric verification",
    x: 642,
    y: 204,
    labelDx: 14,
    labelDy: 4,
    textAnchor: "start",
    twinkleDelay: 1.8,
    radius: 2.2,
    finishedAtMs: 10150,
  },
  {
    id: "quizzer",
    name: "Quizzer",
    role: "3 check questions",
    x: 742,
    y: 106,
    labelDx: -12,
    labelDy: -16,
    textAnchor: "middle",
    twinkleDelay: 2.7,
    radius: 2.0,
    finishedAtMs: 11500,
  },
] as const;

export const STAR_BY_ID: Record<AgentId, StarAgent> = STARS.reduce(
  (acc, star) => {
    acc[star.id] = star;
    return acc;
  },
  {} as Record<AgentId, StarAgent>
);

export const EDGES: readonly ConstellationEdge[] = [
  { id: "guide-fetcher", from: "guide", to: "fetcher", startMs: 1150, drawMs: 600 },
  { id: "fetcher-analyst", from: "fetcher", to: "analyst", startMs: 2950, drawMs: 600 },
  { id: "analyst-charter", from: "analyst", to: "charter", startMs: 4900, drawMs: 600 },
  { id: "analyst-explainer", from: "analyst", to: "explainer", startMs: 4900, drawMs: 600 },
  { id: "charter-quizzer", from: "charter", to: "quizzer", startMs: 6200, drawMs: 650 },
  { id: "explainer-checker", from: "explainer", to: "checker", startMs: 6500, drawMs: 600 },
  { id: "checker-quizzer", from: "checker", to: "quizzer", startMs: 10150, drawMs: 600 },
] as const;

export const FACTS: Record<string, FactRecord> = {
  F1: {
    id: "F1",
    label: "hottest year on record",
    source: "Open-Meteo archive, row 2024 (n=366)",
  },
  F2: {
    id: "F2",
    label: "rise per decade",
    source: "Open-Meteo archive, row 1940-2025",
  },
  F3: {
    id: "F3",
    label: "1940–1969 baseline avg",
    source: "Open-Meteo archive, rows 1-10958",
  },
  F4: {
    id: "F4",
    label: "net warming vs baseline",
    source: "Open-Meteo archive, delta 2016-2025",
  },
  F5: {
    id: "F5",
    label: "2024 mean daily max",
    source: "Open-Meteo archive, agg_year=2024",
  },
  F6: {
    id: "F6",
    label: "peak single-day max",
    source: "Open-Meteo archive, row 2024-04-28",
  },
  F7: {
    id: "F7",
    label: "warmest years post-2010",
    source: "Open-Meteo archive, top-10 rank",
  },
};

export const ANSWER_SEGMENTS: readonly AnswerSegment[] = [
  { text: "Yes. Compared with its 1940–1969 baseline daily maximum of " },
  { text: "30.9°C", factId: "F3" },
  { text: ", Mysuru's most recent decade averages " },
  { text: "+1.4°C", factId: "F4" },
  { text: " higher, climbing at " },
  { text: "+0.17°C per decade", factId: "F2" },
  { text: ". The hottest calendar year on record was " },
  { text: "2024", factId: "F1" },
  { text: ", averaging " },
  { text: "34.8°C", factId: "F5" },
  { text: " with a peak day of " },
  { text: "41.2°C", factId: "F6" },
  { text: ". Eight of the ten warmest years — " },
  { text: "8 of 10", factId: "F7" },
  { text: " — have occurred since 2010." },
];

export const QUIZ_QUESTIONS: readonly string[] = [
  "Which calendar year recorded Mysuru's highest mean daily maximum since 1940?",
  "How much warmer is the recent decade compared to the 1940–1969 baseline?",
  "How many of Mysuru's ten warmest years have occurred since 2010?",
];

export const RUN_EVENTS: readonly RunEvent[] = [
  { atMs: 0, type: "state", agentId: "guide", state: "working" },
  {
    atMs: 250,
    type: "log",
    entry: {
      id: "l1",
      atMs: 250,
      from: "guide",
      to: "fetcher",
      text: "need daily max temperature, Mysuru, 1940 to today",
    },
  },
  { atMs: 1150, type: "state", agentId: "guide", state: "done" },
  { atMs: 1350, type: "state", agentId: "fetcher", state: "working" },
  {
    atMs: 1850,
    type: "log",
    entry: {
      id: "l2",
      atMs: 1850,
      from: "fetcher",
      to: "analyst",
      text: "open-meteo archive fetched, 31,402 daily rows",
    },
  },
  { atMs: 2950, type: "state", agentId: "fetcher", state: "done" },
  { atMs: 3150, type: "state", agentId: "analyst", state: "working" },
  {
    atMs: 3750,
    type: "log",
    entry: {
      id: "l3",
      atMs: 3750,
      from: "analyst",
      to: "explainer",
      text: "7 facts ready: F1 2024, F2 +0.17°C/decade, F4 +1.4°C",
    },
  },
  { atMs: 4900, type: "state", agentId: "analyst", state: "done" },
  { atMs: 5100, type: "state", agentId: "charter", state: "working" },
  { atMs: 5100, type: "state", agentId: "explainer", state: "working" },
  {
    atMs: 5550,
    type: "log",
    entry: {
      id: "l4",
      atMs: 5550,
      from: "charter",
      to: "quizzer",
      text: "line chart with 10-year trend and baseline band",
    },
  },
  { atMs: 6200, type: "state", agentId: "charter", state: "done" },
  {
    atMs: 6150,
    type: "log",
    entry: {
      id: "l5",
      atMs: 6150,
      from: "explainer",
      to: "checker",
      text: "draft #1 composed with fact slots {{F1}}–{{F7}}",
    },
  },
  { atMs: 6500, type: "state", agentId: "explainer", state: "done" },
  { atMs: 6750, type: "state", agentId: "checker", state: "working" },
  {
    atMs: 7300,
    type: "log",
    entry: {
      id: "l6",
      atMs: 7300,
      from: "checker",
      to: "explainer",
      text: "rejected — found '1.7' outside a fact slot",
      isRejection: true,
    },
  },
  { atMs: 7300, type: "state", agentId: "checker", state: "rejected" },
  { atMs: 7750, type: "state", agentId: "explainer", state: "rejected" },
  { atMs: 8150, type: "state", agentId: "explainer", state: "working" },
  {
    atMs: 8450,
    type: "log",
    entry: {
      id: "l7",
      atMs: 8450,
      from: "explainer",
      to: "checker",
      text: "replaced '1.7' with {{F4}} (+1.4°C), resubmitting",
    },
  },
  { atMs: 8850, type: "state", agentId: "explainer", state: "done" },
  { atMs: 9250, type: "state", agentId: "checker", state: "working" },
  {
    atMs: 9800,
    type: "log",
    entry: {
      id: "l8",
      atMs: 9800,
      from: "checker",
      to: "quizzer",
      text: "all 7 figures verified against source rows",
    },
  },
  { atMs: 10150, type: "state", agentId: "checker", state: "done" },
  { atMs: 10400, type: "state", agentId: "quizzer", state: "working" },
  {
    atMs: 11000,
    type: "log",
    entry: {
      id: "l9",
      atMs: 11000,
      from: "quizzer",
      to: "you",
      text: "3 check questions ready",
    },
  },
  { atMs: 11500, type: "state", agentId: "quizzer", state: "done" },
  { atMs: 12000, type: "complete" },
] as const;
