// components/orbit-live/model.ts
// Shared shapes for the Orbit Live shell (React) and scene (Three.js).

import type { SatRec } from "satellite.js";
import type { Prepared } from "@/lib/orbit/kepler";
import type { GalileanName, PlanetName } from "@/lib/orbit/ephemeris";
import type { MeteorShower, SatelliteRecord, SmallBody, SmallBodyGroup } from "@/lib/orbit/types";

export type View = "solar" | "earth";
export type Scale = "readable" | "true";

export type ObjRef =
  | { kind: "sun" }
  | { kind: "planet"; name: PlanetName }
  | { kind: "moon"; name: "Moon" | GalileanName }
  | { kind: "small"; index: number }
  | { kind: "sat"; index: number }
  | { kind: "shower"; code: string };

export const refKey = (r: ObjRef | null): string =>
  !r
    ? ""
    : r.kind === "sun"
      ? "sun"
      : r.kind === "planet" || r.kind === "moon"
        ? `${r.kind}:${r.name}`
        : r.kind === "shower"
          ? `shower:${r.code}`
          : `${r.kind}:${r.index}`;

export interface Layers {
  planets: boolean;
  moons: boolean;
  asteroids: boolean;
  phas: boolean;
  comets: boolean;
  showers: boolean;
  satellites: boolean;
  orbits: boolean;
  labels: boolean;
}

export const DEFAULT_LAYERS: Layers = {
  planets: true,
  moons: true,
  asteroids: true,
  phas: true,
  comets: true,
  showers: true,
  satellites: true,
  orbits: true,
  labels: true,
};

export interface SmallBodyItem {
  body: SmallBody;
  prep: Prepared;
  group: SmallBodyGroup;
}

export interface SatItem {
  rec: SatelliteRecord;
  satrec: SatRec;
  isIss: boolean;
}

export interface ShowerItem {
  shower: MeteorShower;
  prep: Prepared | null;
}

/** Simulation clock shared by the shell and the scene. Times are Unix ms. */
export interface Clock {
  now(): number;
}

/** How far from the real date SGP4 element sets stay useful. */
export const SAT_VALID_DAYS = 30;
