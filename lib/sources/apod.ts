// lib/sources/apod.ts
import type { Fact } from "./types";

const TIMEOUT_MS = 8000;
const PUBLIC_URL = "https://apod.nasa.gov/apod/astropix.html";

function firstTwoSentences(text: unknown): string {
  const cleaned = String(text ?? "").replace(/\s+/g, " ").trim();
  if (!cleaned) return "";
  const sentences = cleaned.match(/[^.!?]+[.!?]+/g);
  if (!sentences) return cleaned.slice(0, 240);
  return sentences.slice(0, 2).join(" ").trim();
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "Unknown";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export async function fetchApod(): Promise<Fact[]> {
  const key = process.env.NASA_API_KEY;
  if (!key) throw new Error("NASA_API_KEY is not set");

  // Key lives here only.
  const requestUrl = `https://api.nasa.gov/planetary/apod?api_key=${key}`;

  const res = await fetch(requestUrl, {
    next: { revalidate: 21600 }, // 6 h
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`APOD source failed: HTTP ${res.status}`);

  const data = await res.json();
  const now = new Date().toISOString();

  const facts: Fact[] = [
    {
      id: "B-apod-title",
      label: "Picture of the day title",
      value: String(data.title ?? "Untitled"),
      source: "NASA APOD",
      url: PUBLIC_URL,
      fetchedAt: now,
    },
    {
      id: "B-apod-date",
      label: "Picture of the day date",
      value: formatDate(data.date),
      source: "NASA APOD",
      url: PUBLIC_URL,
      fetchedAt: now,
    },
    {
      id: "B-apod-url",
      label: "Picture of the day link",
      value: String(data.url ?? ""),
      source: "NASA APOD",
      url: PUBLIC_URL,
      fetchedAt: now,
    },
  ];

  const explanation = firstTwoSentences(data.explanation);
  if (explanation) {
    facts.push({
      id: "B-apod-explanation",
      label: "Picture of the day explanation",
      value: explanation,
      source: "NASA APOD",
      url: PUBLIC_URL,
      fetchedAt: now,
    });
  }

  // Image (or video) itself, so the UI can show it. Video keeps its link.
  // Added after the existing facts so their F-numbers don't move.
  const mediaType =
    data.media_type === "video" ? "video" : data.media_type === "image" ? "image" : null;
  const mediaUrl = String(
    (mediaType === "video" ? data.url : data.url ?? data.hdurl) ?? ""
  ).trim();
  if (mediaType && /^https?:\/\//.test(mediaUrl)) {
    facts.push({
      id: "B-apod-image",
      label: "Picture of the day image",
      value: mediaUrl,
      mediaType,
      source: "NASA APOD",
      url: PUBLIC_URL,
      fetchedAt: now,
    });
  }

  return facts;
}
