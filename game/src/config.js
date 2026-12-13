// Lanterntide — One Golden Day: species, spots, bait and gear tables.
// Every name, fish and price here is original to this game.

export const VIEW = { width: 1280, height: 720, waterY: 318 };
export const DAY_SECONDS = 330;          // one golden day, 06:00 -> 19:00
export const DAY_START_HOUR = 6;
export const DAY_END_HOUR = 19;
export const GOLDEN_GOAL_COINS = 650;    // earn this and the day turns golden

// rarity: common | uncommon | rare | epic | legendary
export const SPECIES = [
  { id: 'minnow',   name: 'Pebble Minnow',    rarity: 'common',    kg: [0.05, 0.3],  base: 4,   fight: 0.35, body: '#b8c9c4', belly: '#eef3ec', fin: '#7fa39a', stripe: '#5d7f78', pattern: 'plain',   depth: 0.25 },
  { id: 'perch',    name: 'Sun Perch',        rarity: 'common',    kg: [0.2, 0.9],   base: 9,   fight: 0.55, body: '#e8a33d', belly: '#fbe3ae', fin: '#c96f2a', stripe: '#8a4d1d', pattern: 'bars',    depth: 0.35 },
  { id: 'dace',     name: 'Reed Dace',        rarity: 'common',    kg: [0.15, 0.7],  base: 8,   fight: 0.5,  body: '#8fb573', belly: '#e6efc8', fin: '#5d8a4a', stripe: '#44663a', pattern: 'stripe',  depth: 0.3 },
  { id: 'trout',    name: 'Copper Trout',     rarity: 'uncommon',  kg: [0.5, 2.4],   base: 22,  fight: 0.95, body: '#b96a44', belly: '#f3d9b8', fin: '#8a4630', stripe: '#5f2f22', pattern: 'spots',   depth: 0.5 },
  { id: 'pike',     name: 'Reed Pike',        rarity: 'uncommon',  kg: [0.8, 3.6],   base: 30,  fight: 1.15, body: '#5d7a4a', belly: '#d9e2b0', fin: '#3f5a34', stripe: '#cfe0a0', pattern: 'spots',   depth: 0.45, long: true },
  { id: 'carp',     name: 'Moon Carp',        rarity: 'uncommon',  kg: [0.9, 4.2],   base: 34,  fight: 1.05, body: '#c9b458', belly: '#f4ecc4', fin: '#9a8438', stripe: '#7a682a', pattern: 'scales',  depth: 0.65 },
  { id: 'eel',      name: 'Glass Eel',        rarity: 'rare',      kg: [0.4, 1.8],   base: 55,  fight: 1.3,  body: '#9fd8d2', belly: '#e8fbfa', fin: '#5fb3ac', stripe: '#3d8a90', pattern: 'plain',   depth: 0.8, long: true },
  { id: 'catfish',  name: 'Lantern Catfish',  rarity: 'rare',      kg: [1.5, 6.5],   base: 78,  fight: 1.55, body: '#4a5a7a', belly: '#b9c4d9', fin: '#33415e', stripe: '#ffd97a', pattern: 'whiskers', depth: 0.85 },
  { id: 'sturgeon', name: 'Royal Sturgeon',   rarity: 'epic',      kg: [3, 11],      base: 150, fight: 1.9,  body: '#6a7a8c', belly: '#dfe6ec', fin: '#47586c', stripe: '#2e3d52', pattern: 'plates',  depth: 0.9, long: true },
  { id: 'koi',      name: 'Golden Koi',       rarity: 'epic',      kg: [0.8, 3.2],   base: 190, fight: 1.6,  body: '#f2b53a', belly: '#fff0c0', fin: '#e07f2e', stripe: '#fff6d8', pattern: 'scales',  depth: 0.55 },
  { id: 'oldman',   name: 'Old Man of the Lake', rarity: 'legendary', kg: [6, 16],   base: 420, fight: 2.4,  body: '#3d6a6e', belly: '#cfe8dd', fin: '#274e55', stripe: '#ffd97a', pattern: 'whiskers', depth: 0.95 },
];

export const RARITY = {
  common:    { label: 'Common',    color: '#cfe3d8', weight: 100 },
  uncommon:  { label: 'Uncommon',  color: '#8fd98a', weight: 42 },
  rare:      { label: 'Rare',      color: '#6fc3ff', weight: 16 },
  epic:      { label: 'Epic',      color: '#d99aff', weight: 5 },
  legendary: { label: 'LEGENDARY', color: '#ffd97a', weight: 1.1 },
};

// Three spots along the lake. Deeper spots hide heavier fish but bite slower.
export const SPOTS = [
  { id: 'shallows', name: 'Reed Shallows',   key: '1', depth: 0.35, biteSpeed: 1.25, rareBoost: 0.7,  blurb: 'Warm reeds, quick bites, small fish.' },
  { id: 'pier',     name: 'Sunken Pier',     key: '2', depth: 0.6,  biteSpeed: 1.0,  rareBoost: 1.15, blurb: 'Old posts shelter trout and pike.' },
  { id: 'hole',     name: 'Lantern Hole',    key: '3', depth: 0.9,  biteSpeed: 0.75, rareBoost: 2.1,  blurb: 'Deep and dark. Something old lives here.' },
];

export const BAITS = [
  { id: 'worm',   name: 'Garden Worm',  price: 0,  rareBoost: 1,   biteSpeed: 1,    blurb: 'Free forever. Honest work.' },
  { id: 'shrimp', name: 'River Shrimp', price: 6,  rareBoost: 1.7, biteSpeed: 1.15, blurb: 'Rare fish notice shrimp.' },
  { id: 'glow',   name: 'Glow Lure',    price: 14, rareBoost: 2.6, biteSpeed: 0.9,  blurb: 'A tiny lantern on your hook.' },
];

// Gear levels 0..3. Each level is a real mechanical change, not a number tax.
export const GEAR = [
  { id: 'rod',    name: 'Rod',    levels: ['Bamboo Rod', 'Cedar Rod', 'Carbon Rod', 'Lantern Rod'],
    prices: [60, 140, 300], blurb: 'Reels faster, tires fish sooner.' },
  { id: 'line',   name: 'Line',   levels: ['Twine Line', 'Braided Line', 'Silk Line', 'Moonthread Line'],
    prices: [50, 120, 260], blurb: 'A wider safe tension band before it snaps.' },
  { id: 'cooler', name: 'Cooler', levels: ['Wicker Basket', 'Tin Cooler', 'Ice Cooler', 'Gilded Cooler'],
    prices: [45, 110, 240], blurb: 'Fish sell fresher: +12% price per level.' },
];

export function speciesById(id) { return SPECIES.find((s) => s.id === id) ?? SPECIES[0]; }
export function spotById(id) { return SPOTS.find((s) => s.id === id) ?? SPOTS[0]; }
export function baitById(id) { return BAITS.find((b) => b.id === id) ?? BAITS[0]; }
