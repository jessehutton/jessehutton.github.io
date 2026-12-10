import { CARDS, CARD_BY_ID } from '../data/cards';
import { SPREAD_BY_ID } from '../data/spreads';
import type {
  DrawnCard, PositionResult, Reading, ReadingPayload, Spread, Suit, TarotCard, YesNo,
} from '../data/types';

/** A fresh 32-bit seed from the browser's crypto source. */
export function newSeed(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0];
}

/** mulberry32: small seeded PRNG so any reading can be replayed from its seed. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher-Yates shuffle of the full deck, then one card per position. */
export function drawReading(spread: Spread, reversalsEnabled: boolean, seed = newSeed(), question?: string): Reading {
  const rand = rng(seed);
  const deck = CARDS.map((c) => c.id);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const drawn: DrawnCard[] = spread.positions.map((p, i) => ({
    cardId: deck[i],
    positionIndex: p.index,
    reversed: reversalsEnabled && p.allowReversal !== false && rand() < 0.5,
  }));
  const reading: Reading = {
    spreadId: spread.id, question, seed, reversalsEnabled, drawn, observations: [],
    createdAt: new Date().toISOString(),
  };
  reading.observations = analyse(reading);
  return reading;
}

export function results(reading: Reading): PositionResult[] {
  const spread = SPREAD_BY_ID.get(reading.spreadId)!;
  return reading.drawn.map((d) => {
    const card = CARD_BY_ID.get(d.cardId)!;
    const p = spread.positions[d.positionIndex];
    const f = d.reversed ? card.reversed : card.upright;
    return {
      position: p.name, positionMeaning: p.meaning, card: card.name, cardId: card.id,
      orientation: d.reversed ? 'reversed' : 'upright', keywords: f.keywords, meaning: f.meaning, detail: f.detail, weight: p.weight,
    };
  });
}

/** Yes/No spreads: one card gives its leaning; three cards vote and a split is maybe. */
export function yesNoAnswer(reading: Reading): YesNo | undefined {
  if (!reading.spreadId.startsWith('yes-no')) return undefined;
  const votes = reading.drawn.map((d) => {
    const c = CARD_BY_ID.get(d.cardId)!;
    return (d.reversed ? c.reversed : c.upright).yesNo;
  });
  if (votes.length === 1) return votes[0];
  for (const v of ['yes', 'no', 'maybe'] as YesNo[]) if (votes.filter((x) => x === v).length >= 2) return v;
  return 'maybe';
}

const SUIT_THEME: Record<Suit, string> = {
  wands: 'action, ambition and career', cups: 'emotions and love',
  swords: 'conflict and thinking', pentacles: 'money, work and health',
};
const RANK_THEME = ['', 'new beginnings', 'balance and choice', 'growth and collaboration', 'stability and rest',
  'conflict and loss', 'harmony and recovery', 'assessment and perseverance', 'movement and mastery',
  'near completion and intensity', 'completion and the end of a cycle'];
const RANK_WORD = ['', 'Aces', 'Twos', 'Threes', 'Fours', 'Fives', 'Sixes', 'Sevens', 'Eights', 'Nines', 'Tens'];
const PAIRS: [string, string, string][] = [
  ['The Lovers', 'Two of Cups', 'The Lovers with the Two of Cups points to a strong romance.'],
  ['The Tower', 'Ten of Swords', 'The Tower with the Ten of Swords marks a hard but final ending.'],
  ['The Sun', 'Ten of Cups', 'The Sun with the Ten of Cups signals deep happiness.'],
  ['Death', 'Six of Swords', 'Death with the Six of Swords speaks of moving on after a big change.'],
];

/** Static combination rules from the research doc. Pure, so it is easy to test. */
export function analyse(reading: Reading): string[] {
  const spread = SPREAD_BY_ID.get(reading.spreadId)!;
  const cards = reading.drawn.map((d) => CARD_BY_ID.get(d.cardId)!) as TarotCard[];
  const n = cards.length;
  const out: string[] = [];
  if (n < 3) return out;

  const rev = reading.drawn.filter((d) => d.reversed).length;
  if (reading.reversalsEnabled) {
    if (rev === 0) out.push('No reversals: energy is flowing freely.');
    else if (rev > n / 2) out.push(`${rev} of ${n} cards are reversed: things are stuck or turned inward, and change may be meeting resistance.`);
  }

  const majors = cards.filter((c) => c.arcana === 'major');
  if ((n === 5 && majors.length >= 3) || majors.length / n > 0.4) {
    out.push(`${majors.length} of ${n} cards are Major Arcana: big life forces are at work and events feel significant.`);
  } else if (majors.length / n < 0.2) {
    out.push(majors.length ? 'Mostly Minor Arcana: day-to-day matters you can influence directly.' : 'No Major Arcana: these are day-to-day matters you can influence directly.');
  }

  const minors = cards.filter((c) => c.suit);
  const suitCount = (s: Suit) => minors.filter((c) => c.suit === s).length;
  const suits: Suit[] = ['wands', 'cups', 'swords', 'pentacles'];
  for (const s of suits) {
    if (suitCount(s) / n >= 0.4 && suitCount(s) >= 2) out.push(`${cap(s)} dominate (${suitCount(s)} of ${n}): the focus is ${SUIT_THEME[s]}.`);
  }
  if (n >= 5) {
    const missing = suits.filter((s) => suitCount(s) === 0);
    if (missing.length && missing.length < 4) out.push(`No ${missing.map(cap).join(' or ')}: ${missing.map((s) => SUIT_THEME[s]).join('; ')} ${missing.length > 1 ? 'are' : 'is'} not the focus, or ${missing.length > 1 ? 'are' : 'is'} being neglected.`);
  }
  const has = (s: Suit) => suitCount(s) > 0;
  if (has('wands') && has('swords')) out.push('Wands and Swords together: fire and air feed each other.');
  if (has('cups') && has('pentacles')) out.push('Cups and Pentacles together: water and earth support each other.');
  if (has('wands') && has('cups')) out.push('Wands and Cups together: fire and water pull against each other.');
  if (has('swords') && has('pentacles')) out.push('Swords and Pentacles together: air and earth create tension.');

  for (let r = 1; r <= 10; r++) {
    const k = minors.filter((c) => c.number === r).length;
    if (k >= 2) out.push(`${k} ${RANK_WORD[r]}: ${k >= 3 ? 'a strong signal of' : 'extra weight on'} ${RANK_THEME[r]}.`);
  }
  const courts = minors.filter((c) => c.number > 10).length;
  if (courts >= 3) out.push(`${courts} court cards: other people play a large role, or you are playing several roles.`);

  const pips = minors.filter((c) => c.number <= 10).map((c) => c.number);
  if (pips.length >= 3) {
    if (pips.every((v, i) => i === 0 || v > pips[i - 1])) out.push('Numbers rise across the spread: things are developing and gaining momentum.');
    if (pips.every((v, i) => i === 0 || v < pips[i - 1])) out.push('Numbers fall across the spread: the situation is winding down or resolving.');
  }

  const names = new Set(cards.map((c) => c.name));
  for (const [a, b, text] of PAIRS) if (names.has(a) && names.has(b)) out.push(text);

  const top = Math.max(...spread.positions.map((p) => p.weight));
  if (top > 1) {
    const key = reading.drawn.filter((d) => spread.positions[d.positionIndex].weight === top);
    const desc = key.map((d) => `${CARD_BY_ID.get(d.cardId)!.name}${d.reversed ? ' (reversed)' : ''} in ${spread.positions[d.positionIndex].name}`);
    out.push(`Carries the most weight: ${desc.join(' and ')}.`);
  }
  return out;
}

/** The exact shape the paid AI-synopsis flow will submit later. */
export function toPayload(reading: Reading): ReadingPayload {
  const spread = SPREAD_BY_ID.get(reading.spreadId)!;
  const yesNo = yesNoAnswer(reading);
  return {
    spread: { id: spread.id, name: spread.name, description: spread.description },
    ...(reading.question ? { question: reading.question } : {}),
    cards: results(reading),
    observations: reading.observations,
    ...(yesNo ? { yesNo } : {}),
    seed: reading.seed,
    createdAt: reading.createdAt,
  };
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
