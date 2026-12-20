// components/orbit-live/colors.ts
// Reads the scene's colours from CSS variables in app/globals.css, so no
// colour is written in this component's code. Any CSS colour syntax works
// (hex, rgb(), color-mix()): the browser resolves it on a 1×1 canvas.

export type RGB = [number, number, number]; // 0–255

let probe: CanvasRenderingContext2D | null = null;

export function cssColor(name: string, el: Element = document.documentElement): RGB {
  const value = getComputedStyle(el).getPropertyValue(name).trim();
  if (!probe) {
    const c = document.createElement("canvas");
    c.width = c.height = 1;
    probe = c.getContext("2d", { willReadFrequently: true });
  }
  if (!probe || !value) return [255, 255, 255];
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = "white";
  probe.fillStyle = value;
  probe.fillRect(0, 0, 1, 1);
  const d = probe.getImageData(0, 0, 1, 1).data;
  return [d[0], d[1], d[2]];
}

/** rgb() string for canvas painting. */
export const rgb = (c: RGB, a = 1) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`;

/** Mixes two colours (k = 0 → a, 1 → b). Used for shades of one palette colour. */
export const mix = (a: RGB, b: RGB, k: number): RGB => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
  a[2] + (b[2] - a[2]) * k,
];

/** The palette the scene uses, all from existing variables. */
export function readPalette() {
  const v = (n: string) => cssColor(n);
  return {
    bg: v("--orrery-bg"),
    ink: v("--ink"),
    star: v("--starlight"),
    sunCore: v("--orrery-key-light"),
    sunWarm: v("--warning"),
    sunEdge: v("--last-light"),
    neo: v("--aurora"),
    pha: v("--warning"),
    main: v("--lavender"),
    comet: v("--verified"),
    shower: v("--twilight-lilac"),
    sat: v("--peach"),
    satGps: v("--aurora"),
    satStarlink: v("--lavender"),
    iss: v("--pink"),
    selected: v("--starlight"),
    leo: v("--aurora"),
    meo: v("--violet-dusk"),
    geo: v("--twilight-lilac"),
    land: v("--verified"),
    planets: {
      Mercury: v("--planet-mercury"),
      Venus: v("--planet-venus"),
      Earth: v("--planet-earth"),
      Mars: v("--planet-mars"),
      Jupiter: v("--planet-jupiter"),
      Saturn: v("--planet-saturn"),
      Uranus: v("--planet-uranus"),
      Neptune: v("--planet-neptune"),
      Pluto: v("--planet-pluto"),
      Moon: v("--planet-mercury"),
    } as Record<string, RGB>,
  };
}

export type Palette = ReturnType<typeof readPalette>;
