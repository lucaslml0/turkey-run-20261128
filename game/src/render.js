// All canvas drawing: farm, barn, kitchen, turkey, farmer, HUD and menus.
// One job: turn a world state into a picture. Nothing here changes state.

import { ESCAPE_DISTANCE, GROUND_Y, PALETTE, STAGES, VIEW } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align, weight) {
  ctx.fillStyle = color;
  ctx.font = `${weight || 'bold'} ${size}px Trebuchet MS, Verdana, sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function drawSky(ctx, stage, time) {
  const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  g.addColorStop(0, STAGES[stage].sky);
  g.addColorStop(1, '#fbe3a1');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, GROUND_Y);
  // Drifting autumn leaves.
  ctx.fillStyle = 'rgba(200, 90, 30, 0.75)';
  for (let i = 0; i < 9; i += 1) {
    const lx = ((i * 173 + time * (18 + i * 3)) % 1360) - 40;
    const ly = 60 + ((i * 97) % 260) + Math.sin(time * 1.4 + i) * 14;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(time * 0.8 + i);
    ctx.fillRect(-5, -3, 10, 6);
    ctx.restore();
  }
  // Low autumn sun.
  ctx.fillStyle = '#ffdf8a';
  ctx.beginPath();
  ctx.arc(1120, 110, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 223, 138, 0.35)';
  ctx.beginPath();
  ctx.arc(1120, 110, 70, 0, Math.PI * 2);
  ctx.fill();
}

function drawBackdrop(ctx, stage, distance) {
  const off = (distance * 28) % 320;
  ctx.fillStyle = STAGES[stage].ground;
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  ctx.fillStyle = STAGES[stage].grass;
  ctx.fillRect(0, GROUND_Y, VIEW.width, 14);
  if (stage === 0) {
    // Fence posts and a red barn on the horizon.
    ctx.fillStyle = '#a3542f';
    for (let x = -off; x < VIEW.width + 40; x += 160) {
      ctx.fillRect(x, GROUND_Y - 46, 10, 46);
      ctx.fillRect(x, GROUND_Y - 40, 160, 8);
    }
    ctx.fillStyle = '#b03a2e';
    ctx.fillRect(980, 380, 220, 220);
    ctx.fillStyle = '#7e2a20';
    ctx.beginPath();
    ctx.moveTo(960, 382);
    ctx.lineTo(1090, 300);
    ctx.lineTo(1220, 382);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f7e8c9';
    ctx.fillRect(1062, 500, 56, 100);
  } else if (stage === 1) {
    // Barn interior: beams, hanging lanterns, hay bales.
    ctx.fillStyle = '#6b4423';
    for (let x = 0; x < VIEW.width; x += 240) ctx.fillRect(x, 0, 26, GROUND_Y);
    ctx.fillStyle = '#ffcf5e';
    for (let x = 120; x < VIEW.width; x += 320) {
      ctx.beginPath();
      ctx.arc(x, 120, 16, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.hay;
    ctx.beginPath();
    ctx.arc(120, GROUND_Y - 30, 52, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(1180, GROUND_Y - 30, 52, Math.PI, 0);
    ctx.fill();
  } else {
    // Kitchen: checkered floor line, a big stove and a window to freedom.
    ctx.fillStyle = '#e8dcc8';
    for (let x = 0; x < VIEW.width; x += 80) {
      ctx.fillStyle = (x / 80) % 2 === 0 ? '#e8dcc8' : '#cbb59a';
      ctx.fillRect(x, GROUND_Y, 80, 120);
    }
    ctx.fillStyle = '#7a4a2b';
    ctx.fillRect(0, 0, VIEW.width, 26);
    ctx.fillStyle = '#bfe3f0';
    ctx.fillRect(1060, 120, 170, 190);
    ctx.strokeStyle = '#7a4a2b';
    ctx.lineWidth = 8;
    ctx.strokeRect(1060, 120, 170, 190);
    ctx.beginPath();
    ctx.moveTo(1145, 120);
    ctx.lineTo(1145, 310);
    ctx.moveTo(1060, 215);
    ctx.lineTo(1230, 215);
    ctx.stroke();
    text(ctx, 'FREEDOM →', 1145, 340, 22, '#3a2410', 'center');
  }
}

function drawTurkey(ctx, t, time, hidden) {
  const x = t.x;
  const y = t.y;
  const bob = t.onGround ? Math.abs(Math.sin(t.runPhase)) * 4 : 0;
  const blink = t.invuln > 0 && Math.floor(time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(x + 32, y + 56 - bob);
  if (hidden) ctx.globalAlpha = 0.35;
  if (blink) ctx.globalAlpha = 0.45;
  if (t.facing < 0) ctx.scale(-1, 1);
  // Tail feathers, fanned.
  ctx.fillStyle = PALETTE.feather;
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.rotate(i * 0.32);
    ctx.beginPath();
    ctx.ellipse(-26, -22, 9, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Body.
  ctx.fillStyle = PALETTE.turkeyBody;
  ctx.beginPath();
  ctx.ellipse(0, -22, 30, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing, flapping with the run.
  ctx.fillStyle = PALETTE.turkeyWing;
  ctx.save();
  ctx.translate(-4, -20);
  ctx.rotate(Math.sin(t.runPhase * 2) * 0.5 - 0.3);
  ctx.beginPath();
  ctx.ellipse(-8, 0, 18, 10, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Neck and head.
  ctx.fillStyle = PALETTE.turkeyHead;
  ctx.beginPath();
  ctx.ellipse(24, -48, 10, 18, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(30, -62, 11, 0, Math.PI * 2);
  ctx.fill();
  // Wattle and beak.
  ctx.fillStyle = PALETTE.turkeyWattle;
  ctx.beginPath();
  ctx.ellipse(34, -52, 4, 8, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.turkeyBeak;
  ctx.beginPath();
  ctx.moveTo(38, -64);
  ctx.lineTo(52, -60);
  ctx.lineTo(38, -56);
  ctx.closePath();
  ctx.fill();
  // Eye.
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(32, -65, 2.6, 0, Math.PI * 2);
  ctx.fill();
  // Legs, scrambling.
  ctx.strokeStyle = '#e67e22';
  ctx.lineWidth = 4;
  const legSwing = t.onGround ? Math.sin(t.runPhase * 2) * 8 : 6;
  ctx.beginPath();
  ctx.moveTo(-8, 0);
  ctx.lineTo(-8 + legSwing, 10);
  ctx.moveTo(8, 0);
  ctx.lineTo(8 - legSwing, 10);
  ctx.stroke();
  ctx.restore();
}

function drawFarmer(ctx, f, time) {
  const x = f.x;
  const y = f.y;
  ctx.save();
  ctx.translate(x + 36, y + 96);
  if (f.tripTimer > 0) {
    // Flat on his face, boots in the air — comic timing.
    ctx.rotate(-Math.PI / 2.3);
    ctx.translate(10, 30);
  }
  const stride = f.mode === 'chase' || f.mode === 'lunge' ? Math.sin(f.stepPhase) * 10 : 0;
  // Legs.
  ctx.strokeStyle = PALETTE.farmerOveralls;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-8, -34);
  ctx.lineTo(-8 + stride, 0);
  ctx.moveTo(8, -34);
  ctx.lineTo(8 - stride, 0);
  ctx.stroke();
  // Body: overalls and shirt.
  ctx.fillStyle = PALETTE.farmerShirt;
  roundRect(ctx, -24, -78, 48, 48, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerOveralls;
  ctx.fillRect(-24, -56, 48, 26);
  // Arms reaching for the turkey.
  ctx.strokeStyle = PALETTE.farmerShirt;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(18, -66);
  ctx.lineTo(40, -52 + (f.mode === 'lunge' ? -8 : 0));
  ctx.moveTo(18, -58);
  ctx.lineTo(38, -38);
  ctx.stroke();
  // Head, hat and moustache.
  ctx.fillStyle = PALETTE.farmerSkin;
  ctx.beginPath();
  ctx.arc(0, -88, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerHat;
  ctx.beginPath();
  ctx.ellipse(0, -100, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-13, -116, 26, 18);
  ctx.fillStyle = '#5b4636';
  ctx.fillRect(-12, -80, 24, 5);
  ctx.fillStyle = '#fff';
  ctx.fillRect(6, -94, 5, 5);
  ctx.fillRect(-11, -94, 5, 5);
  ctx.restore();
  // Speech bubble: "?" while searching, "!" while lunging.
  if (f.mode === 'search' || f.mode === 'lunge') {
    const bx = x + 52;
    const by = y - 34;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(bx, by, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3a2410';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, f.mode === 'search' ? '?' : '!', bx, by + 1, 26, '#c0392b', 'center');
  }
}

function drawItem(ctx, it, time) {
  const bob = it.kind === 'corn' || it.kind === 'feather' ? Math.sin(it.bob) * 5 : 0;
  if (it.kind === 'corn') {
    ctx.save();
    ctx.translate(it.x + 17, it.y + 17 + bob);
    ctx.fillStyle = '#7a9a3d';
    ctx.beginPath();
    ctx.ellipse(0, -12, 6, 14, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.corn;
    roundRect(ctx, -11, -12, 22, 26, 9);
    ctx.fill();
    ctx.fillStyle = '#d9a520';
    for (let r = -1; r <= 1; r += 1) ctx.fillRect(-9, r * 8, 18, 2);
    ctx.restore();
  } else if (it.kind === 'feather') {
    ctx.save();
    ctx.translate(it.x + 15, it.y + 13 + bob);
    ctx.rotate(Math.sin(time * 2 + it.x) * 0.3);
    ctx.fillStyle = PALETTE.feather;
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(0, 14);
    ctx.stroke();
    ctx.restore();
  } else if (it.kind === 'fence') {
    ctx.fillStyle = '#8a5a28';
    ctx.fillRect(it.x, it.y, 8, it.height);
    ctx.fillRect(it.x + it.width - 8, it.y, 8, it.height);
    ctx.fillRect(it.x, it.y + 8, it.width, 8);
    ctx.fillRect(it.x, it.y + 28, it.width, 8);
    text(ctx, 'FENCE', it.x + it.width / 2, it.y - 12, 11, '#5b4636', 'center');
  } else if (it.kind === 'puddle') {
    ctx.fillStyle = '#7fb3d5';
    ctx.beginPath();
    ctx.ellipse(it.x + it.width / 2, it.y + 5, it.width / 2, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a8cce0';
    ctx.beginPath();
    ctx.ellipse(it.x + it.width / 2 - 20, it.y + 4, 22, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (it.kind === 'pumpkin') {
    ctx.save();
    ctx.translate(it.x + 23, it.y + 22);
    ctx.rotate(it.spin || 0);
    ctx.fillStyle = '#e67e22';
    ctx.beginPath();
    ctx.ellipse(0, 0, 23, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b45a12';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 20, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#6b7f33';
    ctx.fillRect(-3, -26, 6, 10);
    ctx.restore();
  } else if (it.kind === 'knife') {
    ctx.save();
    ctx.translate(it.x + 13, it.y + 42);
    ctx.rotate(it.spin || 0);
    ctx.fillStyle = PALETTE.knife;
    ctx.beginPath();
    ctx.moveTo(-13, -30);
    ctx.lineTo(13, -42);
    ctx.lineTo(13, 10);
    ctx.lineTo(-13, 22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5b4636';
    ctx.fillRect(-13, 22, 26, 18);
    ctx.restore();
  } else if (it.kind === 'oven') {
    ctx.fillStyle = PALETTE.oven;
    roundRect(ctx, it.x, it.y, it.width, it.height, 8);
    ctx.fill();
    ctx.fillStyle = '#2b2e33';
    ctx.fillRect(it.x + 14, it.y + 18, it.width - 28, 44);
    const flame = 10 + Math.sin(it.flame || 0) * 6;
    ctx.fillStyle = PALETTE.fire;
    ctx.beginPath();
    ctx.moveTo(it.x + 22, it.y + 58);
    ctx.quadraticCurveTo(it.x + 34, it.y + 58 - flame - 14, it.x + 46, it.y + 58);
    ctx.moveTo(it.x + 62, it.y + 58);
    ctx.quadraticCurveTo(it.x + 74, it.y + 58 - flame - 18, it.x + 86, it.y + 58);
    ctx.fill();
    ctx.fillStyle = '#ffdf8a';
    ctx.beginPath();
    ctx.arc(it.x + 34, it.y + 52, 4, 0, Math.PI * 2);
    ctx.arc(it.x + 74, it.y + 50, 4, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, 'HOT OVEN!', it.x + it.width / 2, it.y - 12, 13, '#c0392b', 'center');
  } else if (it.kind === 'hay') {
    ctx.fillStyle = PALETTE.hay;
    ctx.beginPath();
    ctx.ellipse(it.x + 55, it.y + 62, 55, 34, 0, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = '#b8912f';
    ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(it.x + 55 + i * 16, it.y + 62);
      ctx.lineTo(it.x + 55 + i * 20, it.y + 34);
      ctx.stroke();
    }
    text(ctx, 'HIDE!', it.x + 55, it.y - 12, 12, '#5b4636', 'center');
  }
}

function drawHud(ctx, state) {
  ctx.fillStyle = 'rgba(255, 243, 214, 0.92)';
  roundRect(ctx, 16, 14, 420, 66, 12);
  ctx.fill();
  ctx.strokeStyle = '#b8912f';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, `SCORE ${Math.floor(state.score)}`, 32, 38, 24, PALETTE.text);
  text(ctx, `${Math.floor(state.distance)}m / ${ESCAPE_DISTANCE}m`, 32, 64, 18, '#7a5a2e');
  // Progress bar to freedom.
  ctx.fillStyle = '#d9c49a';
  roundRect(ctx, 452, 24, 300, 18, 9);
  ctx.fill();
  ctx.fillStyle = '#7a9a3d';
  const w = Math.min(1, state.distance / ESCAPE_DISTANCE) * 300;
  roundRect(ctx, 452, 24, Math.max(10, w), 18, 9);
  ctx.fill();
  text(ctx, STAGES[state.stage].name, 452, 62, 18, PALETTE.text);
  // Lives as little turkey heads.
  for (let i = 0; i < 3; i += 1) {
    const lx = 1090 + i * 56;
    ctx.fillStyle = i < state.lives ? PALETTE.turkeyHead : '#cbb59a';
    ctx.beginPath();
    ctx.arc(lx, 44, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < state.lives ? PALETTE.turkeyWattle : '#b09a7a';
    ctx.beginPath();
    ctx.ellipse(lx + 4, 58, 5, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  text(ctx, 'LIVES', 1030, 44, 16, PALETTE.text, 'right');
  // Gap to the farmer.
  const gapText = state.farmer.mode === 'search' ? 'HIDDEN — he lost you!' : `Farmer ${Math.max(0, Math.round(state.gap / 28))}m behind`;
  text(ctx, gapText, VIEW.width - 24, 96, 17, state.farmer.mode === 'search' ? '#2e7d32' : '#c0392b', 'right');
  if (state.messageTimer > 0 && state.message) {
    ctx.fillStyle = 'rgba(58, 36, 16, 0.85)';
    roundRect(ctx, VIEW.width / 2 - 260, 100, 520, 40, 10);
    ctx.fill();
    text(ctx, state.message, VIEW.width / 2, 121, 19, '#ffe9b0', 'center');
  }
  // Controls hint, small and out of the way.
  text(ctx, '← → move · ↑ / Space jump · ↓ hide in hay · Shift dash · M mute', 24, VIEW.height - 18, 14, 'rgba(58,36,16,0.65)');
}

function drawTitle(ctx, state, best) {
  ctx.fillStyle = 'rgba(58, 24, 8, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 240, 110, 800, 420, 24);
  ctx.fill();
  ctx.strokeStyle = '#b8912f';
  ctx.lineWidth = 4;
  ctx.stroke();
  text(ctx, "GOBBLE'S", 640, 190, 64, '#c0392b', 'center');
  text(ctx, 'GREAT ESCAPE', 640, 252, 64, PALETTE.text, 'center');
  text(ctx, 'A turkey, a farmer, and one Thanksgiving dinner to dodge.', 640, 306, 21, '#7a5a2e', 'center');
  text(ctx, 'Run the farmyard, the barn and the kitchen —', 640, 336, 19, '#7a5a2e', 'center');
  text(ctx, 'out the window before Farmer Barnaby catches you.', 640, 362, 19, '#7a5a2e', 'center');
  ctx.fillStyle = '#c0392b';
  roundRect(ctx, 490, 392, 300, 58, 14);
  ctx.fill();
  text(ctx, '▶  START THE RUN', 640, 422, 24, '#fff', 'center');
  text(ctx, 'Arrows / WASD to move · Space to jump · Down to hide in hay · Shift to dash', 640, 478, 16, '#7a5a2e', 'center');
  if (best > 0) text(ctx, `Best score so far: ${best}`, 640, 506, 18, PALETTE.text, 'center');
}

function drawOver(ctx, state) {
  ctx.fillStyle = state.escaped ? 'rgba(46, 125, 50, 0.5)' : 'rgba(120, 20, 10, 0.5)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 290, 150, 700, 380, 24);
  ctx.fill();
  ctx.strokeStyle = '#b8912f';
  ctx.lineWidth = 4;
  ctx.stroke();
  if (state.escaped) {
    text(ctx, 'ESCAPED!', 640, 220, 64, '#2e7d32', 'center');
    text(ctx, state.cause, 640, 276, 22, PALETTE.text, 'center');
    text(ctx, 'Gobble lives to gobble another day.', 640, 308, 19, '#7a5a2e', 'center');
  } else {
    text(ctx, 'CAUGHT!', 640, 220, 64, '#c0392b', 'center');
    text(ctx, state.cause, 640, 276, 22, PALETTE.text, 'center');
    text(ctx, 'Thanksgiving dinner is served… next time, run faster.', 640, 308, 19, '#7a5a2e', 'center');
  }
  text(ctx, `Score ${Math.floor(state.score)}   ·   Distance ${Math.floor(state.distance)}m`, 640, 352, 24, PALETTE.text, 'center');
  text(ctx, `Best score: ${Math.floor(Math.max(state.best, state.score))}`, 640, 386, 18, '#7a5a2e', 'center');
  ctx.fillStyle = '#2e7d32';
  roundRect(ctx, 490, 414, 300, 56, 14);
  ctx.fill();
  text(ctx, '↻  RUN AGAIN  (R)', 640, 443, 22, '#fff', 'center');
  text(ctx, 'Press R or click the button to run again.', 640, 500, 16, '#7a5a2e', 'center');
}

export function render(ctx, screen, state, best) {
  drawSky(ctx, state.stage, state.time);
  drawBackdrop(ctx, state.stage, state.distance);
  for (const it of state.items) drawItem(ctx, it, state.time);
  if (state.farmer.mode === 'search' && state.turkey.hidden) {
    // The turkey is tucked inside the haystack: draw the hay over it.
  }
  drawTurkey(ctx, state.turkey, state.time, state.turkey.hidden);
  drawFarmer(ctx, state.farmer, state.time);
  if (screen === SCREEN_PLAY) drawHud(ctx, state);
  if (screen === SCREEN_TITLE) drawTitle(ctx, state, best);
  if (screen === SCREEN_OVER) drawOver(ctx, state);
}
