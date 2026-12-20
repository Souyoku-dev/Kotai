# KŌTAI — AI & Development Log

Team Souyoku (Trishanth N, Harshita Sahu) · ATLAS Hackathon 2026 "Prompt to Product" · Problem SC5: Climate and Space Data Explorer

This log records how we used AI tools to plan, research, design, build and test KŌTAI: the prompts we gave, what came back, how we tested it, and what we changed. It is kept as raw working notes during the build and will be turned into the final presentable version for submission.

## Tools used

| Tool | Model | Used by | Used for |
|---|---|---|---|
| Claude (claude.ai, Pro) | Claude Opus | Trishanth | Planning, architecture, writing build prompts, code review of every PR, research briefs, plan PDF |
| Claude Duet | Claude | Trishanth | Deep research (datasets, free models, verification design, risks) |
| Google Antigravity | Gemini (Medium / High) | Trishanth, Harshita | Implementing prompts in the codebase, building, browser verification, screenshots, commits and PRs |
| vidIQ (via Claude) | — | Trishanth | Summarising the 37-minute virtual launch video (rules, rubric, submission package) |
| GitHub CLI + Vercel CLI | — | Both | Pull requests, reviews, deployment |

## How we work (the loop)

1. Plan the feature in Claude (what, why, which files may change, acceptance checks).
2. Claude writes one scoped prompt with hard rules (allowed files, no new packages without approval, colours only from CSS variables, reduced-motion support, build must pass).
3. Antigravity implements it, runs `npm run build`, checks the page in a browser, takes screenshots and compares against the reference.
4. We review screenshots / screen recordings; Claude reviews the PR diff (files touched, packages, secrets, hard-coded colours).
5. Iterate with a focused fix prompt, then merge. Vercel deploys from `main`.

## Before the build window: pre-collected components (logged, per organiser guidance)

Collected and prototyped on 18–19 Dec 2026 in a separate toolkit repository, with every external resource logged with its source in `RESOURCES.md`:

- Project rules for AI tools (`AGENTS.md`, `.agents/rules/`), reusable prompts and UX skills.
- Footer with the KŌTAI dot wordmark (gooey SVG dots morphing KŌTAI ↔ 抗体).
- Metallic 3D spine scene (three.js / React Three Fiber) using a royalty-free spine model by terekhin (CGTrader), recoloured in code.
- SmoothUI Chroma Blur page transition (MIT), Harshita's header pill.

These were imported into this repository in one commit: `Initial import: pre-collected website components (sources logged in RESOURCES.md)`.

## Build window log

Times are IST (UTC+05:30).

### 19 Dec 2026

**09:58 · Problem statements released.** Read all five. Our pre-planned idea (a security tool) did not fit any statement, so we dropped it and re-planned.
- AI: Claude compared all five statements against what we had built and our skills; recommended options with trade-offs.

**10:23–10:43 · Repository and deployment.**
- Created the official repo `Souyoku-dev/Kotai`; imported the website shell (secrets scan, build check, no `node_modules` / `.env`).
- Deployed to Vercel (`kotai-xi.vercel.app`); later connected GitHub for auto-deploy.

**11:13 · Topic locked: SC5 Climate and Space Data Explorer.** Name kept: KŌTAI.
- AI: Claude drafted the first product plan (users, datasets, agent pipeline, demo moments).

**11:20–11:35 · Header (Harshita, PR #1).**
- Prompt: rebuild the header to match a reference video at ~90% similarity (graphite smoked-glass pill, chrome rim, cursor light, sliding underline, Inter type, mobile menu, accessibility, reduced motion).
- Issue: push rejected (403). Cause: a fine-grained GitHub token scoped to a personal account. Fix: re-authenticated with the GitHub CLI via browser login.
- Reviewed by Claude: only allowed files changed, no new packages, no secrets. Merged.

**11:38–11:42 · Research pass 1 (Claude Duet).**
- Prompt: datasets (endpoints, keys, limits, licences, live samples), free LLMs, number-verification design, chart libraries, Vercel limits, competitors, risks, build plan.
- Result: 6 core datasets verified live or with snapshot fallback; the "Checker" design where the AI may only reference numbers by fact ID and code fills and verifies every figure.

**11:56–12:07 · Sticky bug fix (PR #2).**
- Found by Antigravity during browser verification: the page-transition wrapper used `overflow: hidden`, which broke the pinned 3D spine section.
- Fix: `overflow-clip` (one line). Verified at scroll 900 and 1800. Merged.

**12:08–12:34 · Dusk palette theme (PR #3).**
- New palette chosen from a sunset/nebula reference: Dusk Blue #354B9A, Violet Dusk #7773C7, Twilight Lilac #B69AD8, Horizon Pink #E99AA7, Last Light #FF9B5E.
- Prompt: replace every old colour variable, dusk-sky gradient, white text with contrast checks, spine reflections in the new palette, more translucent navbar.
- Test: contrast ratios computed for every text element (all ≥ 4.5:1); hex-code scan (only palette variables remain). Merged.

**12:38–12:42 · Rubric and rules absorbed.** Round 2 rubric (7 criteria, 100 marks), scoring bands, 60–90 second pitch, 48-hour window. Plan updated.

**12:39 · Plan PDF (Claude).** 7-page plan: concept "From your city to the cosmos", rubric mapping, climate and space data sources (NASA, NOAA, NSIDC, IMD, ISRO), AI team, design, requirements, timeline, demo, risks.

**13:57 · Launch video summarised (vidIQ via Claude).** Key rules: submission = PDF + public no-login link + this log + 60–90 s pitch video; tie-break is Use of AI and Technology; top 25 have an online discussion.

**14:05 · Scope decisions.** Audience: students first, also enthusiasts and researchers. India first, then global. English first. 8 core sources done deeply, then expand. Visible multi-agent dashboard. Research pass 2 sent (all open NASA and ISRO data).

**In progress · Glass plates (Trishanth).** Smoked glass topic cards orbiting the spine with glowing iridescent edges and mini charts. Several iterations against the Active Theory reference; parked until the core is done.

### 14:27 · AI development log, logging rule, product copy (Trishanth, chore/log-and-copy)
- Goal: Add the AI development log, make logging a required standing rule, and update remaining security copy to the climate and space data explorer positioning.
- Tool / model: Antigravity (Gemini)
- Prompt (summary or link): Branch `chore/log-and-copy`; move `~/Downloads/AI-DEVELOPMENT-LOG.md` to `docs/AI-DEVELOPMENT-LOG.md`; add the required logging section to `AGENTS.md` and `.agents/rules/project.md`; update `app/layout.tsx` metadata, `components/site/footer.tsx`, `components/site/header.tsx` CTA, and `README.md`; build, append this entry, commit, push, and open a PR without merging.
- Result: Moved `AI-DEVELOPMENT-LOG.md` to `docs/`, added the standing logging rule to both rule files, updated metadata/footer/header/README copy, removed the NVD attribution line, and kept the footer bottom tagline row in `var(--ink)` (since white over the bottom horizon glow is ~3.4–3.5:1 while `--ink` is ~5.35–5.49:1).
- Test / verification: `npm run build` passed (`9/9` static pages generated cleanly).
- Issues and fixes: Initial `mv` failed because `~/Downloads/AI-DEVELOPMENT-LOG.md` was not yet present; paused before committing, then moved and logged once placed in `~/Downloads/`.
- Iteration / what we changed after review: None yet (PR pending human review).

### 15:02 · Deep space theme: purple nebula sky, starfield, shooting stars, Michroma headings (Trishanth, feat/deep-space)
- Goal: Restyle the site from bright dusk to near-black deep space with drifting purple-led nebula clouds, twinkling starfield, shooting stars, rare warm meteors, white text everywhere, Michroma display headings, and a "Mission Control" nav link to `/agents`.
- Tool / model: Antigravity (Gemini)
- Prompt (summary or link): Branch `feat/deep-space` (leaving `plates-wip` stash and `feat/nebula-plants` untouched); update `app/globals.css`, add `components/site/space-sky.tsx` mounted in `app/layout.tsx`, load `Michroma` as `--font-display`, switch footer rows back to `--starlight`, add `"Mission Control"` (`/agents`) to `header.tsx`, match `spine-scene.tsx` backdrop to the deep-space gradient, verify contrast ratios, build, screenshot, log, commit, push, and open a PR.
- Result: Built Canvas 2D `SpaceSky` (4 drifting soft nebula clouds led by `--violet-dusk`, 3-layer starfield with twinkle + scroll parallax, shooting stars every 6–12s, rare warm meteors every 30–45s, pauses when tab hidden, static under `prefers-reduced-motion`). Updated base sky, `Michroma` headings, footer `--starlight`, navbar `"Mission Control"` link, and `spine-scene.tsx` backdrop + deep purple-black environment base.
- Test / verification: `npm run build` passed (`9/9` static pages). Contrast ratios verified: `8.02:1`–`17.39:1` across sky/nebula and `11.36:1`–`18.18:1` on translucent navbar glass. Captured `1440×900` screenshots (top, mid-spine, footer, `/agents`). Zero JS console errors (expected 404 on `/agents` placeholder since the route lives on another branch).
- Issues and fixes: Warm nebula core rendered with a slightly darker centre (`0.65×` vs `1.0×` ring alpha) spotted in the `/agents` screenshot; brightened core gradient stop to `1.15×` so it glows outward naturally.
- Iteration / what we changed after review: None yet (PR pending human review).

### 19:23 · Fix fonts: remove serif fallback and unify display/sans tokens (Trishanth, fix/fonts)
- Goal: Ensure `--font-display` uses Michroma (no Nasalization file in `public/fonts/`), Geist is used for body/nav/links/buttons, Geist Mono for small labels, and eliminate the serif fallback across all pages.
- Tool / model: Antigravity (Gemini)
- Prompt (summary or link): Branch `fix/fonts` from updated `main`; edit only `app/layout.tsx`, `app/globals.css`, and font classes in `components/site/header.tsx`; verify build and screenshot navbar and `/credits`; append AI log, commit `"Fix fonts"`, push, and open a PR without merging.
- Result: Fixed self-referencing `--font-sans: var(--font-sans)` and `--font-heading: var(--font-sans)` in `app/globals.css` (`@theme inline`) to point at `var(--font-geist-sans)` and `var(--font-display)`. Removed `Inter` import/class from `components/site/header.tsx`, applied `font-sans` on `<header>` so nav/links/buttons use Geist, and applied `var(--font-display)` to the `KŌTAI` wordmark. Kept `Michroma` (`--font-display`) in `app/layout.tsx` since `public/fonts/` does not exist.
- Test / verification: `npm run build` passed (`9/9` static pages). Checked `/` (navbar) and `/credits` at `1440×900` in the browser: all `.woff2` font requests returned HTTP 200, wordmark and headings render in Michroma, nav/links/CTA/body render in Geist, zero standalone `serif` declarations, and zero JS console errors.
- Issues and fixes: First `npm run build` timed out downloading a `Noto Sans JP` `.woff2` chunk from Google Fonts; retrying the build succeeded cleanly.
- Iteration / what we changed after review: None yet (PR pending human review).

### 19:52 · Ask KŌTAI page with mock agent answers (Trishanth, feat/ask-page)
- Goal: Build the `/ask` page where students ask space questions and get answers with clickable, source-backed numbers and an expandable agent transmission log.
- Tool / model: Antigravity (Gemini)
- Prompt (summary or link): Branch `feat/ask-page` from updated `main`; create only `lib/mock/ask.ts`, `components/ask/*`, and `app/ask/page.tsx` using CSS variables only, Michroma/Geist/Geist Mono, Motion (<200ms, reduced-motion aware), keyboard-accessible fact popovers, `aria-live` region, and `--twilight-lilac` focus ring; verify lint/tsc/build and capture 4 screenshots; log, commit `"Ask page with mock agent answers"`, push, and open a PR without merging.
- Result: Added `lib/mock/ask.ts` (typed `Fact`, `Step`, `AskResponse`, 6 starter questions, and `mockAsk` with 4 keyword-matched SAMPLE responses including a Checker `rejected` → `retry` → `done` flow on asteroids, plus a fallback), `components/ask/fact-chip.tsx` (dotted-underlined clickable values opening a keyboard-accessible source popover), `components/ask/ask-client.tsx` (empty state, conversation list, animated 4-agent loading strip, verified line, follow-up chips, collapsed transmission log, sticky rounded input, `aria-live` announcements), and `app/ask/page.tsx`.
- Test / verification: `tsc --noEmit`, `eslint` on new files, and `npm run build` (`10/10` static pages including `/ask`) all passed. Browser verified at `1440×900` (empty state, popover open on `1,120,000 km`, expanded transmission log with rejected step in `--horizon-pink`) and `390×844` (mobile answer), with zero JS console errors.
- Issues and fixes: ESLint flagged synchronous `setActiveAgentIndex(0)` inside `useEffect` in `ask-client.tsx`; moved the reset into `submitQuestion` and re-ran lint + build cleanly.
- Iteration / what we changed after review: None yet (PR pending human review).

### 20:00 · Nav links: Ask, How it works, Credits (Trishanth, fix/nav-links)
- Goal: Simplify navbar and footer navigation links to `Ask`, `How it works`, and `Credits`, and point `Start exploring ↗` to `/ask` without changing look or layout or deleting unused pages.
- Tool / model: Antigravity (Gemini)
- Prompt (summary or link): Branch `fix/nav-links` from updated `main`; edit only `components/site/header.tsx` and `components/site/footer.tsx`; verify build and screenshot desktop navbar (`1440×900`) and open mobile menu (`390×844`); append AI log, commit `"Nav: Ask, How it works, Credits"`, push, and open a PR without merging.
- Result: Updated `NAV_LINKS` in `components/site/header.tsx` and `COLUMN_ONE` in `components/site/footer.tsx` to `Ask` (`/ask`), `How it works` (`/how-it-works`), and `Credits` (`/credits`). Removed `Demo`, `Network`, and `Mission Control` from nav/mobile/footer (pages kept untouched). Pointed both desktop and mobile `Start exploring ↗` CTA buttons to `/ask` with `aria-current="page"`. `KŌTAI` wordmark links to `/`.
- Test / verification: `npm run build` passed (`10/10` static pages). Browser verified `/ask` at `1440×900` (desktop navbar) and `390×844` (open mobile menu): exact links, active `aria-current="page"` state, zero old links, zero JS console errors.
- Issues and fixes: None.
- Iteration / what we changed after review: None yet (PR pending human review).

## Entry template

### 19:58 · How it works + Credits pages (Harshita, feat/info-pages)
- Goal: Build static, accessible `/how-it-works` and `/credits` pages using CSS variables only, Michroma/Geist/Geist Mono typography, and subtle Motion fades under 200ms respecting reduced motion.
- Tool / model: Antigravity (Gemini)
- Prompt (summary or link): Implement `app/how-it-works/page.tsx` (4-step hairline row/stack, "Why you can trust it" box, "Try Ask KŌTAI →" CTA) and `app/credits/page.tsx` (data sources table / mobile cards, "Built with AI" with link to `AI-DEVELOPMENT-LOG.md`, Team Souyoku, disclaimer). Do not touch header, footer, globals.css, home, or `/ask`.
- Result: Created `components/info/fade-in.tsx`, updated `app/how-it-works/page.tsx` and `app/credits/page.tsx`.
- Test / verification: `npx eslint app/how-it-works/page.tsx app/credits/page.tsx components/info/fade-in.tsx` passed (0 errors), raw hex grep returned 0 matches, `npm run build` passed (10/10 static routes, TypeScript passed).
- Issues and fixes: None.
### 19:46 · Video hero replaces spine (Harshita, feat/video-hero)
- Goal: Remove the 3D spine from the home page and replace it with the full-height (100dvh) looping video hero specified in `docs/hero-spec.md`.
- Tool / model: Antigravity (Gemini)
- Prompt (summary or link): Remove `SpineSection` and delete unused `spine-section.tsx` and `spine-scene.tsx`; build `components/site/video-hero.tsx` with the exact seam fader (max 0.38 opacity), video playback lifecycle, Motion entrance animations, reduced-motion handling, KŌTAI copy, CSS variables only, fallback Earth video with TODO, keeping existing header and footer untouched.
- Result: Created `components/site/video-hero.tsx`, updated `app/page.tsx` to render `<VideoHero />`, and deleted `components/site/spine-section.tsx` and `components/site/spine-scene.tsx`.
- Test / verification: `npx eslint app/page.tsx components/site/video-hero.tsx` passed (0 errors). Cleared stale `.next/types` from the prior branch; `npm run build` passed (9/9 static routes, TypeScript passed). Seam fader formula caps opacity strictly at `0.38` (`SEAM_MAX_OPACITY = 0.38`).
- Issues and fixes: Initial `tsc --noEmit` reported stale `.next/types/validator.ts` referencing `app/agents/page.js` from `feat/constellation`; resolved by removing `.next/types` and rebuilding. `public/hero.mp4` is not present yet, so the component uses `https://media.kolpusites.com/earth/earth_compressed.mp4` with a `TODO` comment.
- Iteration / what we changed after review: None yet.

### 20:28 · Explore page with search, filters and infinite feed (Harshita, feat/explore)
- Goal: Build `/explore` with debounced search, sort segmented control, 16 filter toggles (desktop sticky rail, tablet chip row, mobile bottom sheet with focus trap), calm hairline item cards, infinite scroll, scroll-driven darkening backdrop, and update the header's `"Start exploring ↗"` links to `/explore`.
- Tool / model: Antigravity (Gemini)
- Prompt (summary or link): Implement `app/explore/page.tsx`, `components/explore/explore-client.tsx`, `lib/mock/explore.ts` (60 sample items, 3 within 24h, `fetchExplore` with 600ms delay), and update only the two `"Start exploring ↗"` hrefs in `components/site/header.tsx`.
- Result: Created `lib/mock/explore.ts`, `components/explore/explore-client.tsx`, `app/explore/page.tsx`, and updated `components/site/header.tsx` (`href` + `aria-current` for desktop & mobile CTA).
- Test / verification: `npx eslint app/explore/page.tsx components/explore/explore-client.tsx lib/mock/explore.ts components/site/header.tsx` passed (0 errors), raw hex grep returned 0 matches, `npm run build` passed (11/11 static routes, TypeScript passed).
- Issues and fixes: Fixed two `react-hooks/set-state-in-effect` ESLint errors in `explore-client.tsx` by deriving `effectiveSort` and running the initial `fetchExplore` call directly inside `useEffect` with a cancellation flag.
- Iteration / what we changed after review: None yet.

### 20:42 · Explore: remove papers, fix links, stars, spacing (Harshita, PR #16)
- Goal: Remove `paper`/`arxiv` completely from `/explore`, switch all URLs to exact working pages, make `space-sky` stars visible above a capped darkening backdrop, and give list rows and filter rail more breathing room.
- Tool / model: Antigravity (Gemini)
- Prompt (summary or link): Follow-up fixes on `feat/explore` (PR #16) touching only `components/explore/explore-client.tsx` and `lib/mock/explore.ts`.
- Result: Removed `"paper"` type and all `arxiv` references (now 3 type toggles: Articles, Videos, Other); updated all URLs to `https://spaceflightnewsapi.net`, `https://www.nasa.gov/news/`, `https://www.youtube.com/@NASA`, `https://www.isro.gov.in`, and `https://images.nasa.gov`; moved darkening backdrop to `-z-20` (below `space-sky` `-z-10`) and capped opacity at `0.55`; increased row padding to `32px 0`, row internal gaps (`8px`/`6px`/`10px`/`14px`), hairline to `--starlight` at `8%`, rail gap to `64px`, and search-to-list gap to `24px`.
- Test / verification: `grep -rniE "paper|arxiv|#[0-9a-f]{3,8}"` returned 0 matches; `npm run build` passed (11/11 static routes, TypeScript passed).
- Issues and fixes: Caught and updated the subtitle text from `"papers"` to `"reports"`.
- Iteration / what we changed after review: Applied all 4 review items above.

### 20:52 · Explore: wider layout, bigger type, fits laptop screens (Harshita, PR #16)
- Goal: Widen `/explore` so filters sit on the far left, scale up typography for legibility, and tighten vertical rhythm so the whole filter rail and multiple rows fit comfortably on 1366×768 and 1440×900 laptops.
- Tool / model: Antigravity (Gemini)
- Prompt (summary or link): Layout-only update to `components/explore/explore-client.tsx` on `feat/explore` (PR #16).
- Result: Widened container to `max-w-[1360px]` (`px-5 md:px-6 lg:px-12`), aligned header block with left rail edge, switched grid to `260px` rail + `1fr` list with `72px` gap (description capped at `max-w-[900px]`), made rail sticky at `top-[104px]` with its own overflow scroll if taller than viewport, bumped typography (title `clamp(32px,3.2vw,48px)`, subtitle `18px`, row title `21px`, description `16px`, meta/chips/sort `13px`, action `15px`), and tuned row padding (`24px 0`) and spacing (`6 / 4 / 8 / 10px`).
- Test / verification: `npm run build` passed (11/11 static routes, TypeScript passed).
- Issues and fixes: None.
- Iteration / what we changed after review: Applied wider layout, larger type scale, and laptop-fit spacing.

### 23:46 · Visual pass: bedog headings, bigger type, side art, full-width layouts (Harshita, feat/visual-pass)
- Goal: Switch `--font-display` from Michroma to local `public/fonts/bedog.otf`, raise base body and heading sizes, add reusable decorative `SideArt` using the Google AI Studio assets in `public/assets/`, centre `/ask`'s empty state, and widen `/how-it-works`, `/credits`, and `/explore` to `1360px` full-width layouts.
- Tool / model: Antigravity (Gemini)
- Prompt (summary or link): Apply the site-wide visual pass using `public/fonts/bedog.otf` and the 4 existing assets (`a6-nebula.png`, `astronaut.png`, `b2-bloom.png`, `b5-black-hole.png`). Do not touch header, footer, home hero, or logic.
- Result: Updated `app/layout.tsx` (localFont `bedog.otf`), `app/globals.css` (`17px` body, `h1-h3` display rule, `side-art-float` keyframes respecting `prefers-reduced-motion`), created `components/site/side-art.tsx`, centred `/ask` empty state with `astronaut.png` (left) and `b2-bloom.png` (right), widened `/how-it-works` (`a6-nebula.png` behind title, `b5-black-hole.png` beside trust box), widened `/credits` (`b5-black-hole.png` beside data table, `a6-nebula.png` beside Built with AI, plus Images and Team briefings), and added `a6-nebula.png` + `b2-bloom.png` to `/explore` with `22px` row titles.
- Test / verification: `npx eslint` passed (0 errors), raw hex grep returned 0 matches, `npm run build` passed (11/11 static routes, TypeScript passed).
- Issues and fixes: Used only the 4 assets actually present in `public/assets/` per the asset note.
- Iteration / what we changed after review: None yet.

```
### HH:MM · Short title (who, PR #)
- Goal:
- Tool / model:
- Prompt (summary or link):
- Result:
- Test / verification:
- Issues and fixes:
- Iteration / what we changed after review:
```

## 20 Dec 2026, 09:22 IST: Fetcher Part B (launches + APOD)
- **Who:** Harshita
- **Tool:** Claude (claude.ai chat). Code from the team's final Fetcher plan, files pasted and saved by hand.
- **Files:** `lib/sources/types.ts`, `lib/sources/launches.ts`, `lib/sources/apod.ts`
- **Branch:** `feat/fetcher-part-b`

**Checks run (temporary debug route, since deleted):**
- Launches: ok. Dates look like "19 Dec 2026". No digits in any label. No ISRO launch in the next 10, so `B-isro-none` was returned correctly.
- APOD: NOT verified. NASA's API returned HTTP 503 (and one timeout) during testing, also on `DEMO_KEY`. The 8 s timeout worked: APOD failed alone while launches kept working.
- Not run: `B-apod-explanation` check, wrong-key test (both need NASA up).
- Key safety: `.env.local` is git-ignored. The key appears only inside the request URL in `apod.ts`; Facts use the public URL.
- `npx tsc --noEmit`: zero errors after deleting the debug route.

**Issue found:** the project's `cacheComponents` setting rejects `export const dynamic`, so it was removed from the debug route.

### 09:45 · Fetcher part A (ChatGPT)
- Built lib/sources/types.ts, iss.ts, neows.ts, lib/agents/fetcher.ts, temp app/api/debug-fetcher.
- Merged feat/fetcher-part-b (launches, apod).
- Checks: ISS, asteroids, launches pass; no api_key in output; no digits in labels. APOD failing: NASA 503 (service-side), retest later.

### 11:12 · Safe cleanup pass (Claude Duet, chore/cleanup)
- Goal: Audit the repo and make safe cleanup fixes only, with no design, colour, font or Ask pipeline changes.
- Tool / model: Claude Duet (Claude Code, claude-opus-5-5)
- Prompt (summary or link): Audit dead code, old routes, unused packages, raw hex, tsc/eslint/build warnings, committed secrets, accessibility and metadata, then apply the listed safe fixes.
- Result: Permanent redirects for /demo, /network, /connect and /agents to /ask in `next.config.ts`; deleted those page folders, unused `lib/agents.ts` (old template data), `public/models/spine.glb` and unused Next starter SVGs; replaced the one raw hex (canvas mask in `dot-wordmark.tsx`) with `--ink`; root and home metadata set to the new title and description; hero video source named on /credits; README rewritten; `.env.example` added (and un-ignored in `.gitignore`).
- Test / verification: `npx tsc --noEmit` passes; `npm run build` passes (7 routes); `next start` check: the four old routes return 308 to /ask, home title and description render; POST /api/ask returns a well-formed response (sandbox had no keys and no network to the data sources, so live data not tested). Secret scan of tracked files and the last 30 commits: no keys found.
- Issues and fixes: `npm run lint` failed with 10 `no-explicit-any` errors in `lib/sources/launches.ts` and `lib/sources/neows.ts`, which this task was told not to touch, so they were left at first.
- Iteration / what we changed after review: Gayathri approved fixing them as type annotations only. Added `RawLaunch` and `RawNeo` interfaces for the fields already read and replaced every `any`; no logic changed. `npx tsc --noEmit`, `npm run lint` and `npm run build` now all pass.

### 16:56 · Charter agent + charts (Claude Duet, feat/charts)
- Who: Gayathri (requested), built by Claude Duet
- Goal: Meet the SC5 brief ("turns a public dataset into charts and a short explanation in simple words") by adding charts and images built only from fetched facts, never from LLM output.
- Tool / model: Claude Duet (Claude Code)
- Prompt (summary or link): Add `raw` / `rawDate` / `mediaType` to facts, an APOD image fact, a plain-code Charter agent (`buildCharts`) run after the Checker passes, and a chart grid under each answer (recharts bar charts, SVG ISS map, launch timeline, APOD image), plus one SAMPLE bar chart in `mockAsk`. Install recharts only.
- Result: `lib/sources/*` set `raw` on every numeric fact (ISS lat/lon/altitude/velocity, asteroid counts, miss distance, velocity, diameter max), `rawDate` on launch dates and a "Picture of the day image" fact (added after the existing APOD facts so their F-numbers don't move). New `lib/agents/charter.ts` finds facts by label (ids are renumbered) and builds: two asteroid bar charts (miss distance with a "Moon's distance (constant)" 384,400 km reference bar, and speed), the ISS map, a timeline of the next three launches plus ISRO, and the APOD image. `/api/ask` adds a Charter step and returns `charts`; knowledge-mode answers return none. New `components/ask/answer-charts.tsx` renders the glass cards; colours come from CSS variables (read with getComputedStyle for recharts); charts fade in within 180 ms and reduced motion turns off the fade, bar animation and ISS pulse. `apod.nasa.gov` added to `images.remotePatterns`.
- Test / verification: `npx tsc --noEmit`, `npm run lint` and `npm run build` pass. The sandbox cannot reach the data sources or an LLM, so `/api/ask` was run under `next start` with fixture payloads and a stand-in LLM (test harness kept outside the repo). All four questions returned the expected charts (2 bar charts, ISS map, timeline with ISRO tagged, image), and a script confirmed every chart value equals its fact's `raw` / `rawDate` / `value` (14 values, 0 mismatches; the Moon bar is the only constant). Screenshots were not taken: no browser is installed in the sandbox.
- Issues and fixes: The Fetcher's 14-facts-per-source cap cuts the "biggest" asteroid's speed and diameter, so the speed chart shows two bars; left as is (cap not part of this task). Added small optional fields to the chart types (`highlight` on bars, `isro` on timeline items, `mediaType` on image) so the UI doesn't guess from text.
- Iteration / what we changed after review: None yet.
- Sources: recharts (npm, MIT, recharts.org). Moon's average distance 384,400 km is a standard NASA figure, shown as a labelled constant.
### 18:04 · Footer clouds + logo fix, hero spacing, cosmic buttons, preloader (Harshita, fix/footer-hero-polish)
- Goal: Full-bleed pixel-art footer clouds, readable DPR-aware dot wordmark, non-overlapping hero caption pill, slightly translucent navbar pill, animated cosmic buttons, and first-visit session preloader.
- Tool / model: Antigravity (Gemini)
- Prompt (summary or link): Update `footer.tsx`, `dot-wordmark.tsx`, `video-hero.tsx`, `header.tsx`, `app/layout.tsx`, `app/globals.css`, and add `components/ui/cosmic-button.tsx` and `components/site/preloader.tsx`. Do not touch `components/ask`, `lib/`, or `app/api`.
- Result: Full-bleed bottom-anchored `footer-cloud.png` (`w-[114%] h-[112%]`, `image-rendering: pixelated`, top mask fade `0%`–`42%`); replaced `dot-wordmark.tsx` with a crisp DPR-aware canvas sampler (`alpha > 128`, 2–3px dots, soft `--twilight-lilac` glow, `60%` desktop width); moved hero caption pill into normal flex flow (`mt-8`) below the buttons; updated navbar pill to `--ink` `70%` with `backdrop-blur: 12px`; created `CosmicButton` (animated conic-gradient border, `--ink` `90%` fill, `--violet-dusk` glow, `2px` hover lift, reduced-motion static) and applied it to hero + navbar CTAs; created `Preloader` (`sessionStorage`, `<= 1.5s`, ring draw + fade, `400ms` wordmark-only under reduced motion) and mounted it in `app/layout.tsx`.
- Test / verification: `npx eslint` on all touched files + raw hex grep. Note: `npm run build` failed only on pre-existing missing `node_modules` packages (`recharts`, `topojson-client`, `world-atlas`) introduced by `feat/charts` on `origin/main` (no packages installed per rules).
- Issues and fixes: Local `node_modules` is missing `recharts`, `topojson-client`, and `world-atlas` from `main`'s `package.json`.
- Iteration / what we changed after review: None yet.

### 17:13 · Wider navbar, remove side art, pixel clouds footer (Harshita, fix/nav-art-footer)
- Goal: Widen the desktop navbar pill with more gap between links, disable decorative side art without editing page files, delete unused assets, and add crisp pixel-art clouds behind the footer.
- Tool / model: Antigravity (Gemini)
- Prompt (summary or link): Update `header.tsx` (`max-w-[1120px]`, `gap-10` between desktop links), make `SideArt` return `null` and delete `astronaut.png`, `b2-bloom.png`, `a6-nebula.png`, `b5-black-hole.png` from `public/assets/`, and place `footer-cloud.png` behind the footer content (scaled to `112%` width anchored bottom-left to crop the bottom-right sparkle, top fade mask `0%`–`40%`, `image-rendering: pixelated`, `alt=""`, `aria-hidden`).
- Result: Updated `components/site/header.tsx`, `components/site/side-art.tsx`, and `components/site/footer.tsx`; deleted the 4 unused PNGs from `public/assets/`.
- Test / verification: `npm run build` passed (10/10 routes, TypeScript passed).
- Issues and fixes: The asset in `public/assets/` is named `footer-cloud.png` (singular), so `footer.tsx` references `/assets/footer-cloud.png`.
- Iteration / what we changed after review: None yet.

### 17:50 · Charts v2 + expandable charts + Explore media (Claude Duet, feat/charts-v2)
- Who: Gayathri (requested), built by Claude Duet
- Goal: Fix the mismatched ISS chart and the charts hidden under the navbar and chat box, pick the right chart for each question, open charts full screen, and show NASA images and YouTube videos on the Explore page.
- Tool / model: Claude Duet (Claude Code, claude-opus-5-5)
- Prompt (summary or link): Add keyless cached chart data (ISS ground track from wheretheiss.at, asteroids per day and hazardous counts from NeoWs, launches per provider from LL2), labelled reference values, a Charter that reads the question text (ISS speed / position / altitude, asteroids, launches, APOD, max 3 charts), glass chart cards with code-computed takeaways and source footers, a real world map (world-atlas + topojson-client, pre-approved), chart preview tiles that open a full-screen overlay, padding so answers clear the navbar and chat box, and an Explore masonry grid with a lightbox for NASA images and youtube-nocookie videos.
- Result: New `Series` channel (chart-only data, never sent to the Explainer) from `lib/sources/iss.ts`, `neows.ts`, `launches.ts` through `lib/agents/fetcher.ts`. `lib/agents/charter.ts` rewritten around question intent: speed bars (ISS vs jet vs speed of sound, log scale, "1 orbit ≈ N min" chip from the track), world map with 90-minute track, altitude gauge vs the Kármán line, asteroid miss distance vs the Moon (log scale when values differ by more than 20×), per-day columns and a hazardous donut, launch timeline and per-provider bars, APOD image. Reference values carry their own "Reference · source" footer and never mix with live facts. New `components/ask/world-map.tsx` (equirectangular SVG, antimeridian-safe track, fading tail, pulsing dot) and `chart-views.tsx` (recharts with gradient rounded bars, custom tooltips, no gridlines). `answer-charts.tsx` now shows "View charts (N)" tiles and a portal overlay (z above navbar and chat box, blurred backdrop, arrows, Esc / X / backdrop close, focus trap, fade only). `ask-client.tsx` pads the conversation by the navbar and chat box heights and sets scroll-padding. Explore: `pool.ts` adds NASA thumbnails, credit and YouTube ids; new `components/explore/explore-media.tsx` (masonry grid, lazy images with skeletons, lightbox); `next.config.ts` remotePatterns for images-assets.nasa.gov, images-api.nasa.gov, i.ytimg.com, apod.nasa.gov.
- Test / verification: `npx tsc --noEmit`, `npx eslint`, and `npm run build` pass. The sandbox can't reach wheretheiss.at, NASA, The Space Devs or YouTube, so the six test questions were run through guide → fetcher → charter with realistic sample payloads (test harness kept outside the repo); each produced the expected charts and takeaways. The world map was rendered to PNG to check continents, Antarctica and the antimeridian wrap. NOT checked: live data, the Explore page against live feeds, and screenshots at 1440×900 / 390×844 (no browser in the sandbox).
- Issues and fixes: `LayoutProps` type error fixed by `npx next typegen` (no change to app/layout.tsx); lint error from mutating a variable during render in the mini donut fixed with precomputed offsets; double spacing from scroll-margin plus scroll-padding fixed by keeping only scroll-padding; portals now mount after hydration to avoid a mismatch; the closest asteroid was invisible on a linear scale, so miss distances switch to log scale when they differ widely. There is no CSP in the project, so the youtube-nocookie iframe needed no config change. The speed of sound reference is the 20 °C value (1,235 km/h) as given in the brief.
- Iteration / what we changed after review: None yet.
- Sources: world-atlas and topojson-client (ISC; Natural Earth data, public domain), wheretheiss.at, NASA Moon Fact Sheet, Wikipedia (Speed of sound, Cruise, Kármán line), YouTube thumbnails and youtube-nocookie embed. Rows added to RESOURCES.md.

### 18:08 · Home: content sections (Claude Duet, feat/home-content)
- Who: Gayathri (requested), built by Claude Duet
- Goal: Add seven content sections under the video hero on the home page: what KŌTAI does, try a question, meet the agents, why you can trust it, live sources strip, where we're going, and a final call to action.
- Tool / model: Claude Duet (Claude Code, claude-opus-5-5)
- Prompt (summary or link): Keep the video hero; add the seven sections full width with 1200px content, 120px spacing, display-font headings, Geist 17px body, Geist Mono labels, glass cards (rounded-2xl, 1px starlight 12% border, starlight 4% fill), CSS variables only. Question chips link to /ask?q=…, and /ask reads ?q= only if components/ask already supports it. Agents pipeline line draws left to right on scroll; sources strip is a slow marquee; every section fades and rises 12px once, under 400 ms, reduced-motion safe; cards stack on phones. Edit only app/page.tsx and new files in components/home/.
- Result: New `components/home/` files: `home-section.tsx` (shared section wrapper with the Motion fade-and-rise, glass card, label and body styles), `what-kotai-does.tsx` (3 cards with inline SVG line icons), `try-a-question.tsx` (6 chips), `meet-the-agents.tsx` (5 nodes tagged LLM or CODE from `lib/agents`: Guide LLM, Fetcher CODE, Explainer LLM, Checker CODE, Charter CODE; glowing line draws left to right on desktop, top to bottom on phones), `why-trust-it.tsx` (labelled example answer with two dotted-underlined numbers and a static open source popover, plus 3 points), `live-from-strip.tsx` (Motion marquee, 45 s loop; static wrapped list under reduced motion), `where-were-going.tsx` (4 "Coming next" cards), `final-cta.tsx` (Ask KŌTAI → /ask, Start exploring → /explore). `app/page.tsx` renders them after `<VideoHero />`. `components/ask` does not read `?q=` yet, so /ask was not changed; the chips still carry `?q=` for later.
- Test / verification: `npx tsc --noEmit`, `npm run lint` and `npm run build` pass (10/10 static pages). `next start` served the home page and the HTML holds all seven section headings, the six chip links and both CTA links. No raw hex in the new files. Screenshots at 1440×900 and 390×844 were NOT taken: the sandbox has no browser and browser downloads are disabled there.
- Issues and fixes: Section spacing is 120px on desktop and 80px on phones. The example answer's numbers (27,600 km/h, 420 km) are labelled as an example, not live data.
- Iteration / what we changed after review: None yet.
- Sources: None new. Icons are hand-drawn inline SVG; Motion was already in the project.

### 18:28 · Uniform sky background + meteors (Claude Duet, feat/sky-bg)
- Who: Gayathri (requested), built by Claude Duet
- Goal: One uniform animated space background behind every page (home, ask, explore, how it works, credits), replacing the hero video.
- Tool / model: Claude Duet (Claude Code, claude-opus-5-5)
- Prompt (summary or link): New `components/site/sky-background.tsx` mounted once in `app/layout.tsx` (fixed, -z-10, no pointer events): looping muted sky video with poster, mobile file below md and desktop file from md, an --ink overlay at about 45%, and a canvas of 1–3 meteors on random diagonal paths both ways with 2–6 s gaps (requestAnimationFrame, DPR sizing, paused when the tab is hidden). Reduced motion: poster only, no meteors. Remove the old hero video, keep the hero text, buttons and "Every number, verified.", and remove other per-page backgrounds so every page looks the same. No new packages.
- Result: New `sky-background.tsx` picks `/bg/sky-mobile.mp4` or `/bg/sky-desktop.mp4` with matchMedia (and switches on resize); under reduced motion it never loads a video and draws no meteors, and it reacts if the setting changes. New `--sky-overlay` variable in `app/globals.css` (ink at 45%). Meteors have a thin white core, a soft lilac glow (colours read from `--starlight` and `--twilight-lilac`), a glowing head and a fading tail, and are shorter on small screens. `app/layout.tsx` mounts it in place of `SpaceSky`; `components/site/space-sky.tsx` (old starfield, nebula and shooting stars) deleted. `components/site/video-hero.tsx` loses the earth video, its seam overlay and the solid ink section background; text, buttons and pill unchanged. `components/explore/explore-client.tsx` loses its scroll darkness backdrop. The old hero video was a remote URL, so there was no file in `public/` to delete. Video and poster files were added by Trishanth on this branch.
- Test / verification: `npm ci` (lockfile only), `npx tsc --noEmit`, `npm run lint` and `npm run build` pass (10/10 static pages). Under `next start`, all five pages return 200 and include the sky poster, and the three `/bg/` files are served. The poster with the 45% ink overlay was rendered to an image: white text contrast is about 16:1 even on the brightest 1% of pixels. Screenshots at 1440×900 and 390×844 were NOT taken: the sandbox has no browser and browser downloads are disabled.
- Issues and fixes: The body gradient in `globals.css` was left as a fallback; the fixed video covers it. The /credits page still names the old earth hero video; not changed in this task.
- Iteration / what we changed after review: None yet.
- Sources: None new. Sky video and poster supplied by the team (Trishanth); meteors are hand-written canvas code.

### 18:48 · UI polish: background, Ask, Credits, home + smooth scroll (Claude Duet, feat/ui-polish)
- Who: Gayathri (requested), built by Claude Duet
- Goal: Calm the sky background, fix the Ask page layout and chat box, rebuild the Credits page, and polish the home page with Lenis smooth scroll and scroll reveals.
- Tool / model: Claude Duet (Claude Code, claude-opus-5-5)
- Prompt (summary or link): Background: 2px blur, lower saturation, ink gradient (darker top and bottom) plus vignette, video at 0.6x, rarer, thinner, faster meteors (one every 4–9 s) with a slight random angle, glass panels for text. Ask: content clear of the fixed navbar and chat box, centred max-w-3xl conversation, user bubble right, answer card left with verified badge, agent steps in an Accordion ("How this was checked"), chart tiles under the answer, empty state with 4 suggested chips, glass rounded-2xl chat box with a CosmicButton send, Enter to send, disabled while loading, typing indicator. Credits: team cards with GitHub links, 7 data source cards, built-with row and UI resources. Home: Lenis site-wide (off under reduced motion), Motion reveals (fade + 16px rise, staggered), py-24/py-16 rhythm with eyebrow + heading + subtext, "How it works" as 4 connected agent steps, feature cards with hover lift and glow, final CTA with a CosmicButton to /ask. Hero copy and footer unchanged. lenis pre-approved; no other packages.
- Result: `sky-background.tsx` slowed to 0.6x with blur, desaturation, ink gradient and vignette; one meteor at a time every 4–9 s, heading down-right at 25–39°. New glass variables and `glass` / `glass-strong` utilities in `app/globals.css`. `ask-client.tsx` rebuilt with the layout above; `CosmicButton` gained a button mode (type, disabled, ariaLabel) for the send button. `app/credits/page.tsx` rebuilt; the old "Built with AI" and "Images" sections were dropped. New `components/site/smooth-scroll.tsx` (Lenis, pauses while a dialog locks the page) mounted in `app/layout.tsx`. `home-section.tsx` now has the eyebrow/heading/subtext pattern and stagger helpers; `meet-the-agents.tsx` became `how-it-works.tsx` (Guide → Fetcher → Explainer → Checker with icons and a drawn line); `final-cta.tsx` is a glass panel with CosmicButtons. Card, Badge, Accordion and Separator were added to `components/ui/` because they were not in the repo yet.
- Test / verification: `npx tsc --noEmit`, `npm run lint` (0 errors; 5 warnings in untouched header.tsx and video-hero.tsx) and `npm run build` (10/10 pages) pass. Under `next start`, /, /ask and /credits return 200 with the expected headings. No raw hex in changed files. Before/after screenshots at 1440×900 and 390×844 were NOT taken: the sandbox has no browser and browser downloads are blocked.
- Issues and fixes: `LayoutProps` type missing until `npx next typegen` ran. lucide-react v1 has no GitHub icon, so team links use text. The Watermelon UI and Impeccable links could not be opened from the sandbox and need a check. /ask still does not read `?q=`.
- Iteration / what we changed after review: None yet.
- Sources: lenis (MIT), shadcn/ui components (MIT), lucide-react icons (already in the project). Rows added to RESOURCES.md.

### 19:12 · Content, Explore redesign, videos, scrollbar, preloader (Claude Duet, feat/content-explore)
- Who: Gayathri (requested), built by Claude Duet
- Goal: Full content for Credits and How it works, a redesigned Explore page with a separate Videos tab, a link audit, a themed scrollbar, a faster preloader on every load with less load jank, and gentle scroll reveals.
- Tool / model: Claude Duet (Claude Code)
- Prompt (summary or link): Credits: team, hackathon and SC5 problem statement, 7 data source cards with refresh rates, AI that built it (from this log), AI that runs it (Gemini and Groq for the Guide and Explainer, Fetcher and Checker in code), built with, UI resources, the Bedog font and a footer line. How it works: the problem, the 4-step pipeline with a diagram, Charter and Knowledge mode, a worked ISS-speed example, trust, what's next and an 8-question FAQ Accordion. Explore: sticky search and filter chips (All, News, Images, Videos, Launches), a featured top story, a mixed grid with masonry image tiles, skeletons, Load more, empty and error states. Videos: one youtube-nocookie player with a thumbnail grid, more space channels over YouTube RSS, and a space allow-list plus a stock/market block-list. Link audit, an 8px lilac scrollbar, a ~900 ms preloader on every full load (never over 1.5 s), poster first with the video fading in, Lenis and meteors after the preloader, and fade + 12–16px reveals. No new packages.
- Result: `app/credits/page.tsx` and `app/how-it-works/page.tsx` rewritten. New `components/info/reveal.tsx` (staggered list reveal) and `components/info/fade-in.tsx` now rises 14px once. `lib/explore/pool.ts`: 8 YouTube channels (NASA, ISRO, ESA, NASA JPL, SpaceX, Rocket Lab, ESO, Webb), `isSpaceVideo()` allow/block filter, SNAPI images, and Launch Library 2 upcoming launches as Explore items. New `components/explore/explore-cards.tsx` and `video-section.tsx`; `explore-client.tsx` rebuilt. `components/ask/ask-client.tsx` now fills the box from `/ask?q=` (it doesn't send), so the home chips and Explore launch cards work. Footer: GitHub now points to the KŌTAI repo, Souyoku, Trishanth and Harshita link to their GitHub pages, and every footer link has an underline on hover and a visible focus ring. Credits links updated where the old address redirects (APOD, Gemini docs, Recharts). `app/globals.css`: thin scrollbar, preloader CSS cap and wordmark entry. Preloader shows on every full load from the server HTML, and fires a "preloaded" signal (new `components/site/preloader-signal.ts`) that Lenis and the meteors wait for. Sky poster is a preloaded `next/image` and the video fades in once it is playing.
- Test / verification: `npx next typegen`, `npx tsc --noEmit` (0 errors), `npm run lint` (0 errors, 5 old warnings in untouched header.tsx and video-hero.tsx) and `npm run build` (10/10 pages) pass. Under `next start` all five pages, `/api/explore` and every internal link found in the rendered HTML return 200; every external anchor has `rel="noopener"`. The served HTML holds the preloader and a preload link for the sky poster. The YouTube filter and the launches mapping were tested with a mocked fetch (space videos kept; stock, shares and off-topic videos dropped). External links checked by web fetch: smoothui.dev, ui.watermelon.sh, motion-primitives.com, github.com/pbakaus/impeccable, github.com/darkroomengineering/lenis, wheretheiss.at, thespacedevs.com/llapi, spaceflightnewsapi.net, images.nasa.gov, science.nasa.gov/apod, ai.google.dev/gemini-api/docs, groq.com, recharts.github.io, nextjs.org, tailwindcss.com, typescriptlang.org, vercel.com, motion.dev, isro.gov.in and the ISRO YouTube channel. The team GitHub accounts were confirmed through the repo's contributor list. NOT checked: screenshots at 1440×900 and 390×844, a reload recording, Lighthouse (no browser in the sandbox), and the live YouTube, NASA, SNAPI and LL2 feeds (blocked in the sandbox, so Explore showed its sample fallback).
- Issues and fixes: Channel IDs were confirmed on public channel-stats pages; the old ISRO ID was replaced with UCw5hEVOTfz_AfzsNFWyNlNg. Hubble was left out because its YouTube channel was removed in 2025. The block-list word "shares" also drops titles like "NASA shares new images". DeepSeek is not in this log, so Credits says so. Credits names gpt-oss-120b for Groq as requested, but `lib/llm.ts` still defaults GROQ_MODEL to llama-3.3-70b-versatile. The scrollbar and preloader CSS touch `app/globals.css`, a shared file, in their own commits.
- Iteration / what we changed after review: None yet.
- Sources: YouTube channel RSS feeds (no key), Launch Library 2 (The Space Devs) for Explore launches, Spaceflight News API images. Rows added to RESOURCES.md.

### 23:14 · Orrery page: 3D planet carousel (Claude Duet, feat/orrery)
- Who: Gayathri (requested), built by Claude Duet
- Goal: A new /orrery page, "Orrery": a full-viewport 3D carousel of the nine planets with a six-cell stats panel, ported from docs/orrery-spec.md, inside KŌTAI's own navbar, footer, sky and fonts.
- Tool / model: Claude Duet (Claude Code)
- Prompt (summary or link): Save the spec as docs/orrery-spec.md and commit it first. Port it as exactly as possible (layout, sizes, timings, easing, 3D scene, switch choreography, responsive tiers, accessibility, acceptance checks) and port Appendix A and B logic verbatim (noise, textures, slots, seeded rnd order). Use the npm three package in a client component loaded with next/dynamic ssr:false, keep the try/catch .no-webgl fallback. Overrides: keep our navbar, footer, sky and fonts (display font for the title, body font elsewhere), orrery section 100svh under the navbar; all copy in English with English number format and U+2212 minus; colours as CSS variables in globals.css read by JS with getComputedStyle; autoplay, arrows (only while in view), swipe, side-planet click, drag-spin, tone sampling, entrance and reduced motion as specified; dispose on unmount; "Orrery" in the navbar between Ask and How it works and in the footer; sky meteors and video hidden behind the orrery. three pre-approved, no other packages.
- Result: New `app/orrery/page.tsx` and `components/orrery/`: `orrery-data.ts` (Appendix A in English: names, data, notes, formatters, Earth ticks, statVals), `create-hero.ts` (Appendix B: noise, ramps, crater and ring painters, nine planet recipes, slots, teleport guard, spin kick, parallax, drag, click, swipe, paint order, ResizeObserver, IntersectionObserver, dispose), `orrery-stage.tsx` (the WebGL stage, loaded with next/dynamic ssr:false, try/catch → .no-webgl), `orrery.tsx` (server-rendered Mars markup, render/goTo/animateText, entrance, tone sampling every 200 ms, 9 s autoplay, arrow keys, status line, CTA "Explore <Planet>" → /ask?q=Tell me about <Planet>) and `orrery.css` (§7 values, tiers 2–7, all scoped under .orrery). `app/globals.css` gains `--orrery-*` palette variables and nine `--planet-*` accents. Navbar and footer gain "Orrery" after Ask. The orrery's near-black background covers the sky background, which shows again below it at the footer. No Credits or RESOURCES.md change, as the user asked.
- Test / verification: `npx next typegen`, `npx tsc --noEmit` (0 errors), `npm run lint` (0 errors, the same 5 old warnings in untouched header.tsx and video-hero.tsx) and `npm run build` (/orrery prerendered as static) pass. Under `next start`, /orrery returns 200 with the title "Orrery · KŌTAI", two /orrery links (navbar and footer) and the Mars state in the server HTML: MARS, ← 03 Earth, 05 → Jupiter, Explore Mars, 95 % CO₂ · 2.8% N₂ (segments 95.00% / 2.80% / 0%), −63 °C · Surface average (mark 24.58%), 3.71 m/s² · 0.38 × Earth (14.84%), 2 moons · Phobos and Deimos, 3,390 km · 0.53 × Earth (4.85%), 687 days · 1.88 Earth years (34.47%), Earth ticks 39.24% / 9.11% / 26.16%. statVals checked in Node for Jupiter (90 % H₂ · 10% He, −110, 24.79 at 99.16%, 115 with 8 dots and +107, 69,911 km at 100%, 11.9 years · 4,333 Earth days), Mercury (Exosphere with an empty track, 427 °C mark from 9.31% spanning 83.33% + 3px, No moons with one hollow dot, 3.70) and Earth (Reference ×3). No raw hex in the new components. NOT checked: screenshots at 390×844, 768×1024, 1440×900 and 1920×1080, the in-browser acceptance checks (switching, swipe, tone flip, autoplay, overlap and horizontal scroll at the §8 sizes, reduced motion, offline fallback) and Lighthouse layout shift, because the sandbox has no browser and installing one needs a package that was not approved.
- Issues and fixes: KŌTAI's display font is wider than the spec's, so the title's small-screen guard divides by 4.95 (MERCURY = 4.871em) instead of 3.95, and the title uses the font's one weight. The title sits at max(96px, 14%) to clear our fixed navbar. Spec CSS variables are renamed `--orrery-*` because globals.css already has `--accent`, `--ring` and `--muted`. The entrance's `.anim` class is added in a layout effect (Next only allows head scripts in the root layout) and the reveal waits for the site preloader. `THREE.Clock` is deprecated in three r187, so the scene uses `THREE.Timer`; crater paint uses the colour names white and black. Autoplay also pauses while the orrery is scrolled out of view, and the reduced-motion rule is scoped to the orrery.
- Iteration / what we changed after review: None yet.
- Sources: three (MIT, already in package.json). Layout, data and scene code ported from docs/orrery-spec.md.

## 21 Dec 2026

### 01:30 · Orbit Live: real-time 3D solar system (Claude Duet, feat/orbit-live)
- Who: Gayathri (requested), built by Claude Duet
- Goal: A new /orbit-live page, "Orbit Live": a real-time interactive 3D solar system and Earth-orbit view like theskylive.com/3dsolarsystem, with live data for asteroids, comets, close approaches, satellites and meteor showers.
- Tool / model: Claude Duet (Claude Code)
- Prompt (summary or link): Navbar and footer link with a wider navbar pill; server routes in app/api/orbit/* (astronomy-engine planets, JPL SBDB small bodies, JPL CAD plus NeoWs close approaches, CelesTrak satellites with SGP4, wheretheiss.at ISS check, IMO meteor showers), cached and keyless; a Three.js scene loaded with next/dynamic ssr:false with Solar system and Earth orbit views, true or readable scale, instanced asteroids and satellites, comet tails, shower parent orbits, labels, fly-to; a time bar (live clock, play, pause, reverse, 1× to 1 month/s, date, Now); search, layer toggles, info panel with a 30-day distance chart and "Ask KŌTAI about this"; Happening now strip; glass panels, bottom sheets on phones, reduced motion. astronomy-engine and satellite.js pre-approved. No Credits change.
- Result: New `app/orbit-live/page.tsx`, `components/orbit-live/` (orbit-live.tsx shell, orbit-stage.tsx, scene.ts, textures.ts, colors.ts, info.ts, model.ts, orbit-live.css), `lib/orbit/` (types, kepler, sbdb, approaches, celestrak, iss, showers, ephemeris, designation, meteor-showers.json) and `app/api/orbit/{small-bodies,approaches,satellites,iss,showers,planets}`. `lib/sources/neows.ts` now exports `loadNeoFeed`. Navbar pill max width 1280px; Orbit Live link in navbar and footer. Colours only from existing globals.css variables (no new variables).
- Test / verification: `npx next typegen`, `npx tsc --noEmit` (0 errors) and eslint on the new folders (0 errors). Offline checks with astronomy-engine: Kepler propagation matches the ephemeris for Mars to 4.8e-6 au after 30 days; Mars–Earth distance on 20 Dec 2026 19:30 UTC is 1.006 au (150.47 million km); computed shower peaks match the IMO 2026 calendar (Geminids 14 Dec, Ursids 22 Dec, Perseids 13 Aug). NOT checked: Mars vs JPL Horizons, ISS vs wheretheiss.at and the next approach vs the CAD API (those sites are blocked from the sandbox), screenshots and frame rate (no browser in the sandbox).
- Issues and fixes: React compiler lint rules forbid reading refs and Date.now during render, so the clock is a state snapshot refreshed every 250 ms. `normDes` moved to `lib/orbit/designation.ts` so the client bundle doesn't pull server code. SGP4 satellites hide more than 30 days from today.
- Iteration / what we changed after review: None yet.
- Sources: astronomy-engine (MIT), satellite.js (MIT), JPL SBDB query API, JPL CAD API, NASA NeoWs, CelesTrak GP data, wheretheiss.at, IMO 2026 meteor shower calendar, IAU Meteor Data Center parent bodies, world-atlas land-110m (already in the project). Rows added to RESOURCES.md.
