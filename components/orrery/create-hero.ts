// Orrery scene: Three.js planet carousel with procedural textures.
// Ported from docs/orrery-spec.md, Appendix B. Changes from the spec's code:
// TypeScript types; three comes from the npm package (passed in as THREE);
// the clear colour and light colours are read from CSS variables (opts.colors);
// crater paint uses the colour names "white"/"black" instead of hex; and
// THREE.Timer replaces THREE.Clock (deprecated since three r183). The noise,
// ramps, crater painter, ring painter, slots and the seeded rnd() call order
// are unchanged.
// createHero(THREE, container, options) → { goTo, setParallax, dispose }

import type * as ThreeNS from "three";

type Three = typeof ThreeNS;
type RGBA = number[];
type TexFn = (w: number) => Promise<ThreeNS.CanvasTexture | null>;

type Def = {
  speed: number;
  bump?: number;
  ring?: boolean;
  map: TexFn;
  clouds?: TexFn;
  moon?: TexFn;
};

type Item = {
  i: number;
  def: Def;
  g: ThreeNS.Group;
  tilt: ThreeNS.Group;
  spin: ThreeNS.Mesh<ThreeNS.SphereGeometry, ThreeNS.MeshStandardMaterial>;
  clouds?: ThreeNS.Mesh<ThreeNS.SphereGeometry, ThreeNS.MeshStandardMaterial>;
  moon?: ThreeNS.Mesh<ThreeNS.SphereGeometry, ThreeNS.MeshStandardMaterial>;
  ring?: ThreeNS.Mesh<ThreeNS.RingGeometry, ThreeNS.MeshBasicMaterial>;
  halo: ThreeNS.Mesh<ThreeNS.SphereGeometry, ThreeNS.ShaderMaterial>;
  rim: ThreeNS.Mesh<ThreeNS.SphereGeometry, ThreeNS.ShaderMaterial>;
  d: number;
  vel: number;
  painted: boolean;
  hw: number;
};

export type HeroColors = {
  /** WebGL clear colour (the page background). */
  clear: string;
  /** Warm key light. */
  key: string;
  /** Ambient and back light, and the fallback accent. */
  light: string;
};

export type HeroOptions = {
  index?: number;
  accents?: string[];
  colors: HeroColors;
  parallax?: number;
  reducedMotion?: boolean;
  /** Lighter scene for phones and low-power devices. Detected when left out. */
  lite?: boolean;
  onSelect?: (i: number) => void;
  onSwipe?: (d: number) => void;
  onReady?: () => void;
  onInteract?: () => void;
};

export type HeroApi = {
  goTo: (k: number) => void;
  setParallax: (v: number) => void;
  dispose: () => void;
};

export function createHero(THREE: Three, el: HTMLElement, opts: HeroOptions): HeroApi {
  const { accents = [], colors, onSelect, onSwipe, onReady, onInteract } = opts;
  const RM = !!opts.reducedMotion;            // prefers-reduced-motion: snap, no idle spin, no parallax
  // Phones / low-power: lower pixel ratio, half-size procedural textures, fewer sphere segments.
  const LITE = opts.lite ?? (matchMedia('(max-width: 767px), (pointer: coarse)').matches || (navigator.hardwareConcurrency || 8) <= 4);
  const TEX = LITE ? 512 : 1024;
  let cur = opts.index ?? 0, parallax = RM ? 0 : (opts.parallax ?? 1), disposed = false;

  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // 3D value noise sampled ON the sphere: no seams, no pinching at the poles
  const P = new Uint8Array(512), VAL = new Float32Array(256);
  {
    const p = [...Array(256).keys()];
    for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
    for (let i = 0; i < 512; i++) P[i] = p[i & 255];
    for (let i = 0; i < 256; i++) VAL[i] = rnd();
  }
  function noise3(x: number, y: number, z: number) {
    const fx = Math.floor(x), fy = Math.floor(y), fz = Math.floor(z);
    const X = fx & 255, Y = fy & 255, Z = fz & 255;
    x -= fx; y -= fy; z -= fz;
    const u = x * x * (3 - 2 * x), v = y * y * (3 - 2 * y), w = z * z * (3 - 2 * z);
    const A = P[X] + Y, AA = P[A] + Z, AB = P[A + 1] + Z, B = P[X + 1] + Y, BA = P[B] + Z, BB = P[B + 1] + Z;
    const l0 = VAL[P[AA]] + (VAL[P[BA]] - VAL[P[AA]]) * u, l1 = VAL[P[AB]] + (VAL[P[BB]] - VAL[P[AB]]) * u;
    const l2 = VAL[P[AA + 1]] + (VAL[P[BA + 1]] - VAL[P[AA + 1]]) * u, l3 = VAL[P[AB + 1]] + (VAL[P[BB + 1]] - VAL[P[AB + 1]]) * u;
    const m0 = l0 + (l1 - l0) * v;
    return m0 + (l2 + (l3 - l2) * v - m0) * w;
  }
  function fbm(x: number, y: number, z: number, o: number) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * noise3(x * f, y * f, z * f); f *= 2; a *= 0.5; } return s / (1 - 2 * a); }
  const cl = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
  const smooth = (a: number, b: number, t: number) => { t = cl((t - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mixc = (c: RGBA, r: number, g: number, b: number, k: number) => { c[0] += (r - c[0]) * k; c[1] += (g - c[1]) * k; c[2] += (b - c[2]) * k; };
  function ramp(stops: number[][], t: number, c: RGBA) {
    t = cl(t);
    let i = 1; while (i < stops.length - 1 && stops[i][0] < t) i++;
    const a = stops[i - 1], b = stops[i], k = (t - a[0]) / (b[0] - a[0]);
    c[0] = a[1] + (b[1] - a[1]) * k; c[1] = a[2] + (b[2] - a[2]) * k; c[2] = a[3] + (b[3] - a[3]) * k;
  }
  function spot(x: number, y: number, z: number, lon0: number, lat0: number, a: number, b: number) {
    const dl = ((Math.atan2(z, x) - lon0 + Math.PI * 3) % (Math.PI * 2)) - Math.PI, dp = Math.asin(y) - lat0;
    return (dl * Math.cos(lat0) / a) ** 2 + (dp / b) ** 2;
  }

  // Renderer
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, LITE ? 1.5 : 2));
  renderer.setClearColor(colors.clear);
  const cv = renderer.domElement;
  cv.style.cssText = 'display:block;width:100%;height:100%;touch-action:pan-y';
  el.appendChild(cv);
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const toTex = (cvs: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(cvs); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; };
  const nextTick = () => new Promise<void>(r => setTimeout(r, 0));
  const textures: ThreeNS.Texture[] = [];

  // Equirectangular texture generated row by row, yielding the main thread every ~10 ms so the render loop never stalls
  async function sphereTex(w: number, h: number, fn: (x: number, y: number, z: number, c: RGBA) => void, post?: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
    const cvs = document.createElement('canvas'); cvs.width = w; cvs.height = h;
    const g = cvs.getContext('2d')!, img = g.createImageData(w, h), d = img.data, c = [0, 0, 0, 255];
    let t0 = performance.now();
    for (let j = 0; j < h; j++) {
      const th = ((j + 0.5) / h) * Math.PI, y = Math.cos(th), s = Math.sin(th);
      for (let i = 0; i < w; i++) {
        const ph = (i / w) * Math.PI * 2, o = (j * w + i) * 4;
        c[3] = 255;
        fn(Math.cos(ph) * s, y, Math.sin(ph) * s, c);
        d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = c[3];
      }
      if (performance.now() - t0 > 10) { await nextTick(); if (disposed) return null; t0 = performance.now(); }
    }
    g.putImageData(img, 0, 0);
    post?.(g, w, h);
    const t = toTex(cvs); textures.push(t);
    return t;
  }
  function craters(g: CanvasRenderingContext2D, n: number, max: number) {
    const w = g.canvas.width, h = g.canvas.height, k = w / 512;
    const e = (x: number, y: number, a: number, b: number, fill: string, al: number) => { g.globalAlpha = al; g.fillStyle = fill; for (const dx of [-w, 0, w]) { g.beginPath(); g.ellipse(x + dx, y, a, b, 0, 0, Math.PI * 2); g.fill(); } };
    for (let i = 0; i < n; i++) {
      const x = rnd() * w, y = h * (0.1 + rnd() * 0.8), r = (2 + rnd() ** 3 * max) * k, sx = 1 / Math.max(0.35, Math.sin(Math.PI * y / h));
      e(x + r * 0.3 * sx, y, r * 1.3 * sx, r * 1.05, 'white', 0.14);
      e(x, y, r * 1.2 * sx, r, 'black', 0.3);
      e(x + r * 0.25 * sx, y + r * 0.05, r * 0.9 * sx, r * 0.7, 'white', 0.06);
    }
    g.globalAlpha = 1;
  }
  function ringTex(w: number) {
    const cvs = document.createElement('canvas'); cvs.width = cvs.height = w;
    const g = cvs.getContext('2d')!, c = w / 2, r0 = (c * 1.3) / 2.1;
    g.lineWidth = 1;
    for (let r = r0; r < c; r += 0.5) {
      const rr = 1.24 + ((r - r0) / (c - r0)) * 1.03;
      let a = rr < 1.53 ? 0.22 : rr < 1.95 ? 0.85 : rr < 2.03 ? 0.04 : Math.abs(rr - 2.21) < 0.008 ? 0.05 : 0.6;
      a *= 0.7 + 0.6 * noise3(rr * 70, 0.5, 0.5);
      const tone = rr < 1.53 ? 0.7 : rr < 1.95 ? 1 : 0.86;
      g.strokeStyle = `rgba(${(228 * tone) | 0},${(206 * tone) | 0},${(168 * tone) | 0},${Math.min(1, a)})`;
      g.beginPath(); g.arc(c, c, r, 0, Math.PI * 2); g.stroke();
    }
    const t = toTex(cvs); textures.push(t);
    return t;
  }

  const GRAY = [[0, 55, 53, 50], [0.5, 135, 130, 124], [1, 205, 200, 192]];
  const tex = (fn: (x: number, y: number, z: number, c: RGBA) => void, post?: (g: CanvasRenderingContext2D) => void): TexFn => w => sphereTex(w, w / 2, fn, post);
  const DEFS: Def[] = [
    // 0 Mercury
    { speed: 0.1, bump: 2, map: tex((x, y, z, c) => {
      const n = fbm(x * 3, y * 3, z * 3, 5), d = noise3(x * 28, y * 28, z * 28);
      ramp(GRAY, 0.5 + (n - 0.5) * 1.5 + (d - 0.5) * 0.2, c);
      mixc(c, 150, 135, 115, 0.15);
    }, g => craters(g, 110, 12)) },
    // 1 Venus
    { speed: -0.05, map: tex((x, y, z, c) => {
      const w = fbm(x * 2, y * 2, z * 2, 4);
      ramp([[0, 160, 100, 45], [0.4, 200, 145, 78], [0.7, 230, 192, 128], [1, 248, 230, 185]],
        0.5 + 0.18 * Math.sin(y * 10 + w * 7) + (fbm(x * 4 + 2, y * 14, z * 4, 5) - 0.5) * 0.6, c);
    }) },
    // 2 Earth
    { speed: 0.12, map: tex((x, y, z, c) => {
      const n = fbm(x * 1.7 + 3, y * 1.7, z * 1.7, 7), lat = Math.abs(y);
      if (n < 0.55) ramp([[0, 8, 28, 70], [0.75, 18, 58, 120], [1, 45, 110, 165]], n / 0.55, c);
      else {
        const k = (n - 0.55) / 0.45;
        c[0] = 48; c[1] = 92; c[2] = 40;
        mixc(c, 30, 64, 32, noise3(x * 12, y * 12, z * 12) * 0.6);
        mixc(c, 196, 168, 116, smooth(0.4, 0.62, noise3(x * 2.4 + 9, y * 2.4, z * 2.4) + (0.25 - Math.abs(lat - 0.4)) * 0.8));
        mixc(c, 120, 108, 90, smooth(0.25, 0.6, k) * 0.7);
        mixc(c, 135, 128, 105, smooth(0.62, 0.78, lat));
      }
      mixc(c, 238, 244, 248, smooth(0.84, 0.9, lat + (noise3(x * 6, y * 6, z * 6) - 0.5) * 0.12));
    }),
      clouds: tex((x, y, z, c) => {
        c[0] = c[1] = c[2] = 255;
        c[3] = smooth(0.5, 0.75, fbm(x * 2.2 + 1, y * 4.5, z * 2.2, 6)) * 235;
      }),
      moon: tex((x, y, z, c) => {
        const m = fbm(x * 1.4 + 4, y * 1.4, z * 1.4, 4), d = fbm(x * 8, y * 8, z * 8, 3);
        ramp(GRAY, 0.62 + (d - 0.5) * 0.4 - smooth(0.52, 0.6, m) * 0.35, c);
      }, g => craters(g, 70, 10)) },
    // 3 Mars
    { speed: 0.11, bump: 1.5, map: tex((x, y, z, c) => {
      const n = fbm(x * 2.2 + 6, y * 2.2, z * 2.2, 6), d = noise3(x * 20, y * 20, z * 20);
      ramp([[0, 95, 40, 22], [0.45, 170, 78, 42], [0.7, 205, 120, 75], [1, 225, 160, 115]], 0.55 + (n - 0.5) * 1.6 + (d - 0.5) * 0.15, c);
      mixc(c, 240, 232, 225, smooth(0.86, 0.92, Math.abs(y) + (noise3(x * 5, y * 5, z * 5) - 0.5) * 0.1));
    }, g => craters(g, 40, 6)) },
    // 4 Jupiter
    { speed: 0.16, map: tex((x, y, z, c) => {
      const yy = y + (fbm(x * 3, y * 3, z * 3, 4) - 0.5) * 0.1;
      ramp([[0, 125, 78, 50], [0.35, 178, 122, 82], [0.6, 222, 196, 160], [0.85, 240, 228, 206], [1, 250, 246, 236]],
        0.55 + 0.3 * Math.sin(yy * 21 + 0.8 * Math.sin(yy * 7)) + (fbm(x * 7, y * 28, z * 7, 4) - 0.5) * 0.4, c);
      mixc(c, 150, 140, 128, smooth(0.75, 1, Math.abs(y)) * 0.7);
      const e = spot(x, y, z, 1.2, -0.38, 0.24, 0.11);
      if (e < 1.6) {
        mixc(c, 245, 232, 210, smooth(1.6, 1.1, e) * 0.8);
        const s = 0.5 + 0.5 * Math.sin(Math.sqrt(e) * 9 + fbm(x * 9, y * 9, z * 9, 2) * 4);
        mixc(c, 185 + s * 30, 85 + s * 30, 55 + s * 15, smooth(1.05, 0.85, e));
      }
    }) },
    // 5 Saturn
    { speed: 0.15, ring: true, map: tex((x, y, z, c) => {
      const yy = y + (fbm(x * 3, y * 3, z * 3, 3) - 0.5) * 0.05;
      ramp([[0, 165, 128, 75], [0.4, 208, 175, 118], [0.7, 232, 210, 160], [1, 246, 234, 200]],
        0.55 + 0.2 * Math.sin(yy * 24 + 0.6 * Math.sin(yy * 6)) + (fbm(x * 6, y * 30, z * 6, 4) - 0.5) * 0.25, c);
      mixc(c, 140, 150, 160, smooth(0.8, 1, y) * 0.6);
    }) },
    // 6 Uranus
    { speed: -0.12, map: tex((x, y, z, c) => {
      ramp([[0, 110, 175, 188], [0.5, 160, 212, 220], [1, 205, 238, 240]],
        0.5 + 0.06 * Math.sin(y * 14) + (fbm(x * 3, y * 12, z * 3, 4) - 0.5) * 0.15 + smooth(0.6, 1, y) * 0.15, c);
    }) },
    // 7 Neptune
    { speed: 0.13, map: tex((x, y, z, c) => {
      const yy = y + (fbm(x * 3, y * 3, z * 3, 3) - 0.5) * 0.08;
      ramp([[0, 22, 40, 120], [0.5, 48, 88, 198], [1, 92, 140, 232]], 0.5 + 0.12 * Math.sin(yy * 16) + (fbm(x * 4, y * 14, z * 4, 5) - 0.5) * 0.4, c);
      mixc(c, 235, 242, 255, smooth(0.66, 0.8, fbm(x * 3 + 7, y * 26, z * 3, 4)) * smooth(0.15, 0.3, Math.abs(y)) * 0.9);
      mixc(c, 16, 26, 80, smooth(1, 0.6, spot(x, y, z, 0.5, -0.35, 0.2, 0.1)) * 0.9);
      mixc(c, 240, 245, 255, smooth(1, 0.5, spot(x, y, z, 0.56, -0.5, 0.2, 0.03)) * 0.85);
    }) },
    // 8 Pluto
    { speed: 0.08, bump: 1.5, map: tex((x, y, z, c) => {
      const n = fbm(x * 2.5 + 2, y * 2.5, z * 2.5, 6);
      ramp([[0, 80, 52, 38], [0.45, 160, 128, 98], [0.7, 205, 185, 160], [1, 238, 228, 212]], 0.55 + (n - 0.5) * 1.6, c);
      mixc(c, 242, 234, 220, smooth(1, 0.7, Math.min(spot(x, y, z, 2.0, 0.25, 0.32, 0.3), spot(x, y, z, 2.35, 0.1, 0.25, 0.28))));
    }, g => craters(g, 20, 5)) },
  ];

  // Scene, camera and lights (warm key light top-left + cool back light)
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 500);
  camera.position.z = 20;
  const key = new THREE.DirectionalLight(colors.key, 3.1); key.position.set(-6, 8, 7);
  const back = new THREE.DirectionalLight(colors.light, 1.4); back.position.set(2, 6, -6);
  scene.add(new THREE.AmbientLight(colors.light, 0.22), key, back);

  let stars: ThreeNS.Points<ThreeNS.BufferGeometry, ThreeNS.PointsMaterial>;
  {
    const N = 2600, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      pos.set([(rnd() - 0.5) * 160, (rnd() - 0.5) * 95, -40 - rnd() * 50], i * 3);
      const b = 0.25 + rnd() ** 2 * 0.75; col.set([b, b, b * (0.9 + rnd() * 0.2)], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    stars = new THREE.Points(geo, new THREE.PointsMaterial({ size: 1.3, sizeAttenuation: false, vertexColors: true }));
    scene.add(stars);
  }

  // Atmosphere: outer halo (back faces) + inner fresnel rim, both additive, tinted with the planet accent
  const VS = 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }';
  const HALO_FS = 'uniform vec3 color; uniform float strength; varying vec3 vN; varying vec3 vV; void main(){ float t = clamp(-dot(vN, vV) / 0.55, 0.0, 1.0); gl_FragColor = vec4(color, pow(t, 3.0) * strength * 0.9);\n#include <colorspace_fragment>\n}';
  const RIM_FS = 'uniform vec3 color; uniform float strength; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - max(dot(vN, vV), 0.0), 3.0); gl_FragColor = vec4(color, f * strength * 0.65);\n#include <colorspace_fragment>\n}';
  const glowMat = (fs: string, side: ThreeNS.Side, color: string) => new THREE.ShaderMaterial({
    vertexShader: VS, fragmentShader: fs, side, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { color: { value: new THREE.Color(color) }, strength: { value: 0 } },
  });

  const sphere = LITE ? new THREE.SphereGeometry(1, 64, 32) : new THREE.SphereGeometry(1, 96, 48);
  const items: Item[] = DEFS.map((def, i) => {
    const g = new THREE.Group(), tilt = new THREE.Group(), body = new THREE.Group();
    g.add(tilt); tilt.add(body);
    g.scale.setScalar(0.0001); g.visible = false;
    const spin = new THREE.Mesh(sphere, new THREE.MeshStandardMaterial({ roughness: 1 }));
    body.add(spin);
    const col = accents[i] || colors.light;
    const halo = new THREE.Mesh(sphere, glowMat(HALO_FS, THREE.BackSide, col)); halo.scale.setScalar(1.22);
    const rim = new THREE.Mesh(sphere, glowMat(RIM_FS, THREE.FrontSide, col)); rim.scale.setScalar(1.005);
    const it: Item = { i, def, g, tilt, spin, halo, rim, d: 0, vel: 0, painted: false, hw: def.ring ? 1.6 : 1 };
    if (def.clouds) {
      it.clouds = new THREE.Mesh(sphere, new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: 1 }));
      it.clouds.scale.setScalar(1.012); it.clouds.visible = false; body.add(it.clouds);
    }
    if (def.moon) {
      it.moon = new THREE.Mesh(sphere, new THREE.MeshStandardMaterial({ roughness: 1 }));
      it.moon.scale.setScalar(0.27); it.moon.position.set(1.5, 0.55, 0.5); tilt.add(it.moon);
    }
    if (def.ring) {
      it.ring = new THREE.Mesh(new THREE.RingGeometry(1.3, 2.1, 160), new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false }));
      it.ring.rotation.x = Math.PI / 2 - 0.3; it.ring.visible = false; body.add(it.ring);
      body.rotation.z = 0.45;
    }
    tilt.add(it.halo, it.rim);
    scene.add(g);
    return it;
  });

  // Carousel slots: center (large, cropped by the bottom edge), ±1 (cropped by the side edges), ±2..±4 parked off-screen
  const visH = 2 * 20 * Math.tan(THREE.MathUtils.degToRad(15));
  let visW = visH * ((el.clientWidth / el.clientHeight) || 16 / 9);
  function slot(d: number) {
    const H = visH, W = visW, a = Math.abs(d), s = Math.sign(d);
    if (W / H <= 0.8) {
      // PORTRAIT TIER (phones, upright tablets) — matches CSS @media (max-aspect-ratio: 4/5)
      // Disc top sits at 30% of the viewport height; side planets at ~36% (y pre-multiplied by 22/20 to undo z = -2 perspective).
      const Rc = Math.min(0.42 * H, 0.42 * W), Rs = Math.min(0.22 * H, 0.17 * W);
      if (a === 0) return [0, 0.2 * H - Rc, 0, Rc];
      if (a === 1) return [s * (0.5 * W - 0.35 * Rs), 0.154 * H, -2, Rs];
      return [s * (0.5 * W + 1.8 * Rs + (a - 2) * Rs), 0.154 * H, -3, Rs * 0.8];
    }
    // LANDSCAPE / DESKTOP (reference): big center disc cropped by the bottom edge, sides cropped by the screen edges
    const Rc = Math.min(0.42 * H, 0.28 * W), Rs = Math.min(0.22 * H, 0.15 * W);
    if (a === 0) return [0, -0.5 * H + 0.35 * Rc, 0, Rc];
    if (a === 1) return [s * (0.5 * W - 0.35 * Rs), 0.02 * H, -2, Rs];
    return [s * (0.5 * W + 1.8 * Rs + (a - 2) * Rs), 0.02 * H, -3, Rs * 0.8];
  }
  const wrapD = (i: number) => ((((i - cur) % 9) + 13) % 9) - 4;
  for (const it of items) {
    it.d = wrapD(it.i);
    const [x, y, z] = slot(it.d);
    it.g.position.set(x, y - (it.d === 0 ? 3 : 0), z);
  }
  function goTo(k: number) {
    cur = k;
    for (const it of items) {
      const nd = wrapD(it.i);
      if (Math.abs(nd) >= 2 && Math.abs(it.d) >= 1 && Math.sign(nd) !== Math.sign(it.d)) { const [x, y, z] = slot(nd); it.g.position.set(x, y, z); }
      if (nd === 0 && it.d !== 0 && !RM) it.vel = 2.2;
      it.d = nd;
    }
  }

  // High-res textures painted in priority order (center, neighbours, rest); onReady fires after the center one
  async function paint(it: Item) {
    const m = await it.def.map(TEX); if (!m) return;
    const mat = it.spin.material;
    mat.map = m;
    if (it.def.bump) { mat.bumpMap = m; mat.bumpScale = it.def.bump; }
    mat.needsUpdate = true;
    if (it.clouds && it.def.clouds) { const t = await it.def.clouds(TEX); if (!t) return; it.clouds.material.map = t; it.clouds.material.needsUpdate = true; it.clouds.visible = true; }
    if (it.moon && it.def.moon) { const t = await it.def.moon(TEX / 2); if (!t) return; Object.assign(it.moon.material, { map: t, bumpMap: t, bumpScale: 1.5 }); it.moon.material.needsUpdate = true; }
    if (it.ring) { it.ring.material.map = ringTex(TEX); it.ring.material.needsUpdate = true; it.ring.visible = true; }
    it.painted = true;
  }
  (async () => {
    const order = [0, 1, -1, 2, -2, 3, -3, 4, -4].map(o => (cur + o + 9) % 9);
    for (let n = 0; n < order.length; n++) {
      await paint(items[order[n]]);
      if (disposed) return;
      if (n === 0) onReady?.();
    }
  })();

  // Interaction: pointer parallax, drag to spin the center planet, click a side planet, touch swipe
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function hit(e: PointerEvent) {
    const r = cv.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const h = ray.intersectObjects(items.filter(it => it.g.visible).map(it => it.spin), false)[0];
    return h ? items.find(it => it.spin === h.object) ?? null : null;
  }
  let px = 0, py = 0, cx = 0, cy = 0;
  let drag: { x: number; x0: number; y0: number; moved: boolean; touch: boolean } | null = null;
  const onDown = (e: PointerEvent) => {
    onInteract?.();
    drag = { x: e.clientX, x0: e.clientX, y0: e.clientY, moved: false, touch: e.pointerType === 'touch' };
    cv.setPointerCapture?.(e.pointerId);
    if (!drag.touch && hit(e)?.d === 0) cv.style.cursor = 'grabbing';
  };
  const onMove = (e: PointerEvent) => {
    if (drag) {
      const dx = e.clientX - drag.x; drag.x = e.clientX;
      if (Math.abs(e.clientX - drag.x0) > 5) drag.moved = true;
      if (!drag.touch) {
        const c = items[cur];
        c.spin.rotation.y += dx * 0.006;
        if (c.clouds) c.clouds.rotation.y += dx * 0.006;
        c.vel = RM ? 0 : dx * 0.25;
      }
      return;
    }
    const h = hit(e);
    cv.style.cursor = !h ? 'default' : h.d === 0 ? 'grab' : 'pointer';
  };
  const onUp = (e: PointerEvent) => {
    if (!drag) return;
    const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
    if (drag.touch && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) onSwipe?.(dx < 0 ? 1 : -1);
    else if (!drag.moved) { const h = hit(e); if (h && h.d !== 0) onSelect?.(h.i); }
    drag = null;
    cv.style.cursor = 'default';
  };
  const onWin = (e: PointerEvent) => { px = (e.clientX / innerWidth) * 2 - 1; py = -((e.clientY / innerHeight) * 2 - 1); };
  cv.addEventListener('pointerdown', onDown);
  cv.addEventListener('pointermove', onMove);
  cv.addEventListener('pointerup', onUp);
  cv.addEventListener('pointercancel', onUp);
  addEventListener('pointermove', onWin);

  const ro = new ResizeObserver(() => {
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    visW = visH * camera.aspect;
  });
  ro.observe(el);

  const timer = new THREE.Timer();
  timer.connect(document);
  function frame(time?: number) {
    timer.update(time);
    const dt = Math.min(timer.getDelta(), 0.05), k = RM ? 1 : 1 - Math.exp(-dt * 3), kp = 1 - Math.exp(-dt * 2.5);
    cx += (px - cx) * kp; cy += (py - cy) * kp;
    camera.position.set(cx * parallax, cy * 0.6 * parallax, 20);
    camera.lookAt(0, 0, 0);
    if (!RM) stars.rotation.z += dt * 0.003;
    for (const it of items) {
      const [x, y, z, R] = slot(it.d), target = it.painted ? R / it.hw : 0.0001, p = it.g.position;
      p.x += (x - p.x) * k; p.y += (y - p.y) * k; p.z += (z - p.z) * k;
      const sc = it.g.scale.x + (target - it.g.scale.x) * k;
      it.g.scale.setScalar(sc);
      const center = it.d === 0;
      it.tilt.rotation.x += ((center ? -cy * 0.15 * parallax : 0) - it.tilt.rotation.x) * k;
      it.tilt.rotation.y += ((center ? cx * 0.25 * parallax : 0) - it.tilt.rotation.y) * k;
      const w = RM ? 0 : (it.def.speed + it.vel) * dt;
      it.spin.rotation.y += w;
      if (it.clouds) it.clouds.rotation.y += w * 1.25;
      if (it.moon && !RM) it.moon.rotation.y += dt * 0.1;
      it.vel *= Math.exp(-dt * 1.4);
      const st = center ? 1 : Math.abs(it.d) === 1 ? 0.55 : 0;
      for (const m of [it.halo, it.rim]) { const u = m.material.uniforms.strength; u.value += (st - u.value) * k; }
      it.g.visible = sc > 0.01 && Math.abs(p.x) < visW * 0.5 + 2.2 * sc * it.hw + 2;
    }
    renderer.render(scene, camera);
  }
  renderer.setAnimationLoop(frame);
  // Stop rendering while the orrery is off-screen (the page scrolls on to the footer below it)
  const io = new IntersectionObserver(([e]) => { renderer.setAnimationLoop(e.isIntersecting && !disposed ? frame : null); timer.update(); });
  io.observe(el);

  return {
    goTo,
    setParallax: (v: number) => { parallax = RM ? 0 : v; },
    dispose() {
      disposed = true;
      renderer.setAnimationLoop(null);
      ro.disconnect();
      io.disconnect();
      removeEventListener('pointermove', onWin);
      cv.removeEventListener('pointerdown', onDown);
      cv.removeEventListener('pointermove', onMove);
      cv.removeEventListener('pointerup', onUp);
      cv.removeEventListener('pointercancel', onUp);
      timer.dispose();
      // Free GPU memory: geometries, materials and generated textures
      scene.traverse(o => {
        const m = o as ThreeNS.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material as ThreeNS.Material | ThreeNS.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach(x => x.dispose()); else mat?.dispose();
      });
      textures.forEach(t => t.dispose());
      renderer.dispose();
      cv.remove();
    },
  };
}
