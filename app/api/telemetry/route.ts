import { NextResponse } from "next/server";

interface CachedValue<T> {
  value: T;
  fetchedAt: number;
}

interface TelemetryState {
  issVelocityKms: CachedValue<string> | null;
  earthEventsOpen: CachedValue<number> | null;
  nextLaunchIn: CachedValue<string> | null;
  asteroidsWeek: CachedValue<number> | null;
}

const FIVE_MIN = 5 * 60 * 1000;
const THIRTY_MIN = 30 * 60 * 1000;
const ONE_HOUR = 60 * 60 * 1000;

const cache: TelemetryState = {
  issVelocityKms: null,
  earthEventsOpen: null,
  nextLaunchIn: null,
  asteroidsWeek: null,
};

function formatCountdown(isoDate: string): string | null {
  const target = Date.parse(isoDate);
  if (Number.isNaN(target)) return null;
  const diffMs = Math.max(0, target - Date.now());
  const totalHours = Math.floor(diffMs / (1000 * 60 * 60));
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  return `${days}D ${String(hours).padStart(2, "0")}H`;
}

function formatDateYmd(date: Date): string {
  return date.toISOString().slice(0, 10);
}

async function fetchWithTimeout(url: string, timeoutMs = 6000): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
  } finally {
    clearTimeout(id);
  }
}

export async function GET() {
  const now = Date.now();
  let usedCached = false;

  // 1. ISS velocity (cached 5 min) — api.wheretheiss.at returns km/h
  if (!cache.issVelocityKms || now - cache.issVelocityKms.fetchedAt >= FIVE_MIN) {
    try {
      const res = await fetchWithTimeout(
        "https://api.wheretheiss.at/v1/satellites/25544"
      );
      if (!res.ok) throw new Error(`ISS HTTP ${res.status}`);
      const data = (await res.json()) as { velocity?: number };
      if (typeof data.velocity === "number" && Number.isFinite(data.velocity)) {
        cache.issVelocityKms = {
          value: (data.velocity / 3600).toFixed(2),
          fetchedAt: now,
        };
      } else {
        usedCached = true;
      }
    } catch {
      usedCached = true;
    }
  }

  // 2. Open Earth events (cached 5 min) — NASA EONET v3
  if (!cache.earthEventsOpen || now - cache.earthEventsOpen.fetchedAt >= FIVE_MIN) {
    try {
      const res = await fetchWithTimeout(
        "https://eonet.gsfc.nasa.gov/api/v3/events?status=open"
      );
      if (!res.ok) throw new Error(`EONET HTTP ${res.status}`);
      const data = (await res.json()) as { events?: unknown[] };
      if (Array.isArray(data.events)) {
        cache.earthEventsOpen = {
          value: data.events.length,
          fetchedAt: now,
        };
      } else {
        usedCached = true;
      }
    } catch {
      usedCached = true;
    }
  }

  // 3. Next launch (cached 30 min) — Launch Library 2.2.0
  if (!cache.nextLaunchIn || now - cache.nextLaunchIn.fetchedAt >= THIRTY_MIN) {
    try {
      const res = await fetchWithTimeout(
        "https://ll.thespacedevs.com/2.2.0/launch/upcoming/?limit=1"
      );
      if (!res.ok) throw new Error(`LL2 HTTP ${res.status}`);
      const data = (await res.json()) as {
        results?: { net?: string }[];
      };
      const net = data.results?.[0]?.net;
      const countdown = net ? formatCountdown(net) : null;
      if (countdown) {
        cache.nextLaunchIn = {
          value: countdown,
          fetchedAt: now,
        };
      } else {
        usedCached = true;
      }
    } catch {
      usedCached = true;
    }
  }

  // 4. Asteroids this week (cached 1 hour) — NASA NeoWs
  const nasaKey = process.env.NASA_API_KEY || "DEMO_KEY";
  if (!cache.asteroidsWeek || now - cache.asteroidsWeek.fetchedAt >= ONE_HOUR) {
    try {
      const start = new Date(now);
      const end = new Date(now + 6 * 24 * 60 * 60 * 1000);
      const url = `https://api.nasa.gov/neo/rest/v1/feed?start_date=${formatDateYmd(start)}&end_date=${formatDateYmd(end)}&api_key=${encodeURIComponent(nasaKey)}`;
      const res = await fetchWithTimeout(url);
      if (!res.ok) throw new Error(`NeoWs HTTP ${res.status}`);
      const data = (await res.json()) as { element_count?: number };
      if (typeof data.element_count === "number" && Number.isFinite(data.element_count)) {
        cache.asteroidsWeek = {
          value: data.element_count,
          fetchedAt: now,
        };
      } else {
        usedCached = true;
      }
    } catch {
      usedCached = true;
    }
  }

  const hasAny =
    cache.issVelocityKms !== null ||
    cache.earthEventsOpen !== null ||
    cache.nextLaunchIn !== null ||
    cache.asteroidsWeek !== null;

  return NextResponse.json({
    issVelocityKms: cache.issVelocityKms?.value ?? null,
    earthEventsOpen: cache.earthEventsOpen?.value ?? null,
    nextLaunchIn: cache.nextLaunchIn?.value ?? null,
    asteroidsWeek: cache.asteroidsWeek?.value ?? null,
    status: usedCached || !hasAny ? "CACHED" : "LIVE",
    updatedAt: new Date(now).toISOString(),
  });
}
