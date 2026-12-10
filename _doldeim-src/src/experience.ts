import './style.css';
import { CARD_BY_ID } from './data/cards';
import { SPREADS } from './data/spreads';
import type { Reading, Spread } from './data/types';
import { drawReading, results, yesNoAnswer, toPayload } from './lib/reading';
import { cardFront, CARD_BACK } from './lib/art';

/** Optional extension points, used by the premium page. The free page passes none. */
export interface Hooks {
  /** Part the clouds at once and skip the title (e.g. returning from sign-in). */
  quickIntro?: boolean;
  /** Runs when the intro ends instead of going straight to the spread picker. Call `api.showPick()` to continue. */
  afterIntro?: (api: Api) => void;
  /** A reading has been drawn (storm starts). */
  onReading?: (reading: Reading, spread: Spread) => void;
  /** Every card in the spread is face up. */
  onAllRevealed?: (reading: Reading) => void;
  /** Try Again pressed. Call `api.showPick()` (default) or go elsewhere. */
  onAgain?: (api: Api) => void;
}
export interface Api {
  showPick: () => void;
  /** Show any HTML in the description panel, with the same fade, and unhighlight cards. */
  showDesc: (html: string) => void;
  /** The panel element, for streaming updates after showDesc. */
  desc: HTMLElement;
  esc: (s: string) => string;
  payload: () => ReturnType<typeof toPayload> | null;
  later: (ms: number, fn: () => void) => void;
}

export const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = matchMedia('(max-width: 700px)');
const body = document.body;

let timers: number[] = [];
const later = (ms: number, fn: () => void) => { timers.push(window.setTimeout(fn, reduced ? Math.min(ms, 300) : ms)); };
const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

const store = {
  get(k: string) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } },
};

export function startExperience(hooks: Hooks = {}) {
/* ================= stars ================= */
{
  const cv = $<HTMLCanvasElement>('stars');
  const ctx = cv.getContext('2d')!;
  let stars: { x: number; y: number; r: number; p: number; s: number }[] = [];
  const size = () => {
    const d = Math.min(devicePixelRatio || 1, 2);
    cv.width = innerWidth * d; cv.height = innerHeight * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    const n = Math.round((innerWidth * innerHeight) / 2200);
    stars = Array.from({ length: n }, () => ({
      x: Math.random() * innerWidth, y: Math.random() * innerHeight,
      r: Math.random() ** 3 * 1.6 + 0.35, p: Math.random() * 6.28, s: 0.6 + Math.random() * 1.8,
    }));
  };
  const draw = (t: number) => {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const s of stars) {
      const a = reduced ? 0.8 : 0.55 + 0.45 * Math.sin(s.p + (t / 1000) * s.s);
      ctx.globalAlpha = a;
      ctx.fillStyle = s.r > 1.3 ? '#fff4d8' : '#dfe6ff';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
    }
    if (!reduced) requestAnimationFrame(draw);
  };
  size();
  addEventListener('resize', () => { size(); if (reduced) draw(0); });
  requestAnimationFrame(draw);
}

/* ================= lightning ================= */
const bolts = $('bolts') as unknown as SVGSVGElement;
const flash = $('flash');
function lightning(strong = true) {
  if (reduced) return;
  const W = innerWidth, H = innerHeight;
  let x = W * (0.12 + Math.random() * 0.76), y = -10;
  const end = H * (0.35 + Math.random() * 0.35);
  let d = `M${x} ${y}`;
  const branches: string[] = [];
  while (y < end) {
    x += (Math.random() - 0.5) * W * 0.06; y += H * (0.03 + Math.random() * 0.05);
    d += ` L${x.toFixed(0)} ${y.toFixed(0)}`;
    if (Math.random() < 0.22) {
      let bx = x, by = y, b = `M${bx.toFixed(0)} ${by.toFixed(0)}`;
      const dir = Math.random() < 0.5 ? -1 : 1;
      for (let i = 0; i < 4; i++) { bx += dir * W * (0.01 + Math.random() * 0.03); by += H * 0.03; b += ` L${bx.toFixed(0)} ${by.toFixed(0)}`; }
      branches.push(b);
    }
  }
  bolts.innerHTML = `<path d="${d}" stroke-width="${strong ? 3 : 2}"/>${branches.map((b) => `<path d="${b}" stroke-width="1.2"/>`).join('')}`;
  if (strong) { flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go'); }
  window.setTimeout(() => { bolts.innerHTML = ''; }, 600);
}
let ambient = 0;
function ambientStorm(on: boolean) {
  clearTimeout(ambient);
  if (!on || reduced) return;
  ambient = window.setTimeout(() => { lightning(false); ambientStorm(true); }, 9000 + Math.random() * 9000);
}

/* ================= intro ================= */
const title = $('title');
function intro() {
  body.className = 's-intro';
  if (hooks.quickIntro) { requestAnimationFrame(() => body.classList.add('parted')); later(1400, endIntro); return; }
  requestAnimationFrame(() => requestAnimationFrame(() => body.classList.add('parted')));
  later(900, () => title.classList.add('t-in'));
  later(5000, () => { title.classList.remove('t-in'); title.classList.add('t-out'); });
  later(6600, endIntro);
}
function endIntro() { if (hooks.afterIntro) hooks.afterIntro(api); else showPick(); }
function skipIntro() {
  if (!body.classList.contains('s-intro')) return;
  clearTimers();
  body.classList.add('parted');
  title.classList.remove('t-in'); title.classList.add('t-out');
  later(500, endIntro);
}
$('skip').addEventListener('click', skipIntro);
addEventListener('keydown', (e) => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') skipIntro(); });

/* ================= spread picker ================= */
const pick = $('pick');
const grid = $('grid');
const options = SPREADS.filter((s) => !s.hidden);

function glyph(s: Spread): string {
  const ps = s.positions;
  const xs = ps.map((p) => p.layout.x), ys = ps.map((p) => p.layout.y);
  const minX = Math.min(...xs), minY = Math.min(...ys);
  const w = 1, h = 1.5, ux = 1.3, uy = 1.7;
  const W = (Math.max(...xs) - minX) * ux + w, H = (Math.max(...ys) - minY) * uy + h;
  const rects = ps.map((p) => {
    const cx = (p.layout.x - minX) * ux + w / 2, cy = (p.layout.y - minY) * uy + h / 2;
    const rot = p.layout.rotate ? ` transform="rotate(${p.layout.rotate} ${cx} ${cy})"` : '';
    return `<rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" rx=".12"${rot}/>`;
  }).join('');
  const pad = 0.6;
  return `<svg viewBox="${-pad} ${-pad} ${W + pad * 2} ${H + pad * 2}" aria-hidden="true"><g fill="rgba(224,189,106,.12)" stroke="currentColor" stroke-width=".09">${rects}</g></svg>`;
}

grid.innerHTML = options.map((s) => `
  <button type="button" class="opt" data-id="${s.id}" aria-label="${esc(s.name)}, ${s.cardCount} card${s.cardCount > 1 ? 's' : ''}. ${esc(s.description)}">
    <span class="opt-in">${glyph(s)}<b>${esc(s.name)}</b><small>${s.cardCount} card${s.cardCount > 1 ? 's' : ''}</small></span>
  </button>`).join('');

const rev = $<HTMLInputElement>('rev');
rev.checked = store.get('tarot.rev') !== 'off';   // reversals on by default
rev.addEventListener('change', () => store.set('tarot.rev', rev.checked ? 'on' : 'off'));

function showPick() {
  clearTimers();
  body.className = 's-pick parted';
  pick.hidden = false;
  pick.classList.remove('leaving', 'on');
  const opts = [...grid.querySelectorAll<HTMLElement>('.opt')];
  opts.forEach((o) => o.classList.remove('on'));
  void pick.offsetWidth;
  pick.classList.add('on');
  opts.forEach((o, i) => later(250 + i * 170, () => o.classList.add('on')));
}

grid.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('.opt');
  if (!b || pick.classList.contains('leaving')) return;
  choose(options.find((s) => s.id === b.dataset.id)!);
});

/* ================= reading ================= */
const read = $('read');
const deck = $('deck');
const desc = $('desc');
const again = $('again');
let reading: Reading | null = null;
let opened = new Set<number>();
let selected = -1;

function choose(spread: Spread) {
  clearTimers();
  reading = drawReading(spread, rev.checked);
  opened = new Set(); selected = -1;
  pick.classList.add('leaving');
  later(450, () => { pick.hidden = true; });
  body.className = 's-read storm';
  [500, 1050, 1750, 2350].forEach((t, i) => later(t, () => lightning(i !== 2)));
  later(2700, () => deal(spread));
  ambientStorm(true);
  hooks.onReading?.(reading, spread);
}

function deal(spread: Spread) {
  const r = reading!;
  $('sp-name').textContent = spread.name;
  deck.innerHTML = r.drawn.map((d, i) => {
    const p = spread.positions[d.positionIndex];
    const card = CARD_BY_ID.get(d.cardId)!;
    return `<div class="slot${d.reversed ? ' rev' : ''}" data-i="${i}">
      <h3>${esc(p.name)}</h3>
      <button type="button" class="cbtn" aria-label="${i + 1}. ${esc(p.name)}: face down, turn over">
        <div class="card">${CARD_BACK}${cardFront(card)}</div>
      </button>
    </div>`;
  }).join('');
  desc.classList.remove('fade');
  desc.innerHTML = `<p class="hint">Touch a card to turn it over.</p>`;
  again.hidden = false; again.classList.remove('on');
  read.hidden = false; read.classList.remove('leaving');
  deck.scrollLeft = 0;
  size();
  [...deck.querySelectorAll<HTMLElement>('.slot')].forEach((s, i) => later(80 + i * 110, () => s.classList.add('dealt')));
  updateArrows();
}

function size() {
  if (!reading || read.hidden) return;
  const n = reading.drawn.length;
  const wrap = deck.parentElement!;
  const cs = getComputedStyle(wrap);
  const W = wrap.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), H = wrap.clientHeight;
  const titleH = 48;
  let cw: number;
  if (phone.matches) {
    cw = Math.min(W * 0.62, (H - titleH - 16) / 1.6, 260);
  } else {
    const rows = n <= 6 ? 1 : 2;
    const cols = Math.ceil(n / rows);
    const gap = Math.max(12, Math.min(28, W * 0.015));
    deck.style.setProperty('--gap', `${gap}px`);
    cw = Math.floor(Math.min((W - (cols - 1) * gap) / cols, ((H - (rows - 1) * gap) / rows - titleH) / 1.6, n === 1 ? 250 : 210));
    deck.style.maxWidth = `${cols * Math.max(48, cw) + (cols - 1) * gap + 2}px`;   // force even rows (5 + 5, 6 + 6)
  }
  if (phone.matches) deck.style.maxWidth = '';
  read.style.setProperty('--cw', `${Math.max(48, Math.floor(cw))}px`);
}
const ro = new ResizeObserver(() => { size(); updateArrows(); });
ro.observe(read);
ro.observe(deck.parentElement!);   // also refit when something above or below the cards changes size

deck.addEventListener('click', (e) => {
  const slot = (e.target as HTMLElement).closest<HTMLElement>('.slot');
  if (!slot || !reading) return;
  const i = Number(slot.dataset.i);
  if (!opened.has(i)) {
    opened.add(i);
    slot.classList.add('open');                // flips once, stays face up
    const d = reading.drawn[i];
    const card = CARD_BY_ID.get(d.cardId)!;
    slot.querySelector('.cbtn')!.setAttribute('aria-label', `${i + 1}. ${slot.querySelector('h3')!.textContent}: ${card.name}${d.reversed ? ', reversed' : ''}`);
    if (opened.size === reading.drawn.length) {
      hooks.onAllRevealed?.(reading);
      later(5000, () => again.classList.add('on'));
    }
  }
  select(i);
});

const YN = { yes: 'The answer leans yes', no: 'The answer leans no', maybe: 'The answer is maybe, not yet' } as const;
function setDesc(html: string) {
  desc.classList.add('fade');
  window.setTimeout(() => { desc.innerHTML = html; desc.scrollTop = 0; desc.classList.remove('fade'); }, reduced ? 0 : 350);
}
function showDesc(html: string) {
  selected = -1;
  deck.querySelectorAll('.slot').forEach((s) => s.classList.remove('sel'));
  setDesc(html);
}
function select(i: number) {
  if (i === selected) return;
  selected = i;
  deck.querySelectorAll('.slot').forEach((s) => s.classList.toggle('sel', Number((s as HTMLElement).dataset.i) === i));
  const x = results(reading!)[i];
  const yn = yesNoAnswer(reading!);
  const html = `
    <p class="pos"><b>${esc(x.position)}</b> &middot; ${esc(x.positionMeaning)}</p>
    <h4>${esc(x.card)}${x.orientation === 'reversed' ? '<em>Reversed</em>' : ''}</h4>
    <p class="kw">${x.keywords.map(esc).join(' · ')}</p>
    <p class="detail">${esc(x.detail)}</p>
    ${yn ? `<p class="yn">${YN[yn]}</p>` : ''}`;
  setDesc(html);
}

/* phone slider */
const slideW = () => deck.clientWidth;
$('prev').addEventListener('click', () => deck.scrollBy({ left: -slideW(), behavior: reduced ? 'auto' : 'smooth' }));
$('next').addEventListener('click', () => deck.scrollBy({ left: slideW(), behavior: reduced ? 'auto' : 'smooth' }));
function updateArrows() {
  const max = deck.scrollWidth - deck.clientWidth - 4;
  $<HTMLButtonElement>('prev').disabled = deck.scrollLeft <= 4;
  $<HTMLButtonElement>('next').disabled = deck.scrollLeft >= max;
}
deck.addEventListener('scroll', updateArrows, { passive: true });
addEventListener('keydown', (e) => {
  if (read.hidden || !phone.matches) return;
  if (e.key === 'ArrowRight') $('next').click();
  if (e.key === 'ArrowLeft') $('prev').click();
});

/* try again */
again.addEventListener('click', () => {
  clearTimers();
  ambientStorm(false);
  again.classList.remove('on');
  read.classList.add('leaving');
  body.className = 's-pick parted';        // clouds lighten and part, moon sets
  later(700, () => { read.hidden = true; again.hidden = true; });
  later(1600, () => { if (hooks.onAgain) hooks.onAgain(api); else showPick(); });
});

const api: Api = { showPick, showDesc, desc, esc, payload: () => (reading ? toPayload(reading) : null), later };
intro();
return api;
}
