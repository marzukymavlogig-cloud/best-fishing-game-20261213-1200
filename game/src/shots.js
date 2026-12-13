// Screenshot presets (?shot=cover|bite|shop|title): real game states, seeded
// and frozen at a flattering instant, rendered by the game's own code.

import { speciesById } from './config.js';

function seedCatches(state) {
  state.catches = [
    { speciesId: 'perch', kg: 0.62, value: 11, perfect: false, hour: 7.2 },
    { speciesId: 'trout', kg: 1.84, value: 41, perfect: true, hour: 8.1 },
    { speciesId: 'pike', kg: 2.65, value: 52, perfect: false, hour: 9.4 },
    { speciesId: 'carp', kg: 3.1, value: 58, perfect: false, hour: 11.0 },
    { speciesId: 'eel', kg: 1.12, value: 74, perfect: true, hour: 13.6 },
    { speciesId: 'catfish', kg: 4.4, value: 118, perfect: false, hour: 16.2 },
    { speciesId: 'dace', kg: 0.55, value: 9, perfect: false, hour: 17.0 },
  ];
  state.soldCount = 5;
  state.soldCoins = 117;
  state.coins = 142;
  state.bestKg = 4.4;
  state.gear = { rod: 1, line: 1, cooler: 1 };
  state.baitStock = { worm: Infinity, shrimp: 7, glow: 4 };
}

export function applyShotPreset(state, shot) {
  if (!shot) return false;
  seedCatches(state);
  state.wind = 0.45;
  if (shot === 'cover') {
    // Mid-fight at golden hour: a Golden Koi thrashing on the line.
    state.phase = 'fight';
    state.spotId = 'pier';
    state.baitId = 'glow';
    state.timeLeft = 330 * (1 - (17.35 - 6) / 13);
    state.castDistance = 78;
    const koi = speciesById('koi');
    state.hooked = { speciesId: 'koi', kg: 2.86, perfect: true, distance: 34,
      tension: 57, stamina: 62, mood: 'calm', moodTimer: 2, overTension: 0,
      slackTimer: 0, fight: koi.fight };
    state.message = 'A Golden Koi on the line — keep the needle in the green!';
    state.messageTimer = 3;
  } else if (shot === 'bite') {
    state.phase = 'bite';
    state.spotId = 'shallows';
    state.baitId = 'shrimp';
    state.timeLeft = 330 * (1 - (7.4 - 6) / 13);
    state.castDistance = 62;
    state.biteWindow = 0.8;
    state.message = 'The bobber plunges — set the hook NOW!';
    state.messageTimer = 3;
  } else if (shot === 'shop') {
    state.phase = 'shop';
    state.returnPhase = 'aim';
    state.spotId = 'hole';
    state.baitId = 'glow';
    state.timeLeft = 330 * (1 - (17.7 - 6) / 13);
  } else if (shot === 'title') {
    state.phase = 'title';
    state.catches = [];
    state.soldCount = 0; state.soldCoins = 0; state.coins = 25;
    state.timeLeft = 330 * (1 - (8.2 - 6) / 13);
    state.spotId = 'shallows';
  } else {
    return false;
  }
  return true;
}
