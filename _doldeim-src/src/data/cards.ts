import type { TarotCard, Suit, Rank, Element, YesNo, CardFace } from './types';
import { MAJOR_DETAIL } from './details/major';
import { WANDS_DETAIL } from './details/wands';
import { CUPS_DETAIL } from './details/cups';
import { SWORDS_DETAIL } from './details/swords';
import { PENTACLES_DETAIL } from './details/pentacles';

const DETAIL: Record<string, [string, string]> = { ...MAJOR_DETAIL, ...WANDS_DETAIL, ...CUPS_DETAIL, ...SWORDS_DETAIL, ...PENTACLES_DETAIL };

// Rider-Waite-Smith meanings, from the project research doc.
// Row: [name, upright keywords, upright meaning, reversed keywords, reversed meaning]
type Row = [string, string, string, string, string];

const MAJOR: Row[] = [
  ['The Fool', 'beginnings, spontaneity, faith, freedom', 'A fresh start; step forward with an open heart and trust the journey.', 'recklessness, hesitation, naivety', 'Leaping without looking, or holding back from a start out of fear.'],
  ['The Magician', 'willpower, skill, manifestation, focus', 'You have every tool you need; act with intent and make it real.', 'manipulation, scattered energy, untapped talent', "Skills unused or misused; check for trickery, yours or another's."],
  ['The High Priestess', 'intuition, mystery, inner knowing', 'Look inward and trust your instincts; not everything is revealed yet.', 'secrets, disconnected intuition, surface thinking', 'Ignoring your inner voice, or hidden information coming to light.'],
  ['The Empress', 'abundance, nurturing, fertility, creativity', 'Growth, comfort and creative flow; care for yourself and others.', 'dependence, creative block, smothering', 'Neglecting self-care or over-giving; growth stalls.'],
  ['The Emperor', 'structure, authority, stability, leadership', 'Bring order and discipline; take charge with a steady hand.', 'rigidity, control issues, chaos', 'Too much control or too little; power used poorly.'],
  ['The Hierophant', 'tradition, institutions, guidance, belief', 'Follow proven paths, mentors or shared values.', 'rebellion, nonconformity, dogma', 'Question the rules; find your own way outside convention.'],
  ['The Lovers', 'love, union, alignment, choice', 'A meaningful bond or a choice that reflects your true values.', 'disharmony, imbalance, misalignment', 'Conflict in a relationship or a choice at odds with your values.'],
  ['The Chariot', 'determination, willpower, victory, control', 'Drive forward with focus; you win by staying in control.', 'lack of direction, aggression, obstacles', 'Pulled in different directions; momentum stalls.'],
  ['Strength', 'courage, patience, compassion, inner strength', 'Quiet strength and gentle persistence overcome the challenge.', 'self-doubt, weakness, raw emotion', 'Insecurity or losing your temper; rebuild confidence.'],
  ['The Hermit', 'introspection, solitude, inner guidance', 'Step back and reflect; answers come from within.', 'isolation, loneliness, withdrawal', 'Too much isolation, or avoiding needed reflection.'],
  ['Wheel of Fortune', 'cycles, fate, change, turning point', 'Luck turns; a new cycle begins that you can ride.', 'bad luck, resistance to change, setbacks', 'A downturn or fighting the inevitable; it will pass.'],
  ['Justice', 'fairness, truth, cause and effect, law', 'Fair outcomes and accountability; the truth will be weighed.', 'injustice, dishonesty, avoiding accountability', 'Unfair treatment or dodging responsibility.'],
  ['The Hanged Man', 'surrender, pause, new perspective', 'Pause and see things differently; letting go brings clarity.', 'stalling, resistance, indecision', 'Stuck in limbo; refusing to let go.'],
  ['Death', 'endings, transformation, transition', 'One chapter closes so another can open; rarely literal.', 'resisting change, stagnation, fear of endings', 'Clinging to what is over and delaying renewal.'],
  ['Temperance', 'balance, moderation, patience, harmony', 'Blend opposites and take the middle way; patience pays.', 'imbalance, excess, impatience', 'Overdoing it or rushing; restore balance.'],
  ['The Devil', 'attachment, temptation, materialism, shadow', 'Notice what binds you: habits, desire or unhealthy ties.', 'release, breaking free, reclaiming power', 'Chains loosen; you are ready to break a pattern.'],
  ['The Tower', 'sudden upheaval, revelation, collapse', 'A shake-up tears down false structures and clears the way.', 'avoiding disaster, fear of change, delayed upheaval', 'Change resisted or a crisis narrowly averted; deal with it now.'],
  ['The Star', 'hope, renewal, inspiration, serenity', 'Healing and hope after hard times; the future looks bright.', 'despair, lack of faith, disconnection', 'Discouragement; reconnect with what inspires you.'],
  ['The Moon', 'illusion, fear, the subconscious, uncertainty', 'Things are not as they seem; trust intuition through the fog.', 'clarity, released fear, truth revealed', 'Confusion lifts and hidden truths come out.'],
  ['The Sun', 'joy, success, vitality, positivity', 'Warmth, success and clear happiness; a strong yes.', 'temporary sadness, dimmed optimism, delays', 'Joy is muted or delayed but still within reach.'],
  ['Judgement', 'reflection, reckoning, awakening, renewal', 'A calling or moment of reckoning; rise to a new version of yourself.', 'self-doubt, ignoring the call, harsh self-judgement', 'Hesitating to answer an inner call, or being too hard on yourself.'],
  ['The World', 'completion, fulfilment, integration, travel', 'A cycle completes in success; celebrate and look ahead.', 'incompletion, delays, lack of closure', 'Loose ends remain; finish what you started.'],
];

// Rows in rank order: Ace..Ten, Page, Knight, Queen, King (name is built from rank + suit)
const MINOR: Record<Suit, [string, string, string, string][]> = {
  wands: [
    ['inspiration, new venture, spark', 'A burst of energy or a new passion project begins.', 'delays, lack of motivation', 'The spark fizzles or a start is postponed.'],
    ['planning, future vision, decisions', 'You are mapping out bigger plans; choose your direction.', 'fear of the unknown, poor planning', 'Playing it safe or stuck in planning.'],
    ['expansion, foresight, progress', 'Plans are underway and opportunities are opening up.', 'obstacles, delays, frustration', 'Progress slower than hoped; rethink the route.'],
    ['celebration, homecoming, harmony', 'A happy milestone; a time to celebrate with others.', 'instability, transition, cancelled plans', 'Celebrations disrupted or a home in flux.'],
    ['competition, conflict, rivalry', 'Clashing egos or healthy competition; stand your ground.', 'avoiding conflict, resolution', 'Tension eases, or conflict is avoided rather than solved.'],
    ['victory, recognition, success', 'Public success and well-earned praise.', 'ego, fall from grace, no recognition', 'Success goes unnoticed, or pride gets in the way.'],
    ['defence, perseverance, standing firm', 'Hold your position against challenge.', 'giving up, overwhelm', 'Worn down; pick your battles.'],
    ['speed, movement, swift news', 'Things move fast; news and momentum arrive.', 'delays, frustration, slowing down', 'Plans stall or communication breaks down.'],
    ['resilience, persistence, last stand', 'Tired but nearly there; keep going.', 'exhaustion, defensiveness, paranoia', 'Running on empty; rest or ask for help.'],
    ['burden, responsibility, overload', 'Carrying too much; delegate or drop what is not yours.', 'release, delegating, collapse', 'Finally putting the load down, or breaking under it.'],
    ['enthusiasm, exploration, exciting news', 'A curious, eager start or an exciting message.', 'hasty, lacking direction', 'Ideas without follow-through.'],
    ['adventure, passion, impulsiveness', 'Bold action and adventure; chase what excites you.', 'recklessness, haste, scattered energy', 'Rushing in and burning out.'],
    ['confidence, warmth, determination', 'Charismatic, self-assured energy; shine.', 'jealousy, insecurity, demanding', 'Confidence dips or turns controlling.'],
    ['vision, leadership, entrepreneurship', 'A natural leader with a big vision; take the lead.', 'impulsive, overbearing, unrealistic', 'Leadership turns domineering or rash.'],
  ],
  cups: [
    ['new love, compassion, emotional renewal', 'An open heart; new love or deep feeling begins.', 'blocked emotions, emptiness', 'Feelings held back or a love not yet ready.'],
    ['partnership, attraction, mutual respect', 'A meaningful connection between two people.', 'imbalance, breakup, miscommunication', 'A rift or uneven give-and-take.'],
    ['friendship, celebration, community', 'Joyful time with friends; shared happiness.', 'overindulgence, gossip, isolation', 'Too much partying, or feeling left out.'],
    ['apathy, contemplation, missed chances', 'Bored or withdrawn; an offer may be overlooked.', 'renewed interest, acceptance', 'Waking up and reaching for new possibilities.'],
    ['grief, regret, disappointment', 'Focused on what was lost; something still remains.', 'acceptance, moving on, forgiveness', 'Healing begins; turning toward what is left.'],
    ['nostalgia, childhood, innocence', 'Fond memories or a reunion with the past.', 'stuck in the past, unrealistic memories', 'Living in the past; time to look forward.'],
    ['choices, fantasy, illusion', 'Many options, some only daydreams; choose wisely.', 'clarity, focus, decision made', 'Illusions fade and a real choice appears.'],
    ['walking away, seeking more, disillusion', 'Leaving something that no longer fulfils you.', 'fear of change, aimless drifting', 'Staying put out of fear, or leaving without purpose.'],
    ['contentment, wishes fulfilled, satisfaction', 'The "wish card": what you want comes true.', 'dissatisfaction, smugness, materialism', 'Wishes fall flat or happiness feels hollow.'],
    ['harmony, family, lasting happiness', 'Emotional fulfilment and a loving home.', 'broken family, misaligned values', 'Family tension or a picture-perfect life that is not real.'],
    ['creativity, intuition, emotional message', 'A sweet message, crush or creative idea.', 'emotional immaturity, blocked creativity', 'Moodiness or an idea that will not flow.'],
    ['romance, charm, following the heart', 'A romantic offer or idealistic quest.', 'moodiness, unrealistic, jealousy', 'All charm and no follow-through.'],
    ['compassion, emotional security, intuition', 'Caring, empathetic and emotionally wise.', 'martyrdom, insecurity, co-dependence', 'Giving too much or overwhelmed by feeling.'],
    ['emotional balance, diplomacy, calm', 'Calm, wise control of feelings; steady support.', 'manipulation, moodiness, coldness', 'Emotions suppressed or used to control.'],
  ],
  swords: [
    ['clarity, breakthrough, truth', 'A moment of clear thinking or a new idea cuts through confusion.', 'confusion, misinformation, clouded judgement', 'Muddled thinking; get the facts first.'],
    ['indecision, stalemate, avoidance', 'A choice you are avoiding; remove the blindfold.', 'overload, confusion, lesser of two evils', 'Too much information or a forced choice.'],
    ['heartbreak, grief, painful truth', 'Emotional pain or a hard truth that hurts.', 'recovery, forgiveness, releasing pain', 'Healing from hurt and letting it go.'],
    ['rest, recovery, contemplation', 'Pause and recharge before the next step.', 'restlessness, burnout', 'Pushing on without rest.'],
    ['conflict, hollow victory, tension', 'Winning at any cost may cost you more.', 'reconciliation, making amends', 'Ready to end the fight and make peace.'],
    ['transition, moving on, calmer waters', 'Leaving trouble behind for something better.', 'unfinished business, resistance', 'Struggling to move on or carrying baggage.'],
    ['deception, strategy, getting away with it', "Sneaky behaviour, yours or someone else's, or acting alone.", 'confession, conscience, getting caught', 'Secrets come out or a change of heart.'],
    ['restriction, self-imposed limits, feeling trapped', 'You feel stuck, but the bindings are looser than they seem.', 'freedom, new perspective, release', 'Breaking free of limiting thoughts.'],
    ['anxiety, worry, sleepless nights', 'Fear and overthinking; it is worse in your head.', 'hope, reaching out, despair easing', 'The worst of the worry passes.'],
    ['painful ending, rock bottom, betrayal', 'A hard ending; the only way now is up.', 'recovery, regeneration, resisting the end', 'Surviving the worst and starting to rebuild.'],
    ['curiosity, new ideas, vigilance', 'Eager to learn and quick to speak.', 'gossip, hasty words, all talk', 'Talk without substance, or words that wound.'],
    ['ambition, fast action, determination', 'Charging ahead to make things happen.', 'rash, unfocused, aggressive', 'Acting without thinking it through.'],
    ['clarity, independence, honest communication', 'Clear-eyed, direct and fair.', 'coldness, bitterness, harshness', 'Cutting words or closed-off emotions.'],
    ['intellect, authority, truth', 'Logic and principled judgement lead.', 'manipulation, tyranny, misused power', 'Intellect used to dominate or deceive.'],
  ],
  pentacles: [
    ['opportunity, prosperity, new venture', 'A new financial, job or health opportunity appears.', 'missed chance, poor planning', 'An opportunity slips by or is not grounded.'],
    ['balance, adaptability, juggling', 'Keeping many things in motion; stay flexible.', 'overwhelm, disorganisation', 'Too many balls in the air.'],
    ['teamwork, skill, collaboration', 'Good work recognised through cooperation.', 'poor teamwork, misalignment', 'Lack of cooperation or shoddy effort.'],
    ['security, saving, control', 'Holding on to what you have, perhaps too tightly.', 'greed, overspending, letting go', 'Loosening a tight grip, or reckless spending.'],
    ['hardship, loss, isolation', 'Money or health worries; help is closer than it seems.', 'recovery, improvement, help arrives', 'Hard times ease.'],
    ['generosity, charity, giving and receiving', 'Sharing resources fairly; help flows both ways.', 'strings attached, debt, one-sided charity', 'Giving with conditions or unequal exchange.'],
    ['patience, investment, long-term view', 'Your effort is growing; assess and keep tending.', 'impatience, poor returns', 'Effort without reward; change approach.'],
    ['diligence, craftsmanship, mastery', 'Focused practice and skill-building pay off.', 'perfectionism, lack of focus', 'Cutting corners or stuck in detail.'],
    ['abundance, independence, luxury', 'Self-made comfort and enjoying the rewards.', 'over-investment in work, setbacks', 'Independence shaken or overworking.'],
    ['wealth, legacy, family, long-term success', 'Lasting security and family prosperity.', 'financial failure, family disputes', 'Money trouble or inheritance conflict.'],
    ['ambition, study, new opportunity', 'A practical new start or a chance to learn.', 'procrastination, lack of progress', 'Plans that never get off the ground.'],
    ['hard work, routine, reliability', 'Slow, steady and dependable progress.', 'boredom, stagnation, laziness', 'Stuck in a rut.'],
    ['nurturing, practical, comfort', 'Practical care and a well-run home and life.', 'imbalance, smothering, self-neglect', 'Spread too thin between work and home.'],
    ['wealth, security, discipline', 'Abundance through steady leadership.', 'greed, stubbornness, materialism', 'Obsessed with money or status.'],
  ],
};

const RANKS: Rank[] = ['ace', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'page', 'knight', 'queen', 'king'];
export const SUIT_ELEMENT: Record<Suit, Element> = { wands: 'fire', cups: 'water', swords: 'air', pentacles: 'earth' };

// Yes/No overrides from the research doc; everything else: upright yes, reversed no.
const ALWAYS_YES = ['The Sun', 'The Star', 'The World', 'Ace of Cups', 'Nine of Cups', 'Ten of Cups', 'Six of Wands'];
const ALWAYS_NO = ['The Tower', 'Three of Swords', 'Ten of Swords', 'Nine of Swords', 'Five of Pentacles'];
const MAYBE = ['The High Priestess', 'The Hanged Man', 'The Moon', 'Two of Swords', 'Wheel of Fortune', 'Seven of Cups', 'Four of Swords'];

function yesNoFor(name: string, reversed: boolean): YesNo {
  if (ALWAYS_YES.includes(name)) return 'yes';
  if (ALWAYS_NO.includes(name)) return 'no';
  if (MAYBE.includes(name)) return 'maybe';
  return reversed ? 'no' : 'yes';
}

const kw = (s: string) => s.split(',').map((k) => k.trim());
const face = (id: string, name: string, k: string, meaning: string, reversed: boolean): CardFace => ({
  keywords: kw(k), meaning, detail: DETAIL[id][reversed ? 1 : 0], yesNo: yesNoFor(name, reversed),
});
const slug = (s: string) => s.toLowerCase().replace(/^the /, '').replace(/[^a-z]+/g, '-');
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export const CARDS: TarotCard[] = [
  ...MAJOR.map(([name, uk, um, rk, rm], i): TarotCard => {
    const id = `major-${String(i).padStart(2, '0')}-${slug(name)}`;
    return {
      id, name, arcana: 'major', number: i, image: `/tarot/${id}.webp`,
      upright: face(id, name, uk, um, false), reversed: face(id, name, rk, rm, true),
    };
  }),
  ...(Object.keys(MINOR) as Suit[]).flatMap((suit) =>
    MINOR[suit].map(([uk, um, rk, rm], i): TarotCard => {
      const rank = RANKS[i];
      const name = `${cap(rank)} of ${cap(suit)}`;
      const id = `${suit}-${String(i + 1).padStart(2, '0')}`;
      return {
        id, name, arcana: 'minor', number: i + 1, suit, rank, element: SUIT_ELEMENT[suit],
        image: `/tarot/${id}.webp`,
        upright: face(id, name, uk, um, false), reversed: face(id, name, rk, rm, true),
      };
    }),
  ),
];

export const CARD_BY_ID = new Map(CARDS.map((c) => [c.id, c]));
