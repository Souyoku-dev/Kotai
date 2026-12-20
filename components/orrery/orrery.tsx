"use client";

// The Orrery: a full-viewport 3D planet carousel, ported from
// docs/orrery-spec.md (§6 markup, §9b entrance, §10b UI controller,
// §10c tone sampling, §10d autoplay and keyboard, §11 reduced motion).
// The markup is server-rendered with the Mars state, so the first paint is
// complete before any JS or WebGL runs; render(i) then overwrites it in place.
// The 3D stage is a separate client component loaded with ssr:false.

import "./orrery.css";
import dynamic from "next/dynamic";
import { memo, useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { useRouter } from "next/navigation";
import { onPreloaded } from "@/components/site/preloader-signal";
import { DATA, EARTH, EASE, MAXD, NAMES, PLANETS, pad, statVals } from "./orrery-data";
import type { HeroApi, HeroOptions } from "./create-hero";
import type { OrreryStageProps } from "./orrery-stage";

// Replaces the reference's editor props (§2).
const CONFIG = { autoplay: true, startPlanet: "Mars", parallax: 1 }; // parallax: 0–2, step 0.1

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/** Shown when the stage's code cannot load (e.g. offline): reports the failure once. */
function StageLoadFailed({ onFail }: OrreryStageProps) {
  useEffect(() => {
    onFail(new Error("the 3D module could not be loaded"));
  }, [onFail]);
  return null;
}

const OrreryStage = dynamic<OrreryStageProps>(
  () => import("./orrery-stage").catch(() => ({ default: StageLoadFailed })),
  { ssr: false, loading: () => null },
);

const startIndex = () => {
  const k = NAMES.indexOf(CONFIG.startPlanet);
  return k < 0 ? 3 : k;
};
const askHref = (name: string) => `/ask?q=${encodeURIComponent(`Tell me about ${name}`)}`;
const titleHtml = (name: string) =>
  [...name.toUpperCase()].map((ch) => `<span data-l aria-hidden="true">${ch}</span>`).join("");

const ArrowLeft = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <path d="M13 8H3M7 4L3 8l4 4" />
  </svg>
);
const ArrowRight = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <path d="M3 8h10M9 4l4 4-4 4" />
  </svg>
);

type Controller = {
  stageOptions: () => HeroOptions;
  setScene: (scene: HeroApi | null) => void;
  fail: (err: unknown) => void;
};

function OrreryView() {
  const router = useRouter();
  const rootRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const ctlRef = useRef<Controller | null>(null);
  const [stageOn, setStageOn] = useState(false);

  // Initial (server-rendered) state: the start planet, Mars.
  const i0 = startIndex();
  const p0 = PLANETS[i0];
  const pi0 = (i0 + 8) % 9;
  const ni0 = (i0 + 1) % 9;
  const v0 = statVals(DATA[i0], i0 === 2);
  const moons0 = v0.moons.filled;

  // §9b: arm the copy entrance before the first paint. (The spec does this with
  // a blocking <head> script; inside KŌTAI a layout effect runs before paint on
  // client navigations, and on a full load the site preloader covers the page.)
  useLayoutEffect(() => {
    if (!window.matchMedia(REDUCED_MOTION_QUERY).matches) rootRef.current?.classList.add("anim");
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    if (!root || !stage) return;
    const q = <T extends Element = HTMLElement>(part: string) => root.querySelector<T>(`[data-part="${part}"]`)!;

    const title = q("title");
    const stats = q("stats");
    const status = q("status");
    const prevBtn = q<HTMLButtonElement>("prev");
    const nextBtn = q<HTMLButtonElement>("next");
    const prevNum = q("prev-num");
    const nextNum = q("next-num");
    const prevName = q("prev-name");
    const nextName = q("next-name");
    const orbPrev = q<HTMLButtonElement>("orb-prev");
    const orbNext = q<HTMLButtonElement>("orb-next");
    const cta = q<HTMLAnchorElement>("cta");
    const ctaLabel = q("cta-label");
    const segs = [...root.querySelectorAll<HTMLElement>("[data-part=atm-seg]")];
    const moonEls = [...root.querySelectorAll<HTMLElement>("[data-part=moon]")];

    const RM = window.matchMedia(REDUCED_MOTION_QUERY).matches;
    let cur = startIndex();
    let dir = 1;
    let last = Date.now();
    let ready = false;
    let scene: HeroApi | null = null;
    let inView = true;
    let disposed = false;
    const tones = { prev: 0, next: 0 }; // 0 = light text, 1 = dark text
    let sc: HTMLCanvasElement | undefined;
    let sctx: CanvasRenderingContext2D | null = null;

    const setText = (part: string, text: string) => {
      q(part).textContent = text;
    };

    /** §10b render(i): synchronous, idempotent; only text and style.width/left change. */
    function render(i: number) {
      const p = PLANETS[i];
      root!.style.setProperty("--orrery-accent", `var(${p.accentVar})`); // --orrery-accent-glow follows in CSS
      title.setAttribute("aria-label", p.name);
      title.replaceChildren(
        ...[...p.name.toUpperCase()].map((ch) => {
          const s = document.createElement("span");
          s.setAttribute("data-l", "");
          s.setAttribute("aria-hidden", "true");
          s.textContent = ch;
          return s;
        }),
      );
      const pi = (i + 8) % 9;
      const ni = (i + 1) % 9;
      prevNum.textContent = `← ${pad(pi + 1)}`;
      nextNum.textContent = `${pad(ni + 1)} →`;
      prevName.textContent = PLANETS[pi].name;
      nextName.textContent = PLANETS[ni].name;
      prevBtn.setAttribute("aria-label", `Previous planet: ${PLANETS[pi].name}`);
      nextBtn.setAttribute("aria-label", `Next planet: ${PLANETS[ni].name}`);
      ctaLabel.textContent = `Explore ${p.name}`;
      cta.setAttribute("href", askHref(p.name));

      const v = statVals(DATA[i], i === 2);
      setText("atm-big", v.atm.big);
      setText("atm-unit", v.atm.unit);
      setText("atm-note", v.atm.note);
      segs.forEach((el, k) => {
        el.style.width = v.atm.segs[k];
        el.classList.toggle("is-empty", v.atm.segs[k] === "0%");
      });
      setText("temp-big", v.temp.big);
      setText("temp-note", v.temp.note);
      const mark = q("temp-mark");
      mark.style.left = v.temp.left;
      mark.style.width = v.temp.width;
      setText("g-big", v.g.big);
      q("g-fill").style.width = v.g.fill;
      setText("g-note", v.g.note);
      setText("moons-big", v.moons.big);
      moonEls.forEach((el, k) => {
        const none = v.moons.filled === 0 && k === 0; // 0 moons → exactly ONE hollow dot
        el.hidden = !(k < v.moons.filled || none);
        el.classList.toggle("is-none", none);
      });
      setText("moons-more", v.moons.more);
      setText("moons-note", v.moons.note);
      setText("r-big", v.r.big);
      q("r-fill").style.width = v.r.fill;
      setText("r-note", v.r.note);
      setText("orbit-big", v.orbit.big);
      setText("orbit-unit", v.orbit.unit);
      q("orbit-fill").style.width = v.orbit.fill;
      setText("orbit-note", v.orbit.note);
    }

    function animateText(d: number) {
      const y = d > 0 ? 45 : -45; // forward: letters rise from below; backward: drop from above
      title.querySelectorAll("[data-l]").forEach((el, k) =>
        el.animate(
          [
            { opacity: 0, transform: `translateY(${y}%)`, filter: "blur(12px)" },
            { opacity: 1, transform: "none", filter: "blur(0px)" },
          ],
          { duration: 900, delay: k * 50, easing: EASE, fill: "backwards" },
        ),
      );
      stats.querySelectorAll("[data-v]").forEach((el, k) => {
        el.getAnimations().forEach((a) => a.cancel()); // rapid switching: never stack
        el.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], {
          duration: 700,
          delay: 300 + k * 60,
          easing: EASE,
          fill: "backwards",
        });
      });
    }

    function goTo(k: number, d?: number, { auto = false } = {}) {
      if (k === cur) return;
      dir = d ?? ((k - cur + 9) % 9 <= 4 ? 1 : -1); // clicks on a side planet take the short way round
      last = Date.now();
      cur = k;
      render(k);
      scene?.goTo(k);
      if (!RM) animateText(dir);
      if (!auto) status.textContent = `${PLANETS[k].name} · planet ${k + 1} of 9`;
    }
    const go = (d: number, opts?: { auto?: boolean }) => goTo((cur + d + 9) % 9, d, opts);

    // §9b entrance: waits for the site preloader, then fonts (500 ms guard), then a double rAF.
    let cancelPreload: () => void = () => {};
    let entranceDone = false;
    const entrance = () => {
      if (!root.classList.contains("anim")) return;
      cancelPreload = onPreloaded(async () => {
        try {
          await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 500))]);
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
          if (!disposed) animateText(+1); // WAAPI with fill:'backwards' holds each element hidden through its delay
        } finally {
          entranceDone = true;
          root.classList.remove("anim"); // same frame: from now on only WAAPI controls the from-state
        }
      });
    };

    // §10c tone sampling: dark side numbers over a bright planet, with hysteresis.
    function sampleTones() {
      const cv = stage!.querySelector("canvas");
      if (!cv || !cv.width || !ready) return;
      const W = 120;
      const H = Math.max(1, Math.round((W * cv.height) / cv.width));
      if (!sc) {
        sc = document.createElement("canvas");
        sctx = sc.getContext("2d", { willReadFrequently: true });
      }
      if (!sctx) return;
      if (sc.width !== W || sc.height !== H) {
        sc.width = W;
        sc.height = H;
      }
      sctx.drawImage(cv, 0, 0, W, H); // needs preserveDrawingBuffer:true
      const data = sctx.getImageData(0, 0, W, H).data;
      const b = stage!.getBoundingClientRect();
      const luma = (el: HTMLElement) => {
        // mean Rec.709 luma under the element's box
        const r = el.getBoundingClientRect();
        if (!r.width) return null;
        const x0 = Math.max(0, Math.floor(((r.left - b.left) / b.width) * W));
        const x1 = Math.min(W - 1, Math.ceil(((r.right - b.left) / b.width) * W));
        const y0 = Math.max(0, Math.floor(((r.top - b.top) / b.height) * H));
        const y1 = Math.min(H - 1, Math.ceil(((r.bottom - b.top) / b.height) * H));
        let s = 0;
        let n = 0;
        for (let y = y0; y <= y1; y++)
          for (let x = x0; x <= x1; x++) {
            const o = (y * W + x) * 4;
            s += 0.2126 * data[o] + 0.7152 * data[o + 1] + 0.0722 * data[o + 2];
            n++;
          }
        return n ? s / n / 255 : null;
      };
      for (const [key, el] of [
        ["prev", prevNum],
        ["next", nextNum],
      ] as const) {
        const l = luma(el);
        const dark = l == null ? tones[key] : tones[key] ? (l < 0.42 ? 0 : 1) : l > 0.52 ? 1 : 0; // hysteresis 0.42 / 0.52 → no flicker
        if (dark !== tones[key]) {
          tones[key] = dark;
          el.classList.toggle("is-dark", !!dark);
        }
      }
    }

    // §10d autoplay; also paused while the orrery is scrolled out of view.
    const autoplayTimer = window.setInterval(() => {
      if (
        CONFIG.autoplay &&
        !RM &&
        inView &&
        !document.hidden &&
        !root.querySelector(":focus-visible") &&
        Date.now() - last > 9000
      )
        go(+1, { auto: true });
    }, 500);
    const toneTimer = window.setInterval(sampleTones, 200);
    const onVisibility = () => {
      if (!document.hidden) last = Date.now(); // no instant jump after returning to the tab
    };
    document.addEventListener("visibilitychange", onVisibility);

    // Keyboard arrows act only while the orrery is in view.
    const io = new IntersectionObserver(
      ([e]) => {
        inView = e.intersectionRatio >= 0.5;
      },
      { threshold: [0, 0.5, 1] },
    );
    io.observe(root);
    const onKey = (e: KeyboardEvent) => {
      if (!inView || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (e.key === "ArrowRight") go(+1);
      else if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);

    const prev = () => go(-1);
    const next = () => go(+1);
    prevBtn.addEventListener("click", prev);
    orbPrev.addEventListener("click", prev);
    nextBtn.addEventListener("click", next);
    orbNext.addEventListener("click", next);

    // Boot
    render(cur);
    entrance();
    ctlRef.current = {
      stageOptions: () => {
        const cs = getComputedStyle(document.documentElement);
        const read = (name: string) => cs.getPropertyValue(name).trim();
        return {
          index: cur,
          accents: PLANETS.map((p) => read(p.accentVar)),
          colors: { clear: read("--orrery-bg"), key: read("--orrery-key-light"), light: read("--orrery-light") },
          parallax: CONFIG.parallax,
          reducedMotion: RM,
          onSelect: (k) => goTo(k),
          onSwipe: (d) => go(d),
          onReady: () => {
            ready = true;
            stage.classList.add("is-ready");
          },
          onInteract: () => {
            last = Date.now();
          },
        };
      },
      setScene: (s) => {
        scene = s;
        if (s) s.goTo(cur); // in case the planet changed while the 3D code was loading
      },
      fail: (err) => {
        console.error("Orrery: the 3D scene could not load:", err instanceof Error ? err.message : String(err));
        root.classList.add("no-webgl"); // UI keeps working: arrows, keys, stats, title all switch normally
      },
    };
    setStageOn(true);

    return () => {
      disposed = true;
      ctlRef.current = null;
      cancelPreload();
      if (!entranceDone) root.classList.remove("anim");
      window.clearInterval(autoplayTimer);
      window.clearInterval(toneTimer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("keydown", onKey);
      io.disconnect();
      prevBtn.removeEventListener("click", prev);
      orbPrev.removeEventListener("click", prev);
      nextBtn.removeEventListener("click", next);
      orbNext.removeEventListener("click", next);
      root.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    };
  }, []);

  // The CTA's href changes with the planet, so it is read from the element at click time.
  const onCta = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    router.push(e.currentTarget.getAttribute("href") ?? "/ask");
  };

  return (
    <section ref={rootRef} className="orrery" aria-label="Orrery">
      <div ref={stageRef} className="orrery__stage" aria-hidden="true" />
      {stageOn && (
        <OrreryStage
          stageRef={stageRef}
          getOptions={() => ctlRef.current!.stageOptions()}
          onScene={(s) => ctlRef.current?.setScene(s)}
          onFail={(err) => ctlRef.current?.fail(err)}
        />
      )}
      <div className="orrery__scrim" aria-hidden="true" />

      <div className="orrery__title-wrap">
        <div className="orrery__title-row">
          <h1
            className="orrery__title"
            data-part="title"
            aria-label={p0.name}
            dangerouslySetInnerHTML={{ __html: titleHtml(p0.name) }}
          />
        </div>
      </div>

      {/* Side controls: label button + circle button per side, both go ±1 */}
      <button type="button" className="orrery__side orrery__side--prev" data-part="prev" aria-label={`Previous planet: ${PLANETS[pi0].name}`}>
        <span className="orrery__side-num" data-part="prev-num">{`← ${pad(pi0 + 1)}`}</span>
        <span className="orrery__side-name" data-part="prev-name">{PLANETS[pi0].name}</span>
      </button>
      <button type="button" className="orrery__side orrery__side--next" data-part="next" aria-label={`Next planet: ${PLANETS[ni0].name}`}>
        <span className="orrery__side-num" data-part="next-num">{`${pad(ni0 + 1)} →`}</span>
        <span className="orrery__side-name" data-part="next-name">{PLANETS[ni0].name}</span>
      </button>
      <button type="button" className="orrery__orb orrery__orb--prev" data-part="orb-prev" aria-label="Previous planet">
        <ArrowLeft />
      </button>
      <button type="button" className="orrery__orb orrery__orb--next" data-part="orb-next" aria-label="Next planet">
        <ArrowRight />
      </button>

      <div className="orrery__dock">
        <div className="orrery__cta-row">
          <a className="orrery__cta" href={askHref(p0.name)} data-part="cta" onClick={onCta}>
            <span data-part="cta-label">{`Explore ${p0.name}`}</span>
            <ArrowRight size={14} />
          </a>
        </div>

        <div className="orrery__stats" data-part="stats">
          {/* 1 · Atmosphere: composition bar (always 3 segment nodes; unused = width 0%) */}
          <div className="orrery__stat">
            <div className="orrery__stat-label">Atmosphere</div>
            <div className="orrery__stat-value" data-v>
              <span className="orrery__stat-big" data-part="atm-big">{v0.atm.big}</span>
              <span className="orrery__stat-unit" data-part="atm-unit">{v0.atm.unit}</span>
            </div>
            <div className="orrery__stat-viz">
              <div className="orrery__comp">
                {v0.atm.segs.map((w, k) => (
                  <div
                    key={k}
                    className={`orrery__comp-seg${w === "0%" ? " is-empty" : ""}`}
                    data-part="atm-seg"
                    style={{ width: w }}
                  />
                ))}
              </div>
            </div>
            <div className="orrery__stat-note" data-v data-part="atm-note">{v0.atm.note}</div>
          </div>

          {/* 2 · Temperature: range marker on a cold→hot track (−240 → +480 °C) */}
          <div className="orrery__stat">
            <div className="orrery__stat-label">Temperature</div>
            <div className="orrery__stat-value" data-v>
              <span className="orrery__stat-big" data-part="temp-big">{v0.temp.big}</span>
              <span className="orrery__stat-unit">°C</span>
            </div>
            <div className="orrery__stat-viz">
              <div className="orrery__range">
                <div className="orrery__range-mark" data-part="temp-mark" style={{ left: v0.temp.left, width: v0.temp.width }} />
              </div>
            </div>
            <div className="orrery__stat-note" data-v data-part="temp-note">{v0.temp.note}</div>
          </div>

          {/* 3 · Gravity: fill on 0→25 m/s², Earth tick */}
          <div className="orrery__stat">
            <div className="orrery__stat-label">Gravity</div>
            <div className="orrery__stat-value" data-v>
              <span className="orrery__stat-big" data-part="g-big">{v0.g.big}</span>
              <span className="orrery__stat-unit">m/s²</span>
            </div>
            <div className="orrery__stat-viz">
              <div className="orrery__meter">
                <div className="orrery__meter-fill" data-part="g-fill" style={{ width: v0.g.fill }} />
                <div className="orrery__meter-earth" title="Earth" style={{ left: EARTH.g }} />
              </div>
            </div>
            <div className="orrery__stat-note" data-v data-part="g-note">{v0.g.note}</div>
          </div>

          {/* 4 · Moons: up to 8 dots + "+N"; no unit */}
          <div className="orrery__stat">
            <div className="orrery__stat-label">Moons</div>
            <div className="orrery__stat-value" data-v>
              <span className="orrery__stat-big" data-part="moons-big">{v0.moons.big}</span>
            </div>
            <div className="orrery__stat-viz">
              <div className="orrery__moons">
                {Array.from({ length: MAXD }, (_, k) => {
                  const none = moons0 === 0 && k === 0;
                  return (
                    <span
                      key={k}
                      className={`orrery__moon${none ? " is-none" : ""}`}
                      data-part="moon"
                      hidden={!(k < moons0 || none)}
                    />
                  );
                })}
                <span className="orrery__moons-more" data-part="moons-more">{v0.moons.more}</span>
              </div>
            </div>
            <div className="orrery__stat-note" data-v data-part="moons-note">{v0.moons.note}</div>
          </div>

          {/* 5 · Radius: fill on 0→69,911 km (Jupiter = 100%), Earth tick */}
          <div className="orrery__stat">
            <div className="orrery__stat-label">Radius</div>
            <div className="orrery__stat-value" data-v>
              <span className="orrery__stat-big" data-part="r-big">{v0.r.big}</span>
              <span className="orrery__stat-unit">km</span>
            </div>
            <div className="orrery__stat-viz">
              <div className="orrery__meter">
                <div className="orrery__meter-fill" data-part="r-fill" style={{ width: v0.r.fill }} />
                <div className="orrery__meter-earth" title="Earth" style={{ left: EARTH.r }} />
              </div>
            </div>
            <div className="orrery__stat-note" data-v data-part="r-note">{v0.r.note}</div>
          </div>

          {/* 6 · Orbit: log fill 50 → 100,000 days, Earth tick */}
          <div className="orrery__stat">
            <div className="orrery__stat-label">Orbit</div>
            <div className="orrery__stat-value" data-v>
              <span className="orrery__stat-big" data-part="orbit-big">{v0.orbit.big}</span>
              <span className="orrery__stat-unit" data-part="orbit-unit">{v0.orbit.unit}</span>
            </div>
            <div className="orrery__stat-viz">
              <div className="orrery__meter">
                <div className="orrery__meter-fill" data-part="orbit-fill" style={{ width: v0.orbit.fill }} />
                <div className="orrery__meter-earth" title="Earth" style={{ left: EARTH.orbit }} />
              </div>
            </div>
            <div className="orrery__stat-note" data-v data-part="orbit-note">{v0.orbit.note}</div>
          </div>
        </div>
      </div>

      {/* Announces user-initiated switches only */}
      <p className="orrery__sr-only" data-part="status" aria-live="polite" />
    </section>
  );
}

/** Memoised: the controller owns the DOM after the first render, so it must not re-render from above. */
export const Orrery = memo(OrreryView);
