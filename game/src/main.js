// Lanterntide — One Golden Day: input, the game loop, and scene assembly.
// Simulation lives in sim.js, painting in render.js, sound in audio.js.

import { VIEW, SPOTS, BAITS, speciesById, spotById } from './config.js';
import { makeRng, range, pick } from './random.js';
import { createDay, castDistanceFor, castQuality, startWait, stepWait, hookFish,
         stepFight, consumeBait, sellAll, buyBait, buyGear, totalCaught } from './sim.js';
import { drawSky, drawWater, drawFish, drawDockAndAngler, drawLineAndBobber, drawHUD,
         drawPowerMeter, drawTensionMeter, drawBottomBar, drawTitle, drawHelp, drawShop,
         drawCaught, drawDayEnd, drawPause, shopRows, SHOP, text, panel } from './render.js';
import { initAudio, setMuted, isMuted, sfx } from './audio.js';
import { applyShotPreset } from './shots.js';

const { width: W, height: H, waterY } = VIEW;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const rng = makeRng(params.get('seed') ?? `lanterntide-${Date.now()}`);

let state = createDay(rng);
let frozen = false;
if (shot && applyShotPreset(state, shot)) frozen = true;

let t = frozen ? 14.2 : 0;
let chargeDir = 1;
let castAnim = null;         // {fromX, fromY, toX, k}
let nibbleDip = 0;
let biteAge = 0;
let reelClickTimer = 0;
let hoverRow = -1;
let holding = false;
const particles = [];

// Ambient fish that live in the lake whether or not one is on the line.
const ambient = [];
for (let i = 0; i < 10; i++) {
  const species = pick(rng, ['minnow', 'perch', 'dace', 'trout', 'carp', 'pike'].map(speciesById));
  ambient.push({
    species, x: 430 + i * 82 + range(rng, -26, 26),
    y: waterY + 56 + species.depth * 250 + range(rng, -24, 24),
    dir: rng() < 0.5 ? -1 : 1, speed: range(rng, 14, 34),
    size: range(rng, 34, 62), phase: range(rng, 0, 9),
  });
}

function say(message, seconds = 2.6) { state.message = message; state.messageTimer = seconds; }

function splash(x, y, count = 22, power = 1) {
  for (let i = 0; i < count; i++) {
    particles.push({ x, y, vx: range(rng, -70, 70) * power, vy: range(rng, -190, -40) * power,
                     life: range(rng, 0.35, 0.8), r: range(rng, 1.6, 4.2) });
  }
}

function startDay() {
  const keepMuted = isMuted();
  state = createDay(rng);
  state.phase = 'aim';
  setMuted(keepMuted);
  say('Dawn on Lanterntide Lake. Hold Space to charge your first cast!', 3.4);
  sfx.ui();
}

function bobberTargetX() { return 372 + state.castDistance * 8.1; }
function hookDepthY() { return waterY + 52 + spotById(state.spotId).depth * 232; }

function press() {
  initAudio();
  if (state.phase === 'title') { startDay(); return; }
  if (state.phase === 'dayend') { startDay(); return; }
  if (state.phase === 'aim') {
    state.phase = 'charging'; state.power = 0; chargeDir = 1; holding = true;
  } else if (state.phase === 'bite') {
    const hooked = hookFish(rng, state, biteAge);
    holding = false;
    sfx.hookSet(); sfx.splash(true);
    const sp = speciesById(hooked.speciesId);
    say(hooked.perfect ? `PERFECT HOOK! A ${sp.name} — ${hooked.kg.toFixed(2)} kg of trouble!`
                       : `Hooked! A ${sp.name} fights back!`, 2.8);
  } else if (state.phase === 'fight') {
    holding = true;
  } else if (state.phase === 'caught') {
    state.phase = 'aim'; holding = false;
  }
}

function release() {
  if (state.phase === 'charging') {
    holding = false;
    consumeBait(state);
    state.castDistance = castDistanceFor(state.power, state.wind);
    const quality = castQuality(state.power);
    castAnim = { k: 0, toX: bobberTargetX(), quality };
    state.phase = 'casting';
    sfx.castWhoosh();
  } else if (state.phase === 'fight') {
    holding = false;
  }
}

function toggleShop() {
  if (state.phase === 'shop') { state.phase = state.returnPhase; sfx.ui(); }
  else if (['aim', 'caught', 'waiting'].includes(state.phase)) {
    state.returnPhase = state.phase === 'waiting' ? 'aim' : state.phase;
    state.phase = 'shop'; holding = false; sfx.ui();
  }
}
function toggleHelp() {
  if (state.phase === 'help') { state.phase = state.returnPhase; }
  else if (!['fight', 'bite', 'charging', 'casting'].includes(state.phase)) {
    state.returnPhase = state.phase; state.phase = 'help'; holding = false;
  }
  sfx.ui();
}

function cycleBait() {
  const order = BAITS.map((b) => b.id);
  let i = order.indexOf(state.baitId);
  for (let n = 0; n < order.length; n++) {
    i = (i + 1) % order.length;
    if (order[i] === 'worm' || state.baitStock[order[i]] > 0) break;
  }
  state.baitId = order[i];
  const stock = state.baitId === 'worm' ? 'free' : `${state.baitStock[state.baitId]} left`;
  say(`Bait: ${BAITS[i].name} (${stock})`, 1.8);
  sfx.ui();
}

function chooseSpot(index) {
  if (!['aim', 'caught', 'waiting'].includes(state.phase)) return;
  state.spotId = SPOTS[index].id;
  state.phase = 'aim'; holding = false;
  say(`${SPOTS[index].name} — ${SPOTS[index].blurb}`, 2.6);
  sfx.ui();
}

function shopClick(rowId) {
  initAudio();
  if (rowId === 'sell') {
    const coins = sellAll(state);
    if (coins > 0) { sfx.coin(); say(`Sold the cooler for ${coins} coins!`, 2.2); }
    return;
  }
  const [kind, id] = rowId.split(':');
  const result = kind === 'bait' ? buyBait(state, id) : buyGear(state, id);
  if (result.ok) { sfx.buy(); say(kind === 'bait' ? 'Bait stocked. The rare ones will notice.' : 'New gear — feel the difference on the next fish!', 2.4); }
  else { sfx.denied(); say(result.reason === 'coins' ? `Not enough coins — that costs ${result.cost}c. Sell some fish!` : 'Already the best there is.', 2.2); }
}

function update(dt) {
  if (frozen) return;
  t += dt;
  if (state.messageTimer > 0) state.messageTimer -= dt;
  nibbleDip = Math.max(0, nibbleDip - dt * 3);

  for (const fish of ambient) {
    fish.x += fish.dir * fish.speed * dt;
    fish.phase += dt * 6;
    if (fish.x < 360) { fish.x = 360; fish.dir = 1; }
    if (fish.x > 1240) { fish.x = 1240; fish.dir = -1; }
  }
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt;
    if (p.life <= 0) particles.splice(i, 1);
  }

  const timed = ['aim', 'charging', 'casting', 'waiting', 'bite', 'fight', 'caught'].includes(state.phase);
  if (timed) {
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0; state.phase = 'dayend'; state.hooked = null; holding = false;
      sfx.dayEnd();
      return;
    }
  }

  if (state.phase === 'charging') {
    state.power += chargeDir * dt * 0.95;
    if (state.power >= 1) { state.power = 1; chargeDir = -1; }
    if (state.power <= 0) { state.power = 0; chargeDir = 1; }
  } else if (state.phase === 'casting' && castAnim) {
    castAnim.k += dt / 0.78;
    if (castAnim.k >= 1) {
      const quality = castAnim.quality;
      castAnim = null;
      splash(bobberTargetX(), waterY, quality === 'sweet' ? 30 : 20, quality === 'sweet' ? 1.25 : 1);
      sfx.splash(quality === 'sweet');
      startWait(rng, state);
      if (quality === 'sweet') say('Sweet cast! Right where the big ones cruise…', 2.2);
      else if (quality === 'over') say('Overpowered! A long cast into deep water.', 2);
      else if (quality === 'short') say('A short cast among the reeds.', 1.8);
    }
  } else if (state.phase === 'waiting') {
    const event = stepWait(state, dt);
    if (event === 'nibble') { nibbleDip = 1; sfx.nibble(); }
    if (event === 'bite') {
      biteAge = 0;
      splash(bobberTargetX(), waterY, 26, 1.15);
      sfx.bitePlip();
    }
  } else if (state.phase === 'bite') {
    biteAge += dt;
    state.biteWindow -= dt;
    if (state.biteWindow <= 0) {
      state.phase = 'aim'; state.escaped++;
      say('Too slow — it spat the bait and vanished. Watch for the plunge!', 2.8);
      sfx.escape();
    }
  } else if (state.phase === 'fight') {
    const before = state.hooked?.mood;
    const result = stepFight(rng, state, holding, dt);
    if (holding) {
      reelClickTimer -= dt;
      if (reelClickTimer <= 0) { sfx.reelClick(); reelClickTimer = 0.09; }
    }
    if (state.hooked && state.hooked.tension > 84 && rng() < dt * 3) sfx.lineCreak();
    if (before !== 'run' && state.hooked?.mood === 'run') say('It runs! Ease off the reel!', 1.4);
    if (result === 'caught') {
      const sp = speciesById(state.lastCatch.speciesId);
      splash(430, waterY, 42, 1.5);
      sfx.catchJingle(sp.rarity === 'epic' || sp.rarity === 'legendary' || sp.rarity === 'rare');
      say(`${sp.name} landed! ${totalCaught(state)} caught today.`, 2.6);
      state.wind = Math.max(-1, Math.min(1, state.wind + range(rng, -0.5, 0.5)));
    } else if (result === 'snapped') {
      sfx.snap(); say('SNAP! The line gave way. Ease off when it runs — or buy stronger line (B).', 3.2);
    } else if (result === 'escaped') {
      sfx.escape(); say('It shook free in the slack. Keep gentle tension on it!', 3);
    }
  }
}

function fightFishPos() {
  const f = state.hooked;
  const sp = speciesById(f.speciesId);
  const x = Math.min(1130, 356 + f.distance * 8.6);
  const thrash = f.mood === 'run' ? 16 : 9;
  const y = waterY + 78 + sp.depth * 225 + Math.sin(t * 7) * thrash;
  return { x, y, sp, size: Math.min(128, 52 + f.kg * 13) };
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  drawSky(ctx, state, t);
  drawWater(ctx, state, t);
  for (const fish of ambient) {
    drawFish(ctx, fish.x, fish.y + Math.sin(fish.phase * 0.7) * 7, fish.size,
             fish.species, fish.dir, fish.phase, 0.82);
  }

  const bobber = { x: bobberTargetX(), y: waterY + Math.sin(t * 2.6) * 3 };
  let hook = { x: bobber.x, y: hookDepthY() + Math.sin(t * 1.8) * 6 };
  let tension = 12;

  if (state.phase === 'bite') {
    bobber.y = waterY + 17;
    hook.y = hookDepthY() - 8;
    // the fish that took it, mouth on the hook
    drawFish(ctx, hook.x + 64, hook.y + 6, 74, speciesById('trout'), -1, t * 11);
  }
  if (state.phase === 'waiting') {
    bobber.y += nibbleDip * 9;
    // a curious shadow circling the bait
    const circle = Math.sin(t * 0.9) * 90;
    drawFish(ctx, hook.x + circle, hook.y + 34 + Math.cos(t * 0.9) * 20, 58,
             speciesById('perch'), circle > 0 ? -1 : 1, t * 7, 0.9);
  }

  const tip = drawDockAndAngler(ctx, state, t);

  if (state.phase === 'fight' && state.hooked) {
    const pos = fightFishPos();
    tension = state.hooked.tension;
    // spray where the fight churns the surface
    if (pos.y < waterY + 150) {
      ctx.fillStyle = 'rgba(240,252,255,0.8)';
      for (let i = 0; i < 8; i++) {
        const px = pos.x + Math.sin(t * 13 + i * 2.4) * 52;
        const py = waterY + 4 - Math.abs(Math.sin(t * 9 + i)) * 22;
        ctx.beginPath(); ctx.arc(px, py, 3.4, 0, Math.PI * 2); ctx.fill();
      }
    }
    drawFish(ctx, pos.x, pos.y, pos.size, pos.sp, -1, t * (state.hooked.mood === 'run' ? 15 : 10));
    const mouth = { x: pos.x - pos.size * 0.62, y: pos.y };
    const surfaceBobber = { x: Math.max(390, pos.x - 190), y: waterY + Math.sin(t * 3) * 3 };
    drawLineAndBobber(ctx, tip, surfaceBobber, mouth, tension, t);
  } else if (state.phase === 'casting' && castAnim) {
    const k = Math.min(1, castAnim.k);
    const x = tip.x + (castAnim.toX - tip.x) * k;
    const y = tip.y + (waterY - tip.y) * k - Math.sin(k * Math.PI) * 150;
    ctx.strokeStyle = 'rgba(245,250,255,0.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + x) / 2, Math.min(tip.y, y) - 30, x, y); ctx.stroke();
    ctx.fillStyle = '#e84a3d'; ctx.beginPath(); ctx.arc(x, y, 10, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f4f1e8'; ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI); ctx.fill();
  } else if (['waiting', 'bite'].includes(state.phase)) {
    drawLineAndBobber(ctx, tip, bobber, hook, state.phase === 'bite' ? 55 : 14, t);
    if (state.phase === 'bite') {
      const s = 1 + Math.sin(t * 20) * 0.13;
      ctx.save(); ctx.translate(bobber.x, waterY - 74); ctx.scale(s, s);
      ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2);
      ctx.fillStyle = '#e84a3d'; ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.4; ctx.stroke();
      text(ctx, '!', 0, 2, 42, '#fff', 'center', 800);
      ctx.restore();
      panel(ctx, bobber.x - 150, waterY - 152, 300, 40, 'rgba(160,40,30,0.92)');
      text(ctx, 'PRESS NOW — SET THE HOOK!', bobber.x, waterY - 131, 17, '#fff', 'center', 800);
    }
  } else if (state.phase === 'charging') {
    const dangle = { x: tip.x + 26 + Math.sin(t * 4) * 7, y: tip.y + 74 };
    drawLineAndBobber(ctx, tip, dangle, null, 8, t);
  } else if (['aim', 'caught', 'title', 'shop', 'help', 'pause', 'dayend'].includes(state.phase)) {
    const dangle = { x: tip.x + 20 + Math.sin(t * 2.2) * 6, y: tip.y + 66 };
    drawLineAndBobber(ctx, tip, dangle, null, 8, t);
  }

  for (const p of particles) {
    ctx.globalAlpha = Math.min(1, p.life * 2.4);
    ctx.fillStyle = '#eaf8ff';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (state.phase !== 'title') drawHUD(ctx, state, t);
  if (state.phase === 'charging') drawPowerMeter(ctx, state);
  if (state.phase === 'fight') drawTensionMeter(ctx, state, t);
  drawBottomBar(ctx, state);
  if (state.phase === 'title') drawTitle(ctx, state, t);
  if (state.phase === 'help') drawHelp(ctx);
  if (state.phase === 'shop') drawShop(ctx, state, t, hoverRow);
  if (state.phase === 'caught') drawCaught(ctx, state, t);
  if (state.phase === 'dayend') drawDayEnd(ctx, state, t);
  if (state.phase === 'pause') drawPause(ctx);
}

function frame(now) {
  const dt = Math.min(0.05, (now - (frame.last ?? now)) / 1000);
  frame.last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---- input ---------------------------------------------------------------
function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return { x: (event.clientX - rect.left) * W / rect.width,
           y: (event.clientY - rect.top) * H / rect.height };
}
canvas.addEventListener('pointerdown', (event) => {
  const pos = canvasPos(event);
  if (state.phase === 'shop') {
    const rows = shopRows(state);
    for (let i = 0; i < rows.length; i++) {
      const y = SHOP.firstRowY + i * (SHOP.rowH + 8);
      if (pos.x >= SHOP.rowX && pos.x <= SHOP.rowX + SHOP.rowW && pos.y >= y && pos.y <= y + SHOP.rowH) {
        shopClick(rows[i].id);
        return;
      }
    }
    return;
  }
  press();
});
canvas.addEventListener('pointerup', () => release());
canvas.addEventListener('pointermove', (event) => {
  if (state.phase !== 'shop') { hoverRow = -1; return; }
  const pos = canvasPos(event);
  hoverRow = -1;
  shopRows(state).forEach((row, i) => {
    const y = SHOP.firstRowY + i * (SHOP.rowH + 8);
    if (pos.x >= SHOP.rowX && pos.x <= SHOP.rowX + SHOP.rowW && pos.y >= y && pos.y <= y + SHOP.rowH) hoverRow = i;
  });
});

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === ' ' || key === 'spacebar') { event.preventDefault(); press(); }
  else if (key === 'enter' && ['title', 'dayend'].includes(state.phase)) { initAudio(); startDay(); }
  else if (key === 'b') toggleShop();
  else if (key === 'h') toggleHelp();
  else if (key === 'escape') {
    if (state.phase === 'shop') toggleShop();
    else if (state.phase === 'help') toggleHelp();
    else if (state.phase === 'pause') { state.phase = state.returnPhase; }
  }
  else if (key === 'p') {
    if (state.phase === 'pause') state.phase = state.returnPhase;
    else if (['aim', 'waiting', 'caught'].includes(state.phase)) {
      state.returnPhase = state.phase; state.phase = 'pause'; holding = false;
    }
  }
  else if (key === 'm') { initAudio(); say(setMuted(!isMuted()) ? 'Sound off.' : 'Sound on — listen for the plip.', 1.6); }
  else if (key === 'r' && state.phase !== 'title') { initAudio(); startDay(); }
  else if (key === 'q' && ['aim', 'caught'].includes(state.phase)) cycleBait();
  else if (['1', '2', '3'].includes(key)) chooseSpot(Number(key) - 1);
  else if (key === 's' && state.phase === 'shop') shopClick('sell');
});
window.addEventListener('keyup', (event) => {
  if (event.key === ' ') release();
});

function fitCanvas() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

// A small handle for automated play-tests; harmless in normal play.
window.__lanterntide = { get state() { return state; }, press, release, startDay, toggleShop };
