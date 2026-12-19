"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export interface NebulaPalette {
  duskBlue: string;
  violetDusk: string;
  twilightLilac: string;
  horizonPink: string;
  lastLight: string;
  ink: string;
  starlight: string;
}

interface NebulaPlantsProps {
  spinGroupRef: React.RefObject<THREE.Group | null>;
  palette: NebulaPalette;
  reducedMotion: boolean;
  scrollProgressRef: React.MutableRefObject<number>;
  scrollVelocityRef: React.MutableRefObject<number>;
  readyKey: number;
}

const SEED = 20261219;
const VINE_COUNT = 3;
const VINE_TUBULAR_SEGS = 150;
const VINE_RADIAL_SEGS = 7;
const FLOWER_TS = [0.1, 0.3, 0.5, 0.7, 0.88]; // My City, India, Earth, Orbit, Deep Space

function createRng(seed: number) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Tapered TubeGeometry: thicker at neck (t=0), thinner lower down (t=1)
function createTaperedTubeGeometry(
  curve: THREE.CatmullRomCurve3,
  tubularSegments: number,
  radiusStart: number,
  radiusEnd: number,
  radialSegments: number
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  const vertex = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, P);
    const radius = radiusStart + (radiusEnd - radiusStart) * Math.pow(t, 0.75);
    const nVec = frames.normals[i];
    const bVec = frames.binormals[i];

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);

      N.x = cos * nVec.x + sin * bVec.x;
      N.y = cos * nVec.y + sin * bVec.y;
      N.z = cos * nVec.z + sin * bVec.z;
      N.normalize();

      vertex.x = P.x + radius * N.x;
      vertex.y = P.y + radius * N.y;
      vertex.z = P.z + radius * N.z;

      positions.push(vertex.x, vertex.y, vertex.z);
      normals.push(N.x, N.y, N.z);
      uvs.push(t, j / radialSegments);
    }
  }

  for (let j = 1; j <= tubularSegments; j++) {
    for (let i = 1; i <= radialSegments; i++) {
      const a = (radialSegments + 1) * (j - 1) + (i - 1);
      const b = (radialSegments + 1) * j + (i - 1);
      const c = (radialSegments + 1) * j + i;
      const d = (radialSegments + 1) * (j - 1) + i;
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  return geo;
}

// Curved alien heart/teardrop leaf geometry
function createHeartLeafGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(0.032, 0.015, 0.046, 0.058, 0.016, 0.095);
  shape.quadraticCurveTo(0, 0.115, 0, 0.125);
  shape.quadraticCurveTo(0, 0.115, -0.016, 0.095);
  shape.bezierCurveTo(-0.046, 0.058, -0.032, 0.015, 0, 0);

  const geo = new THREE.ShapeGeometry(shape, 7);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = Math.min(1, Math.max(0, y / 0.125));
    // Gentle outward cup + longitudinal droop
    const z = Math.sin(t * Math.PI) * 0.018 - Math.abs(x) * 0.22;
    pos.setZ(i, z);
  }
  geo.computeVertexNormals();
  return geo;
}

// Curved translucent petal geometry (vertex-coloured lilac base -> horizon-pink edge)
function createPetalGeometry(
  baseColor: THREE.Color,
  edgeColor: THREE.Color
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(0.085, 0.21, 3, 6);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = (y + 0.105) / 0.21; // 0 = base, 1 = tip
    const widthProfile = Math.sin(Math.pow(t, 0.7) * Math.PI);
    const nx = x * (0.28 + widthProfile * 1.15);
    const ny = t * 0.21;
    // Gentle spoon cup + delicate backward curl at tip
    const cup = (1 - Math.pow(nx / 0.06, 2)) * 0.018 * Math.sin(t * Math.PI);
    const curl = -Math.pow(t, 2.2) * 0.055;
    pos.setXYZ(i, nx, ny, cup + curl);

    tmp.copy(baseColor).lerp(edgeColor, Math.pow(t, 0.75));
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

function createBudGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 7; i++) {
    const t = i / 7;
    const r = Math.sin(t * Math.PI) * (0.42 + 0.58 * (1 - t * 0.4)) * 0.032;
    pts.push(new THREE.Vector2(Math.max(0.0005, r), t * 0.095));
  }
  return new THREE.LatheGeometry(pts, 8);
}

// Glowing longitudinal veins + Fresnel rim for creeper vine bark
function applyVineVeinsShader(
  material: THREE.MeshPhysicalMaterial,
  veinColor: THREE.Color
) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uVeinColor = { value: veinColor };
    shader.vertexShader =
      `varying vec2 vVineUv;\n` +
      shader.vertexShader.replace(
        "#include <uv_vertex>",
        "#include <uv_vertex>\nvVineUv = uv;"
      );
    shader.fragmentShader =
      `uniform vec3 uVeinColor;\nvarying vec2 vVineUv;\n` +
      shader.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        float veinWave = abs(sin((vVineUv.y * 6.28318 * 3.0) + sin(vVineUv.x * 38.0) * 0.55));
        float veinStripe = smoothstep(0.92, 0.995, 1.0 - veinWave);
        float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.5);
        totalEmissiveRadiance += uVeinColor * (veinStripe * 0.95 + fresnel * 0.35);`
      );
  };
}

function applyFresnelRim(
  material: THREE.MeshPhysicalMaterial,
  rimColor: THREE.Color,
  strength = 0.7
) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uRimColor = { value: rimColor };
    shader.fragmentShader =
      `uniform vec3 uRimColor;\n` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>
      float fresnelTerm = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.3);
      totalEmissiveRadiance += uRimColor * fresnelTerm * ${strength.toFixed(2)};`
    );
  };
}

const SPORE_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uReducedMotion;
  uniform float uFlowerOpen[5];

  attribute vec3 aColor;
  attribute float aSize;
  attribute float aPhase;
  attribute float aSpeed;
  attribute float aFlower;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    int fIdx = int(clamp(floor(aFlower + 0.5), 0.0, 4.0));
    float openVal = uFlowerOpen[fIdx];

    float life = uReducedMotion > 0.5 ? 0.35 : fract(uTime * aSpeed + aPhase);
    vec3 pos = position;

    if (uReducedMotion < 0.5) {
      pos.y += life * 0.65;
      pos.x += sin(life * 6.28318 + aPhase * 5.0) * 0.07;
      pos.z += cos(life * 5.2 + aPhase * 4.0) * 0.07;
    }

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float fadeIn = smoothstep(0.0, 0.14, life);
    float fadeOut = 1.0 - smoothstep(0.45, 1.0, life);
    float pulse = uReducedMotion > 0.5 ? 1.0 : (0.7 + 0.3 * sin(uTime * 2.2 + aPhase * 12.0));

    float distScale = 3.0 / max(1.0, -mvPosition.z);
    gl_PointSize = clamp(aSize * uPixelRatio * distScale * (0.75 + 0.25 * pulse), 1.0, 26.0);

    vColor = aColor;
    vAlpha = fadeIn * fadeOut * pulse * openVal * 0.92;
  }
`;

const SPORE_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord * 2.0 - 1.0;
    float r = length(uv);
    if (r > 1.0) discard;

    float halo = pow(1.0 - r, 2.2);
    float core = smoothstep(0.42, 0.0, r);
    vec3 col = mix(vColor, vec3(1.0), core * 0.55);
    float alpha = halo * vAlpha;
    if (alpha < 0.005) discard;

    gl_FragColor = vec4(col, alpha);
  }
`;

interface VineRecord {
  mesh: THREE.Mesh;
  totalIndices: number;
}

interface SideTendrilRecord {
  group: THREE.Group;
  tAlong: number;
  baseQuat: THREE.Quaternion;
  phase: number;
  growth: number;
}

interface LeafRecord {
  tAlong: number;
  baseMatrix: THREE.Matrix4;
  phase: number;
  growth: number;
  vel: number;
  color: THREE.Color;
}

interface BudRecord {
  tAlong: number;
  baseMatrix: THREE.Matrix4;
  phase: number;
  growth: number;
}

interface FlowerRecord {
  group: THREE.Group;
  tAlong: number;
  openProgress: number;
  baseScale: number;
  phase: number;
  petalLayers: {
    pivot: THREE.Group;
    closedAngle: number;
    openAngle: number;
    delay: number;
  }[][];
  coreMesh: THREE.Mesh;
  initialOpen: boolean;
}

export function NebulaPlants({
  spinGroupRef,
  palette,
  reducedMotion,
  scrollProgressRef,
  scrollVelocityRef,
  readyKey,
}: NebulaPlantsProps) {
  const vineGrowthRef = useRef(reducedMotion ? 1 : 0.22);
  const vineRecordsRef = useRef<VineRecord[]>([]);
  const tendrilRecordsRef = useRef<SideTendrilRecord[]>([]);
  const leafRecordsRef = useRef<LeafRecord[]>([]);
  const budRecordsRef = useRef<BudRecord[]>([]);
  const flowerRecordsRef = useRef<FlowerRecord[]>([]);
  const leafMeshRef = useRef<THREE.InstancedMesh | null>(null);
  const budMeshRef = useRef<THREE.InstancedMesh | null>(null);
  const sporeMatRef = useRef<THREE.ShaderMaterial | null>(null);

  const tmpQuat = useMemo(() => new THREE.Quaternion(), []);
  const tmpEuler = useMemo(() => new THREE.Euler(), []);
  const tmpMat = useMemo(() => new THREE.Matrix4(), []);
  const tmpScale = useMemo(() => new THREE.Vector3(), []);
  const tmpPos = useMemo(() => new THREE.Vector3(), []);
  const tmpDecompQuat = useMemo(() => new THREE.Quaternion(), []);

  const assets = useMemo(() => {
    const ink = new THREE.Color(palette.ink);
    const duskBlue = new THREE.Color(palette.duskBlue);
    const violetDusk = new THREE.Color(palette.violetDusk);
    const twilightLilac = new THREE.Color(palette.twilightLilac);
    const horizonPink = new THREE.Color(palette.horizonPink);
    const lastLight = new THREE.Color(palette.lastLight);
    const starlight = new THREE.Color(palette.starlight);

    const barkColor = ink.clone().lerp(violetDusk, 0.42);
    const vineMat = new THREE.MeshPhysicalMaterial({
      color: barkColor,
      roughness: 0.42,
      metalness: 0.08,
      clearcoat: 0.75,
      clearcoatRoughness: 0.22,
    });
    applyVineVeinsShader(vineMat, twilightLilac);

    const tendrilMat = new THREE.MeshPhysicalMaterial({
      color: violetDusk,
      roughness: 0.3,
      metalness: 0.05,
      clearcoat: 0.8,
      emissive: twilightLilac,
      emissiveIntensity: 0.28,
    });
    applyFresnelRim(tendrilMat, twilightLilac, 0.6);

    const leafMat = new THREE.MeshPhysicalMaterial({
      color: starlight,
      transparent: true,
      opacity: 0.78,
      roughness: 0.28,
      clearcoat: 0.7,
      side: THREE.DoubleSide,
      emissive: violetDusk,
      emissiveIntensity: 0.2,
    });
    applyFresnelRim(leafMat, twilightLilac, 0.65);

    const petalMat = new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.86,
      roughness: 0.22,
      clearcoat: 0.9,
      iridescence: 0.9,
      iridescenceIOR: 1.5,
      side: THREE.DoubleSide,
      emissive: horizonPink,
      emissiveIntensity: 0.16,
    });
    applyFresnelRim(petalMat, starlight, 0.65);

    const coreMat = new THREE.MeshPhysicalMaterial({
      color: lastLight,
      emissive: lastLight,
      emissiveIntensity: 1.15,
      roughness: 0.15,
      clearcoat: 1,
    });

    const filamentMat = new THREE.MeshBasicMaterial({
      color: twilightLilac,
    });

    const filamentTipMat = new THREE.MeshBasicMaterial({
      color: lastLight,
    });

    const budMat = new THREE.MeshPhysicalMaterial({
      color: horizonPink,
      emissive: twilightLilac,
      emissiveIntensity: 0.38,
      roughness: 0.22,
      clearcoat: 0.9,
    });
    applyFresnelRim(budMat, starlight, 0.55);

    const sporeMat = new THREE.ShaderMaterial({
      vertexShader: SPORE_VERTEX_SHADER,
      fragmentShader: SPORE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: 1 },
        uReducedMotion: { value: reducedMotion ? 1 : 0 },
        uFlowerOpen: { value: [1, 0, 0, 0, 0] },
      },
    });

    const leafGeo = createHeartLeafGeometry();
    const petalGeo = createPetalGeometry(twilightLilac, horizonPink);
    const budGeo = createBudGeometry();
    const coreGeo = new THREE.SphereGeometry(0.052, 12, 10);
    const filamentGeo = new THREE.CylinderGeometry(0.0028, 0.004, 0.13, 5);
    filamentGeo.translate(0, 0.065, 0);
    const filamentTipGeo = new THREE.SphereGeometry(0.009, 6, 6);

    return {
      violetDusk,
      twilightLilac,
      horizonPink,
      lastLight,
      duskBlue,
      vineMat,
      tendrilMat,
      leafMat,
      petalMat,
      coreMat,
      filamentMat,
      filamentTipMat,
      budMat,
      sporeMat,
      leafGeo,
      petalGeo,
      budGeo,
      coreGeo,
      filamentGeo,
      filamentTipGeo,
    };
  }, [palette, reducedMotion]);

  useEffect(() => {
    sporeMatRef.current = assets.sporeMat;
    return () => {
      assets.vineMat.dispose();
      assets.tendrilMat.dispose();
      assets.leafMat.dispose();
      assets.petalMat.dispose();
      assets.coreMat.dispose();
      assets.filamentMat.dispose();
      assets.filamentTipMat.dispose();
      assets.budMat.dispose();
      assets.sporeMat.dispose();
      assets.leafGeo.dispose();
      assets.petalGeo.dispose();
      assets.budGeo.dispose();
      assets.coreGeo.dispose();
      assets.filamentGeo.dispose();
      assets.filamentTipGeo.dispose();
    };
  }, [assets]);

  useEffect(() => {
    if (reducedMotion) {
      vineGrowthRef.current = 1;
    }
  }, [reducedMotion]);

  // Build wrapped creeper vines, side tendrils, alien leaves, buds, 5 blooming flowers, and spores
  useEffect(() => {
    const spinGroup = spinGroupRef.current;
    if (!spinGroup) return;

    spinGroup.updateMatrixWorld(true);
    const invSpin = new THREE.Matrix4().copy(spinGroup.matrixWorld).invert();

    const vertMeshes: THREE.Mesh[] = [];
    const vertSamples: { x: number; y: number; z: number; radius: number }[] = [];

    spinGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        if (!mesh.geometry?.attributes?.position) return;
        vertMeshes.push(mesh);

        const box = new THREE.Box3().setFromObject(mesh);
        const center = new THREE.Vector3();
        const size = new THREE.Vector3();
        box.getCenter(center).applyMatrix4(invSpin);
        box.getSize(size);
        const r = Math.max(0.18, Math.max(size.x, size.z) * 0.42);
        vertSamples.push({ x: center.x, y: center.y, z: center.z, radius: r });
      }
    });

    if (vertSamples.length < 3) return;

    // Sort top -> bottom (descending y)
    vertSamples.sort((a, b) => b.y - a.y);

    const floraRoot = new THREE.Group();
    floraRoot.name = "nebula-vines-root";
    const disposedGeos: THREE.BufferGeometry[] = [];
    const vineRecords: VineRecord[] = [];
    const tendrilRecords: SideTendrilRecord[] = [];
    const leafRecords: LeafRecord[] = [];
    const budRecords: BudRecord[] = [];
    const flowerRecords: FlowerRecord[] = [];

    const sporePositions: number[] = [];
    const sporeColors: number[] = [];
    const sporeSizes: number[] = [];
    const sporePhases: number[] = [];
    const sporeSpeeds: number[] = [];
    const sporeFlowers: number[] = [];

    const raycaster = new THREE.Raycaster();
    const rng = createRng(SEED);
    const upAxis = new THREE.Vector3(0, 1, 0);
    const tmpWorldOrigin = new THREE.Vector3();
    const tmpWorldDir = new THREE.Vector3();
    const tmpHitLocal = new THREE.Vector3();

    const vineCurves: THREE.CatmullRomCurve3[] = [];
    const numPoints = Math.max(24, vertSamples.length * 2);

    // 1. Build 3 spiraling creeper vines around the spine centreline
    for (let v = 0; v < VINE_COUNT; v++) {
      const phase = (v / VINE_COUNT) * Math.PI * 2;
      const pts: THREE.Vector3[] = [];

      for (let i = 0; i <= numPoints; i++) {
        const t = i / numPoints;
        const fIdx = t * (vertSamples.length - 1);
        const i0 = Math.floor(fIdx);
        const i1 = Math.min(vertSamples.length - 1, i0 + 1);
        const frac = fIdx - i0;

        const cx = vertSamples[i0].x + (vertSamples[i1].x - vertSamples[i0].x) * frac;
        const cy = vertSamples[i0].y + (vertSamples[i1].y - vertSamples[i0].y) * frac;
        const cz = vertSamples[i0].z + (vertSamples[i1].z - vertSamples[i0].z) * frac;
        const baseR =
          vertSamples[i0].radius +
          (vertSamples[i1].radius - vertSamples[i0].radius) * frac;

        // ~1 turn per 3.5 vertebrae
        const turns = vertSamples.length / 3.5;
        const angle = phase + t * turns * Math.PI * 2;
        const gapDip = Math.sin(t * vertSamples.length * Math.PI * 2) * 0.025;
        let r = baseR + 0.045 + gapDip;

        const px = cx + Math.cos(angle) * r;
        const pz = cz + Math.sin(angle) * r;

        // Raycast from outside inward toward centreline to guarantee vine never clips into bone
        tmpWorldOrigin.set(cx + Math.cos(angle) * (baseR + 0.8), cy, cz + Math.sin(angle) * (baseR + 0.8));
        tmpWorldDir.set(-Math.cos(angle), 0, -Math.sin(angle)).normalize();
        tmpWorldOrigin.applyMatrix4(spinGroup.matrixWorld);
        tmpWorldDir.transformDirection(spinGroup.matrixWorld).normalize();
        raycaster.set(tmpWorldOrigin, tmpWorldDir);
        raycaster.far = baseR + 0.85;

        const hits = raycaster.intersectObjects(vertMeshes, false);
        if (hits.length > 0) {
          tmpHitLocal.copy(hits[0].point).applyMatrix4(invSpin);
          const hitR = Math.hypot(tmpHitLocal.x - cx, tmpHitLocal.z - cz);
          r = Math.max(r, hitR + 0.026);
        }

        pts.push(new THREE.Vector3(cx + Math.cos(angle) * r, cy, cz + Math.sin(angle) * r));
      }

      const curve = new THREE.CatmullRomCurve3(pts);
      vineCurves.push(curve);

      const tubeGeo = createTaperedTubeGeometry(
        curve,
        VINE_TUBULAR_SEGS,
        0.022,
        0.011,
        VINE_RADIAL_SEGS
      );
      const totalIndices = tubeGeo.index ? tubeGeo.index.count : tubeGeo.attributes.position.count;
      tubeGeo.setDrawRange(0, reducedMotion ? totalIndices : Math.floor(totalIndices * 0.22));
      disposedGeos.push(tubeGeo);

      const vineMesh = new THREE.Mesh(tubeGeo, assets.vineMat);
      vineMesh.frustumCulled = false;
      floraRoot.add(vineMesh);
      vineRecords.push({ mesh: vineMesh, totalIndices });
    }

    // Helper: outward radial direction from spine centreline at height y
    function getOutwardDir(pt: THREE.Vector3): THREE.Vector3 {
      let best = vertSamples[0];
      let bestDy = Infinity;
      for (let i = 0; i < vertSamples.length; i++) {
        const dy = Math.abs(vertSamples[i].y - pt.y);
        if (dy < bestDy) {
          bestDy = dy;
          best = vertSamples[i];
        }
      }
      const d = new THREE.Vector3(pt.x - best.x, 0.12, pt.z - best.z);
      return d.lengthSq() > 0.0001 ? d.normalize() : new THREE.Vector3(1, 0.1, 0).normalize();
    }

    // 2. Side curling tendrils peeling off main vines
    vineCurves.forEach((curve, vIdx) => {
      const count = 9;
      for (let i = 0; i < count; i++) {
        const t = 0.06 + (i / count) * 0.88 + (rng() - 0.5) * 0.04;
        const pt = curve.getPointAt(THREE.MathUtils.clamp(t, 0.02, 0.98));
        const out = getOutwardDir(pt);

        const len = 0.2 + rng() * 0.22;
        const bend = (rng() > 0.5 ? 1 : -1) * (0.08 + rng() * 0.08);
        const cPts: THREE.Vector3[] = [];
        for (let s = 0; s <= 8; s++) {
          const st = s / 8;
          let x = Math.sin(st * Math.PI * 0.9) * bend;
          let y = st * len;
          let z = Math.cos(st * Math.PI) * 0.03;
          if (st > 0.55) {
            const ct = (st - 0.55) / 0.45;
            x += Math.cos(ct * Math.PI * 2.1) * 0.045 * ct;
            z += Math.sin(ct * Math.PI * 2.1) * 0.045 * ct;
          }
          cPts.push(new THREE.Vector3(x, y, z));
        }

        const tCurve = new THREE.CatmullRomCurve3(cPts);
        const tGeo = createTaperedTubeGeometry(tCurve, 16, 0.007, 0.0022, 5);
        disposedGeos.push(tGeo);

        const tGroup = new THREE.Group();
        tGroup.position.copy(pt);
        const baseQuat = new THREE.Quaternion().setFromUnitVectors(upAxis, out);
        tGroup.quaternion.copy(baseQuat);
        tGroup.scale.setScalar(reducedMotion ? 1 : 0.001);
        tGroup.add(new THREE.Mesh(tGeo, assets.tendrilMat));

        floraRoot.add(tGroup);
        tendrilRecords.push({
          group: tGroup,
          tAlong: t,
          baseQuat: baseQuat.clone(),
          phase: rng() * Math.PI * 2 + vIdx,
          growth: reducedMotion ? 1 : 0,
        });
      }
    });

    // 3. Alien heart/teardrop leaves alternating along the vines (instanced)
    vineCurves.forEach((curve) => {
      const leavesPerVine = 42;
      for (let i = 0; i < leavesPerVine; i++) {
        const t = 0.02 + (i / leavesPerVine) * 0.95;
        const pt = curve.getPointAt(t);
        const out = getOutwardDir(pt);
        const side = i % 2 === 0 ? 1 : -1;

        const leafQuat = new THREE.Quaternion()
          .setFromUnitVectors(upAxis, out)
          .multiply(
            new THREE.Quaternion().setFromEuler(
              new THREE.Euler(0.35 + rng() * 0.35, side * 0.9 + (rng() - 0.5) * 0.4, side * 0.45)
            )
          );
        const s = 0.72 + rng() * 0.58;
        const mat = new THREE.Matrix4().compose(
          pt.clone().addScaledVector(out, 0.015),
          leafQuat,
          new THREE.Vector3(s, s, s)
        );

        const col = assets.violetDusk
          .clone()
          .lerp(assets.twilightLilac, 0.35 + rng() * 0.55);

        leafRecords.push({
          tAlong: t,
          baseMatrix: mat,
          phase: rng() * Math.PI * 2,
          growth: reducedMotion ? 1 : 0,
          vel: 0,
          color: col,
        });
      }
    });

    const leafMesh = new THREE.InstancedMesh(
      assets.leafGeo,
      assets.leafMat,
      leafRecords.length
    );
    leafMesh.frustumCulled = false;
    leafRecords.forEach((l, i) => {
      leafMesh.setColorAt(i, l.color);
      leafMesh.setMatrixAt(i, l.baseMatrix);
    });
    if (leafMesh.instanceColor) leafMesh.instanceColor.needsUpdate = true;
    leafMesh.instanceMatrix.needsUpdate = true;
    floraRoot.add(leafMesh);
    leafMeshRef.current = leafMesh;

    // 4. Small closed buds along the vines (instanced, 18 buds)
    const budCount = 18;
    for (let i = 0; i < budCount; i++) {
      const curve = vineCurves[i % vineCurves.length];
      const t = 0.05 + (i / budCount) * 0.9;
      const pt = curve.getPointAt(t);
      const out = getOutwardDir(pt);
      const bQuat = new THREE.Quaternion().setFromUnitVectors(upAxis, out);
      const s = 0.8 + rng() * 0.45;
      const mat = new THREE.Matrix4().compose(
        pt.clone().addScaledVector(out, 0.016),
        bQuat,
        new THREE.Vector3(s, s, s)
      );
      budRecords.push({
        tAlong: t,
        baseMatrix: mat,
        phase: rng() * Math.PI * 2,
        growth: reducedMotion ? 1 : 0,
      });
    }

    const budMesh = new THREE.InstancedMesh(
      assets.budGeo,
      assets.budMat,
      budRecords.length
    );
    budMesh.frustumCulled = false;
    budRecords.forEach((b, i) => budMesh.setMatrixAt(i, b.baseMatrix));
    budMesh.instanceMatrix.needsUpdate = true;
    floraRoot.add(budMesh);
    budMeshRef.current = budMesh;

    // 5. Five large blooming alien flowers (one per zoom level)
    FLOWER_TS.forEach((t, fIdx) => {
      const curve = vineCurves[fIdx % vineCurves.length];
      const pt = curve.getPointAt(t);
      const out = getOutwardDir(pt);

      const flowerGroup = new THREE.Group();
      flowerGroup.position.copy(pt).addScaledVector(out, 0.032);
      const fQuat = new THREE.Quaternion().setFromUnitVectors(upAxis, out);
      flowerGroup.quaternion.copy(fQuat);

      const baseScale = 0.9 + fIdx * 0.14;
      const initialOpen = fIdx === 0 || reducedMotion;
      flowerGroup.scale.setScalar(initialOpen ? baseScale : 0.001);

      // Glowing core (--last-light)
      const coreMesh = new THREE.Mesh(assets.coreGeo, assets.coreMat);
      coreMesh.position.y = 0.04;
      flowerGroup.add(coreMesh);

      // 10 radiating filaments with glowing tips
      const filamentCount = 10;
      for (let fi = 0; fi < filamentCount; fi++) {
        const ang = (fi / filamentCount) * Math.PI * 2 + rng() * 0.2;
        const fPivot = new THREE.Group();
        fPivot.position.y = 0.035;
        fPivot.rotation.set(0.32 + rng() * 0.25, ang, 0);

        const stem = new THREE.Mesh(assets.filamentGeo, assets.filamentMat);
        const tip = new THREE.Mesh(assets.filamentTipGeo, assets.filamentTipMat);
        tip.position.y = 0.13;
        fPivot.add(stem, tip);
        flowerGroup.add(fPivot);
      }

      // 3 staggered layers of curved translucent iridescent petals
      const layerSpecs = [
        { count: 6, closed: 0.18, open: 0.72, scale: 0.82, delay: 0.0 },
        { count: 7, closed: 0.24, open: 1.05, scale: 1.02, delay: 0.18 },
        { count: 8, closed: 0.3, open: 1.32, scale: 1.18, delay: 0.36 },
      ];

      const petalLayers: FlowerRecord["petalLayers"] = [];

      layerSpecs.forEach((spec, lIdx) => {
        const layerArr: FlowerRecord["petalLayers"][number] = [];
        for (let pIdx = 0; pIdx < spec.count; pIdx++) {
          const ringPivot = new THREE.Group();
          ringPivot.rotation.y = (pIdx / spec.count) * Math.PI * 2 + lIdx * 0.42;

          const petalPivot = new THREE.Group();
          petalPivot.rotation.x = initialOpen ? spec.open : spec.closed;

          const petalMesh = new THREE.Mesh(assets.petalGeo, assets.petalMat);
          petalMesh.scale.setScalar(spec.scale);
          petalPivot.add(petalMesh);
          ringPivot.add(petalPivot);
          flowerGroup.add(ringPivot);

          layerArr.push({
            pivot: petalPivot,
            closedAngle: spec.closed,
            openAngle: spec.open,
            delay: spec.delay,
          });
        }
        petalLayers.push(layerArr);
      });

      floraRoot.add(flowerGroup);
      flowerRecords.push({
        group: flowerGroup,
        tAlong: t,
        openProgress: initialOpen ? 1 : 0,
        baseScale,
        phase: fIdx * 1.45,
        petalLayers,
        coreMesh,
        initialOpen,
      });

      // Bioluminescent spores rising from each bloom
      const sporeCount = 26 + fIdx * 12;
      for (let sp = 0; sp < sporeCount; sp++) {
        sporePositions.push(
          flowerGroup.position.x + (rng() - 0.5) * 0.22,
          flowerGroup.position.y + (rng() - 0.5) * 0.14,
          flowerGroup.position.z + (rng() - 0.5) * 0.22
        );
        const sc =
          rng() > 0.65
            ? assets.lastLight
            : rng() > 0.32
              ? assets.horizonPink
              : assets.twilightLilac;
        sporeColors.push(sc.r, sc.g, sc.b);
        sporeSizes.push(5 + rng() * 11);
        sporePhases.push(rng());
        sporeSpeeds.push(0.08 + rng() * 0.11);
        sporeFlowers.push(fIdx);
      }
    });

    // Spore Points draw call (1 draw call)
    const sporeGeo = new THREE.BufferGeometry();
    sporeGeo.setAttribute("position", new THREE.Float32BufferAttribute(sporePositions, 3));
    sporeGeo.setAttribute("aColor", new THREE.Float32BufferAttribute(sporeColors, 3));
    sporeGeo.setAttribute("aSize", new THREE.Float32BufferAttribute(sporeSizes, 1));
    sporeGeo.setAttribute("aPhase", new THREE.Float32BufferAttribute(sporePhases, 1));
    sporeGeo.setAttribute("aSpeed", new THREE.Float32BufferAttribute(sporeSpeeds, 1));
    sporeGeo.setAttribute("aFlower", new THREE.Float32BufferAttribute(sporeFlowers, 1));
    disposedGeos.push(sporeGeo);

    const sporePoints = new THREE.Points(sporeGeo, assets.sporeMat);
    sporePoints.frustumCulled = false;
    floraRoot.add(sporePoints);

    spinGroup.add(floraRoot);
    vineRecordsRef.current = vineRecords;
    tendrilRecordsRef.current = tendrilRecords;
    leafRecordsRef.current = leafRecords;
    budRecordsRef.current = budRecords;
    flowerRecordsRef.current = flowerRecords;

    return () => {
      spinGroup.remove(floraRoot);
      disposedGeos.forEach((g) => g.dispose());
      vineRecordsRef.current = [];
      tendrilRecordsRef.current = [];
      leafRecordsRef.current = [];
      budRecordsRef.current = [];
      flowerRecordsRef.current = [];
      leafMeshRef.current = null;
      budMeshRef.current = null;
    };
  }, [spinGroupRef, assets, reducedMotion, readyKey]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const p = scrollProgressRef.current;
    const velBoost = reducedMotion
      ? 0
      : Math.min(Math.abs(scrollVelocityRef.current) * 0.85, 1.0);

    // Monotonic top-to-bottom vine growth slightly ahead of the camera
    if (reducedMotion) {
      vineGrowthRef.current = 1;
    } else {
      const targetG = Math.min(1, 0.22 + p * 0.94);
      if (targetG > vineGrowthRef.current) {
        vineGrowthRef.current = Math.min(
          1,
          vineGrowthRef.current + (targetG - vineGrowthRef.current) * (1 - Math.exp(-dt * 4.5)) + dt * 0.02
        );
      }
    }
    const vg = vineGrowthRef.current;

    // 1. Update main vine drawRange
    const vines = vineRecordsRef.current;
    for (let i = 0; i < vines.length; i++) {
      const v = vines[i];
      v.mesh.geometry.setDrawRange(0, Math.floor(vg * v.totalIndices));
    }

    // 2. Update side tendrils (grow as vine passes, gentle sway + velocity)
    const tendrils = tendrilRecordsRef.current;
    for (let i = 0; i < tendrils.length; i++) {
      const tr = tendrils[i];
      if (reducedMotion) {
        tr.growth = 1;
      } else if (vg >= tr.tAlong && tr.growth < 1) {
        tr.growth = Math.min(1, tr.growth + dt / 0.9);
      }
      const easeG = 1 - Math.pow(1 - tr.growth, 3);
      tr.group.scale.setScalar(Math.max(0.001, easeG));

      if (!reducedMotion) {
        const sway = Math.sin(t * 1.15 + tr.phase) * (0.04 + velBoost * 0.07);
        tmpEuler.set(sway, 0, sway * 0.7);
        tmpQuat.setFromEuler(tmpEuler);
        tr.group.quaternion.copy(tr.baseQuat).multiply(tmpQuat);
      }
    }

    // 3. Update instanced leaves (soft spring pop as vine passes)
    const leafMesh = leafMeshRef.current;
    const leaves = leafRecordsRef.current;
    if (leafMesh && leaves.length > 0) {
      for (let i = 0; i < leaves.length; i++) {
        const l = leaves[i];
        if (reducedMotion) {
          l.growth = 1;
        } else if (vg >= l.tAlong) {
          const force = (1 - l.growth) * 140;
          const damp = l.vel * 12;
          l.vel += (force - damp) * dt;
          l.growth = Math.max(0, l.growth + l.vel * dt);
        }
        l.baseMatrix.decompose(tmpPos, tmpDecompQuat, tmpScale);
        tmpScale.multiplyScalar(Math.max(0.001, l.growth));
        if (!reducedMotion && l.growth > 0.05) {
          const sway = Math.sin(t * 1.3 + l.phase) * (0.05 + velBoost * 0.06);
          tmpEuler.set(sway, 0, sway * 0.5);
          tmpQuat.setFromEuler(tmpEuler);
          tmpDecompQuat.multiply(tmpQuat);
        }
        tmpMat.compose(tmpPos, tmpDecompQuat, tmpScale);
        leafMesh.setMatrixAt(i, tmpMat);
      }
      leafMesh.instanceMatrix.needsUpdate = true;
    }

    // 4. Update small closed buds (grow in & swell slightly when nearby)
    const budMesh = budMeshRef.current;
    const buds = budRecordsRef.current;
    if (budMesh && buds.length > 0) {
      for (let i = 0; i < buds.length; i++) {
        const b = buds[i];
        if (reducedMotion) {
          b.growth = 1;
        } else if (vg >= b.tAlong && b.growth < 1) {
          b.growth = Math.min(1, b.growth + dt / 0.8);
        }
        const near = Math.exp(-Math.pow((b.tAlong - p) * 5, 2));
        const swell = reducedMotion ? 1 : 1 + near * 0.22 + Math.sin(t * 2.1 + b.phase) * 0.05;
        b.baseMatrix.decompose(tmpPos, tmpDecompQuat, tmpScale);
        tmpScale.multiplyScalar(Math.max(0.001, b.growth) * swell);
        tmpMat.compose(tmpPos, tmpDecompQuat, tmpScale);
        budMesh.setMatrixAt(i, tmpMat);
      }
      budMesh.instanceMatrix.needsUpdate = true;
    }

    // 5. Update 5 large blooming alien flowers (open staggered by layer over ~1.6s, then breathe)
    const flowers = flowerRecordsRef.current;
    const sm = sporeMatRef.current;
    const sporeOpenArr = sm ? (sm.uniforms.uFlowerOpen.value as number[]) : null;

    for (let i = 0; i < flowers.length; i++) {
      const fl = flowers[i];
      if (reducedMotion || fl.initialOpen) {
        fl.openProgress = 1;
      } else if (p >= fl.tAlong - 0.14 && fl.openProgress < 1) {
        fl.openProgress = Math.min(1, fl.openProgress + dt / 1.6);
      }

      const showScale = Math.min(1, Math.max(0.001, vg >= fl.tAlong - 0.04 ? fl.baseScale * Math.min(1, fl.openProgress * 3 + 0.35) : 0.001));
      fl.group.scale.setScalar(fl.initialOpen ? fl.baseScale : showScale);

      const breathe = reducedMotion ? 0 : Math.sin(t * 1.15 + fl.phase) * 0.07; // ~4 deg
      for (let lIdx = 0; lIdx < fl.petalLayers.length; lIdx++) {
        const layer = fl.petalLayers[lIdx];
        for (let k = 0; k < layer.length; k++) {
          const pet = layer[k];
          const localOpen = Math.min(
            1,
            Math.max(0, (fl.openProgress - pet.delay) / (1 - pet.delay))
          );
          const eased = 1 - Math.pow(1 - localOpen, 3);
          pet.pivot.rotation.x =
            pet.closedAngle + (pet.openAngle - pet.closedAngle) * eased + breathe * eased;
        }
      }

      if (!reducedMotion) {
        const corePulse = 1 + Math.sin(t * 2.2 + fl.phase) * 0.12;
        fl.coreMesh.scale.setScalar(corePulse);
      }

      if (sporeOpenArr && i < 5) {
        sporeOpenArr[i] = Math.max(0, (fl.openProgress - 0.2) / 0.8);
      }
    }

    if (sm) {
      sm.uniforms.uTime.value = t;
      sm.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 2);
      sm.uniforms.uReducedMotion.value = reducedMotion ? 1 : 0;
    }
  });

  return null;
}
