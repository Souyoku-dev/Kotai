// Planets, accents, data and formatters for the Orrery page (docs/orrery-spec.md,
// Appendix A), in English with English number format: "," thousands, "."
// decimals and the U+2212 minus sign. Every number is the spec's value.
// Index order is shared by PLANETS, DATA and the scene's DEFS.

export type Planet = { name: string; accentVar: string };

// Accent colours live in app/globals.css as --planet-* variables.
export const PLANETS: Planet[] = [
  { name: "Mercury", accentVar: "--planet-mercury" },
  { name: "Venus", accentVar: "--planet-venus" },
  { name: "Earth", accentVar: "--planet-earth" },
  { name: "Mars", accentVar: "--planet-mars" },
  { name: "Jupiter", accentVar: "--planet-jupiter" },
  { name: "Saturn", accentVar: "--planet-saturn" },
  { name: "Uranus", accentVar: "--planet-uranus" },
  { name: "Neptune", accentVar: "--planet-neptune" },
  { name: "Pluto", accentVar: "--planet-pluto" },
];
export const NAMES = PLANETS.map((p) => p.name);

type PlanetData = {
  atm?: [string, number][];
  atmText?: string;
  atmNote?: string;
  t: number[];
  tNote: string;
  g: number;
  moons: number;
  moonNote: string;
  r: number;
  days: number;
  orbit: [string, string];
};

export const DATA: PlanetData[] = [
  { atmText: "Exosphere", atmNote: "Traces of O₂ · Na · H₂", t: [-173, 427], tNote: "−173 °C at night", g: 3.7, moons: 0, moonNote: "No moons", r: 2440, days: 88, orbit: ["88", "days"] },
  { atm: [["CO₂", 96.5], ["N₂", 3.5]], t: [464], tNote: "Highest in the solar system", g: 8.87, moons: 0, moonNote: "No moons", r: 6052, days: 225, orbit: ["225", "days"] },
  { atm: [["N₂", 78], ["O₂", 21]], t: [15], tNote: "Surface average", g: 9.81, moons: 1, moonNote: "The Moon", r: 6371, days: 365.25, orbit: ["365", "days"] },
  { atm: [["CO₂", 95], ["N₂", 2.8]], t: [-63], tNote: "Surface average", g: 3.71, moons: 2, moonNote: "Phobos and Deimos", r: 3390, days: 687, orbit: ["687", "days"] },
  { atm: [["H₂", 90], ["He", 10]], t: [-110], tNote: "At the cloud tops", g: 24.79, moons: 115, moonNote: "Ganymede is the largest", r: 69911, days: 4333, orbit: ["11.9", "years"] },
  { atm: [["H₂", 96], ["He", 3]], t: [-140], tNote: "At the cloud tops", g: 10.44, moons: 293, moonNote: "Titan is the largest", r: 58232, days: 10759, orbit: ["29.4", "years"] },
  { atm: [["H₂", 83], ["He", 15], ["CH₄", 2]], t: [-195], tNote: "At the cloud tops", g: 8.69, moons: 29, moonNote: "Titania is the largest", r: 25362, days: 30687, orbit: ["84", "years"] },
  { atm: [["H₂", 80], ["He", 19], ["CH₄", 1.5]], t: [-200], tNote: "At the cloud tops", g: 11.15, moons: 16, moonNote: "Triton is the largest", r: 24622, days: 60190, orbit: ["165", "years"] },
  { atmText: "Thin", atmNote: "N₂ · CH₄ · CO", t: [-229], tNote: "Surface average", g: 0.62, moons: 5, moonNote: "Charon is the largest", r: 1188, days: 90560, orbit: ["248", "years"] },
];

// ── Formatters (English number style: "," thousands, "." decimals, U+2212 minus) ──
export const fmt = (n: number, d = 0) => {
  const [a, b] = Math.abs(n).toFixed(d).split(".");
  return (n < 0 ? "−" : "") + a.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (b ? "." + b : "");
};
const dec = (v: number) => (v % 1 ? 1 : 0);
export const pct = (v: number) => `${Math.max(0, Math.min(100, v)).toFixed(2)}%`;
const logPos = (d: number) => ((Math.log10(d) - Math.log10(50)) / (Math.log10(100000) - Math.log10(50))) * 100; // orbit: log scale 50 → 100,000 days
const tPos = (v: number) => ((v + 240) / 720) * 100; // temperature: linear −240 → +480 °C
export const pad = (n: number) => String(n).padStart(2, "0");
export const EASE = "cubic-bezier(.16,1,.3,1)";
export const MAXD = 8; // max moon dots drawn

// Earth reference ticks (constant): gravity 39.24% · radius 9.11% · orbit 26.16%
export const EARTH = { g: pct((9.81 / 25) * 100), r: pct((6371 / 69911) * 100), orbit: pct(logPos(365.25)) };

export function statVals(D: PlanetData, isEarth: boolean) {
  const [t0, t1 = t0] = D.t;
  return {
    atm: D.atm
      ? { big: fmt(D.atm[0][1], dec(D.atm[0][1])), unit: "% " + D.atm[0][0],
          note: D.atm.slice(1).map(([g, v]) => `${fmt(v, dec(v))}% ${g}`).join(" · "),
          segs: [0, 1, 2].map((k) => (D.atm![k] ? pct(D.atm![k][1]) : "0%")) } // ALWAYS 3 segment widths; unused = '0%'
      : { big: D.atmText!, unit: "", note: D.atmNote!, segs: ["0%", "0%", "0%"] },
    temp: { big: fmt(t1), unit: "°C", note: D.tNote, left: pct(tPos(t0)), width: `calc(${pct(tPos(t1) - tPos(t0))} + 3px)` },
    g: { big: fmt(D.g, 2), unit: "m/s²", fill: pct((D.g / 25) * 100), note: isEarth ? "Reference" : `${fmt(D.g / 9.81, 2)} × Earth` },
    moons: { big: fmt(D.moons), note: D.moonNote,
             filled: Math.min(D.moons, MAXD), // 0 → render ONE hollow dot instead
             more: D.moons > MAXD ? `+${fmt(D.moons - MAXD)}` : "" },
    r: { big: fmt(D.r), unit: "km", fill: pct((D.r / 69911) * 100), note: isEarth ? "Reference" : `${fmt(D.r / 6371, 2)} × Earth` },
    orbit: { big: D.orbit[0], unit: D.orbit[1], fill: pct(logPos(D.days)),
             note: isEarth ? "Reference" : D.days < 1000 ? `${fmt(D.days / 365.25, 2)} Earth years` : `${fmt(D.days)} Earth days` },
  };
}
