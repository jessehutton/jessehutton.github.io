# Doldeim the Reader: premium backend

A small Cloudflare Worker behind `/Doldeim/Premium/`. GitHub Pages only serves static files, so the parts that must stay secret live here:

- the Anthropic API key (never in the site)
- the Twitch checks: who is signed in, and do they subscribe to or follow the channel
- the daily free-reading counter (Cloudflare KV)

Access rules: subscribers get unlimited readings (with a 100-a-day abuse cap, `SUB_DAILY_CAP`). Followers get 1 free reading a day (`FREE_PER_DAY`), resetting at midnight Pacific (`RESET_TIMEZONE`). Anyone else is asked to follow. The broadcaster and any login listed in `ALWAYS_ALLOW` are treated as subscribers. A failed AI call does not use up the free reading, and reopening the same reading returns the saved text at no cost.

The worker never trusts card data from the browser: it redraws the cards from the reading's seed with the same code as the page (`../_doldeim-src/src/lib/reading.ts`), then sends the static meanings and the question to Claude with the prompt in `../_doldeim-src/src/lib/synopsis.ts`. If the AI fails, it returns a static summary instead.

## Endpoints

Both need `Authorization: Bearer <twitch user access token>` and an allowed `Origin`.

- `GET /me` returns `{ login, access: { tier, allowed, remaining, reason? } }`
- `POST /reading` with `{ spreadId, seed, reversalsEnabled, question }` streams the synopsis as plain text. 401 = sign in again, 403 = no access today.

## One-time setup

1. **Twitch app.** At https://dev.twitch.tv/console/apps register an app:
   - OAuth Redirect URLs: `https://nrg.wtf/Doldeim/Premium/` (add `http://localhost:5173/premium.html` for local testing)
   - Category: Website Integration. Client type: **Public** (no client secret is used).
   - Copy the **Client ID**.
2. **Channel user id.** Find the numeric Twitch user id for `nrg_` (any "Twitch username to user ID" lookup works).
3. **Cloudflare.** In this folder:
   ```bash
   npm install
   npx wrangler login
   npx wrangler kv namespace create READINGS        # paste the printed id into wrangler.toml
   npx wrangler secret put ANTHROPIC_API_KEY        # paste a key from console.anthropic.com
   ```
   Fill `TWITCH_CLIENT_ID` and `TWITCH_BROADCASTER_ID` in `wrangler.toml`, then `npm run deploy`. Note the worker URL it prints (for example `https://doldeim.<you>.workers.dev`).
4. **Point the page at it.** In `../_doldeim-src/.env.premium` set `VITE_DOLDEIM_API` to the worker URL and `VITE_TWITCH_CLIENT_ID` to the Client ID, then in `../_doldeim-src` run `npm run deploy` and commit `Doldeim/Premium/index.html`. Until then the page runs in preview mode: no sign-in, and a static summary in place of the AI reading.

## Model and cost

Subscribers' readings use `MODEL_SUBSCRIBER` (default `claude-opus-5-5`, about 2 to 4 cents a reading; a Celtic Cross sends about 4,000 tokens of card text). Followers' free readings use `MODEL_FREE` (default `claude-haiku-5-5`, well under a cent). Both run at low effort. Subscriber readings have server-side fallbacks on, so if Opus declines a request the API retries it on a fallback model; for either model, a failure shows the static summary.

## Local development

`npm run dev` serves the worker on http://localhost:8787. Put local secrets in `.dev.vars` (git-ignored), for example `ANTHROPIC_API_KEY=...`.
