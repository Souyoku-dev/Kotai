// components/orbit-live/info.ts
// Facts for the info panel, the search index and the "Happening now" strip.
// Everything is computed for the simulation date from the same sources the
// scene uses, so the numbers move with the time controls.

import { eciToGeodetic, gstime, propagate } from "satellite.js";
import { AU_KM, julianDay, periodDays, positionAt, speedKms } from "@/lib/orbit/kepler";
import {
  GALILEAN,
  GALILEAN_FACTS,
  MOON_SIDEREAL_DAYS,
  PERIOD_DAYS,
  PLANETS,
  RADIUS_KM,
  dist,
  elongation,
  galileanEcl,
  helioEcl,
  helioStateEcl,
  magnitude,
  moonGeo,
  nextSolarLongitude,
  type PlanetName,
  type Vec3,
} from "@/lib/orbit/ephemeris";
import { normDes } from "@/lib/orbit/designation";
import type { CloseApproach, IssCheck, MeteorShower } from "@/lib/orbit/types";
import type { ObjRef, SatItem, ShowerItem, SmallBodyItem } from "./model";

export const LD_KM = 384_399; // mean lunar distance

export interface InfoRow {
  label: string;
  value: string;
}
export interface InfoData {
  name: string;
  type: string;
  rows: InfoRow[];
  visibility: string | null;
  approach: CloseApproach | null;
  chart: { title: string; unit: string; points: { t: number; v: number }[] } | null;
  sources: { name: string; url: string; fetchedAt: string | null }[];
  note?: string;
  askQuery: string;
}

export interface Catalog {
  small: SmallBodyItem[];
  sats: SatItem[];
  showers: ShowerItem[];
  approaches: CloseApproach[];
  iss: IssCheck | null;
}

const AE_SOURCE = { name: "Astronomy Engine (computed in your browser)", url: "https://github.com/cosinekitty/astronomy", fetchedAt: null };

const fmtInt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const fmt2 = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const fmt3 = new Intl.NumberFormat("en-US", { maximumFractionDigits: 3 });

export const kmText = (km: number) => (km >= 1e9 ? `${fmt2.format(km / 1e9)} billion km` : km >= 1e6 ? `${fmt2.format(km / 1e6)} million km` : `${fmtInt.format(km)} km`);
const auKm = (au: number) => `${kmText(au * AU_KM)} · ${fmt3.format(au)} au`;
export const periodText = (days: number | null) =>
  days == null ? "Open orbit (does not return)" : days < 2 ? `${fmt1.format(days * 24)} hours` : days < 1000 ? `${fmt1.format(days)} days` : `${fmt1.format(days / 365.25)} years`;
const dateText = (t: number | string) =>
  new Date(t).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC";
export const shortDate = (t: number) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

/** Diameter from absolute magnitude H, assuming a typical albedo of 0.14. */
const diameterFromH = (H: number) => (1329 / Math.sqrt(0.14)) * Math.pow(10, -H / 5);

function hgMagnitude(H: number, r: number, delta: number, phaseRad: number) {
  const G = 0.15, t = Math.tan(phaseRad / 2);
  const p1 = Math.exp(-3.33 * Math.pow(t, 0.63)), p2 = Math.exp(-1.87 * Math.pow(t, 1.22));
  return H + 5 * Math.log10(r * delta) - 2.5 * Math.log10((1 - G) * p1 + G * p2);
}

function seeingNote(mag: number | null, elongDeg: number, morningOrEvening: string | null) {
  if (elongDeg < 15) return "Too close to the Sun in the sky to see right now.";
  const where = morningOrEvening ? ` in the ${morningOrEvening} sky` : "";
  if (mag == null) return `About ${Math.round(elongDeg)}° from the Sun${where}.`;
  const tool = mag < 6 ? "visible to the naked eye" : mag < 9 ? "a binocular object" : mag < 14 ? "needs a small telescope" : "needs a large telescope";
  return `Magnitude ${fmt1.format(mag)}, ${tool}${where}, ${Math.round(elongDeg)}° from the Sun.`;
}

/** Elongation from geometry, and whether the object rises before (morning) or sets after (evening) the Sun. */
function elongationOf(obj: Vec3, earth: Vec3) {
  const toObj: Vec3 = [obj[0] - earth[0], obj[1] - earth[1], obj[2] - earth[2]];
  const toSun: Vec3 = [-earth[0], -earth[1], -earth[2]];
  const cos = (toObj[0] * toSun[0] + toObj[1] * toSun[1] + toObj[2] * toSun[2]) / (dist(toObj) * dist(toSun));
  const deg = (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
  const lonObj = Math.atan2(toObj[1], toObj[0]), lonSun = Math.atan2(toSun[1], toSun[0]);
  const d = ((lonObj - lonSun + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
  return { deg, side: d > 0 ? "evening" : "morning" };
}

/** Heliocentric ecliptic position (AU) of any solar-system object, or null for satellites and showers. */
export function helioOf(ref: ObjRef, date: Date, cat: Catalog): Vec3 | null {
  switch (ref.kind) {
    case "sun":
      return [0, 0, 0];
    case "planet":
      return helioEcl(ref.name, date);
    case "moon": {
      if (ref.name === "Moon") {
        const e = helioEcl("Earth", date), m = moonGeo(date).ecl;
        return [e[0] + m[0], e[1] + m[1], e[2] + m[2]];
      }
      const j = helioEcl("Jupiter", date), g = galileanEcl(date)[ref.name];
      return [j[0] + g[0], j[1] + g[1], j[2] + g[2]];
    }
    case "small": {
      const it = cat.small[ref.index];
      if (!it) return null;
      const out = [0, 0, 0];
      positionAt(it.prep, julianDay(date), out);
      return out as Vec3;
    }
    default:
      return null;
  }
}

function distanceChart(ref: ObjRef, t0: number, cat: Catalog): InfoData["chart"] {
  const points: { t: number; v: number }[] = [];
  for (let k = 0; k <= 60; k++) {
    const t = t0 + (k / 60) * 30 * 86_400_000;
    const d = new Date(t);
    const p = helioOf(ref, d, cat);
    if (!p) return null;
    const e = helioEcl("Earth", d);
    points.push({ t, v: (ref.kind === "moon" && ref.name === "Moon" ? dist(moonGeo(d).ecl) : dist(p, e)) * AU_KM });
  }
  return { title: "Distance from Earth, next 30 days", unit: "km", points };
}

export function sgp4At(it: SatItem, date: Date) {
  const pv = propagate(it.satrec, date);
  if (!pv || !pv.position || !Number.isFinite(pv.position.x)) return null;
  const geo = eciToGeodetic(pv.position, gstime(date));
  const v = pv.velocity;
  return {
    lat: (geo.latitude * 180) / Math.PI,
    lon: (((geo.longitude * 180) / Math.PI + 540) % 360) - 180,
    altKm: geo.height,
    speedKms: Math.hypot(v.x, v.y, v.z),
    eci: pv.position,
  };
}

/** Great-circle distance between two lat/lon points on a sphere, km (for the ISS cross-check). */
function groundKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const r = Math.PI / 180, R = 6371;
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function issCrossCheck(cat: Catalog) {
  const iss = cat.iss;
  const it = cat.sats.find((s) => s.isIss);
  if (!iss || !it) return null;
  const ours = sgp4At(it, new Date(iss.timestamp));
  if (!ours) return null;
  return { km: groundKm(ours, { lat: iss.latitude, lon: iss.longitude }), altDiff: ours.altKm - iss.altitudeKm, at: iss.timestamp };
}

export function nextApproachFor(id: string, after: number, cat: Catalog) {
  const key = normDes(id);
  return cat.approaches.find((a) => normDes(a.id) === key && Date.parse(a.timeUtc) >= after) ?? null;
}

/** Next peak of a shower and whether it is active on a date. */
export function showerTiming(s: MeteorShower, date: Date) {
  const peak = nextSolarLongitude(s.peakSolarLongitude, new Date(date.getTime() - 20 * 86_400_000));
  const md = (date.getUTCMonth() + 1) * 100 + date.getUTCDate();
  const toNum = (x: string) => Number(x.slice(0, 2)) * 100 + Number(x.slice(3));
  const a = toNum(s.activity.start), b = toNum(s.activity.end);
  const active = a <= b ? md >= a && md <= b : md >= a || md <= b;
  return { peak, active };
}

export function infoFor(ref: ObjRef, simMs: number, cat: Catalog): InfoData | null {
  const date = new Date(simMs);
  const earth = helioEcl("Earth", date);
  const rows: InfoRow[] = [];
  const push = (label: string, value: string) => rows.push({ label, value });

  if (ref.kind === "sun") {
    push("Distance from Earth", auKm(dist(earth)));
    push("Radius", kmText(RADIUS_KM.Sun));
    push("Light takes", `${fmt1.format((dist(earth) * AU_KM) / 299_792.458 / 60)} minutes to reach Earth`);
    return {
      name: "Sun", type: "Star", rows, visibility: "Never look at the Sun directly or through binoculars or a telescope.",
      approach: null, chart: distanceChart(ref, simMs, cat), sources: [AE_SOURCE], askQuery: "Tell me about the Sun",
    };
  }

  if (ref.kind === "planet" || ref.kind === "moon") {
    const name = ref.name;
    const p = helioOf(ref, date, cat)!;
    const isPlanet = ref.kind === "planet";
    const pn = name as PlanetName;
    if (name !== "Earth") push("Distance from Earth", auKm(name === "Moon" ? dist(moonGeo(date).ecl) : dist(p, earth)));
    push("Distance from Sun", auKm(dist(p)));
    if (isPlanet) {
      const s = helioStateEcl(pn, date);
      push("Orbital speed", `${fmt2.format(dist(s.v) * (AU_KM / 86_400))} km/s around the Sun`);
      push("Orbital period", periodText(PERIOD_DAYS[pn]));
      push("Radius", kmText(RADIUS_KM[pn]));
    } else if (name === "Moon") {
      const a = moonGeo(date).ecl, b = moonGeo(new Date(simMs + 60_000)).ecl;
      push("Speed around Earth", `${fmt2.format((dist(b, a) * AU_KM) / 60)} km/s`);
      push("Orbital period", periodText(MOON_SIDEREAL_DAYS));
      push("Radius", kmText(RADIUS_KM.Moon));
    } else {
      const f = GALILEAN_FACTS[name as (typeof GALILEAN)[number]];
      push("Distance from Jupiter", kmText(dist(galileanEcl(date)[name as (typeof GALILEAN)[number]]) * AU_KM));
      push("Orbital period", `${periodText(f.periodDays)} around Jupiter`);
      push("Radius", kmText(f.radiusKm));
    }
    let vis: string | null = null;
    if (name !== "Earth" && (isPlanet || name === "Moon")) {
      const el = elongation(pn as PlanetName | "Moon", date);
      const mag = magnitude(pn as PlanetName | "Moon", date);
      if (mag != null) push("Brightness", `magnitude ${fmt1.format(mag)}`);
      if (el) vis = seeingNote(mag, el.deg, el.visibility);
    } else if (name !== "Earth") {
      vis = "Visible with binoculars next to Jupiter when Jupiter is up.";
    } else {
      vis = "You are here.";
    }
    const type = isPlanet ? (name === "Pluto" ? "Dwarf planet" : "Planet") : name === "Moon" ? "Earth's moon" : "Moon of Jupiter";
    return {
      name, type, rows, visibility: vis, approach: null,
      chart: name === "Earth" ? null : distanceChart(ref, simMs, cat),
      sources: [AE_SOURCE], askQuery: `Tell me about ${name === "Moon" ? "the Moon" : name}`,
    };
  }

  if (ref.kind === "small") {
    const it = cat.small[ref.index];
    if (!it) return null;
    const p = helioOf(ref, date, cat)!;
    const r = dist(p), delta = dist(p, earth);
    push("Distance from Earth", auKm(delta));
    push("Distance from Sun", auKm(r));
    push("Speed", `${fmt2.format(speedKms(it.prep, r))} km/s around the Sun`);
    push("Orbital period", periodText(periodDays(it.prep)));
    const b = it.body;
    if (b.diameterKm) push("Size", `${fmt2.format(b.diameterKm)} km across`);
    else if (b.H != null) {
      const d = diameterFromH(b.H);
      push("Size", `about ${d < 1 ? `${fmtInt.format(d * 1000)} m` : `${fmt1.format(d)} km`} across (from H ${fmt1.format(b.H)})`);
    }
    if (b.H != null) push("Absolute magnitude", `H ${fmt1.format(b.H)}`);
    if (b.M1 != null) push("Total magnitude", `M1 ${fmt1.format(b.M1)}`);
    push("Perihelion", `${fmt3.format(b.el.q)} au, ${dateText((b.el.tp - 2_440_587.5) * 86_400_000)}`);
    const el = elongationOf(p, earth);
    const cos = (p[0] * (p[0] - earth[0]) + p[1] * (p[1] - earth[1]) + p[2] * (p[2] - earth[2])) / (r * delta);
    const phase = Math.acos(Math.max(-1, Math.min(1, cos)));
    const mag = b.H != null ? hgMagnitude(b.H, r, delta, phase) : b.M1 != null ? b.M1 + 5 * Math.log10(delta) + 10 * Math.log10(r) : null;
    const approach = it.group === "neo" || it.group === "pha" ? nextApproachFor(b.id, simMs, cat) : null;
    const type =
      it.group === "comet" ? "Comet" : it.group === "pha" ? "Potentially hazardous asteroid" : it.group === "neo" ? "Near-Earth asteroid" : "Main-belt asteroid";
    return {
      name: b.name, type, rows, visibility: seeingNote(mag, el.deg, el.side), approach,
      chart: distanceChart(ref, simMs, cat),
      sources: [{ name: b.source, url: b.sourceUrl, fetchedAt: b.fetchedAt }, ...(approach ? [{ name: approach.source, url: approach.sourceUrl, fetchedAt: approach.fetchedAt }] : [])],
      askQuery: `Tell me about ${it.group === "comet" ? "comet" : "asteroid"} ${b.name}`,
    };
  }

  if (ref.kind === "sat") {
    const it = cat.sats[ref.index];
    if (!it) return null;
    const o = it.rec.omm;
    const now = sgp4At(it, date);
    const periodMin = 1440 / o.MEAN_MOTION;
    if (now) {
      push("Altitude", kmText(now.altKm));
      push("Speed", `${fmt2.format(now.speedKms)} km/s · ${fmtInt.format(now.speedKms * 3600)} km/h`);
      push("Over", `${fmt2.format(Math.abs(now.lat))}° ${now.lat >= 0 ? "N" : "S"}, ${fmt2.format(Math.abs(now.lon))}° ${now.lon >= 0 ? "E" : "W"}`);
      push("Distance from Sun", auKm(dist(earth)));
    }
    push("Orbital period", `${fmt1.format(periodMin)} minutes`);
    push("Inclination", `${fmt1.format(o.INCLINATION)}°`);
    push("NORAD number", String(o.NORAD_CAT_ID));
    push("Elements from", dateText(o.EPOCH.endsWith("Z") ? o.EPOCH : `${o.EPOCH}Z`));
    const points: { t: number; v: number }[] = [];
    for (let k = 0; k <= 60; k++) {
      const t = simMs + (k / 60) * periodMin * 2 * 60_000;
      const s = sgp4At(it, new Date(t));
      if (s) points.push({ t, v: s.altKm });
    }
    let note: string | undefined;
    if (it.isIss) {
      const x = issCrossCheck(cat);
      if (x) note = `Cross-check: Where the ISS at? and our SGP4 position are ${fmt1.format(x.km)} km apart on the ground (altitude differs by ${fmt1.format(Math.abs(x.altDiff))} km).`;
    }
    const vis =
      it.rec.group === "stations" || it.rec.group === "visual"
        ? "Often bright enough to see with the naked eye on passes just after dusk or before dawn."
        : it.rec.group === "starlink"
          ? "Usually faint; easiest to see in a line just after launch."
          : "Too faint for the naked eye.";
    return {
      name: o.OBJECT_NAME, type: it.isIss ? "Space station" : `Satellite · ${it.rec.source.replace("CelesTrak · ", "")}`,
      rows, visibility: vis, approach: null,
      chart: points.length > 2 ? { title: "Altitude over the next two orbits", unit: "km", points } : null,
      sources: [
        { name: it.rec.source, url: it.rec.sourceUrl, fetchedAt: it.rec.fetchedAt },
        ...(it.isIss && cat.iss ? [{ name: cat.iss.source, url: cat.iss.sourceUrl, fetchedAt: cat.iss.fetchedAt }] : []),
      ],
      note, askQuery: `Tell me about the satellite ${o.OBJECT_NAME}`,
    };
  }

  // Meteor shower.
  const s = cat.showers.find((x) => x.shower.code === ref.code)?.shower;
  if (!s) return null;
  const tm = showerTiming(s, date);
  push("Peak", tm.peak ? dateText(tm.peak.getTime()) : "unknown");
  push("Active", `${monthDay(s.activity.start)} to ${monthDay(s.activity.end)}${tm.active ? " (active now)" : ""}`);
  push("Rate at peak", `up to ${s.zhr} meteors an hour (ZHR, under ideal dark skies)`);
  push("Radiant", `RA ${s.radiantRaDeg}°, Dec ${s.radiantDecDeg >= 0 ? "+" : ""}${s.radiantDecDeg}°`);
  push("Meteor speed", `${s.velocityKms} km/s`);
  push("Parent body", s.parentName ?? "not firmly known");
  return {
    name: s.name, type: "Meteor shower", rows,
    visibility: s.radiantDecDeg > 20 ? "Best from the Northern Hemisphere, after midnight." : s.radiantDecDeg < -20 ? "Best from the Southern Hemisphere, after midnight." : "Seen from both hemispheres, best after midnight.",
    approach: null, chart: null,
    sources: [
      { name: "IMO 2026 Meteor Shower Calendar", url: "https://www.imo.net/files/meteor-shower/cal2026.pdf", fetchedAt: null },
      ...(cat.showers.find((x) => x.shower.code === ref.code)?.shower.parentOrbit
        ? [{ name: "JPL SBDB (parent orbit)", url: "https://ssd-api.jpl.nasa.gov/sbdb.api", fetchedAt: s.parentOrbit!.fetchedAt }]
        : []),
    ],
    note: s.parentOrbit ? "The dotted line is the parent body's orbit: Earth meets its dust trail each year." : undefined,
    askQuery: `Tell me about the ${s.name} meteor shower`,
  };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const monthDay = (md: string) => `${Number(md.slice(3))} ${MONTHS[Number(md.slice(0, 2)) - 1]}`;

// ── Search ──────────────────────────────────────────────────────────────────
export interface SearchItem {
  ref: ObjRef;
  label: string;
  sub: string;
  hay: string;
}

export function buildSearchIndex(cat: Catalog): SearchItem[] {
  const out: SearchItem[] = [{ ref: { kind: "sun" }, label: "Sun", sub: "Star", hay: "sun sol" }];
  for (const p of PLANETS) out.push({ ref: { kind: "planet", name: p }, label: p, sub: p === "Pluto" ? "Dwarf planet" : "Planet", hay: p.toLowerCase() });
  out.push({ ref: { kind: "moon", name: "Moon" }, label: "Moon", sub: "Earth's moon", hay: "moon luna" });
  for (const g of GALILEAN) out.push({ ref: { kind: "moon", name: g }, label: g, sub: "Moon of Jupiter", hay: g.toLowerCase() });
  cat.small.forEach((it, index) =>
    out.push({
      ref: { kind: "small", index },
      label: it.body.name,
      sub: it.group === "comet" ? "Comet" : it.group === "pha" ? "Hazardous asteroid" : it.group === "neo" ? "Near-Earth asteroid" : "Main-belt asteroid",
      hay: `${it.body.name} ${it.body.id}`.toLowerCase(),
    }),
  );
  cat.sats.forEach((it, index) =>
    out.push({
      ref: { kind: "sat", index },
      label: it.rec.omm.OBJECT_NAME,
      sub: `Satellite · NORAD ${it.rec.omm.NORAD_CAT_ID}`,
      hay: `${it.rec.omm.OBJECT_NAME} ${it.rec.omm.NORAD_CAT_ID} ${it.isIss ? "iss space station zarya" : ""}`.toLowerCase(),
    }),
  );
  for (const s of cat.showers)
    out.push({ ref: { kind: "shower", code: s.shower.code }, label: s.shower.name, sub: "Meteor shower", hay: `${s.shower.name} ${s.shower.code} meteor shower`.toLowerCase() });
  return out;
}

export function search(index: SearchItem[], q: string, limit = 8): SearchItem[] {
  const n = q.trim().toLowerCase();
  if (!n) return [];
  const starts: SearchItem[] = [], has: SearchItem[] = [];
  for (const it of index) {
    const l = it.label.toLowerCase();
    if (l.startsWith(n) || it.hay.split(/\s+/).some((w) => w.startsWith(n))) starts.push(it);
    else if (it.hay.includes(n)) has.push(it);
    if (starts.length >= limit) break;
  }
  return [...starts, ...has].slice(0, limit);
}

// ── Happening now ───────────────────────────────────────────────────────────
export function happeningNow(nowMs: number, cat: Catalog) {
  const approach = cat.approaches.find((a) => Date.parse(a.timeUtc) >= nowMs) ?? null;
  const date = new Date(nowMs);
  let shower: { s: MeteorShower; peak: Date; active: boolean } | null = null;
  for (const it of cat.showers) {
    const t = showerTiming(it.shower, date);
    if (!t.peak) continue;
    const cand = { s: it.shower, peak: t.peak, active: t.active };
    const rank = (c: typeof cand) => (c.active ? 0 : 1e13) + Math.abs(c.peak.getTime() - nowMs);
    if (!shower || rank(cand) < rank(shower)) shower = cand;
  }
  const issItem = cat.sats.find((s) => s.isIss);
  const issIndex = issItem ? cat.sats.indexOf(issItem) : -1;
  const iss = issItem ? sgp4At(issItem, date) : cat.iss ? { lat: cat.iss.latitude, lon: cat.iss.longitude, altKm: cat.iss.altitudeKm, speedKms: cat.iss.velocityKmh / 3600 } : null;
  return { approach, shower, iss, issIndex };
}
