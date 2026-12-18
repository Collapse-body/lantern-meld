import { SUITS } from './config.js';

function getSuitIds() {
  return SUITS.map((s) => (typeof s === 'string' ? s : s.id));
}

export function mulberry32(seed) {
  let a = (seed >>> 0);
  return function rng() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildDeck() {
  const deck = [];
  const suitIds = getSuitIds();

  for (const suit of suitIds) {
    for (let rank = 1; rank <= 9; rank++) {
      deck.push({
        id: `${suit}-number-${rank}`,
        suit,
        rank,
        kind: 'number',
      });
    }
    deck.push({ id: `${suit}-skip-10`, suit, rank: 10, kind: 'skip' });
    deck.push({ id: `${suit}-draw2-11`, suit, rank: 11, kind: 'draw2' });
    deck.push({ id: `${suit}-echo-12`, suit, rank: 12, kind: 'echo' });
  }

  for (let i = 1; i <= 4; i++) {
    deck.push({
      id: `wild-${i}`,
      suit: 'wild',
      rank: 0,
      kind: 'wild',
    });
  }

  return deck;
}

export function shuffle(deck, rng = Math.random) {
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }
  return deck;
}

export function cardValue(card) {
  if (!card) return 0;
  switch (card.kind) {
    case 'number':
      return card.rank;
    case 'skip':
    case 'echo':
      return 15;
    case 'draw2':
      return 20;
    case 'wild':
      return 25;
    default:
      return 0;
  }
}

export function isPlayable(card, top, activeSuit) {
  if (!card) return false;
  if (card.kind === 'wild') return true;
  if (card.suit === activeSuit) return true;
  if (!top) return false;
  if (card.kind === 'number' && top.kind === 'number' && card.rank === top.rank) {
    return true;
  }
  if (card.kind !== 'number' && card.kind === top.kind) {
    return true;
  }
  return false;
}

export function playableIndexes(hand, top, activeSuit) {
  const indexes = [];
  if (!Array.isArray(hand)) return indexes;
  for (let i = 0; i < hand.length; i++) {
    if (isPlayable(hand[i], top, activeSuit)) {
      indexes.push(i);
    }
  }
  return indexes;
}

function pickBestSuit(hand, fallbackSuit) {
  const suitIds = getSuitIds();
  const counts = new Map();
  for (const id of suitIds) {
    counts.set(id, 0);
  }

  for (const card of hand) {
    if (card && card.kind !== 'wild' && counts.has(card.suit)) {
      counts.set(card.suit, counts.get(card.suit) + 1);
    }
  }

  let bestSuit = suitIds[0] ?? fallbackSuit;
  let bestCount = -1;
  for (const [id, count] of counts.entries()) {
    if (count > bestCount) {
      bestCount = count;
      bestSuit = id;
    }
  }
  return bestSuit;
}

export function chooseAiMove(hand, top, activeSuit, skill = 0.5, rng = Math.random) {
  const playable = playableIndexes(hand, top, activeSuit);
  if (playable.length === 0) {
    return { index: -1 };
  }

  const clampedSkill = Math.max(0, Math.min(1, Number.isFinite(skill) ? skill : 0.5));
  let chosenIndex;

  if (rng() < 1 - clampedSkill) {
    chosenIndex = playable[Math.floor(rng() * playable.length)];
  } else {
    const nonWild = playable.filter((i) => hand[i].kind !== 'wild');
    if (nonWild.length > 0) {
      chosenIndex = nonWild[0];
      let bestVal = cardValue(hand[chosenIndex]);
      for (let k = 1; k < nonWild.length; k++) {
        const idx = nonWild[k];
        const val = cardValue(hand[idx]);
        if (val > bestVal) {
          bestVal = val;
          chosenIndex = idx;
        }
      }
    } else {
      chosenIndex = playable[0];
    }
  }

  const card = hand[chosenIndex];
  const suit = card.kind === 'wild' ? pickBestSuit(hand, activeSuit) : card.suit;

  return { index: chosenIndex, suit };
}
