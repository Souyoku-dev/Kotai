// lib/orbit/types.ts
// Shared shapes for Orbit Live: what the /api/orbit/* routes send and the
// client scene reads. Every object keeps the source it came from and when.

/** Status of one upstream source, shown in the page's Sources list. */
export interface SourceStatus {
  id: string;
  name: string;
  url: string; // public page or API base, never a key
  ok: boolean;
  fetchedAt: string | null; // ISO time of the data we hold
  count?: number;
  error?: string;
}

/** Group used for colour and layer toggles. */
export type SmallBodyGroup = "neo" | "pha" | "main" | "comet";

/**
 * Heliocentric osculating elements, ecliptic J2000 (degrees, AU, Julian days TDB).
 * Asteroids carry a and ma at epoch; comets carry q and tp (a can be negative
 * or missing for hyperbolic and parabolic orbits).
 */
export interface Elements {
  e: number;
  q: number; // perihelion distance, AU
  i: number;
  om: number; // longitude of ascending node
  w: number; // argument of perihelion
  tp: number; // time of perihelion, JD
  epoch: number; // JD the elements are osculating at
}

export interface SmallBody {
  id: string; // designation used for search and close approach matching
  name: string; // display name, e.g. "1 Ceres" or "C/2025 K1 (ATLAS)"
  group: SmallBodyGroup;
  el: Elements;
  H?: number; // absolute magnitude (asteroids)
  M1?: number; // total absolute magnitude (comets)
  diameterKm?: number;
  orbitClass?: string; // JPL class code, e.g. APO, MBA, JFc
  source: string;
  sourceUrl: string;
  fetchedAt: string;
}

export interface SmallBodiesPayload {
  bodies: SmallBody[];
  sources: SourceStatus[];
}

/** One close approach to Earth. */
export interface CloseApproach {
  id: string; // designation
  name: string;
  timeUtc: string; // ISO
  distAu: number;
  distKm: number;
  vRelKms: number;
  h?: number;
  diameterM?: [number, number];
  hazardous?: boolean;
  source: "JPL CAD" | "NASA NeoWs";
  sourceUrl: string;
  fetchedAt: string;
}

export interface ApproachesPayload {
  approaches: CloseApproach[];
  sources: SourceStatus[];
}

/** CelesTrak OMM record, trimmed to what SGP4 needs. */
export interface OmmRecord {
  OBJECT_NAME: string;
  OBJECT_ID: string;
  EPOCH: string;
  MEAN_MOTION: number;
  ECCENTRICITY: number;
  INCLINATION: number;
  RA_OF_ASC_NODE: number;
  ARG_OF_PERICENTER: number;
  MEAN_ANOMALY: number;
  EPHEMERIS_TYPE: 0;
  CLASSIFICATION_TYPE: "U";
  NORAD_CAT_ID: number;
  ELEMENT_SET_NO: number;
  REV_AT_EPOCH: number;
  BSTAR: number;
  MEAN_MOTION_DOT: number;
  MEAN_MOTION_DDOT: number;
}

export type SatGroup = "stations" | "visual" | "gps-ops" | "starlink";

export interface SatelliteRecord {
  omm: OmmRecord;
  group: SatGroup;
  source: string;
  sourceUrl: string;
  fetchedAt: string;
}

export interface SatellitesPayload {
  satellites: SatelliteRecord[];
  sources: SourceStatus[];
}

/** ISS position from wheretheiss.at, used to cross-check our SGP4 result. */
export interface IssCheck {
  latitude: number;
  longitude: number;
  altitudeKm: number;
  velocityKmh: number;
  timestamp: string; // ISO time of the position
  source: "Where the ISS at?";
  sourceUrl: string;
  fetchedAt: string;
}

export interface IssPayload {
  iss: IssCheck | null;
  sources: SourceStatus[];
}

export interface MeteorShower {
  code: string; // IMO code, e.g. PER
  name: string;
  activity: { start: string; end: string }; // "MM-DD", may wrap the new year
  peakSolarLongitude: number; // degrees, J2000
  radiantRaDeg: number;
  radiantDecDeg: number;
  velocityKms: number;
  zhr: number;
  parent: string | null; // designation, e.g. "109P"
  parentName: string | null;
  parentOrbit: SmallBody | null; // filled by the route when JPL answers
}

export interface ShowersPayload {
  showers: MeteorShower[];
  sources: SourceStatus[];
}

export interface PlanetPosition {
  name: string;
  helioEclipticAu: [number, number, number];
  distanceFromEarthAu: number;
  distanceFromEarthKm: number;
  distanceFromSunAu: number;
}

export interface PlanetsPayload {
  date: string;
  planets: PlanetPosition[];
  sources: SourceStatus[];
}
