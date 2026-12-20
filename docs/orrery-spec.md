# PERIHELIO — "Atlas" Planet Hero · Build Spec

> Paste this whole document as the brief. Build exactly what it describes — no more, no less.
> It was reverse-engineered from a working reference build, so every value below is **exact, not an approximation**.
> Two appendices (A: data + formatters, B: Three.js scene module) are **reference code — port them verbatim**.

═══════════════════════════════════════════════════════════════════════════════
## 1 · OVERVIEW / CONCEPT
═══════════════════════════════════════════════════════════════════════════════

**Perihelio** is a fictional space-exploration brand. This page is its **"Atlas"**: a single, full-viewport, near-black hero that presents the nine bodies of the solar system (Mercurio → Plutón) as a **real-time WebGL carousel of procedurally textured 3D planets**. One planet sits huge in the bottom-center, cropped by the bottom edge; its two neighbours peek in from the left and right screen edges; the other six wait off-screen. A giant condensed uppercase planet name floats above, a pill CTA sits over the planet, and a six-column "instrument panel" of mini-charts (atmosphere, temperature, gravity, moons, radius, orbit) runs along the bottom.

**The defining interaction (one sentence):** switching planets — by arrows, keyboard, clicking a side planet, swiping, or a 9 s autoplay — glides every planet to its new slot while the whole UI re-tints to the new planet's accent colour and the title letters re-materialise from a blur, staggered.

- Document: `<html lang="es">`, `<title>Perihelio — Atlas del sistema solar</title>` (DECISION, see §13).
- **All visible copy is Spanish and must stay exactly as written here. Do NOT translate it.**
- Dominant rules: **pure near-black `#050506`, never flash white** · **one screen, no page scroll** (except below the 520 px min-height) · **procedural planets only — no image or texture files.**

═══════════════════════════════════════════════════════════════════════════════
## 2 · TECH STACK / SETUP
═══════════════════════════════════════════════════════════════════════════════

- **Single, self-contained `index.html`.** No build step, no framework, no bundler.
- All CSS in **one `<style>` in `<head>`**. All JS in **one `<script type="module">` before `</body>`** — plus the tiny blocking entrance script in `<head>` (§9).
- **The only external JS: Three.js r170**, loaded with a *dynamic* import inside the module so a failure is catchable:
  `const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js')`
  Use exactly this URL/version (the shaders rely on r170's `#include <colorspace_fragment>`). No OrbitControls, no addons, no GSAP, no post-processing.
- Code organisation inside the module (keep these seams even if you build in a component runtime):
  1. `createHero(THREE, el, opts)` — the scene module, **Appendix B verbatim**.
  2. Data + formatters — **Appendix A verbatim**.
  3. UI controller — render / switch / entrance / tone sampling / autoplay / input (§9–§10).
- A `CONFIG` object at the top of the module replaces the reference's editor props:
  ```js
  const CONFIG = { autoplay: true, startPlanet: 'Marte', parallax: 1 }; // parallax: 0–2, step 0.1
  ```
  `startPlanet` is one of the 9 Spanish names; unknown value → index 3 (Marte).

═══════════════════════════════════════════════════════════════════════════════
## 3 · FONTS
═══════════════════════════════════════════════════════════════════════════════

Google Fonts, one request, with preconnects:
```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@700;800;900&family=Instrument+Sans:wght@400;500;600;700&family=Unbounded:wght@500;600&display=swap" rel="stylesheet">
```

| Role | Family / weight | Fallback stack |
|---|---|---|
| **Display** — planet title (900), side planet names (800), stat big numbers (800) | Big Shoulders Display | `'Big Shoulders Display', 'Arial Narrow', 'Roboto Condensed', Impact, sans-serif` |
| **Body / UI** — nav, labels, units, notes, CTA, side numbers | Instrument Sans 400/500/600/700 | `'Instrument Sans', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif` |
| **Wordmark** — "perihelio" only | Unbounded 600 | `'Unbounded', 'Instrument Sans', system-ui, sans-serif` |

Notes: subscript digits (₂ ₄) are not in Instrument Sans and fall back to system-ui — expected; **do not** replace them with `<sub>`. The minus sign is U+2212 "−" (present in Big Shoulders), never a hyphen.

═══════════════════════════════════════════════════════════════════════════════
## 4 · ASSETS / URLs
═══════════════════════════════════════════════════════════════════════════════

**Use these exact URLs — do not substitute or invent any.**

- Three.js: `https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js`
- Fonts: the Google Fonts URL in §3.
- **There are NO image, video or texture files.** Every planet surface, cloud layer, moon, ring and star is generated in code (Appendix B). Do NOT fetch NASA/planet photos, equirectangular maps or HDRIs.
- Logo: inline SVG (markup in §6).
- Favicon: inline SVG data URI of the logo mark on a dark tile (accent fixed to Marte):
  ```html
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 34 34'%3E%3Crect width='34' height='34' rx='8' fill='%23050506'/%3E%3Cpath d='M3 31V17A14 14 0 0 1 17 31Z' fill='%23f2efe9'/%3E%3Cpath d='M3 7A24 24 0 0 1 27 31' fill='none' stroke='%23f2efe9' stroke-width='1.8' stroke-linecap='round'/%3E%3Ccircle cx='20' cy='14' r='3.8' fill='%23f0805a' stroke='%23050506' stroke-width='2.4'/%3E%3C/svg%3E">
  ```

═══════════════════════════════════════════════════════════════════════════════
## 5 · DESIGN SYSTEM — PALETTE · TOKENS · LAYER STACK
═══════════════════════════════════════════════════════════════════════════════

### 5.1 Palette (CSS custom properties on `:root`)
```css
:root{
  --bg:#050506;                 /* page, hero, WebGL clear colour */
  --ink:#f2efe9;                /* primary text, logo, lines, earth ticks */
  --ink-hi:#ffffff;             /* logo link hover */
  --ink-dark:#141210;           /* side numbers when sitting over a bright planet */
  --muted:#a9a49c;              /* idle nav links */
  --soft:#cfcac2;               /* stat labels, units, notes, "+N" */
  --hair:rgba(242,239,233,0.18);/* stat top rule, menu panel border */
  --track:rgba(242,239,233,0.14);/* empty bar tracks */
  --ring:rgba(242,239,233,0.5); /* circle buttons border, hollow moon dot */
  --seg-2:rgba(242,239,233,0.75);/* atmosphere segment 2 */
  --seg-3:rgba(242,239,233,0.4);/* atmosphere segment 3 */
  --glass:rgba(5,5,6,0.45);     /* CTA fill (+ blur 8px) */
  --glass-2:rgba(5,5,6,0.3);    /* circle buttons fill */
  --accent:#f0805a;             /* LIVE — set by JS per planet */
  --accent-glow:#f0805a55;      /* LIVE — accent + hex alpha "55" */
  --ease-expo:cubic-bezier(.16,1,.3,1);
  --gutter:clamp(20px,4vw,56px);      /* header, side controls */
  --gutter-wide:clamp(20px,6vw,96px); /* bottom dock */
  --font-display:'Big Shoulders Display','Arial Narrow','Roboto Condensed',Impact,sans-serif;
  --font-body:'Instrument Sans',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;
  --font-brand:'Unbounded','Instrument Sans',system-ui,sans-serif;
}
```

### 5.2 Planet accents (the whole UI re-tints from this table)
| # | Name | Accent |  | # | Name | Accent |
|---|---|---|---|---|---|---|
| 01 | Mercurio | `#b8b0a6` | | 06 | Saturno | `#e2c58a` |
| 02 | Venus | `#e3b06b` | | 07 | Urano | `#7fd3d8` |
| 03 | Tierra | `#6aa8f0` | | 08 | Neptuno | `#7d9cf5` |
| 04 | **Marte (default)** | `#f0805a` | | 09 | Plutón | `#d4bea0` |
| 05 | Júpiter | `#e0a878` | | | | |

On every switch JS sets **only** `hero.style.setProperty('--accent', a)` and `--accent-glow` = `a + '55'`. Every accent consumer reads the variable and has its own transition (listed in §7) — never write accent colours element by element.

### 5.3 No-flash (three ways, all required)
```css
html,body{background:#050506 !important;color:#f2efe9}      /* FIRST rule in the stylesheet */
html,body{background:var(--bg,#050506);color:var(--ink,#f2efe9);margin:0;-webkit-font-smoothing:antialiased;overflow-x:clip}
```
plus `<body style="background:#050506;color:#f2efe9">` inline, plus `renderer.setClearColor(0x050506)` (already in Appendix B). The WebGL stage starts at `opacity:0` over the same colour, so the first paint is a solid near-black page with the UI on it.

### 5.4 Layer stack (back → front, inside `.hero`)
| Layer | Element | z-index | Notes |
|---|---|---|---|
| 0 | `.hero` background `#050506` | — | `position:relative; overflow:hidden` |
| 1 | `.stage` (WebGL canvas) | auto | `inset:0`, receives drag/click/swipe |
| 2 | `.scrim` bottom gradient | auto | `pointer-events:none` |
| 3 | `.title-wrap` | 2 | `pointer-events:none` |
| 3 | `.side` ×2, `.orb` ×2 | 2 | real buttons |
| 3 | `.dock` (CTA + stats) | 2 | `pointer-events:none`; CTA and stats grid re-enable `auto` |
| 4 | `.header` | 3 | |
| 5 | `.nav` as open menu panel (≤759 px) | 4 | |

═══════════════════════════════════════════════════════════════════════════════
## 6 · MARKUP (exact DOM)
═══════════════════════════════════════════════════════════════════════════════

**CRITICAL: ship the markup pre-filled with the Marte state** (values below) so the very first paint is complete before any JS or WebGL runs; `render(i)` then overwrites it idempotently.

```html
<body style="background:#050506;color:#f2efe9">
<main class="hero" id="hero" data-screen-label="Hero Perihelio">

  <div class="stage" id="stage" aria-hidden="true"></div>          <!-- createHero() appends the <canvas> here -->
  <div class="scrim" aria-hidden="true"></div>

  <header class="header" id="header">
    <a class="brand" href="#" aria-label="Perihelio — inicio">
      <svg width="34" height="34" viewBox="0 0 34 34" fill="none" aria-hidden="true">
        <path d="M3 31V17A14 14 0 0 1 17 31Z" fill="#f2efe9"/>
        <path d="M3 7A24 24 0 0 1 27 31" stroke="#f2efe9" stroke-width="1.8" stroke-linecap="round"/>
        <circle class="brand__dot" cx="20" cy="14" r="3.8" stroke="#050506" stroke-width="2.4"/>
      </svg>
      <span class="brand__word">perihelio</span>                    <!-- lowercase, always -->
    </a>
    <nav class="nav" id="site-nav" aria-label="Principal">           <!-- the ONE set of links; recomposed as a panel ≤759px, never duplicated -->
      <a href="#" aria-current="page">Atlas</a>
      <a href="#">Misiones</a>
      <a href="#">Observatorio</a>
      <a href="#">Diario</a>
    </nav>
    <button type="button" class="burger" id="burger" aria-label="Abrir menú" aria-controls="site-nav" aria-expanded="false">
      <span></span><span></span>                                      <!-- 26px + 16px lines, right-aligned -->
    </button>
  </header>

  <div class="title-wrap">
    <div class="title-row">
      <h1 class="title" id="title" aria-label="Marte">
        <!-- one span per letter of name.toUpperCase(); aria-hidden so screen readers read the aria-label, not letters -->
        <span data-l aria-hidden="true">M</span><span data-l aria-hidden="true">A</span><span data-l aria-hidden="true">R</span><span data-l aria-hidden="true">T</span><span data-l aria-hidden="true">E</span>
      </h1>
    </div>
  </div>

  <!-- Side controls: label button + circle button per side, BOTH call the same go(±1) -->
  <button type="button" class="side side--prev" id="prev" aria-label="Planeta anterior: Tierra">
    <span class="side__num" id="prev-num">← 03</span>
    <span class="side__name" id="prev-name">Tierra</span>
  </button>
  <button type="button" class="side side--next" id="next" aria-label="Planeta siguiente: Júpiter">
    <span class="side__num" id="next-num">05 →</span>
    <span class="side__name" id="next-name">Júpiter</span>
  </button>
  <button type="button" class="orb orb--prev" id="orb-prev" aria-label="Planeta anterior">
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M13 8H3M7 4L3 8l4 4"/></svg>
  </button>
  <button type="button" class="orb orb--next" id="orb-next" aria-label="Planeta siguiente">
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>
  </button>

  <div class="dock">
    <div class="cta-row">
      <a class="cta" href="#" id="cta">
        <span id="cta-label">Explorar Marte</span>
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>
      </a>
    </div>

    <div class="stats" id="stats">                                       <!-- 6 cells, this order -->
      <!-- 1 · ATMÓSFERA — composition bar (ALWAYS 3 segment nodes; unused = width 0%) -->
      <div class="stat">
        <div class="stat__label">Atmósfera</div>
        <div class="stat__value" data-v><span class="stat__big" id="atm-big">95</span><span class="stat__unit" id="atm-unit">% CO₂</span></div>
        <div class="stat__viz"><div class="comp"><div class="comp__seg" style="width:95.00%"></div><div class="comp__seg" style="width:2.80%"></div><div class="comp__seg is-empty" style="width:0%"></div></div></div>
        <div class="stat__note" data-v id="atm-note">2,8 % N₂</div>
      </div>
      <!-- 2 · TEMPERATURA — range marker on a cold→hot track (−240 → +480 °C) -->
      <div class="stat">
        <div class="stat__label">Temperatura</div>
        <div class="stat__value" data-v><span class="stat__big" id="temp-big">−63</span><span class="stat__unit">°C</span></div>
        <div class="stat__viz"><div class="range"><div class="range__mark" id="temp-mark" style="left:24.58%;width:calc(0.00% + 3px)"></div></div></div>
        <div class="stat__note" data-v id="temp-note">Media en superficie</div>
      </div>
      <!-- 3 · GRAVEDAD — fill on 0→25 m/s², white Earth tick -->
      <div class="stat">
        <div class="stat__label">Gravedad</div>
        <div class="stat__value" data-v><span class="stat__big" id="g-big">3,71</span><span class="stat__unit">m/s²</span></div>
        <div class="stat__viz"><div class="meter"><div class="meter__fill" id="g-fill" style="width:14.84%"></div><div class="meter__earth" title="Tierra" style="left:39.24%"></div></div></div>
        <div class="stat__note" data-v id="g-note">0,38 × Tierra</div>
      </div>
      <!-- 4 · LUNAS — up to 8 dots + "+N"; NO unit span -->
      <div class="stat">
        <div class="stat__label">Lunas</div>
        <div class="stat__value" data-v><span class="stat__big" id="moons-big">2</span></div>
        <div class="stat__viz"><div class="moons" id="moons"><!-- 8 .moon spans always present; extras get [hidden] -->
          <span class="moon"></span><span class="moon"></span><span class="moon" hidden></span><span class="moon" hidden></span><span class="moon" hidden></span><span class="moon" hidden></span><span class="moon" hidden></span><span class="moon" hidden></span>
          <span class="moons__more" id="moons-more"></span></div></div>
        <div class="stat__note" data-v id="moons-note">Fobos y Deimos</div>
      </div>
      <!-- 5 · RADIO — fill on 0→69 911 km (Júpiter = 100%), Earth tick -->
      <div class="stat">
        <div class="stat__label">Radio</div>
        <div class="stat__value" data-v><span class="stat__big" id="r-big">3.390</span><span class="stat__unit">km</span></div>
        <div class="stat__viz"><div class="meter"><div class="meter__fill" id="r-fill" style="width:4.85%"></div><div class="meter__earth" title="Tierra" style="left:9.11%"></div></div></div>
        <div class="stat__note" data-v id="r-note">0,53 × Tierra</div>
      </div>
      <!-- 6 · ÓRBITA — log fill 50 → 100 000 days, Earth tick -->
      <div class="stat">
        <div class="stat__label">Órbita</div>
        <div class="stat__value" data-v><span class="stat__big" id="orbit-big">687</span><span class="stat__unit" id="orbit-unit">días</span></div>
        <div class="stat__viz"><div class="meter"><div class="meter__fill" id="orbit-fill" style="width:34.47%"></div><div class="meter__earth" title="Tierra" style="left:26.16%"></div></div></div>
        <div class="stat__note" data-v id="orbit-note">1,88 años terrestres</div>
      </div>
    </div>
  </div>

  <p class="sr-only" id="planet-status" aria-live="polite"></p>     <!-- announces user-initiated switches only -->
</main>
</body>
```
CRITICAL details baked into that markup:
- `[data-v]` = the 12 elements that animate on a switch (value row + note of each cell, in DOM order).
- `[data-l]` = title letters; rebuilt on every switch (`[...name.toUpperCase()]`, so "JÚPITER", "PLUTÓN" keep their accents).
- The atmosphere unit span stays in the DOM but is empty for Mercurio/Plutón (text atmosphere). Temperature/gravity/radius units are static.

═══════════════════════════════════════════════════════════════════════════════
## 7 · CSS — EXACT VALUES
═══════════════════════════════════════════════════════════════════════════════

```css
/* ── Hero shell ─────────────────────────────────────────────────────────── */
a{color:var(--ink);text-decoration:none}
button{font:inherit;color:inherit}
.hero{position:relative;width:100%;height:100vh;min-height:520px;overflow:hidden;
      background:var(--bg);color:var(--ink);font-family:var(--font-body)}
@supports (height:100svh){ .hero{height:100svh} }   /* svh, NOT dvh: dvh resizes on mobile scroll and would thrash the WebGL buffer */
.stage{position:absolute;inset:0;opacity:0;transition:opacity 1.4s ease}
.stage.is-ready{opacity:1}
.scrim{position:absolute;left:0;right:0;bottom:0;height:40%;pointer-events:none;
       background:linear-gradient(to top, rgba(5,5,6,0.94) 12%, rgba(5,5,6,0))}
.hero.no-webgl .stage{opacity:1;background:radial-gradient(60% 55% at 50% 100%, color-mix(in srgb, var(--accent) 22%, transparent), transparent 70%)}

/* ── Header ─────────────────────────────────────────────────────────────── */
.header{position:absolute;top:0;left:0;right:0;z-index:3;display:flex;align-items:center;
        justify-content:space-between;gap:24px;padding:28px var(--gutter)}
.brand{display:flex;align-items:center;gap:12px}
.brand:hover{color:var(--ink-hi)}
.brand__dot{fill:var(--accent);transition:fill .6s}
.brand__word{font-family:var(--font-brand);font-weight:600;font-size:19px;letter-spacing:-0.02em;line-height:1}
.nav{display:flex;align-items:center;gap:clamp(20px,3vw,44px);font-size:15px;letter-spacing:0.01em}
.nav a{position:relative;padding:6px 0;color:var(--muted);transition:color .25s}
.nav a:hover{color:var(--ink)}
.nav a[aria-current="page"]{font-weight:600;color:var(--ink)}
.nav a[aria-current="page"]::after{content:"";position:absolute;left:0;right:0;bottom:0;height:2px;border-radius:1px;
        background:var(--accent);transition:background .6s}
.burger{display:flex;flex-direction:column;align-items:flex-end;gap:6px;background:none;border:0;
        padding:10px 0 10px 10px;cursor:pointer}
.burger span{display:block;height:1.5px;background:var(--ink);
        transition:transform .3s var(--ease-expo),width .3s var(--ease-expo)}
.burger span:nth-child(1){width:26px}
.burger span:nth-child(2){width:16px}

/* ── Title ──────────────────────────────────────────────────────────────── */
.title-wrap{position:absolute;left:0;right:0;top:14%;z-index:2;display:flex;flex-direction:column;
        align-items:center;pointer-events:none}
.title-row{display:flex;align-items:center;justify-content:center;gap:clamp(14px,3vw,44px);margin-top:10px;max-width:100%}
.title{margin:0;display:flex;font-family:var(--font-display);font-weight:900;
        /* reference = clamp(76px,14.5vw,232px). The inner min() guarantees the widest name (MERCURIO = 3.891em incl. tracking)
           fits inside 20px gutters below 340px viewports. Above 340px it is identical to the reference. */
        font-size:clamp(min(76px, calc((100vw - 40px) / 3.95)), 14.5vw, 232px);
        line-height:1;letter-spacing:0.01em;text-transform:uppercase;
        text-shadow:0 0 56px var(--accent-glow);transition:text-shadow .8s}
.title [data-l]{display:inline-block}

/* ── Side controls (reference / desktop placement) ──────────────────────── */
.side{position:absolute;z-index:2;top:50%;transform:translateY(-50%);display:flex;flex-direction:column;gap:6px;
      background:none;border:0;padding:8px 0;cursor:pointer;color:var(--ink);transition:opacity .25s}
.side--prev{left:var(--gutter);align-items:flex-start;text-align:left}
.side--next{right:var(--gutter);align-items:flex-end;text-align:right}
.side:hover{opacity:.7}
.side__num{font-size:14px;font-weight:700;letter-spacing:0.02em;color:var(--ink);
      text-shadow:0 1px 10px rgba(0,0,0,0.85);transition:color .5s,text-shadow .5s}
.side__num.is-dark{color:var(--ink-dark);text-shadow:0 0 12px rgba(255,255,255,0.35)}   /* toggled by tone sampling §10c */
.side__name{font-family:var(--font-display);font-weight:800;font-size:clamp(20px,2vw,28px);letter-spacing:0.02em;
      text-shadow:0 1px 14px rgba(0,0,0,0.8)}
.orb{position:absolute;z-index:2;top:calc(50% + 44px);width:48px;height:48px;padding:0;border-radius:50%;
     border:1px solid var(--ring);background:var(--glass-2);color:var(--ink);display:grid;place-items:center;cursor:pointer;
     transition:background .25s,color .25s,border-color .25s}
.orb--prev{left:var(--gutter)}
.orb--next{right:var(--gutter)}
.orb:hover{background:var(--ink);color:var(--bg);border-color:var(--ink)}

/* ── Dock: CTA + instrument panel ───────────────────────────────────────── */
.dock{position:absolute;z-index:2;left:var(--gutter-wide);right:var(--gutter-wide);bottom:clamp(20px,5vh,56px);
      display:flex;flex-direction:column;align-items:stretch;gap:clamp(20px,6vh,72px);pointer-events:none}
.cta-row{display:flex;flex-direction:column;align-items:center;gap:14px}
.cta{pointer-events:auto;display:flex;align-items:center;gap:12px;padding:15px 30px;border-radius:999px;
     border:1px solid var(--accent);background:var(--glass);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);
     font-size:16px;letter-spacing:0.01em;color:var(--ink);transition:background .3s,color .3s,border-color .8s}
.cta:hover{background:var(--accent);color:var(--bg)}
.stats{pointer-events:auto;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:30px clamp(16px,2.6vw,36px)}
.stat{position:relative;display:flex;flex-direction:column;gap:9px;min-width:0;padding-top:14px;border-top:1px solid var(--hair)}
.stat::before{content:"";position:absolute;left:0;top:-1px;width:26px;height:1px;background:var(--accent);transition:background .8s}
.stat__label{font-size:13px;font-weight:500;color:var(--soft)}
.stat__value{display:flex;align-items:baseline;gap:6px;white-space:nowrap;min-width:0}
.stat__big{font-family:var(--font-display);font-weight:800;font-size:clamp(30px,2.9vw,46px);line-height:.9;color:var(--ink)}
.stat__unit{font-size:14px;font-weight:600;color:var(--soft)}
.stat__unit:empty{display:none}
.stat__viz{position:relative;height:10px;display:flex;align-items:center}
.stat__note{font-size:13px;line-height:1.4;color:var(--soft);text-wrap:pretty}

/* viz 1 — atmosphere composition */
.comp{flex:1;display:flex;height:4px;border-radius:2px;overflow:hidden;background:var(--track)}
.comp__seg{flex:none;height:100%;margin-right:2px;transition:width .9s var(--ease-expo),background .8s}
.comp__seg:nth-child(1){background:var(--accent)}
.comp__seg:nth-child(2){background:var(--seg-2)}
.comp__seg:nth-child(3){background:var(--seg-3)}
.comp__seg.is-empty{margin-right:0}            /* JS adds it to segments whose width is 0% */
/* viz 2 — temperature range */
.range{position:relative;flex:1;height:4px;border-radius:2px;
       background:linear-gradient(90deg, rgba(106,168,240,0.55), rgba(242,239,233,0.22) 33%, rgba(240,128,90,0.55))}
.range__mark{position:absolute;top:-3px;height:10px;border-radius:2px;background:var(--ink);box-shadow:0 0 10px var(--accent);
       transition:left .9s var(--ease-expo),width .9s var(--ease-expo)}
/* viz 3/5/6 — meters with Earth tick */
.meter{position:relative;flex:1;height:4px;border-radius:2px;background:var(--track)}
.meter__fill{position:absolute;left:0;top:0;bottom:0;border-radius:2px;background:var(--accent);
       transition:width .9s var(--ease-expo),background .8s}
.meter__earth{position:absolute;top:-3px;width:1.5px;height:10px;background:var(--ink)}
/* viz 4 — moon dots */
.moons{display:flex;align-items:center;gap:4px;overflow:hidden}
.moon{flex:none;width:6px;height:6px;border-radius:50%;box-sizing:border-box;background:var(--accent);
      border:1px solid var(--accent);transition:background .8s,border-color .8s}
.moon.is-none{background:transparent;border-color:var(--ring)}      /* 0 moons → exactly ONE hollow dot */
.moon[hidden]{display:none}
.moons__more{font-size:12px;font-weight:600;color:var(--soft);margin-left:2px}

/* ── Utilities / a11y ───────────────────────────────────────────────────── */
.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
:focus-visible{outline:2px solid var(--accent);outline-offset:4px}
```

Hover rules only apply on hover-capable pointers: wrap every `:hover` block above in `@media (hover:hover){…}` so touch taps don't leave sticky states.

═══════════════════════════════════════════════════════════════════════════════
## 8 · RESPONSIVE — TIERS (cascade order matters; write them in this order)
═══════════════════════════════════════════════════════════════════════════════

Signature that must survive every tier: **giant title · bottom-center planet · prev/next with numbers + names · accent pill CTA · all six instrument cells with their mini-charts.**

**Tier 1 — base, ≥760 px (reference).** Everything in §7. Nav inline. Burger visible but decorative at this width — JS sets `aria-hidden="true"` + `tabindex="-1"`, and `@media (min-width:760px){ .burger{cursor:default} }` (the reference shows it; the full nav is already inline).

**Tier 2 — `@media (max-width:759px)`** — nav becomes the burger panel; stats 3 × 2; fluid stat type.
```css
.nav{display:none}
.header[data-menu="open"] .nav{display:flex;position:absolute;z-index:4;top:calc(100% - 8px);right:var(--gutter);
   flex-direction:column;align-items:flex-start;gap:14px;padding:18px 22px;min-width:180px;
   background:rgba(5,5,6,0.82);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);
   border:1px solid var(--hair);border-radius:16px}
.header[data-menu="open"] .burger span:nth-child(1){width:22px;transform:translateY(3.75px) rotate(45deg)}
.header[data-menu="open"] .burger span:nth-child(2){width:22px;transform:translateY(-3.75px) rotate(-45deg)}
.stats{grid-template-columns:repeat(3,minmax(0,1fr));gap:22px clamp(12px,2.6vw,36px)}
.stat__big{font-size:clamp(22px,6.6vw,30px)}      /* widest cell "58.232 km"/"24,79 m/s²" fits an 85px column at 320px */
.stat__unit{font-size:clamp(11px,3vw,14px)}
.stat__note{font-size:12px}
```

**Tier 3 — side controls as a row: `@media (max-width:759px), (max-aspect-ratio:4/5)`** — the circle sits beside its label instead of below it, so the pair never collides with the dock.
```css
.side--prev{left:calc(var(--gutter) + 58px)}
.side--next{right:calc(var(--gutter) + 58px)}
.orb{top:50%;transform:translateY(-50%)}
```

**Tier 4 — portrait recomposition: `@media (max-aspect-ratio:4/5)`** (phones and upright tablets). The 3D scene switches to its portrait slots at the same threshold (`visW / visH <= 0.8`, Appendix B `slot()`; JS reads the canvas aspect, CSS the viewport aspect — they agree within the svh/vh delta): center disc top at 30 % of the height, side planets at ~36 %. Move the side controls onto the side planets:
```css
.side,.orb{top:36%}
```

**Tier 5 — phone width: `@media (max-width:599px)`**
```css
.header{padding:20px var(--gutter)}
.title-wrap{top:max(84px,14%)}       /* clear the 74px header */
.cta{padding:13px 24px}
```

**Tier 6 — short small screens: `@media (max-width:759px) and (max-height:739px)`** (iPhone SE, small Androids, landscape phones)
```css
.stat__note{display:none}            /* label + value + chart survive; the note line is the only thing dropped */
.stats{row-gap:18px}
```

**Tier 7 — `@media (prefers-reduced-motion: reduce)`** — see §11.

Hard rules: **no horizontal scroll anywhere from 320 px to 2560 px**; at ≥1920 px the title caps at 232 px and the composition simply breathes (gutters cap at 56/96 px). Check these sizes — each must show **zero overlap between DOM controls** (title, side controls, CTA, stats): 320×568 · 360×640 · 375×667 · 390×844 · 430×932 · 768×1024 · 844×390 · 1024×600 · 1280×720 · 1440×900 · 1920×1080 · 2560×1440.

═══════════════════════════════════════════════════════════════════════════════
## 9 · ENTRANCE ANIMATION (runs once, then cleans itself up)
═══════════════════════════════════════════════════════════════════════════════

Two independent parts. Do not fuse them, and **do not let the copy wait for WebGL** (a WebGL failure must never leave text hidden).

### 9a · Media entrance — the 3D stage "assembles"
Motion language: **FADE the stage · GROW each planet in paint order · RISE the center planet · KINDLE the halos.**
1. `.stage` starts `opacity:0`; when the **center** planet's textures are painted, the scene calls `onReady` → add `.is-ready` → `opacity 1` over **1.4 s `ease`**. The stage element itself never translates or scales.
2. Planets are painted one at a time in priority order **center → ±1 → ±2 → ±3 → ±4** (each 1024×512 texture is generated row by row, yielding every ~10 ms). Each group starts at `scale 0.0001` and grows to its slot scale with the per-frame lerp `k = 1 − e^(−3·dt)` the moment its own texture lands — so the system visibly fills in from the middle outwards.
3. The center planet is created **3 world units below** its slot and rises into place with the same lerp.
4. Each planet's halo + rim shader `strength` lerps from 0 to **1** (center) / **0.55** (±1) / **0** (others).
All of this is already in Appendix B — do not add CSS animation on top of it.

### 9b · Copy entrance — title letters + stat values (DECISION, see §13)
Motion language: **the same reveal as a planet switch**, played once on load, upward.
- **Arm before first paint** — inline, blocking, in `<head>` BEFORE the `<style>`:
  ```html
  <script>(function(){try{if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('anim')}catch(e){}})();</script>
  ```
  ```css
  .anim .title [data-l], .anim .stat [data-v]{opacity:0}   /* rest state (no class) = opacity 1 → a failure leaves the page visible */
  ```
- **Driver:**
  ```js
  async function entrance(){
    const html = document.documentElement;
    if (!html.classList.contains('anim')) return;
    try {
      await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 500))]);  // guard timeout
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));      // double rAF
      animateText(+1);                       // §10b — WAAPI with fill:'backwards' holds each element hidden through its delay
    } finally {
      html.classList.remove('anim');         // same frame: from now on only WAAPI controls the from-state
    }
  }
  ```
- **Sequence** (identical to a forward switch):

| Element | From → To | Duration | Easing | Delay |
|---|---|---|---|---|
| Title letter *k* | `opacity 0, translateY(45%), blur(12px)` → `opacity 1, none, blur(0)` | 900 ms | `cubic-bezier(.16,1,.3,1)` | `k × 50 ms` |
| Stat `[data-v]` *k* (12 nodes, DOM order) | `opacity 0, translateY(10px)` → `opacity 1, none` | 700 ms | same | `300 + k × 60 ms` |

- Header, side controls, CTA and stat labels/charts are **visible from the first paint** (no entrance) — as in the reference.
- **Cleanup:** WAAPI animations are created without `fill:'forwards'`, so they remove themselves when done; `.anim` is gone after the first frame. End state: no classes, no inline transforms, no timers belonging to the entrance.

═══════════════════════════════════════════════════════════════════════════════
## 10 · STAR MECHANISM — 3D PLANET CAROUSEL + SWITCH CHOREOGRAPHY
═══════════════════════════════════════════════════════════════════════════════

This page has **no scroll-linked reveals** — it is one fixed screen. Motion lives in three places only: the entrance (§9), the planet switch (below), and continuous idle motion (planet spin, star drift, pointer parallax).

### 10a · The scene — `createHero(THREE, el, opts)` (Appendix B, verbatim)
Port Appendix B exactly. What it does, so you can verify it:
- **Renderer:** `WebGLRenderer({ antialias:true, preserveDrawingBuffer:true })` (preserveDrawingBuffer is REQUIRED — §10c reads the canvas), `pixelRatio = min(devicePixelRatio, 2)`, clear `0x050506`; canvas CSS `display:block;width:100%;height:100%;touch-action:pan-y`. A `ResizeObserver` on the stage resizes the buffer and camera.
- **Camera:** `PerspectiveCamera(30°, aspect, 0.1, 500)` at `z = 20`, always `lookAt(0,0,0)`. Visible height at z = 0: `visH = 2·20·tan(15°) ≈ 10.718` units; `visW = visH · aspect`.
- **Lights:** Ambient `0xffffff` 0.22 · key Directional `0xfff3e6` **3.1** at `(−6, 8, 7)` · back Directional `0xffffff` **1.4** at `(2, 6, −6)`.
- **Stars:** 2 600 points, x ∈ ±80, y ∈ ±47.5, z ∈ [−90, −40]; grey brightness `0.25 + r²·0.75` with a ±10 % blue tint; `size 1.3`, no attenuation; drift `rotation.z += 0.003·dt`.
- **Planets:** unit sphere `SphereGeometry(1, 96, 48)`, `MeshStandardMaterial({ roughness:1 })`. Textures are **equirectangular canvases generated from 3D value-noise sampled on the sphere** (no seams, no polar pinch), seeded PRNG (Park–Miller, seed 11) so every load is identical. Per planet:

| # | Planet | Idle spin (rad/s) | Recipe highlights |
|---|---|---|---|
| 0 | Mercurio | 0.10 | grey ramp + fbm, 110 painted craters, bump 2 |
| 1 | Venus | −0.05 | ochre swirled bands (sin(y·10 + warp)) |
| 2 | Tierra | 0.12 | fbm oceans/land, deserts by latitude, ice caps · **cloud shell** ×1.012 spinning 1.25× · **Moon** (scale 0.27 at (1.5, 0.55, 0.5), 70 craters, bump 1.5) |
| 3 | Marte | 0.11 | rust ramp, polar caps, 40 craters, bump 1.5 |
| 4 | Júpiter | 0.16 | cream/brown bands sin(yy·21), **Great Red Spot** (lon 1.2, lat −0.38) |
| 5 | Saturno | 0.15 | pale gold bands · **ring** `RingGeometry(1.3, 2.1, 160)` with a 1024² banded canvas (C ring 0.22 α, B ring 0.85, Cassini gap 0.04, A ring 0.6, Encke line) · ring tilt `x = π/2 − 0.3`, body tilt `z = 0.45` · footprint `hw = 1.6` |
| 6 | Urano | −0.12 | cyan, faint bands, bright north |
| 7 | Neptuno | 0.13 | deep blue bands, white cirrus streaks, dark spot + companion cloud |
| 8 | Plutón | 0.08 | tan fbm, bright heart (two blended spots), 20 craters, bump 1.5 |

- **Atmosphere glow:** two additive shader shells per planet, tinted with that planet's accent — **halo** (BackSide, scale 1.22, `pow(t,3)·strength·0.9`) and **rim** (FrontSide fresnel, scale 1.005, `pow(1−N·V,3)·strength·0.65`).
- **Slots** (`slot(d)`, d = wrapped offset from the current planet ∈ [−4, 4]):
  - Landscape (`aspect > 0.8`, the reference): `Rc = min(0.42H, 0.28W)`, `Rs = min(0.22H, 0.15W)`. Center `(0, −0.5H + 0.35Rc, 0)` radius Rc → a huge disc whose top sits just above mid-screen, cropped by the bottom edge. ±1 at `(±(0.5W − 0.35Rs), 0.02H, −2)` radius Rs → ~two-thirds visible at each edge. ±2..±4 parked off-screen at `(±(0.5W + 1.8Rs + (|d|−2)Rs), 0.02H, −3)` radius `0.8Rs`.
  - Portrait (`aspect ≤ 0.8`, DECISION §13): `Rc = min(0.42H, 0.42W)`, `Rs = min(0.22H, 0.17W)`; center top at 30 % of the height; sides at ~36 % (matches Tier 4 CSS).
  - Group scale target = `R / hw` (Saturn's ring fits its slot). Off-slot planets are hidden when tiny or fully outside `±(visW/2 + 2.2·scale·hw + 2)`.
- **Per frame:** `k = 1 − e^(−3·dt)` (dt capped at 0.05 s) lerps every position and scale toward its slot. Wrap-around guard in `goTo`: a planet whose new slot is ≥2 away on the *opposite* side **teleports** there instead of flying across the screen. The planet arriving in the center gets a spin kick `vel = 2.2 rad/s`, decaying with `e^(−1.4·dt)`.
- **Pointer parallax:** window `pointermove` → `px, py ∈ [−1, 1]`, smoothed with `1 − e^(−2.5·dt)`; camera at `(cx·parallax, cy·0.6·parallax, 20)`; the center planet's tilt group leans `x = −cy·0.15·parallax`, `y = cx·0.25·parallax`.
- **Canvas input:** mouse-drag spins the center planet (`0.006 rad/px`, inertia `vel = dx·0.25`); cursor `grab` over center / `grabbing` while dragging / `pointer` over a side planet / `default` elsewhere; click (no drag > 5 px) on a non-center planet → `onSelect(i)`; touch swipe with |dx| > 50 px and |dx| > |dy| → `onSwipe(dx < 0 ? +1 : −1)`. Every `pointerdown` calls `onInteract()` (resets autoplay).
- **API:** returns `{ goTo(k), setParallax(v), dispose() }`.

### 10b · The UI controller (write this; values are exact)
```js
const $ = id => document.getElementById(id);
const hero = $('hero'), stage = $('stage'), title = $('title'), stats = $('stats'), status = $('planet-status'),
      prevNum = $('prev-num'), nextNum = $('next-num');
const startIndex = () => { const k = NAMES.indexOf(CONFIG.startPlanet); return k < 0 ? 3 : k; };
let sc, sctx;                                   // offscreen sampler for §10c
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
let cur = startIndex(), dir = 1, last = Date.now(), ready = false, scene = null;
const tones = { prev: 0, next: 0 };            // 0 = light text, 1 = dark text

function go(d, opts){ goTo((cur + d + 9) % 9, d, opts); }
function goTo(k, d, { auto = false } = {}){
  if (k === cur) return;
  dir = d ?? ((k - cur + 9) % 9 <= 4 ? 1 : -1);  // clicks on a side planet take the short way round
  last = Date.now();
  cur = k;
  render(k);
  scene?.goTo(k);
  if (!RM) animateText(dir);
  if (!auto) status.textContent = `${PLANETS[k].name} · planeta ${k + 1} de 9`;
}
function animateText(dir){
  const y = dir > 0 ? 45 : -45;                  // forward: letters rise from below; backward: drop from above
  title.querySelectorAll('[data-l]').forEach((el, k) => el.animate(
    [{ opacity: 0, transform: `translateY(${y}%)`, filter: 'blur(12px)' }, { opacity: 1, transform: 'none', filter: 'blur(0px)' }],
    { duration: 900, delay: k * 50, easing: EASE, fill: 'backwards' }));
  stats.querySelectorAll('[data-v]').forEach((el, k) => {
    el.getAnimations().forEach(a => a.cancel());   // rapid switching: never stack
    el.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }],
      { duration: 700, delay: 300 + k * 60, easing: EASE, fill: 'backwards' });
  });
}
```
**`render(i)`** — synchronous, idempotent, called once at boot and on every switch:
1. `hero.style.setProperty('--accent', a)` and `--accent-glow` = `a + '55'`.
2. Title: `aria-label = name`; replace children with one `<span data-l aria-hidden="true">` per char of `name.toUpperCase()`.
3. Neighbours `pi = (i+8)%9`, `ni = (i+1)%9`: `prev-num = "← " + pad(pi+1)`, `next-num = pad(ni+1) + " →"`, names, and the label buttons' `aria-label` ("Planeta anterior: X" / "Planeta siguiente: Y").
4. CTA label `Explorar ${name}`.
5. Stats from `statVals(DATA[i], i === 2)` (Appendix A): write every `big`/`unit`/`note`; atmosphere segment widths (`is-empty` when `'0%'`); temperature mark `left`/`width`; meter fills; moons — show `filled` dots (accent), hide the rest with `[hidden]`; if `filled === 0` show exactly one dot with `.is-none`; `moons-more` = `more`.
Only change `style.width/left` and text — the CSS transitions (bars `.9s` expo, colours `.8s`) do the motion. Never rebuild the stat DOM.

**Boot:**
```js
render(cur);
entrance();
try {
  const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js');
  scene = createHero(THREE, stage, {
    index: cur, accents: PLANETS.map(p => p.accent), parallax: CONFIG.parallax, reducedMotion: RM,
    onSelect: k => goTo(k), onSwipe: d => go(d),
    onReady: () => { ready = true; stage.classList.add('is-ready'); },
    onInteract: () => { last = Date.now(); },
  });
} catch (err) {
  console.error('Perihelio: no se pudo cargar la escena 3D —', err?.message ?? String(err));
  hero.classList.add('no-webgl');               // UI keeps working: arrows, keys, stats, title all switch normally
}
```

### 10c · Adaptive contrast of the side numbers (tone sampling)
The "← 03" / "05 →" numbers sit over planets that can be very bright (Saturno, Venus) or black space. Every **200 ms**, once `ready`:
```js
function sampleTones(){
  const cv = stage.querySelector('canvas');
  if (!cv || !cv.width || !ready) return;
  const W = 120, H = Math.max(1, Math.round((W * cv.height) / cv.width));
  if (!sc) { sc = document.createElement('canvas'); sctx = sc.getContext('2d', { willReadFrequently: true }); }
  if (sc.width !== W || sc.height !== H) { sc.width = W; sc.height = H; }
  sctx.drawImage(cv, 0, 0, W, H);                                   // needs preserveDrawingBuffer:true
  const data = sctx.getImageData(0, 0, W, H).data, b = stage.getBoundingClientRect();
  const luma = el => {                                              // mean Rec.709 luma under the element's box
    const r = el.getBoundingClientRect(); if (!r.width) return null;
    const x0 = Math.max(0, Math.floor(((r.left - b.left) / b.width) * W)), x1 = Math.min(W - 1, Math.ceil(((r.right - b.left) / b.width) * W));
    const y0 = Math.max(0, Math.floor(((r.top - b.top) / b.height) * H)), y1 = Math.min(H - 1, Math.ceil(((r.bottom - b.top) / b.height) * H));
    let s = 0, n = 0;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const o = (y * W + x) * 4; s += 0.2126 * data[o] + 0.7152 * data[o + 1] + 0.0722 * data[o + 2]; n++; }
    return n ? s / n / 255 : null;
  };
  for (const [key, el] of [['prev', prevNum], ['next', nextNum]]) {
    const l = luma(el);
    const dark = l == null ? tones[key] : tones[key] ? (l < 0.42 ? 0 : 1) : (l > 0.52 ? 1 : 0);   // hysteresis 0.42 / 0.52 → no flicker
    if (dark !== tones[key]) { tones[key] = dark; el.classList.toggle('is-dark', !!dark); }
  }
}
```
Light tone: `#f2efe9` + `0 1px 10px rgba(0,0,0,0.85)`; dark tone: `#141210` + `0 0 12px rgba(255,255,255,0.35)`; both crossfade `.5s` (CSS in §7).

### 10d · Autoplay, keyboard, menu
- **Autoplay:** `setInterval(…, 500)` (plus `setInterval(sampleTones, 200)` for §10c); advance `go(+1, { auto:true })` when `CONFIG.autoplay && !RM && !document.hidden && !hero.querySelector(':focus-visible') && Date.now() − last > 9000`. Any switch or canvas `pointerdown` resets `last`. On `visibilitychange` back to visible, reset `last` (no instant jump after returning to the tab).
- **Keyboard:** window `keydown` `ArrowRight → go(+1)`, `ArrowLeft → go(−1)`; ignore when a modifier is held or focus is in an editable field.
- **Buttons:** `#prev`, `#orb-prev` → `go(−1)`; `#next`, `#orb-next` → `go(+1)`.
- **Burger (≤759 px):** toggles `header.dataset.menu = 'open'` + `aria-expanded` + `aria-label` ("Abrir menú" / "Cerrar menú"). Closes on outside click, on any nav link click, and on `Escape` (focus returns to the burger). Re-evaluate on `matchMedia('(max-width:759px)')` change: at ≥760 px close it and make the burger decorative (Tier 1).

═══════════════════════════════════════════════════════════════════════════════
## 11 · ACCESSIBILITY
═══════════════════════════════════════════════════════════════════════════════

- **`prefers-reduced-motion: reduce`:** no `.anim` (head script skips it), no letter/value reveals on switch (instant swap), autoplay OFF, 3D `reducedMotion:true` (positions/scales snap with `k = 1`, no idle spin, no moon/star drift, no spin kick, parallax 0 — user drag still works), and
  ```css
  @media (prefers-reduced-motion: reduce){ *,*::before,*::after{transition-duration:0s !important;animation:none !important} }
  ```
- Title: `aria-label` carries the name; letter spans are `aria-hidden`. Switches announced through `#planet-status` (`aria-live="polite"`) **only when user-initiated** — autoplay stays silent.
- Every control is a real `<button type="button">` or link; circle buttons labelled "Planeta anterior/siguiente"; label buttons labelled with the neighbour's name; burger with `aria-controls`/`aria-expanded`.
- Focus visible: `2px solid var(--accent)`, offset 4px — on links, buttons and the CTA.
- The stage and scrim are `aria-hidden`; overlays (`.scrim`, `.title-wrap`, `.dock`) are `pointer-events:none` so they never swallow clicks — only the CTA and the stats grid re-enable pointer events.
- WebGL failure is non-blocking: the full UI still works (`.no-webgl` fallback glow).

═══════════════════════════════════════════════════════════════════════════════
## 12 · ACCEPTANCE CHECKS / DO NOT
═══════════════════════════════════════════════════════════════════════════════

### Acceptance checks
1. **First paint** is solid `#050506` with header, side controls, CTA and stat labels already in place — never white, never empty.
2. **Loads on Marte:** title `MARTE`; prev `← 03 / Tierra`; next `05 → / Júpiter`; CTA `Explorar Marte`; stats exactly:
   `95 % CO₂ · 2,8 % N₂` (segments 95 % accent + 2.8 % light) — `−63 °C · Media en superficie` (mark at 24.58 %) — `3,71 m/s² · 0,38 × Tierra` (fill 14.84 %) — `2` + 2 dots `· Fobos y Deimos` — `3.390 km · 0,53 × Tierra` (fill 4.85 %) — `687 días · 1,88 años terrestres` (fill 34.47 %).
3. **Júpiter:** `90 % H₂ · 10 % He` · `−110 °C` · `24,79 m/s²` fill 99.16 % · `115` + 8 dots + `+107` · `69.911 km` fill 100 % · `11,9 años · 4.333 días terrestres`.
   **Mercurio:** `Exosfera` (no unit, empty composition track) · `427 °C` with a range mark from 9.31 % spanning 83.33 % + 3 px · `Sin lunas` with ONE hollow dot · `3,70 m/s²`.
   **Tierra:** all three ratio notes read `Referencia`. Earth ticks fixed at 39.24 % / 9.11 % / 26.16 %.
4. Pressing → nine times returns to Marte with identical UI; ← plays the title letters dropping from above; clicking a side planet in 3D selects it; a 50 px horizontal swipe on touch switches.
5. On a switch, every accent consumer (logo dot, nav underline, title glow, CTA border, stat ticks, bars, moon dots, temp mark glow, planet halos) re-tints together; bars glide `.9s` expo; nothing flashes or jumps.
6. The planet entering the center never flies across the screen from the opposite edge (teleport guard) and gets a visible spin kick.
7. Center planet fades in within ~1–2 s on a mid-range laptop (its texture is generated first); the system fills in center-out; textures are identical on every reload (seeded).
8. Side numbers turn `#141210` over a bright planet and back over space without flicker.
9. Autoplay advances after 9 s idle; any input restarts the 9 s; it pauses while the tab is hidden or a control has keyboard focus.
10. After the entrance: no `.anim` class on `<html>`, and `document.getAnimations().length === 0` once the last reveal ends (the 3D loop is rAF, never WAAPI).
11. **No horizontal scroll 320–2560 px; zero DOM-control overlap** at every size listed in §8; MERCURIO fits at 320 px.
12. Reduced motion: everything visible and still from the first frame, autoplay off, switching instant.
13. Blocking `import()` of Three.js (e.g. offline) leaves a fully working, readable page.

### DO NOT
- Do NOT translate, rewrite or "improve" the Spanish copy or the data (numbers, notes, moon counts).
- Do NOT replace the procedural planets with photos, texture files, GLTF models or a generic shader sphere; do NOT simplify Appendix B.
- Do NOT add sections, a footer, scrolling content, cards, a loading spinner/percentage, tooltips, or a planet list/dots pager.
- Do NOT add OrbitControls, bloom/post-processing, GSAP or any other library; no purple/neon gradients or generic "AI landing" glows — the only glow is the accent text-shadow and the two shader shells.
- Do NOT animate the header, side controls or CTA on load; do NOT translate/scale the stage element.
- Do NOT set accent colours per element — only `--accent` / `--accent-glow` on the hero.
- Do NOT rebuild the stats DOM on switch (bars must transition, not pop); do NOT drop `preserveDrawingBuffer`.
- Do NOT use `100dvh` for the hero (use `100svh` with the `100vh` fallback).

═══════════════════════════════════════════════════════════════════════════════
## 13 · DECISIONS (not in the reference build — keep unless told otherwise)
═══════════════════════════════════════════════════════════════════════════════

1. `<title>` and the favicon (logo mark, Marte accent) — the reference had neither.
2. **First-load copy entrance** (§9b) — the reference only animated text on switches; this replays that exact reveal once on load for a composed opening.
3. **Portrait 3D slots + Tiers 3–6** — the reference had a single 760 px breakpoint, where side controls collided with the 3 × 2 stats on phones and the center planet shrank to a sliver behind the dock. Landscape/desktop behaviour is untouched.
4. **Title min-size guard** `min(76px, (100vw − 40px)/3.95)` — identical to the reference above 340 px.
5. **Burger** — the reference's burger had no behaviour; it now opens the same four links as a panel ≤759 px and is decorative ≥760 px.
6. Accessibility upgrades: `aria-label` title with hidden letters, polite status line (user switches only), labelled side buttons, focus ring, autoplay pause on hidden tab / keyboard focus, full reduced-motion mode.
7. Atmosphere segments and moon dots are fixed node pools (3 and 8) so every change transitions instead of popping in.
8. `.no-webgl` fallback glow and an `IntersectionObserver` that stops the render loop if the hero ever leaves the viewport.

═══════════════════════════════════════════════════════════════════════════════
## APPENDIX A · DATA + FORMATTERS — port verbatim
═══════════════════════════════════════════════════════════════════════════════

Spanish number style: `.` thousands, `,` decimals, U+2212 minus. Index order is shared by `PLANETS`, `DATA` and the scene's `DEFS`.

```js
// ── Planets, accents and data (same order everywhere; index 0..8) ──────────────
const PLANETS = [
  { name: 'Mercurio', accent: '#b8b0a6' },
  { name: 'Venus',    accent: '#e3b06b' },
  { name: 'Tierra',   accent: '#6aa8f0' },
  { name: 'Marte',    accent: '#f0805a' },
  { name: 'Júpiter',  accent: '#e0a878' },
  { name: 'Saturno',  accent: '#e2c58a' },
  { name: 'Urano',    accent: '#7fd3d8' },
  { name: 'Neptuno',  accent: '#7d9cf5' },
  { name: 'Plutón',   accent: '#d4bea0' },
];
const NAMES = PLANETS.map(p => p.name);
const DATA = [
  { atmText: 'Exosfera', atmNote: 'Trazas de O₂ · Na · H₂', t: [-173, 427], tNote: '−173 °C por la noche', g: 3.7, moons: 0, moonNote: 'Sin lunas', r: 2440, days: 88, orbit: ['88', 'días'] },
  { atm: [['CO₂', 96.5], ['N₂', 3.5]], t: [464], tNote: 'La más alta del sistema', g: 8.87, moons: 0, moonNote: 'Sin lunas', r: 6052, days: 225, orbit: ['225', 'días'] },
  { atm: [['N₂', 78], ['O₂', 21]], t: [15], tNote: 'Media en superficie', g: 9.81, moons: 1, moonNote: 'La Luna', r: 6371, days: 365.25, orbit: ['365', 'días'] },
  { atm: [['CO₂', 95], ['N₂', 2.8]], t: [-63], tNote: 'Media en superficie', g: 3.71, moons: 2, moonNote: 'Fobos y Deimos', r: 3390, days: 687, orbit: ['687', 'días'] },
  { atm: [['H₂', 90], ['He', 10]], t: [-110], tNote: 'En la cima de las nubes', g: 24.79, moons: 115, moonNote: 'Ganímedes es la mayor', r: 69911, days: 4333, orbit: ['11,9', 'años'] },
  { atm: [['H₂', 96], ['He', 3]], t: [-140], tNote: 'En la cima de las nubes', g: 10.44, moons: 293, moonNote: 'Titán es la mayor', r: 58232, days: 10759, orbit: ['29,4', 'años'] },
  { atm: [['H₂', 83], ['He', 15], ['CH₄', 2]], t: [-195], tNote: 'En la cima de las nubes', g: 8.69, moons: 29, moonNote: 'Titania es la mayor', r: 25362, days: 30687, orbit: ['84', 'años'] },
  { atm: [['H₂', 80], ['He', 19], ['CH₄', 1.5]], t: [-200], tNote: 'En la cima de las nubes', g: 11.15, moons: 16, moonNote: 'Tritón es la mayor', r: 24622, days: 60190, orbit: ['165', 'años'] },
  { atmText: 'Tenue', atmNote: 'N₂ · CH₄ · CO', t: [-229], tNote: 'Media en superficie', g: 0.62, moons: 5, moonNote: 'Caronte es la mayor', r: 1188, days: 90560, orbit: ['248', 'años'] },
];

// ── Formatters (Spanish number style: "." thousands, "," decimals, U+2212 minus) ──
const fmt = (n, d = 0) => {
  const [a, b] = Math.abs(n).toFixed(d).split('.');
  return (n < 0 ? '−' : '') + a.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (b ? ',' + b : '');
};
const dec = v => (v % 1 ? 1 : 0);
const pct = v => `${Math.max(0, Math.min(100, v)).toFixed(2)}%`;
const logPos = d => ((Math.log10(d) - Math.log10(50)) / (Math.log10(100000) - Math.log10(50))) * 100; // orbit: log scale 50 → 100 000 days
const tPos = v => ((v + 240) / 720) * 100;                                                             // temperature: linear −240 → +480 °C
const pad = n => String(n).padStart(2, '0');
const EASE = 'cubic-bezier(.16,1,.3,1)';
const MAXD = 8; // max moon dots drawn

// Earth reference ticks (constant): gravity 39.24% · radius 9.11% · orbit 26.16%
const EARTH = { g: pct((9.81 / 25) * 100), r: pct((6371 / 69911) * 100), orbit: pct(logPos(365.25)) };

function statVals(D, isEarth) {
  const [t0, t1 = t0] = D.t;
  return {
    atm: D.atm
      ? { big: fmt(D.atm[0][1], dec(D.atm[0][1])), unit: '% ' + D.atm[0][0],
          note: D.atm.slice(1).map(([g, v]) => `${fmt(v, dec(v))} % ${g}`).join(' · '),
          segs: [0, 1, 2].map(k => (D.atm[k] ? pct(D.atm[k][1]) : '0%')) }        // ALWAYS 3 segment widths; unused = '0%'
      : { big: D.atmText, unit: '', note: D.atmNote, segs: ['0%', '0%', '0%'] },
    temp: { big: fmt(t1), unit: '°C', note: D.tNote, left: pct(tPos(t0)), width: `calc(${pct(tPos(t1) - tPos(t0))} + 3px)` },
    g: { big: fmt(D.g, 2), unit: 'm/s²', fill: pct((D.g / 25) * 100), note: isEarth ? 'Referencia' : `${fmt(D.g / 9.81, 2)} × Tierra` },
    moons: { big: fmt(D.moons), note: D.moonNote,
             filled: Math.min(D.moons, MAXD),                 // 0 → render ONE hollow dot instead
             more: D.moons > MAXD ? `+${fmt(D.moons - MAXD)}` : '' },
    r: { big: fmt(D.r), unit: 'km', fill: pct((D.r / 69911) * 100), note: isEarth ? 'Referencia' : `${fmt(D.r / 6371, 2)} × Tierra` },
    orbit: { big: D.orbit[0], unit: D.orbit[1], fill: pct(logPos(D.days)),
             note: isEarth ? 'Referencia' : D.days < 1000 ? `${fmt(D.days / 365.25, 2)} años terrestres` : `${fmt(D.days)} días terrestres` },
  };
}
```

═══════════════════════════════════════════════════════════════════════════════
## APPENDIX B · SCENE MODULE `createHero` — port verbatim
═══════════════════════════════════════════════════════════════════════════════

Paste as a plain function in the module (drop the `export` keyword if you inline it). Do not "optimise" the noise, ramps, crater painter or ring painter — the look of every planet depends on these exact numbers and on the call order of the seeded `rnd()`.

```js
// Perihelio hero — Three.js planet carousel with procedural textures.
// createHero(THREE, container, options) → { goTo, setParallax, dispose }
export function createHero(THREE, el, opts = {}) {
  const { accents = [], onSelect, onSwipe, onReady, onInteract } = opts;
  const RM = !!opts.reducedMotion;            // prefers-reduced-motion: snap, no idle spin, no parallax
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
  function noise3(x, y, z) {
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
  function fbm(x, y, z, o) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * noise3(x * f, y * f, z * f); f *= 2; a *= 0.5; } return s / (1 - 2 * a); }
  const cl = t => (t < 0 ? 0 : t > 1 ? 1 : t);
  const smooth = (a, b, t) => { t = cl((t - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mixc = (c, r, g, b, k) => { c[0] += (r - c[0]) * k; c[1] += (g - c[1]) * k; c[2] += (b - c[2]) * k; };
  function ramp(stops, t, c) {
    t = cl(t);
    let i = 1; while (i < stops.length - 1 && stops[i][0] < t) i++;
    const a = stops[i - 1], b = stops[i], k = (t - a[0]) / (b[0] - a[0]);
    c[0] = a[1] + (b[1] - a[1]) * k; c[1] = a[2] + (b[2] - a[2]) * k; c[2] = a[3] + (b[3] - a[3]) * k;
  }
  function spot(x, y, z, lon0, lat0, a, b) {
    const dl = ((Math.atan2(z, x) - lon0 + Math.PI * 3) % (Math.PI * 2)) - Math.PI, dp = Math.asin(y) - lat0;
    return (dl * Math.cos(lat0) / a) ** 2 + (dp / b) ** 2;
  }

  // Renderer
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x050506);
  const cv = renderer.domElement;
  cv.style.cssText = 'display:block;width:100%;height:100%;touch-action:pan-y';
  el.appendChild(cv);
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const toTex = cvs => { const t = new THREE.CanvasTexture(cvs); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; };
  const nextTick = () => new Promise(r => setTimeout(r, 0));

  // Equirectangular texture generated row by row, yielding the main thread every ~10 ms so the render loop never stalls
  async function sphereTex(w, h, fn, post) {
    const cvs = document.createElement('canvas'); cvs.width = w; cvs.height = h;
    const g = cvs.getContext('2d'), img = g.createImageData(w, h), d = img.data, c = [0, 0, 0, 255];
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
    return toTex(cvs);
  }
  function craters(g, n, max) {
    const w = g.canvas.width, h = g.canvas.height, k = w / 512;
    const e = (x, y, a, b, fill, al) => { g.globalAlpha = al; g.fillStyle = fill; for (const dx of [-w, 0, w]) { g.beginPath(); g.ellipse(x + dx, y, a, b, 0, 0, Math.PI * 2); g.fill(); } };
    for (let i = 0; i < n; i++) {
      const x = rnd() * w, y = h * (0.1 + rnd() * 0.8), r = (2 + rnd() ** 3 * max) * k, sx = 1 / Math.max(0.35, Math.sin(Math.PI * y / h));
      e(x + r * 0.3 * sx, y, r * 1.3 * sx, r * 1.05, '#fff', 0.14);
      e(x, y, r * 1.2 * sx, r, '#000', 0.3);
      e(x + r * 0.25 * sx, y + r * 0.05, r * 0.9 * sx, r * 0.7, '#fff', 0.06);
    }
    g.globalAlpha = 1;
  }
  function ringTex(w) {
    const cvs = document.createElement('canvas'); cvs.width = cvs.height = w;
    const g = cvs.getContext('2d'), c = w / 2, r0 = (c * 1.3) / 2.1;
    g.lineWidth = 1;
    for (let r = r0; r < c; r += 0.5) {
      const rr = 1.24 + ((r - r0) / (c - r0)) * 1.03;
      let a = rr < 1.53 ? 0.22 : rr < 1.95 ? 0.85 : rr < 2.03 ? 0.04 : Math.abs(rr - 2.21) < 0.008 ? 0.05 : 0.6;
      a *= 0.7 + 0.6 * noise3(rr * 70, 0.5, 0.5);
      const tone = rr < 1.53 ? 0.7 : rr < 1.95 ? 1 : 0.86;
      g.strokeStyle = `rgba(${(228 * tone) | 0},${(206 * tone) | 0},${(168 * tone) | 0},${Math.min(1, a)})`;
      g.beginPath(); g.arc(c, c, r, 0, Math.PI * 2); g.stroke();
    }
    return toTex(cvs);
  }

  const GRAY = [[0, 55, 53, 50], [0.5, 135, 130, 124], [1, 205, 200, 192]];
  const tex = (fn, post) => w => sphereTex(w, w / 2, fn, post);
  const DEFS = [
    // 0 Mercurio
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
    // 2 Tierra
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
    // 3 Marte
    { speed: 0.11, bump: 1.5, map: tex((x, y, z, c) => {
      const n = fbm(x * 2.2 + 6, y * 2.2, z * 2.2, 6), d = noise3(x * 20, y * 20, z * 20);
      ramp([[0, 95, 40, 22], [0.45, 170, 78, 42], [0.7, 205, 120, 75], [1, 225, 160, 115]], 0.55 + (n - 0.5) * 1.6 + (d - 0.5) * 0.15, c);
      mixc(c, 240, 232, 225, smooth(0.86, 0.92, Math.abs(y) + (noise3(x * 5, y * 5, z * 5) - 0.5) * 0.1));
    }, g => craters(g, 40, 6)) },
    // 4 Júpiter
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
    // 5 Saturno
    { speed: 0.15, ring: true, map: tex((x, y, z, c) => {
      const yy = y + (fbm(x * 3, y * 3, z * 3, 3) - 0.5) * 0.05;
      ramp([[0, 165, 128, 75], [0.4, 208, 175, 118], [0.7, 232, 210, 160], [1, 246, 234, 200]],
        0.55 + 0.2 * Math.sin(yy * 24 + 0.6 * Math.sin(yy * 6)) + (fbm(x * 6, y * 30, z * 6, 4) - 0.5) * 0.25, c);
      mixc(c, 140, 150, 160, smooth(0.8, 1, y) * 0.6);
    }) },
    // 6 Urano
    { speed: -0.12, map: tex((x, y, z, c) => {
      ramp([[0, 110, 175, 188], [0.5, 160, 212, 220], [1, 205, 238, 240]],
        0.5 + 0.06 * Math.sin(y * 14) + (fbm(x * 3, y * 12, z * 3, 4) - 0.5) * 0.15 + smooth(0.6, 1, y) * 0.15, c);
    }) },
    // 7 Neptuno
    { speed: 0.13, map: tex((x, y, z, c) => {
      const yy = y + (fbm(x * 3, y * 3, z * 3, 3) - 0.5) * 0.08;
      ramp([[0, 22, 40, 120], [0.5, 48, 88, 198], [1, 92, 140, 232]], 0.5 + 0.12 * Math.sin(yy * 16) + (fbm(x * 4, y * 14, z * 4, 5) - 0.5) * 0.4, c);
      mixc(c, 235, 242, 255, smooth(0.66, 0.8, fbm(x * 3 + 7, y * 26, z * 3, 4)) * smooth(0.15, 0.3, Math.abs(y)) * 0.9);
      mixc(c, 16, 26, 80, smooth(1, 0.6, spot(x, y, z, 0.5, -0.35, 0.2, 0.1)) * 0.9);
      mixc(c, 240, 245, 255, smooth(1, 0.5, spot(x, y, z, 0.56, -0.5, 0.2, 0.03)) * 0.85);
    }) },
    // 8 Plutón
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
  const key = new THREE.DirectionalLight(0xfff3e6, 3.1); key.position.set(-6, 8, 7);
  const back = new THREE.DirectionalLight(0xffffff, 1.4); back.position.set(2, 6, -6);
  scene.add(new THREE.AmbientLight(0xffffff, 0.22), key, back);

  let stars;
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
  const glowMat = (fs, side, color) => new THREE.ShaderMaterial({
    vertexShader: VS, fragmentShader: fs, side, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { color: { value: new THREE.Color(color) }, strength: { value: 0 } },
  });

  const sphere = new THREE.SphereGeometry(1, 96, 48);
  const items = DEFS.map((def, i) => {
    const g = new THREE.Group(), tilt = new THREE.Group(), body = new THREE.Group();
    g.add(tilt); tilt.add(body);
    g.scale.setScalar(0.0001); g.visible = false;
    const spin = new THREE.Mesh(sphere, new THREE.MeshStandardMaterial({ roughness: 1 }));
    body.add(spin);
    const it = { i, def, g, tilt, spin, d: 0, vel: 0, painted: false, hw: def.ring ? 1.6 : 1 };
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
    const col = accents[i] || '#ffffff';
    it.halo = new THREE.Mesh(sphere, glowMat(HALO_FS, THREE.BackSide, col)); it.halo.scale.setScalar(1.22);
    it.rim = new THREE.Mesh(sphere, glowMat(RIM_FS, THREE.FrontSide, col)); it.rim.scale.setScalar(1.005);
    tilt.add(it.halo, it.rim);
    scene.add(g);
    return it;
  });

  // Carousel slots: center (large, cropped by the bottom edge), ±1 (cropped by the side edges), ±2..±4 parked off-screen
  const visH = 2 * 20 * Math.tan(THREE.MathUtils.degToRad(15));
  let visW = visH * ((el.clientWidth / el.clientHeight) || 16 / 9);
  function slot(d) {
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
  const wrapD = i => ((((i - cur) % 9) + 13) % 9) - 4;
  for (const it of items) {
    it.d = wrapD(it.i);
    const [x, y, z] = slot(it.d);
    it.g.position.set(x, y - (it.d === 0 ? 3 : 0), z);
  }
  function goTo(k) {
    cur = k;
    for (const it of items) {
      const nd = wrapD(it.i);
      if (Math.abs(nd) >= 2 && Math.abs(it.d) >= 1 && Math.sign(nd) !== Math.sign(it.d)) { const [x, y, z] = slot(nd); it.g.position.set(x, y, z); }
      if (nd === 0 && it.d !== 0 && !RM) it.vel = 2.2;
      it.d = nd;
    }
  }

  // High-res textures painted in priority order (center, neighbours, rest); onReady fires after the center one
  async function paint(it) {
    const m = await it.def.map(1024); if (!m) return;
    const mat = it.spin.material;
    mat.map = m;
    if (it.def.bump) { mat.bumpMap = m; mat.bumpScale = it.def.bump; }
    mat.needsUpdate = true;
    if (it.clouds) { const t = await it.def.clouds(1024); if (!t) return; it.clouds.material.map = t; it.clouds.material.needsUpdate = true; it.clouds.visible = true; }
    if (it.moon) { const t = await it.def.moon(512); if (!t) return; Object.assign(it.moon.material, { map: t, bumpMap: t, bumpScale: 1.5 }); it.moon.material.needsUpdate = true; }
    if (it.ring) { it.ring.material.map = ringTex(1024); it.ring.material.needsUpdate = true; it.ring.visible = true; }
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
  function hit(e) {
    const r = cv.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const h = ray.intersectObjects(items.filter(it => it.g.visible).map(it => it.spin), false)[0];
    return h ? items.find(it => it.spin === h.object) : null;
  }
  let px = 0, py = 0, cx = 0, cy = 0, drag = null;
  const onDown = e => {
    onInteract?.();
    drag = { x: e.clientX, x0: e.clientX, y0: e.clientY, moved: false, touch: e.pointerType === 'touch' };
    cv.setPointerCapture?.(e.pointerId);
    if (!drag.touch && hit(e)?.d === 0) cv.style.cursor = 'grabbing';
  };
  const onMove = e => {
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
  const onUp = e => {
    if (!drag) return;
    const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
    if (drag.touch && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) onSwipe?.(dx < 0 ? 1 : -1);
    else if (!drag.moved) { const h = hit(e); if (h && h.d !== 0) onSelect?.(h.i); }
    drag = null;
    cv.style.cursor = 'default';
  };
  const onWin = e => { px = (e.clientX / innerWidth) * 2 - 1; py = -((e.clientY / innerHeight) * 2 - 1); };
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

  const clock = new THREE.Clock();
  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05), k = RM ? 1 : 1 - Math.exp(-dt * 3), kp = 1 - Math.exp(-dt * 2.5);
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
  // Stop rendering while the hero is off-screen (only matters if the page ever grows below the hero)
  const io = new IntersectionObserver(([e]) => { renderer.setAnimationLoop(e.isIntersecting && !disposed ? frame : null); clock.getDelta(); });
  io.observe(el);

  return {
    goTo,
    setParallax: v => { parallax = RM ? 0 : v; },
    dispose() {
      disposed = true;
      renderer.setAnimationLoop(null);
      ro.disconnect();
      io.disconnect();
      removeEventListener('pointermove', onWin);
      renderer.dispose();
      cv.remove();
    },
  };
}
```The spec needs a few changes to fit our repo, and I've put them in the prompt:

Three.js is a new package. Our rules say ask first, so I'm treating this message as your approval. Say so if you'd rather not add it.
No Spanish copy, Perihelio logo, Google fonts or raw hex. Orrery keeps our navbar, footer, fonts and sky background. Its planet accent colours become CSS variables.
It's English from the start (Mars, Jupiter…), with the same numbers and layout, so you don't have to rewrite the copy later.
It's a page, not a separate HTML file: /orrery, linked in the navbar.