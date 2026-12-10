# Doldeim the Reader: source

TypeScript source for the tarot page served at `/Doldeim/`. This folder starts with `_`, so Jekyll does not publish it.

Build and deploy:

```bash
cd _doldeim-src
npm install
npx vite build            # writes dist/index.html, a single self-contained file
cp dist/index.html ../Doldeim/index.html
```

Run locally with `npx vite`.

- `src/data/cards.ts`: all 78 Rider-Waite-Smith cards, upright and reversed
- `src/data/spreads.ts`: the 12 spreads with position meanings
- `src/lib/reading.ts`: seeded crypto shuffle, pattern rules, and `toPayload()`, the shape a paid AI reading would submit
- `src/lib/art.ts`: drawn SVG card faces (each card has an `image` field reserved for real art)
