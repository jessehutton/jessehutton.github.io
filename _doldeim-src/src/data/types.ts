// Shared data model. Mirrors the research doc so later features
// (paid AI synopsis, Twitch login) can reuse the same shapes.

export type Arcana = 'major' | 'minor';
export type Suit = 'wands' | 'cups' | 'swords' | 'pentacles';
export type Element = 'fire' | 'water' | 'air' | 'earth';
export type Rank =
  | 'ace' | 'two' | 'three' | 'four' | 'five' | 'six' | 'seven'
  | 'eight' | 'nine' | 'ten' | 'page' | 'knight' | 'queen' | 'king';
export type YesNo = 'yes' | 'no' | 'maybe';

export interface CardFace {
  keywords: string[];
  meaning: string;      // one-line summary
  detail: string;       // 500-1000 character reading
  yesNo: YesNo;
}

export interface TarotCard {
  id: string;            // 'major-00-fool', 'cups-09'
  name: string;
  arcana: Arcana;
  number: number;        // 0-21 for Majors, 1-14 for Minors (Page = 11 ... King = 14)
  suit?: Suit;
  rank?: Rank;
  element?: Element;
  image: string;         // reserved for real card art later
  upright: CardFace;
  reversed: CardFace;
}

export type SpreadCategory = 'quick' | 'general' | 'love' | 'decision' | 'growth' | 'in-depth';

export interface SpreadPosition {
  index: number;
  name: string;
  meaning: string;
  weight: number;        // 1 normal, 2 for outcome or advice
  allowReversal?: boolean;
  layout: { x: number; y: number; rotate?: number };
}

export interface Spread {
  id: string;
  name: string;
  description: string;
  cardCount: number;
  category: SpreadCategory;
  positions: SpreadPosition[];
  hidden?: boolean;      // variants reached through an option, not the picker
}

export interface DrawnCard {
  cardId: string;
  positionIndex: number;
  reversed: boolean;
}

export interface Reading {
  spreadId: string;
  question?: string;     // filled in by the future paid flow
  seed: number;          // replays the exact draw
  reversalsEnabled: boolean;
  drawn: DrawnCard[];
  observations: string[];
  createdAt: string;
}

/** The static result for one position, ready to show or to send to the AI. */
export interface PositionResult {
  position: string;
  positionMeaning: string;
  card: string;
  cardId: string;
  orientation: 'upright' | 'reversed';
  keywords: string[];
  meaning: string;
  detail: string;
  weight: number;
}

/** What the paid flow will submit: static results plus the user's question. */
export interface ReadingPayload {
  spread: { id: string; name: string; description: string };
  question?: string;
  cards: PositionResult[];
  observations: string[];
  yesNo?: YesNo;
  seed: number;
  createdAt: string;
}
