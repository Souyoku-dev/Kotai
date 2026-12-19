"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";

export interface NebulaPalette {
  duskBlue: string;
  violetDusk: string;
  twilightLilac: string;
  horizonPink: string;
  lastLight: string;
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

interface ClusterConfig {
  id: string;
  yCenter: number;
  yHalfSpan: number;
  triggerP: number;
  tendrilCount: number;
  tendrilLenMin: number;
  tendrilLenMax: number;
  frondCount: number;
  bladesPerFrond: number;
  sporeCount: number;
  podScale: number;
  initialGrown: boolean;
}

const CLUSTERS: ClusterConfig[] = [
  // 0: My City — small delicate sprouts (already grown on load)
  {
    id: "city",
    yCenter: 1.92,
    yHalfSpan: 0.36,
    triggerP: 0.0,
    tendrilCount: 8,
    tendrilLenMin: 0.16,
    tendrilLenMax: 0.28,
    frondCount: 3,
    bladesPerFrond: 6,
    sporeCount: 36,
    podScale: 0.68,
    initialGrown: true,
  },
  // 1: India — sprouting curls & first fronds
  {
    id: "india",
    yCenter: 0.96,
    yHalfSpan: 0.38,
    triggerP: 0.18,
    tendrilCount: 10,
    tendrilLenMin: 0.22,
    tendrilLenMax: 0.38,
    frondCount: 5,
    bladesPerFrond: 8,
    sporeCount: 55,
    podScale: 0.84,
    initialGrown: false,
  },
  // 2: Earth — fuller lush ferns mid-spine
  {
    id: "earth",
    yCenter: 0.0,
    yHalfSpan: 0.42,
    triggerP: 0.42,
    tendrilCount: 11,
    tendrilLenMin: 0.26,
    tendrilLenMax: 0.46,
    frondCount: 9,
    bladesPerFrond: 10,
    sporeCount: 75,
    podScale: 0.95,
    initialGrown: false,
  },
  // 3: Orbit — graceful sweeping tendrils & bright pods
  {
    id: "orbit",
    yCenter: -0.96,
    yHalfSpan: 0.4,
    triggerP: 0.64,
    tendrilCount: 12,
    tendrilLenMin: 0.3,
    tendrilLenMax: 0.54,
    frondCount: 7,
    bladesPerFrond: 9,
    sporeCount: 90,
    podScale: 1.08,
    initialGrown: false,
  },
  // 4: Deep Space — tall ethereal blooms & richest spore cloud
  {
    id: "deep-space",
    yCenter: -1.9,
    yHalfSpan: 0.42,
    triggerP: 0.82,
    tendrilCount: 14,
    tendrilLenMin: 0.38,
    tendrilLenMax: 0.68,
    frondCount: 8,
    bladesPerFrond: 10,
    sporeCount: 120,
    podScale: 1.25,
    initialGrown: false,
  },
];

const SEED = 20261219;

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

function createTeardropGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  const steps = 8;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; // 0 = base, 1 = tip
    // Teardrop profile: slender neck at base, plump bulb, soft rounded tip
    const r = Math.sin(t * Math.PI) * (0.45 + 0.55 * (1 - t * 0.45)) * 0.036;
    const y = (t - 0.15) * 0.095;
    pts.push(new THREE.Vector2(Math.max(0.0005, r), y));
  }
  return new THREE.LatheGeometry(pts, 10);
}

function createBladeGeometry(): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(0.028, 0.13, 1, 3);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = (y + 0.065) / 0.13; // 0 at base, 1 at tip
    // Taper to a graceful leaf point & slight arch
    const widthScale = Math.sin(Math.pow(t, 0.65) * Math.PI);
    pos.setX(i, x * (0.2 + widthScale * 0.95));
    pos.setY(i, t * 0.13);
    pos.setZ(i, Math.sin(t * Math.PI) * 0.022);
  }
  geo.computeVertexNormals();
  return geo;
}

function colorizeTubeGradient(
  geo: THREE.TubeGeometry,
  rootColor: THREE.Color,
  tipColor: THREE.Color
) {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const t = uv ? Math.min(1, Math.max(0, uv.getX(i))) : 0.5;
    tmp.copy(rootColor).lerp(tipColor, Math.pow(t, 0.85));
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
}

function applyFresnelRim(material: THREE.MeshPhysicalMaterial, rimColor: THREE.Color) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uRimColor = { value: rimColor };
    shader.fragmentShader =
      `uniform vec3 uRimColor;\n` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>
      float fresnelTerm = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.6);
      totalEmissiveRadiance += uRimColor * fresnelTerm * 0.65;`
    );
  };
}

const SPORE_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uReducedMotion;
  uniform float uClusterGrowth[5];

  attribute vec3 aColor;
  attribute float aSize;
  attribute float aPhase;
  attribute float aSpeed;
  attribute float aCluster;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    int cIdx = int(clamp(floor(aCluster + 0.5), 0.0, 4.0));
    float growth = uClusterGrowth[cIdx];

    float life = uReducedMotion > 0.5 ? 0.35 : fract(uTime * aSpeed + aPhase);
    vec3 pos = position;

    // Gentle upward bioluminescent drift & side sway
    if (uReducedMotion < 0.5) {
      pos.y += life * 0.55;
      pos.x += sin(life * 6.28318 + aPhase * 5.0) * 0.06;
      pos.z += cos(life * 5.2 + aPhase * 4.0) * 0.06;
    }

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float fadeIn = smoothstep(0.0, 0.16, life);
    float fadeOut = 1.0 - smoothstep(0.45, 1.0, life);
    float pulse = uReducedMotion > 0.5 ? 1.0 : (0.7 + 0.3 * sin(uTime * 2.2 + aPhase * 12.0));

    float distScale = 3.0 / max(1.0, -mvPosition.z);
    gl_PointSize = clamp(aSize * uPixelRatio * distScale * (0.75 + 0.25 * pulse), 1.0, 26.0);

    vColor = aColor;
    vAlpha = fadeIn * fadeOut * pulse * growth * 0.9;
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

interface TendrilRecord {
  group: THREE.Group;
  clusterIndex: number;
  baseQuat: THREE.Quaternion;
  phase: number;
  swayAmp: number;
  tipPod?: THREE.Mesh;
  basePodScale: number;
}

interface BladeRecord {
  clusterIndex: number;
  baseMatrix: THREE.Matrix4;
  phase: number;
  swayOffset: THREE.Vector3;
  color: THREE.Color;
}

export function NebulaPlants({
  spinGroupRef,
  palette,
  reducedMotion,
  scrollProgressRef,
  scrollVelocityRef,
  readyKey,
}: NebulaPlantsProps) {
  const clusterGrowthRef = useRef<number[]>(
    CLUSTERS.map((c) => (reducedMotion || c.initialGrown ? 1 : 0))
  );
  const tendrilRecordsRef = useRef<TendrilRecord[]>([]);
  const bladeRecordsRef = useRef<BladeRecord[]>([]);
  const frondMeshRef = useRef<THREE.InstancedMesh | null>(null);
  const sporeMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const rootGroupRef = useRef<THREE.Group | null>(null);

  const tmpQuat = useMemo(() => new THREE.Quaternion(), []);
  const tmpEuler = useMemo(() => new THREE.Euler(), []);
  const tmpMat = useMemo(() => new THREE.Matrix4(), []);
  const tmpScale = useMemo(() => new THREE.Vector3(), []);
  const tmpPos = useMemo(() => new THREE.Vector3(), []);
  const tmpDecompQuat = useMemo(() => new THREE.Quaternion(), []);

  const materialsAndGeos = useMemo(() => {
    const duskBlue = new THREE.Color(palette.duskBlue);
    const violetDusk = new THREE.Color(palette.violetDusk);
    const twilightLilac = new THREE.Color(palette.twilightLilac);
    const horizonPink = new THREE.Color(palette.horizonPink);
    const lastLight = new THREE.Color(palette.lastLight);
    const starlight = new THREE.Color(palette.starlight);

    const stemMat = new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      transmission: 0.35,
      thickness: 0.14,
      roughness: 0.28,
      metalness: 0.05,
      clearcoat: 0.85,
      clearcoatRoughness: 0.18,
      emissive: twilightLilac,
      emissiveIntensity: 0.3,
    });
    applyFresnelRim(stemMat, twilightLilac);

    const pinkPodMat = new THREE.MeshPhysicalMaterial({
      color: horizonPink,
      emissive: horizonPink,
      emissiveIntensity: 0.78,
      transmission: 0.45,
      thickness: 0.26,
      roughness: 0.18,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
    });
    applyFresnelRim(pinkPodMat, starlight);

    const warmPodMat = new THREE.MeshPhysicalMaterial({
      color: lastLight,
      emissive: lastLight,
      emissiveIntensity: 0.72,
      transmission: 0.45,
      thickness: 0.26,
      roughness: 0.18,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
    });
    applyFresnelRim(warmPodMat, horizonPink);

    const bladeMat = new THREE.MeshPhysicalMaterial({
      color: starlight,
      transparent: true,
      opacity: 0.8,
      roughness: 0.3,
      metalness: 0.04,
      clearcoat: 0.7,
      side: THREE.DoubleSide,
      emissive: violetDusk,
      emissiveIntensity: 0.24,
    });
    applyFresnelRim(bladeMat, twilightLilac);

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
        uClusterGrowth: { value: CLUSTERS.map((c) => (reducedMotion || c.initialGrown ? 1 : 0)) },
      },
    });

    const podGeo = createTeardropGeometry();
    const bladeGeo = createBladeGeometry();

    return {
      duskBlue,
      violetDusk,
      twilightLilac,
      horizonPink,
      lastLight,
      stemMat,
      pinkPodMat,
      warmPodMat,
      bladeMat,
      sporeMat,
      podGeo,
      bladeGeo,
    };
  }, [palette, reducedMotion]);

  useEffect(() => {
    sporeMatRef.current = materialsAndGeos.sporeMat;
    return () => {
      materialsAndGeos.stemMat.dispose();
      materialsAndGeos.pinkPodMat.dispose();
      materialsAndGeos.warmPodMat.dispose();
      materialsAndGeos.bladeMat.dispose();
      materialsAndGeos.sporeMat.dispose();
      materialsAndGeos.podGeo.dispose();
      materialsAndGeos.bladeGeo.dispose();
    };
  }, [materialsAndGeos]);

  // Reset growth flags when reducedMotion toggles
  useEffect(() => {
    if (reducedMotion) {
      clusterGrowthRef.current = CLUSTERS.map(() => 1);
    }
  }, [reducedMotion]);

  // Sample surface points on the spine and build the 5 flora clusters parented to spinGroupRef
  useEffect(() => {
    const spinGroup = spinGroupRef.current;
    if (!spinGroup) return;

    spinGroup.updateMatrixWorld(true);
    const invSpin = new THREE.Matrix4().copy(spinGroup.matrixWorld).invert();

    const meshEntries: {
      sampler: MeshSurfaceSampler;
      toSpin: THREE.Matrix4;
      yCenter: number;
    }[] = [];

    spinGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        if (!mesh.geometry?.attributes?.position) return;

        const sampler = new MeshSurfaceSampler(mesh).build();
        const toSpin = new THREE.Matrix4().multiplyMatrices(invSpin, mesh.matrixWorld);
        const box = new THREE.Box3().setFromObject(mesh);
        const c = new THREE.Vector3();
        box.getCenter(c).applyMatrix4(invSpin);
        meshEntries.push({ sampler, toSpin, yCenter: c.y });
      }
    });

    if (meshEntries.length === 0) return;

    const floraRoot = new THREE.Group();
    floraRoot.name = "nebula-flora-root";
    const disposedGeos: THREE.BufferGeometry[] = [];
    const tendrilRecords: TendrilRecord[] = [];
    const bladeRecords: BladeRecord[] = [];

    const sporePositions: number[] = [];
    const sporeColors: number[] = [];
    const sporeSizes: number[] = [];
    const sporePhases: number[] = [];
    const sporeSpeeds: number[] = [];
    const sporeClusters: number[] = [];

    const rng = createRng(SEED);
    const tempPos = new THREE.Vector3();
    const tempNorm = new THREE.Vector3();
    const upAxis = new THREE.Vector3(0, 1, 0);

    function sampleInBand(yCenter: number, yHalfSpan: number): boolean {
      const candidates = meshEntries.filter(
        (m) => Math.abs(m.yCenter - yCenter) <= yHalfSpan + 0.35
      );
      const pool = candidates.length > 0 ? candidates : meshEntries;

      for (let attempt = 0; attempt < 24; attempt++) {
        const entry = pool[Math.floor(rng() * pool.length)];
        entry.sampler.sample(tempPos, tempNorm);
        tempPos.applyMatrix4(entry.toSpin);
        tempNorm.transformDirection(entry.toSpin).normalize();
        if (Math.abs(tempPos.y - yCenter) <= yHalfSpan) {
          return true;
        }
      }
      return true;
    }

    CLUSTERS.forEach((cluster, cIdx) => {
      // 1. Tendrils + tip bulb pods
      for (let i = 0; i < cluster.tendrilCount; i++) {
        sampleInBand(cluster.yCenter, cluster.yHalfSpan);

        const len =
          cluster.tendrilLenMin +
          rng() * (cluster.tendrilLenMax - cluster.tendrilLenMin);
        const radius = 0.007 + rng() * 0.008;

        // Build curling CatmullRom curve with spiral tip in local +Y space
        const curvePts: THREE.Vector3[] = [];
        const bendAngle = rng() * Math.PI * 2;
        const bendAmp = 0.08 + rng() * 0.14;
        const spiralRadius = 0.045 + rng() * 0.055;
        const segs = 9;

        for (let s = 0; s <= segs; s++) {
          const t = s / segs;
          let x = Math.cos(bendAngle) * Math.sin(t * Math.PI * 0.85) * bendAmp * len * 2.2;
          let z = Math.sin(bendAngle) * Math.sin(t * Math.PI * 0.85) * bendAmp * len * 2.2;
          let y = t * len;

          if (t > 0.6) {
            const st = (t - 0.6) / 0.4;
            const spiralAngle = bendAngle + st * Math.PI * 1.9;
            x += Math.cos(spiralAngle) * spiralRadius * st;
            z += Math.sin(spiralAngle) * spiralRadius * st;
            y += Math.sin(st * Math.PI) * 0.03;
          }
          curvePts.push(new THREE.Vector3(x, y, z));
        }

        const curve = new THREE.CatmullRomCurve3(curvePts);
        const tubeGeo = new THREE.TubeGeometry(curve, 18, radius, 6, false);
        colorizeTubeGradient(
          tubeGeo,
          materialsAndGeos.violetDusk,
          materialsAndGeos.twilightLilac
        );
        disposedGeos.push(tubeGeo);

        const tendrilGroup = new THREE.Group();
        tendrilGroup.position.copy(tempPos);

        const baseQuat = new THREE.Quaternion().setFromUnitVectors(
          upAxis,
          tempNorm
        );
        tendrilGroup.quaternion.copy(baseQuat);

        const stemMesh = new THREE.Mesh(tubeGeo, materialsAndGeos.stemMat);
        tendrilGroup.add(stemMesh);

        // Glowing translucent teardrop bulb pod at stem tip
        const tipPt = curvePts[curvePts.length - 1];
        const useWarm = rng() > 0.52;
        const podMesh = new THREE.Mesh(
          materialsAndGeos.podGeo,
          useWarm ? materialsAndGeos.warmPodMat : materialsAndGeos.pinkPodMat
        );
        podMesh.position.copy(tipPt);
        const podScale = cluster.podScale * (0.8 + rng() * 0.48);
        podMesh.scale.setScalar(podScale);
        tendrilGroup.add(podMesh);

        // Set initial scale (grown for cluster 0 / reducedMotion, else 0.001)
        const initScale = reducedMotion || cluster.initialGrown ? 1 : 0.001;
        tendrilGroup.scale.setScalar(initScale);

        floraRoot.add(tendrilGroup);
        tendrilRecords.push({
          group: tendrilGroup,
          clusterIndex: cIdx,
          baseQuat: baseQuat.clone(),
          phase: rng() * Math.PI * 2,
          swayAmp: 0.045 + rng() * 0.04,
          tipPod: podMesh,
          basePodScale: podScale,
        });

        // Spawn spore orbs drifting upward from pod world/local space
        const sporesPerPod = Math.max(2, Math.floor(cluster.sporeCount / cluster.tendrilCount));
        const tipLocal = tipPt
          .clone()
          .applyQuaternion(baseQuat)
          .add(tempPos);

        for (let sp = 0; sp < sporesPerPod; sp++) {
          sporePositions.push(
            tipLocal.x + (rng() - 0.5) * 0.16,
            tipLocal.y + (rng() - 0.5) * 0.12,
            tipLocal.z + (rng() - 0.5) * 0.16
          );
          const sc =
            rng() > 0.65
              ? materialsAndGeos.lastLight
              : rng() > 0.35
                ? materialsAndGeos.horizonPink
                : materialsAndGeos.twilightLilac;
          sporeColors.push(sc.r, sc.g, sc.b);
          sporeSizes.push(5 + rng() * 11);
          sporePhases.push(rng());
          sporeSpeeds.push(0.09 + rng() * 0.12);
          sporeClusters.push(cIdx);
        }
      }

      // 2. Fern fronds (instanced blades along curved spine-normal arcs)
      for (let f = 0; f < cluster.frondCount; f++) {
        sampleInBand(cluster.yCenter, cluster.yHalfSpan);

        const frondLen = 0.24 + rng() * 0.22;
        const frondQuat = new THREE.Quaternion().setFromUnitVectors(
          upAxis,
          tempNorm
        );
        const sideTwist = rng() * Math.PI * 2;
        const frondCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(
            Math.cos(sideTwist) * 0.06,
            frondLen * 0.45,
            Math.sin(sideTwist) * 0.06
          ),
          new THREE.Vector3(
            Math.cos(sideTwist) * 0.18,
            frondLen * 0.88,
            Math.sin(sideTwist) * 0.18
          ),
        ]);

        for (let b = 0; b < cluster.bladesPerFrond; b++) {
          const t = (b + 0.5) / cluster.bladesPerFrond;
          const pt = frondCurve.getPoint(t);
          const tangent = frondCurve.getTangent(t);
          const pairSide = b % 2 === 0 ? 1 : -1;

          const bladeMat4 = new THREE.Matrix4();
          const bPos = pt.clone().applyQuaternion(frondQuat).add(tempPos);

          const bQuat = new THREE.Quaternion()
            .setFromUnitVectors(upAxis, tangent.clone().applyQuaternion(frondQuat).normalize())
            .multiply(
              new THREE.Quaternion().setFromEuler(
                new THREE.Euler(0.35 + t * 0.35, sideTwist + pairSide * 1.15, pairSide * 0.55)
              )
            );
          const bScale = (0.55 + Math.sin(t * Math.PI) * 0.85) * (0.7 + cIdx * 0.12);
          bladeMat4.compose(
            bPos,
            bQuat,
            new THREE.Vector3(bScale, bScale, bScale)
          );

          const col = materialsAndGeos.duskBlue
            .clone()
            .lerp(materialsAndGeos.twilightLilac, Math.pow(t, 0.75));

          bladeRecords.push({
            clusterIndex: cIdx,
            baseMatrix: bladeMat4,
            phase: rng() * Math.PI * 2,
            swayOffset: new THREE.Vector3(
              (rng() - 0.5) * 0.02,
              0,
              (rng() - 0.5) * 0.02
            ),
            color: col,
          });
        }
      }
    });

    // InstancedMesh for all fern blades (1 draw call!)
    const frondMesh = new THREE.InstancedMesh(
      materialsAndGeos.bladeGeo,
      materialsAndGeos.bladeMat,
      bladeRecords.length
    );
    frondMesh.frustumCulled = false;
    bladeRecords.forEach((rec, i) => {
      frondMesh.setColorAt(i, rec.color);
      frondMesh.setMatrixAt(i, rec.baseMatrix);
    });
    if (frondMesh.instanceColor) frondMesh.instanceColor.needsUpdate = true;
    frondMesh.instanceMatrix.needsUpdate = true;
    floraRoot.add(frondMesh);
    frondMeshRef.current = frondMesh;

    // Points draw call for all spore orbs (1 draw call!)
    const sporeGeo = new THREE.BufferGeometry();
    sporeGeo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(sporePositions, 3)
    );
    sporeGeo.setAttribute(
      "aColor",
      new THREE.Float32BufferAttribute(sporeColors, 3)
    );
    sporeGeo.setAttribute(
      "aSize",
      new THREE.Float32BufferAttribute(sporeSizes, 1)
    );
    sporeGeo.setAttribute(
      "aPhase",
      new THREE.Float32BufferAttribute(sporePhases, 1)
    );
    sporeGeo.setAttribute(
      "aSpeed",
      new THREE.Float32BufferAttribute(sporeSpeeds, 1)
    );
    sporeGeo.setAttribute(
      "aCluster",
      new THREE.Float32BufferAttribute(sporeClusters, 1)
    );
    disposedGeos.push(sporeGeo);

    const sporePoints = new THREE.Points(sporeGeo, materialsAndGeos.sporeMat);
    sporePoints.frustumCulled = false;
    floraRoot.add(sporePoints);

    spinGroup.add(floraRoot);
    rootGroupRef.current = floraRoot;
    tendrilRecordsRef.current = tendrilRecords;
    bladeRecordsRef.current = bladeRecords;

    return () => {
      spinGroup.remove(floraRoot);
      disposedGeos.forEach((g) => g.dispose());
      tendrilRecordsRef.current = [];
      bladeRecordsRef.current = [];
      frondMeshRef.current = null;
      rootGroupRef.current = null;
    };
  }, [spinGroupRef, materialsAndGeos, reducedMotion, readyKey]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const p = scrollProgressRef.current;
    const velBoost = reducedMotion
      ? 0
      : Math.min(Math.abs(scrollVelocityRef.current) * 0.9, 1.0);

    // Advance cluster growth smoothly (0 -> 1 over ~1.2s) once scroll reaches cluster; stays grown
    const growths = clusterGrowthRef.current;
    for (let c = 0; c < CLUSTERS.length; c++) {
      if (reducedMotion || CLUSTERS[c].initialGrown) {
        growths[c] = 1;
      } else if (p >= CLUSTERS[c].triggerP - 0.12 && growths[c] < 1) {
        growths[c] = Math.min(1, growths[c] + dt / 1.2);
      }
    }

    // Update tendril growth, gentle sway + velocity sway, and pod pulse
    const tendrils = tendrilRecordsRef.current;
    for (let i = 0; i < tendrils.length; i++) {
      const rec = tendrils[i];
      const g = growths[rec.clusterIndex];
      // Smooth easeOutCubic growth
      const easeG = 1 - Math.pow(1 - g, 3);
      const s = Math.max(0.001, easeG);
      rec.group.scale.setScalar(s);

      if (!reducedMotion) {
        const sway =
          Math.sin(t * 1.15 + rec.phase) * (rec.swayAmp + velBoost * 0.08);
        const swayZ =
          Math.cos(t * 0.9 + rec.phase * 1.3) * (rec.swayAmp * 0.8 + velBoost * 0.06);
        tmpEuler.set(sway, 0, swayZ);
        tmpQuat.setFromEuler(tmpEuler);
        rec.group.quaternion.copy(rec.baseQuat).multiply(tmpQuat);

        if (rec.tipPod) {
          const podBloom = Math.max(0.001, Math.min(1, (easeG - 0.35) / 0.65));
          const pulse = 1 + Math.sin(t * 2.0 + rec.phase) * 0.1;
          rec.tipPod.scale.setScalar(rec.basePodScale * podBloom * pulse);
        }
      }
    }

    // Pulse emissive intensity softly on bulb pods
    if (!reducedMotion) {
      materialsAndGeos.pinkPodMat.emissiveIntensity =
        0.72 + Math.sin(t * 1.7) * 0.22;
      materialsAndGeos.warmPodMat.emissiveIntensity =
        0.68 + Math.cos(t * 1.5 + 0.8) * 0.2;
    }

    // Update instanced fern blade growth & gentle breeze
    const frondMesh = frondMeshRef.current;
    const blades = bladeRecordsRef.current;
    if (frondMesh && blades.length > 0) {
      for (let i = 0; i < blades.length; i++) {
        const b = blades[i];
        const g = growths[b.clusterIndex];
        const easeG = 1 - Math.pow(1 - g, 3);
        const sc = Math.max(0.001, easeG);

        b.baseMatrix.decompose(tmpPos, tmpDecompQuat, tmpScale);
        tmpScale.multiplyScalar(sc);

        if (!reducedMotion) {
          const sway = Math.sin(t * 1.25 + b.phase) * (0.012 + velBoost * 0.018);
          tmpPos.x += sway;
          tmpEuler.set(sway * 1.4, 0, sway);
          tmpQuat.setFromEuler(tmpEuler);
          tmpDecompQuat.multiply(tmpQuat);
        }

        tmpMat.compose(tmpPos, tmpDecompQuat, tmpScale);
        frondMesh.setMatrixAt(i, tmpMat);
      }
      frondMesh.instanceMatrix.needsUpdate = true;
    }

    // Update spore orb shader uniforms
    const sm = sporeMatRef.current;
    if (sm) {
      sm.uniforms.uTime.value = t;
      sm.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 2);
      sm.uniforms.uReducedMotion.value = reducedMotion ? 1 : 0;
      const arr = sm.uniforms.uClusterGrowth.value as number[];
      for (let c = 0; c < 5; c++) arr[c] = growths[c];
    }
  });

  return null;
}
