// Doldeim the Reader: premium backend (Cloudflare Worker).
//
// GitHub Pages only serves static files, so everything secret lives here:
//   - the Anthropic API key (never sent to the browser)
//   - the Twitch checks (who is signed in, do they follow or subscribe)
//   - the daily free-reading counter
//
// The browser signs in with Twitch and sends its Twitch access token. This worker
// validates the token with Twitch, checks access, redraws the cards itself from the
// seed (so nobody can feed the AI made-up card data), and streams back the synopsis.

import Anthropic from '@anthropic-ai/sdk';
import { SPREAD_BY_ID } from '../../_doldeim-src/src/data/spreads';
import { drawReading, toPayload } from '../../_doldeim-src/src/lib/reading';
import { SYSTEM_PROMPT, cleanQuestion, fallbackSynopsis, userMessage } from '../../_doldeim-src/src/lib/synopsis';

export interface Env {
  ANTHROPIC_API_KEY: string;      // secret: wrangler secret put ANTHROPIC_API_KEY
  TWITCH_CLIENT_ID: string;       // public client id of the Twitch app
  TWITCH_CHANNEL: string;         // channel login, e.g. nrg_ (its numeric id is looked up and cached)
  TWITCH_BROADCASTER_ID?: string; // optional: skip the lookup
  ALLOWED_ORIGINS: string;        // comma-separated, e.g. https://nrg.wtf,http://localhost:5173
  FREE_PER_DAY?: string;          // followers' free readings per day, default 1
  SUB_DAILY_CAP?: string;         // abuse guard for subscribers, default 100
  RESET_TIMEZONE?: string;        // when "a day" starts, default America/Los_Angeles
  ALWAYS_ALLOW?: string;          // comma-separated Twitch logins with unlimited access (mods, testers)
  MODEL_SUBSCRIBER?: string;      // default claude-opus-5-5
  MODEL_FREE?: string;            // followers' free reading, default claude-haiku-5-5
  READINGS: KVNamespace;          // counters and cached synopses
}

type Tier = 'subscriber' | 'follower' | 'none';
interface Viewer { id: string; login: string; token: string }
interface Access { tier: Tier; allowed: boolean; remaining: number | null; reason?: string }

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const origin = req.headers.get('Origin') ?? '';
    const cors = corsHeaders(origin, env);
    if (req.method === 'OPTIONS') return new Response(null, { status: cors ? 204 : 403, headers: cors ?? {} });
    if (!cors) return new Response('Origin not allowed', { status: 403 });

    const url = new URL(req.url);
    try {
      const viewer = await validate(req, env);
      if (!viewer) return json({ error: 'signin' }, 401, cors);

      if (req.method === 'GET' && url.pathname === '/me') {
        return json({ login: viewer.login, access: await access(viewer, env) }, 200, cors);
      }
      if (req.method === 'POST' && url.pathname === '/reading') {
        return await reading(req, viewer, env, ctx, cors);
      }
      return json({ error: 'not found' }, 404, cors);
    } catch (e) {
      console.error(e);
      return json({ error: 'server' }, 500, cors);
    }
  },
};

/* ---------------- Twitch ---------------- */

/** Checks the browser's Twitch token belongs to our Twitch app. Twitch asks apps to validate tokens they rely on. */
async function validate(req: Request, env: Env): Promise<Viewer | null> {
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '').trim();
  if (!token || token.length > 200) return null;
  const r = await fetch('https://id.twitch.tv/oauth2/validate', { headers: { Authorization: `OAuth ${token}` } });
  if (!r.ok) return null;
  const v = await r.json() as { client_id: string; login: string; user_id: string };
  if (v.client_id !== env.TWITCH_CLIENT_ID || !v.user_id) return null;
  return { id: v.user_id, login: v.login, token };
}

async function helix(path: string, viewer: Viewer, env: Env): Promise<Response> {
  return fetch(`https://api.twitch.tv/helix/${path}`, {
    headers: { Authorization: `Bearer ${viewer.token}`, 'Client-Id': env.TWITCH_CLIENT_ID },
  });
}

async function broadcasterId(viewer: Viewer, env: Env): Promise<string> {
  if (env.TWITCH_BROADCASTER_ID) return env.TWITCH_BROADCASTER_ID;
  const key = `broadcaster:${env.TWITCH_CHANNEL.toLowerCase()}`;
  const cached = await env.READINGS.get(key);
  if (cached) return cached;
  const r = await helix(`users?login=${encodeURIComponent(env.TWITCH_CHANNEL)}`, viewer, env);
  const id = r.ok ? ((await r.json()) as { data: { id: string }[] }).data[0]?.id : undefined;
  if (!id) throw new Error(`Twitch channel ${env.TWITCH_CHANNEL} not found`);
  await env.READINGS.put(key, id);
  return id;
}

async function tierOf(viewer: Viewer, env: Env): Promise<Tier> {
  const b = await broadcasterId(viewer, env);
  if (viewer.id === b || list(env.ALWAYS_ALLOW).includes(viewer.login.toLowerCase())) return 'subscriber';
  // Subscribed? 200 = yes, 404 = no. Needs scope user:read:subscriptions.
  const sub = await helix(`subscriptions/user?broadcaster_id=${b}&user_id=${viewer.id}`, viewer, env);
  if (sub.ok) return 'subscriber';
  // Following? Non-empty data = yes. Needs scope user:read:follows.
  const fol = await helix(`channels/followed?user_id=${viewer.id}&broadcaster_id=${b}`, viewer, env);
  if (fol.ok) {
    const d = await fol.json() as { data: unknown[] };
    if (d.data?.length) return 'follower';
  }
  return 'none';
}

/* ---------------- access ---------------- */

const dayKey = (env: Env) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: env.RESET_TIMEZONE || 'America/Los_Angeles' }).format(new Date());
const countKey = (viewer: Viewer, env: Env) => `count:${viewer.id}:${dayKey(env)}`;

async function access(viewer: Viewer, env: Env, tier?: Tier): Promise<Access> {
  tier ??= await tierOf(viewer, env);
  if (tier === 'none') return { tier, allowed: false, remaining: 0, reason: 'follow' };
  const used = Number(await env.READINGS.get(countKey(viewer, env))) || 0;
  if (tier === 'subscriber') {
    const cap = Number(env.SUB_DAILY_CAP) || 100;
    return { tier, allowed: used < cap, remaining: null, ...(used < cap ? {} : { reason: 'cap' }) };
  }
  const free = Math.max(0, (Number(env.FREE_PER_DAY) || 1) - used);
  return { tier, allowed: free > 0, remaining: free, ...(free > 0 ? {} : { reason: 'used' }) };
}

async function bump(viewer: Viewer, env: Env, by: number) {
  const k = countKey(viewer, env);
  const n = Math.max(0, (Number(await env.READINGS.get(k)) || 0) + by);
  await env.READINGS.put(k, String(n), { expirationTtl: 60 * 60 * 48 });
}

/* ---------------- reading ---------------- */

async function reading(req: Request, viewer: Viewer, env: Env, ctx: ExecutionContext, cors: Record<string, string>): Promise<Response> {
  const body = await req.json().catch(() => null) as { spreadId?: string; seed?: number; reversalsEnabled?: boolean; question?: string } | null;
  const spread = body?.spreadId ? SPREAD_BY_ID.get(body.spreadId) : undefined;
  const question = cleanQuestion(body?.question);
  const seed = Number(body?.seed);
  if (!spread || !question || !Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) return json({ error: 'bad request' }, 400, cors);

  // Redraw from the seed: the same cards the page shows, with the page's own static meanings.
  const r = drawReading(spread, body!.reversalsEnabled !== false, seed, question);
  const payload = toPayload(r);

  // A refresh of the same reading returns the saved text and costs nothing.
  const cacheKey = `syn:${viewer.id}:${await sha256(`${spread.id}|${seed}|${r.reversalsEnabled}|${question}`)}`;
  const cached = await env.READINGS.get(cacheKey);
  if (cached) return text(cached, cors);

  const acc = await access(viewer, env);
  if (!acc.allowed) return json({ error: 'access', access: acc }, 403, cors);
  // Reserve the reading before calling the AI (a failure gives it back below).
  await bump(viewer, env, +1);

  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>();
  const out = writable.getWriter();
  const enc = new TextEncoder();

  ctx.waitUntil((async () => {
    let written = '';
    try {
      // Subscribers get Opus; followers' free reading uses Haiku.
      const sub = acc.tier === 'subscriber';
      const params = {
        model: sub ? env.MODEL_SUBSCRIBER || 'claude-opus-5-5' : env.MODEL_FREE || 'claude-haiku-5-5',
        max_tokens: 4000,
        output_config: { effort: 'low' as const },   // short guided prose: low effort keeps it quick and cheap
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user' as const, content: userMessage(payload) }],
      };
      // Server-side fallbacks (retry on another model if one declines) exist for Opus, not Haiku.
      const stream = sub
        ? client.beta.messages.stream({ ...params, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' })
        : client.beta.messages.stream(params);
      for await (const ev of stream) {
        if (ev.type === 'content_block_delta' && ev.delta.type === 'text_delta') {
          written += ev.delta.text;
          await out.write(enc.encode(ev.delta.text));
        }
      }
      const final = await stream.finalMessage();
      if (final.stop_reason === 'refusal' || !written.trim()) throw new Error(`no synopsis (${final.stop_reason})`);
      // Save it so a refresh shows the same text for free (30 days).
      await env.READINGS.put(cacheKey, written, { expirationTtl: 60 * 60 * 24 * 30 });
    } catch (e) {
      console.error('synopsis failed', e);
      await bump(viewer, env, -1).catch(() => {});   // a failed reading does not use up the free one
      // Nothing written yet: send the static synopsis so the page always shows a result.
      if (!written) await out.write(enc.encode(fallbackSynopsis(payload))).catch(() => {});
    } finally {
      await out.close().catch(() => {});
    }
  })());

  return new Response(readable, { headers: { ...cors, 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
}

/* ---------------- helpers ---------------- */

function corsHeaders(origin: string, env: Env): Record<string, string> | null {
  if (!list(env.ALLOWED_ORIGINS).includes(origin.toLowerCase())) return null;
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}
const list = (s?: string) => (s ?? '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
const json = (data: unknown, status: number, cors: Record<string, string>) =>
  new Response(JSON.stringify(data), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const text = (s: string, cors: Record<string, string>) =>
  new Response(s, { headers: { ...cors, 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
async function sha256(s: string) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
