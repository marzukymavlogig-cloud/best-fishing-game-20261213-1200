// Headless checks over the pure Lanterntide simulation: cast, bite, the
// tension fight, species tables, and the shop economy. Run: node tests/sim.test.mjs

import { makeRng } from '../game/src/random.js';
import { SPECIES, SPOTS, BAITS, GEAR } from '../game/src/config.js';
import { createDay, hourOfDay, clockLabel, feedingFactor, castDistanceFor, castQuality,
         pickSpecies, rollWeight, fishValue, startWait, stepWait, hookFish, stepFight,
         tensionBand, unsoldValue, dayWorth, sellAll, buyBait, buyGear, consumeBait,
         dayGrade, totalCaught } from '../game/src/sim.js';

let passed = 0, failed = 0;
function check(name, cond) {
  if (cond) passed++;
  else { failed++; console.error(`FAIL: ${name}`); }
}

// --- cast ---
check('cast distance grows with power', castDistanceFor(0.9, 0) > castDistanceFor(0.3, 0));
check('wind pushes the cast', castDistanceFor(0.6, 1) > castDistanceFor(0.6, -1));
check('cast distance clamped', castDistanceFor(1, 1) <= 100 && castDistanceFor(0, -1) >= 10);
check('sweet band recognised', castQuality(0.85) === 'sweet');
check('overpower recognised', castQuality(0.99) === 'over');
check('short cast recognised', castQuality(0.1) === 'short');

// --- clock & feeding ---
{
  const s = createDay(makeRng(1));
  check('day starts 06:00', clockLabel(s) === '06:00');
  s.timeLeft = 0;
  check('day ends 19:00', clockLabel(s) === '19:00' && hourOfDay(s) === 19);
  check('dawn feeds harder than midday', feedingFactor(7) > feedingFactor(12.5));
  check('dusk feeds harder than midday', feedingFactor(17.8) > feedingFactor(12.5));
}

// --- species tables & rolls ---
check('eleven species', SPECIES.length === 11);
check('three spots, three baits, three gear lines', SPOTS.length === 3 && BAITS.length === 3 && GEAR.length === 3);
for (const sp of SPECIES) {
  const rng = makeRng(sp.id);
  let inRange = true;
  for (let i = 0; i < 200; i++) { const kg = rollWeight(rng, sp); if (kg < sp.kg[0] || kg > sp.kg[1]) inRange = false; }
  check(`${sp.name} weights in range`, inRange);
  check(`${sp.name} value positive`, fishValue(sp, sp.kg[1], 0, false) > fishValue(sp, sp.kg[0], 0, false));
}
check('perfect hook pays more', fishValue(SPECIES[3], 1.5, 0, true) > fishValue(SPECIES[3], 1.5, 0, false));
check('cooler pays more', fishValue(SPECIES[3], 1.5, 3, false) > fishValue(SPECIES[3], 1.5, 0, false));

// deep spot + glow lure must actually shift the catch toward rare fish
function rareShare(spotId, baitId, seed) {
  const rng = makeRng(seed);
  const s = createDay(rng);
  s.spotId = spotId; s.baitId = baitId; s.castDistance = 85;
  s.timeLeft = 330 * (1 - (17.5 - 6) / 13);
  let rare = 0;
  for (let i = 0; i < 4000; i++) {
    const sp = pickSpecies(rng, s);
    if (['rare', 'epic', 'legendary'].includes(sp.rarity)) rare++;
  }
  return rare / 4000;
}
check('lantern hole + glow beats shallows + worm for rare fish',
      rareShare('hole', 'glow', 42) > rareShare('shallows', 'worm', 42) * 2);

// --- wait / nibble / bite ---
{
  const rng = makeRng(7);
  const s = createDay(rng);
  startWait(rng, s);
  check('waiting phase entered', s.phase === 'waiting' && s.waitTimer > 0);
  let sawBite = false;
  for (let i = 0; i < 2000 && !sawBite; i++) if (stepWait(s, 0.05) === 'bite') sawBite = true;
  check('a bite eventually comes', sawBite && s.phase === 'bite' && s.biteWindow > 0);
}

// --- the fight: reading the mood lands fish, mashing snaps lines ---
function fightWithPolicy(seed, policy) {
  const rng = makeRng(seed);
  const s = createDay(rng);
  s.castDistance = 70;
  hookFish(rng, s, 0.2);
  for (let i = 0; i < 60 * 90; i++) {
    const result = stepFight(rng, s, policy(s), 1 / 60);
    if (result) return { result, state: s };
  }
  return { result: 'timeout', state: s };
}
const smartPolicy = (s) => s.hooked.mood !== 'run' && s.hooked.tension < 72;
const mashPolicy = () => true;
const idlePolicy = () => false;
let smartCaught = 0, mashSnapped = 0, idleEscaped = 0;
for (let seed = 1; seed <= 60; seed++) {
  if (fightWithPolicy(seed, smartPolicy).result === 'caught') smartCaught++;
  if (fightWithPolicy(seed, mashPolicy).result === 'snapped') mashSnapped++;
  if (fightWithPolicy(seed, idlePolicy).result === 'escaped') idleEscaped++;
}
check(`reading the mood lands most fish (${smartCaught}/60)`, smartCaught >= 45);
check(`mashing snaps most lines (${mashSnapped}/60)`, mashSnapped >= 40);
check(`never reeling lets fish escape (${idleEscaped}/60)`, idleEscaped >= 40);

// caught fish are counted and valued
{
  const { result, state } = fightWithPolicy(11, smartPolicy);
  check('catch counted in the cooler', result === 'caught' && state.catches.length === 1 && totalCaught(state) === 1);
  check('catch has a value', state.catches[0].value > 0 && unsoldValue(state) === state.catches[0].value);
  check('perfect hook flagged', state.catches[0].perfect === true);
}

// better line widens the safe band
check('line upgrades widen the safe band',
      tensionBand(3).safeHi > tensionBand(0).safeHi && tensionBand(3).danger > tensionBand(0).danger);

// --- economy ---
{
  const s = createDay(makeRng(3));
  s.catches = [{ speciesId: 'koi', kg: 2.2, value: 268, perfect: true, hour: 17 }];
  check('day worth counts cooler', dayWorth(s) === 25 + 268);
  const coins = sellAll(s);
  check('sell all pays out and empties', coins === 268 && s.coins === 293 && s.catches.length === 0 && s.soldCount === 1);
  const bait = buyBait(s, 'shrimp');
  check('buy bait stocks five', bait.ok && s.baitStock.shrimp === 5 && s.coins === 293 - 30);
  s.baitId = 'shrimp';
  consumeBait(s);
  check('casting consumes bait', s.baitStock.shrimp === 4);
  s.baitStock.shrimp = 0;
  consumeBait(s);
  check('empty bait falls back to worm', s.baitId === 'worm');
  const gear = buyGear(s, 'rod');
  check('buy gear levels up', gear.ok && s.gear.rod === 1);
  s.coins = 0;
  check('cannot buy without coins', !buyGear(s, 'line').ok && !buyBait(s, 'glow').ok);
  s.gear.rod = 3;
  check('maxed gear refused', !buyGear(s, 'rod').ok);
}

// --- grading ---
{
  const s = createDay(makeRng(5));
  check('empty day grades low', ['D', 'E'].includes(dayGrade(s).grade));
  s.coins = 700; s.soldCoins = 675;
  check('golden day grades S', dayGrade(s).grade === 'S');
}

// --- a full simulated day with a decent angler earns real money ---
{
  const rng = makeRng('full-day');
  const s = createDay(rng);
  s.phase = 'aim';
  let casts = 0;
  while (s.timeLeft > 0 && casts < 80) {
    casts++;
    s.castDistance = castDistanceFor(0.85, s.wind);
    startWait(rng, s);
    s.timeLeft -= s.waitTimer;
    if (s.timeLeft <= 0) break;
    hookFish(rng, s, 0.25);
    for (let i = 0; i < 60 * 60 && s.phase === 'fight'; i++) {
      stepFight(rng, s, smartPolicy(s), 1 / 60);
      s.timeLeft -= 1 / 60;
    }
    if (s.phase === 'caught') s.phase = 'aim';
    s.timeLeft -= 2;
  }
  check(`a full day catches fish (${totalCaught(s)} in ${casts} casts)`, totalCaught(s) >= 8);
  check(`a full day is worth real coins (${dayWorth(s)}c)`, dayWorth(s) >= 150);
}

console.log(`sim tests: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
