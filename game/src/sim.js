// Lanterntide simulation: cast, bite, the tension fight, and the day's economy.
// Pure logic with no DOM, so Node tests drive the exact code the browser plays.

import { SPECIES, RARITY, SPOTS, BAITS, GEAR, DAY_SECONDS, DAY_START_HOUR, DAY_END_HOUR,
         GOLDEN_GOAL_COINS, speciesById, spotById, baitById } from './config.js';
import { range } from './random.js';

export function createDay(rng) {
  return {
    phase: 'title',            // title|aim|charging|casting|waiting|bite|fight|caught|shop|help|pause|dayend
    returnPhase: 'aim',
    timeLeft: DAY_SECONDS,
    coins: 25,
    catches: [],               // {speciesId, kg, value, perfect, hour}
    soldCount: 0,
    soldCoins: 0,
    spotId: 'shallows',
    baitId: 'worm',
    baitStock: { worm: Infinity, shrimp: 0, glow: 0 },
    gear: { rod: 0, line: 0, cooler: 0 },
    wind: range(rng, -1, 1),   // -1..1, drifts the cast, shown by the dock flag
    power: 0,
    castDistance: 0,           // 0..100, where the bobber landed
    waitTimer: 0,
    nibbleTimer: 0,
    biteWindow: 0,
    hooked: null,              // the fish on the line during a fight
    lastCatch: null,
    message: '',
    messageTimer: 0,
    perfectStreak: 0,
    snapped: 0,
    escaped: 0,
    bestKg: 0,
  };
}

export function hourOfDay(state) {
  const t = 1 - state.timeLeft / DAY_SECONDS;
  return DAY_START_HOUR + t * (DAY_END_HOUR - DAY_START_HOUR);
}

export function clockLabel(state) {
  const h = hourOfDay(state);
  const hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

// Dawn and dusk feed; midday is lazy. Multiplies bite speed and rare weight.
export function feedingFactor(hour) {
  const dawn = Math.exp(-((hour - 7) ** 2) / 3.2);
  const dusk = Math.exp(-((hour - 17.8) ** 2) / 3.2);
  return 0.72 + 0.65 * Math.max(dawn, dusk);
}

// Charge 0..1 (with a sweet band) plus wind becomes a landing distance 12..100.
export function castDistanceFor(power, wind) {
  const p = Math.min(1, Math.max(0, power));
  return Math.min(100, Math.max(10, 14 + p * 82 + wind * 7));
}

export function castQuality(power) {
  if (power >= 0.78 && power <= 0.92) return 'sweet';
  if (power > 0.97) return 'over';
  if (power < 0.3) return 'short';
  return 'fair';
}

// Weighted species roll: spot depth, bait, cast distance and the hour all matter.
export function pickSpecies(rng, state) {
  const spot = spotById(state.spotId);
  const bait = baitById(state.baitId);
  const feed = feedingFactor(hourOfDay(state));
  const far = 0.6 + state.castDistance / 100;         // long casts reach deeper water
  let total = 0;
  const weights = SPECIES.map((sp) => {
    let w = RARITY[sp.rarity].weight;
    const depthFit = 1 - Math.abs(sp.depth - spot.depth) * 0.85;
    w *= Math.max(0.12, depthFit);
    if (sp.rarity !== 'common') w *= spot.rareBoost * bait.rareBoost * far;
    if (sp.rarity === 'epic' || sp.rarity === 'legendary') w *= feed;
    if (sp.id === 'oldman' && state.spotId !== 'hole') w *= 0.04;
    if (sp.id === 'koi' && state.spotId === 'hole') w *= 0.5;
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < SPECIES.length; i++) { roll -= weights[i]; if (roll <= 0) return SPECIES[i]; }
  return SPECIES[0];
}

export function rollWeight(rng, species) {
  const [lo, hi] = species.kg;
  const t = rng() ** 1.6;                              // most fish are modest, few are monsters
  return Math.round((lo + t * (hi - lo)) * 100) / 100;
}

export function fishValue(species, kg, coolerLevel, perfect) {
  const sizeFactor = 0.55 + (kg / species.kg[1]) * 1.15;
  const fresh = 1 + coolerLevel * 0.12;
  return Math.max(1, Math.round(species.base * sizeFactor * fresh * (perfect ? 1.25 : 1)));
}

export function startWait(rng, state) {
  const spot = spotById(state.spotId);
  const bait = baitById(state.baitId);
  const feed = feedingFactor(hourOfDay(state));
  const base = range(rng, 2.6, 6.5);
  state.waitTimer = base / (spot.biteSpeed * bait.biteSpeed * feed);
  state.nibbleTimer = state.waitTimer * range(rng, 0.35, 0.6);
  state.phase = 'waiting';
  return state.waitTimer;
}

// One waiting tick. Returns 'nibble' | 'bite' | null.
export function stepWait(state, dt) {
  state.waitTimer -= dt;
  if (state.nibbleTimer > 0) {
    state.nibbleTimer -= dt;
    if (state.nibbleTimer <= 0 && state.waitTimer > 0.4) return 'nibble';
  }
  if (state.waitTimer <= 0) {
    state.phase = 'bite';
    state.biteWindow = 0.95;
    return 'bite';
  }
  return null;
}

export function hookFish(rng, state, reactionSeconds) {
  const species = pickSpecies(rng, state);
  const kg = rollWeight(rng, species);
  const perfect = reactionSeconds <= 0.32;
  state.hooked = {
    speciesId: species.id, kg, perfect,
    distance: 26 + state.castDistance * 0.62,          // metres of line to win back
    tension: 34,
    stamina: 55 + species.fight * 55 + kg * 6,
    mood: 'calm', moodTimer: range(rng, 1.2, 2.4),     // calm | run | tired
    overTension: 0, slackTimer: 0, fight: species.fight,
  };
  state.phase = 'fight';
  return state.hooked;
}

export function tensionBand(lineLevel) {
  // Safe band widens with better line; above `danger` the snap clock runs.
  return { safeLo: 26, safeHi: 68 + lineLevel * 6, danger: 86 + lineLevel * 4 };
}

// The fight: hold to reel (distance falls, tension climbs), release to ease.
// A running fish punishes holding; a tired fish is free distance. Reading the
// mood, not mashing, is the whole game. Returns 'caught'|'snapped'|'escaped'|null.
export function stepFight(rng, state, holding, dt) {
  const f = state.hooked;
  if (!f) return null;
  const band = tensionBand(state.gear.line);
  const rod = state.gear.rod;

  f.moodTimer -= dt;
  if (f.moodTimer <= 0) {
    if (f.mood === 'run') { f.mood = f.stamina < 35 ? 'tired' : 'calm'; f.moodTimer = range(rng, 1.4, 2.6); }
    else if (f.mood === 'tired') { f.mood = 'calm'; f.moodTimer = range(rng, 1.2, 2.2); }
    else {
      const runChance = 0.42 * Math.min(1.4, f.fight) * (f.stamina > 25 ? 1 : 0.35);
      f.mood = rng() < runChance ? 'run' : 'tired';
      f.moodTimer = f.mood === 'run' ? range(rng, 0.9, 1.7) : range(rng, 1.1, 2.0);
    }
  }

  const running = f.mood === 'run';
  const tired = f.mood === 'tired';
  if (holding) {
    const reelRate = (7.5 + rod * 2.2) * (tired ? 1.35 : running ? 0.35 : 1);
    f.distance -= reelRate * dt;
    const climb = (running ? 46 : tired ? 9 : 24) * (0.75 + f.fight * 0.3);
    f.tension += climb * dt;
    if (f.tension >= band.safeLo && f.tension <= band.safeHi) f.stamina -= (9 + rod * 2.5) * dt;
    else if (f.tension > band.safeHi) f.stamina -= 3 * dt;
    f.slackTimer = 0;
  } else {
    f.tension -= (running ? 16 : 34) * dt;
    if (running) f.distance += (4.5 + f.fight * 2.6) * dt;   // it takes line back
    if (f.tension < 12) { f.slackTimer += dt; f.distance += 1.6 * dt; }
    else f.slackTimer = Math.max(0, f.slackTimer - dt);
  }
  f.tension = Math.min(112, Math.max(0, f.tension));
  f.distance = Math.min(108, f.distance);
  f.stamina = Math.max(0, f.stamina);
  if (f.stamina <= 0 && f.mood === 'run') { f.mood = 'tired'; f.moodTimer = 2.2; }

  if (f.tension >= band.danger) f.overTension += dt; else f.overTension = Math.max(0, f.overTension - dt * 2);
  if (f.overTension > 0.45 || f.tension >= 112) {
    state.hooked = null; state.snapped++; state.perfectStreak = 0; state.phase = 'aim';
    return 'snapped';
  }
  if (f.slackTimer > 4.5 || f.distance >= 108) {
    state.hooked = null; state.escaped++; state.perfectStreak = 0; state.phase = 'aim';
    return 'escaped';
  }
  if (f.distance <= 5) {
    const species = speciesById(f.speciesId);
    const value = fishValue(species, f.kg, state.gear.cooler, f.perfect);
    const entry = { speciesId: f.speciesId, kg: f.kg, value, perfect: f.perfect,
                    hour: Math.round(hourOfDay(state) * 10) / 10 };
    state.catches.push(entry);
    state.lastCatch = entry;
    state.bestKg = Math.max(state.bestKg, f.kg);
    state.perfectStreak = f.perfect ? state.perfectStreak + 1 : 0;
    state.hooked = null;
    state.phase = 'caught';
    return 'caught';
  }
  return null;
}

export function unsoldValue(state) { return state.catches.reduce((a, c) => a + c.value, 0); }
export function dayWorth(state) { return state.coins + unsoldValue(state); }

export function sellAll(state) {
  const coins = unsoldValue(state);
  state.soldCount += state.catches.length;
  state.soldCoins += coins;
  state.coins += coins;
  state.catches = [];
  return coins;
}

export function buyBait(state, baitId, count = 5) {
  const bait = BAITS.find((b) => b.id === baitId);
  if (!bait || bait.price === 0) return { ok: false, reason: 'free' };
  const cost = bait.price * count;
  if (state.coins < cost) return { ok: false, reason: 'coins', cost };
  state.coins -= cost;
  state.baitStock[baitId] += count;
  return { ok: true, cost };
}

export function buyGear(state, gearId) {
  const gear = GEAR.find((g) => g.id === gearId);
  if (!gear) return { ok: false, reason: 'unknown' };
  const level = state.gear[gearId];
  if (level >= 3) return { ok: false, reason: 'maxed' };
  const cost = gear.prices[level];
  if (state.coins < cost) return { ok: false, reason: 'coins', cost };
  state.coins -= cost;
  state.gear[gearId] = level + 1;
  return { ok: true, cost, level: level + 1 };
}

// Spend one bait on a cast; falls back to the free worm when stock runs out.
export function consumeBait(state) {
  if (state.baitId !== 'worm') {
    if (state.baitStock[state.baitId] > 0) state.baitStock[state.baitId]--;
    else state.baitId = 'worm';
  }
  return state.baitId;
}

export function dayGrade(state) {
  const worth = dayWorth(state) + state.soldCoins - 25;
  if (worth >= GOLDEN_GOAL_COINS) return { grade: 'S', title: 'A Golden Day', worth };
  if (worth >= 450) return { grade: 'A', title: 'A Heavy Cooler', worth };
  if (worth >= 300) return { grade: 'B', title: 'A Fine Day', worth };
  if (worth >= 170) return { grade: 'C', title: 'A Quiet Day', worth };
  if (worth >= 80) return { grade: 'D', title: 'A Slow Day', worth };
  return { grade: 'E', title: 'The Lake Keeps Its Secrets', worth };
}

export function totalCaught(state) { return state.catches.length + state.soldCount; }
export { SPOTS };
