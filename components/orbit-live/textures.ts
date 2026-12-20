// components/orbit-live/textures.ts
// Procedural planet surfaces painted on canvas (equirectangular), so the page
// ships no image files. Each body's base colour is its --planet-* variable;
// shades come from mixing it with --ink and --starlight. Earth's land is the
// real coastline (Natural Earth 110m via world-atlas), so the Earth view's
// rotation can be checked by eye against a real map.

import { mix, rgb, type Palette, type RGB } from "./colors";

// ── Small seeded 3D value noise, sampled on the sphere (no seams at the edges).
function makeNoise(seed: number) {
  let s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const P = new Uint8Array(512);
  const V = new Float32Array(256);
  const p = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  for (let i = 0; i < 512; i++) P[i] = p[i & 255];
  for (let i = 0; i < 256; i++) V[i] = rnd();
  const n3 = (x: number, y: number, z: number) => {
    const fx = Math.floor(x), fy = Math.floor(y), fz = Math.floor(z);
    const X = fx & 255, Y = fy & 255, Z = fz & 255;
    x -= fx; y -= fy; z -= fz;
    const u = x * x * (3 - 2 * x), v = y * y * (3 - 2 * y), w = z * z * (3 - 2 * z);
    const A = P[X] + Y, AA = P[A] + Z, AB = P[A + 1] + Z, B = P[X + 1] + Y, BA = P[B] + Z, BB = P[B + 1] + Z;
    const l0 = V[P[AA]] + (V[P[BA]] - V[P[AA]]) * u, l1 = V[P[AB]] + (V[P[BB]] - V[P[AB]]) * u;
    const l2 = V[P[AA + 1]] + (V[P[BA + 1]] - V[P[AA + 1]]) * u, l3 = V[P[AB + 1]] + (V[P[BB + 1]] - V[P[AB + 1]]) * u;
    const m0 = l0 + (l1 - l0) * v;
    return m0 + (l2 + (l3 - l2) * v - m0) * w;
  };
  return (x: number, y: number, z: number, oct: number) => {
    let sum = 0, amp = 0.5, f = 1;
    for (let i = 0; i < oct; i++) {
      sum += amp * n3(x * f, y * f, z * f);
      f *= 2;
      amp *= 0.5;
    }
    return sum / (1 - 2 * amp);
  };
}

const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);

type Shader = (x: number, y: number, z: number, lat: number) => [RGB, number]; // colour, alpha 0–1

function paint(w: number, shade: Shader): HTMLCanvasElement {
  const h = w / 2;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(w, h);
  const d = img.data;
  for (let j = 0; j < h; j++) {
    const lat = Math.PI / 2 - ((j + 0.5) / h) * Math.PI;
    const cl = Math.cos(lat), sl = Math.sin(lat);
    for (let i = 0; i < w; i++) {
      const lon = ((i + 0.5) / w) * Math.PI * 2 - Math.PI;
      const [col, a] = shade(cl * Math.cos(lon), sl, cl * Math.sin(lon), lat);
      const k = (j * w + i) * 4;
      d[k] = col[0];
      d[k + 1] = col[1];
      d[k + 2] = col[2];
      d[k + 3] = a * 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

/** A rocky, cratered look (Mercury, Moon, Pluto). */
function rocky(base: RGB, pal: Palette, seed: number, w: number) {
  const n = makeNoise(seed);
  const dark = mix(base, pal.ink, 0.55), light = mix(base, pal.star, 0.25);
  return paint(w, (x, y, z) => {
    const t = n(x * 3 + 7, y * 3, z * 3, 5);
    const pits = n(x * 14, y * 14 + 3, z * 14, 2);
    const k = clamp01(t * 1.25 - 0.1 - (pits > 0.72 ? 0.25 : 0));
    return [k < 0.5 ? mix(dark, base, k * 2) : mix(base, light, (k - 0.5) * 2), 1];
  });
}

/** Banded gas giant (Jupiter, Saturn) or soft ice giant (Uranus, Neptune). */
function banded(base: RGB, pal: Palette, seed: number, w: number, strength: number, bands: number) {
  const n = makeNoise(seed);
  const dark = mix(base, pal.ink, 0.45), light = mix(base, pal.star, 0.4);
  return paint(w, (x, y, z, lat) => {
    const warp = n(x * 2.5, y * 2.5, z * 2.5, 4) - 0.5;
    const b = Math.sin((lat + warp * 0.18) * bands) * 0.5 + 0.5;
    const fine = n(x * 9, y * 30, z * 9, 3) - 0.5;
    const k = clamp01(0.5 + (b - 0.5) * strength + fine * strength * 0.35);
    return [k < 0.5 ? mix(dark, base, k * 2) : mix(base, light, (k - 0.5) * 2), 1];
  });
}

function mars(base: RGB, pal: Palette, w: number) {
  const n = makeNoise(29);
  const dark = mix(base, pal.ink, 0.5), light = mix(base, pal.star, 0.2);
  return paint(w, (x, y, z, lat) => {
    const t = n(x * 2.6, y * 2.6, z * 2.6, 5);
    let c = t < 0.45 ? mix(dark, base, t / 0.45) : mix(base, light, clamp01((t - 0.45) / 0.55));
    const cap = Math.abs(lat) > 1.3 - (n(x * 6, y * 6, z * 6, 2) - 0.5) * 0.15;
    if (cap) c = mix(c, pal.star, 0.85);
    return [c, 1];
  });
}

function venus(base: RGB, pal: Palette, w: number) {
  const n = makeNoise(41);
  const light = mix(base, pal.star, 0.35), dark = mix(base, pal.ink, 0.2);
  return paint(w, (x, y, z, lat) => {
    const t = n(x * 2 + Math.sin(lat * 3), y * 6, z * 2, 5);
    return [mix(dark, light, t), 1];
  });
}

// Earth: real land from world-atlas, ocean shaded by latitude, ice caps.
let landRings: Promise<number[][][]> | null = null;
function loadLandRings(): Promise<number[][][]> {
  if (!landRings) {
    landRings = Promise.all([import("world-atlas/land-110m.json"), import("topojson-client")]).then(([mod, topo]) => {
      const atlas = ((mod as { default?: unknown }).default ?? mod) as import("topojson-client").Topology;
      const geo = topo.feature(atlas, atlas.objects.land);
      const features = geo.type === "FeatureCollection" ? geo.features : [geo];
      const rings: number[][][] = [];
      for (const f of features) {
        const g = f.geometry;
        if (!g) continue;
        const polys = g.type === "Polygon" ? [g.coordinates as number[][][]] : g.type === "MultiPolygon" ? (g.coordinates as number[][][][]) : [];
        for (const poly of polys) for (const ring of poly) rings.push(ring);
      }
      return rings;
    });
    landRings.catch(() => (landRings = null));
  }
  return landRings;
}

export async function earthTexture(pal: Palette, w: number): Promise<HTMLCanvasElement> {
  const ocean = pal.planets.Earth;
  const n = makeNoise(5);
  const deep = mix(ocean, pal.ink, 0.55);
  const c = paint(w, (x, y, z) => [mix(deep, mix(ocean, pal.ink, 0.25), n(x * 4, y * 4, z * 4, 3)), 1]);
  const ctx = c.getContext("2d")!;
  const h = w / 2;
  const px = (lon: number) => ((lon + 180) / 360) * w;
  const py = (lat: number) => ((90 - lat) / 180) * h;
  try {
    const rings = await loadLandRings();
    ctx.fillStyle = rgb(mix(pal.land, pal.ink, 0.35));
    for (const ring of rings) {
      ctx.beginPath();
      const span = Math.max(...ring.map((p) => p[0])) - Math.min(...ring.map((p) => p[0]));
      ring.forEach(([lon, lat], k) => (k ? ctx.lineTo(px(lon), py(lat)) : ctx.moveTo(px(lon), py(lat))));
      if (span > 350) {
        // Antarctica wraps the whole globe: close it along the pole.
        const last = ring[ring.length - 1], first = ring[0];
        ctx.lineTo(px(last[0]), py(-90));
        ctx.lineTo(px(first[0]), py(-90));
      }
      ctx.closePath();
      ctx.fill();
    }
  } catch {
    // Coastlines failed to load: the ocean-only globe still works.
  }
  // Polar ice.
  ctx.fillStyle = rgb(pal.star, 0.85);
  ctx.fillRect(0, 0, w, py(78));
  ctx.fillRect(0, py(-72), w, h - py(-72));
  return c;
}

export function cloudTexture(pal: Palette, w: number): HTMLCanvasElement {
  const n = makeNoise(73);
  return paint(w, (x, y, z) => {
    const t = n(x * 3.2, y * 3.2, z * 3.2, 5);
    return [pal.star, clamp01((t - 0.52) * 3.2) * 0.85];
  });
}

/** Saturn's ring bands, painted along the radius (u = inner → outer). */
export function ringTexture(pal: Palette): HTMLCanvasElement {
  const base = pal.planets.Saturn;
  const n = makeNoise(97);
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 8;
  const ctx = c.getContext("2d")!;
  for (let i = 0; i < 512; i++) {
    const u = i / 511;
    const cassini = u > 0.62 && u < 0.67; // the Cassini division
    const a = cassini ? 0.08 : clamp01(0.35 + n(u * 40, 0, 0, 3) * 0.6) * (u < 0.06 ? u / 0.06 : 1);
    ctx.fillStyle = rgb(mix(base, n(u * 9, 1, 1, 2) > 0.5 ? pal.star : pal.ink, 0.25), a);
    ctx.fillRect(i, 0, 1, 8);
  }
  return c;
}

/** Soft radial glow for the Sun and highlights. */
export function glowTexture(inner: RGB, outer: RGB): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, rgb(inner, 1));
  g.addColorStop(0.12, rgb(inner, 0.85));
  g.addColorStop(0.3, rgb(outer, 0.35));
  g.addColorStop(0.6, rgb(outer, 0.08));
  g.addColorStop(1, rgb(outer, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return c;
}

export function sunTexture(pal: Palette, w: number): HTMLCanvasElement {
  const n = makeNoise(3);
  return paint(w, (x, y, z) => {
    const t = n(x * 8, y * 8, z * 8, 4);
    return [t > 0.5 ? mix(pal.sunWarm, pal.sunCore, (t - 0.5) * 2) : mix(pal.sunEdge, pal.sunWarm, t * 2), 1];
  });
}

/** Surface painter for each body; async because Earth waits for coastlines. */
export function planetTexture(name: string, pal: Palette): Promise<HTMLCanvasElement> {
  const base = pal.planets[name] ?? pal.star;
  switch (name) {
    case "Mercury": return Promise.resolve(rocky(base, pal, 13, 256));
    case "Moon": return Promise.resolve(rocky(base, pal, 17, 512));
    case "Pluto": return Promise.resolve(rocky(base, pal, 19, 256));
    case "Venus": return Promise.resolve(venus(base, pal, 256));
    case "Earth": return earthTexture(pal, 1024);
    case "Mars": return Promise.resolve(mars(base, pal, 512));
    case "Jupiter": return Promise.resolve(banded(base, pal, 23, 512, 0.9, 14));
    case "Saturn": return Promise.resolve(banded(base, pal, 31, 512, 0.5, 12));
    case "Uranus": return Promise.resolve(banded(base, pal, 37, 256, 0.12, 6));
    case "Neptune": return Promise.resolve(banded(base, pal, 43, 256, 0.3, 8));
    default: return Promise.resolve(rocky(base, pal, 7, 256));
  }
}
