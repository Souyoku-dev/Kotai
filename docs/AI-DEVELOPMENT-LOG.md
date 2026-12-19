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

### 14:48 · Procedural bioluminescent nebula plants on spine (Trishanth, feat/nebula-plants)
- Goal: Add glowing, translucent procedural space flora growing out of the metallic spine across 5 scroll clusters (My City, India, Earth, Orbit, Deep Space) in the dusk palette.
- Tool / model: Antigravity (Gemini)
- Prompt (summary or link): Branch `feat/nebula-plants`; create `components/site/nebula-plants.tsx` and mount it in `components/site/spine-scene.tsx`; no new packages; use `MeshSurfaceSampler` with curling tendrils (`TubeGeometry`), glowing teardrop bulb pods, instanced fern fronds with Fresnel rim, and GPU spore orbs (`Points`) in CSS-var dusk colours; grow-in on scroll, gentle/velocity sway, static under `prefers-reduced-motion`; verify with `npm run build` and 4 `1440×900` screenshots; do not commit yet.
- Result: Built 5 distinct clusters (~27k triangles total, under 80k budget) rooted on the spine and parented to `spinGroupRef`. Cluster 0 starts grown; clusters 1–4 grow smoothly over ~1.2s when scrolled into view and stay grown. All motion respects `prefers-reduced-motion`.
- Test / verification: `npm run build` passed (`9/9` static pages). Captured 4 `1440×900` screenshots in headless browser (`0` console errors, no Next.js dev issue badge): top sprouts, mid-scroll growth, mid ferns/pods close-up, and bottom ethereal blooms with spores.
- Issues and fixes: None during build or render.
- Iteration / what we changed after review: Pending user review of screen recording (uncommitted).

### 15:22 · Creeper vines and blooming alien flowers on spine (Trishanth, feat/nebula-plants)
- Goal: Replace the previous tendrils/pods/ferns with 3 tapered creeper vines spiraling around the spine (raycast-cleared outside bone), alien translucent heart leaves, 18 small buds, and 5 large multi-layer blooming alien flowers with spores.
- Tool / model: Antigravity (Gemini)
- Prompt (summary or link): Branch `feat/nebula-plants` (merged `main`); replace contents of `components/site/nebula-plants.tsx` and pass `ink` in `components/site/spine-scene.tsx`; no new packages; CSS vars only; monotonic top-to-bottom vine growth via `drawRange`; staggered ~1.6s flower bloom animation with breathing; instanced leaves and buds; static under `prefers-reduced-motion`; build, screenshot 4 moments at `1440×900`, log, commit, push, and open a PR.
- Result: Built 3 raycast-cleared spiraling vines with glowing longitudinal vein shader (`onBeforeCompile`), curling side tendrils, instanced curved heart leaves (soft spring pop-in), 18 swelling buds, 5 large 3-layer iridescent blooms (`--twilight-lilac` → `--horizon-pink` with `--last-light` glowing core and 10 filaments), and additive glowing spores rising from open blooms. Total geometry well under 120k triangles.
- Test / verification: `npm run build` passed (`9/9` static pages). Captured 4 `1440×900` screenshots (`0` console errors, no Next.js dev issue badge): top neck wrapping, mid-scroll vine growth & opening bud, full bloom close-up, and lower spine wrapped around the sacrum.
- Issues and fixes: None during build or render.
- Iteration / what we changed after review: None yet (PR pending human review).

## Entry template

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
