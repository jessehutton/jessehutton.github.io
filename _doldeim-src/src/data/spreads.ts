import type { Spread, SpreadPosition } from './types';

// [name, meaning, x, y, weight?, rotate?]
type P = [string, string, number, number, number?, number?];

const pos = (list: P[]): SpreadPosition[] =>
  list.map(([name, meaning, x, y, weight = 1, rotate], index) => ({
    index, name, meaning, weight, layout: rotate ? { x, y, rotate } : { x, y },
  }));

const row = (items: [string, string, number?][]): P[] =>
  items.map(([n, m, w], i) => [n, m, i, 0, w ?? 1]);

// Astrological wheel: house 1 at nine o'clock, running counter-clockwise.
const HOUSES: [string, string][] = [
  ['Self', 'Who you are and how you come across this year'],
  ['Money and values', 'Income, possessions and what you value'],
  ['Communication', 'Learning, siblings, short trips and everyday talk'],
  ['Home and family', 'Your roots, home life and private world'],
  ['Creativity and romance', 'Pleasure, play, romance and self-expression'],
  ['Health and work', 'Daily routines, wellbeing and your job'],
  ['Partnerships', 'Close partners, contracts and one-to-one bonds'],
  ['Shared resources and change', 'Joint money, intimacy and transformation'],
  ['Beliefs and travel', 'Big ideas, study, faith and long journeys'],
  ['Career', 'Ambition, reputation and public life'],
  ['Friends and hopes', 'Friends, communities and wishes for the future'],
  ['The subconscious', 'Hidden matters, rest and what you keep to yourself'],
];
const wheel: P[] = HOUSES.map(([n, m], i) => {
  const a = (i * Math.PI) / 6;
  return [n, m, +(2.7 - 2.7 * Math.cos(a)).toFixed(2), +(2.3 + 2.3 * Math.sin(a)).toFixed(2)];
});

export const SPREADS: Spread[] = [
  {
    id: 'card-of-the-day', name: 'Card of the Day', category: 'quick', cardCount: 1,
    description: 'One card for daily guidance or a quick pull.',
    positions: pos([['Theme of the day', 'The energy to work with today', 0, 0, 2]]),
  },
  {
    id: 'yes-no', name: 'Yes / No', category: 'quick', cardCount: 1,
    description: 'A direct answer to a direct question.',
    positions: pos([['Answer', 'Upright leans yes, reversed leans no, and some cards are fixed', 0, 0, 2]]),
  },
  {
    id: 'yes-no-3', name: 'Yes / No (three cards)', category: 'quick', cardCount: 3, hidden: true,
    description: 'Three cards; the majority answer wins and a split means maybe.',
    positions: pos(row([
      ['First answer card', 'Counts toward yes, no or maybe'],
      ['Second answer card', 'Counts toward yes, no or maybe'],
      ['Third answer card', 'Counts toward yes, no or maybe'],
    ])),
  },
  {
    id: 'past-present-future', name: 'Past, Present, Future', category: 'general', cardCount: 3,
    description: 'A quick overview of how a situation is unfolding.',
    positions: pos(row([
      ['Past', 'Influences that led here'],
      ['Present', 'Where things stand now'],
      ['Future', 'Where things are heading', 2],
    ])),
  },
  {
    id: 'situation-action-outcome', name: 'Situation, Action, Outcome', category: 'decision', cardCount: 3,
    description: 'For a decision or a problem you want to move on.',
    positions: pos(row([
      ['Situation', 'What you are dealing with'],
      ['Action to take', 'The step the cards suggest', 2],
      ['Likely outcome', 'Where that action leads', 2],
    ])),
  },
  {
    id: 'mind-body-spirit', name: 'Mind, Body, Spirit', category: 'growth', cardCount: 3,
    description: 'A self-check on how you are doing, inside and out.',
    positions: pos(row([
      ['Mind', 'Your thoughts and mental state'],
      ['Body', 'Your physical energy and needs'],
      ['Spirit', 'Your sense of meaning and inner life'],
    ])),
  },
  {
    id: 'you-them-relationship', name: 'You, Them, Relationship', category: 'love', cardCount: 3,
    description: 'Love and relationships, seen from both sides.',
    positions: pos(row([
      ['You', 'What you bring and feel'],
      ['The other person', 'What they bring and feel'],
      ['The relationship', 'The bond between you', 2],
    ])),
  },
  {
    id: 'strengths-challenges-advice', name: 'Strengths, Challenges, Advice', category: 'growth', cardCount: 3,
    description: 'Personal growth: what helps, what blocks, what to do.',
    positions: pos(row([
      ['Strength', 'What is working for you'],
      ['Challenge', 'What is in your way'],
      ['Advice', 'How to move forward', 2],
    ])),
  },
  {
    id: 'two-paths', name: 'Two Paths', category: 'decision', cardCount: 5,
    description: 'Choosing between two options, and where each one leads.',
    positions: pos([
      ['The current situation', 'Where you stand as you choose', 1, 1.15],
      ['Option A', 'The nature of the first path', 0, 1],
      ['Outcome of A', 'Where the first path leads', 0, 0, 2],
      ['Option B', 'The nature of the second path', 2, 1],
      ['Outcome of B', 'Where the second path leads', 2, 0, 2],
    ]),
  },
  {
    id: 'five-card-cross', name: 'Five-Card Cross', category: 'general', cardCount: 5,
    description: 'A deeper look at one issue from every side.',
    positions: pos([
      ['Present', 'The heart of the matter now', 1, 1],
      ['Past influences', 'What shaped the situation', 0, 1],
      ['Future', 'What is coming next', 2, 1],
      ['Root cause', 'What lies beneath it all', 1, 2],
      ['Potential', 'The best that can come of it', 1, 0, 2],
    ]),
  },
  {
    id: 'horseshoe', name: 'Horseshoe', category: 'general', cardCount: 7,
    description: 'A detailed general reading laid out in an arc.',
    positions: pos([
      ['Past', 'What led here', 0, 0],
      ['Present', 'Where you are now', 1, 0.7],
      ['Hidden influences', 'What you may not see', 2, 1.3],
      ['Obstacles', 'What stands in the way', 3, 1.55],
      ['External influences', 'Other people and outside forces', 4, 1.3],
      ['Advice', 'The best approach', 5, 0.7, 2],
      ['Likely outcome', 'Where this is heading', 6, 0, 2],
    ]),
  },
  {
    id: 'celtic-cross', name: 'Celtic Cross', category: 'in-depth', cardCount: 10,
    description: 'The classic in-depth reading.',
    positions: pos([
      ['Present situation', 'The heart of the matter', 1, 1],
      ['Challenge', 'What crosses you right now', 1, 1, 1, 90],
      ['Foundation', 'The root beneath the situation', 1, 2.05],
      ['Recent past', 'What is just passing', -0.25, 1],
      ['Conscious goal', 'What you are aiming for', 1, -0.05],
      ['Near future', 'What comes next', 2.25, 1],
      ['Self', 'Your attitude and approach', 3.6, 2.45],
      ['Environment', 'Other people and your surroundings', 3.6, 1.45],
      ['Hopes and fears', 'What you wish for or dread', 3.6, 0.45],
      ['Outcome', 'Where it all leads', 3.6, -0.55, 2],
    ]),
  },
  {
    id: 'astrological-wheel', name: 'Astrological Wheel', category: 'in-depth', cardCount: 12,
    description: 'A year ahead, one card for each area of life.',
    positions: pos(wheel),
  },
];

export const SPREAD_BY_ID = new Map(SPREADS.map((s) => [s.id, s]));

export const CATEGORY_LABEL: Record<Spread['category'], string> = {
  quick: 'Quick', general: 'General', love: 'Love', decision: 'Decision', growth: 'Growth', 'in-depth': 'In depth',
};
