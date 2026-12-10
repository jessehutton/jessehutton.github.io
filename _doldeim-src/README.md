# Doldeim the Reader: source

TypeScript source for the tarot pages. This folder starts with `_`, so Jekyll does not publish it.

- `/Doldeim/`: the free reading (`index.html`, `src/main.ts`)
- `/Doldeim/Premium/`: Twitch sign-in, the visitor's question, and an AI-written reading (`premium.html`, `src/premium.ts`). Its backend is in `../_doldeim-worker/`.

Build and deploy both pages:

```bash
cd _doldeim-src
npm install
npm run deploy     # builds both, copies them to ../Doldeim/index.html and ../Doldeim/Premium/index.html
```

Run locally with `npm run dev` (free) or `npm run dev:premium` (premium, open /premium.html). Add `?preview` to the premium URL to skip sign-in and use the static summary.

The premium page reads `VITE_DOLDEIM_API` and `VITE_TWITCH_CLIENT_ID` from `.env.premium`. Both are public values. If either is empty, the page builds in preview mode.

- `src/experience.ts`: the shared sky, spread picker and card reveal, with hooks the premium page uses
- `src/data/cards.ts`: all 78 Rider-Waite-Smith cards, upright and reversed
- `src/data/spreads.ts`: the 12 spreads with position meanings
- `src/lib/reading.ts`: seeded crypto shuffle, pattern rules, and `toPayload()`, the static results sent to the AI
- `src/lib/synopsis.ts`: the AI prompt and the static fallback summary (shared with the worker)
- `src/lib/art.ts`: drawn SVG card faces (each card has an `image` field reserved for real art)
