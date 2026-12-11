// Every pixel of the table is painted here with the 2D canvas API: the baize,
// the chalk outline, the tape, the lane markings and the backboard mug shots.
// Nothing is loaded from the network, so the table looks the same offline.
import { makeRng } from './random.js';

const SX = 1024 / 560;
const SY = 1902 / 1040;
const rng = makeRng(0x5eed1987);

function surface(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext('2d') };
}

const X = (x) => x * SX;
const Y = (y) => y * SY;

function speckle(ctx, w, h, count, alpha) {
  for (let i = 0; i < count; i += 1) {
    const x = rng() * w;
    const y = rng() * h;
    const r = 0.6 + rng() * 2.2;
    ctx.fillStyle = rng() > 0.55 ? `rgba(232,223,201,${alpha * rng()})` : `rgba(0,0,0,${alpha * rng()})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function scuff(ctx, x, y, len, angle, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = `rgba(232,223,201,${alpha})`;
  ctx.lineWidth = 1 + rng() * 1.6;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.4, rng() * 6 - 3, len, rng() * 4 - 2);
  ctx.stroke();
  ctx.restore();
}

function tapeBand(ctx) {
  ctx.save();
  ctx.translate(X(20), Y(650));
  ctx.rotate(-0.055);
  const w = X(560);
  const h = Y(46);
  ctx.fillStyle = 'rgba(203,178,90,0.86)';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(20,16,6,0.92)';
  ctx.font = `700 ${Math.round(X(26))}px "Arial Narrow", Arial, sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.letterSpacing = `${Math.round(X(4))}px`;
  const label = 'CRIME SCENE · DO NOT CROSS · ';
  const tw = ctx.measureText(label).width;
  for (let x = X(6); x < w; x += tw) ctx.fillText(label, x, h / 2 + 1);
  ctx.letterSpacing = '0px';
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, h - 2, w, 2);
  ctx.restore();
}

function chalkOutline(ctx) {
  ctx.save();
  ctx.strokeStyle = 'rgba(232,223,201,0.2)';
  ctx.lineWidth = 3.2;
  ctx.lineJoin = 'round';
  // A body chalked on the baize, head to the top-left of the table.
  ctx.beginPath();
  ctx.ellipse(X(150), Y(196), X(19), X(23), 0.3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(X(162), Y(218));
  ctx.quadraticCurveTo(X(196), Y(262), X(214), Y(300));
  ctx.moveTo(X(176), Y(238));
  ctx.lineTo(X(233), Y(244));
  ctx.moveTo(X(172), Y(250));
  ctx.lineTo(X(214), Y(292));
  ctx.moveTo(X(214), Y(300));
  ctx.lineTo(X(268), Y(330));
  ctx.moveTo(X(214), Y(300));
  ctx.lineTo(X(170), Y(342));
  ctx.stroke();
  // Evidence markers.
  ctx.font = `700 ${Math.round(X(15))}px "Courier New", monospace`;
  ctx.fillStyle = 'rgba(216,181,82,0.7)';
  const marks = [[112, 250, 'A'], [246, 214, 'B'], [258, 340, 'C']];
  for (const [x, y, n] of marks) {
    ctx.beginPath();
    ctx.moveTo(X(x), Y(y) - 9);
    ctx.lineTo(X(x) + 9, Y(y) + 7);
    ctx.lineTo(X(x) - 9, Y(y) + 7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(10,14,16,0.9)';
    ctx.fillText(n, X(x) - 4.5, Y(y) + 5);
    ctx.fillStyle = 'rgba(216,181,82,0.7)';
  }
  ctx.restore();
}

function bumperRings(ctx) {
  ctx.save();
  ctx.translate(X(248), Y(330));
  for (const r of [X(96), X(126), X(154)]) {
    ctx.strokeStyle = 'rgba(216,181,82,0.13)';
    ctx.lineWidth = 2;
    ctx.setLineDash([14, 12]);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(87,168,156,0.16)';
  for (let i = 0; i < 24; i += 1) {
    const a = (i / 24) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * X(160), Math.sin(a) * X(160) * 0.86);
    ctx.lineTo(Math.cos(a) * X(168), Math.sin(a) * X(168) * 0.86);
    ctx.stroke();
  }
  ctx.restore();
}

function laneLabels(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(232,223,201,0.34)';
  ctx.font = `700 ${Math.round(X(13))}px "Courier New", monospace`;
  ctx.letterSpacing = `${Math.round(X(4))}px`;

  // Left evidence lane, read bottom-to-top.
  ctx.save();
  ctx.translate(X(60), Y(590));
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('EVIDENCE CHUTE', 0, 0);
  ctx.restore();

  // Morgue return, along the right wall.
  ctx.save();
  ctx.translate(X(452), Y(520));
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('MORGUE RETURN', 0, 0);
  ctx.restore();

  // Launch lane.
  ctx.save();
  ctx.translate(X(500), Y(700));
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = 'rgba(216,181,82,0.42)';
  ctx.fillText('LAUNCH LANE', 0, 0);
  ctx.restore();

  // The long arm, along the top arch.
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(216,181,82,0.3)';
  ctx.fillText('THE  LONG  ARM', X(248), Y(126));
  ctx.textAlign = 'left';
  ctx.restore();
}

function plateRow(ctx) {
  const xs = [100, 174, 248, 322, 396];
  const ys = [520, 508, 502, 508, 520];
  ctx.save();
  ctx.strokeStyle = 'rgba(232,223,201,0.14)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 8]);
  ctx.beginPath();
  ctx.moveTo(X(70), Y(536));
  ctx.quadraticCurveTo(X(248), Y(488), X(426), Y(536));
  ctx.stroke();
  ctx.setLineDash([]);
  const tints = ['#e0b64d', '#6fa8c8', '#c2554f', '#6fa8c8', '#e0b64d'];
  for (let i = 0; i < xs.length; i += 1) {
    ctx.fillStyle = `rgba(10,14,16,0.85)`;
    ctx.fillRect(X(xs[i]) - X(26), Y(ys[i]) + Y(12), X(52), Y(20));
    ctx.strokeStyle = tints[i];
    ctx.globalAlpha = 0.35;
    ctx.strokeRect(X(xs[i]) - X(26), Y(ys[i]) + Y(12), X(52), Y(20));
    ctx.globalAlpha = 1;
    ctx.fillStyle = tints[i];
    ctx.globalAlpha = 0.5;
    ctx.font = `700 ${Math.round(X(11))}px "Courier New", monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(`H${i + 1}`, X(xs[i]), Y(ys[i]) + Y(26));
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function warnText(ctx) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(192,57,47,0.5)';
  ctx.font = `700 ${Math.round(X(15))}px "Courier New", monospace`;
  ctx.letterSpacing = `${Math.round(X(6))}px`;
  ctx.fillText('DRAIN LOSES THE CLUES ON THIS BALL', X(248), Y(712));
  ctx.letterSpacing = '0px';
  ctx.fillStyle = 'rgba(232,223,201,0.22)';
  ctx.font = `italic ${Math.round(X(19))}px Georgia, serif`;
  ctx.fillText('every shot is testimony', X(248), Y(742));
  ctx.restore();
}

function wordmark(ctx) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(232,223,201,0.16)';
  ctx.font = `700 ${Math.round(X(46))}px Georgia, serif`;
  ctx.letterSpacing = `${Math.round(X(10))}px`;
  ctx.fillText('THE ALIBI', X(280), Y(800));
  ctx.letterSpacing = '0px';
  ctx.restore();
}

function drainMark(ctx) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(192,57,47,0.55)';
  ctx.font = `700 ${Math.round(X(14))}px "Courier New", monospace`;
  ctx.letterSpacing = `${Math.round(X(8))}px`;
  ctx.fillText('DRAIN', X(248), Y(972));
  ctx.letterSpacing = '0px';
  ctx.strokeStyle = 'rgba(192,57,47,0.4)';
  ctx.lineWidth = 2;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(X(248 + dir * 54), Y(966));
    ctx.lineTo(X(248 + dir * 40), Y(960));
    ctx.moveTo(X(248 + dir * 54), Y(966));
    ctx.lineTo(X(248 + dir * 40), Y(972));
    ctx.stroke();
  }
  ctx.restore();
}

function splashWear(ctx, w, h) {
  // Coffee rings, paint wear and a soft vignette keep it from reading as flat.
  ctx.save();
  ctx.strokeStyle = 'rgba(120,86,48,0.16)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(X(438), Y(268), X(26), 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(X(438), Y(268), X(31), 0.3, 5.9);
  ctx.stroke();
  for (let i = 0; i < 26; i += 1) scuff(ctx, rng() * w, rng() * h, 20 + rng() * 60, rng() * Math.PI, 0.05 + rng() * 0.06);
  const grad = ctx.createRadialGradient(w * 0.46, h * 0.42, w * 0.1, w * 0.46, h * 0.46, w * 0.95);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

export function paintPlayfield() {
  const w = 1024;
  const h = 1902;
  const { canvas, ctx } = surface(w, h);
  const base = ctx.createLinearGradient(0, 0, 0, h);
  base.addColorStop(0, '#2b3f40');
  base.addColorStop(0.45, '#22343a');
  base.addColorStop(1, '#17262b');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  // Faint diagonal weave of the cloth.
  ctx.save();
  ctx.globalAlpha = 0.05;
  ctx.strokeStyle = '#8fb8ae';
  ctx.lineWidth = 1;
  for (let x = -h; x < w; x += 7) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + h, h);
    ctx.stroke();
  }
  ctx.restore();
  speckle(ctx, w, h, 2600, 0.1);

  chalkOutline(ctx);
  bumperRings(ctx);
  tapeBand(ctx);
  plateRow(ctx);
  laneLabels(ctx);
  warnText(ctx);
  wordmark(ctx);
  drainMark(ctx);

  // Case stamp, bottom-left corner of the baize.
  ctx.save();
  ctx.translate(X(70), Y(880));
  ctx.rotate(-0.03);
  ctx.strokeStyle = 'rgba(192,57,47,0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(0, 0, X(150), Y(54));
  ctx.fillStyle = 'rgba(192,57,47,0.6)';
  ctx.font = `700 ${Math.round(X(13))}px "Courier New", monospace`;
  ctx.fillText('CASE FILE 01', X(8), Y(22));
  ctx.fillStyle = 'rgba(232,223,201,0.34)';
  ctx.font = `${Math.round(X(11))}px "Courier New", monospace`;
  ctx.fillText('HOMICIDE · 1987', X(8), Y(40));
  ctx.restore();

  splashWear(ctx, w, h);
  return canvas;
}

function mugshot(ctx, cx, cy, w, h, variant, tint, name, number) {
  ctx.save();
  ctx.fillStyle = '#0b0f11';
  ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
  ctx.strokeStyle = 'rgba(232,223,201,0.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(cx - w / 2, cy - h / 2, w, h);

  // Height chart behind the subject.
  ctx.strokeStyle = 'rgba(232,223,201,0.16)';
  ctx.lineWidth = 1;
  for (let y = cy - h / 2 + 8; y < cy + h / 2 - 6; y += 12) {
    ctx.beginPath();
    ctx.moveTo(cx - w / 2 + 4, y);
    ctx.lineTo(cx + w / 2 - 4, y);
    ctx.stroke();
  }

  // Head and shoulders silhouette, three distinct shapes.
  ctx.fillStyle = 'rgba(8,10,12,0.92)';
  ctx.beginPath();
  ctx.arc(cx, cy + 2, w * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.3, cy + h * 0.42);
  ctx.quadraticCurveTo(cx - w * 0.26, cy + h * 0.08, cx, cy + h * 0.06);
  ctx.quadraticCurveTo(cx + w * 0.26, cy + h * 0.08, cx + w * 0.3, cy + h * 0.42);
  ctx.closePath();
  ctx.fill();

  // A single identifying feature per suspect, in their colour.
  ctx.strokeStyle = tint;
  ctx.lineWidth = 3;
  if (variant === 0) {
    // A veil and a stage earring.
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.16, cy - w * 0.11);
    ctx.quadraticCurveTo(cx, cy - w * 0.2, cx + w * 0.16, cy - w * 0.11);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + w * 0.155, cy + w * 0.03, 3.4, 0, Math.PI * 2);
    ctx.stroke();
  } else if (variant === 1) {
    // Spectacles.
    ctx.beginPath();
    ctx.arc(cx - w * 0.065, cy - w * 0.01, w * 0.055, 0, Math.PI * 2);
    ctx.arc(cx + w * 0.065, cy - w * 0.01, w * 0.055, 0, Math.PI * 2);
    ctx.moveTo(cx - w * 0.01, cy - w * 0.01);
    ctx.lineTo(cx + w * 0.01, cy - w * 0.01);
    ctx.stroke();
  } else {
    // Headscarf knot.
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.18, cy - w * 0.05);
    ctx.quadraticCurveTo(cx, cy - w * 0.19, cx + w * 0.18, cy - w * 0.05);
    ctx.quadraticCurveTo(cx + w * 0.2, cy + w * 0.02, cx + w * 0.14, cy + w * 0.04);
    ctx.stroke();
  }

  ctx.fillStyle = tint;
  ctx.font = `700 ${Math.round(w * 0.12)}px "Courier New", monospace`;
  ctx.fillText(number, cx - w / 2 + 6, cy - h / 2 + w * 0.13);
  ctx.fillStyle = 'rgba(232,223,201,0.85)';
  ctx.font = `${Math.round(w * 0.085)}px "Courier New", monospace`;
  ctx.textAlign = 'center';
  ctx.fillText(name, cx, cy + h / 2 - 8);
  ctx.textAlign = 'left';
  ctx.restore();
}

export function paintBackboard() {
  const w = 1024;
  const h = 548;
  const { canvas, ctx } = surface(w, h);
  const base = ctx.createLinearGradient(0, 0, 0, h);
  base.addColorStop(0, '#0d1416');
  base.addColorStop(1, '#070b0d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  // Painted panel lines.
  ctx.strokeStyle = 'rgba(216,181,82,0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8dfc9';
  ctx.font = `700 ${Math.round(w * 0.1)}px Georgia, serif`;
  ctx.letterSpacing = `${Math.round(w * 0.022)}px`;
  ctx.fillText('THE ALIBI', w / 2, h * 0.2);
  ctx.letterSpacing = '0px';
  ctx.fillStyle = 'rgba(216,181,82,0.85)';
  ctx.font = `${Math.round(w * 0.026)}px "Courier New", monospace`;
  ctx.letterSpacing = `${Math.round(w * 0.008)}px`;
  ctx.fillText('CRIME SCENE PINBALL · HOMICIDE · 1987', w / 2, h * 0.28);
  ctx.letterSpacing = '0px';

  // Three pinned mug shots and the victim's card, tied with red string.
  const cardW = w * 0.165;
  const cardH = h * 0.4;
  const y = h * 0.6;
  const xs = [w * 0.22, w * 0.41, w * 0.6];
  const tints = ['#e0b64d', '#6fa8c8', '#c2554f'];
  const names = ['V. LUNE', 'DR. VALE', 'T. RHEE'];
  for (let i = 0; i < 3; i += 1) {
    ctx.save();
    ctx.translate(xs[i], y);
    ctx.rotate((i - 1) * 0.03);
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 14;
    mugshot(ctx, 0, 0, cardW, cardH, i, tints[i], names[i], String(i + 1));
    ctx.restore();
  }

  ctx.save();
  ctx.translate(w * 0.84, y);
  ctx.rotate(0.04);
  ctx.fillStyle = '#e5dbc2';
  ctx.fillRect(-cardW / 2, -cardH / 2, cardW, cardH);
  ctx.fillStyle = '#17140f';
  ctx.font = `700 ${Math.round(cardW * 0.13)}px "Courier New", monospace`;
  ctx.textAlign = 'center';
  ctx.fillText('VICTIM', 0, -cardH * 0.26);
  ctx.font = `italic ${Math.round(cardW * 0.14)}px Georgia, serif`;
  ctx.fillText('the headliner', 0, -cardH * 0.06);
  ctx.fillText('one dead end', 0, cardH * 0.08);
  ctx.fillStyle = '#8c1f18';
  ctx.font = `700 ${Math.round(cardW * 0.14)}px "Courier New", monospace`;
  ctx.fillText('UNSOLVED', 0, cardH * 0.3);
  ctx.restore();

  // Red string from each suspect to the victim.
  ctx.strokeStyle = 'rgba(192,57,47,0.65)';
  ctx.lineWidth = 2;
  for (const x of xs) {
    ctx.beginPath();
    ctx.moveTo(x + cardW * 0.3, y - cardH * 0.2);
    ctx.quadraticCurveTo((x + w * 0.84) / 2, y + cardH * 0.34, w * 0.84 - cardW * 0.32, y - cardH * 0.1);
    ctx.stroke();
  }

  // Evidence pins.
  for (const x of xs) {
    ctx.fillStyle = '#c0392f';
    ctx.beginPath();
    ctx.arc(x + cardW * 0.3, y - cardH * 0.2, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  speckle(ctx, w, h, 700, 0.08);
  return canvas;
}

export function paintFloor() {
  const w = 512;
  const h = 512;
  const { canvas, ctx } = surface(w, h);
  ctx.fillStyle = '#0a0d0f';
  ctx.fillRect(0, 0, w, h);
  const g = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w * 0.7);
  g.addColorStop(0, 'rgba(60,64,58,0.22)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  speckle(ctx, w, h, 2200, 0.16);
  ctx.strokeStyle = 'rgba(232,223,201,0.05)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 12; i += 1) {
    const x = rng() * w;
    const y = rng() * h;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + rng() * 90 - 45, y + rng() * 90 - 45);
    ctx.stroke();
  }
  return canvas;
}

export function paintApron() {
  const w = 512;
  const h = 512;
  const { canvas, ctx } = surface(w, h);
  ctx.fillStyle = '#12191b';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(216,181,82,0.25)';
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.fillStyle = 'rgba(232,223,201,0.75)';
  ctx.font = `700 ${Math.round(w * 0.07)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText('THE ALIBI', w / 2, h * 0.4);
  ctx.fillStyle = 'rgba(216,181,82,0.8)';
  ctx.font = `${Math.round(w * 0.035)}px "Courier New", monospace`;
  ctx.fillText('TESTIFY · ACCUSE · WITHHOLD', w / 2, h * 0.5);
  ctx.fillStyle = 'rgba(232,223,201,0.45)';
  ctx.font = `${Math.round(w * 0.03)}px "Courier New", monospace`;
  ctx.fillText('5 CLUES = FULL CONFESSION', w / 2, h * 0.6);
  speckle(ctx, w, h, 600, 0.1);
  return canvas;
}

// The room behind the table: a plastered evidence wall with a corkboard, a door
// with a frosted pane and the pools of light the work lamps throw on it. Painted
// dark on purpose, since the table has to stay the brightest thing in the frame.
export function paintWall() {
  const w = 2048;
  const h = 1024;
  const { canvas, ctx } = surface(w, h);

  const base = ctx.createLinearGradient(0, 0, 0, h);
  base.addColorStop(0, '#171f22');
  base.addColorStop(0.42, '#111a1c');
  base.addColorStop(1, '#0a1011');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  // Plaster blotches and hairline seams.
  for (let i = 0; i < 90; i += 1) {
    const x = rng() * w;
    const y = rng() * h;
    const r = 40 + rng() * 190;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const light = rng() > 0.5;
    g.addColorStop(0, light ? 'rgba(120,140,140,0.035)' : 'rgba(0,0,0,0.13)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 6; i += 1) {
    const y = (h / 6) * i;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Lamp pools on the plaster.
  for (const [px, py, pr, alpha] of [
    [w * 0.44, h * 0.2, 420, 0.14],
    [w * 0.58, h * 0.26, 300, 0.1],
    [w * 0.12, h * 0.5, 260, 0.06],
  ]) {
    const g = ctx.createRadialGradient(px, py, 0, px, py, pr);
    g.addColorStop(0, `rgba(255,226,170,${alpha})`);
    g.addColorStop(1, 'rgba(255,226,170,0)');
    ctx.fillStyle = g;
    ctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);
  }

  // Corkboard of the case: photographs, pins, string.
  const bx = w * 0.025;
  const by = h * 0.19;
  const bw = w * 0.3;
  const bh = h * 0.46;
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(bx - 10, by - 10, bw + 20, bh + 20);
  ctx.fillStyle = '#3a2a17';
  ctx.fillRect(bx, by, bw, bh);
  ctx.fillStyle = '#5d4227';
  ctx.fillRect(bx + 6, by + 6, bw - 12, bh - 12);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1.5;
  for (let y = by + 14; y < by + bh - 8; y += 9) {
    ctx.beginPath();
    ctx.moveTo(bx + 6, y);
    ctx.lineTo(bx + bw - 6, y - 3);
    ctx.stroke();
  }

  const pins = [];
  for (let i = 0; i < 7; i += 1) {
    const cw = 58 + rng() * 34;
    const ch = cw * (1.15 + rng() * 0.2);
    const cx = bx + 18 + rng() * (bw - cw - 36);
    const cy = by + 18 + rng() * (bh - ch - 36);
    ctx.save();
    ctx.translate(cx + cw / 2, cy + ch / 2);
    ctx.rotate((rng() - 0.5) * 0.16);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(-cw / 2 + 4, -ch / 2 + 5, cw, ch);
    ctx.fillStyle = i % 3 === 0 ? '#cdc4ad' : '#b7ad95';
    ctx.fillRect(-cw / 2, -ch / 2, cw, ch);
    ctx.fillStyle = '#2a2b26';
    ctx.beginPath();
    ctx.ellipse(0, -ch * 0.12, cw * 0.16, ch * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-cw * 0.34, ch * 0.42);
    ctx.quadraticCurveTo(0, ch * 0.02, cw * 0.34, ch * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(20,20,18,0.55)';
    ctx.fillRect(-cw / 2, ch / 2 - 12, cw, 12);
    ctx.restore();
    pins.push([cx + cw / 2, cy + 4]);
  }
  ctx.strokeStyle = 'rgba(176,42,32,0.85)';
  ctx.lineWidth = 2;
  for (let i = 1; i < pins.length; i += 1) {
    ctx.beginPath();
    ctx.moveTo(pins[i - 1][0], pins[i - 1][1]);
    ctx.lineTo(pins[i][0], pins[i][1]);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(176,42,32,0.7)';
  ctx.beginPath();
  ctx.moveTo(pins[0][0], pins[0][1]);
  ctx.lineTo(pins[pins.length - 1][0], pins[pins.length - 1][1]);
  ctx.stroke();
  for (const [px, py] of pins) {
    ctx.fillStyle = '#c0392f';
    ctx.beginPath();
    ctx.arc(px, py, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Door with a lit frosted pane, far right.
  const dx = w * 0.7;
  const dw = w * 0.15;
  ctx.fillStyle = '#0b1213';
  ctx.fillRect(dx - 8, h * 0.1, dw + 16, h * 0.82);
  ctx.fillStyle = '#1a2422';
  ctx.fillRect(dx, h * 0.11, dw, h * 0.8);
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.lineWidth = 3;
  ctx.strokeRect(dx + dw * 0.16, h * 0.17, dw * 0.68, h * 0.3);
  const pane = ctx.createLinearGradient(dx, h * 0.17, dx, h * 0.47);
  pane.addColorStop(0, 'rgba(240,222,178,0.5)');
  pane.addColorStop(1, 'rgba(196,206,190,0.16)');
  ctx.fillStyle = pane;
  ctx.fillRect(dx + dw * 0.16, h * 0.17, dw * 0.68, h * 0.3);
  ctx.fillStyle = 'rgba(232,223,201,0.22)';
  ctx.font = `700 ${Math.round(w * 0.006)}px "Courier New", monospace`;
  ctx.textAlign = 'center';
  ctx.fillText('MORGUE', dx + dw / 2, h * 0.56);
  ctx.fillStyle = '#b08e3e';
  ctx.beginPath();
  ctx.arc(dx + dw * 0.92, h * 0.6, 9, 0, Math.PI * 2);
  ctx.fill();

  // Stencilled case tag on the plaster.
  ctx.save();
  ctx.translate(w * 0.4, h * 0.13);
  ctx.rotate(-0.008);
  ctx.fillStyle = 'rgba(216,181,82,0.2)';
  ctx.fillRect(0, 0, w * 0.24, h * 0.075);
  ctx.fillStyle = 'rgba(12,16,16,0.9)';
  ctx.font = `700 ${Math.round(w * 0.011)}px "Courier New", monospace`;
  ctx.textAlign = 'left';
  ctx.fillText('CASE 01  ·  COLD CASE 1987', w * 0.012, h * 0.045);
  ctx.restore();

  // Clock.
  const cx = w * 0.925;
  const cy = h * 0.24;
  const cr = 34;
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.beginPath();
  ctx.arc(cx, cy, cr + 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#cfc6ad';
  ctx.beginPath();
  ctx.arc(cx, cy, cr, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1b1c18';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx, cy - cr * 0.62);
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + cr * 0.4, cy + cr * 0.2);
  ctx.stroke();

  // Baseboard and floor shadow.
  ctx.fillStyle = '#060a0b';
  ctx.fillRect(0, h * 0.9, w, h * 0.1);
  ctx.fillStyle = 'rgba(216,181,82,0.1)';
  ctx.fillRect(0, h * 0.9, w, 3);

  speckle(ctx, w, h, 2600, 0.09);
  return canvas;
}
