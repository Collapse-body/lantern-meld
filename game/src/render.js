import { W, H, SUITS, LEVELS, PALETTE } from './config.js';
import { isPlayable } from './deck.js';

const CW = 96;
const CH = 140;
const FALLBACK_SUITS = {
  ember: { id: 'ember', name: 'Ember', color: '#e85d3f' },
  tide: { id: 'tide', name: 'Tide', color: '#3aa6c8' },
  leaf: { id: 'leaf', name: 'Leaf', color: '#56b870' },
  star: { id: 'star', name: 'Star', color: '#e8b948' },
  wild: { id: 'wild', name: 'Wild', color: '#d870e8' },
};

function suitList() {
  return Array.isArray(SUITS) ? SUITS : Object.values(SUITS || FALLBACK_SUITS);
}

function suitOf(id) {
  const found = suitList().find(s => (typeof s === 'string' ? s === id : s.id === id));
  if (found && typeof found === 'object') return found;
  return FALLBACK_SUITS[id] || { id: id || 'wild', name: id || 'Wild', color: '#e8b948' };
}

function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function layout(state, ui = {}) {
  const cards = (state && state.player) || [];
  const n = cards.length;
  const step = n > 1 ? Math.min(72, 740 / (n - 1)) : 0;
  const mid = (n - 1) / 2;
  const maxAng = n > 1 ? Math.min(0.045, 0.34 / n) : 0;
  const arch = n > 1 ? Math.min(5.5, 34 / n) : 0;

  const hand = cards.map((_, index) => {
    const off = index - mid;
    const x = W / 2 + off * step - CW / 2;
    const y = H - CH - 22 + Math.abs(off) * arch;
    return { x, y, w: CW, h: CH, angle: off * maxAng, index };
  });

  const deck = { x: 520, y: 270, w: CW, h: CH };
  const discard = { x: 660, y: 270, w: CW, h: CH };

  const buttons = [];
  if (state.screen === 'title') {
    buttons.push({ id: 'start', x: W / 2 - 150, y: 472, w: 300, h: 58, label: 'Light the lanterns' });
  } else if (state.screen === 'play' && state.turn === 'player') {
    buttons.push({ id: 'draw', x: 1005, y: 278, w: 210, h: 48, label: 'Draw (D)' });
    buttons.push({ id: 'hint', x: 1005, y: 340, w: 210, h: 48, label: 'Hint (H)' });
    if (n === 1 && !state.lastCall) {
      buttons.push({ id: 'lastcall', x: 975, y: 406, w: 256, h: 50, label: 'One lantern left! (L)' });
    }
  } else if (state.screen === 'victory') {
    const nextLabel = state.level < 2 ? 'Next rival' : 'Play again';
    buttons.push({ id: 'next', x: W / 2 - 235, y: 468, w: 220, h: 54, label: nextLabel });
    buttons.push({ id: 'restart', x: W / 2 + 15, y: 468, w: 220, h: 54, label: 'Restart (R)' });
  } else if (state.screen === 'defeat') {
    buttons.push({ id: 'restart', x: W / 2 - 115, y: 468, w: 230, h: 54, label: 'Restart (R)' });
  }

  let suitChoices = [];
  if (state.pendingWild) {
    const list = suitList().slice(0, 4);
    const bw = 150;
    const bh = 64;
    const gap = 18;
    const totalW = list.length * bw + (list.length - 1) * gap;
    const startX = (W - totalW) / 2;
    const y = 328;
    suitChoices = list.map((s, i) => ({
      suit: typeof s === 'string' ? s : s.id,
      x: startX + i * (bw + gap),
      y,
      w: bw,
      h: bh,
    }));
  }

  return { hand, deck, discard, buttons, suitChoices };
}

function drawGlyph(ctx, suitId, cx, cy, r, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (suitId === 'ember') {
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.bezierCurveTo(r * 0.85, -r * 0.2, r * 0.85, r * 0.75, 0, r);
    ctx.bezierCurveTo(-r * 0.85, r * 0.75, -r * 0.85, -r * 0.2, 0, -r);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.25);
    ctx.bezierCurveTo(r * 0.35, r * 0.15, r * 0.32, r * 0.65, 0, r * 0.72);
    ctx.bezierCurveTo(-r * 0.32, r * 0.65, -r * 0.35, r * 0.15, 0, -r * 0.25);
    ctx.fill();
  } else if (suitId === 'tide') {
    ctx.lineWidth = Math.max(2, r * 0.26);
    for (const dy of [-r * 0.32, r * 0.28]) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.85, dy);
      ctx.bezierCurveTo(-r * 0.35, dy - r * 0.55, r * 0.35, dy + r * 0.55, r * 0.85, dy);
      ctx.stroke();
    }
  } else if (suitId === 'leaf') {
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(r * 0.95, -r * 0.15, 0, r);
    ctx.quadraticCurveTo(-r * 0.95, -r * 0.15, 0, -r);
    ctx.fill();
    ctx.strokeStyle = '#faf1dc';
    ctx.lineWidth = Math.max(1.2, r * 0.12);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.65);
    ctx.lineTo(0, r * 0.78);
    ctx.stroke();
  } else if (suitId === 'star') {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const d = i % 2 === 0 ? r : r * 0.44;
      const px = Math.cos(a) * d;
      const py = Math.sin(a) * d;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  } else {
    const g = ctx.createLinearGradient(-r, -r, r, r);
    g.addColorStop(0, '#e85d3f');
    g.addColorStop(0.35, '#e8b948');
    g.addColorStop(0.7, '#56b870');
    g.addColorStop(1, '#3aa6c8');
    ctx.fillStyle = g;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const d = i % 2 === 0 ? r : r * 0.38;
      const px = Math.cos(a) * d;
      const py = Math.sin(a) * d;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawLantern(ctx, x, y, r, color, glow) {
  ctx.save();
  ctx.translate(x, y);
  if (glow) {
    const halo = ctx.createRadialGradient(0, 0, r * 0.15, 0, 0, r * 3.1);
    halo.addColorStop(0, 'rgba(255, 224, 140, 0.55)');
    halo.addColorStop(0.45, color + '44');
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, r * 3.1, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(220, 195, 140, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.9);
  ctx.lineTo(0, -r * 1.05);
  ctx.stroke();

  const bodyGrad = ctx.createRadialGradient(-r * 0.15, -r * 0.15, r * 0.1, 0, 0, r * 1.15);
  bodyGrad.addColorStop(0, '#fff7dc');
  bodyGrad.addColorStop(0.42, color);
  bodyGrad.addColorStop(1, '#5a1e16');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.88, r, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(65, 24, 14, 0.42)';
  ctx.lineWidth = 1;
  for (const rx of [-0.45, 0, 0.45]) {
    ctx.beginPath();
    ctx.ellipse(0, 0, Math.abs(rx) * r * 0.88 || 0.01, r * 0.98, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = '#3b2416';
  ctx.fillRect(-r * 0.38, -r * 1.08, r * 0.76, r * 0.22);
  ctx.fillRect(-r * 0.32, r * 0.88, r * 0.64, r * 0.2);

  ctx.strokeStyle = '#e8b948';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, r * 1.08);
  ctx.lineTo(0, r * 1.55);
  ctx.stroke();
  ctx.restore();
}

function drawCard(ctx, card, x, y, w, h, opts = {}) {
  const liftY = typeof opts.lift === 'number' ? opts.lift : (opts.lift ? 22 : 0);
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2 - liftY);
  if (opts.angle) ctx.rotate(opts.angle);

  if (opts.glow) {
    ctx.shadowColor = '#ffd56b';
    ctx.shadowBlur = 22;
  } else {
    ctx.shadowColor = 'rgba(4, 8, 18, 0.48)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 5;
  }

  const hw = w / 2;
  const hh = h / 2;
  rr(ctx, -hw, -hh, w, h, 11);

  if (opts.faceDown || !card) {
    const backG = ctx.createLinearGradient(-hw, -hh, hw, hh);
    backG.addColorStop(0, '#1e2c48');
    backG.addColorStop(1, '#10182b');
    ctx.fillStyle = backG;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.strokeStyle = '#c89b4b';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    rr(ctx, -hw + 7, -hh + 7, w - 14, h - 14, 7);
    ctx.strokeStyle = 'rgba(232, 185, 72, 0.4)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.strokeStyle = '#e8b948';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -28);
    ctx.lineTo(0, 28);
    ctx.moveTo(-10, -17);
    ctx.quadraticCurveTo(-18, 0, -10, 17);
    ctx.moveTo(10, -17);
    ctx.quadraticCurveTo(18, 0, 10, 17);
    ctx.stroke();
    ctx.fillStyle = '#e8b948';
    ctx.fillRect(-8, -24, 16, 4);
    ctx.fillRect(-7, 20, 14, 4);
  } else {
    const kind = card.kind || card.type || (card.rank != null ? 'number' : 'wild');
    const isWild = kind === 'wild' || card.suit === 'wild';
    const suit = suitOf(card.suit);

    ctx.fillStyle = '#faf1dc';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    if (isWild) {
      const rb = ctx.createLinearGradient(-hw, -hh, hw, hh);
      rb.addColorStop(0, '#e85d3f');
      rb.addColorStop(0.33, '#e8b948');
      rb.addColorStop(0.66, '#56b870');
      rb.addColorStop(1, '#3aa6c8');
      ctx.strokeStyle = rb;
      ctx.lineWidth = 4;
    } else {
      ctx.strokeStyle = suit.color;
      ctx.lineWidth = 3.2;
    }
    ctx.stroke();

    rr(ctx, -hw + 6, -hh + 6, w - 12, h - 12, 7);
    ctx.strokeStyle = isWild ? 'rgba(180, 140, 210, 0.35)' : suit.color + '44';
    ctx.lineWidth = 1;
    ctx.stroke();

    const glyphSuit = isWild ? 'wild' : suit.id;
    const ink = isWild ? '#3b244a' : suit.color;
    drawGlyph(ctx, glyphSuit, -hw + 18, -hh + 20, 9, ink);
    drawGlyph(ctx, glyphSuit, 0, -14, 19, ink);

    ctx.fillStyle = '#1f2333';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (kind === 'number') {
      ctx.font = 'bold 34px Georgia, serif';
      ctx.fillStyle = ink;
      ctx.fillText(String(card.rank), 0, 28);
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText(String(card.rank), -hw + 18, -hh + 37);
    } else {
      const label =
        kind === 'skip' ? 'DIM' :
        kind === 'draw2' ? '+2 SURGE' :
        kind === 'echo' ? 'ECHO' : 'WILD';
      ctx.font = kind === 'draw2' ? 'bold 13px sans-serif' : 'bold 17px sans-serif';
      ctx.fillStyle = ink;
      ctx.fillText(label, 0, 29);
    }
  }

  if (opts.dim) {
    rr(ctx, -hw, -hh, w, h, 11);
    ctx.fillStyle = 'rgba(10, 14, 26, 0.45)';
    ctx.fill();
  }
  ctx.restore();
}

function bg(ctx, state) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, (PALETTE && PALETTE.skyTop) || '#091124');
  sky.addColorStop(0.5, (PALETTE && PALETTE.skyMid) || '#132445');
  sky.addColorStop(1, (PALETTE && PALETTE.skyBot) || '#0b162c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = 'rgba(255, 245, 210, 0.55)';
  for (let i = 0; i < 34; i++) {
    const sx = (i * 173 + 41) % W;
    const sy = (i * 79 + 19) % 210;
    ctx.fillRect(sx, sy, i % 3 === 0 ? 2 : 1.3, i % 3 === 0 ? 2 : 1.3);
  }

  ctx.fillStyle = '#0e1b33';
  ctx.beginPath();
  ctx.moveTo(0, 290);
  ctx.lineTo(140, 225);
  ctx.lineTo(310, 265);
  ctx.lineTo(490, 200);
  ctx.lineTo(680, 258);
  ctx.lineTo(890, 210);
  ctx.lineTo(1090, 250);
  ctx.lineTo(W, 218);
  ctx.lineTo(W, 330);
  ctx.lineTo(0, 330);
  ctx.closePath();
  ctx.fill();

  const water = ctx.createLinearGradient(0, 295, 0, 440);
  water.addColorStop(0, '#0c1d38');
  water.addColorStop(1, '#081224');
  ctx.fillStyle = water;
  ctx.fillRect(0, 295, W, 150);

  const t = (state && state.time) || 0;
  for (let i = 0; i < 22; i++) {
    const ry = 308 + i * 5.8;
    const rx = ((i * 197) % (W - 140)) + 40 + Math.sin(t * 1.4 + i) * 10;
    const rw = 36 + (i % 5) * 18;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 202, 110, 0.22)' : 'rgba(110, 180, 230, 0.14)';
    ctx.fillRect(rx, ry, rw, 2);
  }

  const lanterns = [
    [95, 86, 20, '#e85d3f'],
    [220, 62, 15, '#e8b948'],
    [1055, 68, 16, '#3aa6c8'],
    [1185, 92, 21, '#e85d3f'],
  ];
  for (const [lx, ly, lr, lc] of lanterns) {
    drawLantern(ctx, lx, ly + Math.sin(t * 1.5 + lx) * 2.5, lr, lc, true);
  }

  ctx.save();
  const tableG = ctx.createRadialGradient(W / 2, 430, 60, W / 2, 445, 560);
  tableG.addColorStop(0, '#1c3b42');
  tableG.addColorStop(0.75, '#122731');
  tableG.addColorStop(1, '#0b1822');
  ctx.fillStyle = tableG;
  ctx.beginPath();
  ctx.ellipse(W / 2, 455, 560, 235, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(220, 178, 92, 0.42)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

export function drawScene(ctx, state, ui) {
  bg(ctx, state);
  const L = layout(state, ui) || {};
  const t = (ui && ui.time) || 0;
  const lvl = LEVELS[state.level] || LEVELS[0] || { name: 'Rival', title: '', blurb: '', target: 100 };
  const scores = state.scores || { player: 0, ai: 0 };

  const txt = (s, x, y, sz, col = PALETTE.ink, al = 'center', wt = '') => {
    ctx.save();
    ctx.font = `${wt ? wt + ' ' : ''}${sz}px Georgia, serif`;
    ctx.fillStyle = col;
    ctx.textAlign = al;
    ctx.textBaseline = 'middle';
    ctx.fillText(String(s ?? ''), x, y);
    ctx.restore();
  };

  const drawBtn = (b, gold = false) => {
    if (!b) return;
    ctx.save();
    if (b.disabled) ctx.globalAlpha = 0.45;
    rr(ctx, b.x, b.y, b.w, b.h, 10);
    if (gold || b.primary) {
      const g = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
      g.addColorStop(0, '#9e7023');
      g.addColorStop(1, '#5c3c0e');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = PALETTE.gold;
      ctx.stroke();
      txt(b.label ?? b.text ?? b.id, b.x + b.w / 2, b.y + b.h / 2, 16, PALETTE.ink, 'center', 'bold');
    } else {
      ctx.fillStyle = 'rgba(15, 20, 32, 0.84)';
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = PALETTE.gold;
      ctx.stroke();
      txt(b.label ?? b.text ?? b.id, b.x + b.w / 2, b.y + b.h / 2, 15, PALETTE.gold, 'center', 'bold');
    }
    ctx.restore();
  };

  if (state.screen === 'title') {
    const sway = Math.sin(t / 700) * 5;
    drawLantern(ctx, W / 2 - 220, 96 + sway, 22, PALETTE.gold, 0.9);
    drawLantern(ctx, W / 2 + 220, 96 - sway, 22, PALETTE.gold, 0.9);
    txt('Lantern Meld', W / 2, 92, 52, PALETTE.gold, 'center', 'bold');
    txt('Match the harbor glow · Outshine your rival', W / 2, 134, 17, PALETTE.dim, 'center', 'italic');

    ctx.save();
    rr(ctx, W / 2 - 260, 160, 520, 94, 12);
    ctx.fillStyle = 'rgba(14, 18, 30, 0.72)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(240, 198, 116, 0.4)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
    txt(`${lvl.name} — ${lvl.title}`, W / 2, 184, 20, PALETTE.gold, 'center', 'bold');
    txt(lvl.blurb, W / 2, 212, 14, PALETTE.ink);
    txt(`Target Score: ${lvl.target}`, W / 2, 236, 14, PALETTE.dim);

    const deco = SUITS.slice(0, 4);
    const cw = 76, ch = 108, gap = 18;
    const sx = W / 2 - ((deco.length * cw + (deco.length - 1) * gap) / 2);
    deco.forEach((s, i) => {
      const cy = 274 + Math.sin(t / 600 + i * 1.1) * 4;
      drawCard(ctx, { suit: s.id, rank: [2, 5, 7, 9][i], value: [2, 5, 7, 9][i] }, sx + i * (cw + gap), cy, cw, ch, { glow: true });
    });

    (L.buttons || []).forEach(b => drawBtn(b, true));
    txt('Click or ←/→ + Enter: Play   ·   D: Draw   ·   H: Hint   ·   L: Last Call   ·   M: Mute', W / 2, H - 24, 13, PALETTE.dim);
    return;
  }

  if (state.screen === 'victory') {
    for (let i = 0; i < 10; i++) {
      const s = SUITS[i % SUITS.length] || { color: PALETTE.gold };
      const speed = 0.022 + (i % 4) * 0.008;
      const lx = ((i + 0.5) / 10) * W + Math.sin(t / 900 + i * 1.7) * 18;
      const ly = H + 50 - ((t * speed + i * 97) % (H + 120));
      drawLantern(ctx, lx, ly, 15 + (i % 3) * 5, s.color, 0.85);
    }
    const headline = state.winner === 'player' ? 'You lit the harbor!' : 'The rival keeps the light';
    txt(headline, W / 2, H * 0.25, 44, PALETTE.gold, 'center', 'bold');
    txt(`${lvl.name} · ${lvl.title}`, W / 2, H * 0.34, 17, PALETTE.dim, 'center', 'italic');

    ctx.save();
    rr(ctx, W / 2 - 210, H * 0.40, 420, 108, 14);
    ctx.fillStyle = 'rgba(14, 18, 30, 0.78)';
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
    txt(`You ${scores.player} — ${scores.ai} Rival`, W / 2, H * 0.46, 28, PALETTE.ink, 'center', 'bold');
    txt(`Best Combo: x${state.bestCombo || 0}   ·   Target: ${lvl.target}`, W / 2, H * 0.53, 16, PALETTE.gold);

    (L.buttons || []).forEach(b => drawBtn(b, true));
    return;
  }

  // Play screen
  ctx.save();
  ctx.fillStyle = 'rgba(10, 14, 24, 0.78)';
  ctx.fillRect(0, 0, W, 46);
  ctx.strokeStyle = 'rgba(240, 198, 116, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 46);
  ctx.lineTo(W, 46);
  ctx.stroke();
  ctx.restore();

  txt(`${lvl.name}  ·  Round ${state.round ?? 1}`, 18, 23, 15, PALETTE.ink, 'left', 'bold');
  txt(`You ${scores.player} — ${scores.ai} Rival`, W / 2, 23, 18, PALETTE.gold, 'center', 'bold');
  const rightInfo = `Target ${lvl.target}` + (state.combo > 0 ? `  ·  Combo x${state.combo}` : '') + (state.lastCall ? '  ·  Last Call' : '');
  txt(rightInfo, W - 18, 23, 14, state.combo > 0 ? PALETTE.gold : PALETTE.dim, 'right', state.combo > 0 ? 'bold' : '');

  const aiCards = state.ai || [];
  if (aiCards.length > 0) {
    const aw = 46, ah = 66;
    const step = Math.min(34, Math.max(16, (W - 260) / Math.max(1, aiCards.length)));
    const totalW = aw + (aiCards.length - 1) * step;
    const ax0 = W / 2 - totalW / 2;
    for (let i = 0; i < aiCards.length; i++) {
      drawCard(ctx, null, ax0 + i * step, 56, aw, ah, { faceDown: true });
    }
  }

  const dk = L.deck || { x: W / 2 - 122, y: H * 0.31, w: 90, h: 128 };
  const dc = L.discard || { x: W / 2 + 24, y: H * 0.31, w: 90, h: 128 };
  const deckLen = (state.deck || []).length;
  if (deckLen > 0) {
    const stack = Math.min(3, deckLen);
    for (let i = stack - 1; i >= 0; i--) {
      drawCard(ctx, null, dk.x - i * 2, dk.y - i * 2, dk.w, dk.h, { faceDown: true });
    }
  } else {
    ctx.save();
    rr(ctx, dk.x, dk.y, dk.w, dk.h, 10);
    ctx.strokeStyle = 'rgba(240, 198, 116, 0.3)';
    ctx.stroke();
    ctx.restore();
  }
  txt(`Deck: ${deckLen}`, dk.x + dk.w / 2, dk.y + dk.h + 16, 13, PALETTE.dim);

  const disc = state.discard || [];
  const top = disc.length ? disc[disc.length - 1] : null;
  if (disc.length >= 3) drawCard(ctx, disc[disc.length - 3], dc.x - 10, dc.y - 4, dc.w, dc.h, { dim: true });
  if (disc.length >= 2) drawCard(ctx, disc[disc.length - 2], dc.x - 5, dc.y - 2, dc.w, dc.h, { dim: true });
  if (top) {
    drawCard(ctx, top, dc.x, dc.y, dc.w, dc.h, {});
  } else {
    ctx.save();
    rr(ctx, dc.x, dc.y, dc.w, dc.h, 10);
    ctx.strokeStyle = 'rgba(240, 198, 116, 0.3)';
    ctx.stroke();
    ctx.restore();
  }

  const activeS = suitOf(state.activeSuit) || SUITS[0] || { name: 'Ember', color: PALETTE.gold };
  const lx = Math.min(W - 86, dc.x + dc.w + 62);
  const ly = dc.y + dc.h * 0.42;
  drawLantern(ctx, lx, ly, 20, activeS.color, 0.85 + 0.15 * Math.sin(t / 350));
  txt(`Lit: ${activeS.name}`, lx, ly + 36, 14, PALETTE.gold, 'center', 'bold');

  const hand = state.player || [];
  const slots = L.hand || [];
  const hov = ui?.hover ?? -1;
  const foc = ui?.focus ?? -1;
  const hint = ui?.hint ?? -1;
  const order = hand.map((_, i) => i).sort((a, b) => ((a === hov || a === foc) ? 1 : 0) - ((b === hov || b === foc) ? 1 : 0));

  for (const i of order) {
    const s = slots[i];
    if (!s) continue;
    const card = hand[i];
    const playable = state.turn === 'player' && !state.pendingWild && !!top && isPlayable(card, top, state.activeSuit);
    const isHov = i === hov;
    const isFoc = i === foc;
    const lift = (playable ? 12 : 0) + (isHov || isFoc ? 14 : 0);
    const cy = s.y - lift;
    drawCard(ctx, card, s.x, cy, s.w, s.h, {
      playable,
      glow: playable || isHov || isFoc,
      hover: isHov,
      focus: isFoc,
      selected: isFoc,
      dim: state.turn === 'player' && !state.pendingWild && !playable,
    });
    if (i === hint) {
      const ax = s.x + s.w / 2;
      const ay = cy - 12 + Math.sin(t / 180) * 4;
      ctx.save();
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax - 9, ay - 13);
      ctx.lineTo(ax + 9, ay - 13);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  if (state.message) {
    const my = Math.min((slots[0]?.y ?? H - 150) - 42, dc.y + dc.h + 44);
    ctx.save();
    rr(ctx, W / 2 - 240, my - 17, 480, 34, 17);
    ctx.fillStyle = 'rgba(12, 16, 26, 0.82)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(240, 198, 116, 0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
    txt(state.message, W / 2, my, 15, PALETTE.ink);
  }

  (L.buttons || []).forEach(b => drawBtn(b, !!b.primary));

  const logs = (state.log || []).slice(-3);
  logs.forEach((line, i) => {
    txt(line, 16, H - 14 - (logs.length - 1 - i) * 16, 12, PALETTE.dim, 'left');
  });

  if (state.pendingWild) {
    ctx.save();
    ctx.fillStyle = 'rgba(8, 11, 20, 0.74)';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    const choices = L.suitChoices || [];
    const ty = (choices[0]?.y ?? H / 2 - 40) - 34;
    txt('Choose the Lit Suit', W / 2, ty, 24, PALETTE.gold, 'center', 'bold');
    choices.forEach((c, idx) => {
      const s = suitOf(c.suit ?? c.id) || SUITS[idx % SUITS.length] || { name: 'Ember', color: PALETTE.gold };
      ctx.save();
      rr(ctx, c.x, c.y, c.w, c.h, 12);
      ctx.fillStyle = s.color;
      ctx.fill();
      ctx.fillStyle = 'rgba(10, 14, 24, 0.42)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = PALETTE.gold;
      ctx.stroke();
      ctx.restore();
      drawLantern(ctx, c.x + c.w / 2, c.y + c.h * 0.36, 12, s.color, 0.9);
      txt(s.name, c.x + c.w / 2, c.y + c.h * 0.72, 16, PALETTE.ink, 'center', 'bold');
    });
  }
}
