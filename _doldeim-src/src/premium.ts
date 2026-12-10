// Premium reading: Twitch sign-in, the visitor's question, and an AI synopsis woven from the drawn cards.
// Access (decided by the worker): subscribers to the channel get unlimited readings,
// followers get one free reading a day.
import { startExperience, $, esc, type Api } from './experience';
import './premium.css';
import { fallbackSynopsis, MAX_QUESTION } from './lib/synopsis';
import { toPayload } from './lib/reading';
import type { Reading } from './data/types';

const API = (import.meta.env.VITE_DOLDEIM_API as string | undefined)?.replace(/\/$/, '') ?? '';
const CLIENT_ID = (import.meta.env.VITE_TWITCH_CLIENT_ID as string | undefined) ?? '';
const CHANNEL = 'nrg_';
const FREE_PAGE = '../';
/** Preview mode: no backend configured yet, or ?preview in the URL. No sign-in; a static synopsis stands in for the AI. */
const PREVIEW = !API || !CLIENT_ID || new URLSearchParams(location.search).has('preview');

const TOKEN_KEY = 'doldeim.twitch';
const STATE_KEY = 'doldeim.state';
const ss = {
  get: (k: string, s: Storage = localStorage) => { try { return s.getItem(k); } catch { return null; } },
  set: (k: string, v: string, s: Storage = localStorage) => { try { s.setItem(k, v); } catch { /* unavailable */ } },
  del: (k: string, s: Storage = localStorage) => { try { s.removeItem(k); } catch { /* unavailable */ } },
};

/* ---------- returning from Twitch sign-in ---------- */
let returning = false;
{
  const h = new URLSearchParams(location.hash.slice(1));
  const token = h.get('access_token');
  if (token || h.get('error')) {
    returning = true;
    if (token && h.get('state') && h.get('state') === ss.get(STATE_KEY, sessionStorage)) ss.set(TOKEN_KEY, token);
    ss.del(STATE_KEY, sessionStorage);
    history.replaceState(null, '', location.pathname + location.search);
  }
}

function signIn() {
  const state = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
  ss.set(STATE_KEY, state, sessionStorage);
  const q = new URLSearchParams({
    response_type: 'token', client_id: CLIENT_ID, redirect_uri: location.origin + location.pathname,
    scope: 'user:read:subscriptions user:read:follows', state,
  });
  location.assign(`https://id.twitch.tv/oauth2/authorize?${q}`);
}
function signOut() { ss.del(TOKEN_KEY); showGate(); }

/* ---------- worker calls ---------- */
interface Access { tier: 'subscriber' | 'follower' | 'none'; allowed: boolean; remaining: number | null; reason?: string }
interface Me { login: string; access: Access }

async function call(path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(API + path, { ...init, headers: { ...(init.headers ?? {}), Authorization: `Bearer ${ss.get(TOKEN_KEY)}`, 'Content-Type': 'application/json' } });
}

/* ---------- the gate: sign in, then ask ---------- */
const body = document.body;
const gate = $('gate');
const gateBody = $('gate-body');
let api: Api;
let question = '';
let me: Me | null = null;

const TWITCH_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M4.3 3 3 6.4v13.8h4.7V23h2.6l2.7-2.8h3.8l5.2-5.2V3H4.3Zm15.9 11.1-2.9 3h-4.7l-2.6 2.6v-2.6h-4V4.8h14.2v9.3ZM17.3 8v5.2h-1.8V8h1.8Zm-4.8 0v5.2h-1.8V8h1.8Z"/></svg>';

function gateHTML(html: string) {
  gateBody.classList.add('fade');
  window.setTimeout(() => { gateBody.innerHTML = html; gateBody.classList.remove('fade'); wireGate(); }, 250);
}

async function showGate() {
  body.className = 's-pick s-gate parted';
  gate.hidden = false;
  gate.classList.remove('leaving');
  requestAnimationFrame(() => gate.classList.add('on'));

  if (PREVIEW) return askForm(null);
  if (!ss.get(TOKEN_KEY)) {
    return gateHTML(`
      <p class="g-kicker">Ask Doldeim</p>
      <h2>Bring a question to the cards</h2>
      <p>Doldeim reads the spread you draw and answers your question in a reading written for you.</p>
      <p class="g-small">Subscribers to <b>${CHANNEL}</b> ask as often as they like. Followers get one free reading a day.</p>
      <button type="button" class="g-btn twitch" data-act="signin">${TWITCH_SVG}Sign in with Twitch</button>
      <a class="g-link" href="${FREE_PAGE}">Or draw a free reading without a question</a>`);
  }
  gateHTML(`<p class="g-wait">Doldeim is looking for you among the stars&hellip;</p>`);
  try {
    const r = await call('/me');
    if (r.status === 401) { ss.del(TOKEN_KEY); return showGate(); }
    if (!r.ok) throw new Error(String(r.status));
    me = await r.json() as Me;
  } catch {
    return gateHTML(`<h2>The stars are clouded</h2><p>Doldeim could not be reached just now.</p>
      <button type="button" class="g-btn" data-act="retry">Try again</button>`);
  }
  if (me.access.allowed) return askForm(me);
  const name = esc(me.login);
  if (me.access.reason === 'follow') {
    return gateHTML(`
      <p class="g-kicker">Welcome, ${name}</p>
      <h2>Follow to receive a reading</h2>
      <p>Follow <b>${CHANNEL}</b> on Twitch for a free reading each day, or subscribe to ask as often as you like.</p>
      <a class="g-btn twitch" href="https://www.twitch.tv/${CHANNEL}" target="_blank" rel="noopener">${TWITCH_SVG}Open ${CHANNEL} on Twitch</a>
      <button type="button" class="g-btn ghost" data-act="retry">I&rsquo;ve followed, check again</button>
      ${footer()}`);
  }
  if (me.access.reason === 'used') {
    return gateHTML(`
      <p class="g-kicker">Welcome back, ${name}</p>
      <h2>Today&rsquo;s free reading is spent</h2>
      <p>Your next free reading arrives tomorrow. Subscribers to <b>${CHANNEL}</b> may ask as often as they like.</p>
      <a class="g-btn twitch" href="https://www.twitch.tv/subs/${CHANNEL}" target="_blank" rel="noopener">${TWITCH_SVG}Subscribe to ${CHANNEL}</a>
      <button type="button" class="g-btn ghost" data-act="retry">I&rsquo;ve subscribed, check again</button>
      ${footer()}`);
  }
  gateHTML(`<h2>Doldeim must rest</h2><p>You have asked many questions today. Return tomorrow.</p>${footer()}`);
}

function footer() {
  return `<p class="g-foot"><a href="${FREE_PAGE}">Free reading</a> &middot; <button type="button" class="g-text" data-act="signout">Sign out</button></p>`;
}

function askForm(m: Me | null) {
  const status = !m ? '<p class="g-small g-preview">Preview: sign-in and the AI are not connected yet, so the reading uses a static summary.</p>'
    : m.access.tier === 'subscriber' ? `<p class="g-small">Subscriber &middot; ask as often as you like</p>`
    : `<p class="g-small">Follower &middot; ${m.access.remaining} free reading${m.access.remaining === 1 ? '' : 's'} left today</p>`;
  gateHTML(`
    <p class="g-kicker">${m ? `Welcome, ${esc(m.login)}` : 'Ask Doldeim'}</p>
    <label class="g-q" for="q"><h2>What do you seek to know?</h2></label>
    <textarea id="q" maxlength="${MAX_QUESTION}" rows="3" placeholder="Should I take the new job offer?">${esc(question)}</textarea>
    <p class="g-count"><span id="qn">${question.length}</span>/${MAX_QUESTION}</p>
    <button type="button" class="g-btn" data-act="ask" disabled>Choose your spread</button>
    ${status}
    ${m ? footer() : ''}`);
}

function wireGate() {
  const q = gateBody.querySelector<HTMLTextAreaElement>('#q');
  const ask = gateBody.querySelector<HTMLButtonElement>('[data-act=ask]');
  if (q && ask) {
    const upd = () => { $('qn').textContent = String(q.value.length); ask.disabled = q.value.trim().length < 3; };
    q.addEventListener('input', upd); upd();
    q.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask.click(); } });
    if (!matchMedia('(pointer:coarse)').matches) q.focus();
  }
}
gateBody.addEventListener('click', (e) => {
  const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
  if (act === 'signin') signIn();
  if (act === 'signout') signOut();
  if (act === 'retry') showGate();
  if (act === 'ask') {
    question = gateBody.querySelector<HTMLTextAreaElement>('#q')!.value.trim();
    gate.classList.add('leaving');
    window.setTimeout(() => { gate.hidden = true; gate.classList.remove('on'); api.showPick(); }, 450);
  }
});

/* ---------- the synopsis ---------- */
const speak = $<HTMLButtonElement>('speak');
let synText = '';
let synDone = false;
let synError = '';
let synToken = 0;

const SYN_HEAD = () => `<p class="pos"><b>Doldeim&rsquo;s Reading</b></p><h4 class="q-h">&ldquo;${esc(question)}&rdquo;</h4>`;
function synBody() {
  if (synError) return `<p class="syn-wait">${synError}</p>`;
  if (!synText) return `<p class="syn-wait">Doldeim gazes into the cards<span class="dots"><i>.</i><i>.</i><i>.</i></span></p>`;
  return synText.split(/\n\s*\n/).map((p) => `<p>${esc(p.trim())}</p>`).join('') + (synDone ? '' : '<span class="caret" aria-hidden="true"></span>');
}
function paintSyn() {
  const el = api.desc.querySelector('#syn');
  if (el) el.innerHTML = synBody();
}
function showSyn() {
  speak.classList.add('active');
  api.showDesc(`${SYN_HEAD()}<div id="syn" class="syn">${synBody()}</div>`);
}

async function requestSynopsis(reading: Reading) {
  const token = ++synToken;
  synText = ''; synDone = false; synError = '';
  if (PREVIEW) {
    // Type out the static summary so the page feels the same as the real thing.
    const full = fallbackSynopsis(toPayload({ ...reading, question }));
    await new Promise((r) => window.setTimeout(r, 1500));
    for (let i = 0; i < full.length && token === synToken; i += 6) {
      synText = full.slice(0, i + 6); paintSyn();
      await new Promise((r) => window.setTimeout(r, 18));
    }
    synDone = true; paintSyn(); return;
  }
  try {
    const r = await call('/reading', { method: 'POST', body: JSON.stringify({ spreadId: reading.spreadId, seed: reading.seed, reversalsEnabled: reading.reversalsEnabled, question }) });
    if (r.status === 401) { ss.del(TOKEN_KEY); throw new Error('Your Twitch sign-in has expired. Press Try Again to sign in again.'); }
    if (r.status === 403) throw new Error('This reading is not unlocked for your account today. Press Try Again to see your options.');
    if (!r.ok || !r.body) throw new Error('The stars are clouded and Doldeim could not finish this reading. Please try again soon.');
    const rd = r.body.getReader();
    const dec = new TextDecoder();
    for (;;) {
      const { done, value } = await rd.read();
      if (token !== synToken) return;
      if (done) break;
      synText += dec.decode(value, { stream: true });
      paintSyn();
    }
    synDone = true;
  } catch (e) {
    if (token !== synToken) return;
    synError = e instanceof Error && e.message.length > 30 ? e.message : 'The stars are clouded and Doldeim could not finish this reading. Please try again soon.';
    if (synText) { synError = ''; synDone = true; }
  }
  paintSyn();
}

speak.addEventListener('click', showSyn);
$('deck').addEventListener('click', () => speak.classList.remove('active'));

/* ---------- start ---------- */
api = startExperience({
  quickIntro: returning,
  afterIntro: () => showGate(),
  onReading: (reading) => {
    $('asked').textContent = `“${question}”`;
    speak.tabIndex = -1; speak.classList.remove('on', 'active');
    requestSynopsis(reading);
  },
  onAllRevealed: () => {
    window.setTimeout(() => { speak.classList.add('on'); speak.tabIndex = 0; }, 900);   // glows until opened; the last card's text stays readable
  },
  onAgain: () => {
    synToken++;
    question = '';
    showGate();
  },
});
