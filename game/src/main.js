import { W, H, SUITS, LEVELS } from './config.js';
import { mulberry32, buildDeck, shuffle, cardValue, isPlayable, playableIndexes, chooseAiMove } from './deck.js';
import { drawScene, layout } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

let state;
let ui = { hover: -1, focus: 0, hint: -1, time: 0 };
let rng = mulberry32(7);
let audioCtx = null;
let aiTimer = null;
let roundTimer = null;

const SPECIALS = new Set(['wild', 'skip', 'draw2', 'echo']);

function cardKind(card) {
  if (!card) return '';
  if (card.wild) return 'wild';
  for (const v of [card.kind, card.type, card.rank, card.action, card.value, card.suit]) {
    if (SPECIALS.has(v)) return v;
  }
  return 'num';
}

function suitKeys() {
  return Array.isArray(SUITS)
    ? SUITS.map((s) => (typeof s === 'string' ? s : s.id || s.key || s.name))
    : Object.keys(SUITS);
}

function bestSuit(hand) {
  const keys = suitKeys();
  const counts = Object.fromEntries(keys.map((k) => [k, 0]));
  for (const c of hand) {
    if (c && counts[c.suit] !== undefined) counts[c.suit] += 1;
  }
  let pick = keys[0] || 'ember';
  let best = -1;
  for (const k of keys) {
    if (counts[k] > best) {
      best = counts[k];
      pick = k;
    }
  }
  return pick;
}

function clearTimers() {
  if (aiTimer) { clearTimeout(aiTimer); aiTimer = null; }
  if (roundTimer) { clearTimeout(roundTimer); roundTimer = null; }
}

function scheduleAi() {
  if (aiTimer) clearTimeout(aiTimer);
  aiTimer = setTimeout(aiTurn, 650);
}

function newState(level = 0) {
  return {
    screen: 'title',
    level,
    player: [],
    ai: [],
    deck: [],
    discard: [],
    activeSuit: 'ember',
    turn: 'player',
    message: '',
    combo: 0,
    bestCombo: 0,
    scores: { player: 0, ai: 0 },
    round: 1,
    winner: null,
    pendingWild: false,
    pendingIndex: -1,
    drewThisTurn: false,
    lastCall: false,
    calledBonus: false,
    log: [],
    muted: false,
    seed: 7,
  };
}

function top() {
  return state.discard[state.discard.length - 1] || null;
}

function say(msg) {
  if (!state) return;
  state.message = msg;
  if (statusEl) statusEl.textContent = msg;
  state.log.unshift(msg);
  if (state.log.length > 6) state.log.length = 6;
}

function tone(freq, dur = 0.08, type = 'triangle', delay = 0) {
  if (state && state.muted) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const t = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.11, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch (_) {}
}

function sfx(name) {
  if (state && state.muted) return;
  const seq = {
    play: [[440, 0.07, 'triangle', 0], [587, 0.08, 'triangle', 0.05]],
    draw: [[310, 0.06, 'sine', 0], [260, 0.07, 'sine', 0.05]],
    skip: [[520, 0.07, 'square', 0], [390, 0.09, 'square', 0.06]],
    wild: [[392, 0.07, 'sine', 0], [523, 0.07, 'sine', 0.06], [659, 0.11, 'triangle', 0.12]],
    win: [[523, 0.09, 'triangle', 0], [659, 0.09, 'triangle', 0.08], [784, 0.11, 'triangle', 0.16], [1046, 0.22, 'sine', 0.26]],
  }[name];
  if (seq) seq.forEach((a) => tone(...a));
}

function drawCards(who, n = 1) {
  const hand = state[who];
  for (let i = 0; i < n; i++) {
    if (state.deck.length === 0) {
      if (state.discard.length <= 1) break;
      const keep = state.discard.pop();
      state.deck = shuffle(state.discard, rng);
      state.discard = [keep];
    }
    const card = state.deck.pop();
    if (card) hand.push(card);
  }
}

function startRound() {
  clearTimers();
  const cfg = LEVELS[state.level] || LEVELS[0];
  rng = mulberry32((state.seed || 7) + state.round * 101 + state.level * 17);
  state.deck = shuffle(buildDeck(), rng);
  state.player = [];
  state.ai = [];
  state.discard = [];
  drawCards('player', 7);
  drawCards('ai', cfg.handSize || 7);

  let first = null;
  for (let tries = 0; tries < 60 && state.deck.length; tries++) {
    const c = state.deck.pop();
    if (cardKind(c) !== 'wild') {
      first = c;
      break;
    }
    state.deck.unshift(c);
    state.deck = shuffle(state.deck, rng);
  }
  if (!first && state.deck.length) first = state.deck.pop();
  if (first) state.discard.push(first);

  state.activeSuit = (first && first.suit && first.suit !== 'wild') ? first.suit : (suitKeys()[0] || 'ember');
  state.turn = 'player';
  state.combo = 0;
  state.bestCombo = 0;
  state.lastCall = false;
  state.calledBonus = false;
  state.pendingWild = false;
  state.pendingIndex = -1;
  state.drewThisTurn = false;
  state.screen = 'play';
  state.log = [];
  ui.hover = -1;
  ui.focus = 0;
  ui.hint = -1;
  say(`Round ${state.round} begins — match ${state.activeSuit} or value.`);
}

function checkLastCallPenalty() {
  if (state.player.length === 1 && !state.lastCall) {
    drawCards('player', 2);
    state.lastCall = false;
    sfx('skip');
    say('Forgot Last Lantern call! Penalty: draw 2.');
  }
}

function switchTurn(next, prev) {
  state.turn = next;
  state.drewThisTurn = false;
  ui.hint = -1;
  if (next === 'ai') {
    scheduleAi();
  } else if (prev === 'ai') {
    checkLastCallPenalty();
  }
}

function playCard(who, index, chosenSuit) {
  if (!state || state.screen !== 'play' || state.turn !== who) return false;
  if (state.pendingWild && !(who === 'player' && chosenSuit)) return false;

  const hand = state[who];
  const card = hand[index];
  if (!card || !isPlayable(card, top(), state.activeSuit)) return false;

  const kind = cardKind(card);
  if (who === 'player' && kind === 'wild' && !chosenSuit) {
    state.pendingWild = true;
    state.pendingIndex = index;
    ui.hint = -1;
    say('Wild lantern! Choose a suit.');
    return true;
  }

  hand.splice(index, 1);
  state.discard.push(card);
  state.activeSuit = kind === 'wild' ? (chosenSuit || bestSuit(hand)) : card.suit;
  state.pendingWild = false;
  state.pendingIndex = -1;
  state.drewThisTurn = false;
  ui.hint = -1;

  if (who === 'player') {
    state.combo += 1;
    if (state.combo > state.bestCombo) state.bestCombo = state.combo;
    if (hand.length > 1) state.lastCall = false;
  }

  sfx(kind === 'wild' ? 'wild' : (kind === 'skip' || kind === 'draw2' || kind === 'echo') ? 'skip' : 'play');

  if (hand.length === 0) {
    endRound(who);
    return true;
  }

  const opp = who === 'player' ? 'ai' : 'player';
  const actor = who === 'player' ? 'You' : 'AI';
  if (kind === 'draw2') {
    drawCards(opp, 2);
    if (opp === 'player' && state.player.length > 1) state.lastCall = false;
    say(`${actor} played Draw +2! ${actor} goes again.`);
    if (who === 'ai') scheduleAi();
  } else if (kind === 'skip') {
    say(`${actor} played Skip! ${actor} goes again.`);
    if (who === 'ai') scheduleAi();
  } else if (kind === 'echo') {
    say(`${actor} played Echo! Extra turn.`);
    if (who === 'ai') scheduleAi();
  } else {
    if (kind === 'wild') say(`${actor} shifted lantern suit to ${state.activeSuit}.`);
    else say(`${actor} played ${card.suit} ${card.value ?? card.rank ?? ''}.`.replace(/\s+\./, '.'));
    switchTurn(opp, who);
  }
  return true;
}

function playerDraw() {
  if (!state || state.screen !== 'play' || state.turn !== 'player' || state.pendingWild) return;
  if (state.drewThisTurn) {
    say('Turn passed to AI.');
    switchTurn('ai', 'player');
    return;
  }

  const before = state.player.length;
  drawCards('player', 1);
  state.combo = 0;
  if (state.player.length > 1) state.lastCall = false;
  sfx('draw');

  if (state.player.length === before) {
    say('Deck empty — turn passes to AI.');
    switchTurn('ai', 'player');
    return;
  }

  const idx = state.player.length - 1;
  if (isPlayable(state.player[idx], top(), state.activeSuit)) {
    state.drewThisTurn = true;
    ui.hint = idx;
    ui.focus = idx;
    say('Drew a playable lantern! Play it now or draw again to pass.');
  } else {
    say('Drew 1 card. AI turn.');
    switchTurn('ai', 'player');
  }
}

function aiTurn() {
  aiTimer = null;
  if (!state || state.screen !== 'play' || state.turn !== 'ai') return;

  const move = chooseAiMove(state.ai, top(), state.activeSuit, state.level);
  if (!move || move.index < 0) {
    const before = state.ai.length;
    drawCards('ai', 1);
    sfx('draw');
    if (state.ai.length > before) {
      const idx = state.ai.length - 1;
      const drawn = state.ai[idx];
      if (isPlayable(drawn, top(), state.activeSuit)) {
        const suit = cardKind(drawn) === 'wild' ? bestSuit(state.ai) : drawn.suit;
        playCard('ai', idx, suit);
        return;
      }
    }
    say('AI drew a card. Your turn.');
    switchTurn('player', 'ai');
    return;
  }

  const card = state.ai[move.index];
  const suit = move.suit || (card && cardKind(card) === 'wild' ? bestSuit(state.ai) : card && card.suit);
  if (!playCard('ai', move.index, suit)) {
    say('AI passed. Your turn.');
    switchTurn('player', 'ai');
  }
}

function endRound(winner) {
  clearTimers();
  const loser = winner === 'player' ? 'ai' : 'player';
  const base = state[loser].reduce((sum, c) => sum + cardValue(c), 0);
  let pts = winner === 'player' ? Math.round(base * (1 + state.bestCombo * 0.1)) : base;
  const bonus = winner === 'player' && state.lastCall && state.calledBonus ? 25 : 0;
  pts += bonus;
  state.scores[winner] += pts;
  sfx('win');

  const target = (LEVELS[state.level] || LEVELS[0]).target;
  if (state.scores[winner] >= target) {
    state.screen = 'victory';
    state.winner = winner;
    say(
      winner === 'player'
        ? `Victory! +${pts} pts (${state.scores.player}/${target}).`
        : `AI wins the festival! +${pts} pts (${state.scores.ai}/${target}).`
    );
    return;
  }

  const tag = bonus ? ' (+25 Last Lantern)' : '';
  say(
    winner === 'player'
      ? `Round ${state.round} won! +${pts} pts${tag}. Next round...`
      : `AI won Round ${state.round} (+${pts} pts). Next round...`
  );
  state.turn = 'pause';
  roundTimer = setTimeout(() => {
    roundTimer = null;
    if (!state || state.screen !== 'play') return;
    state.round += 1;
    startRound();
  }, 1800);
}

function chooseSuit(suit) {
  if (!state || !state.pendingWild || state.pendingIndex < 0) return;
  const idx = state.pendingIndex;
  state.pendingWild = false;
  state.pendingIndex = -1;
  playCard('player', idx, suit);
}

function callLast() {
  if (!state || state.screen !== 'play') return;
  if (state.player.length === 1 && !state.lastCall) {
    state.lastCall = true;
    state.calledBonus = true;
    sfx('wild');
    say('One lantern left! +25');
  }
}

function hintMove() {
  if (!state || state.screen !== 'play' || state.turn !== 'player' || state.pendingWild) return;
  const list = playableIndexes(state.player, top(), state.activeSuit);
  if (list.length > 0) {
    ui.hint = list[0];
    ui.focus = list[0];
    say(`Hint: card #${list[0] + 1} is playable.`);
  } else {
    ui.hint = -2;
    say('No playable lantern — draw a card.');
  }
}

function canvasPoint(e) {
  const rect = canvas.getBoundingClientRect();
  const sx = rect.width ? 1280 / rect.width : 1;
  const sy = rect.height ? 720 / rect.height : 1;
  return {
    x: (e.clientX - rect.left) * sx,
    y: (e.clientY - rect.top) * sy,
  };
}

function hitRect(p, r) {
  return !!r && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

function hitHand(p, handLayout) {
  if (!handLayout) return -1;
  for (let i = handLayout.length - 1; i >= 0; i--) {
    if (hitRect(p, handLayout[i])) return i;
  }
  return -1;
}

function getPlayerHand() {
  if (Array.isArray(state.player)) return state.player;
  if (state.hands && Array.isArray(state.hands.player)) return state.hands.player;
  return [];
}

function goNext() {
  const nextLevel = state.level < 2 ? state.level + 1 : 0;
  state = newState(nextLevel);
  startRound();
}

function restartLevel() {
  state = newState(state.level);
  startRound();
}

canvas.addEventListener('mousemove', (e) => {
  const p = canvasPoint(e);
  const lay = layout(state, ui);
  ui.hover = hitHand(p, lay.hand);
});

canvas.addEventListener('mouseleave', () => {
  ui.hover = -1;
});

canvas.addEventListener('click', (e) => {
  const p = canvasPoint(e);
  const lay = layout(state, ui);

  if (lay.suitChoices && lay.suitChoices.length) {
    for (const choice of lay.suitChoices) {
      if (hitRect(p, choice)) {
        chooseSuit(choice.suit);
        return;
      }
    }
  }

  if (lay.buttons && lay.buttons.length) {
    for (const btn of lay.buttons) {
      if (hitRect(p, btn)) {
        switch (btn.id) {
          case 'start':
            startRound();
            break;
          case 'draw':
            playerDraw();
            break;
          case 'hint':
            hintMove();
            break;
          case 'lastcall':
            callLast();
            break;
          case 'next':
            goNext();
            break;
          case 'restart':
            restartLevel();
            break;
        }
        return;
      }
    }
  }

  if (state.screen === 'play' && state.turn === 'player' && !state.pendingWild) {
    const idx = hitHand(p, lay.hand);
    if (idx !== -1) {
      ui.focus = idx;
      playCard('player', idx);
      ui.hint = -1;
      return;
    }
    if (hitRect(p, lay.deck)) {
      playerDraw();
    }
  }
});

window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;

  const hand = getPlayerHand();

  if (state.screen === 'play' && state.pendingWild && e.key >= '1' && e.key <= '4') {
    const suit = SUITS[Number(e.key) - 1];
    if (suit) chooseSuit(suit);
    return;
  }

  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    if (hand.length > 0) {
      const dir = e.key === 'ArrowRight' ? 1 : -1;
      ui.focus = ui.focus < 0 || ui.focus >= hand.length
        ? (dir > 0 ? 0 : hand.length - 1)
        : (ui.focus + dir + hand.length) % hand.length;
    }
    return;
  }

  if (e.key === 'Enter') {
    e.preventDefault();
    if (state.screen === 'title') {
      startRound();
    } else if (state.screen === 'play' && state.turn === 'player' && !state.pendingWild) {
      if (hand.length > 0) {
        const idx = ui.focus >= 0 && ui.focus < hand.length ? ui.focus : 0;
        playCard('player', idx);
        ui.hint = -1;
      }
    } else if (state.screen === 'victory') {
      goNext();
    }
    return;
  }

  if (e.key >= '1' && e.key <= '9') {
    if (state.screen === 'play' && state.turn === 'player' && !state.pendingWild) {
      const idx = Number(e.key) - 1;
      if (idx < hand.length) {
        ui.focus = idx;
        playCard('player', idx);
        ui.hint = -1;
      }
    }
    return;
  }

  const key = e.key.toLowerCase();
  if (key === 'd') {
    if (state.screen === 'play' && state.turn === 'player' && !state.pendingWild) playerDraw();
  } else if (key === 'h') {
    if (state.screen === 'play') hintMove();
  } else if (key === 'l') {
    if (state.screen === 'play') callLast();
  } else if (key === 'm') {
    state.muted = !state.muted;
    say(state.muted ? 'Sound muted' : 'Sound on');
  } else if (key === 'r') {
    restartLevel();
  }
});

function stagePlayShot() {
  state = newState(0);
  startRound();
  const s0 = 'ember';
  const s1 = SUITS.find((s) => s !== s0) || 'jade';
  const topCard = { id: 'shot_top', suit: s0, rank: 4, kind: 'number' };
  if (Array.isArray(state.discard) && state.discard.length > 0) {
    state.discard[state.discard.length - 1] = topCard;
  } else {
    state.discard = [topCard];
  }
  if ('activeSuit' in state) state.activeSuit = s0;
  if ('suit' in state) state.suit = s0;

  const hand = getPlayerHand();
  const staged = [
    { id: 'shot1', suit: s0, rank: 5, kind: 'number' },
    { id: 'shot2', suit: s1, rank: 4, kind: 'number' },
    { id: 'shot3', suit: s0, rank: 7, kind: 'number' },
  ];
  for (let i = 0; i < staged.length; i++) {
    hand[i] = staged[i];
  }

  state.turn = 'player';
  state.pendingWild = false;
  state.combo = 2;
  state.bestCombo = 3;
  state.scores = { player: 120, ai: 80 };
  state.message = 'Match ember or 4 to keep your Lantern chain lit!';
  state.muted = true;
}

function boot() {
  const params = new URLSearchParams(window.location.search);
  const seedParam = params.get('seed');
  const seedNum = seedParam !== null && seedParam !== '' ? Number(seedParam) : NaN;
  rng = mulberry32(Number.isFinite(seedNum) ? seedNum : Date.now() % 100000);

  const shot = params.get('shot');
  if (shot === 'start') {
    state = newState(0);
    state.muted = true;
  } else if (shot === 'play') {
    stagePlayShot();
  } else if (shot === 'action') {
    stagePlayShot();
    const hand = getPlayerHand();
    hand[Math.min(3, hand.length)] = { id: 'shot_wild', suit: 'wild', rank: 0, kind: 'wild' };
    state.pendingWild = true;
    state.turn = 'player';
    state.message = 'Choose the next lit suit';
    state.muted = true;
  } else if (shot === 'end') {
    state = newState(2);
    startRound();
    state.screen = 'victory';
    state.winner = 'player';
    state.turn = 'player';
    state.scores = { player: 430, ai: 260 };
    state.bestCombo = 5;
    state.message = 'Lantern Festival Champion! All stages cleared.';
    state.muted = true;
  } else {
    state = newState(0);
  }
}

function renderLoop() {
  ui.time = performance.now();
  drawScene(ctx, state, ui);
  requestAnimationFrame(renderLoop);
}

boot();
requestAnimationFrame(renderLoop);
