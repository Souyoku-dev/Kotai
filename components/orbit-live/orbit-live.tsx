"use client";

// Orbit Live: a real-time 3D solar system and Earth-orbit view.
// The shell owns the simulation clock, the data feeds, search, layers and the
// panels; the Three.js scene (orbit-stage → scene.ts) loads with ssr:false and
// reads the clock every frame. Planets come from astronomy-engine in the
// browser, so they work even if every network feed fails.

import "./orbit-live.css";
import dynamic from "next/dynamic";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { json2satrec } from "satellite.js";
import { prepare } from "@/lib/orbit/kepler";
import { normDes } from "@/lib/orbit/designation";
import type {
  ApproachesPayload,
  IssPayload,
  SatellitesPayload,
  ShowersPayload,
  SmallBodiesPayload,
  SourceStatus,
} from "@/lib/orbit/types";
import { readPalette } from "./colors";
import {
  LD_KM,
  buildSearchIndex,
  happeningNow,
  infoFor,
  kmText,
  search,
  shortDate,
  type Catalog,
  type InfoData,
  type SearchItem,
} from "./info";
import { DEFAULT_LAYERS, refKey, type Layers, type ObjRef, type SatItem, type Scale, type ShowerItem, type SmallBodyItem, type View } from "./model";
import type { SceneApi, SceneOptions } from "./scene";
import type { OrbitStageProps } from "./orbit-stage";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function StageLoadFailed({ onFail }: OrbitStageProps) {
  useEffect(() => {
    onFail(new Error("the 3D module could not be loaded"));
  }, [onFail]);
  return null;
}

const OrbitStage = dynamic<OrbitStageProps>(
  () => import("./orbit-stage").catch(() => ({ default: StageLoadFailed })),
  { ssr: false, loading: () => null },
);

// ── Time ────────────────────────────────────────────────────────────────────
const SPEEDS = [
  { label: "1×", long: "real time", v: 1 },
  { label: "1 h/s", long: "1 hour per second", v: 3600 },
  { label: "1 day/s", long: "1 day per second", v: 86_400 },
  { label: "1 wk/s", long: "1 week per second", v: 604_800 },
  { label: "1 mo/s", long: "1 month per second", v: 2_629_800 },
] as const;

interface ClockState {
  baseSim: number; // sim ms at baseReal
  baseReal: number; // wall ms
  rate: number; // sim seconds per real second, signed
  playing: boolean;
}

const simNow = (c: ClockState) => (c.playing ? c.baseSim + (Date.now() - c.baseReal) * c.rate : c.baseSim);

// ── Data ────────────────────────────────────────────────────────────────────
type FeedKey = "small" | "approaches" | "satellites" | "iss" | "showers";
const FEEDS: Record<FeedKey, { url: string; name: string }> = {
  small: { url: "/api/orbit/small-bodies", name: "Asteroids and comets" },
  approaches: { url: "/api/orbit/approaches", name: "Close approaches" },
  satellites: { url: "/api/orbit/satellites", name: "Satellites" },
  iss: { url: "/api/orbit/iss", name: "ISS live position" },
  showers: { url: "/api/orbit/showers", name: "Meteor showers" },
};

const PLANET_SOURCE: SourceStatus = {
  id: "astronomy-engine",
  name: "astronomy-engine (planets and moons, computed in your browser)",
  url: "https://github.com/cosinekitty/astronomy",
  ok: true,
  fetchedAt: null,
};

const EMPTY_CATALOG: Catalog = { small: [], sats: [], showers: [], approaches: [], iss: null };

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as T;
}

// ── Formatting ──────────────────────────────────────────────────────────────
const fmtLocal = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" });
const fmtUtc = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
const fmtFetched = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const isoDate = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const fetchedText = (iso: string | null) => (iso ? `fetched ${fmtFetched.format(new Date(iso))}` : "computed live");

const LAYER_ROWS: { key: keyof Layers; label: string; swatch?: string }[] = [
  { key: "planets", label: "Planets", swatch: "var(--planet-earth)" },
  { key: "moons", label: "Moons", swatch: "var(--planet-mercury)" },
  { key: "asteroids", label: "Asteroids", swatch: "var(--lavender)" },
  { key: "phas", label: "PHAs", swatch: "var(--warning)" },
  { key: "comets", label: "Comets", swatch: "var(--verified)" },
  { key: "showers", label: "Meteor showers", swatch: "var(--twilight-lilac)" },
  { key: "satellites", label: "Satellites", swatch: "var(--peach)" },
  { key: "orbits", label: "Orbits" },
  { key: "labels", label: "Labels" },
];

/** Which view an object lives in; Earth and the Moon are in both. */
function viewFor(ref: ObjRef, current: View): View {
  if (ref.kind === "sat") return "earth";
  if ((ref.kind === "planet" && ref.name === "Earth") || (ref.kind === "moon" && ref.name === "Moon")) return current;
  return "solar";
}

// ── Icons ───────────────────────────────────────────────────────────────────
const Icon = ({ d, size = 16 }: { d: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const PLAY = "M5 3.5v9l7-4.5z";
const PAUSE = "M5 3.5v9M11 3.5v9";
const REVERSE = "M7 4L3 8l4 4M13 4L9 8l4 4";
const CLOSE = "M4 4l8 8M12 4l-8 8";
const SEARCH = "M7 12.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM11 11l3.5 3.5";

// ── Chart ───────────────────────────────────────────────────────────────────
function DistanceChart({ chart }: { chart: NonNullable<InfoData["chart"]> }) {
  const W = 320, H = 120, L = 34, R = 6, T = 8, B = 20;
  const pts = chart.points;
  if (pts.length < 2) return null;
  const t0 = pts[0].t, t1 = pts[pts.length - 1].t;
  let lo = Infinity, hi = -Infinity;
  for (const p of pts) {
    lo = Math.min(lo, p.v);
    hi = Math.max(hi, p.v);
  }
  if (hi - lo < 1e-9) {
    hi += 1;
    lo -= 1;
  }
  const x = (t: number) => L + ((t - t0) / (t1 - t0)) * (W - L - R);
  const y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const line = pts.map((p, k) => `${k ? "L" : "M"}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join("");
  const area = `${line}L${x(t1).toFixed(1)},${H - B}L${x(t0).toFixed(1)},${H - B}Z`;
  const num = (v: number) => (Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(3));
  const minP = pts.reduce((a, b) => (b.v < a.v ? b : a));
  return (
    <figure className="ol-chart" aria-label={`${chart.title}. Lowest ${num(minP.v)} ${chart.unit} on ${shortDate(minP.t)}.`}>
      <p className="ol-h">{chart.title}</p>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-hidden="true">
        <line className="ol-axis" x1={L} x2={W - R} y1={H - B} y2={H - B} />
        <line className="ol-axis" x1={L} x2={L} y1={T} y2={H - B} />
        <path className="ol-area" d={area} />
        <path className="ol-line" d={line} />
        <text x={L - 4} y={T + 8} textAnchor="end">{num(hi)}</text>
        <text x={L - 4} y={H - B} textAnchor="end">{num(lo)}</text>
        <text x={L} y={H - 5}>{shortDate(t0)}</text>
        <text x={W - R} y={H - 5} textAnchor="end">{shortDate(t1)}</text>
      </svg>
      <figcaption className="ol-muted" style={{ fontSize: 11 }}>{chart.unit}</figcaption>
    </figure>
  );
}

// ── Info panel ──────────────────────────────────────────────────────────────
function InfoPanel({ info, onClose, onFocus, reduced }: { info: InfoData; onClose: () => void; onFocus: () => void; reduced: boolean }) {
  return (
    <motion.aside
      className="ol-panel ol-right"
      aria-label={`${info.name} details`}
      initial={reduced ? { opacity: 0 } : { opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={reduced ? { opacity: 0 } : { opacity: 0, x: 24 }}
      transition={{ duration: reduced ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="ol-info-head">
        <div>
          <p className="ol-type">{info.type}</p>
          <h2 className="ol-name">{info.name}</h2>
        </div>
        <button type="button" className="ol-x" onClick={onClose} aria-label="Close details">
          <Icon d={CLOSE} />
        </button>
      </div>
      <dl className="ol-rows">
        {info.rows.map((r) => (
          <div key={r.label} style={{ display: "contents" }}>
            <dt>{r.label}</dt>
            <dd>{r.value}</dd>
          </div>
        ))}
      </dl>
      {info.approach && (
        <p className="ol-approach">
          <strong>Next close approach</strong>
          <br />
          {fmtUtc.format(new Date(info.approach.timeUtc))} UTC at {kmText(info.approach.distKm)} ({(info.approach.distKm / LD_KM).toFixed(1)} lunar distances), {info.approach.vRelKms.toFixed(1)} km/s
          <br />
          <span className="ol-muted">{info.approach.source}</span>
        </p>
      )}
      {info.visibility && <p className="ol-vis">{info.visibility}</p>}
      {info.chart && <DistanceChart chart={info.chart} />}
      {info.note && <p className="ol-note">{info.note}</p>}
      <div className="ol-actions">
        <button type="button" className="ol-btn" onClick={onFocus}>
          Focus
        </button>
        <Link className="ol-btn ol-btn--primary" href={`/ask?q=${encodeURIComponent(info.askQuery)}`}>
          Ask KŌTAI about this
        </Link>
      </div>
      {info.sources.length > 0 && (
        <ul className="ol-src" aria-label="Sources">
          {info.sources.map((s) => (
            <li key={s.name + s.url}>
              Source:{" "}
              <a href={s.url} target="_blank" rel="noreferrer">
                {s.name}
              </a>
              , {fetchedText(s.fetchedAt)}
            </li>
          ))}
        </ul>
      )}
    </motion.aside>
  );
}

// ── Shell ───────────────────────────────────────────────────────────────────
export function OrbitLive() {
  const reduced = !!useReducedMotion();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const labelsRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<SceneApi | null>(null);
  const clockRef = useRef<ClockState>({ baseSim: 0, baseReal: 0, rate: 1, playing: true });

  const [t, setT] = useState({ sim: 0, real: 0 }); // clock snapshot for rendering
  const mounted = t.real > 0;
  const [sceneFailed, setSceneFailed] = useState(false);
  const [view, setViewState] = useState<View>("solar");
  const [scale, setScaleState] = useState<Scale>("readable");
  const [layers, setLayersState] = useState<Layers>(DEFAULT_LAYERS);
  const [selected, setSelected] = useState<ObjRef | null>(null);
  const [catalog, setCatalog] = useState<Catalog>(EMPTY_CATALOG);
  const [sources, setSources] = useState<Partial<Record<FeedKey, SourceStatus[]>>>({});
  const [pending, setPending] = useState<FeedKey[]>(Object.keys(FEEDS) as FeedKey[]);
  const [speed, setSpeed] = useState(0);
  const [reverse, setReverse] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [stats, setStats] = useState({ fps: 0, satsHidden: false });
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const viewRef = useRef(view);
  useEffect(() => {
    viewRef.current = view;
  }, [view]);

  const snap = useCallback(() => setT({ sim: simNow(clockRef.current), real: Date.now() }), []);

  // Start the clock on the client only (no server/client time mismatch).
  useEffect(() => {
    clockRef.current = { baseSim: Date.now(), baseReal: Date.now(), rate: 1, playing: true };
    const raf = requestAnimationFrame(snap);
    const id = window.setInterval(snap, 250);
    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(id);
    };
  }, [snap]);

  // ── Feeds ──
  useEffect(() => {
    let alive = true;
    const done = (k: FeedKey, s: SourceStatus[]) => {
      if (!alive) return;
      setSources((prev) => ({ ...prev, [k]: s }));
      setPending((prev) => prev.filter((p) => p !== k));
    };
    const failed = (k: FeedKey, err: unknown) =>
      done(k, [{ id: k, name: FEEDS[k].name, url: FEEDS[k].url, ok: false, fetchedAt: null, error: err instanceof Error ? err.message : "request failed" }]);

    getJson<SmallBodiesPayload>(FEEDS.small.url)
      .then((p) => {
        const small: SmallBodyItem[] = [];
        for (const body of p.bodies) {
          try {
            small.push({ body, prep: prepare(body.el), group: body.group });
          } catch {
            /* skip a malformed orbit */
          }
        }
        if (alive) setCatalog((c) => ({ ...c, small }));
        done("small", p.sources);
      })
      .catch((e) => failed("small", e));

    getJson<ApproachesPayload>(FEEDS.approaches.url)
      .then((p) => {
        if (alive) setCatalog((c) => ({ ...c, approaches: p.approaches }));
        done("approaches", p.sources);
      })
      .catch((e) => failed("approaches", e));

    getJson<SatellitesPayload>(FEEDS.satellites.url)
      .then((p) => {
        const sats: SatItem[] = [];
        for (const rec of p.satellites) {
          try {
            const satrec = json2satrec(rec.omm as unknown as Parameters<typeof json2satrec>[0]);
            if (satrec.error) continue;
            sats.push({ rec, satrec, isIss: rec.omm.NORAD_CAT_ID === 25544 });
          } catch {
            /* skip a bad element set */
          }
        }
        if (alive) setCatalog((c) => ({ ...c, sats }));
        done("satellites", p.sources);
      })
      .catch((e) => failed("satellites", e));

    getJson<IssPayload>(FEEDS.iss.url)
      .then((p) => {
        if (alive) setCatalog((c) => ({ ...c, iss: p.iss }));
        done("iss", p.sources);
      })
      .catch((e) => failed("iss", e));

    getJson<ShowersPayload>(FEEDS.showers.url)
      .then((p) => {
        const showers: ShowerItem[] = p.showers.map((shower) => {
          let prep = null;
          try {
            prep = shower.parentOrbit ? prepare(shower.parentOrbit.el) : null;
          } catch {
            prep = null;
          }
          return { shower, prep };
        });
        if (alive) setCatalog((c) => ({ ...c, showers }));
        done("showers", p.sources);
      })
      .catch((e) => failed("showers", e));

    return () => {
      alive = false;
    };
  }, []);

  // Push data into the scene whenever it (or the scene) changes.
  const [sceneReady, setSceneReady] = useState(false);
  useEffect(() => {
    if (sceneReady) sceneRef.current?.setSmallBodies(catalog.small);
  }, [catalog.small, sceneReady]);
  useEffect(() => {
    if (sceneReady) sceneRef.current?.setSatellites(catalog.sats);
  }, [catalog.sats, sceneReady]);
  useEffect(() => {
    if (sceneReady) sceneRef.current?.setShowers(catalog.showers);
  }, [catalog.showers, sceneReady]);
  useEffect(() => {
    if (sceneReady) sceneRef.current?.setLayers(layers);
  }, [layers, sceneReady]);
  useEffect(() => {
    if (sceneReady) sceneRef.current?.setView(view);
  }, [view, sceneReady]);
  useEffect(() => {
    if (sceneReady) sceneRef.current?.setScale(scale);
  }, [scale, sceneReady]);
  useEffect(() => {
    if (sceneReady) sceneRef.current?.select(selected);
  }, [selected, sceneReady]);

  // ── Scene wiring (stable callbacks; the stage mounts once) ──
  const getOptions = useCallback(
    (): SceneOptions => ({
      palette: readPalette(),
      clock: { now: () => simNow(clockRef.current) },
      reducedMotion: window.matchMedia(REDUCED_MOTION_QUERY).matches,
      onPick: (ref) => {
        setSelected(ref);
        if (ref) setSheetOpen(false);
      },
      onStats: (s) => setStats(s),
    }),
    [],
  );
  const onScene = useCallback((s: SceneApi | null) => {
    sceneRef.current = s;
    setSceneReady(!!s);
  }, []);
  const onFail = useCallback((err: unknown) => {
    console.error("Orbit Live: the 3D scene could not start:", err instanceof Error ? err.message : String(err));
    setSceneFailed(true);
  }, []);

  // ── Selection ──
  const choose = useCallback((ref: ObjRef, focus = true) => {
    const v = viewFor(ref, viewRef.current);
    if (v !== viewRef.current) setViewState(v);
    setSelected(ref);
    setSheetOpen(false);
    if (focus) {
      // Let the view switch land before flying the camera.
      window.setTimeout(() => sceneRef.current?.focus(ref), 0);
    }
  }, []);

  // ── Clock controls ──
  const rebase = (patch: Partial<ClockState>) => {
    const c = clockRef.current;
    const now = simNow(c);
    clockRef.current = { ...c, baseSim: now, baseReal: Date.now(), ...patch };
    snap();
  };
  const setRate = (idx: number, rev: boolean) => {
    setSpeed(idx);
    setReverse(rev);
    rebase({ rate: SPEEDS[idx].v * (rev ? -1 : 1) });
  };
  const togglePlay = () => {
    const next = !clockRef.current.playing;
    setPlaying(next);
    rebase({ playing: next });
  };
  const goNow = () => {
    setSpeed(0);
    setReverse(false);
    setPlaying(true);
    clockRef.current = { baseSim: Date.now(), baseReal: Date.now(), rate: 1, playing: true };
    snap();
  };
  const setDate = (value: string) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!m) return;
    const cur = new Date(simNow(clockRef.current));
    const t = Date.UTC(+m[1], +m[2] - 1, +m[3], cur.getUTCHours(), cur.getUTCMinutes(), cur.getUTCSeconds());
    if (!Number.isFinite(t)) return;
    clockRef.current = { ...clockRef.current, baseSim: t, baseReal: Date.now() };
    snap();
  };

  // ── Keyboard: Space plays or pauses, Escape closes the details ──
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(t.tagName))) return;
      if (e.key === " " && !e.altKey && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        const next = !clockRef.current.playing;
        setPlaying(next);
        const c = clockRef.current;
        clockRef.current = { ...c, baseSim: simNow(c), baseReal: Date.now(), playing: next };
        snap();
      } else if (e.key === "Escape") {
        setSelected(null);
        setSheetOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [snap]);

  // ── Derived ──
  const sim = t.sim;
  const simSecond = Math.floor(sim / 1000);
  const realNow = t.real;
  const isLive = mounted && playing && speed === 0 && !reverse && Math.abs(sim - realNow) < 5000;

  const index = useMemo(() => buildSearchIndex(catalog), [catalog]);
  const results: SearchItem[] = useMemo(() => search(index, query), [index, query]);

  // Info refreshes once per simulated second (or each tick when time runs fast).
  const infoKey = `${refKey(selected)}|${simSecond}|${catalog.small.length}|${catalog.sats.length}|${catalog.approaches.length}|${catalog.showers.length}`;
  const info = useMemo(() => (mounted && selected ? infoFor(selected, sim, catalog) : null), [infoKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const nowMinute = Math.floor(realNow / 10_000);
  const happening = useMemo(() => (mounted ? happeningNow(realNow, catalog) : null), [nowMinute, catalog, mounted]); // eslint-disable-line react-hooks/exhaustive-deps

  const approachRef = useMemo<ObjRef | null>(() => {
    const a = happening?.approach;
    if (!a) return null;
    const id = normDes(a.id), nm = normDes(a.name);
    const k = catalog.small.findIndex((it) => normDes(it.body.id) === id || normDes(it.body.name).includes(nm) || normDes(it.body.name).includes(id));
    return k >= 0 ? { kind: "small", index: k } : null;
  }, [happening, catalog.small]);

  const allSources: SourceStatus[] = [PLANET_SOURCE, ...(Object.keys(FEEDS) as FeedKey[]).flatMap((k) => sources[k] ?? [])];
  const failedSources = allSources.filter((s) => !s.ok);
  const loading = pending.length > 0;

  // ── Search keyboard ──
  const pick = (it: SearchItem) => {
    choose(it.ref);
    setQuery("");
    setSearchOpen(false);
    setActive(0);
  };
  const onSearchKey = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSearchOpen(true);
      setActive((a) => Math.min(a + 1, Math.max(0, results.length - 1)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      if (results[active]) {
        e.preventDefault();
        pick(results[active]);
      }
    } else if (e.key === "Escape") {
      setSearchOpen(false);
    }
  };

  const toggleLayer = (k: keyof Layers) => setLayersState((l) => ({ ...l, [k]: !l[k] }));
  const simDate = mounted ? new Date(sim) : null;

  return (
    <section className="ol" aria-label="Orbit Live" data-lenis-prevent>
      <div ref={stageRef} className="ol__stage" />
      <div ref={labelsRef} className="ol__labels" aria-hidden="true" />
      {mounted && <OrbitStage stageRef={stageRef} labelsRef={labelsRef} getOptions={getOptions} onScene={onScene} onFail={onFail} />}
      {sceneFailed && (
        <p className="ol-nowebgl">
          The 3D view couldn&apos;t start in this browser. Search, details and time still work.
        </p>
      )}

      {/* Left panel: title, search, view, layers, sources */}
      <button type="button" className="ol-btn ol-sheet-toggle" aria-expanded={sheetOpen} aria-controls="ol-left" onClick={() => setSheetOpen((o) => !o)}>
        <Icon d={SEARCH} />
        {sheetOpen ? "Close" : "Search and layers"}
      </button>
      {/* Phone only (hidden by CSS elsewhere): tapping outside the open sheet closes it. */}
      {sheetOpen && <button type="button" className="ol-scrim" aria-label="Close search and layers" onClick={() => setSheetOpen(false)} />}
      <aside id="ol-left" className="ol-panel ol-left" data-open={sheetOpen} aria-label="Search and layers">
        <div className="ol-left-head">
          <div>
            <h1 className="ol-title">ORBIT LIVE</h1>
            <p className="ol-sub">The solar system and Earth&apos;s orbit, in real time</p>
          </div>
          <button type="button" className="ol-x ol-sheet-close" onClick={() => setSheetOpen(false)} aria-label="Close search and layers">
            <Icon d={CLOSE} />
          </button>
        </div>

        <div className="ol-search">
          <label className="ol-sr" htmlFor="ol-q">
            Search planets, asteroids, comets and satellites
          </label>
          <input
            id="ol-q"
            type="search"
            role="combobox"
            aria-expanded={searchOpen && results.length > 0}
            aria-controls="ol-results"
            aria-autocomplete="list"
            aria-activedescendant={searchOpen && results[active] ? `ol-r-${active}` : undefined}
            placeholder="Search: Mars, Ceres, ISS, 25544…"
            autoComplete="off"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
              setSearchOpen(true);
            }}
            onFocus={() => setSearchOpen(true)}
            onBlur={() => window.setTimeout(() => setSearchOpen(false), 120)}
            onKeyDown={onSearchKey}
          />
          {searchOpen && results.length > 0 && (
            <ul id="ol-results" className="ol-results" role="listbox">
              {results.map((r, k) => (
                <li
                  key={refKey(r.ref)}
                  id={`ol-r-${k}`}
                  role="option"
                  aria-selected={k === active}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    pick(r);
                  }}
                  onMouseEnter={() => setActive(k)}
                >
                  <span>{r.label}</span>
                  <small>{r.sub}</small>
                </li>
              ))}
            </ul>
          )}
          {searchOpen && query.trim() && results.length === 0 && (
            <p className="ol-muted" style={{ margin: "6px 2px 0", fontSize: 12 }}>
              {loading ? "Still loading asteroids and satellites…" : "Nothing matches that name or number."}
            </p>
          )}
        </div>

        <div>
          <p className="ol-h" id="ol-view-h">View</p>
          <div className="ol-seg" role="group" aria-labelledby="ol-view-h">
            <button type="button" aria-pressed={view === "solar"} onClick={() => setViewState("solar")}>
              Solar system
            </button>
            <button type="button" aria-pressed={view === "earth"} onClick={() => setViewState("earth")}>
              Earth orbit
            </button>
          </div>
        </div>

        {view === "solar" && (
          <div>
            <p className="ol-h" id="ol-scale-h">Distance scale</p>
            <div className="ol-seg" role="group" aria-labelledby="ol-scale-h">
              <button type="button" aria-pressed={scale === "readable"} onClick={() => setScaleState("readable")}>
                Readable scale
              </button>
              <button type="button" aria-pressed={scale === "true"} onClick={() => setScaleState("true")}>
                True scale
              </button>
            </div>
          </div>
        )}

        <fieldset className="ol-layers">
          <legend className="ol-h" style={{ gridColumn: "1 / -1" }}>
            Layers
          </legend>
          {LAYER_ROWS.map((row) => (
            <label key={row.key} className="ol-check">
              <input type="checkbox" checked={layers[row.key]} onChange={() => toggleLayer(row.key)} />
              {row.swatch && <span className="ol-swatch" style={{ background: row.swatch }} aria-hidden="true" />}
              {row.label}
            </label>
          ))}
        </fieldset>

        {stats.satsHidden && layers.satellites && view === "earth" && (
          <p className="ol-warn">Satellites are hidden more than 30 days from today, because their orbit data only holds near the present.</p>
        )}
        {failedSources.length > 0 && (
          <p className="ol-warn" role="status">
            {failedSources.map((s) => s.name).join(", ")} couldn&apos;t load. Planets and moons still work.
          </p>
        )}

        <details className="ol-sources">
          <summary>
            Sources{loading ? " (loading…)" : ""}
            {stats.fps ? ` · ${stats.fps} fps` : ""}
          </summary>
          <ul>
            {allSources.map((s) => (
              <li key={s.id + s.name}>
                <span className={`ol-dot${s.ok ? "" : " ol-dot--bad"}`} aria-hidden="true" />
                <span>
                  <a href={s.url} target="_blank" rel="noreferrer">
                    {s.name}
                  </a>
                  <br />
                  <span className="ol-muted">
                    {s.ok ? `${s.count != null ? `${s.count} objects, ` : ""}${fetchedText(s.fetchedAt)}` : `Failed: ${s.error ?? "no data"}`}
                  </span>
                </span>
              </li>
            ))}
            {pending.map((k) => (
              <li key={k}>
                <span className="ol-dot ol-dot--wait" aria-hidden="true" />
                <span className="ol-muted">{FEEDS[k].name}: loading…</span>
              </li>
            ))}
          </ul>
        </details>
      </aside>

      {/* Happening now */}
      {happening && (
        <div className="ol-now" role="region" aria-label="Happening now">
          {happening.approach && (
            <button
              type="button"
              className="ol-now__item"
              disabled={!approachRef}
              onClick={() => approachRef && choose(approachRef)}
              title={approachRef ? "Show this asteroid" : "This object isn't in the loaded catalogue"}
            >
              <span className="ol-now__k">Next close approach · {shortDate(Date.parse(happening.approach.timeUtc))}</span>
              <span className="ol-now__v">
                {happening.approach.name} · {(happening.approach.distKm / LD_KM).toFixed(1)} LD
              </span>
            </button>
          )}
          {happening.shower && (
            <button type="button" className="ol-now__item" onClick={() => choose({ kind: "shower", code: happening.shower!.s.code })}>
              <span className="ol-now__k">{happening.shower.active ? "Meteor shower active" : "Next meteor shower"}</span>
              <span className="ol-now__v">
                {happening.shower.s.name} · peak {shortDate(happening.shower.peak.getTime())}
              </span>
            </button>
          )}
          {happening.iss && (
            <button
              type="button"
              className="ol-now__item"
              disabled={happening.issIndex < 0}
              onClick={() => happening.issIndex >= 0 && choose({ kind: "sat", index: happening.issIndex })}
            >
              <span className="ol-now__k">ISS now</span>
              <span className="ol-now__v">
                {Math.abs(happening.iss.lat).toFixed(1)}°{happening.iss.lat >= 0 ? "N" : "S"} {Math.abs(happening.iss.lon).toFixed(1)}°{happening.iss.lon >= 0 ? "E" : "W"} · {happening.iss.altKm.toFixed(0)} km
              </span>
            </button>
          )}
        </div>
      )}

      {/* Info panel */}
      <AnimatePresence>
        {info && selected && (
          <InfoPanel
            key={refKey(selected)}
            info={info}
            reduced={reduced}
            onClose={() => setSelected(null)}
            onFocus={() => sceneRef.current?.focus(selected)}
          />
        )}
      </AnimatePresence>

      {loading && (
        <div className="ol-panel ol-loading" role="status">
          <span className="ol-spin" aria-hidden="true" />
          Loading asteroids, comets and satellites…
        </div>
      )}

      {/* Time bar */}
      <div className="ol-panel ol-time" role="group" aria-label="Time controls">
        <button type="button" className="ol-icon" onClick={togglePlay} aria-label={playing ? "Pause" : "Play"}>
          <Icon d={playing ? PAUSE : PLAY} />
        </button>
        <button type="button" className="ol-icon" aria-pressed={reverse} aria-label="Run time backwards" onClick={() => setRate(speed, !reverse)}>
          <Icon d={REVERSE} />
        </button>
        <div className="ol-clock" aria-live="off">
          <strong>{simDate ? fmtLocal.format(simDate) : "—"}</strong>
          <span>
            <span className="ol-clock__utc">{simDate ? `${fmtUtc.format(simDate)} UTC` : ""}</span> {isLive ? <span className="ol-live">Live</span> : null}
          </span>
        </div>
        <div className="ol-seg" role="group" aria-label="Speed">
          {SPEEDS.map((s, k) => (
            <button key={s.v} type="button" aria-pressed={speed === k} aria-label={s.long} onClick={() => setRate(k, reverse)}>
              {s.label}
            </button>
          ))}
        </div>
        <label className="ol-sr" htmlFor="ol-date">
          Date (UTC)
        </label>
        <input id="ol-date" className="ol-date" type="date" value={simDate ? isoDate(sim) : ""} min="1900-01-01" max="2100-12-31" onChange={(e) => setDate(e.target.value)} />
        <button type="button" className="ol-btn" onClick={goNow} disabled={isLive}>
          Now
        </button>
      </div>
    </section>
  );
}
