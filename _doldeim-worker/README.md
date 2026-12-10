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

The worker deploys from GitHub Actions (`.github/workflows/deploy-doldeim-worker.yml`), so nothing needs to be installed locally.

1. **Twitch app.** At https://dev.twitch.tv/console/apps register an app:
   - OAuth Redirect URLs: `https://nrg.wtf/Doldeim/Premium/` (add `http://localhost:5173/premium.html` for local testing)
   - Category: Website Integration. Client type: **Public** (no client secret is used).
   - Put its **Client ID** in `TWITCH_CLIENT_ID` in `wrangler.toml` and `VITE_TWITCH_CLIENT_ID` in `../_doldeim-src/.env.premium`. It is public, so it is safe to commit.
2. **Cloudflare.** Sign in at https://dash.cloudflare.com and open **Workers & Pages** once, so the account has a `workers.dev` subdomain. Then:
   - **Account ID:** shown on the Workers & Pages overview page (right side).
   - **API token:** My Profile, API Tokens, Create Token, the **Edit Cloudflare Workers** template, your account, Create.
3. **Anthropic API key.** Create one at https://console.anthropic.com (Settings, API keys), with billing set up.
4. **GitHub secrets.** In this repository: Settings, Secrets and variables, Actions, New repository secret. Add `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` and `ANTHROPIC_API_KEY`.
5. **Deploy.** Actions, Deploy Doldeim worker, Run workflow. It also runs whenever worker code changes on `master`. The first run creates the KV namespace `doldeim-readings`. The Deploy step's log prints the worker URL, for example `https://doldeim.<you>.workers.dev`.
6. **Point the page at it.** Set `VITE_DOLDEIM_API` in `../_doldeim-src/.env.premium` to that URL, then in `../_doldeim-src` run `npm run deploy` and commit `Doldeim/Premium/index.html`. Until then the page runs in preview mode: no sign-in, and a static summary in place of the AI reading.

The channel's numeric Twitch id is looked up from `TWITCH_CHANNEL` and cached, so it does not need to be set.

To deploy by hand instead: `npm install`, `npx wrangler login`, `npx wrangler deploy`, `npx wrangler secret put ANTHROPIC_API_KEY`.

## Model and cost

Subscribers' readings use `MODEL_SUBSCRIBER` (default `claude-opus-5-5`, about 2 to 4 cents a reading; a Celtic Cross sends about 4,000 tokens of card text). Followers' free readings use `MODEL_FREE` (default `claude-haiku-5-5`, well under a cent). Both run at low effort. Subscriber readings have server-side fallbacks on, so if Opus declines a request the API retries it on a fallback model; for either model, a failure shows the static summary.

## Local development

`npm run dev` serves the worker on http://localhost:8787. Put local secrets in `.dev.vars` (git-ignored), for example `ANTHROPIC_API_KEY=...`.
