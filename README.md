# KŌTAI

Ask anything about space. A small team of AI agents answers in plain words, every live number in the answer is checked against its source, and each answer comes with videos to watch next.

**Live:** https://kotaiweb.vercel.app

## How it works

A question on `/ask` goes to `POST /api/ask`, which runs four agents in order:

1. **Guide** reads the question and decides which data it needs.
2. **Fetcher** pulls live data from the sources below.
3. **Explainer** writes a plain-language answer from that data only.
4. **Checker** verifies every number in the answer against the fetched facts.

Questions that need no live data (why Mars is red, what dark matter is) are answered from general space knowledge and labelled that way. `/ask?planet=Mars` opens a detailed planet guide; the Orrery's Explore button links there. `GET /api/videos?q=` finds videos for an answer.

## Pages

- `/ask` Ask KŌTAI
- `/orrery` 3D orrery of the nine planets
- `/orbit-live` real-time 3D solar system with planets, asteroids, comets and satellites
- `/explore` NASA pictures, space news and videos
- `/how-it-works` and `/credits`

## Data sources

- NASA APOD (Astronomy Picture of the Day)
- NASA NeoWs (near-Earth asteroids)
- Where the ISS at? (live ISS position)
- The Space Devs Launch Library 2 (upcoming launches)
- NASA Image and Video Library, Spaceflight News API and official space channels on YouTube (Explore and video picks)

Language models: Groq and Google Gemini.

## Environment variables

Copy `.env.example` to `.env.local` and fill in values. Never commit keys.

- `NASA_API_KEY`
- `GROQ_API_KEY`
- `GROQ_MODEL`
- `GEMINI_API_KEY`
- `GEMINI_MODEL` (optional)
- `LAUNCHES_BASE` (optional, defaults to Launch Library 2)
- `YOUTUBE_API_KEY` (optional: lets Ask search YouTube for video picks; without it, picks come from NASA's video library and channel feeds)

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
