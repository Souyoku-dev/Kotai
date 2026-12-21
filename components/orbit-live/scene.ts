// components/orbit-live/scene.ts
// The Orbit Live Three.js scene, plain and imperative (like the Orrery's).
// Two views share one renderer: SOLAR SYSTEM (heliocentric, ecliptic J2000,
// "readable" log-ish or "true" linear distance scale) and EARTH ORBIT
// (geocentric equatorial: Earth, the Moon, satellites, LEO/MEO/GEO shells).
// Asteroids and comets are one InstancedMesh; satellites another. Positions
// come from astronomy-engine (planets, moons), Kepler's equation (small
// bodies) and SGP4 via satellite.js (satellites), for the clock's date.
//
// Axes: ecliptic or equatorial (x, y, z) → three (x, z, −y), so north is up.

import type * as ThreeNS from "three";
import type { OrbitControls as OrbitControlsT } from "three/addons/controls/OrbitControls.js";
import { gstime, propagate } from "satellite.js";
import { julianDay, positionAt, prepare, elementsFromState, sampleOrbit, type Prepared } from "@/lib/orbit/kepler";
import {
  GALILEAN,
  PLANETS,
  RADIUS_KM,
  eqjToEcl,
  galileanEcl,
  helioEcl,
  helioStateEcl,
  moonGeo,
  rotationAxis,
  sunGeoEqj,
  type PlanetName,
  type Vec3,
} from "@/lib/orbit/ephemeris";
import type { Palette, RGB } from "./colors";
import { cloudTexture, glowTexture, planetTexture, ringTexture, sunTexture } from "./textures";
import {
  DEFAULT_LAYERS,
  SAT_VALID_DAYS,
  type Clock,
  type Layers,
  type ObjRef,
  type SatItem,
  type Scale,
  type ShowerItem,
  type SmallBodyItem,
  type View,
} from "./model";

type Three = typeof ThreeNS;

export interface SceneOptions {
  palette: Palette;
  clock: Clock;
  reducedMotion: boolean;
  onPick: (ref: ObjRef | null) => void;
  onFocus?: (ref: ObjRef) => void;
  onStats?: (s: { fps: number; satsHidden: boolean }) => void;
}

export interface SceneApi {
  setView(v: View): void;
  setScale(s: Scale): void;
  setLayers(l: Layers): void;
  setSmallBodies(items: SmallBodyItem[]): void;
  setSatellites(items: SatItem[]): void;
  setShowers(items: ShowerItem[]): void;
  select(ref: ObjRef | null): void;
  focus(ref: ObjRef): void;
  resetCamera(): void;
  dispose(): void;
}

// ── Scales ──────────────────────────────────────────────────────────────────
const READABLE_K = 40, READABLE_R0 = 0.35;
const distScale = (scale: Scale, r: number) =>
  scale === "true" ? READABLE_K * r : READABLE_K * Math.log1p(r / READABLE_R0);
const planetDisplayR = (km: number) => 0.6 + 1.2 * Math.log1p(km / 3000);
const EARTH_UNIT_KM = 1000; // Earth view: 1 unit = 1,000 km, true scale
const EARTH_R = RADIUS_KM.Earth / EARTH_UNIT_KM;

const SIZE_PX = { neo: 2.6, pha: 3.6, main: 2.0, comet: 4.2 } as const;

const POINT_VERT = /* glsl */ `
uniform vec2 uViewport;
uniform float uPixelRatio;
varying vec3 vColor;
varying vec2 vUv;
void main() {
  vec4 mv = modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.0);
  float px = instanceMatrix[0][0];
  vec4 clip = projectionMatrix * mv;
  clip.xy += position.xy * px * uPixelRatio * 2.0 / uViewport * clip.w;
  gl_Position = clip;
  vUv = position.xy;
  #ifdef USE_INSTANCING_COLOR
    vColor = instanceColor;
  #else
    vColor = vec3(1.0);
  #endif
}`;
const POINT_FRAG = /* glsl */ `
varying vec3 vColor;
varying vec2 vUv;
void main() {
  float d = length(vUv) * 2.0;
  float a = smoothstep(1.0, 0.45, d);
  if (a < 0.02) discard;
  gl_FragColor = vec4(vColor * (1.0 + 0.5 * (1.0 - d)), a);
}`;
const RIM_VERT = /* glsl */ `
varying vec3 vN; varying vec3 vV;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal);
  vV = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}`;
const RIM_FRAG = /* glsl */ `
uniform vec3 uColor; uniform float uPower; uniform float uStrength;
varying vec3 vN; varying vec3 vV;
void main() {
  float f = pow(1.0 - max(dot(vN, vV), 0.0), uPower) * uStrength;
  gl_FragColor = vec4(uColor * f, f);
}`;

interface PlanetRec {
  name: PlanetName | "Moon" | (typeof GALILEAN)[number];
  holder: ThreeNS.Group; // positioned in the scene
  tilt: ThreeNS.Group; // spin axis
  mesh: ThreeNS.Mesh;
  clouds?: ThreeNS.Mesh;
  r: number; // display radius
  orbitR: number; // typical display distance from the Sun, for label fading
}

interface LabelRec {
  key: string;
  el: HTMLSpanElement;
  near: number;
  far: number;
  pos: () => ThreeNS.Vector3 | null;
  layer: () => boolean;
  view: View;
}

export function createOrbitScene(
  THREE: Three,
  OrbitControls: typeof OrbitControlsT,
  el: HTMLElement,
  labelsEl: HTMLElement,
  opts: SceneOptions,
): SceneApi {
  const { palette: pal, clock } = opts;
  const RM = opts.reducedMotion;
  // Phones and low-power devices: lower pixel ratio and fewer background stars.
  const LITE = matchMedia("(max-width: 767px), (pointer: coarse)").matches || (navigator.hardwareConcurrency || 8) <= 4;
  let view: View = "solar";
  let scale: Scale = "readable";
  let layers: Layers = { ...DEFAULT_LAYERS };
  let selected: ObjRef | null = null;
  let disposed = false;

  // Colours: built-in materials want sRGB-correct Colors; the point shader and
  // vertex colours take raw values (no conversion), so they match the CSS.
  const col = (c: RGB) => new THREE.Color().setRGB(c[0] / 255, c[1] / 255, c[2] / 255, THREE.SRGBColorSpace);
  const rawCol = (c: RGB) => new THREE.Color().setRGB(c[0] / 255, c[1] / 255, c[2] / 255, THREE.LinearSRGBColorSpace);

  // ── Renderer, camera, controls ─────────────────────────────────────────────
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, LITE ? 1.5 : 2));
  renderer.setClearColor(col(pal.bg));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const canvas = renderer.domElement;
  canvas.style.cssText = "display:block;width:100%;height:100%;touch-action:none;outline:none";
  canvas.setAttribute("aria-hidden", "true");
  el.appendChild(canvas);
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const toTex = (c: HTMLCanvasElement) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = aniso;
    return t;
  };

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 20000);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = !RM;
  controls.dampingFactor = 0.08;
  controls.rotateSpeed = 0.6;
  controls.zoomSpeed = 1.1;
  controls.screenSpacePanning = true;

  const solarRoot = new THREE.Group();
  const earthRoot = new THREE.Group();
  scene.add(solarRoot, earthRoot);
  earthRoot.visible = false;

  // ── Background stars (follow the camera, so they stay at infinity) ─────────
  const stars = (() => {
    let s = 7;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const n = LITE ? 2200 : 4000, pos = new Float32Array(n * 3), colArr = new Float32Array(n * 3);
    const base = col(pal.star), tint = col(pal.main);
    for (let i = 0; i < n; i++) {
      const u = rnd() * 2 - 1, th = rnd() * Math.PI * 2, rr = Math.sqrt(1 - u * u);
      pos.set([rr * Math.cos(th) * 9000, u * 9000, rr * Math.sin(th) * 9000], i * 3);
      const b = 0.15 + Math.pow(rnd(), 3) * 0.85;
      const c = base.clone().lerp(tint, rnd() * 0.4).multiplyScalar(b);
      colArr.set([c.r, c.g, c.b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(colArr, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, depthWrite: false }));
    pts.frustumCulled = false;
    pts.renderOrder = -1;
    scene.add(pts);
    return pts;
  })();

  // ── Sun ────────────────────────────────────────────────────────────────────
  const sunMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1, 48, 24),
    new THREE.MeshBasicMaterial({ map: toTex(sunTexture(pal, 256)), toneMapped: false }),
  );
  const sunGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: toTex(glowTexture(pal.sunCore, pal.sunWarm)),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
    }),
  );
  solarRoot.add(sunMesh, sunGlow);
  const sunLight = new THREE.PointLight(col(pal.sunCore), 2.6, 0, 0);
  solarRoot.add(sunLight, new THREE.AmbientLight(col(pal.star), 0.07));

  // ── Planets and moons ─────────────────────────────────────────────────────
  const sphere = new THREE.SphereGeometry(1, 48, 24);
  const loadMap = (mat: ThreeNS.MeshStandardMaterial, name: string) => {
    planetTexture(name, pal).then((c) => {
      if (disposed) return;
      mat.map = toTex(c);
      mat.color.set(0xffffff);
      mat.needsUpdate = true;
    });
  };
  const makeBody = (name: PlanetRec["name"], r: number, parent: ThreeNS.Object3D, texName = name as string): PlanetRec => {
    const holder = new THREE.Group();
    const tilt = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: col(pal.planets[texName] ?? pal.main), roughness: 0.95, metalness: 0 });
    const mesh = new THREE.Mesh(sphere, mat);
    mesh.scale.setScalar(r);
    tilt.add(mesh);
    holder.add(tilt);
    parent.add(holder);
    loadMap(mat, texName);
    return { name, holder, tilt, mesh, r, orbitR: 0 };
  };
  const rimMaterial = (c: RGB, power: number, strength: number) =>
    new THREE.ShaderMaterial({
      vertexShader: RIM_VERT,
      fragmentShader: RIM_FRAG,
      uniforms: { uColor: { value: rawCol(c) }, uPower: { value: power }, uStrength: { value: strength } },
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
    });

  const planets = new Map<PlanetName, PlanetRec>();
  for (const name of PLANETS) planets.set(name, makeBody(name, planetDisplayR(RADIUS_KM[name]), solarRoot));
  const cloudMat = new THREE.MeshStandardMaterial({ map: toTex(cloudTexture(pal, 512)), transparent: true, depthWrite: false, roughness: 1 });
  const solarEarth = planets.get("Earth")!;
  solarEarth.clouds = new THREE.Mesh(sphere, cloudMat);
  solarEarth.clouds.scale.setScalar(solarEarth.r * 1.015);
  solarEarth.tilt.add(solarEarth.clouds);
  const earthRim = new THREE.Mesh(sphere, rimMaterial(pal.planets.Earth, 3, 1.1));
  earthRim.scale.setScalar(solarEarth.r * 1.06);
  solarEarth.tilt.add(earthRim);
  // Saturn's rings in its equator plane (inner 1.24, outer 2.27 Saturn radii).
  const saturn = planets.get("Saturn")!;
  {
    const inner = 1.24, outer = 2.27;
    const g = new THREE.RingGeometry(inner, outer, 128, 1);
    const uv = g.attributes.uv, p = g.attributes.position;
    for (let k = 0; k < uv.count; k++) {
      const rr = Math.hypot(p.getX(k), p.getY(k));
      uv.setXY(k, (rr - inner) / (outer - inner), 0.5);
    }
    const ring = new THREE.Mesh(
      g,
      new THREE.MeshStandardMaterial({ map: toTex(ringTexture(pal)), transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 1 }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.scale.setScalar(saturn.r);
    saturn.tilt.add(ring);
  }
  const solarMoon = makeBody("Moon", planetDisplayR(RADIUS_KM.Moon) * 0.8, solarRoot);
  const galileans = GALILEAN.map((n) => makeBody(n, 0.55, solarRoot, "Mercury"));

  // ── Planet orbits (osculating, from astronomy-engine's state at load) ─────
  const planetOrbitPrep = new Map<PlanetName, Prepared>();
  {
    const now = new Date(clock.now());
    for (const name of PLANETS) {
      const s = helioStateEcl(name, now);
      planetOrbitPrep.set(name, prepare(elementsFromState(s.r, s.v, julianDay(now))));
    }
  }
  const orbitGroup = new THREE.Group();
  solarRoot.add(orbitGroup);

  // ── Helpers: ecliptic AU → scene ───────────────────────────────────────────
  const tmp = new THREE.Vector3();
  const mapHelio = (x: number, y: number, z: number, out: ThreeNS.Vector3) => {
    const r = Math.hypot(x, y, z);
    const k = r > 0 ? distScale(scale, r) / r : 0;
    return out.set(x * k, z * k, -y * k);
  };
  const lineFromAu = (pts: Float64Array, mat: ThreeNS.Material, dashed = false) => {
    const n = pts.length / 3, arr = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) {
      mapHelio(pts[k * 3], pts[k * 3 + 1], pts[k * 3 + 2], tmp);
      arr[k * 3] = tmp.x; arr[k * 3 + 1] = tmp.y; arr[k * 3 + 2] = tmp.z;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    const line = new THREE.Line(g, mat);
    if (dashed) line.computeLineDistances();
    line.frustumCulled = false;
    return line;
  };
  const disposeChildren = (g: ThreeNS.Object3D) => {
    for (const c of [...g.children]) {
      g.remove(c);
      const m = c as ThreeNS.Line;
      m.geometry?.dispose();
      (m.material as ThreeNS.Material | undefined)?.dispose();
    }
  };
  function buildPlanetOrbits() {
    disposeChildren(orbitGroup);
    for (const name of PLANETS) {
      const pts = sampleOrbit(planetOrbitPrep.get(name)!, name === "Pluto" ? 360 : 240);
      orbitGroup.add(
        lineFromAu(pts, new THREE.LineBasicMaterial({ color: col(pal.planets[name]), transparent: true, opacity: 0.38, depthWrite: false })),
      );
      const p = planetOrbitPrep.get(name)!;
      planets.get(name)!.orbitR = distScale(scale, p.a);
    }
  }

  // ── Small bodies: one InstancedMesh of billboards ─────────────────────────
  let small: SmallBodyItem[] = [];
  let smallMesh: ThreeNS.InstancedMesh | null = null;
  let smallPos = new Float32Array(0); // scene positions
  let smallAu = new Float64Array(0); // heliocentric AU (for tails)
  const pointMat = () =>
    new THREE.ShaderMaterial({
      vertexShader: POINT_VERT,
      fragmentShader: POINT_FRAG,
      uniforms: { uViewport: { value: new THREE.Vector2(1, 1) }, uPixelRatio: { value: renderer.getPixelRatio() } },
      transparent: true,
      depthWrite: false,
    });
  const pointMats: ThreeNS.ShaderMaterial[] = [];
  const quad = new THREE.PlaneGeometry(1, 1);
  const tailMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  let tails: ThreeNS.LineSegments | null = null;
  let cometIdx: number[] = [];
  const cometOrbits = new THREE.Group();
  solarRoot.add(cometOrbits);

  function smallVisible(g: SmallBodyItem["group"]) {
    return g === "comet" ? layers.comets : g === "pha" ? layers.phas : layers.asteroids;
  }

  function setSmallBodies(items: SmallBodyItem[]) {
    small = items;
    if (smallMesh) {
      solarRoot.remove(smallMesh);
      smallMesh.dispose();
    }
    const n = Math.max(1, items.length);
    const mat = pointMat();
    pointMats.push(mat);
    smallMesh = new THREE.InstancedMesh(quad, mat, n);
    smallMesh.frustumCulled = false;
    smallMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const palCol = { neo: pal.neo, pha: pal.pha, main: pal.main, comet: pal.comet } as const;
    items.forEach((it, k) => smallMesh!.setColorAt(k, rawCol(palCol[it.group])));
    if (!items.length) smallMesh.count = 0;
    smallMesh.renderOrder = 2;
    solarRoot.add(smallMesh);
    smallPos = new Float32Array(n * 3);
    smallAu = new Float64Array(n * 3);
    // Comet tails: two vertices per comet, bright at the head, fading to nothing.
    cometIdx = items.flatMap((it, k) => (it.group === "comet" ? [k] : []));
    if (tails) {
      solarRoot.remove(tails);
      tails.geometry.dispose();
    }
    const tg = new THREE.BufferGeometry();
    tg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(cometIdx.length * 6), 3).setUsage(THREE.DynamicDrawUsage));
    const tc = new Float32Array(cometIdx.length * 6);
    const head = col(pal.comet);
    for (let k = 0; k < cometIdx.length; k++) tc.set([head.r, head.g, head.b, 0, 0, 0], k * 6);
    tg.setAttribute("color", new THREE.BufferAttribute(tc, 3));
    tails = new THREE.LineSegments(tg, tailMat);
    tails.frustumCulled = false;
    solarRoot.add(tails);
    buildCometOrbits();
  }
  function buildCometOrbits() {
    disposeChildren(cometOrbits);
    const mat = new THREE.LineBasicMaterial({ color: col(pal.comet), transparent: true, opacity: 0.12, depthWrite: false });
    for (const k of cometIdx) cometOrbits.add(lineFromAu(sampleOrbit(small[k].prep, 96, 40), mat));
  }

  // ── Meteor shower parent orbits (dotted) ──────────────────────────────────
  let showers: ShowerItem[] = [];
  const showerGroup = new THREE.Group();
  solarRoot.add(showerGroup);
  function buildShowers() {
    disposeChildren(showerGroup);
    for (const s of showers) {
      if (!s.prep) continue;
      const on = selected?.kind === "shower" && selected.code === s.shower.code;
      const line = lineFromAu(
        sampleOrbit(s.prep, 240, 40),
        new THREE.LineDashedMaterial({ color: col(pal.shower), dashSize: 1.2, gapSize: 1.6, transparent: true, opacity: on ? 1 : 0.45, depthWrite: false }),
        true,
      );
      line.userData.code = s.shower.code;
      showerGroup.add(line);
    }
  }

  // ── Selected object's own orbit ───────────────────────────────────────────
  const selOrbit = new THREE.Group();
  scene.add(selOrbit);
  function buildSelectedOrbit() {
    disposeChildren(selOrbit);
    if (!selected) return;
    if (selected.kind === "small" && small[selected.index]) {
      const it = small[selected.index];
      const c = it.group === "pha" ? pal.pha : it.group === "comet" ? pal.comet : it.group === "main" ? pal.main : pal.neo;
      const line = lineFromAu(sampleOrbit(it.prep, 360, 60), new THREE.LineBasicMaterial({ color: col(c), transparent: true, opacity: 0.85, depthWrite: false }));
      selOrbit.add(line);
      selOrbit.userData.view = "solar";
    } else if (selected.kind === "sat" && sats[selected.index]) {
      const it = sats[selected.index];
      const periodMin = (2 * Math.PI) / it.satrec.no; // satrec.no is rad/min
      const t0 = clock.now(), n = 180, arr: number[] = [];
      for (let k = 0; k <= n; k++) {
        const pv = propagate(it.satrec, new Date(t0 + (k / n) * periodMin * 60_000));
        const p = pv?.position;
        if (!p || typeof p === "boolean") continue;
        arr.push(p.x / EARTH_UNIT_KM, p.z / EARTH_UNIT_KM, -p.y / EARTH_UNIT_KM);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(arr), 3));
      const line = new THREE.Line(g, new THREE.LineBasicMaterial({ color: col(it.isIss ? pal.iss : pal.sat), transparent: true, opacity: 0.8 }));
      line.frustumCulled = false;
      selOrbit.add(line);
      selOrbit.userData.view = "earth";
    } else if (selected.kind === "shower") {
      buildShowers();
    }
  }

  // ── Earth view ────────────────────────────────────────────────────────────
  const earthGeo = makeBody("Earth", EARTH_R, earthRoot);
  const earthClouds = new THREE.Mesh(sphere, cloudMat);
  earthClouds.scale.setScalar(EARTH_R * 1.012);
  earthGeo.tilt.add(earthClouds);
  const earthRim2 = new THREE.Mesh(sphere, rimMaterial(pal.planets.Earth, 3, 1.1));
  earthRim2.scale.setScalar(EARTH_R * 1.04);
  earthGeo.tilt.add(earthRim2);
  const geoMoon = makeBody("Moon", RADIUS_KM.Moon / EARTH_UNIT_KM, earthRoot);
  const sunDirLight = new THREE.DirectionalLight(col(pal.sunCore), 2.6);
  earthRoot.add(sunDirLight, new THREE.AmbientLight(col(pal.star), 0.06));
  const shells: { r: number; c: RGB; label: string }[] = [
    { r: EARTH_R + 2.0, c: pal.leo, label: "LEO · up to 2,000 km" },
    { r: 26.56, c: pal.meo, label: "MEO · GPS 20,200 km" },
    { r: 42.164, c: pal.geo, label: "GEO · 35,786 km" },
  ];
  const shellGroup = new THREE.Group();
  earthRoot.add(shellGroup);
  for (const s of shells) {
    const pts: number[] = [];
    for (let k = 0; k <= 256; k++) {
      const a = (k / 256) * Math.PI * 2;
      pts.push(Math.cos(a) * s.r, 0, Math.sin(a) * s.r);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pts), 3));
    shellGroup.add(new THREE.Line(g, new THREE.LineBasicMaterial({ color: col(s.c), transparent: true, opacity: 0.55, depthWrite: false })));
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(s.r, 64, 32),
      new THREE.MeshBasicMaterial({ color: col(s.c), transparent: true, opacity: s.r < 10 ? 0.05 : 0.025, depthWrite: false, side: THREE.BackSide }),
    );
    shellGroup.add(shell);
  }

  // ── Satellites: one InstancedMesh, SGP4 in chunks per frame ───────────────
  let sats: SatItem[] = [];
  let satMesh: ThreeNS.InstancedMesh | null = null;
  let satPos = new Float32Array(0);
  let satOk = new Uint8Array(0);
  let satCursor = 0;
  let satsHidden = false;
  const SAT_CHUNK = 300;
  function setSatellites(items: SatItem[]) {
    sats = items;
    if (satMesh) {
      earthRoot.remove(satMesh);
      satMesh.dispose();
    }
    const n = Math.max(1, items.length);
    const mat = pointMat();
    pointMats.push(mat);
    satMesh = new THREE.InstancedMesh(quad, mat, n);
    satMesh.frustumCulled = false;
    satMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    items.forEach((it, k) => {
      const c = it.isIss ? pal.iss : it.rec.group === "gps-ops" ? pal.satGps : it.rec.group === "starlink" ? pal.satStarlink : pal.sat;
      satMesh!.setColorAt(k, rawCol(c));
    });
    if (!items.length) satMesh.count = 0;
    satMesh.renderOrder = 2;
    earthRoot.add(satMesh);
    satPos = new Float32Array(n * 3);
    satOk = new Uint8Array(n);
    satCursor = 0;
    // First full pass now, so the view is complete as soon as it opens.
    propagateSats(new Date(clock.now()), items.length);
  }
  function propagateSats(date: Date, count: number) {
    for (let c = 0; c < count && sats.length; c++) {
      const k = satCursor;
      satCursor = (satCursor + 1) % sats.length;
      const pv = propagate(sats[k].satrec, date);
      const p = pv?.position;
      if (!p || typeof p === "boolean" || !Number.isFinite(p.x)) {
        satOk[k] = 0;
        continue;
      }
      satOk[k] = 1;
      satPos[k * 3] = p.x / EARTH_UNIT_KM;
      satPos[k * 3 + 1] = p.z / EARTH_UNIT_KM;
      satPos[k * 3 + 2] = -p.y / EARTH_UNIT_KM;
    }
  }

  // ── Per-frame updates ─────────────────────────────────────────────────────
  const Y_UP = new THREE.Vector3(0, 1, 0);
  const qTmp = new THREE.Quaternion();
  const vA = new THREE.Vector3();
  const au: number[] = [0, 0, 0];
  const planetPos = new Map<string, ThreeNS.Vector3>();
  const keyPos = (k: string) => {
    let v = planetPos.get(k);
    if (!v) planetPos.set(k, (v = new THREE.Vector3()));
    return v;
  };

  const orient = (rec: PlanetRec, name: PlanetName | "Moon", date: Date, eclFrame: boolean) => {
    try {
      const ax = rotationAxis(name, date);
      const n = eclFrame ? eqjToEcl(ax.north) : ([ax.north.x, ax.north.y, ax.north.z] as Vec3);
      vA.set(n[0], n[2], -n[1]).normalize();
      qTmp.setFromUnitVectors(Y_UP, vA);
      rec.tilt.quaternion.copy(qTmp);
      rec.mesh.rotation.y = (ax.spin * Math.PI) / 180;
    } catch {
      /* body without an axis model: leave it upright */
    }
  };

  function updateSolar(date: Date, jd: number) {
    const sunR = scale === "true" ? 2.6 : 5;
    sunMesh.scale.setScalar(sunR);
    sunGlow.scale.setScalar(sunR * 9);
    keyPos("sun").set(0, 0, 0);
    const earthAu = helioEcl("Earth", date);
    for (const name of PLANETS) {
      const rec = planets.get(name)!;
      const p = name === "Earth" ? earthAu : helioEcl(name, date);
      mapHelio(p[0], p[1], p[2], rec.holder.position);
      keyPos(`planet:${name}`).copy(rec.holder.position);
      rec.holder.visible = layers.planets;
      orient(rec, name, date, true);
    }
    if (solarEarth.clouds) solarEarth.clouds.rotation.y = solarEarth.mesh.rotation.y * 1.02;
    // The Moon, pushed out from Earth so it can be seen (sizes and the Moon's distance are not to scale).
    const m = moonGeo(date).ecl;
    const ml = Math.hypot(m[0], m[1], m[2]);
    const off = solarEarth.r + 2.4;
    solarMoon.holder.position.copy(solarEarth.holder.position).add(vA.set(m[0] / ml, m[2] / ml, -m[1] / ml).multiplyScalar(off));
    solarMoon.holder.visible = layers.moons && layers.planets;
    solarMoon.mesh.lookAt(solarEarth.holder.position);
    solarMoon.mesh.rotateY(-Math.PI / 2);
    keyPos("moon:Moon").copy(solarMoon.holder.position);
    // Jupiter's large moons, spread out on a log-ish scale around Jupiter.
    const jup = planets.get("Jupiter")!;
    const gm = galileanEcl(date);
    GALILEAN.forEach((name, k) => {
      const v = gm[name], d = Math.hypot(v[0], v[1], v[2]);
      const o = jup.r * 1.35 + 4.2 * Math.sqrt(d / 0.0126);
      galileans[k].holder.position.copy(jup.holder.position).add(vA.set(v[0] / d, v[2] / d, -v[1] / d).multiplyScalar(o));
      galileans[k].holder.visible = layers.moons && layers.planets;
      keyPos(`moon:${name}`).copy(galileans[k].holder.position);
    });
    orbitGroup.visible = layers.orbits && layers.planets;
    showerGroup.visible = layers.showers;
    cometOrbits.visible = layers.orbits && layers.comets;

    // Small bodies.
    if (smallMesh && small.length) {
      const arr = smallMesh.instanceMatrix.array as Float32Array;
      for (let k = 0; k < small.length; k++) {
        const it = small[k];
        const o = k * 16;
        if (!smallVisible(it.group)) {
          arr[o] = 0;
          continue;
        }
        positionAt(it.prep, jd, au);
        smallAu[k * 3] = au[0]; smallAu[k * 3 + 1] = au[1]; smallAu[k * 3 + 2] = au[2];
        mapHelio(au[0], au[1], au[2], tmp);
        smallPos[k * 3] = tmp.x; smallPos[k * 3 + 1] = tmp.y; smallPos[k * 3 + 2] = tmp.z;
        const sel = selected?.kind === "small" && selected.index === k;
        arr[o] = SIZE_PX[it.group] * (sel ? 2.2 : 1);
        arr[o + 12] = tmp.x; arr[o + 13] = tmp.y; arr[o + 14] = tmp.z; arr[o + 15] = 1;
      }
      smallMesh.instanceMatrix.needsUpdate = true;
    }
    if (tails) {
      const pa = tails.geometry.attributes.position.array as Float32Array;
      for (let c = 0; c < cometIdx.length; c++) {
        const k = cometIdx[c];
        const r = Math.hypot(smallAu[k * 3], smallAu[k * 3 + 1], smallAu[k * 3 + 2]);
        const show = layers.comets && r > 0 && r < 6;
        const hx = smallPos[k * 3], hy = smallPos[k * 3 + 1], hz = smallPos[k * 3 + 2];
        const len = show ? Math.min(20, 9 / Math.max(r, 0.3)) : 0; // tails grow near the Sun
        const hl = Math.hypot(hx, hy, hz) || 1;
        pa.set([hx, hy, hz, hx + (hx / hl) * len, hy + (hy / hl) * len, hz + (hz / hl) * len], c * 6);
      }
      tails.geometry.attributes.position.needsUpdate = true;
      tails.visible = layers.comets;
    }
  }

  function updateEarth(date: Date) {
    const gmst = gstime(date) as unknown as number;
    earthGeo.tilt.quaternion.identity();
    earthGeo.mesh.rotation.y = gmst;
    earthClouds.rotation.y = gmst * 1.0005;
    keyPos("planet:Earth").set(0, 0, 0);
    const m = moonGeo(date).eqjKm;
    geoMoon.holder.position.set(m[0] / EARTH_UNIT_KM, m[2] / EARTH_UNIT_KM, -m[1] / EARTH_UNIT_KM);
    geoMoon.holder.visible = layers.moons;
    geoMoon.mesh.lookAt(0, 0, 0);
    geoMoon.mesh.rotateY(-Math.PI / 2);
    keyPos("moon:Moon").copy(geoMoon.holder.position);
    const s = sunGeoEqj(date);
    sunDirLight.position.set(s[0], s[2], -s[1]).normalize().multiplyScalar(200);
    shellGroup.visible = layers.orbits;

    satsHidden = Math.abs(date.getTime() - Date.now()) > SAT_VALID_DAYS * 86_400_000;
    if (satMesh && sats.length) {
      satMesh.visible = layers.satellites && !satsHidden;
      if (satMesh.visible) {
        propagateSats(date, Math.min(SAT_CHUNK, sats.length));
        const arr = satMesh.instanceMatrix.array as Float32Array;
        for (let k = 0; k < sats.length; k++) {
          const o = k * 16;
          if (!satOk[k]) {
            arr[o] = 0;
            continue;
          }
          const sel = selected?.kind === "sat" && selected.index === k;
          arr[o] = (sats[k].isIss ? 7 : 2.6) * (sel ? 1.8 : 1);
          arr[o + 12] = satPos[k * 3]; arr[o + 13] = satPos[k * 3 + 1]; arr[o + 14] = satPos[k * 3 + 2]; arr[o + 15] = 1;
        }
        satMesh.instanceMatrix.needsUpdate = true;
      }
    }
    if (selected?.kind === "sat" && selOrbit.children.length && date.getTime() - (selOrbit.userData.builtAt ?? 0) > 0) {
      // Rebuild the drawn track when the sim has moved a few minutes from it.
      if (Math.abs(date.getTime() - (selOrbit.userData.builtAt ?? 0)) > 5 * 60_000) {
        buildSelectedOrbit();
        selOrbit.userData.builtAt = date.getTime();
      }
    }
  }

  // ── World position of any object (for labels, picking and the camera) ─────
  const posOut = new THREE.Vector3();
  function worldOf(ref: ObjRef | null): ThreeNS.Vector3 | null {
    if (!ref) return null;
    switch (ref.kind) {
      case "sun":
        return view === "solar" ? posOut.set(0, 0, 0) : null;
      case "planet":
        if (view === "earth") return ref.name === "Earth" ? posOut.set(0, 0, 0) : null;
        return posOut.copy(keyPos(`planet:${ref.name}`));
      case "moon":
        if (view === "earth" && ref.name !== "Moon") return null;
        return posOut.copy(keyPos(`moon:${ref.name}`));
      case "small":
        if (view !== "solar" || !small[ref.index]) return null;
        return posOut.set(smallPos[ref.index * 3], smallPos[ref.index * 3 + 1], smallPos[ref.index * 3 + 2]);
      case "sat":
        if (view !== "earth" || !satOk[ref.index]) return null;
        return posOut.set(satPos[ref.index * 3], satPos[ref.index * 3 + 1], satPos[ref.index * 3 + 2]);
      case "shower": {
        const s = showers.find((x) => x.shower.code === ref.code);
        if (view !== "solar" || !s?.prep) return null;
        positionAt(s.prep, julianDay(clock.now()), au);
        return mapHelio(au[0], au[1], au[2], posOut);
      }
    }
  }
  function displayRadius(ref: ObjRef): number {
    if (ref.kind === "sun") return scale === "true" ? 2.6 : 5;
    if (ref.kind === "planet") return view === "earth" ? EARTH_R : planets.get(ref.name)!.r;
    if (ref.kind === "moon") return view === "earth" ? geoMoon.r : ref.name === "Moon" ? solarMoon.r : 0.55;
    return 0;
  }

  // ── Labels (HTML overlay, fading with distance) ───────────────────────────
  const labels: LabelRec[] = [];
  const addLabel = (key: string, text: string, v: View, near: number, far: number, pos: () => ThreeNS.Vector3 | null, layer: () => boolean, cls = "") => {
    const span = document.createElement("span");
    span.className = `ol-label ${cls}`;
    span.textContent = text;
    labelsEl.appendChild(span);
    labels.push({ key, el: span, near, far, pos, layer, view: v });
  };
  addLabel("sun", "Sun", "solar", 4000, 9000, () => posOut.set(0, 0, 0), () => true, "ol-label--sun");
  for (const name of PLANETS) {
    // near/far for planets are worked out from their orbit size in updateLabels.
    addLabel(`planet:${name}`, name, "solar", 0, 0, () => posOut.copy(keyPos(`planet:${name}`)), () => layers.planets, "ol-label--planet");
  }
  addLabel("moon:Moon", "Moon", "solar", 45, 110, () => posOut.copy(keyPos("moon:Moon")), () => layers.planets && layers.moons);
  for (const g of GALILEAN) addLabel(`moon:${g}`, g, "solar", 30, 70, () => posOut.copy(keyPos(`moon:${g}`)), () => layers.planets && layers.moons);
  addLabel("e:moon", "Moon", "earth", 5000, 9000, () => posOut.copy(keyPos("moon:Moon")), () => layers.moons, "ol-label--planet");
  shells.forEach((s, k) =>
    addLabel(`shell:${k}`, s.label, "earth", 160 + s.r * 3, 400 + s.r * 6, () => posOut.set(s.r * 0.7071, 0, s.r * 0.7071), () => layers.orbits, "ol-label--shell"),
  );
  addLabel("iss", "ISS", "earth", 5000, 9000, () => {
    const k = sats.findIndex((s) => s.isIss);
    return k >= 0 && satOk[k] && !satsHidden && layers.satellites ? posOut.set(satPos[k * 3], satPos[k * 3 + 1], satPos[k * 3 + 2]) : null;
  }, () => layers.satellites, "ol-label--iss");
  const selLabel = document.createElement("span");
  selLabel.className = "ol-label ol-label--selected";
  const selRing = document.createElement("span");
  selRing.className = "ol-ring";
  labelsEl.append(selLabel, selRing);
  let selName = "";

  const proj = new THREE.Vector3();
  let vw = 1, vh = 1;
  function toScreen(p: ThreeNS.Vector3): [number, number, boolean] {
    proj.copy(p).project(camera);
    return [(proj.x * 0.5 + 0.5) * vw, (-proj.y * 0.5 + 0.5) * vh, proj.z < 1 && proj.z > -1];
  }
  function updateLabels() {
    for (const l of labels) {
      let near = l.near, far = l.far;
      if (l.key.startsWith("planet:")) {
        const rec = planets.get(l.key.slice(7) as PlanetName)!;
        near = Math.max(90, rec.orbitR * 4.5);
        far = near * 2.6;
      }
      const p = l.view === view && layers.labels && l.layer() ? l.pos() : null;
      if (!p) {
        l.el.style.opacity = "0";
        continue;
      }
      const d = camera.position.distanceTo(p);
      const op = Math.max(0, Math.min(1, 1 - (d - near) / Math.max(1, far - near)));
      const [x, y, on] = toScreen(p);
      if (!on || op <= 0.01) {
        l.el.style.opacity = "0";
        continue;
      }
      l.el.style.opacity = op.toFixed(2);
      l.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    }
    const sp = worldOf(selected);
    if (sp) {
      const [x, y, on] = toScreen(sp);
      const rr = selected ? displayRadius(selected) : 0;
      const d = camera.position.distanceTo(sp);
      const px = rr > 0 ? (rr / (d * Math.tan((camera.fov * Math.PI) / 360))) * (vh / 2) : 0;
      const ring = Math.max(14, px * 2 + 12);
      selRing.style.opacity = on ? "1" : "0";
      selRing.style.width = selRing.style.height = `${ring}px`;
      selRing.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
      selLabel.style.opacity = on && layers.labels ? "1" : "0";
      selLabel.textContent = selName;
      selLabel.style.transform = `translate3d(${(x + ring / 2 + 4).toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    } else {
      selRing.style.opacity = "0";
      selLabel.style.opacity = "0";
    }
  }

  // ── Camera focus and fly-to ───────────────────────────────────────────────
  let focusRef: ObjRef | null = null;
  let fly: { t0: number; dur: number; fromT: ThreeNS.Vector3; fromD: number; toD: number } | null = null;
  const lastTarget = new THREE.Vector3();
  function focusDistance(ref: ObjRef): number {
    const r = displayRadius(ref);
    if (ref.kind === "sun") return scale === "true" ? 120 : 90;
    if (r > 0) return r * (view === "earth" && ref.kind === "planet" ? 9 : 7);
    return view === "earth" ? 12 : 14;
  }
  function focus(ref: ObjRef) {
    const p = worldOf(ref);
    if (!p) return;
    focusRef = ref;
    const toD = focusDistance(ref);
    if (RM) {
      fly = null;
      const dir = vA.copy(camera.position).sub(controls.target).normalize();
      controls.target.copy(p);
      camera.position.copy(p).addScaledVector(dir, toD);
      lastTarget.copy(p);
    } else {
      fly = { t0: performance.now(), dur: 1300, fromT: controls.target.clone(), fromD: camera.position.distanceTo(controls.target), toD };
    }
    opts.onFocus?.(ref);
  }
  const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  function updateFocus() {
    if (!focusRef) return;
    const p = worldOf(focusRef);
    if (!p) return;
    if (fly) {
      const t = Math.min(1, (performance.now() - fly.t0) / fly.dur);
      const k = ease(t);
      const dir = vA.copy(camera.position).sub(controls.target).normalize();
      controls.target.lerpVectors(fly.fromT, p, k);
      camera.position.copy(controls.target).addScaledVector(dir, fly.fromD + (fly.toD - fly.fromD) * k);
      lastTarget.copy(controls.target);
      if (t >= 1) fly = null;
      return;
    }
    // Follow the object as it moves: shift camera and target together.
    vA.copy(p).sub(lastTarget);
    controls.target.add(vA);
    camera.position.add(vA);
    lastTarget.copy(controls.target);
  }
  const releaseFocus = () => {
    // A user drag or zoom on the empty sky keeps following; a pan stops it.
    fly = null;
  };
  controls.addEventListener("start", releaseFocus);

  function resetCamera() {
    focusRef = null;
    fly = null;
    if (view === "solar") {
      controls.target.set(0, 0, 0);
      if (scale === "true") camera.position.set(0, 900, 1500);
      else camera.position.set(0, 190, 300);
      controls.minDistance = 1.5;
      controls.maxDistance = scale === "true" ? 7000 : 2200;
    } else {
      controls.target.set(0, 0, 0);
      camera.position.set(0, 28, 70);
      controls.minDistance = EARTH_R * 1.25;
      controls.maxDistance = 1600;
    }
    lastTarget.copy(controls.target);
    controls.update();
  }

  // ── Picking ───────────────────────────────────────────────────────────────
  const scr = new THREE.Vector3();
  function pick(cx: number, cy: number): ObjRef | null {
    const rect = canvas.getBoundingClientRect();
    const x = cx - rect.left, y = cy - rect.top;
    let best: ObjRef | null = null, bestD = Infinity;
    const consider = (ref: ObjRef, p: ThreeNS.Vector3 | null, extraPx: number) => {
      if (!p) return;
      const [sx, sy, on] = toScreen(p);
      if (!on) return;
      const d = Math.hypot(sx - x, sy - y);
      const rr = displayRadius(ref);
      const pr = rr > 0 ? (rr / (camera.position.distanceTo(p) * Math.tan((camera.fov * Math.PI) / 360))) * (vh / 2) : 0;
      const score = d - pr;
      if (score < extraPx && score < bestD) {
        bestD = score;
        best = ref;
      }
    };
    const dot = matchMedia("(pointer: coarse)").matches ? 16 : 9;
    if (view === "solar") {
      consider({ kind: "sun" }, posOut.set(0, 0, 0), dot);
      if (layers.planets) for (const n of PLANETS) consider({ kind: "planet", name: n }, keyPos(`planet:${n}`).clone(), dot);
      if (layers.planets && layers.moons) {
        consider({ kind: "moon", name: "Moon" }, keyPos("moon:Moon").clone(), dot);
        for (const g of GALILEAN) consider({ kind: "moon", name: g }, keyPos(`moon:${g}`).clone(), dot);
      }
      for (let k = 0; k < small.length; k++) {
        if (!smallVisible(small[k].group)) continue;
        consider({ kind: "small", index: k }, scr.set(smallPos[k * 3], smallPos[k * 3 + 1], smallPos[k * 3 + 2]), dot * 0.8);
      }
    } else {
      consider({ kind: "planet", name: "Earth" }, posOut.set(0, 0, 0), dot);
      if (layers.moons) consider({ kind: "moon", name: "Moon" }, keyPos("moon:Moon").clone(), dot);
      if (layers.satellites && !satsHidden)
        for (let k = 0; k < sats.length; k++) {
          if (!satOk[k]) continue;
          consider({ kind: "sat", index: k }, scr.set(satPos[k * 3], satPos[k * 3 + 1], satPos[k * 3 + 2]), dot * 0.8);
        }
    }
    return best;
  }
  // A tap selects; a drag, or any pinch with a second finger, never does.
  // Fingers wobble more than a mouse, so touch gets a wider tap allowance.
  let down: { x: number; y: number } | null = null;
  let fingers = 0;
  let pinched = false;
  const onDown = (e: PointerEvent) => {
    fingers++;
    if (fingers > 1) pinched = true;
    else pinched = false;
    down = { x: e.clientX, y: e.clientY };
  };
  const onUp = (e: PointerEvent) => {
    fingers = Math.max(0, fingers - 1);
    const slop = e.pointerType === "touch" ? 12 : 5;
    if (pinched || !down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > slop) return;
    const ref = pick(e.clientX, e.clientY);
    opts.onPick(ref);
  };
  const onDbl = (e: MouseEvent) => {
    const ref = pick(e.clientX, e.clientY);
    if (ref) {
      opts.onPick(ref);
      focus(ref);
    }
  };
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointerup", onUp);
  const onCancel = () => {
    fingers = Math.max(0, fingers - 1);
    pinched = true;
  };
  canvas.addEventListener("pointercancel", onCancel);
  canvas.addEventListener("dblclick", onDbl);

  // ── Size ──────────────────────────────────────────────────────────────────
  const resize = () => {
    const w = el.clientWidth || 1, h = el.clientHeight || 1;
    vw = w;
    vh = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const pr = renderer.getPixelRatio();
    for (const m of pointMats) {
      (m.uniforms.uViewport.value as ThreeNS.Vector2).set(w * pr, h * pr);
      m.uniforms.uPixelRatio.value = pr;
    }
  };
  const ro = new ResizeObserver(resize);
  ro.observe(el);

  // ── Loop ──────────────────────────────────────────────────────────────────
  let raf = 0, frames = 0, statT = performance.now();
  function frame() {
    if (disposed) return;
    raf = requestAnimationFrame(frame);
    const t = clock.now();
    const date = new Date(t);
    if (view === "solar") updateSolar(date, julianDay(t));
    else updateEarth(date);
    updateFocus();
    controls.update();
    stars.position.copy(camera.position);
    for (const m of pointMats) {
      const v = m.uniforms.uViewport.value as ThreeNS.Vector2;
      if (v.x <= 1) resize();
    }
    if (selOrbit.children.length) selOrbit.visible = selOrbit.userData.view === view;
    renderer.render(scene, camera);
    updateLabels();
    frames++;
    const now = performance.now();
    if (now - statT > 1000) {
      opts.onStats?.({ fps: Math.round((frames * 1000) / (now - statT)), satsHidden });
      frames = 0;
      statT = now;
    }
  }

  buildPlanetOrbits();
  resize();
  resetCamera();
  raf = requestAnimationFrame(frame);

  return {
    setView(v) {
      if (v === view) return;
      view = v;
      solarRoot.visible = v === "solar";
      earthRoot.visible = v === "earth";
      resetCamera();
    },
    setScale(s) {
      if (s === scale) return;
      scale = s;
      buildPlanetOrbits();
      buildCometOrbits();
      buildShowers();
      buildSelectedOrbit();
      if (view === "solar") {
        const keep = focusRef;
        resetCamera();
        updateSolar(new Date(clock.now()), julianDay(clock.now()));
        if (keep) focus(keep);
      }
    },
    setLayers(l) {
      layers = { ...l };
    },
    setSmallBodies: setSmallBodies,
    setSatellites: setSatellites,
    setShowers(items) {
      showers = items;
      buildShowers();
    },
    select(ref) {
      const prevShower = selected?.kind === "shower" || ref?.kind === "shower";
      selected = ref;
      selName = ref ? nameOf(ref) : "";
      buildSelectedOrbit();
      selOrbit.userData.builtAt = clock.now();
      if (prevShower) buildShowers();
    },
    focus,
    resetCamera,
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onCancel);
      canvas.removeEventListener("dblclick", onDbl);
      controls.dispose();
      scene.traverse((o) => {
        const m = o as ThreeNS.Mesh;
        m.geometry?.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) {
          for (const v of Object.values(mat)) if (v && (v as ThreeNS.Texture).isTexture) (v as ThreeNS.Texture).dispose();
          mat.dispose();
        }
      });
      renderer.dispose();
      canvas.remove();
      labelsEl.replaceChildren();
    },
  };

  function nameOf(ref: ObjRef): string {
    switch (ref.kind) {
      case "sun": return "Sun";
      case "planet": return ref.name;
      case "moon": return ref.name;
      case "small": return small[ref.index]?.body.name ?? "";
      case "sat": return sats[ref.index]?.rec.omm.OBJECT_NAME ?? "";
      case "shower": return showers.find((s) => s.shower.code === ref.code)?.shower.name ?? "";
    }
  }
}
