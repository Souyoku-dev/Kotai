# KŌTAI

Ask space questions. A small team of AI agents answers with live NASA and launch data, and every number in the answer is checked against its source.

**Live:** https://kotaiweb.vercel.app

## How it works

A question on `/ask` goes to `POST /api/ask`, which runs four agents in order:

1. **Guide** reads the question and decides which data it needs.
2. **Fetcher** pulls live data from the sources below.
3. **Explainer** writes a plain-language answer from that data only.
4. **Checker** verifies every number in the answer against the fetched facts.

## Data sources

- NASA APOD (Astronomy Picture of the Day)
- NASA NeoWs (near-Earth asteroids)
- Where the ISS at? (live ISS position)
- The Space Devs Launch Library 2 (upcoming launches)

Language models: Groq and Google Gemini.

## Environment variables

Copy `.env.example` to `.env.local` and fill in values. Never commit keys.

- `NASA_API_KEY`
- `GROQ_API_KEY`
- `GROQ_MODEL`
- `GEMINI_API_KEY`
- `GEMINI_MODEL` (optional)
- `LAUNCHES_BASE` (optional, defaults to Launch Library 2)

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Team Souyoku

- Trishanth N
- Harshita Sahu

Credits for components, assets and tools are in [RESOURCES.md](RESOURCES.md) and on the `/credits` page.
