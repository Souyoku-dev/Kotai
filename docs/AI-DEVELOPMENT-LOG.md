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

### 15:10 · Mission Control redesign: Constellation (Harshita, feat/constellation)
- Goal: Redesign `/agents` from scratch to eliminate generic dashboard chrome (no cards, glass boxes, pill badges, or Gantt bars) in favour of a restrained, full-screen astronomical constellation over the site's dusk sky.
- Tool / model: Antigravity (Gemini Helium, Medium)
- Prompt (summary or link): Branch `feat/constellation`; edit only `app/agents/page.tsx`, `components/agents/*`, and `lib/mock/agent-run.ts`; use only `var(--starlight)`, `var(--last-light)`, `var(--twilight-lilac)`, plus `var(--horizon-pink)` strictly for the Checker rejection flicker/snap-back/log line; Geist Mono throughout except Geist for the answer paragraph; transparent full-screen layout with top-left title/question/underlined `run ↵`, 7-star irregular SVG constellation with stroke-dashoffset hand-off lines and 4-point twinkle, plain left-edge `TRANSMISSION LOG`, single `1px` bottom `MISSION CLOCK`, and dotted-underline verified answer with hover/focus fact tooltips and collapsible `3 questions ↓`.
- Result: Built `constellation-canvas.tsx`, `mission-control.tsx`, updated `app/agents/page.tsx` and `lib/mock/agent-run.ts`. Zero hex codes, zero new packages, zero edits to layout/header/footer/globals.
- Test / verification: `npx eslint app/agents/page.tsx components/agents lib/mock/agent-run.ts && npx tsc --noEmit` (exit 0), hex grep (0 matches), `npm run build` (10/10 static routes), headless Chrome verification at `1440×900` capturing idle, rejection moment, and finished states with 0 console exceptions.
- Issues and fixes: Self-critique of initial captures caught four polish issues: (1) constellation shifted vertically when the answer appeared → reserved `min-h-[180px]` below it; (2) the left log column lacked a quiet anchor heading → added `TRANSMISSION LOG` in 9px mono; (3) the Checker rejection log line faded too softly at run end → raised minimum opacity for rejections to `0.82`; (4) `"✓ every number verified by the Checker"` blended into the lower dusk gradient → mixed `--twilight-lilac` with 40% `--starlight` for crisper contrast.
- Iteration / what we changed after review: Replaced the earlier card-based PR #5 design with this open-sky Constellation redesign; PR pending human review.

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
