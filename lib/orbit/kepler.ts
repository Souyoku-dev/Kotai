// lib/orbit/kepler.ts
// Two-body propagation for asteroids and comets from heliocentric osculating
// elements (ecliptic J2000, AU, days). Handles elliptic, parabolic and
// hyperbolic orbits. Pure functions: used by the client scene, the routes and
// the tests.

import type { Elements } from "./types";

/** Gaussian gravitational constant, rad/day for the Sun (AU, days). */
export const GAUSS_K = 0.01720209895;
export const MU_SUN = GAUSS_K * GAUSS_K; // AU^3 / day^2
export const AU_KM = 149_597_870.7;
export const AU_PER_DAY_TO_KMS = AU_KM / 86_400;
const DEG = Math.PI / 180;

/** Elements prepared once for fast repeated propagation. */
export interface Prepared {
  e: number;
  q: number;
  tp: number;
  a: number; // semi-major axis; negative for hyperbolic, Infinity for parabolic
  n: number; // mean motion, rad/day
  kind: 0 | 1 | 2; // 0 elliptic, 1 parabolic, 2 hyperbolic
  // Orbital-plane unit vectors P (to perihelion) and Q (90° ahead) in ecliptic coordinates.
  px: number; py: number; pz: number;
  qx: number; qy: number; qz: number;
}

const PARABOLIC_TOLERANCE = 1e-6;

export function prepare(el: Elements): Prepared {
  const i = el.i * DEG;
  const om = el.om * DEG;
  const w = el.w * DEG;
  const cO = Math.cos(om), sO = Math.sin(om);
  const cw = Math.cos(w), sw = Math.sin(w);
  const ci = Math.cos(i), si = Math.sin(i);
  const e = el.e;
  const kind: 0 | 1 | 2 =
    Math.abs(e - 1) < PARABOLIC_TOLERANCE ? 1 : e < 1 ? 0 : 2;
  const a = kind === 1 ? Infinity : el.q / (1 - e);
  const n = kind === 1 ? 0 : GAUSS_K / Math.pow(Math.abs(a), 1.5);
  return {
    e,
    q: el.q,
    tp: el.tp,
    a,
    n,
    kind,
    px: cw * cO - sw * sO * ci,
    py: cw * sO + sw * cO * ci,
    pz: sw * si,
    qx: -sw * cO - cw * sO * ci,
    qy: -sw * sO + cw * cO * ci,
    qz: cw * si,
  };
}

/** Solves Kepler's equation E − e·sin E = M for an ellipse. */
export function solveElliptic(M: number, e: number): number {
  // Reduce M to [−π, π] for a stable start.
  let m = M % (2 * Math.PI);
  if (m > Math.PI) m -= 2 * Math.PI;
  else if (m < -Math.PI) m += 2 * Math.PI;
  let E = e < 0.8 ? m : m >= 0 ? Math.PI : -Math.PI;
  for (let k = 0; k < 30; k++) {
    const f = E - e * Math.sin(E) - m;
    const d = f / (1 - e * Math.cos(E));
    E -= d;
    if (Math.abs(d) < 1e-12) break;
  }
  return E;
}

/** Solves e·sinh H − H = M for a hyperbola. */
export function solveHyperbolic(M: number, e: number): number {
  let H = Math.asinh(M / e);
  for (let k = 0; k < 50; k++) {
    const f = e * Math.sinh(H) - H - M;
    const d = f / (e * Math.cosh(H) - 1);
    H -= d;
    if (Math.abs(d) < 1e-12) break;
  }
  return H;
}

/**
 * Heliocentric ecliptic J2000 position (AU) at Julian day `jd`, written into
 * `out` [x, y, z]. Returns the distance from the Sun in AU.
 */
export function positionAt(p: Prepared, jd: number, out: Float64Array | number[]): number {
  const dt = jd - p.tp;
  let x: number, y: number;
  if (p.kind === 0) {
    const E = solveElliptic(p.n * dt, p.e);
    x = p.a * (Math.cos(E) - p.e);
    y = p.a * Math.sqrt(1 - p.e * p.e) * Math.sin(E);
  } else if (p.kind === 2) {
    const A = -p.a; // |a|
    const H = solveHyperbolic(p.n * dt, p.e);
    x = A * (p.e - Math.cosh(H));
    y = A * Math.sqrt(p.e * p.e - 1) * Math.sinh(H);
  } else {
    // Barker's equation: D + D³/3 = W, D = tan(ν/2).
    const W = (GAUSS_K * dt) / Math.sqrt(2 * p.q * p.q * p.q);
    const B = 1.5 * W;
    const s = Math.sqrt(B * B + 1);
    const D = Math.cbrt(B + s) + Math.cbrt(B - s);
    x = p.q * (1 - D * D);
    y = 2 * p.q * D;
  }
  out[0] = x * p.px + y * p.qx;
  out[1] = x * p.py + y * p.qy;
  out[2] = x * p.pz + y * p.qz;
  return Math.hypot(x, y);
}

/** Heliocentric speed in km/s at distance r (AU), by the vis-viva equation. */
export function speedKms(p: Prepared, r: number): number {
  const invA = p.kind === 1 ? 0 : 1 / p.a;
  return Math.sqrt(MU_SUN * Math.max(0, 2 / r - invA)) * AU_PER_DAY_TO_KMS;
}

/** Orbital period in days, or null for an open orbit. */
export function periodDays(p: Prepared): number | null {
  return p.kind === 0 ? (2 * Math.PI) / p.n : null;
}

/**
 * Points along the orbit (ecliptic AU) for drawing. Open orbits are cut where
 * they pass `maxR` AU from the Sun.
 */
export function sampleOrbit(p: Prepared, segments: number, maxR = 60): Float64Array {
  const pts = new Float64Array((segments + 1) * 3);
  const write = (k: number, x: number, y: number) => {
    pts[k * 3] = x * p.px + y * p.qx;
    pts[k * 3 + 1] = x * p.py + y * p.qy;
    pts[k * 3 + 2] = x * p.pz + y * p.qz;
  };
  if (p.kind === 0 && p.a * (1 + p.e) <= maxR * 4) {
    const b = p.a * Math.sqrt(1 - p.e * p.e);
    for (let k = 0; k <= segments; k++) {
      const E = (k / segments) * 2 * Math.PI;
      write(k, p.a * (Math.cos(E) - p.e), b * Math.sin(E));
    }
    return pts;
  }
  // Open or very long orbit: sweep true anomaly up to where r reaches maxR.
  const slr = p.q * (1 + p.e); // semi-latus rectum
  const cosLimit = (slr / maxR - 1) / p.e;
  const nuMax = Math.acos(Math.max(-1, Math.min(1, cosLimit)));
  for (let k = 0; k <= segments; k++) {
    const nu = -nuMax + (2 * nuMax * k) / segments;
    const r = slr / (1 + p.e * Math.cos(nu));
    write(k, r * Math.cos(nu), r * Math.sin(nu));
  }
  return pts;
}

/**
 * Osculating elements from a heliocentric state vector (ecliptic AU, AU/day).
 * Used to draw the planets' orbits from astronomy-engine's exact positions.
 */
export function elementsFromState(
  r: [number, number, number],
  v: [number, number, number],
  jd: number,
): Elements {
  const [x, y, z] = r;
  const [vx, vy, vz] = v;
  const rr = Math.hypot(x, y, z);
  const hx = y * vz - z * vy;
  const hy = z * vx - x * vz;
  const hz = x * vy - y * vx;
  const h = Math.hypot(hx, hy, hz);
  const rv = x * vx + y * vy + z * vz;
  const v2 = vx * vx + vy * vy + vz * vz;
  // Eccentricity vector.
  const ex = ((v2 - MU_SUN / rr) * x - rv * vx) / MU_SUN;
  const ey = ((v2 - MU_SUN / rr) * y - rv * vy) / MU_SUN;
  const ez = ((v2 - MU_SUN / rr) * z - rv * vz) / MU_SUN;
  const e = Math.hypot(ex, ey, ez);
  const i = Math.acos(hz / h);
  const nx = -hy;
  const ny = hx;
  const nn = Math.hypot(nx, ny);
  let om = nn > 1e-12 ? Math.atan2(ny, nx) : 0;
  if (om < 0) om += 2 * Math.PI;
  let w: number;
  if (nn > 1e-12) {
    w = Math.acos(Math.max(-1, Math.min(1, (nx * ex + ny * ey) / (nn * e))));
    if (ez < 0) w = 2 * Math.PI - w;
  } else {
    w = Math.atan2(ey, ex);
  }
  // True anomaly → time since perihelion.
  let nu = Math.acos(Math.max(-1, Math.min(1, (ex * x + ey * y + ez * z) / (e * rr))));
  if (rv < 0) nu = 2 * Math.PI - nu;
  const p = (h * h) / MU_SUN;
  const q = p / (1 + e);
  const a = q / (1 - e);
  const E = 2 * Math.atan(Math.sqrt((1 - e) / (1 + e)) * Math.tan(nu / 2));
  const M = E - e * Math.sin(E);
  const n = GAUSS_K / Math.pow(a, 1.5);
  return {
    e,
    q,
    i: i / DEG,
    om: om / DEG,
    w: w / DEG,
    tp: jd - M / n,
    epoch: jd,
  };
}

/**
 * Julian day from a Date, on the UTC scale. JPL epochs are TDB, about 69 s
 * later; that gap moves a body by far less than a pixel here.
 */
export function julianDay(date: Date | number): number {
  const ms = typeof date === "number" ? date : date.getTime();
  return ms / 86_400_000 + 2_440_587.5;
}

/** Converts asteroid-style elements (a, mean anomaly at epoch) to q and tp. */
export function elementsFromMeanAnomaly(
  a: number,
  e: number,
  i: number,
  om: number,
  w: number,
  ma: number,
  epoch: number,
): Elements {
  const n = GAUSS_K / Math.pow(a, 1.5); // rad/day
  let M = (ma * DEG) % (2 * Math.PI);
  if (M > Math.PI) M -= 2 * Math.PI; // nearest perihelion
  return { e, q: a * (1 - e), i, om, w, tp: epoch - M / n, epoch };
}
