import type { Chart } from "@/lib/agents/charter";

export type Fact = {
  id: string;
  label: string;
  value: string;
  unit?: string;
  source: string;
  url: string;
  fetchedAt: string;
};

export type Step = {
  agent: "Guide" | "Fetcher" | "Explainer" | "Checker" | "Charter";
  status: "done" | "rejected" | "retry";
  note: string;
  ms: number;
};

export type AskResponse = {
  answer: string;
  facts: Fact[];
  steps: Step[];
  verified: boolean;
  followUps: string[];
  model: string;
  charts?: Chart[];
  /** Set when the answer is a planet analysis asked for from the Orrery. */
  planet?: string;
};

export const STARTER_QUESTIONS = [
  "Where is the ISS right now?",
  "Which asteroid passes closest this week?",
  "When is the next rocket launch?",
  "When is ISRO's next launch?",
  "What is NASA's picture of the day?",
  "How fast is the ISS moving?",
] as const;

const SAMPLE_FETCHED_AT = "2026-12-19 14:15 UTC (SAMPLE)";

const ISS_RESPONSE: AskResponse = {
  answer:
    "The International Space Station is currently orbiting over the Indian Ocean near latitude {{F1}} and longitude {{F2}}, at an altitude of {{F3}} and a speed of {{F4}}. It completes one orbit around Earth roughly every {{F5}}.",
  facts: [
    {
      id: "F1",
      label: "ISS Latitude (SAMPLE)",
      value: "18.42° N",
      source: "Open Notify / NASA ISS Telemetry (SAMPLE)",
      url: "https://spotthestation.nasa.gov/",
      fetchedAt: SAMPLE_FETCHED_AT,
    },
    {
      id: "F2",
      label: "ISS Longitude (SAMPLE)",
      value: "74.18° E",
      source: "Open Notify / NASA ISS Telemetry (SAMPLE)",
      url: "https://spotthestation.nasa.gov/",
      fetchedAt: SAMPLE_FETCHED_AT,
    },
    {
      id: "F3",
      label: "Orbital Altitude (SAMPLE)",
      value: "418",
      unit: "km",
      source: "NASA ISS Live Telemetry (SAMPLE)",
      url: "https://www.nasa.gov/international-space-station/",
      fetchedAt: SAMPLE_FETCHED_AT,
    },
    {
      id: "F4",
      label: "Orbital Velocity (SAMPLE)",
      value: "27,576",
      unit: "km/h",
      source: "NASA ISS Live Telemetry (SAMPLE)",
      url: "https://www.nasa.gov/international-space-station/",
      fetchedAt: SAMPLE_FETCHED_AT,
    },
    {
      id: "F5",
      label: "Orbital Period (SAMPLE)",
      value: "92.9",
      unit: "min",
      source: "NASA Station Facts (SAMPLE)",
      url: "https://www.nasa.gov/international-space-station/",
      fetchedAt: SAMPLE_FETCHED_AT,
    },
  ],
  steps: [
    {
      agent: "Guide",
      status: "done",
      note: "Classified intent as live ISS position and speed query.",
      ms: 142,
    },
    {
      agent: "Fetcher",
      status: "done",
      note: "Retrieved 5 sample telemetry facts (latitude, longitude, altitude, speed, period).",
      ms: 486,
    },
    {
      agent: "Explainer",
      status: "done",
      note: "Drafted concise student-friendly summary with {{F1}}–{{F5}} slots.",
      ms: 318,
    },
    {
      agent: "Checker",
      status: "done",
      note: "All 5 slotted numbers match source values and units.",
      ms: 204,
    },
  ],
  verified: true,
  followUps: [
    "How fast is the ISS moving?",
    "Which asteroid passes closest this week?",
    "When is the next rocket launch?",
  ],
  model: "mock-kotai-v1 (SAMPLE)",
};

const ASTEROID_RESPONSE: AskResponse = {
  answer:
    "The closest near-Earth object scheduled this week is asteroid 2026 XQ4 (SAMPLE), passing at roughly {{F1}} from Earth—about {{F2}} times the distance to the Moon. Its estimated diameter is {{F3}}, travelling at {{F4}}.",
  facts: [
    {
      id: "F1",
      label: "Miss Distance (SAMPLE)",
      value: "1,120,000",
      unit: "km",
      source: "NASA JPL NeoWs (SAMPLE)",
      url: "https://cneos.jpl.nasa.gov/ca/",
      fetchedAt: SAMPLE_FETCHED_AT,
    },
    {
      id: "F2",
      label: "Lunar Distances (SAMPLE)",
      value: "2.91",
      unit: "LD",
      source: "NASA JPL NeoWs (SAMPLE)",
      url: "https://cneos.jpl.nasa.gov/ca/",
      fetchedAt: SAMPLE_FETCHED_AT,
    },
    {
      id: "F3",
      label: "Estimated Diameter (SAMPLE)",
      value: "34",
      unit: "m",
      source: "NASA JPL NeoWs (SAMPLE)",
      url: "https://cneos.jpl.nasa.gov/ca/",
      fetchedAt: SAMPLE_FETCHED_AT,
    },
    {
      id: "F4",
      label: "Relative Velocity (SAMPLE)",
      value: "11.8",
      unit: "km/s",
      source: "NASA JPL NeoWs (SAMPLE)",
      url: "https://cneos.jpl.nasa.gov/ca/",
      fetchedAt: SAMPLE_FETCHED_AT,
    },
  ],
  steps: [
    {
      agent: "Guide",
      status: "done",
      note: "Classified intent as near-Earth asteroid close approach.",
      ms: 138,
    },
    {
      agent: "Fetcher",
      status: "done",
      note: "Retrieved 4 sample close-approach metrics from JPL NeoWs.",
      ms: 512,
    },
    {
      agent: "Explainer",
      status: "done",
      note: "Generated initial draft comparing miss distance to the Moon.",
      ms: 295,
    },
    {
      agent: "Checker",
      status: "rejected",
      note: "Unit mismatch: draft listed lunar distance as km instead of LD.",
      ms: 164,
    },
    {
      agent: "Explainer",
      status: "retry",
      note: "Re-rendered {{F2}} with exact LD value and verified wording.",
      ms: 221,
    },
    {
      agent: "Checker",
      status: "done",
      note: "All 4 values and units verified against source records.",
      ms: 149,
    },
  ],
  charts: [
    {
      kind: "bar",
      title: "Miss distance this week (SAMPLE)",
      unit: "km",
      sources: [{ name: "NASA JPL NeoWs (SAMPLE)" }],
      bars: [
        { label: "Closest: 2026 XQ4 (SAMPLE)", value: 1120000, factId: "F1", highlight: true },
        { label: "Moon's distance (constant)", value: 384400, factId: "constant:moon-distance" },
      ],
    },
  ],
  verified: true,
  followUps: [
    "Where is the ISS right now?",
    "When is ISRO's next launch?",
    "What is NASA's picture of the day?",
  ],
  model: "mock-kotai-v1 (SAMPLE)",
};

const LAUNCH_RESPONSE: AskResponse = {
  answer:
    "The next scheduled orbital launch is an ISRO PSLV-C64 mission (SAMPLE) lifting off from Satish Dhawan Space Centre in {{F1}}. Target orbit is a {{F2}} sun-synchronous orbit carrying {{F3}} kg of payload mass.",
  facts: [
    {
      id: "F1",
      label: "Countdown Window (SAMPLE)",
      value: "4d 11h",
      source: "ISRO Launch Schedule / Launch Library 2 (SAMPLE)",
      url: "https://www.isro.gov.in/",
      fetchedAt: SAMPLE_FETCHED_AT,
    },
    {
      id: "F2",
      label: "Target Orbit Altitude (SAMPLE)",
      value: "525",
      unit: "km",
      source: "ISRO Mission Brochure (SAMPLE)",
      url: "https://www.isro.gov.in/",
      fetchedAt: SAMPLE_FETCHED_AT,
    },
    {
      id: "F3",
      label: "Total Payload Mass (SAMPLE)",
      value: "1,480",
      unit: "kg",
      source: "Launch Library 2 (SAMPLE)",
      url: "https://thespacedevs.com/llapi",
      fetchedAt: SAMPLE_FETCHED_AT,
    },
  ],
  steps: [
    {
      agent: "Guide",
      status: "done",
      note: "Classified intent as upcoming rocket launch schedule.",
      ms: 129,
    },
    {
      agent: "Fetcher",
      status: "done",
      note: "Retrieved 3 sample launch schedule facts.",
      ms: 468,
    },
    {
      agent: "Explainer",
      status: "done",
      note: "Summarised launch vehicle, window, orbit, and payload mass.",
      ms: 284,
    },
    {
      agent: "Checker",
      status: "done",
      note: "All 3 slotted facts verified against source schedule.",
      ms: 173,
    },
  ],
  verified: true,
  followUps: [
    "Where is the ISS right now?",
    "Which asteroid passes closest this week?",
    "What is NASA's picture of the day?",
  ],
  model: "mock-kotai-v1 (SAMPLE)",
};

const PICTURE_RESPONSE: AskResponse = {
  answer:
    "Today's NASA Astronomy Picture of the Day features a deep-field view of the Carina Nebula star-forming ridge (SAMPLE), located about {{F1}} light-years from Earth and spanning roughly {{F2}} across the sky. The composite combines data captured over {{F3}} of exposure time.",
  facts: [
    {
      id: "F1",
      label: "Distance (SAMPLE)",
      value: "8,500",
      unit: "ly",
      source: "NASA APOD (SAMPLE)",
      url: "https://apod.nasa.gov/apod/",
      fetchedAt: SAMPLE_FETCHED_AT,
    },
    {
      id: "F2",
      label: "Angular Width (SAMPLE)",
      value: "1.2°",
      source: "NASA APOD (SAMPLE)",
      url: "https://apod.nasa.gov/apod/",
      fetchedAt: SAMPLE_FETCHED_AT,
    },
    {
      id: "F3",
      label: "Exposure Time (SAMPLE)",
      value: "14.5",
      unit: "hrs",
      source: "NASA APOD (SAMPLE)",
      url: "https://apod.nasa.gov/apod/",
      fetchedAt: SAMPLE_FETCHED_AT,
    },
  ],
  steps: [
    {
      agent: "Guide",
      status: "done",
      note: "Classified intent as NASA Astronomy Picture of the Day.",
      ms: 132,
    },
    {
      agent: "Fetcher",
      status: "done",
      note: "Retrieved 3 sample APOD metadata facts.",
      ms: 421,
    },
    {
      agent: "Explainer",
      status: "done",
      note: "Wrote concise caption summary with {{F1}}–{{F3}} slots.",
      ms: 263,
    },
    {
      agent: "Checker",
      status: "done",
      note: "All 3 facts verified against APOD sample metadata.",
      ms: 158,
    },
  ],
  verified: true,
  followUps: [
    "Where is the ISS right now?",
    "When is the next rocket launch?",
    "Which asteroid passes closest this week?",
  ],
  model: "mock-kotai-v1 (SAMPLE)",
};

const FALLBACK_RESPONSE: AskResponse = {
  answer:
    "I can answer about the ISS, asteroids, launches and NASA's picture of the day. Try picking one of the topics below.",
  facts: [],
  steps: [
    {
      agent: "Guide",
      status: "done",
      note: "No matching space data topic found; returned supported topics.",
      ms: 118,
    },
  ],
  verified: false,
  followUps: [
    "Where is the ISS right now?",
    "Which asteroid passes closest this week?",
    "When is ISRO's next launch?",
    "What is NASA's picture of the day?",
  ],
  model: "mock-kotai-v1 (SAMPLE)",
};

// Swap mockAsk for fetch("/api/ask") when the backend is ready.
export async function mockAsk(question: string): Promise<AskResponse> {
  await new Promise((resolve) => setTimeout(resolve, 1500));

  const q = question.toLowerCase();
  if (q.includes("iss")) return ISS_RESPONSE;
  if (q.includes("asteroid")) return ASTEROID_RESPONSE;
  if (q.includes("launch")) return LAUNCH_RESPONSE;
  if (q.includes("picture") || q.includes("apod")) return PICTURE_RESPONSE;
  return FALLBACK_RESPONSE;
}
