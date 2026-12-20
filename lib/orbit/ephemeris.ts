// lib/orbit/ephemeris.ts
// Planet and Moon positions from astronomy-engine (exact, offline, any date).
// Used by the browser scene and by /api/orbit/planets. Vectors are ecliptic
// J2000, in AU, with the Sun at the origin unless said otherwise.

import * as Astronomy from "astronomy-engine";
import { AU_KM } from "./kepler";
import type { PlanetPosition } from "./types";

export type PlanetName =
  | "Mercury" | "Venus" | "Earth" | "Mars" | "Jupiter" | "Saturn" | "Uranus" | "Neptune" | "Pluto";

export const PLANETS: PlanetName[] = ["Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];

/** Mean radius in km (IAU WGCCRE 2015 report) for the info panel and sizing. */
export const RADIUS_KM: Record<PlanetName | "Sun" | "Moon", number> = {
  Sun: 695_700,
  Mercury: 2439.4,
  Venus: 6051.8,
  Earth: 6371.0,
  Moon: 1737.4,
  Mars: 3389.5,
  Jupiter: 69_911,
  Saturn: 58_232,
  Uranus: 25_362,
  Neptune: 24_622,
  Pluto: 1188.3,
};

const EQJ_TO_ECL = Astronomy.Rotation_EQJ_ECL();

export type Vec3 = [number, number, number];

function toEcl(v: Astronomy.Vector): Vec3 {
  const r = Astronomy.RotateVector(EQJ_TO_ECL, v);
  return [r.x, r.y, r.z];
}

/** Heliocentric ecliptic position, AU. */
export function helioEcl(body: PlanetName, date: Date): Vec3 {
  return toEcl(Astronomy.HelioVector(Astronomy.Body[body], date));
}

/** Heliocentric ecliptic position and velocity (AU, AU/day). */
export function helioStateEcl(body: PlanetName, date: Date): { r: Vec3; v: Vec3 } {
  const s = Astronomy.HelioState(Astronomy.Body[body], date);
  const r = Astronomy.RotateVector(EQJ_TO_ECL, new Astronomy.Vector(s.x, s.y, s.z, s.t));
  const v = Astronomy.RotateVector(EQJ_TO_ECL, new Astronomy.Vector(s.vx, s.vy, s.vz, s.t));
  return { r: [r.x, r.y, r.z], v: [v.x, v.y, v.z] };
}

/** The Moon's geocentric position: ecliptic (AU) and equatorial J2000 (km). */
export function moonGeo(date: Date): { ecl: Vec3; eqjKm: Vec3 } {
  const m = Astronomy.GeoMoon(date);
  return { ecl: toEcl(m), eqjKm: [m.x * AU_KM, m.y * AU_KM, m.z * AU_KM] };
}

export const dist = (a: Vec3, b: Vec3 = [0, 0, 0]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** All planets for one moment, with distances from Earth and the Sun. */
export function planetsAt(date: Date): PlanetPosition[] {
  const earth = helioEcl("Earth", date);
  return PLANETS.map((name) => {
    const p = name === "Earth" ? earth : helioEcl(name, date);
    const fromEarth = name === "Earth" ? 0 : dist(p, earth);
    return {
      name,
      helioEclipticAu: p,
      distanceFromEarthAu: fromEarth,
      distanceFromEarthKm: fromEarth * AU_KM,
      distanceFromSunAu: dist(p),
    };
  });
}

/** Light-time-corrected geocentric distance, matching what JPL Horizons calls "delta". */
export function apparentDistanceAu(body: PlanetName, date: Date): number {
  return Astronomy.GeoVector(Astronomy.Body[body], date, true).Length();
}

/** Spin axis and rotation angle for a body, for real axial tilts in the scene. */
export function rotationAxis(body: PlanetName | "Moon", date: Date) {
  return Astronomy.RotationAxis(Astronomy.Body[body], date);
}

/** Next time the Sun reaches an ecliptic longitude (IMO longitudes are J2000; astronomy-engine uses the equinox of date). */
export function nextSolarLongitude(lonJ2000: number, from: Date, limitDays = 370): Date | null {
  const years = (from.getTime() - Date.UTC(2000, 0, 1, 12)) / (365.25 * 86_400_000);
  const lonOfDate = (lonJ2000 + 0.013_97 * years + 360) % 360; // general precession ≈ 50.3″ a year
  const t = Astronomy.SearchSunLongitude(lonOfDate, from, limitDays);
  return t ? t.date : null;
}

/** Elongation from the Sun as seen from Earth, degrees, and whether it is a morning or evening object. */
export function elongation(body: PlanetName | "Moon", date: Date) {
  if (body === "Earth") return null;
  const e = Astronomy.Elongation(Astronomy.Body[body], date);
  return { deg: e.elongation, visibility: e.visibility };
}

/** Visual magnitude from Earth. */
export function magnitude(body: PlanetName | "Moon" | "Sun", date: Date): number | null {
  if (body === "Earth") return null;
  try {
    return Astronomy.Illumination(Astronomy.Body[body], date).mag;
  } catch {
    return null;
  }
}

export const MOON_SIDEREAL_DAYS = 27.321_661;
