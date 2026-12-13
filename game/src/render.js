// Lanterntide rendering: a painted cross-section of the lake — sky and dock
// above, the underwater world below, so the line and the fish are always seen.
// Every pixel is canvas code; there are no image assets.

import { VIEW, SPOTS, BAITS, GEAR, RARITY, GOLDEN_GOAL_COINS, speciesById, spotById, baitById } from './config.js';
import { clockLabel, hourOfDay, unsoldValue, dayWorth, totalCaught, tensionBand, dayGrade } from './sim.js';

const { width: W, height: H, waterY } = VIEW;
const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

function lerp(a, b, t) { return a + (b - a) * t; }
function mix(c1, c2, t) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const a = p(c1), b = p(c2);
  return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`;
}
function skyPalette(hour) {
  // dawn (6) -> noon (12.5) -> dusk (19)
  if (hour < 12.5) { const t = (hour - 6) / 6.5;
    return { top: mix('#5a7fa8', '#4a9fd8', t), mid: mix('#e8a37c', '#a8d8f0', t),
             low: mix('#ffd9a0', '#e8f4f8', t), sun: '#ffd97a', hill: mix('#4a6a72', '#5d8a72', t) }; }
  const t = (hour - 12.5) / 6.5;
  return { top: mix('#4a9fd8', '#3d4a7a', t), mid: mix('#a8d8f0', '#c97a6a', t),
           low: mix('#e8f4f8', '#ffb37a', t), sun: mix('#fff3c0', '#ff9a5c', t), hill: mix('#5d8a72', '#3d4a5e', t) };
}

export function text(ctx, str, x, y, size, color = '#fff', align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
export function panel(ctx, x, y, w, h, fill = 'rgba(13,34,46,0.92)') {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 16);
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,122,0.55)'; ctx.lineWidth = 2; ctx.stroke();
}
function chip(ctx, x, y, label, value, color = '#ffd97a') {
  ctx.beginPath(); ctx.roundRect(x, y, 132, 44, 10);
  ctx.fillStyle = 'rgba(10,28,40,0.72)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1; ctx.stroke();
  text(ctx, label, x + 66, y + 13, 11, '#b9d4de', 'center', 700);
  text(ctx, value, x + 66, y + 32, value.length > 10 ? 15.5 : 19, color, 'center', 800);
}

export function drawSky(ctx, state, t) {
  const hour = hourOfDay(state);
  const pal = skyPalette(hour);
  const g = ctx.createLinearGradient(0, 0, 0, waterY);
  g.addColorStop(0, pal.top); g.addColorStop(0.62, pal.mid); g.addColorStop(1, pal.low);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, waterY);
  // sun travels the arc of the day
  const st = (hour - 6) / 13;
  const sx = lerp(180, 1120, st), sy = 250 - Math.sin(st * Math.PI) * 175;
  const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 130);
  glow.addColorStop(0, 'rgba(255,225,150,0.85)'); glow.addColorStop(1, 'rgba(255,225,150,0)');
  ctx.fillStyle = glow; ctx.fillRect(sx - 140, sy - 140, 280, 280);
  ctx.beginPath(); ctx.arc(sx, sy, 30, 0, Math.PI * 2); ctx.fillStyle = pal.sun; ctx.fill();
  // clouds drift with the wind
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + t * (4 + state.wind * 7)) % (W + 260)) - 130;
    const cy = 52 + (i % 3) * 42, s = 0.7 + (i % 3) * 0.28;
    for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [8, -14, 26]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx * s, cy + dy * s, r * s * 1.5, r * s * 0.62, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // far hills and pine shore
  ctx.fillStyle = pal.hill;
  ctx.beginPath(); ctx.moveTo(0, waterY);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, waterY - 46 - Math.sin(x * 0.006 + 2) * 30 - Math.sin(x * 0.017) * 12);
  ctx.lineTo(W, waterY); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(24,52,48,0.85)';
  for (let i = 0; i < 26; i++) {
    const x = 330 + i * 38 + Math.sin(i * 7.3) * 9, h = 34 + ((i * 37) % 30);
    ctx.beginPath(); ctx.moveTo(x, waterY - 34); ctx.lineTo(x + 11, waterY - 34 - h); ctx.lineTo(x + 22, waterY - 34); ctx.closePath(); ctx.fill();
  }
  // birds
  ctx.strokeStyle = 'rgba(30,50,66,0.75)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const bx = ((i * 340 + t * 26) % (W + 120)) - 60, by = 86 + i * 26 + Math.sin(t * 2 + i) * 5;
    const flap = Math.sin(t * 7 + i * 2) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap); ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap); ctx.stroke();
  }
}

export function drawWater(ctx, state, t) {
  const hour = hourOfDay(state);
  const dusk = Math.max(0, (hour - 15.5) / 3.5);
  const g = ctx.createLinearGradient(0, waterY, 0, H);
  g.addColorStop(0, mix('#3f9db8', '#2e6a8c', dusk));
  g.addColorStop(0.35, mix('#247a9c', '#1c4e72', dusk));
  g.addColorStop(1, mix('#0e3d5c', '#0a2a48', dusk));
  ctx.fillStyle = g; ctx.fillRect(0, waterY, W, H - waterY);
  // sun glitter path
  const st = (hour - 6) / 13, sx = lerp(180, 1120, st);
  ctx.fillStyle = 'rgba(255,230,160,0.20)';
  for (let i = 0; i < 46; i++) {
    const y = waterY + 8 + (i * 53) % 150;
    const wob = Math.sin(t * 2.4 + i * 1.7) * (10 + i);
    ctx.beginPath(); ctx.ellipse(sx + wob, y, 26 - (y - waterY) * 0.09, 2.6, 0, 0, Math.PI * 2); ctx.fill();
  }
  // light rays slanting down
  ctx.fillStyle = 'rgba(190,240,255,0.07)';
  for (let i = 0; i < 5; i++) {
    const x = 420 + i * 190 + Math.sin(t * 0.4 + i) * 16;
    ctx.beginPath(); ctx.moveTo(x, waterY); ctx.lineTo(x + 70, waterY);
    ctx.lineTo(x + 190, H); ctx.lineTo(x + 60, H); ctx.closePath(); ctx.fill();
  }
  // surface waves
  for (let row = 0; row < 3; row++) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const y = waterY + row * 9 + Math.sin(x * 0.035 + t * (2.2 - row * 0.5) + row * 2) * 3.2;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.strokeStyle = `rgba(230,250,255,${0.75 - row * 0.22})`; ctx.lineWidth = 2.6 - row * 0.6; ctx.stroke();
  }
  // lake bed, rocks, weed, sunken pier posts, the lantern glow in the deep
  ctx.fillStyle = '#274b52';
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, H - 26 - Math.sin(x * 0.011 + 1) * 16);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 9; i++) {
    const x = 380 + i * 105 + Math.sin(i * 5.1) * 22;
    ctx.fillStyle = '#3a5f66';
    ctx.beginPath(); ctx.ellipse(x, H - 34, 34 + (i % 3) * 13, 17, 0, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = 'rgba(90,180,130,0.8)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (let k = 0; k < 4; k++) {
      const wx = x - 22 + k * 14;
      ctx.beginPath(); ctx.moveTo(wx, H - 30);
      ctx.quadraticCurveTo(wx + Math.sin(t * 1.6 + i + k) * 12, H - 86, wx + Math.sin(t * 1.6 + i + k + 1) * 20, H - 128 - (k % 2) * 26);
      ctx.stroke();
    }
  }
  if (state.spotId === 'pier') {
    ctx.fillStyle = 'rgba(74,56,40,0.9)';
    for (const x of [620, 760, 900]) { ctx.fillRect(x, waterY + 6, 20, 250); ctx.fillRect(x - 8, waterY + 60, 36, 12); }
  }
  if (state.spotId === 'hole') {
    const glow = ctx.createRadialGradient(1010, 610, 6, 1010, 610, 190);
    glow.addColorStop(0, 'rgba(255,205,110,0.5)'); glow.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = glow; ctx.fillRect(800, 400, 420, 320);
    ctx.fillStyle = '#ffd97a'; ctx.beginPath(); ctx.arc(1010, 610, 7 + Math.sin(t * 3) * 1.6, 0, Math.PI * 2); ctx.fill();
  }
  // reeds and lily pads at the shallows
  ctx.strokeStyle = '#4a8a5c'; ctx.lineWidth = 4;
  for (let i = 0; i < 14; i++) {
    const x = 318 + i * 17 + Math.sin(i * 3.7) * 5;
    ctx.beginPath(); ctx.moveTo(x, waterY + 26);
    ctx.quadraticCurveTo(x + Math.sin(t * 1.8 + i) * 7, waterY - 40, x + Math.sin(t * 1.8 + i + 0.6) * 13, waterY - 82 - (i % 4) * 13);
    ctx.stroke();
  }
  for (const [x, y, r] of [[560, waterY + 16, 30], [640, waterY + 24, 22], [1080, waterY + 18, 27]]) {
    ctx.fillStyle = '#3f8a5c';
    ctx.beginPath(); ctx.ellipse(x + Math.sin(t + x) * 3, y + Math.sin(t * 2 + x) * 2, r, r * 0.32, 0, 0.3, Math.PI * 2 - 0.3); ctx.lineTo(x, y); ctx.fill();
  }
  ctx.fillStyle = '#f2a7c3';
  ctx.beginPath(); ctx.ellipse(560, waterY + 6, 9, 7, 0, 0, Math.PI * 2); ctx.fill();
}

// One fish, drawn to look like its species: body, belly, fins, tail, pattern.
export function drawFish(ctx, x, y, size, species, dir = -1, flap = 0, alpha = 1) {
  const len = size * (species.long ? 1.65 : 1.25), hgt = size * 0.62;
  ctx.save();
  ctx.translate(x, y); ctx.scale(dir, 1); ctx.globalAlpha = alpha;
  ctx.rotate(Math.sin(flap) * 0.06);
  // tail
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.lineTo(-len * 0.78, -hgt * (0.75 + Math.sin(flap * 2) * 0.18));
  ctx.lineTo(-len * 0.68, 0);
  ctx.lineTo(-len * 0.78, hgt * (0.75 - Math.sin(flap * 2) * 0.18));
  ctx.closePath(); ctx.fill();
  // dorsal + pectoral fins
  ctx.beginPath(); ctx.moveTo(-len * 0.1, -hgt * 0.42);
  ctx.quadraticCurveTo(len * 0.08, -hgt * 0.95, len * 0.3, -hgt * 0.4); ctx.closePath(); ctx.fill();
  // body
  const g = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  g.addColorStop(0, species.body); g.addColorStop(0.72, species.body); g.addColorStop(1, species.belly);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-len * 0.5, 0);
  ctx.quadraticCurveTo(-len * 0.1, -hgt * 0.58, len * 0.34, -hgt * 0.34);
  ctx.quadraticCurveTo(len * 0.56, -hgt * 0.1, len * 0.56, 0);
  ctx.quadraticCurveTo(len * 0.56, hgt * 0.14, len * 0.32, hgt * 0.36);
  ctx.quadraticCurveTo(-len * 0.1, hgt * 0.58, -len * 0.5, 0);
  ctx.fill();
  ctx.clip();
  ctx.strokeStyle = species.stripe; ctx.fillStyle = species.stripe;
  if (species.pattern === 'bars') {
    ctx.globalAlpha = alpha * 0.55;
    for (let i = 0; i < 4; i++) ctx.fillRect(-len * 0.28 + i * len * 0.19, -hgt / 2, len * 0.07, hgt);
  } else if (species.pattern === 'stripe') {
    ctx.globalAlpha = alpha * 0.7; ctx.fillRect(-len * 0.5, -hgt * 0.09, len, hgt * 0.18);
  } else if (species.pattern === 'spots') {
    ctx.globalAlpha = alpha * 0.65;
    for (let i = 0; i < 14; i++) {
      const px = -len * 0.42 + ((i * 37) % 80) / 80 * len * 0.85;
      const py = Math.sin(i * 2.9) * hgt * 0.3;
      ctx.beginPath(); ctx.arc(px, py, size * 0.045, 0, Math.PI * 2); ctx.fill();
    }
  } else if (species.pattern === 'scales') {
    ctx.globalAlpha = alpha * 0.4; ctx.lineWidth = 2;
    for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) {
      ctx.beginPath(); ctx.arc(-len * 0.36 + i * len * 0.15, -hgt * 0.24 + r * hgt * 0.24, size * 0.11, 0.2, Math.PI - 0.2); ctx.stroke();
    }
  } else if (species.pattern === 'plates') {
    ctx.globalAlpha = alpha * 0.75;
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(-len * 0.36 + i * len * 0.15, -hgt * 0.16, size * 0.055, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.restore();
  ctx.save();
  ctx.translate(x, y); ctx.scale(dir, 1); ctx.globalAlpha = alpha;
  ctx.fillStyle = species.fin;
  ctx.beginPath(); ctx.ellipse(len * 0.08, hgt * 0.22, len * 0.16, hgt * 0.2, 0.7 + Math.sin(flap * 2) * 0.3, 0, Math.PI * 2); ctx.fill();
  if (species.pattern === 'whiskers') {
    ctx.strokeStyle = species.stripe; ctx.lineWidth = Math.max(2, size * 0.03); ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(len * 0.5, hgt * 0.08 * s);
      ctx.quadraticCurveTo(len * 0.78, hgt * 0.3 * s + Math.sin(flap * 2 + s) * 4, len * 0.92, hgt * 0.12 * s); ctx.stroke();
    }
  }
  // gill + eye + mouth
  ctx.strokeStyle = 'rgba(20,40,50,0.35)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(len * 0.3, 0, hgt * 0.34, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(len * 0.4, -hgt * 0.14, size * 0.075, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#14242e'; ctx.beginPath(); ctx.arc(len * 0.43, -hgt * 0.14, size * 0.04, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,40,50,0.55)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(len * 0.52, hgt * 0.06, size * 0.06, 0.4, 2.4); ctx.stroke();
  ctx.restore();
}

export function rodTip(state, t) {
  const bend = state.phase === 'fight' && state.hooked ? state.hooked.tension / 100
    : state.phase === 'charging' ? state.power * 0.7 : 0.12 + Math.sin(t * 1.7) * 0.03;
  return { x: 352 - bend * 46, y: 196 + bend * 58, bend };
}

export function drawDockAndAngler(ctx, state, t) {
  // dock planks and posts
  ctx.fillStyle = '#6a4a32'; ctx.fillRect(0, waterY - 16, 316, 18);
  ctx.fillStyle = '#7d5a3c';
  for (let x = 4; x < 316; x += 44) ctx.fillRect(x, waterY - 16, 38, 7);
  ctx.fillStyle = '#54382a';
  for (const x of [36, 168, 288]) ctx.fillRect(x, waterY, 16, 150);
  // lantern post — the namesake, lit as dusk falls
  const hour = hourOfDay(state);
  const lit = Math.min(1, Math.max(0.15, (hour - 15) / 3.4));
  ctx.fillStyle = '#4a3628'; ctx.fillRect(58, waterY - 128, 8, 114); ctx.fillRect(58, waterY - 128, 34, 7);
  const lg = ctx.createRadialGradient(86, waterY - 104, 4, 86, waterY - 104, 90 * lit + 20);
  lg.addColorStop(0, `rgba(255,205,110,${0.75 * lit})`); lg.addColorStop(1, 'rgba(255,205,110,0)');
  ctx.fillStyle = lg; ctx.fillRect(-10, waterY - 220, 220, 220);
  ctx.fillStyle = '#2e3d46'; ctx.fillRect(76, waterY - 120, 20, 30);
  ctx.fillStyle = mix('#8a9aa2', '#ffd97a', lit); ctx.fillRect(80, waterY - 115, 12, 20);
  // wind flag
  ctx.strokeStyle = '#4a3628'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(292, waterY - 16); ctx.lineTo(292, waterY - 96); ctx.stroke();
  ctx.fillStyle = '#e86a5c';
  const fw = 34 * Math.abs(state.wind) + 8, fd = state.wind >= 0 ? 1 : -1;
  ctx.beginPath(); ctx.moveTo(292, waterY - 96);
  ctx.quadraticCurveTo(292 + fd * fw * 0.6, waterY - 90 + Math.sin(t * 6) * 3, 292 + fd * fw, waterY - 86 + Math.sin(t * 6 + 1) * 4);
  ctx.lineTo(292, waterY - 78); ctx.closePath(); ctx.fill();
  // cooler box beside the angler, lid ajar when fish are inside
  ctx.fillStyle = '#3d7a8c'; ctx.beginPath(); ctx.roundRect(96, waterY - 52, 64, 38, 6); ctx.fill();
  ctx.fillStyle = '#dfe9ec'; ctx.beginPath(); ctx.roundRect(92, waterY - 60, 72, 12, 5); ctx.fill();
  if (state.catches.length) text(ctx, `${state.catches.length}`, 128, waterY - 32, 20, '#fff', 'center', 800);

  // the angler: boots, coat, hat, arms to the rod
  const ax = 212, ay = waterY - 16;
  const lean = state.phase === 'fight' ? -7 : state.phase === 'charging' ? state.power * 6 : Math.sin(t * 1.4) * 1.6;
  ctx.strokeStyle = '#33424e'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax - 4, ay - 52); ctx.lineTo(ax - 14, ay - 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 6, ay - 52); ctx.lineTo(ax + 20, ay - 2); ctx.stroke();
  ctx.fillStyle = '#2a2f36';
  ctx.fillRect(ax - 26, ay - 8, 24, 8); ctx.fillRect(ax + 12, ay - 8, 24, 8);
  const coat = ctx.createLinearGradient(ax, ay - 128, ax, ay - 44);
  coat.addColorStop(0, '#d97a3d'); coat.addColorStop(1, '#b85a2e');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(ax - 20 + lean * 0.4, ay - 46);
  ctx.quadraticCurveTo(ax - 24 + lean, ay - 104, ax - 8 + lean, ay - 124);
  ctx.lineTo(ax + 20 + lean, ay - 122);
  ctx.quadraticCurveTo(ax + 28 + lean * 0.4, ay - 84, ax + 22, ay - 46);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a4630'; ctx.fillRect(ax - 20, ay - 56, 44, 8);
  // head + wide hat
  ctx.fillStyle = '#e8b48c'; ctx.beginPath(); ctx.arc(ax + 6 + lean, ay - 140, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5d7a4a';
  ctx.beginPath(); ctx.ellipse(ax + 6 + lean, ay - 152, 30, 8, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(ax + 6 + lean, ay - 158, 17, 12, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#33424e'; ctx.beginPath(); ctx.arc(ax + 16 + lean, ay - 140, 2.6, 0, Math.PI * 2); ctx.fill();
  // rod, bending under charge or a fighting fish
  const tip = rodTip(state, t);
  const handX = ax + 34 + lean, handY = ay - 96;
  ctx.strokeStyle = '#e8b48c'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(ax + 14 + lean, ay - 112); ctx.quadraticCurveTo(ax + 34 + lean, ay - 104, handX, handY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 8 + lean, ay - 104); ctx.quadraticCurveTo(ax + 26 + lean, ay - 88, handX - 12, handY + 12); ctx.stroke();
  ctx.strokeStyle = '#5a3d2a'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(handX - 26, handY + 20); ctx.lineTo(handX + 4, handY - 4); ctx.stroke();
  ctx.strokeStyle = '#7a5236'; ctx.lineWidth = 4.4;
  ctx.beginPath(); ctx.moveTo(handX, handY);
  ctx.quadraticCurveTo((handX + tip.x) / 2, Math.min(handY, tip.y) - 26 + tip.bend * 30, tip.x, tip.y); ctx.stroke();
  ctx.fillStyle = '#c9d4d9'; ctx.beginPath(); ctx.arc(handX - 4, handY + 10, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5d707c'; ctx.beginPath(); ctx.arc(handX - 4, handY + 10, 4, 0, Math.PI * 2); ctx.fill();
  return tip;
}

export function drawLineAndBobber(ctx, tip, bobber, hook, tension, t) {
  const sag = Math.max(2, 46 - tension * 0.45);
  ctx.strokeStyle = tension > 82 ? 'rgba(255,150,130,0.95)' : 'rgba(245,250,255,0.92)';
  ctx.lineWidth = tension > 60 ? 2.6 : 2;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + bobber.x) / 2, Math.max(tip.y, bobber.y) + sag, bobber.x, bobber.y);
  ctx.stroke();
  if (hook) {
    ctx.strokeStyle = 'rgba(220,240,250,0.75)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(bobber.x, bobber.y);
    ctx.quadraticCurveTo(bobber.x + Math.sin(t * 2) * 8, (bobber.y + hook.y) / 2, hook.x, hook.y); ctx.stroke();
    // the bait itself, glowing if it is a lure
    ctx.fillStyle = '#ffd97a'; ctx.beginPath(); ctx.arc(hook.x, hook.y, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#dfe9ec'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(hook.x + 3, hook.y + 5, 6, 0.4, 2.8); ctx.stroke();
  }
  // bobber: red over white, riding the waves
  ctx.save(); ctx.translate(bobber.x, bobber.y); ctx.rotate(Math.sin(t * 2.6) * 0.14);
  ctx.fillStyle = '#f4f1e8'; ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#e84a3d'; ctx.beginPath(); ctx.arc(0, 0, 11, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-3.5, -5, 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a2e26'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, -20); ctx.stroke();
  ctx.fillStyle = '#ffd97a'; ctx.beginPath(); ctx.arc(0, -22, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(230,250,255,0.55)'; ctx.lineWidth = 2;
  for (let i = 0; i < 2; i++) {
    const r = 18 + ((t * 26 + i * 17) % 34);
    ctx.globalAlpha = 1 - r / 56;
    ctx.beginPath(); ctx.ellipse(bobber.x, waterY + 5, r, r * 0.24, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export function drawHUD(ctx, state, t) {
  chip(ctx, 16, 14, 'CLOCK', clockLabel(state), '#fff');
  chip(ctx, 158, 14, 'CAUGHT', `${totalCaught(state)} fish`, '#8fd98a');
  chip(ctx, 300, 14, 'COINS', `${state.coins}`, '#ffd97a');
  chip(ctx, 442, 14, 'IN COOLER', `${unsoldValue(state)}c`, '#6fc3ff');
  chip(ctx, 584, 14, 'DAY WORTH', `${dayWorth(state)}c`, '#ffb37a');
  // golden goal progress
  const gx = 742, gw = 250;
  ctx.beginPath(); ctx.roundRect(gx, 14, gw, 44, 10);
  ctx.fillStyle = 'rgba(10,28,40,0.72)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1; ctx.stroke();
  text(ctx, `GOLDEN DAY GOAL  ${Math.min(dayWorth(state), GOLDEN_GOAL_COINS)} / ${GOLDEN_GOAL_COINS}c`, gx + gw / 2, 27, 11.5, '#b9d4de', 'center');
  ctx.beginPath(); ctx.roundRect(gx + 12, 40, gw - 24, 9, 5); ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
  ctx.beginPath(); ctx.roundRect(gx + 12, 40, (gw - 24) * Math.min(1, dayWorth(state) / GOLDEN_GOAL_COINS), 9, 5);
  ctx.fillStyle = '#ffd97a'; ctx.fill();
  chip(ctx, 1006, 14, 'SPOT  [1-3]', { shallows: 'Shallows', pier: 'Sunken Pier', hole: 'Lantern Hole' }[state.spotId], '#fff');
  chip(ctx, 1148 - 16, 14, 'BAIT  [Q]', baitById(state.baitId).name.replace('Garden ', '').replace('River ', ''), '#f2a7c3');
  if (state.messageTimer > 0 && state.message) {
    ctx.globalAlpha = Math.min(1, state.messageTimer);
    panel(ctx, W / 2 - 300, 68, 600, 42, 'rgba(13,34,46,0.85)');
    text(ctx, state.message, W / 2, 89, 19, '#fff', 'center', 700);
    ctx.globalAlpha = 1;
  }
}

export function drawPowerMeter(ctx, state) {
  const x = 430, y = H - 74, w = 420, h = 30;
  panel(ctx, x - 16, y - 40, w + 32, 92);
  text(ctx, 'CAST POWER — release in the golden band!', x + w / 2, y - 20, 16, '#fff', 'center');
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 9); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
  ctx.fillStyle = 'rgba(255,217,122,0.5)';
  ctx.fillRect(x + w * 0.78, y, w * 0.14, h);
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, '#6fc3ff'); g.addColorStop(0.75, '#8fd98a'); g.addColorStop(1, '#e84a3d');
  ctx.beginPath(); ctx.roundRect(x, y, w * state.power, h, 9); ctx.fillStyle = g; ctx.fill();
  text(ctx, `${Math.round(state.power * 100)}%`, x + w / 2, y + h / 2 + 1, 17, '#10222e', 'center', 800);
}

export function drawTensionMeter(ctx, state, t) {
  const f = state.hooked;
  if (!f) return;
  const band = tensionBand(state.gear.line);
  const x = 330, y = H - 72, w = 620, h = 28;
  panel(ctx, x - 18, y - 52, w + 36, 102);
  const moodLabel = f.mood === 'run' ? 'IT RUNS — EASE OFF!' : f.mood === 'tired' ? 'IT TIRES — REEL NOW!' : 'hold to reel · release to ease';
  const moodColor = f.mood === 'run' ? '#ff9a7a' : f.mood === 'tired' ? '#8fd98a' : '#fff';
  const sp = speciesById(f.speciesId);
  text(ctx, `${sp.name} ${f.kg.toFixed(2)} kg · ${Math.max(0, f.distance).toFixed(0)} m of line · ${moodLabel}`,
       x + w / 2, y - 32, 16.5, moodColor, 'center', 800);
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 9); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
  ctx.fillStyle = 'rgba(143,217,138,0.55)';
  ctx.fillRect(x + w * band.safeLo / 112, y, w * (band.safeHi - band.safeLo) / 112, h);
  ctx.fillStyle = 'rgba(232,74,61,0.55)';
  ctx.fillRect(x + w * band.danger / 112, y, w * (112 - band.danger) / 112, h);
  const tx = x + w * Math.min(112, f.tension) / 112;
  ctx.fillStyle = f.tension >= band.danger ? (Math.sin(t * 18) > 0 ? '#ff5c4a' : '#ffd97a') : '#fff';
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(10, tx - x), h, 9); ctx.fill();
  text(ctx, 'TENSION', x + 52, y + h / 2 + 1, 13, '#10222e', 'center', 800);
  text(ctx, f.tension >= band.danger ? 'LINE ABOUT TO SNAP!' : 'keep the needle in the green',
       x + w - 118, y + h / 2 + 1, 13, '#10222e', 'center', 800);
  // fish stamina
  ctx.beginPath(); ctx.roundRect(x, y + h + 8, w, 10, 5); ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
  ctx.beginPath(); ctx.roundRect(x, y + h + 8, w * Math.min(1, f.stamina / 130), 10, 5); ctx.fillStyle = '#6fc3ff'; ctx.fill();
}

export function drawBottomBar(ctx, state) {
  const hints = {
    aim: 'HOLD Space / mouse to charge · release to cast    |    1-3 spot · Q bait · B shop & log · H help · M mute',
    charging: null,
    casting: 'Away it goes…',
    waiting: 'Watch the bobber. Nibbles tease — wait for the plunge!',
    bite: 'NOW! Press Space / click to set the hook!',
    fight: null,
    caught: 'Space / click to cast again · B to sell and shop',
  };
  const hint = hints[state.phase];
  if (!hint) return;
  ctx.beginPath(); ctx.roundRect(W / 2 - 430, H - 42, 860, 32, 10);
  ctx.fillStyle = 'rgba(10,28,40,0.78)'; ctx.fill();
  text(ctx, hint, W / 2, H - 25, 15.5, '#e8f4f8', 'center', 600);
}

export function drawTitle(ctx, state, t) {
  panel(ctx, 330, 74, 620, 432, 'rgba(11,30,44,0.88)');
  text(ctx, 'LANTERNTIDE', W / 2, 138, 58, '#ffd97a', 'center', 800);
  text(ctx, '— One Golden Day —', W / 2, 184, 24, '#bfe3ee', 'center', 600);
  const lines = [
    'One lake, one dock, one day from dawn to dusk.',
    'Cast into three spots, read the bite, and fight',
    'every fish on a line that can snap if you bully it.',
    '',
    `Sell your catch, buy better bait and gear, and earn`,
    `${GOLDEN_GOAL_COINS} coins before the lantern is lit at 19:00.`,
  ];
  lines.forEach((l, i) => text(ctx, l, W / 2, 228 + i * 27, 18.5, '#eef6f8', 'center', 600));
  const pulse = 1 + Math.sin(t * 3.2) * 0.03;
  ctx.save(); ctx.translate(W / 2, 420); ctx.scale(pulse, pulse);
  ctx.beginPath(); ctx.roundRect(-170, -26, 340, 52, 14); ctx.fillStyle = '#e8a33d'; ctx.fill();
  text(ctx, '▶  START THE DAY  (Enter)', 0, 1, 20, '#3a2410', 'center', 800);
  ctx.restore();
  text(ctx, 'Keyboard + mouse · H for help · sound on for the plip', W / 2, 482, 15, '#9fc4d4', 'center', 600);
}

export function drawHelp(ctx) {
  panel(ctx, 290, 66, 700, 540);
  text(ctx, 'HOW TO FISH', W / 2, 104, 32, '#ffd97a', 'center', 800);
  const rows = [
    ['HOLD + release', 'Charge the cast; the golden band is the sweet spot. Wind drifts it — watch the flag.'],
    ['Wait', 'Fish circle the bait. Small dips are nibbles; the big plunge is the bite.'],
    ['Press fast', 'Set the hook inside the plunge. Under 0.32s is a PERFECT hook: +25% value.'],
    ['Hold / release', 'Reel in the green tension band. When the fish RUNS, ease off or the line snaps.'],
    ['1 · 2 · 3', 'Reed Shallows (quick, small) · Sunken Pier (trout, pike) · Lantern Hole (deep, rare).'],
    ['Q', 'Cycle bait: worm is free, shrimp and glow lures draw rarer fish.'],
    ['B', 'Shop & day log: sell the cooler, buy bait, rod, line and cooler upgrades.'],
    ['Dawn & dusk', 'Fish feed hard at first and last light. Midday is lazy.'],
    ['P / M / R', 'Pause · mute · restart the day.'],
  ];
  rows.forEach(([k, v], i) => {
    const y = 152 + i * 47;
    ctx.beginPath(); ctx.roundRect(330, y - 17, 150, 34, 8); ctx.fillStyle = 'rgba(255,217,122,0.16)'; ctx.fill();
    text(ctx, k, 405, y, 15, '#ffd97a', 'center', 800);
    // wrap the description by hand into two short lines
    const words = v.split(' '); let line = '', lines = [];
    for (const w of words) { if ((line + ' ' + w).length > 52) { lines.push(line); line = w; } else line = line ? line + ' ' + w : w; }
    lines.push(line);
    lines.slice(0, 2).forEach((l, j) => text(ctx, l, 500, y - 9 + j * 19, 15, '#eef6f8', 'left', 600));
  });
  text(ctx, 'Press H or Esc to return to the water', W / 2, 578, 16, '#9fc4d4', 'center', 600);
}

// Shop + log share one panel: the day's worth on the left, spending on the right.
// Row geometry is exported so main.js clicks match what is drawn.
export const SHOP = { x: 150, y: 78, w: 980, h: 552, rowX: 600, rowW: 490, rowH: 52, firstRowY: 196 };
export function shopRows(state) {
  const rows = [
    { id: 'sell', label: `Sell cooler (${state.catches.length} fish)`, price: unsoldValue(state),
      note: state.catches.length ? `+${unsoldValue(state)} coins` : 'cooler is empty', enabled: state.catches.length > 0 },
  ];
  for (const bait of BAITS.slice(1)) {
    rows.push({ id: `bait:${bait.id}`, label: `${bait.name} ×5  (have ${state.baitStock[bait.id]})`,
      price: bait.price * 5, note: bait.blurb, enabled: state.coins >= bait.price * 5 });
  }
  for (const gear of GEAR) {
    const level = state.gear[gear.id];
    rows.push({ id: `gear:${gear.id}`,
      label: level >= 3 ? `${gear.levels[3]} (best)` : `${gear.name}: ${gear.levels[level]} → ${gear.levels[level + 1]}`,
      price: level >= 3 ? null : gear.prices[level], note: gear.blurb,
      enabled: level < 3 && state.coins >= gear.prices[level] });
  }
  return rows;
}

export function drawShop(ctx, state, t, hoverRow = -1) {
  panel(ctx, SHOP.x, SHOP.y, SHOP.w, SHOP.h, 'rgba(11,30,44,0.95)');
  text(ctx, 'THE DAY LOG & SHOP', W / 2, SHOP.y + 38, 30, '#ffd97a', 'center', 800);
  text(ctx, `Coins ${state.coins}   ·   cooler worth ${unsoldValue(state)}c   ·   day worth ${dayWorth(state)}c of ${GOLDEN_GOAL_COINS}c`,
       W / 2, SHOP.y + 72, 17, '#bfe3ee', 'center', 700);
  // left: the log of today's catch
  text(ctx, `CAUGHT TODAY — ${totalCaught(state)} fish`, SHOP.x + 34, SHOP.y + 112, 16, '#8fd98a', 'left', 800);
  const log = [...state.catches].slice(-9).reverse();
  if (!log.length) text(ctx, state.soldCount ? 'Cooler sold. Back to the water!' : 'Nothing yet. The lake is waiting.',
                         SHOP.x + 34, SHOP.y + 146, 15.5, '#cfe3d8', 'left', 600);
  log.forEach((c, i) => {
    const sp = speciesById(c.speciesId);
    const y = SHOP.y + 142 + i * 40;
    drawFish(ctx, SHOP.x + 66, y, 30, sp, 1, t * 4 + i);
    text(ctx, `${sp.name}${c.perfect ? ' ★' : ''}`, SHOP.x + 118, y - 8, 15.5, RARITY[sp.rarity].color, 'left', 700);
    text(ctx, `${c.kg.toFixed(2)} kg · ${c.value}c`, SHOP.x + 118, y + 11, 13.5, '#b9d4de', 'left', 600);
  });
  const logBottom = SHOP.y + 142 + Math.max(1, log.length) * 40 + 8;
  text(ctx, `Sold so far: ${state.soldCount} fish for ${state.soldCoins}c`, SHOP.x + 34, logBottom, 15, '#ffd97a', 'left', 700);
  text(ctx, `Best fish: ${state.bestKg ? state.bestKg.toFixed(2) + ' kg' : '—'} · snapped ${state.snapped} · escaped ${state.escaped}`,
       SHOP.x + 34, logBottom + 26, 14, '#9fc4d4', 'left', 600);
  // right: buy rows
  shopRows(state).forEach((row, i) => {
    const y = SHOP.firstRowY + i * (SHOP.rowH + 8);
    ctx.beginPath(); ctx.roundRect(SHOP.rowX, y, SHOP.rowW, SHOP.rowH, 11);
    ctx.fillStyle = i === hoverRow && row.enabled ? 'rgba(255,217,122,0.28)'
      : row.enabled ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.04)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,122,0.35)'; ctx.lineWidth = 1.4; ctx.stroke();
    text(ctx, row.label, SHOP.rowX + 16, y + 17, 16.5, row.enabled ? '#fff' : '#8aa4ae', 'left', 750);
    text(ctx, row.note, SHOP.rowX + 16, y + 38, 13, '#9fc4d4', 'left', 600);
    if (row.price !== null) text(ctx, row.id === 'sell' ? `+${row.price}c` : `${row.price}c`,
      SHOP.rowX + SHOP.rowW - 16, y + SHOP.rowH / 2, 19, row.enabled ? '#ffd97a' : '#8aa4ae', 'right', 800);
  });
  text(ctx, 'Click a row to buy / sell · B or Esc to return to fishing', W / 2, SHOP.y + SHOP.h - 24, 15.5, '#9fc4d4', 'center', 600);
}

export function drawCaught(ctx, state, t) {
  const c = state.lastCatch;
  if (!c) return;
  const sp = speciesById(c.speciesId);
  panel(ctx, 390, 108, 500, 300, 'rgba(11,30,44,0.9)');
  text(ctx, c.perfect ? '★ PERFECT HOOK! ★' : 'CAUGHT!', W / 2, 146, 30, c.perfect ? '#ffd97a' : '#8fd98a', 'center', 800);
  const bob = Math.sin(t * 5) * 6;
  drawFish(ctx, W / 2, 232 + bob, 92, sp, 1, t * 9);
  text(ctx, sp.name, W / 2, 306, 30, RARITY[sp.rarity].color, 'center', 800);
  text(ctx, `${RARITY[sp.rarity].label} · ${c.kg.toFixed(2)} kg · worth ${c.value} coins`,
       W / 2, 342, 18, '#eef6f8', 'center', 700);
  text(ctx, `${totalCaught(state)} caught today · cooler worth ${unsoldValue(state)}c`,
       W / 2, 374, 15.5, '#b9d4de', 'center', 600);
}

export function drawDayEnd(ctx, state, t) {
  const { grade, title, worth } = dayGrade(state);
  panel(ctx, 320, 84, 640, 470, 'rgba(11,30,44,0.94)');
  text(ctx, 'THE LANTERN IS LIT', W / 2, 130, 20, '#bfe3ee', 'center', 700);
  text(ctx, title, W / 2, 172, 40, '#ffd97a', 'center', 800);
  ctx.beginPath(); ctx.arc(W / 2, 262, 52, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,217,122,0.16)'; ctx.fill();
  ctx.strokeStyle = '#ffd97a'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, grade, W / 2, 264, 58, '#ffd97a', 'center', 800);
  const rows = [
    `Fish caught: ${totalCaught(state)}   ·   best ${state.bestKg ? state.bestKg.toFixed(2) + ' kg' : '—'}`,
    `Sold: ${state.soldCount} fish for ${state.soldCoins}c   ·   cooler: ${unsoldValue(state)}c`,
    `Snapped lines: ${state.snapped}   ·   escaped: ${state.escaped}`,
    `The day was worth ${worth} coins (goal ${GOLDEN_GOAL_COINS}c)`,
  ];
  rows.forEach((r, i) => text(ctx, r, W / 2, 352 + i * 32, 18, '#eef6f8', 'center', 650));
  const pulse = 1 + Math.sin(t * 3.2) * 0.03;
  ctx.save(); ctx.translate(W / 2, 506); ctx.scale(pulse, pulse);
  ctx.beginPath(); ctx.roundRect(-170, -24, 340, 48, 13); ctx.fillStyle = '#e8a33d'; ctx.fill();
  text(ctx, '↻  FISH ANOTHER DAY  (R)', 0, 1, 18, '#3a2410', 'center', 800);
  ctx.restore();
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(8,20,30,0.55)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 440, 260, 400, 170);
  text(ctx, 'PAUSED', W / 2, 316, 40, '#ffd97a', 'center', 800);
  text(ctx, 'The fish wait. Press P to resume.', W / 2, 366, 17, '#eef6f8', 'center', 600);
}

export { SPOTS };
