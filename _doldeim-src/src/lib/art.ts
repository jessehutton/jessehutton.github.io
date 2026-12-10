import type { TarotCard } from '../data/types';

// Drawn card art (inline SVG) until real card images are added.
// Each card's `image` field is reserved for that swap.

const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV',
  'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'];
const COURT = ['Page', 'Knight', 'Queen', 'King'];

const G = 'stroke="currentColor" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';

const rays = (n: number, r1: number, r2: number) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return `<line x1="${50 + r1 * Math.cos(a)}" y1="${50 + r1 * Math.sin(a)}" x2="${50 + r2 * Math.cos(a)}" y2="${50 + r2 * Math.sin(a)}"/>`;
  }).join('');

const star = (cx: number, cy: number, r: number, pts = 5, inner = 0.42) =>
  Array.from({ length: pts * 2 }, (_, i) => {
    const a = (i * Math.PI) / pts - Math.PI / 2;
    const rr = i % 2 ? r * inner : r;
    return `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`;
  }).join(' ');

const EMBLEM: Record<string, string> = {
  wands: `<g ${G}><path d="M44 88 L58 14"/><path d="M58 14c6 2 8 8 6 12M53 36c-6-1-10 3-10 8M55 28c6 0 9 4 9 9M50 55c-6 0-9 4-9 9"/><circle cx="58" cy="13" r="2.5" fill="currentColor"/></g>`,
  cups: `<g ${G}><path d="M28 22h44c0 22-9 34-22 34S28 44 28 22z"/><path d="M50 56v20M36 86h28M40 80h20"/><path d="M33 30h34" opacity=".6"/></g>`,
  swords: `<g ${G}><path d="M50 8v62"/><path d="M50 8l-5 10v52M50 8l5 10v52" opacity=".55"/><path d="M34 70h32M50 70v16"/><circle cx="50" cy="90" r="3.5"/></g>`,
  pentacles: `<g ${G}><circle cx="50" cy="50" r="34"/><circle cx="50" cy="50" r="28" opacity=".5"/><polygon points="${star(50, 51, 26, 5, 0.38)}"/></g>`,
  sun: `<g ${G}><circle cx="50" cy="50" r="16"/>${rays(16, 22, 34)}</g>`,
  moon: `<g ${G}><path d="M60 18a32 32 0 1 0 0 64a26 26 0 1 1 0-64z"/><circle cx="72" cy="30" r="1.8" fill="currentColor"/><circle cx="78" cy="58" r="1.4" fill="currentColor"/></g>`,
  star: `<g ${G}><polygon points="${star(50, 50, 32, 8, 0.45)}"/><polygon points="${star(50, 50, 12, 8, 0.5)}" opacity=".6"/></g>`,
  major: `<g ${G}><circle cx="50" cy="50" r="30"/><polygon points="${star(50, 50, 24, 7, 0.5)}" opacity=".7"/><circle cx="50" cy="50" r="7"/>${rays(28, 33, 40)}</g>`,
};

function emblem(card: TarotCard): string {
  if (card.suit) return EMBLEM[card.suit];
  if (card.name === 'The Sun') return EMBLEM.sun;
  if (card.name === 'The Moon') return EMBLEM.moon;
  if (card.name === 'The Star') return EMBLEM.star;
  return EMBLEM.major;
}

export function cardLabel(card: TarotCard): string {
  if (card.arcana === 'major') return ROMAN[card.number];
  return card.number > 10 ? COURT[card.number - 11] : card.number === 1 ? 'Ace' : ROMAN[card.number];
}

export function cardFront(card: TarotCard): string {
  const tone = card.suit ?? 'major';
  return `<div class="face front t-${tone}">
    <span class="num">${cardLabel(card)}</span>
    <svg class="emb" viewBox="0 0 100 100" aria-hidden="true">${emblem(card)}</svg>
    <span class="nm">${card.name}</span>
  </div>`;
}

export const CARD_BACK = `<div class="face back"><svg viewBox="0 0 100 160" aria-hidden="true" preserveAspectRatio="none">
  <defs><pattern id="lat" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
    <path d="M0 6h12M6 0v12" stroke="currentColor" stroke-width=".6" opacity=".35"/></pattern></defs>
  <rect x="7" y="7" width="86" height="146" rx="5" fill="url(#lat)" stroke="currentColor" stroke-width="1"/>
  <rect x="11" y="11" width="78" height="138" rx="3" fill="none" stroke="currentColor" stroke-width=".5"/>
  <g transform="translate(0 30)" fill="none" stroke="currentColor" stroke-width="1.4">
    <circle cx="50" cy="50" r="20" fill="#3a0f1c"/><polygon points="${star(50, 50, 14, 8, 0.45)}"/>
  </g></svg></div>`;
