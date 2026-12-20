// Minimal types for topojson-client (the package ships none).
// Only `feature` is used, to turn world-atlas TopoJSON into GeoJSON for the ISS map.
declare module "topojson-client" {
  type Position = number[];
  export type GeoGeometry =
    | { type: "Polygon"; coordinates: Position[][] }
    | { type: "MultiPolygon"; coordinates: Position[][][] }
    | { type: string; coordinates?: unknown };
  export type GeoFeature = { type: "Feature"; geometry: GeoGeometry | null; properties: unknown };
  export type GeoFeatureCollection = { type: "FeatureCollection"; features: GeoFeature[] };
  export interface Topology {
    type: "Topology";
    objects: Record<string, unknown>;
    arcs: number[][][];
    transform?: { scale: [number, number]; translate: [number, number] };
  }
  export function feature(topology: Topology, object: unknown): GeoFeature | GeoFeatureCollection;
}
