// The rules of Deeproot: the world, the bag, the things that bite, and the menus.
// Everything drawn in 3D goes through the stage.
import { Stage } from './stage';

const $ = (i) => document.getElementById(i);

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
  lerp = (a, b, t) => a + (b - a) * t,
  ss = (a, b, x) => {
    x = clamp((x - a) / (b - a), 0, 1);
    return x * x * (3 - 2 * x);
  },
  TAU = Math.PI * 2,
  rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a)),
  pick = (a) => a[Math.floor(Math.random() * a.length)];
const rngOf = (s) => () => {
  s |= 0;
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches,
  coarse = matchMedia('(pointer:coarse)').matches;
const fail = (m) => {
  $('load').textContent = m;
  throw new Error(m);
};

/* ---------- the world: one flat grid seen from above. tl holds walls and things, fl the floor, lq water (1) and lava (2) ---------- */
const WW = 300,
  MID = 150,
  N = WW * WW;
let tl = new Uint8Array(N),
  fl = new Uint8Array(N),
  lq = new Uint8Array(N),
  seen = new Uint8Array(N);
const at = (i, j) => (i < 0 || i >= WW || j < 0 || j >= WW ? 27 : tl[j * WW + i]),
  flAt = (i, j) => (i < 0 || i >= WW || j < 0 || j >= WW ? 1 : fl[j * WW + i]),
  lqAt = (i, j) => (i < 0 || i >= WW || j < 0 || j >= WW ? 0 : lq[j * WW + i]);

/* ---------- tiles ---------- */
/* s solid, h seconds to break with power 1, t tool tier, d drop, l light, c map colour */
const D = [];
const tile = (id, o) => (D[id] = Object.assign({ id, s: 1, h: 0.5, t: 0, l: null, c: '#888' }, o));
tile(0, { n: 'Air', s: 0, c: '#000' });
tile(1, { n: 'Soil', h: 0.32, d: 'soil', c: '#7a5238', sn: 'soft' });
tile(2, { n: 'Grass', h: 0.34, d: 'soil', c: '#6fa845', sn: 'soft' });
tile(3, { n: 'Stone', h: 0.75, t: 1, d: 'stone', c: '#77788a' });
tile(4, { n: 'Sand', h: 0.3, d: 'sand', c: '#e0c07c', sn: 'soft' });
tile(5, { n: 'Snow', h: 0.3, d: 'snow', c: '#e6f0fa', sn: 'soft' });
tile(6, { n: 'Planks', h: 0.45, d: 'plank', c: '#b57a45', sn: 'wood' });
tile(7, { n: 'Stone brick', h: 0.8, t: 1, d: 'brick', c: '#8d8ea0' });
tile(8, { n: 'Glowmoss', h: 0.7, t: 1, d: 'moss', c: '#3f8f86', l: [0.02, 0.1, 0.1] });
tile(9, { n: 'Violet slate', h: 1.25, t: 3, d: 'slate', c: '#6a4f9a' });
tile(10, { n: 'Basalt', h: 1.6, t: 4, d: 'basalt', c: '#3a3038' });
tile(11, { n: 'Copper ore', h: 1, t: 1, d: 'copper', c: '#e08a4a' });
tile(12, { n: 'Iron ore', h: 1.3, t: 2, d: 'iron', c: '#d8c4b4' });
tile(13, { n: 'Sunstone', h: 1.6, t: 3, d: 'sun', c: '#ffd24a', l: [0.2, 0.13, 0.03] });
tile(14, { n: 'Prism', h: 2, t: 4, d: 'prism', c: '#ff8ae0', l: [0.22, 0.08, 0.24] });
tile(15, { n: 'Ember ore', h: 2.4, t: 5, d: 'ember', c: '#ff6a2a', l: [0.34, 0.11, 0.02] });
tile(16, { n: 'Ice', h: 0.6, t: 1, d: 'ice', c: '#9fd4ee' });
tile(17, { n: 'Glass', h: 0.2, d: 'glass', c: '#cfeaf2', cl: 1 });
tile(18, { n: 'Platform', s: 2, h: 0.15, d: 'platform', c: '#c08a50', sn: 'wood' });
tile(19, { n: 'Torch', s: 0, h: 0.05, d: 'torch', l: [1.5, 0.84, 0.36], c: '#ffd080', sn: 'wood' });
tile(20, { n: 'Workbench', s: 0, h: 0.3, d: 'bench', c: '#c98a4a', sn: 'wood' });
tile(21, { n: 'Furnace', s: 0, h: 0.6, d: 'furnace', l: [0.8, 0.34, 0.1], c: '#a08078' });
tile(22, { n: 'Anvil', s: 0, h: 0.6, d: 'anvil', c: '#9aa0b0' });
tile(23, { n: 'Chest', s: 0, h: 0.4, t: 0, c: '#ffb040', l: [0.25, 0.16, 0.05], sn: 'wood' });
tile(24, { n: 'Reed door', s: 3, h: 0.2, d: 'door', c: '#c9b060', sn: 'wood' });
tile(25, { n: 'Bedroll', s: 0, h: 0.2, d: 'bed', c: '#d05a5a', sn: 'soft' });
tile(26, { n: 'Ladder', s: 0, h: 0.1, d: 'ladder', c: '#b58a50', sn: 'wood', climb: 1 });
tile(27, { n: 'Bedrock', h: 1e9, t: 99, c: '#1a141c' });
tile(28, { n: 'Life bloom', s: 0, h: 0.6, d: 'bloom', l: [0.55, 0.14, 0.22], c: '#ff5a80', sn: 'soft' });
tile(29, { n: 'Glowcap', s: 0, h: 0.05, d: 'cap', l: [0.1, 0.55, 0.6], c: '#60e0e0', sn: 'soft' });
tile(30, { n: 'Sunherb', s: 0, h: 0.05, d: 'herb', l: [0.12, 0.09, 0.02], c: '#ffe070', sn: 'soft' });
tile(31, { n: 'Lantern', s: 0, h: 0.1, d: 'lantern', l: [1.35, 1.0, 0.62], c: '#ffe0a0' });
tile(32, { n: 'Heart altar', s: 0, h: 1e9, t: 99, l: [0.4, 0.6, 0.25], c: '#a0ff80' });
tile(33, { n: 'Old brick', h: 1, t: 1, d: 'oldbrick', c: '#5f7a78' });
tile(34, { n: 'Pot', s: 0, h: 0.05, c: '#c07850' });
tile(35, { n: 'Tall grass', s: 0, h: 0.02, c: '#7fb84a', sn: 'soft' });
tile(36, { n: 'Tree', s: 0, h: 0.8, d: 'wood', c: '#8a5a3a', sn: 'wood' });
tile(37, { n: 'Leaves', s: 0, h: 0.1, c: '#4f8f3a', sn: 'soft', ghost: 1 });
tile(38, { n: 'Sapling', s: 0, h: 0.05, d: 'seed', c: '#80c050', sn: 'soft' });
tile(39, { n: 'Crystal spike', s: 0, h: 0.3, t: 1, d: 'shard', l: [0.45, 0.18, 0.75], c: '#c080ff' });
tile(40, { n: 'Flower', s: 0, h: 0.02, c: '#ff9ab0', sn: 'soft' });
tile(41, { n: 'Cactus', s: 0, h: 0.3, d: 'cactus', c: '#5a9a50', sn: 'soft' });
tile(42, { n: 'Glow lamp', s: 0, h: 0.1, d: 'glowlamp', l: [0.35, 1.0, 1.1], c: '#80f0ff' });
for (const k of [20, 21, 22, 23, 32, 34, 36, 39, 28]) D[k].s = 4;
D[1].n = 'Clay soil';
D[36].n = 'Root knot';
D[36].h = 0.9;
D[25].s = 0;
D[39].h = 0.6;
D[28].h = 0.5;
tile(43, { n: 'Sunherb sprout', s: 0, h: 0.05, d: 'herb', c: '#a0b050', sn: 'soft' });
tile(44, { n: 'Glowcap sprout', s: 0, h: 0.05, d: 'cap', l: [0.03, 0.14, 0.16], c: '#408888', sn: 'soft' });
tile(45, { n: 'Bones', s: 0, h: 0.05, c: '#d8d0b8' });
tile(46, { n: 'Storage box', s: 4, h: 0.5, d: 'box', c: '#d09a58', sn: 'wood' });
tile(47, { n: 'Cooking pot', s: 4, h: 0.5, d: 'kettle', l: [0.75, 0.36, 0.1], c: '#d07a34' });
tile(48, { n: 'Waystone', s: 4, h: 0.8, t: 1, d: 'way', l: [0.2, 0.62, 0.56], c: '#7cf0d8' });
tile(49, { n: 'Pressure plate', s: 0, h: 0.4, d: 'plate', c: '#8fb0a4' });
tile(50, { n: 'Floor spikes', s: 0, h: 0.6, t: 1, d: 'spikes', c: '#c8d2e0' });
tile(51, { n: 'Strongbox', s: 4, h: 0.8, c: '#e0b040', l: [0.12, 0.34, 0.32] });
tile(52, { n: 'Cracked brick', h: 0.4, d: 'oldbrick', c: '#a89a6c', l: [0.42, 0.27, 0.08] });
tile(53, { n: 'Guest bed', s: 4, h: 0.4, d: 'cot', c: '#4f7ab8', sn: 'wood' });
tile(54, { n: 'Turnip sprout', s: 0, h: 0.05, d: 'turnip', c: '#5f7a48', sn: 'soft' });
tile(55, { n: 'Moon turnip', s: 0, h: 0.05, d: 'turnip', l: [0.14, 0.05, 0.16], c: '#c060c8', sn: 'soft' });
tile(56, { n: 'Pepper sprout', s: 0, h: 0.05, d: 'pepper', c: '#5f7a48', sn: 'soft' });
tile(57, { n: 'Ember pepper', s: 0, h: 0.05, d: 'pepper', l: [0.24, 0.09, 0.02], c: '#ff5a1c', sn: 'soft' });
tile(58, { n: 'Oat sprout', s: 0, h: 0.05, d: 'oats', c: '#5f7a48', sn: 'soft' });
tile(59, { n: 'Cave oats', s: 0, h: 0.05, d: 'oats', c: '#f0c860', sn: 'soft' });
tile(60, { n: 'Table', s: 4, h: 0.3, d: 'table', l: [0.34, 0.2, 0.07], c: '#c98a4a', sn: 'wood' });
tile(61, { n: 'Chair', s: 4, h: 0.2, d: 'chair', c: '#c98a4a', sn: 'wood' });
tile(62, { n: 'Bookshelf', s: 4, h: 0.4, d: 'shelf', c: '#8a5a3a', sn: 'wood' });
tile(63, { n: 'Rug', s: 0, h: 0.1, d: 'rug', c: '#b03a48', sn: 'soft' });
tile(64, { n: 'Planter', s: 4, h: 0.2, d: 'planter', c: '#5f9e40' });
tile(65, { n: 'Fish tank', s: 4, h: 0.4, d: 'tank', l: [0.1, 0.36, 0.5], c: '#3fa0c8' });
tile(66, { n: 'Hearth', s: 4, h: 0.6, d: 'hearth', l: [1.3, 0.66, 0.24], c: '#d08a58' });
tile(67, { n: 'Pale root', h: 2.2, t: 4, d: 'pale', c: '#b8a898', sn: 'wood' });
tile(68, { n: 'Nightglass', h: 3, t: 5, d: 'nightglass', c: '#2c3664' });
tile(69, { n: 'Star ore', h: 3.6, t: 5, d: 'star', c: '#8cc8ff', l: [0.12, 0.26, 0.42] });
tile(72, { n: 'Sealed brick', h: 1e9, t: 99, c: '#4c5c78' });
tile(73, { n: 'Gate', s: 4, h: 1e9, t: 99, c: '#f0b04a', l: [0.3, 0.12, 0.06] });
tile(74, { n: 'Trial bowl', s: 4, h: 1e9, t: 99, c: '#ff7a4a', l: [1.2, 0.55, 0.28] });
tile(75, { n: 'Cold bowl', s: 4, h: 1e9, t: 99, c: '#7c90b0' });
tile(70, { n: 'The Taproot', s: 4, h: 1e9, t: 99, c: '#a9f060', l: [0.55, 0.85, 0.35] });
tile(71, { n: 'Moonbell', s: 0, h: 0.05, d: 'herb', c: '#8cc0f0', l: [0.16, 0.3, 0.5], sn: 'soft' });
/* buried in the rock: see `hide` */
tile(76, { n: 'Geode', h: 1.5, t: 1, c: '#a8a4b8' });
tile(77, { n: 'Old bones', h: 1.1, t: 1, c: '#e0d6bc' });
const BEAST = ['Digger', 'Longneck', 'Sailwing', 'Threehorn'];
for (let k = 0; k < 4; k++) tile(78 + k, { n: `${BEAST[k]} skeleton`, s: 4, h: 0.6, d: 'beast' + k, c: '#e9e0c8' });
const GEO = [
  ['Honey geode', '#ffc040', [0.95, 0.6, 0.2]],
  ['Milk geode', '#d4def8', [0.62, 0.68, 0.85]],
  ['Moss geode', '#54e8b8', [0.2, 0.9, 0.66]],
  ['Sunset geode', '#ff9050', [1.0, 0.45, 0.22]],
  ['Frost geode', '#80d8ff', [0.28, 0.66, 1.0]],
  ['Violet geode', '#f080f0', [0.8, 0.3, 0.95]],
  ['Fire geode', '#ff7a24', [1.15, 0.36, 0.1]],
  ['Moon geode', '#a0c8ff', [0.42, 0.58, 1.05]],
];
GEO.forEach(([n, c, l], k) => tile(82 + k, { n, s: 4, h: 0.4, d: 'geo' + k, c, l: l.map((v) => v * 0.62) }));
/* where the creatures come from: dig one out and the dark round it stays empty */
const NEST = 90,
  NESTED = (t) => t >= NEST && t < NEST + 9;
[
  ['Gloop clutch', 1.4, 0, '#5cba52', [0.12, 0.3, 0.1]],
  ['Husk den', 1.8, 1, '#8a6a4a', [0.24, 0.16, 0.04]],
  ['Mother cap', 2, 1, '#2f8c88', [0.08, 0.42, 0.38]],
  ['Scarab mound', 2.4, 1, '#e0c07c', [0.24, 0.13, 0.04]],
  ['Rime house', 3, 2, '#b4d8f4', [0.12, 0.32, 0.42]],
  ['Shard comb', 4, 3, '#8450d0', [0.42, 0.18, 0.5]],
  ['Cinder vent', 5, 3, '#5a464e', [0.75, 0.3, 0.07]],
  ['Gnaw mouth', 6, 4, '#e0a898', [0.24, 0.1, 0.1]],
  ['Shade stone', 7, 4, '#3a4678', [0.2, 0.34, 0.62]],
].forEach(([n, h, t, c, l], k) => tile(NEST + k, { n, s: 4, h, t, c, mc: '#ff4a5a', l }));
/* one great thing in each country: [name, what it is, what it wants, how many, what it gives, how that reads] */
const WON = 100,
  WONDER = [
    ['The Listening Stump', 'It has heard everything anybody ever dug down here', 'berry', 10, { mend: 0.5 }, 'Wounds close a little by themselves', [1, 0.75, 0.3]],
    ['The Stopped Clock', 'Ten to four, for about four hundred years', 'febar', 6, { run: 0.04 }, 'You walk a little faster', [1, 0.8, 0.4]],
    ['The Drowned Bell', 'Too heavy to carry off, so the moss has kept it', 'cap', 12, { staff: 0.1 }, 'Staffs hit harder', [0.3, 1.1, 0.9]],
    ['The Half Face', 'The rest of it is a long way down', 'cactus', 12, { arm: 2 }, 'Armour 2', [0.3, 1, 0.85]],
    ['The Ship in the Ice', 'It came by river, before the river stopped', 'cloth', 14, { bow: 0.1 }, 'Arrows hit harder', [0.9, 0.85, 0.7]],
    ['The Choir', 'Nine voices, each one holding its breath', 'shard', 16, { dmg: 0.05 }, 'You hit a little harder', [1, 0.5, 1.2]],
    ['The Old Anvil', 'Whoever used this did not go through doors', 'ember', 8, { dig: 0.08 }, 'You dig a little faster', [1.4, 0.6, 0.15]],
    ['The Cradle', 'Woven for something that has since got up and left', 'herb', 14, { mend: 0.5 }, 'Wounds close a little by themselves', [0.6, 0.95, 1.2]],
    ['The Fallen Moon', 'It is smaller than it looked from below', 'star', 10, { dmg: 0.05 }, 'You hit a little harder', [0.95, 1.05, 1.4]],
  ];
tile(99, { n: 'Old stone', s: 4, h: 1e9, t: 99, c: '#c8a0e8' });
WONDER.forEach(([n, , , , , , l], k) => {
  tile(WON + k, { n, s: 4, h: 1e9, t: 99, c: '#c8a0e8', l: l.map((v) => v * 0.22) });
  tile(WON + 10 + k, { n, s: 4, h: 1e9, t: 99, c: '#ffd8ff', l });
});
/* what each young plant turns into; the last three only grow in wet ground */
const RIPE = { 43: 30, 44: 29, 38: 36, 54: 55, 56: 57, 58: 59 };
/* floors */
const FL = [
  null,
  { n: 'soil', t: 'fsoil', c: '#4a3428' },
  { n: 'stone', t: 'fstone', c: '#474958' },
  { n: 'moss', t: 'fmoss', c: '#234f4e' },
  { n: 'sand', t: 'fsand', c: '#a08452' },
  { n: 'snow', t: 'fsnow', c: '#9fb4cc' },
  { n: 'slate', t: 'fslate', c: '#3a2c5a' },
  { n: 'basalt', t: 'fbas', c: '#241c24' },
  { n: 'old tiles', t: 'fold', c: '#3a5452' },
  { n: 'plank', t: 'fplank', c: '#8a5c36', made: 'platform' },
  { n: 'grass', t: 'fgrass', c: '#4d7a34' },
  { n: 'brick', t: 'fbrick', c: '#686a7c', made: 'path' },
  { n: 'soil', t: 'fpale', c: '#54465a' },
  { n: 'slate', t: 'fnight', c: '#232a4c' },
];
const isS = (i, j) => D[at(i, j)].s === 1;

const h2 = (x, y, s) => {
  let n = Math.imul((x * 374761393 + y * 668265263 + s * 2246822519) | 0, 1274126177);
  n ^= n >>> 13;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};

const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

/* ---------- items ---------- */
const I = {};
const item = (id, n, o) => (I[id] = Object.assign({ id, n, max: 999 }, o));
const blk = (id, t, n) => item(id, n || D[t].n, { place: t, k: 'block' });
blk('soil', 1);
blk('stone', 3);
blk('sand', 4);
blk('snow', 5);
blk('plank', 6);
blk('brick', 7);
blk('moss', 8);
blk('slate', 9);
blk('basalt', 10);
blk('ice', 16);
blk('glass', 17);
blk('oldbrick', 33);
blk('pale', 67);
blk('nightglass', 68);
for (const [a, b] of [
  ['torch', 19],
  ['bench', 20],
  ['furnace', 21],
  ['anvil', 22],
  ['door', 24],
  ['bed', 25],
  ['lantern', 31],
  ['glowlamp', 42],
  ['box', 46],
  ['kettle', 47],
  ['way', 48],
  ['plate', 49],
  ['spikes', 50],
  ['cot', 53],
  ['table', 60],
  ['chair', 61],
  ['shelf', 62],
  ['rug', 63],
  ['planter', 64],
  ['tank', 65],
  ['hearth', 66],
])
  blk(a, b);
for (let k = 0; k < 4; k++) {
  blk('beast' + k, 78 + k);
  [['skull', 'ribs', 'claws'], ['skull', 'ribs', 'tail'], ['skull', 'ribs', 'wing'], ['skull', 'ribs', 'horn']][k].forEach((n, i) => item(`bone${k}${i}`, `${BEAST[k]} ${n}`, { d: 'One of three. Put them together at a workbench' }));
  I['beast' + k].max = 1;
  I['beast' + k].d = ['Stand it up and you dig faster for good', 'Stand it up and you walk faster for good', 'Stand it up and you hit harder for good', 'Stand it up for armour 6, for good'][k];
}
GEO.forEach((g, k) => (blk('geo' + k, 82 + k), (I['geo' + k].d = 'Set it down and it lights the room in its own colour')));
item('seed', 'Root seed', { place: 38, k: 'block', d: 'Grows into a root knot' });
item('platform', 'Plank floor', { floor: 9, k: 'block', d: 'Also bridges water and lava' });
item('path', 'Brick path', { floor: 11, k: 'block' });
item('wood', 'Wood');
item('copper', 'Copper ore');
item('iron', 'Iron ore');
item('sun', 'Sunstone');
item('prism', 'Prism');
item('ember', 'Ember');
item('cubar', 'Copper bar');
item('febar', 'Iron bar');
item('subar', 'Sunsteel bar');
item('star', 'Fallen star');
item('stbar', 'Starsteel bar');
item('night', 'Nightheart', { d: 'What a guardian leaves when it dreams badly' });
item('gel', 'Gloop');
item('herb', 'Sunherb', { place: 43, k: 'block', d: 'Plant it to grow more' });
item('cap', 'Glowcap', { place: 44, k: 'block', d: 'Plant it to grow more' });
for (const [id, n, t] of [['turnip', 'Moon turnip', 54], ['pepper', 'Ember pepper', 56], ['oats', 'Cave oats', 58]]) item(id, n, { place: t, k: 'block', d: 'Plant it and keep the ground wet' });
I.cot.d = 'Build a room round it and somebody will move in';
item('can', 'Watering can', { k: 'can', max: 1, d: 'Fill it at a lake. Wet ground grows things fast' });
item('coin', 'Root coin', { d: 'Everyone who moves in takes these' });
item('keg', 'Blast keg', { k: 'keg', d: 'Throw it and stand back. Opens rock up to sunstone' });
item('pup', 'Gloopling bell', { k: 'pet', max: 1, d: 'Ring it and a gloopling follows you. It bites' });
item('mole', 'Mole bell', { k: 'pet', max: 1, d: 'Ring it and a mole follows you. It fetches what falls' });
item('mothling', 'Mothling bell', { k: 'pet', max: 1, d: 'Ring it and a mothling follows you. It shines' });
item('shard', 'Crystal shard');
item('cactus', 'Cactus');
item('cloth', 'Husk cloth');
item('wing', 'Bat wing');
item('berry', 'Roast cap', { heal: 30, d: 'Heals 30' });
item('potion', 'Sunherb tonic', { heal: 80, d: 'Heals 80' });
item('bloom', 'Life bloom', { life: 20, d: 'Adds 20 health for good' });
const tool = (id, n, p, t, d) =>
  item(id, n, {
    k: 'pick',
    pow: p,
    tier: t,
    dmg: d,
    max: 1,
    d: `Digs ${['', 'stone', 'iron', 'sunstone and slate', 'basalt and prism', 'everything'][t]}`,
  });
tool('pick1', 'Worn pick', 1, 1, 4);
tool('pick2', 'Copper pick', 1.55, 2, 6);
tool('pick3', 'Iron pick', 2.2, 3, 8);
tool('pick4', 'Sunsteel pick', 3.1, 4, 11);
tool('pick5', 'Prism pick', 4.6, 5, 15);
tool('pick6', 'Star pick', 6.6, 5, 20);
const swd = (id, n, d, o) => item(id, n, Object.assign({ k: 'sword', dmg: d, max: 1, d: `${d} damage` }, o));
swd('sword1', 'Wooden sword', 9);
swd('sword2', 'Copper sword', 15);
swd('sword3', 'Iron sword', 23);
swd('sword4', 'Sunsteel sword', 35);
swd('sword5', 'Prism blade', 50, { beam: 1, d: '50 damage, throws light' });
swd('sword6', 'Star blade', 68, { beam: 1, d: '68 damage, throws light' });
const bow = (id, n, d, l) => item(id, n, { k: 'bow', dmg: d, max: 1, glow: l, d: `${d} damage, uses arrows` });
bow('bow1', 'Wooden bow', 10);
bow('bow2', 'Iron bow', 19);
bow('bow3', 'Prism bow', 38, 1);
bow('bow4', 'Star bow', 52, 1);
const spear = (id, n, d, o) => item(id, n, Object.assign({ k: 'spear', dmg: d, max: 1, d: `${d} damage, reaches far and goes through` }, o));
spear('spear1', 'Copper spear', 13);
spear('spear2', 'Iron spear', 20);
spear('spear3', 'Sunsteel spear', 31);
spear('spear4', 'Ember pike', 44, { venom: 0.4, d: '44 damage, reaches far and leaves a burn' });
const wand = (id, n, d, o) => item(id, n, Object.assign({ k: 'staff', dmg: d, max: 1, d: `${d} damage, throws light and needs no arrows` }, o));
wand('staff1', 'Glowcap staff', 12, { ray: [0.35, 1.5, 1.5] });
wand('staff2', 'Star staff', 22, { ray: [1.7, 1.3, 0.4], seek: 1, d: '22 damage, its light finds its own way' });
wand('staff3', 'Ember staff', 32, { ray: [2, 0.7, 0.15], blast: 1.5, d: '32 damage to everything where it lands' });
/* one from each kind of sunken hall */
swd('sword7', 'Hollow fang', 34, { sip: 3, d: '34 damage, and every cut gives you 3 health back' });
item('bow5', 'Twin bow', { k: 'bow', dmg: 27, max: 1, twin: 1, d: '27 damage, two arrows for the price of one' });
wand('staff4', 'Storm staff', 26, { ray: [0.9, 0.8, 2.2], chain: 2, d: '26 damage, and it jumps to two more' });
item('chart', 'Old chart', { k: 'chart', d: 'Shows a sunken hall you have not found' });
item('arrow', 'Arrow');
item('horn', 'Mossy horn', { boss: 0, d: 'Calls Old Mossback in the hollow or moss' });
item('lure', 'Moth lure', { boss: 1, d: 'Calls the Prism Moth in the violet deep' });
item('drum', 'Ember drum', { boss: 2, d: 'Calls the Cinder Wyrm in the basalt' });
item('rattle', 'Pod rattle', { boss: 3, d: 'Calls the Lamp Stinger in the buried sands' });
item('chime', 'Ice chime', { boss: 4, d: 'Calls the Vault Warden in the frostvault' });
item('tune', 'Music box', { boss: 5, d: 'Plays to the Sleepless, far out in the Underroot' });
item('dawn', 'Dawn seed', { d: 'Bring it to the Great Root', max: 1 });
item('heart0', 'Mossheart', { d: 'Bring it to the Great Root', max: 1 });
item('heart1', 'Moonheart', { d: 'Bring it to the Great Root', max: 1 });
item('heart2', 'Emberheart', { d: 'Bring it to the Great Root', max: 1 });
I.kettle.d = 'Cooks what you catch';
I.plate.d = 'Whatever steps on it gets a dart from every wall';
I.spikes.d = 'Up and down, all day. They bite whatever stands there';
I.way.d = 'Walk from one stone to any other';
const rod = (id, n, tier, d) => item(id, n, { k: 'rod', tier, max: 1, d });
rod('rod1', 'Reed rod', 1, 'Point at water and cast');
rod('rod2', 'Iron rod', 2, 'Kinder on the line, and it can fish in lava');
item('minnow', 'Root minnow', { d: 'Lives in every lake. Good in a stew' });
item('glowfin', 'Glowfin', { d: 'Lives in the mossdeep. Lights up a broth' });
item('char', 'Frost char', { d: 'Lives in the frostvault. Roast it' });
item('moonray', 'Moon ray', { d: 'Lives in the violet deep. Bake it in a pie' });
item('eel', 'Ember eel', { d: 'Lives in lava. Needs an iron rod' });
item('king', 'Blind king', { d: 'Very old, very rare. Fit for a feast' });
/* a meal lasts a while, one at a time; `fed` says what it does */
const meal = (id, n, heal, last, d, fed) => item(id, n, { heal, last, fed, d: `Heals ${heal}. ${d} for ${last / 60} minutes` });
meal('stew', 'Root stew', 40, 240, 'Digs faster', { dig: 0.35 });
meal('broth', 'Glow broth', 50, 240, 'Wounds close', { mend: 2.5 });
meal('roast', 'Frost roast', 60, 240, 'Armour 6', { arm: 6 });
meal('pie', 'Moon pie', 70, 240, 'Hits harder', { dmg: 0.25 });
meal('skewer', 'Ember skewer', 70, 240, 'Walks faster', { run: 0.2 });
meal('bread', 'Oat bread', 45, 300, 'Wounds close, walks faster', { mend: 1.5, run: 0.08 });
meal('chili', 'Ember chili', 60, 300, 'Hits harder, walks faster', { dmg: 0.2, run: 0.1 });
meal('soup', 'Turnip soup', 60, 300, 'Digs faster, armour 4', { dig: 0.25, arm: 4 });
meal('feast', "King's feast", 200, 480, 'All five at once', { dig: 0.35, mend: 2.5, arm: 6, dmg: 0.25, run: 0.2 });
const FED = { dig: 'Digs faster', mend: 'Wounds close', arm: 'Armour', dmg: 'Hits harder', run: 'Walks faster' };
/* gear is worn on one of four places; what is not worn sits in the bag */
const gear = (id, n, d, o) => item(id, n, Object.assign({ k: 'gear', max: 1, d }, o));
gear('arm1', 'Copper mail', 'Armour 4', { arm: 4 });
gear('arm2', 'Iron mail', 'Armour 8', { arm: 8 });
gear('arm3', 'Sunsteel mail', 'Armour 13', { arm: 13 });
gear('arm4', 'Prism mail', 'Armour 19', { arm: 19 });
gear('arm5', 'Star mail', 'Armour 26, wounds close', { arm: 26, fx: { mend: 1.5 } });
gear('boots', 'Feather boots', 'Dash twice as often', { fx: { dash: 1 } });
gear('lamp', 'Glowcap lamp', 'Lights your way', { fx: { lamp: 1 } });
gear('ring', 'Magnet ring', 'Pulls things from further', { fx: { pull: 1 } });
gear('gloves', 'Vault gloves', 'Digs faster. Traps do not feel you', { fx: { dig: 0.25, sure: 1 } });
gear('band', 'Sting band', 'What you hit keeps hurting', { fx: { venom: 0.35 } });
gear('crown', 'Rime crown', 'Armour 5. Things close to you slow down', { arm: 5, fx: { chill: 1 } });
gear('mask', 'Sleepless mask', 'Armour 9, hits harder. Its eyes are a lamp', { arm: 9, fx: { dmg: 0.15, lamp: 1 } });
gear('coat', 'Canvas coat', 'Armour 5, digs faster', { arm: 5, fx: { dig: 0.15 } });
gear('cloak', 'Leaf cloak', 'Armour 9, walks faster', { arm: 9, fx: { run: 0.08 } });
gear('robe', 'Night robe', 'Armour 13, stronger staffs', { arm: 13, fx: { staff: 0.2 } });
gear('hood', 'Leaf hood', 'Armour 2, stronger bows', { arm: 2, fx: { bow: 0.15 } });
gear('hat', 'Star hat', 'Armour 2, stronger staffs. The star is a lamp', { arm: 2, fx: { staff: 0.15, lamp: 1 } });
gear('mitts', 'Rime mitts', 'Armour 4, hits harder', { arm: 4, fx: { dmg: 0.1 } });
gear('toes', 'Steel toes', 'Armour 3. Floor spikes do not reach you', { arm: 3, fx: { toe: 1 } });
gear('treads', 'Ice treads', 'Armour 4, walks faster', { arm: 4, fx: { run: 0.1 } });
/* three from the same hand do more together: [name, what it says, what it does, the things] */
const SETS = [
  ['Prospector', 'digs much faster, and finds come to you', { dig: 0.4, pull: 1 }, ['coat', 'lamp', 'gloves', 'toes']],
  ['Hunter', 'arrows hit harder and go through', { bow: 0.25, pierce: 1 }, ['cloak', 'hood', 'band', 'boots']],
  ['Rime', 'armour 8, and wounds close', { arm: 8, mend: 2 }, ['crown', 'mitts', 'treads']],
  ['Star', 'staffs hit harder and throw three lights', { staff: 0.25, fan: 1 }, ['robe', 'hat', 'ring']],
];
for (const [n, , , L] of SETS) for (const id of L) I[id].d += `. ${n} set`;
/* what each kind of weapon does on the way out of a dash */
const BURST = { sword: 'Out of a dash: a full turn', spear: 'Out of a dash: a long thrust', bow: 'Out of a dash: five arrows for one', staff: 'Out of a dash: a ring of light' };
for (const id in I) if (BURST[I[id].k]) I[id].d += `. ${BURST[I[id].k]}`;
/* cloth can be dyed: [name, what it is made of] in the order the pictures have them */
const DYE = [
  ['As it was sewn', null],
  ['Copper red', 'copper'],
  ['Sunherb yellow', 'herb'],
  ['Cactus green', 'cactus'],
  ['Glowcap teal', 'cap'],
  ['Ice blue', 'ice'],
  ['Crystal violet', 'shard'],
  ['Prism pink', 'prism'],
  ['Basalt black', 'basalt'],
  ['Bone white', 'cloth'],
];

/* [makes, how many, station, needs] */
const REC = [
  ['plank', 4, 0, { wood: 1 }],
  ['torch', 4, 0, { wood: 1, gel: 1 }],
  ['torch', 3, 0, { wood: 3 }],
  ['bench', 1, 0, { plank: 8 }],
  ['platform', 4, 0, { plank: 2 }],
  ['path', 4, 1, { stone: 2 }],
  ['seed', 1, 1, { wood: 2, gel: 1 }],
  ['arrow', 12, 0, { wood: 1, stone: 1 }],
  ['sword1', 1, 1, { plank: 8 }],
  ['bow1', 1, 1, { plank: 8, gel: 3 }],
  ['door', 2, 1, { plank: 4 }],
  ['box', 1, 1, { plank: 12 }],
  ['bed', 1, 1, { plank: 6, cloth: 4 }],
  ['bed', 1, 1, { plank: 6, gel: 8 }],
  ['furnace', 1, 1, { stone: 16, torch: 2 }],
  ['brick', 4, 1, { stone: 4 }],
  ['rod1', 1, 1, { plank: 5, gel: 4 }],
  ['kettle', 1, 1, { stone: 8, cubar: 4 }],
  ['way', 1, 1, { stone: 12, cubar: 4, cap: 4 }],
  ['stew', 1, 4, { minnow: 2, herb: 1 }],
  ['broth', 1, 4, { glowfin: 1, cap: 2 }],
  ['roast', 1, 4, { char: 1, herb: 2 }],
  ['pie', 1, 4, { moonray: 1, cap: 2, herb: 1 }],
  ['skewer', 1, 4, { eel: 1, cactus: 2 }],
  ['feast', 1, 4, { king: 1, herb: 2, cap: 2, cactus: 1 }],
  ['cot', 1, 1, { plank: 10, cloth: 5 }],
  ['table', 1, 1, { plank: 6 }],
  ['chair', 1, 1, { plank: 3, cloth: 1 }],
  ['can', 1, 1, { cubar: 4 }],
  ['shelf', 1, 1, { plank: 14, cloth: 2 }],
  ['rug', 1, 1, { cloth: 6 }],
  ['planter', 1, 1, { brick: 4, soil: 2, herb: 1 }],
  ['tank', 1, 1, { glass: 8, plank: 4, minnow: 2 }],
  ['hearth', 1, 1, { brick: 12, torch: 4, febar: 2 }],
  ['keg', 2, 3, { sun: 1, gel: 6, cubar: 1 }],
  ['bread', 1, 4, { oats: 3 }],
  ['chili', 1, 4, { pepper: 2, cactus: 1 }],
  ['soup', 1, 4, { turnip: 2, herb: 1 }],
  ...[0, 1, 2, 3].map((k) => ['beast' + k, 1, 1, { [`bone${k}0`]: 1, [`bone${k}1`]: 1, [`bone${k}2`]: 1, plank: 8 }]),
  ['horn', 1, 1, { gel: 12, herb: 3, copper: 4 }],
  ['cubar', 1, 2, { copper: 3 }],
  ['febar', 1, 2, { iron: 3 }],
  ['subar', 1, 2, { sun: 3, iron: 1 }],
  ['glass', 3, 2, { sand: 3 }],
  ['berry', 1, 2, { cap: 1 }],
  ['potion', 2, 2, { herb: 2, cap: 1, glass: 1 }],
  ['lantern', 2, 2, { glass: 1, torch: 1, cubar: 1 }],
  ['anvil', 1, 1, { cubar: 6 }],
  ['pick2', 1, 1, { cubar: 6, plank: 4 }],
  ['sword2', 1, 1, { cubar: 6, plank: 2 }],
  ['arm1', 1, 1, { cubar: 10 }],
  ['spear1', 1, 1, { cubar: 5, plank: 6 }],
  ['staff1', 1, 1, { plank: 8, cap: 6, shard: 2 }],
  ['coat', 1, 1, { cloth: 8, cubar: 4 }],
  ['toes', 1, 3, { febar: 4, cloth: 2 }],
  ['spear2', 1, 3, { febar: 6, plank: 6 }],
  ['cloak', 1, 3, { cloth: 12, cactus: 6, febar: 4 }],
  ['hood', 1, 3, { cloth: 6, herb: 6, wing: 3 }],
  ['pick3', 1, 3, { febar: 7, plank: 4 }],
  ['sword3', 1, 3, { febar: 7, plank: 2 }],
  ['bow2', 1, 3, { febar: 6, cloth: 3 }],
  ['arm2', 1, 3, { febar: 12 }],
  ['lamp', 1, 3, { cap: 8, glass: 2, febar: 3 }],
  ['glowlamp', 2, 3, { cap: 2, glass: 1 }],
  ['rod2', 1, 3, { febar: 4, cloth: 3 }],
  ['boots', 1, 3, { wing: 6, febar: 4 }],
  ['ring', 1, 3, { iron: 6, shard: 6 }],
  ['mitts', 1, 3, { cloth: 6, ice: 12, febar: 3 }],
  ['treads', 1, 3, { ice: 12, febar: 6 }],
  ['spear3', 1, 3, { subar: 7, plank: 6 }],
  ['staff2', 1, 3, { subar: 5, shard: 10 }],
  ['robe', 1, 3, { cloth: 16, shard: 10, subar: 4 }],
  ['hat', 1, 3, { cloth: 10, shard: 6, subar: 2 }],
  ['pick4', 1, 3, { subar: 7, febar: 2 }],
  ['sword4', 1, 3, { subar: 8 }],
  ['arm3', 1, 3, { subar: 13 }],
  ['rattle', 1, 3, { cactus: 8, cloth: 4, cubar: 4 }],
  ['chime', 1, 3, { ice: 12, sun: 5, febar: 3 }],
  ['spikes', 2, 3, { febar: 1, brick: 4 }],
  ['plate', 1, 3, { cubar: 1, brick: 4 }],
  ['lure', 1, 3, { shard: 8, cap: 5, subar: 2 }],
  ['pick5', 1, 3, { prism: 9, subar: 3 }],
  ['sword5', 1, 3, { prism: 12, subar: 3 }],
  ['bow3', 1, 3, { prism: 10, cloth: 4 }],
  ['arm4', 1, 3, { prism: 16, subar: 4 }],
  ['spear4', 1, 3, { ember: 8, subar: 5, prism: 3 }],
  ['staff3', 1, 3, { ember: 10, prism: 6 }],
  ['drum', 1, 3, { ember: 8, cloth: 5, prism: 4 }],
  ['stbar', 1, 2, { star: 3, subar: 1 }],
  ['pick6', 1, 3, { stbar: 8, night: 1 }],
  ['sword6', 1, 3, { stbar: 10, night: 1 }],
  ['bow4', 1, 3, { stbar: 8, night: 1 }],
  ['arm5', 1, 3, { stbar: 16, night: 2 }],
  ['tune', 1, 3, { night: 3, stbar: 6, plank: 6 }],
];
/* these can only be made once the tinker has sold you the plan */
const PLAN = ['shelf', 'rug', 'planter', 'tank', 'hearth', 'keg'];
const STN = ['By hand', 'Workbench', 'Furnace', 'Anvil', 'Cooking pot'];

/* ---------- making the world: rings of country around the Great Root ---------- */
let seed = 1;
const vnj = (x, y, s) => {
    const i = Math.floor(x),
      j = Math.floor(y);
    let f = x - i,
      k = y - j;
    f = f * f * (3 - 2 * f);
    k = k * k * (3 - 2 * k);
    return lerp(lerp(h2(i, j, s), h2(i + 1, j, s), f), lerp(h2(i, j + 1, s), h2(i + 1, j + 1, s), f), k);
  },
  fb = (x, y, s) => vnj(x, y, s) * 0.55 + vnj(x * 2.1 + 9, y * 2.1, s + 1) * 0.3 + vnj(x * 4.3, y * 4.3 + 7, s + 2) * 0.15;
/* 0 hollow, 1 stoneworks, 2 mossdeep, 3 sands, 4 frost, 5 violet, 6 basalt */
const BIO = [
  { n: 'The Hollow', s: 'Roots, clay and copper', w: 1, f: 1 },
  { n: 'Old Stoneworks', s: 'Someone lived here once', w: 3, f: 2 },
  { n: 'Mossdeep', s: 'It glows when you are not looking', w: 8, f: 3 },
  { n: 'Buried Sands', s: 'Warm, dry and full of bones', w: 4, f: 4 },
  { n: 'Frostvault', s: 'Sunstone under the ice', w: 5, f: 5 },
  { n: 'Violet Deep', s: 'The walls are singing', w: 9, f: 6 },
  { n: 'Cinder Basalt', s: 'Bring a bridge', w: 10, f: 7 },
  { n: 'The Underroot', s: 'This is where it drinks', w: 67, f: 12 },
  { n: 'Nightglass', s: 'Stars fell this far', w: 68, f: 13 },
];
let turn = 0,
  /* 0 round the Great Root, 1 underneath it */
  deep = 0;
function bioAt(i, j) {
  if (deep) return Math.hypot(i - MID, j - MID) > 16 && fb(i * 0.024, j * 0.024, seed + 90) > 0.5 ? 8 : 7;
  const x = i - MID,
    z = j - MID,
    r = Math.hypot(x, z) + (fb(i * 0.03, j * 0.03, seed + 70) - 0.5) * 34,
    a = (((Math.atan2(z, x) + turn + (fb(i * 0.02, j * 0.02, seed + 80) - 0.5) * 1.5) % TAU) + TAU) % TAU;
  if (r < 38) return 0;
  if (r < 80) return 1 + (Math.floor((a / TAU) * 3) % 3);
  if (r < 119) return a < Math.PI ? 4 : 5;
  return 6;
}
/* the floor below: lakes, pale root and glass with stars in it. Smaller than the world, and worse */
function makeDeep() {
  const r = rngOf(seed + 4242),
    sd = seed + 500;
  for (let j = 0; j < WW; j++)
    for (let i = 0; i < WW; i++) {
      const q = j * WW + i,
        b = bioAt(i, j),
        R = Math.hypot(i - MID, j - MID);
      fl[q] = BIO[b].f;
      if (R > 104) {
        tl[q] = 27;
        continue;
      }
      const c = fb(i * 0.058, j * 0.058, sd + 31),
        t = Math.abs(fb(i * 0.034, j * 0.034, sd + 30) - 0.5),
        open = c > 0.55 || t < 0.026 || R < 7 + vnj(i * 0.3, j * 0.3, sd) * 3;
      tl[q] = open ? 0 : BIO[b].w;
      if (!open) continue;
      if (R > 14 && c > 0.575 && fb(i * 0.05 + 40, j * 0.05, sd + 44) > (b === 7 ? 0.56 : 0.64)) lq[q] = 1;
      else if (R > 5.5) {
        const k = r();
        tl[q] = b === 7 ? (k < 0.045 ? 71 : k < 0.06 ? 29 : k < 0.072 ? 45 : k < 0.075 ? 28 : 0) : k < 0.022 ? 71 : k < 0.034 ? 39 : k < 0.044 ? 45 : k < 0.047 ? 28 : k < 0.052 ? 34 : 0;
      }
    }
  for (let n = 0, g = 0; n < 130 && g < 9000; g++) {
    let i = 40 + Math.floor(r() * (WW - 80)),
      j = 40 + Math.floor(r() * (WW - 80));
    if (at(i, j) !== 68 && (at(i, j) !== 67 || r() < 0.8)) continue;
    n++;
    for (let m = 0; m < 5; m++) {
      if (at(i, j) === 67 || at(i, j) === 68) tl[j * WW + i] = 69;
      i += Math.floor(r() * 3) - 1;
      j += Math.floor(r() * 3) - 1;
    }
  }
  for (let k = 0, n = 0; k < 2000 && n < 16; k++) {
    const i = 50 + Math.floor(r() * (WW - 108)),
      j = 50 + Math.floor(r() * (WW - 108)),
      R = Math.hypot(i + 4 - MID, j + 3 - MID);
    if (R < 24 || R > 92 || at(i, j) === 33 || at(i + 7, j + 6) === 33) continue;
    n++;
    for (let a = 0; a < 8; a++)
      for (let c = 0; c < 7; c++) {
        const q = (j + c) * WW + i + a;
        tl[q] = !a || a === 7 || !c || c === 6 ? (r() < 0.14 ? 0 : 33) : 0;
        fl[q] = 8;
        lq[q] = 0;
      }
    tl[(j + 6) * WW + i + 4] = 0;
    tl[(j + 2) * WW + i + 3] = 23;
    tl[(j + 1) * WW + i + 1] = 42;
    tl[(j + 4) * WW + i + 6] = 34;
  }
  tl[MID * WW + MID] = 70;
}
/* the floor that is not being walked on waits here */
let other = null;
const blank = () => ({ tl: new Uint8Array(N), fl: new Uint8Array(N).fill(1), lq: new Uint8Array(N), se: new Uint8Array(N), under: {}, boxes: {}, ways: [], cots: [], folk: [], wet: new Map() });
const pocket = () => ({ tl, fl, lq, se: seen, under, boxes, ways, cots, folk, wet });
function unpocket(o) {
  tl = o.tl;
  fl = o.fl;
  lq = o.lq;
  seen = o.se;
  ({ under, boxes, ways, cots, folk, wet } = o);
}
function climb() {
  hush();
  for (const f of folk) dwell(f);
  const o = other,
    fresh = !o;
  other = pocket();
  deep = 1 - deep;
  unpocket(o || blank());
  if (fresh) {
    makeDeep();
    wonders();
    hide();
    nests();
  }
  if (deep) known.deep = 1;
  stage.clear();
  mapAll();
  box = null;
  roomT = 2;
  spawnT = 3;
  bio = -1;
}
function makeWorld(sd) {
  seed = sd;
  deep = 0;
  other = null;
  const r = rngOf(sd);
  turn = r() * TAU;
  tl.fill(0);
  fl.fill(1);
  lq.fill(0);
  seen.fill(0);
  const bio = new Uint8Array(N),
    P = (i, j, t) => {
      if (i > 2 && i < WW - 3 && j > 2 && j < WW - 3) tl[j * WW + i] = t;
    };
  for (let j = 0; j < WW; j++)
    for (let i = 0; i < WW; i++) {
      const q = j * WW + i,
        b = (bio[q] = bioAt(i, j)),
        R = Math.hypot(i - MID, j - MID);
      fl[q] = BIO[b].f;
      let w = BIO[b].w;
      const mix = fb(i * 0.09, j * 0.09, sd + 20);
      if (b === 1 && mix > 0.62) w = 1;
      if (b === 2 && mix > 0.64) w = 1;
      if (b === 4 && mix > 0.55) w = 16;
      if (b === 5 && mix < 0.34) w = 3;
      if (b === 0 && mix > 0.66) w = 3;
      const c = fb(i * 0.062, j * 0.062, sd + 31),
        t = Math.abs(fb(i * 0.038, j * 0.038, sd + 30) - 0.5),
        big = [0.555, 0.57, 0.545, 0.53, 0.55, 0.55, 0.52][b];
      const open = c > big || t < 0.021 || R < 6.5 + vnj(i * 0.3, j * 0.3, sd) * 2.5;
      tl[q] = open ? 0 : w;
      if (open && R > 16 && b !== 1 && b !== 3) {
        const l = fb(i * 0.055 + 40, j * 0.055, sd + 44);
        if (l > (b === 6 ? 0.575 : b === 2 ? 0.62 : 0.65) && c > big + 0.012) {
          lq[q] = b === 6 ? 2 : 1;
        }
      }
      if ((b === 0 && open && fb(i * 0.1, j * 0.1, sd + 45) > 0.5) || R < 7.5) fl[q] = 10;
      if (i < 3 || j < 3 || i >= WW - 3 || j >= WW - 3) {
        tl[q] = 27;
        lq[q] = 0;
      } else if (Math.hypot(i - MID, j - MID) > 147) {
        tl[q] = 27;
        lq[q] = 0;
      }
    }
  const vein = (n, t, size, bios) => {
    let k = 0,
      g = 0;
    while (k < n && g++ < n * 60) {
      let i = 4 + Math.floor(r() * (WW - 8)),
        j = 4 + Math.floor(r() * (WW - 8));
      if (!bios.includes(bio[j * WW + i]) || D[at(i, j)].s !== 1) continue;
      k++;
      const s = size * (0.6 + r() * 0.8);
      for (let m = 0; m < s; m++) {
        for (const [a, b] of [
          [0, 0],
          [1, 0],
        ])
          if ([1, 3, 4, 5, 8, 9, 10, 16].includes(at(i + a, j + b))) P(i + a, j + b, t);
        i += Math.floor(r() * 3) - 1;
        j += Math.floor(r() * 3) - 1;
      }
    }
  };
  vein(75, 11, 5, [0]);
  vein(90, 11, 4, [1, 2, 3]);
  vein(190, 12, 5, [1, 2, 3]);
  vein(170, 13, 4, [4, 5]);
  vein(150, 14, 4, [5]);
  vein(260, 15, 5, [6]);
  /* what stands on the floors */
  for (let j = 4; j < WW - 4; j++)
    for (let i = 4; i < WW - 4; i++) {
      const k = j * WW + i;
      if (tl[k] || lq[k]) continue;
      const R = Math.hypot(i - MID, j - MID);
      if (R < 5.5) continue;
      const b = bio[k],
        q = r();
      let t = 0;
      if (b === 0)
        t =
          q < 0.045
            ? 36
            : q < 0.062
              ? 30
              : q < 0.068
                ? 34
                : q < 0.0695 && R > 14
                  ? 28
                  : q < 0.15 && fl[k] === 10
                    ? 35
                    : q < 0.175 && fl[k] === 10
                      ? 40
                      : 0;
      else if (b === 1) t = q < 0.012 ? 34 : q < 0.0155 ? 28 : q < 0.03 ? 45 : q < 0.036 ? 36 : 0;
      else if (b === 2) t = q < 0.075 ? 29 : q < 0.105 ? 36 : q < 0.12 ? 30 : q < 0.123 ? 28 : q < 0.13 ? 34 : 0;
      else if (b === 3) t = q < 0.03 ? 41 : q < 0.05 ? 45 : q < 0.054 ? 28 : q < 0.062 ? 34 : q < 0.07 ? 30 : 0;
      else if (b === 4) t = q < 0.012 ? 36 : q < 0.018 ? 45 : q < 0.021 ? 28 : q < 0.026 ? 34 : 0;
      else if (b === 5) t = q < 0.055 ? 39 : q < 0.058 ? 28 : q < 0.063 ? 34 : q < 0.07 ? 29 : 0;
      else t = q < 0.02 ? 45 : q < 0.023 ? 28 : q < 0.028 ? 34 : 0;
      if (t) tl[k] = t;
    }
  /* ruins */
  for (let k = 0, n = 0; k < 4000 && n < 44; k++) {
    const w = 7 + Math.floor(r() * 6),
      h = 6 + Math.floor(r() * 4),
      i = 8 + Math.floor(r() * (WW - 28)),
      j = 8 + Math.floor(r() * (WW - 26)),
      b = bio[(j + (h >> 1)) * WW + i + (w >> 1)];
    if ((b === 0 && r() < 0.6) || Math.hypot(i + w / 2 - MID, j + h / 2 - MID) < 20) continue;
    if (b !== 1 && r() < 0.5) continue;
    let ok = 1;
    for (let a = -2; a <= w + 1; a++) for (let c = -2; c <= h + 1; c++) if ([27, 33].includes(at(i + a, j + c))) ok = 0;
    if (!ok) continue;
    n++;
    for (let a = 0; a < w; a++)
      for (let c = 0; c < h; c++) {
        const e = !a || a === w - 1 || !c || c === h - 1,
          q = (j + c) * WW + i + a;
        tl[q] = e ? (r() < 0.1 ? 0 : 33) : 0;
        fl[q] = r() < 0.88 ? 8 : fl[q];
        lq[q] = 0;
      }
    P(i + (w >> 1), j + h - 1, 0);
    P(i + 2 + Math.floor(r() * (w - 4)), j + 2, 23);
    P(i + 1, j + 1, 31);
    if (w > 9) P(i + w - 2, j + 1, 31);
    if (r() < 0.7) P(i + 1, j + h - 2, 34);
    if (r() < 0.7) P(i + w - 2, j + h - 2, 34);
  }
  vaults();
  halls();
  wonders();
  hide();
  nests();
  /* the clearing */
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 2; b++) P(MID + a, MID + b, 32);
  for (const [a, b] of [
    [-6, -3],
    [6, -4],
    [-5, 5],
    [7, 3],
  ]) {
    P(MID + a, MID + b, 36);
    lq[(MID + b) * WW + MID + a] = 0;
  }
}

/* old vaults: a hall with a pot or two, a trapped passage, and behind the cracked wall the room it was all for.
   `shy` is for worlds that were made before there were any: only where nobody has looked yet */
function vaults(shy) {
  const r = rngOf(seed + 777),
    left = [0, 3, 2, 2, 2, 2, 3];
  for (let k = 0; k < 9000 && left.some((n) => n); k++) {
    const w = 9,
      h = 14,
      i = 10 + Math.floor(r() * (WW - 30)),
      j = 10 + Math.floor(r() * (WW - 34)),
      b = bioAt(i + 4, j + 7);
    if (!left[b] || Math.hypot(i + 4 - MID, j + 7 - MID) < 34) continue;
    let ok = 1;
    for (let c = -2; c < h + 2 && ok; c++)
      for (let a = -2; a < w + 2; a++) {
        const q = (j + c) * WW + i + a;
        if ([27, 32, 33, 52].includes(tl[q]) || (shy && (seen[q] || under[q]))) {
          ok = 0;
          break;
        }
      }
    if (!ok) continue;
    left[b]--;
    for (let c = 0; c < h; c++)
      for (let a = 0; a < w; a++) {
        const q = (j + c) * WW + i + a,
          /* rows 1-4 the hidden room, 5 its wall, 6-8 the passage, 9 a wall, 10-12 the hall */
          side = !a || a === w - 1 || !c || c === h - 1 || c === 5 || c === 9 || (c > 5 && c < 9 && (a < 3 || a > 5));
        tl[q] = side ? 33 : 0;
        fl[q] = 8;
        lq[q] = 0;
      }
    const put = (a, c, t) => (tl[(j + c) * WW + i + a] = t);
    put(4, 5, 52);
    put(4, 9, 0);
    put(4, 13, 0);
    put(4, 2, 51);
    put(2, 1, 34);
    put(6, 1, 34);
    put(2, 4, 45);
    /* no two passages are quite the same */
    for (let c = 6; c < 9; c++) for (let a = 3; a < 6; a++) if ((a + c + (r() < 0.5 ? 1 : 0)) % 2) put(a, c, 50);
    put(3 + Math.floor(r() * 3), 10, 49);
    put(1 + Math.floor(r() * 7), 11, 49);
    put(1, 10, 31);
    put(7, 12, r() < 0.5 ? 34 : 45);
    if (r() < 0.5) put(1, 12, 34);
  }
}

/* ---------- saving: run lengths, then base64 ---------- */
const KEY = 'tg-deeproot';
/* sunken halls: a way in, a floor that bites, a fight behind shut gates, and what they were guarding.
   built in brick nobody can dig, so the only way to the end is through it */
const HW = 17,
  HH = 27;
/* one great thing in each country, in a round clearing of its own */
function wonders(shy) {
  const r = rngOf(seed + 3131 + deep),
    /* ground nobody has built on */
    wild = [0, 1, 3, 4, 5, 8, 9, 10, 11, 12, 13, 14, 15, 16, 28, 29, 30, 34, 35, 36, 39, 40, 41, 45, 67, 68, 69, 71, 76, 77];
  for (let b = deep ? 7 : 0; b < (deep ? 9 : 7); b++)
    /* an old world may have no unseen corner left that is big enough; then a seen one will do */
    for (let k = 0; k < 14000; k++) {
      const i = 10 + Math.floor(r() * (WW - 20)),
        j = 10 + Math.floor(r() * (WW - 20));
      if (bioAt(i, j) !== b || Math.hypot(i - MID, j - MID) < (b ? 40 : 26)) continue;
      let ok = 1;
      for (let c = -7; c <= 7 && ok; c++)
        for (let a = -7; a <= 7; a++) {
          const q = (j + c) * WW + i + a;
          if (!wild.includes(tl[q]) || under[q] || boxes[q] || fl[q] === 8 || FL[fl[q]].made || (shy && k < 9000 && seen[q])) {
            ok = 0;
            break;
          }
        }
      if (!ok) continue;
      for (let c = -6; c <= 6; c++)
        for (let a = -6; a <= 6; a++) {
          const q = (j + c) * WW + i + a,
            d = Math.hypot(a, c) + r() * 0.9;
          if (d > 5.9) continue;
          tl[q] = d > 4.6 && r() < 0.3 ? [35, 34, 29, 41, 39, 39, 45, 71, 71][b] : 0;
          fl[q] = b ? BIO[b].f : 10;
          lq[q] = 0;
        }
      for (let c = -1; c <= 1; c++) for (let a = -1; a <= 1; a++) tl[(j + c) * WW + i + a] = 99;
      tl[j * WW + i] = WON + b;
      break;
    }
}
/* nests stand on open floor, well apart */
function nests(shy) {
  const r = rngOf(seed + 7171 + deep),
    left = deep ? [0, 0, 0, 0, 0, 0, 0, 7, 6] : [7, 7, 7, 7, 7, 7, 7, 0, 0],
    been = [];
  for (let k = 0; k < 40000 && left.some((n) => n > 0); k++) {
    const i = 6 + Math.floor(r() * (WW - 12)),
      j = 6 + Math.floor(r() * (WW - 12)),
      b = bioAt(i, j);
    if (!left[b] || Math.hypot(i - MID, j - MID) < 24 || been.some(([x, z]) => Math.hypot(x - i, z - j) < 18)) continue;
    let ok = 1;
    for (let c = -1; c <= 1 && ok; c++)
      for (let a = -1; a <= 1; a++) {
        const q = (j + c) * WW + i + a;
        if ((tl[q] && ![29, 30, 34, 35, 36, 39, 40, 41, 45].includes(tl[q])) || lq[q] || under[q] || (fl[q] !== BIO[b].f && fl[q] !== 10) || (shy && seen[q])) ok = 0;
      }
    if (!ok) continue;
    left[b]--;
    been.push([i, j]);
    for (let c = -1; c <= 1; c++) for (let a = -1; a <= 1; a++) tl[(j + c) * WW + i + a] = 0;
    tl[j * WW + i] = NEST + b;
  }
}
function halls(shy) {
  const r = rngOf(seed + 4242),
    left = [0, 1, 1, 1, 1, 1, 1];
  for (let k = 0; k < 14000 && left.some((n) => n); k++) {
    const i = 8 + Math.floor(r() * (WW - 16 - HW)),
      j = 8 + Math.floor(r() * (WW - 18 - HH)),
      b = bioAt(i + 8, j + 13);
    if (!left[b] || Math.hypot(i + 8 - MID, j + 13 - MID) < 44) continue;
    let ok = 1;
    for (let c = -2; c < HH + 3 && ok; c++)
      for (let a = -2; a < HW + 2; a++) {
        const q = (j + c) * WW + i + a;
        if ([27, 32, 33, 52, 72].includes(tl[q]) || (shy && (seen[q] || under[q]))) {
          ok = 0;
          break;
        }
      }
    if (!ok) continue;
    left[b]--;
    const put = (a, c, t) => (tl[(j + c) * WW + i + a] = t),
      dig = (a0, c0, a1, c1) => {
        for (let c = c0; c <= c1; c++) for (let a = a0; a <= a1; a++) put(a, c, 0);
      };
    for (let c = 0; c < HH; c++)
      for (let a = 0; a < HW; a++) {
        const q = (j + c) * WW + i + a;
        tl[q] = 72;
        fl[q] = 8;
        lq[q] = 0;
      }
    /* the way in, with a clear step outside it */
    dig(4, 21, 12, 25);
    dig(7, 26, 9, 27);
    put(7, 26, 72);
    put(9, 26, 72);
    for (const a of [4, 12]) put(a, 21, 31);
    for (const [a, c] of [[4, 25], [5, 25], [12, 24], [11, 25]]) put(a, c, r() < 0.7 ? 34 : 45);
    for (const a of [6, 8, 10]) put(a, 22 + Math.floor(r() * 3), 49);
    /* the passage, and a store room on either side */
    dig(7, 17, 9, 20);
    for (let c = 17; c <= 20; c++) for (let a = 7; a <= 9; a++) if ((a + c) % 2) put(a, c, 50);
    dig(1, 17, 5, 19);
    dig(11, 17, 15, 19);
    put(6, 18, 0);
    put(10, 18, 52);
    for (const [a, c] of [[1, 17], [2, 17], [1, 19]]) put(a, c, 34);
    put(4, 17, 31);
    put(3, 19, 45);
    put(13, 17, 23);
    put(15, 17, 34);
    put(15, 19, 34);
    put(11, 17, 31);
    /* the fight */
    dig(2, 8, 14, 15);
    put(8, 16, 0);
    for (const [a, c] of [[5, 10], [11, 10], [5, 13], [11, 13]]) put(a, c, 72);
    for (const [a, c] of [[2, 8], [14, 8], [2, 15], [14, 15]]) put(a, c, 31);
    put(8, 11, 74);
    put(8, 7, 73);
    /* what it was all for */
    dig(4, 1, 12, 6);
    put(8, 3, 51);
    put(5, 4, 23);
    put(11, 4, 23);
    for (const a of [4, 12]) put(a, 1, 31);
    for (const a of [6, 10]) put(a, 1, 34);
  }
}
/* geodes and old bones, always with rock on every side, so nobody sees one before digging up to it.
   `shy` as above */
const BURIED = (t) => t === 76 || t === 77;
function hide(shy) {
  const r = rngOf(seed + 9090 + deep),
    geodes = deep ? [0, 0, 0, 0, 0, 0, 0, 14, 10] : [16, 18, 18, 18, 20, 20, 26, 0, 0],
    bones = deep ? [] : [6, 6, 7, 7, 8, 8, 14],
    put = (i, j, t) => {
      const b = bioAt(i, j),
        w = BIO[b].w;
      for (let c = -1; c <= 1; c++)
        for (let a = -1; a <= 1; a++) {
          const q = (j + c) * WW + i + a;
          if (D[tl[q]].s !== 1 || tl[q] > 71 || tl[q] === 27 || tl[q] === 33 || under[q] || (shy && seen[q])) return false;
        }
      if (tl[j * WW + i] !== w || fl[j * WW + i] !== BIO[b].f) return false;
      tl[j * WW + i] = t;
      return true;
    };
  for (const [left, t] of [[geodes, 76], [bones, 77]])
    for (let k = 0; k < 30000 && left.some((n) => n > 0); k++) {
      const i = 5 + Math.floor(r() * (WW - 10)),
        j = 5 + Math.floor(r() * (WW - 10)),
        b = bioAt(i, j);
      if (left[b] > 0 && Math.hypot(i - MID, j - MID) > 13 && put(i, j, t)) left[b]--;
    }
}
/* the halls still waiting, as [i, j] of the bowl */
const unspent = () => {
  const L = [];
  for (let q = 0; q < N; q++) if (tl[q] === 74) L.push([q % WW, Math.floor(q / WW)]);
  return L;
};
const pack = (a) => {
    const o = [];
    for (let i = 0; i < a.length;) {
      const v = a[i];
      let n = 1;
      while (n < 255 && i + n < a.length && a[i + n] === v) n++;
      o.push(v, n);
      i += n;
    }
    let s = '';
    for (let i = 0; i < o.length; i += 8192) s += String.fromCharCode.apply(null, o.slice(i, i + 8192));
    return btoa(s);
  },
  unpack = (s, n) => {
    const b = atob(s),
      a = new Uint8Array(n);
    let p = 0;
    for (let i = 0; i < b.length; i += 2) for (let k = b.charCodeAt(i + 1); k > 0 && p < n; k--) a[p++] = b.charCodeAt(i);
    return a;
  };
let opt = { mute: false, slot: 0, thrift: 0, music: 4, sound: 4, shake: calm ? 0 : 2, nums: 1 };
try {
  Object.assign(opt, JSON.parse(localStorage.getItem(KEY + '-opt')));
} catch (e) {}
const saveOpt = () => {
  try {
    localStorage.setItem(KEY + '-opt', JSON.stringify(opt));
  } catch (e) {}
};

/* ---------- the stage ---------- */
const cube = (i, j) => {
    const d = D[at(i, j)];
    return d.s === 1 && !d.cl;
  },
  rock = (i, j) => D[at(i, j)].s === 1;
let stage;
try {
  stage = new Stage($('c'), { at, floor: flAt, liquid: lqAt, solid: rock }, WW, MID, coarse);
} catch (e) {
  console.error(e);
  fail('This game needs WebGL 2, which this browser does not support or has turned off.');
}
const cv = $('c'),
  icon = (id) => stage.icons.url(id),
  view = stage.box;
let time = 0,
  awake = 0,
  dyn = [];
/* what each country's air adds to the light, and the colour of its dark */
const AMB = [
    [0.03, 0.026, 0.034],
    [0.028, 0.03, 0.042],
    [0.018, 0.042, 0.046],
    [0.048, 0.036, 0.022],
    [0.04, 0.07, 0.125],
    [0.036, 0.022, 0.058],
    [0.05, 0.02, 0.018],
    [0.034, 0.044, 0.05],
    [0.026, 0.036, 0.07],
  ],
  SKY = [0x9aa8e0, 0x94aae8, 0x84c8d8, 0xd8b898, 0xa8c8f8, 0xa898f0, 0xd8a0a0, 0x9cc4c8, 0x8098f0];
const lightAt = (x, z) => {
  const v = stage.lamp.at(x, z),
    a = AMB[Math.max(0, bio)];
  return [v[0] + a[0], v[1] + a[1], v[2] + a[2]];
};
function setTile(i, j, t) {
  if (i < 0 || j < 0 || i >= WW || j >= WW) return;
  if (at(i, j) === 48) ways = ways.filter((w) => w[0] !== i || w[1] !== j);
  if (t === 48) ways.push([i, j]);
  if (at(i, j) === 53) cots = cots.filter((w) => w[0] !== i || w[1] !== j);
  if (t === 53) cots.push([i, j]);
  tl[j * WW + i] = t;
  stage.touch(i, j);
  mapDot(i, j);
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (BURIED(at(i + a, j + b))) mapDot(i + a, j + b);
}
/* has the digging got to it yet? */
const bared = (i, j) => {
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (D[at(i + a, j + b)].s !== 1) return true;
  return false;
};

/* ---------- sparks, chips and glows ---------- */
let parts = [];
const put = (...a) => stage.put(...a);
function puff(x, y, z, o) {
  if (parts.length < 900)
    parts.push(Object.assign({ x, y, z, vx: 0, vy: 0, vz: 0, l: 0.6, t: 0, s: 0.12, g: 0, r: 1, gg: 1, b: 1, a: 1, add: 0 }, o));
}
const linc = {},
  lin = (h) => linc[h] || (linc[h] = rgb(h).map((v) => Math.pow(v / 255, 2.2)));
function chips(x, y, z, hex, n, v = 2.4) {
  const c = lin(hex);
  for (let i = 0; i < n; i++) {
    const k = rnd(0.7, 1.7),
      a = rnd(TAU),
      q = rnd(v);
    puff(x + rnd(-0.35, 0.35), y + rnd(-0.2, 0.3), z + rnd(-0.35, 0.35), {
      vx: Math.cos(a) * q,
      vz: Math.sin(a) * q,
      vy: rnd(1, 3.8),
      g: -14,
      l: rnd(0.35, 0.8),
      s: rnd(0.07, 0.19),
      r: c[0] * k,
      gg: c[1] * k,
      b: c[2] * k,
    });
  }
}
const sparks = (x, y, z, c, n, v = 3) => {
  for (let i = 0; i < n; i++) {
    const a = rnd(TAU),
      q = rnd(0.3, 1) * v;
    puff(x, y, z, {
      vx: Math.cos(a) * q,
      vz: Math.sin(a) * q,
      vy: rnd(-0.5, 2.5),
      g: -3,
      l: rnd(0.3, 0.8),
      s: rnd(0.06, 0.14),
      r: c[0],
      gg: c[1],
      b: c[2],
      add: 1,
    });
  }
};

/* ---------- sound: all synthesised ---------- */
let AC = null,
  out,
  mus,
  verb,
  main,
  windN,
  rumN,
  nextBar = 0,
  bar = 0;
/* the three volumes, as they are set */
function loud(t = 0.05) {
  if (!AC) return;
  const v = (n) => Math.pow(n / 4, 1.5);
  for (const [g, x] of [
    [main, opt.mute ? 0 : 0.8],
    [out, v(opt.sound)],
    [mus, 0.5 * v(opt.music)],
  ])
    t ? g.gain.setTargetAtTime(x, AC.currentTime, t) : (g.gain.value = x);
}
function audio() {
  if (AC) {
    if (AC.state === 'suspended' && !document.hidden) AC.resume();
    return;
  }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
  } catch (e) {
    return;
  }
  main = AC.createGain();
  out = AC.createGain();
  const cmp = AC.createDynamicsCompressor();
  out.connect(main);
  main.connect(cmp).connect(AC.destination);
  const n = Math.floor(AC.sampleRate * 2.6),
    ir = AC.createBuffer(2, n, AC.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6);
  }
  verb = AC.createConvolver();
  verb.buffer = ir;
  const vg = AC.createGain();
  vg.gain.value = 0.34;
  verb.connect(vg).connect(out);
  mus = AC.createGain();
  mus.connect(main);
  /* its own hall, so turning the sounds down leaves the music as it is */
  const hall = AC.createConvolver(),
    hg = AC.createGain();
  hall.buffer = ir;
  hg.gain.value = 0.34;
  mus.connect(hall).connect(hg).connect(main);
  loud(0);
  const nb = AC.createBuffer(1, AC.sampleRate * 4, AC.sampleRate),
    d = nb.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  audio.nb = nb;
  const bed = (type, f, q) => {
    const s = AC.createBufferSource();
    s.buffer = nb;
    s.loop = true;
    const b = AC.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    const v = AC.createGain();
    v.gain.value = 0;
    s.connect(b).connect(v).connect(out);
    s.start(0, Math.random() * 3);
    return v;
  };
  windN = bed('bandpass', 420, 0.8);
  rumN = bed('lowpass', 110, 0.7);
  nextBar = AC.currentTime + 0.3;
}

/* ---------- the keeper ---------- */
const NS = 32;
const P = { x: MID + 0.5, z: MID + 4.5, vx: 0, vz: 0, hp: 100, mhp: 100, aim: 0, yaw: 0, arm: 0 };
/* what was eaten last and how long it holds; the stones that have been set down; the line in the water */
let meals = null,
  ways = [],
  line = null;
/* guest beds, who sleeps in them, the animal that follows, wet ground, and what is left in the can */
let cots = [],
  folk = [],
  pet = null,
  petA = null,
  wet = new Map(),
  water = 0,
  kegs = [];
const ate = (k) => (meals && I[meals.id].fed[k]) || 0;
/* everything that helps, added up: the meal and whatever is worn */
const fed = (k) => {
  let n = ate(k);
  if (k === 'dig' && known.perk1) n += 0.2;
  for (let b = 0; b < 9; b++) if (known['won' + b]) n += WONDER[b][4][k] || 0;
  if (rested > 0) n += k === 'dig' ? 0.15 : k === 'run' ? 0.08 : 0;
  for (let b = 0; b < 4; b++) if (known['beast' + b + 'up'] && k === ['dig', 'run', 'dmg', 'arm'][b]) n += [0.15, 0.08, 0.1, 6][b];
  for (const id in own) if (I[id].fx) n += I[id].fx[k] || 0;
  for (const [, , fx, L] of SETS) if (fx[k] && L.filter((id) => own[id]).length > 2) n += fx[k];
  return n;
};
let bag = new Array(NS).fill(null),
  sel = 0,
  own = {},
  dyed = [0, 0],
  hearts = [0, 0, 0],
  bossDown = [0, 0, 0, 0, 0, 0],
  skill = { dig: 0, melee: 0, bow: 0, staff: 0, run: 0, fish: 0 },
  under = {},
  boxes = {},
  goal = 0,
  runT = 0,
  bed = null,
  deaths = 0;
const hero = { on: true, hit: 0 };
const SKILL = { dig: 'Digging', melee: 'Blade', bow: 'Bow', staff: 'Staff', run: 'Running', fish: 'Fishing' };
const lvl = (k) => Math.floor(Math.sqrt(skill[k] / 14));
function xp(k, n) {
  const a = lvl(k);
  skill[k] += n;
  const b = lvl(k);
  if (b > a) {
    say(`${SKILL[k]} ${b}`, 'good');
    sfx.level();
  }
}
const count = (id) => bag.reduce((s, b) => s + (b && b.id === id ? b.n : 0), 0);
function give(id, n = 1, quiet) {
  const it = I[id];
  let k = n;
  for (const b of bag)
    if (b && b.id === id && b.n < it.max) {
      const m = Math.min(k, it.max - b.n);
      b.n += m;
      k -= m;
      if (!k) break;
    }
  for (let i = 0; i < NS && k > 0; i++)
    if (!bag[i]) {
      const m = Math.min(k, it.max);
      bag[i] = { id, n: m };
      k -= m;
    }
  if (n - k > 0 && !quiet) got(id, n - k);
  uiDirty = true;
  return k;
}
/* where each thing goes, and what is on now */
const WEAR = { body: ['arm1', 'arm2', 'arm3', 'arm4', 'coat', 'cloak', 'robe', 'arm5'], head: ['lamp', 'hood', 'crown', 'hat', 'mask'], hand: ['ring', 'gloves', 'band', 'mitts'], feet: ['boots', 'toes', 'treads'] },
  PLACE = { body: 'Body', head: 'Head', hand: 'Hand', feet: 'Feet' },
  partOf = (id) => Object.keys(WEAR).find((w) => WEAR[w].includes(id)),
  wornOn = (w) => WEAR[w].find((id) => own[id]),
  has = (id) => own[id] || count(id) || Object.values(boxes).some((b) => b.some((q) => q && q.id === id));
const dress = () => {
  P.arm = 0;
  for (const id in own) P.arm += I[id].arm || 0;
  uiDirty = true;
};
/* put a thing on; whatever was there goes where the new one came from, or to the first free slot */
function wear(id, list, k) {
  const w = partOf(id),
    old = wornOn(w);
  if (list) list[k] = old ? { id: old, n: 1 } : null;
  else if (old && give(old, 1, 1)) drop(old, 1, P.x, P.z);
  if (old) delete own[old];
  own[id] = 1;
  known[id] = 1;
  dress();
  sfx.wear();
}
function takeOff(w) {
  const id = wornOn(w);
  if (!id) return false;
  if (give(id, 1, 1)) {
    tip = 'Your bag is full';
    return false;
  }
  delete own[id];
  dress();
  sfx.wear();
  return true;
}
/* new gear goes straight on if it beats what is there */
const better = (id) => {
  const o = wornOn(partOf(id));
  return !o || (I[id].arm || 0) > (I[o].arm || 0);
};
function take(id, n) {
  for (let i = NS - 1; i >= 0 && n > 0; i--) {
    const b = bag[i];
    if (b && b.id === id) {
      const m = Math.min(n, b.n);
      b.n -= m;
      n -= m;
      if (!b.n) bag[i] = null;
    }
  }
  uiDirty = true;
}

/* ---------- moving on the grid ---------- */
const blocked = (i, j, e) => {
  const t = at(i, j),
    s = D[t].s;
  if (e.ghost) return t === 27;
  if (s === 1 || t === 32) return true;
  if (e.fly) return false;
  return s === 4 || (s === 3 && e.mob) || lqAt(i, j) > 0;
};
function hits(x, z, r, e) {
  for (let j = Math.floor(z - r); j <= Math.floor(z + r); j++)
    for (let i = Math.floor(x - r); i <= Math.floor(x + r); i++) if (blocked(i, j, e)) return true;
  return false;
}
function move(e, dx, dz, r) {
  let c = false;
  const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / 0.2) || 1;
  dx /= n;
  dz /= n;
  for (let k = 0; k < n; k++) {
    if (!hits(e.x + dx, e.z, r, e)) e.x += dx;
    else {
      c = true;
      if (!e.mob && Math.abs(dz) < 1e-4)
        for (const s of [-1, 1])
          if (!hits(e.x + dx, e.z + s * 0.32, r, e) && !hits(e.x, e.z + s * 0.06, r, e)) {
            e.z += s * 0.06;
            break;
          }
    }
    if (!hits(e.x, e.z + dz, r, e)) e.z += dz;
    else {
      c = true;
      if (!e.mob && Math.abs(dx) < 1e-4)
        for (const s of [-1, 1])
          if (!hits(e.x + s * 0.32, e.z + dz, r, e) && !hits(e.x + s * 0.06, e.z, r, e)) {
            e.x += s * 0.06;
            break;
          }
    }
  }
  return c;
}
const clearLine = (x, z, X, Z) => {
  const n = Math.ceil(Math.hypot(X - x, Z - z) * 3);
  for (let k = 1; k < n; k++) if (cube(Math.floor(lerp(x, X, k / n)), Math.floor(lerp(z, Z, k / n)))) return false;
  return true;
};

/* ---------- things on the ground ---------- */
let drops = [];
function drop(id, n, x, z) {
  if (n < 1) return;
  const m = stage.item(id);
  const a = rnd(TAU);
  drops.push({ id, n, x, z, y: 0.4, vy: 3, vx: Math.cos(a) * 1.4, vz: Math.sin(a) * 1.4, t: 0, m, ph: rnd(6) });
}
const LOOT = [
    ['torch', 8, 20],
    ['cubar', 3, 8],
    ['arrow', 15, 40],
    ['potion', 1, 3],
    ['berry', 2, 5],
    ['cloth', 3, 8],
    ['herb', 2, 5],
  ],
  LOOT2 = [
    ['febar', 3, 8],
    ['shard', 4, 10],
    ['sun', 3, 8],
    ['lantern', 2, 4],
    ['potion', 2, 4],
  ],
  LOOT3 = [
    ['subar', 2, 5],
    ['prism', 4, 9],
    ['ember', 2, 5],
    ['bow2', 1, 1],
  ];
const ORE = ['copper', 'iron', 'sun', 'prism', 'ember', 'star'];
let vein = 0,
  veinT = -9;
function breakTile(i, j, by = 1) {
  const t = at(i, j),
    d = D[t],
    x = i + 0.5,
    z = j + 0.5,
    b = bioAt(i, j);
  if (d.h > 1e8) return;
  setTile(i, j, 0);
  chips(x, d.s === 1 ? 0.6 : 0.3, z, d.c, d.s === 1 ? 16 : 9);
  sfx.brk(d.sn);
  if (!by) return;
  if (t === 51 && at(i, j - 3) === 72) {
    sfx.chest();
    const g = ['sword7', 'sword7', 'sword7', 'bow5', 'bow5', 'staff4', 'staff4'][b] || 'sword7';
    if (has(g)) drop('bloom', 1, x, z);
    else drop(g, 1, x, z);
    drop('bloom', 1, x, z);
    drop('coin', 15 + b * 5, x, z);
    drop(b < 3 ? 'febar' : 'subar', 10, x, z);
    drop('potion', 4, x, z);
    known.hall = (known.hall || 0) + 1;
    asked2('hall');
    banner(has(g) ? 'The hall is yours' : I[g].n, 'It has been waiting a long time', 4);
    sparks(x, 0.7, z, [2, 1.1, 0.5], 60, 5);
    sfx.win();
  } else if (t === 51) {
    asked2('vault');
    sfx.chest();
    /* the first one always holds the gloves, the rest are worth the walk */
    if (!has('gloves')) drop('gloves', 1, x, z);
    const L = b < 4 ? [['cubar', 6, 12], ['potion', 2, 4], ...LOOT2] : [['febar', 6, 12], ['potion', 3, 5], ['sun', 8, 14], ...LOOT3.slice(0, 3)];
    for (let k = 0; k < 5; k++) {
      const q = L.splice(Math.floor(Math.random() * L.length), 1)[0];
      drop(q[0], Math.round(rnd(q[1], q[2])), x, z);
    }
    drop('bloom', 1, x, z);
    known.vault = 1;
    banner('An old vault', 'Somebody hid this well', 3);
    sparks(x, 0.7, z, [0.5, 1.5, 1.3], 34, 4);
  } else if (t === 23) {
    sfx.chest();
    const L = [...LOOT];
    let n = 3;
    if (b >= 1 && b < 4) L.push(...LOOT2.slice(0, 3));
    if (b >= 4) L.push(...LOOT2, ...LOOT3);
    if (b > 6) L.push(['star', 3, 7], ['star', 3, 7], ['star', 4, 8], ['bloom', 1, 1]);
    if (b >= 6) n = 5;
    for (let k = 0; k < n; k++) {
      const q = pick(L);
      drop(q[0], Math.round(rnd(q[1], q[2])), x, z);
    }
    if (!has('boots') && Math.random() < 0.1) {
      wear('boots');
      say('Found feather boots: dash twice as often', 'good');
    }
    sparks(x, 0.6, z, [1, 0.7, 0.2], 22);
  } else if (NESTED(t)) rout(i, j, t - NEST);
  else if (t === 76) crack(i, j, Math.min(7, b));
  else if (t === 77) unearth(i, j, [0, 0, 1, 1, 2, 2, 3, 3, 3][b]);
  else if (t === 34) {
    const q = Math.random();
    q < 0.3
      ? drop('torch', 2 + Math.floor(rnd(3)), x, z)
      : q < 0.5
        ? drop('arrow', 4 + Math.floor(rnd(6)), x, z)
        : q < 0.7
          ? drop('gel', 1 + Math.floor(rnd(3)), x, z)
          : q < 0.85
            ? drop('copper', 1 + Math.floor(rnd(3)), x, z)
            : bioAt(i, j) && Math.random() < 0.6
            ? drop(pick(['turnip', 'pepper', 'oats']), 1, x, z)
            : drop('berry', 1, x, z);
  } else if (t === 46) {
    for (const b of boxes[j * WW + i] || []) if (b) drop(b.id, b.n, x, z);
    delete boxes[j * WW + i];
    drop('box', 1, x, z);
  } else if (t === 55 || t === 57 || t === 59) drop(d.d, 2 + (known.perk2 ? 1 : 0) + Math.floor(rnd(2.4)), x, z);
  else if (t === 45) {
    if (Math.random() < 0.7) drop('cloth', 1, x, z);
    else drop('arrow', 3, x, z);
  } else if (t === 36) {
    drop('wood', 4 + Math.floor(rnd(3)), x, z);
    if (Math.random() < 0.4) drop('seed', 1, x, z);
  } else if (t === 39) drop('shard', 2 + Math.floor(rnd(2)), x, z);
  else if (t === 30) drop('herb', 1 + (Math.random() < 0.6 ? 1 : 0), x, z);
  else if (t === 29) drop('cap', 1 + (Math.random() < 0.6 ? 1 : 0), x, z);
  else if (t === 41) drop('cactus', 2, x, z);
  else if (t === 35 || t === 40) {
    if (Math.random() < 0.12) drop('seed', 1, x, z);
  } else if (d.d) drop(d.d, 1, x, z);
  if (ORE.includes(d.d)) {
    vein = time - veinT < 5 ? vein + 1 : 0;
    veinT = time;
    sfx.ore(Math.min(9, vein));
    const c = cN(d.c).map((v) => v / 150);
    sparks(x, 0.6, z, c, 10 + Math.min(14, vein * 2), 3);
    /* follow the vein and it pays */
    if (vein && vein % 5 === 4) {
      drop(d.d, 2, x, z);
      num(x, 1.4, z, 'Rich vein', 'good');
    }
  }
  xp('dig', d.s === 1 ? 0.5 + d.h * 0.5 : 0.2);
}

/* ---------- what the rock was keeping ---------- */
/* what comes out with each stone */
const KEPT = [['copper', 8], ['iron', 7], ['cap', 5], ['glass', 6], ['sun', 6], ['prism', 4], ['ember', 4], ['star', 4]];
function crack(i, j, b) {
  const x = i + 0.5,
    z = j + 0.5,
    [n, , l] = GEO[b],
    c = l.map((v) => v * 1.9),
    first = !known['geo' + b];
  known.geode = 1;
  drop('geo' + b, 1, x, z);
  drop(KEPT[b][0], KEPT[b][1] + Math.floor(rnd(4)), x, z);
  drop('coin', 3 + b, x, z);
  sparks(x, 0.7, z, c, 54, 4.5);
  dyn2.push({ x, z, t: 0.7, c });
  hold(0.07);
  shake = Math.max(shake, 0.3);
  sfx.geode();
  xp('dig', 12 + b * 4);
  if (first) banner(n, 'Set it down and it lights the room', 3);
}
function unearth(i, j, k) {
  const x = i + 0.5,
    z = j + 0.5,
    /* a piece that was lost can be found again */
    kept = (id) => has(id) || drops.some((d) => d.id === id) || (other && Object.values(other.boxes).some((b) => b.some((q) => q && q.id === id))),
    left = known['beast' + k + 'up'] || kept('beast' + k) ? [] : [0, 1, 2].filter((q) => !kept(`bone${k}${q}`));
  known.bones = 1;
  sparks(x, 0.7, z, [1.4, 1.25, 0.9], 30, 3.5);
  hold(0.05);
  sfx.chest();
  xp('dig', 10);
  if (!left.length) {
    drop('coin', 8 + k * 3, x, z);
    return;
  }
  const id = `bone${k}${pick(left)}`;
  known[id] = 1;
  drop(id, 1, x, z);
  if (left.length > 1) banner(I[id].n, 'There is more of it down here somewhere', 3);
  else banner(I[id].n, 'That is all of it. Put it together at a workbench', 4);
}
/* a skeleton stands up again */
function raise(k, i, j) {
  if (known['beast' + k + 'up']) return;
  known['beast' + k + 'up'] = 1;
  banner(I['beast' + k].n, ['You dig faster, for good', 'You walk faster, for good', 'You hit harder, for good', 'Armour 6, for good'][k], 4);
  sparks(i + 0.5, 1, j + 0.5, [1.8, 1.5, 0.8], 60, 5);
  sfx.win();
}
/* rock with something in it rings, higher the nearer it is, and the sparks lean that way */
function listen(i, j) {
  const R = 3 + Math.min(3, Math.floor(lvl('dig') / 5));
  let d = R + 0.5,
    w = null;
  for (let b = -R; b <= R; b++)
    for (let a = -R; a <= R; a++) {
      const r = Math.hypot(a, b);
      if (r < d && BURIED(at(i + a, j + b))) {
        d = r;
        w = [i + a, j + b];
      }
    }
  if (!w) return;
  const k = 1 - d / (R + 1),
    a = Math.atan2(w[0] - i, w[1] - j);
  sfx.ring(k);
  /* cold blue far off, gold when it is under the next block */
  const c = { r: lerp(0.15, 2.6, k), gg: lerp(1.1, 1.35, k), b: lerp(2.3, 0.15, k), add: 1 },
    [X, Z] = [Math.sin(a), Math.cos(a)];
  for (let n = 0; n < 3 + k * 7; n++) {
    const q = a + rnd(-0.3, 0.3) * (d ? 1 : 9),
      v = rnd(2, 3.5) + k * 1.5;
    puff(i + 0.5, 1.3, j + 0.5, { vx: Math.sin(q) * v, vz: Math.cos(q) * v, vy: rnd(0.3, 1.6), g: -3, l: rnd(0.35, 0.7), s: rnd(0.1, 0.17), ...c });
  }
  /* and a streak runs over the rock that way */
  if (d)
    for (let n = 0; n < 5; n++)
      after(n * 0.035, () => {
        const r = 0.55 + n * 0.3;
        for (const o of n === 4 ? [-0.22, 0, 0.22] : [0]) puff(i + 0.5 + X * (r - Math.abs(o)) + Z * o, 1.2, j + 0.5 + Z * (r - Math.abs(o)) - X * o, { l: 0.34, s: 0.2, ...c });
      });
  if (!known.rang) {
    known.rang = 1;
    say('The rock rings. Sparks fly towards what it is hiding', 'good');
  }
}

/* ---------- the rock answers back: each country in its own way ---------- */
let later = [],
  gas = [],
  fussT = 0;
const after = (t, f) => later.push({ t, f });
/* nothing falls on a house, or on somebody who is busy */
const settled = (i, j) => {
  if (boss || trial || (!deep && Math.hypot(i - MID, j - MID) < 18)) return true;
  for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (FL[flAt(i + a, j + b)].made) return true;
  return false;
};
const vacant = (i, j, r = 1.15) => !at(i, j) && Math.hypot(P.x - i - 0.5, P.z - j - 0.5) > r && !mobs.some((m) => Math.hypot(m.x - i - 0.5, m.z - j - 0.5) < 0.9);
const tellOnce = (k, a, b) => {
  if (known['up_' + k]) return;
  known['up_' + k] = 1;
  banner(a, b, 3.5);
};
function upset(i, j, t) {
  if (settled(i, j)) return;
  const x = i + 0.5,
    z = j + 0.5;
  /* ice lets go all at once */
  if (t === 16) {
    const been = new Set([j * WW + i]),
      q = [[i, j]],
      most = 3 + Math.min(6, Math.floor(lvl('dig') / 3));
    for (let k = 0; k < q.length && been.size <= most; k++)
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = q[k][0] + a,
          Z = q[k][1] + b;
        if (at(X, Z) !== 16 || been.has(Z * WW + X) || been.size > most) continue;
        been.add(Z * WW + X);
        q.push([X, Z]);
        after(been.size * 0.055, () => at(X, Z) === 16 && breakTile(X, Z));
      }
    return;
  }
  /* sand runs into the hole you made */
  if (t === 4) {
    if (Math.random() > 0.2) return;
    const dx = x - P.x,
      dz = z - P.z,
      [a, b] = Math.abs(dx) > Math.abs(dz) ? [Math.sign(dx), 0] : [0, Math.sign(dz)];
    if (at(i + a, j + b) !== 4) return;
    after(0.35, () => {
      if (!vacant(i, j, 0.85) || at(i + a, j + b) !== 4) return;
      setTile(i + a, j + b, 0);
      setTile(i, j, 4);
      chips(x, 0.7, z, D[4].c, 26, 2.5);
      sfx.brk('soft');
      const q = Math.random();
      if (q < 0.3) drop('coin', 1 + Math.floor(rnd(3)), P.x, P.z);
      tellOnce('sand', 'The sand runs', 'It fills in behind the pick, and brings things with it');
    });
    return;
  }
  if (t === 67) {
    if (P.hp >= P.mhp || Math.random() > 0.14) return;
    P.hp = Math.min(P.mhp, P.hp + 12);
    num(P.x, 1.9, P.z, '+12', 'good');
    sparks(x, 0.7, z, [0.7, 1.6, 1.2], 16, 2.5);
    sfx.drink();
    return;
  }
  if (fussT > 0) return;
  const p = Math.random();
  if (t === 3 && p < 0.045) {
    fussT = 16;
    shake = Math.max(shake, 0.6);
    sfx.rumble();
    tellOnce('roof', 'The roof is coming down', 'Get out from under the rings');
    for (let k = 0; k < 7; k++) {
      const X = P.x + (k ? rnd(-2.6, 2.6) : 0),
        Z = P.z + (k ? rnd(-2.6, 2.6) : 0),
        T = 1.05 + k * 0.17;
      if (cube(Math.floor(X), Math.floor(Z))) continue;
      mark(X, Z, 0.8, T, () => {
        chips(X, 0.3, Z, '#8e93aa', 18, 3.5);
        sfx.brk();
        shake = Math.max(shake, 0.25);
        if (Math.hypot(P.x - X, P.z - Z) < 0.95) hurt(16, X, Z);
        for (const m of [...mobs]) if (!m.fly && m.hp > 0 && Math.hypot(m.x - X, m.z - Z) < 1) hurtMob(m, 30, m.yaw, 2, '');
        if (Math.random() < 0.6) drop(Math.random() < 0.35 ? 'iron' : 'stone', 1 + Math.floor(rnd(3)), X, Z);
      });
      marks[marks.length - 1].rock = 1;
    }
  } else if (t === 8 && p < 0.06) {
    fussT = 9;
    gas.push({ x, z, t: 7, r: 0.5 });
    sfx.hiss();
    tellOnce('gas', 'Moss gas', 'Step back, or put a torch to it and step back further');
  } else if (t === 9 && p < 0.05) {
    fussT = 10;
    sfx.ring(1);
    tellOnce('sing', 'The wall is singing', 'It is about to throw something. Dash');
    for (let k = 0; k < 4; k++) after(k * 0.16, () => sparks(x, 0.7, z, [1.5, 0.6, 2], 8, 1.5));
    after(0.7, () => {
      const a = Math.atan2(P.x - x, P.z - z);
      sfx.shot();
      for (const o of [-0.5, -0.25, 0, 0.25, 0.5]) shoot(x, z, a + o, 7.5, 24, { c: [1.3, 0.5, 1.9], l: 0.9, both: 1 });
      drop('shard', 2, x, z);
    });
  } else if (t === 10 && p < 0.08) {
    fussT = 6;
    tellOnce('seep', 'Something hot behind it', 'Lava fills the hole. A plank floor goes over it');
    for (let k = 0; k < 6; k++) after(k * 0.15, () => sparks(x, 0.15, z, [2, 0.7, 0.15], 5, 1.2));
    after(1, () => {
      if (!vacant(i, j) || FL[flAt(i, j)].made) return;
      lq[j * WW + i] = 2;
      stage.touch(i, j);
      mapDot(i, j);
      sparks(x, 0.1, z, [2.2, 0.8, 0.2], 24, 3);
      sfx.hiss();
    });
  }
}
function stepRock(dt) {
  fussT -= dt;
  for (const q of later) if ((q.t -= dt) <= 0) q.f();
  later = later.filter((q) => q.t > 0);
  for (const g of gas) {
    g.t -= dt;
    g.r = Math.min(1.8, g.r + dt * 0.7);
    if (Math.random() < dt * 60) {
      const a = rnd(TAU),
        r = rnd(g.r);
      puff(g.x + Math.sin(a) * r, rnd(0.1, 0.9), g.z + Math.cos(a) * r, { vy: rnd(0.1, 0.4), l: rnd(0.6, 1.1), s: rnd(0.1, 0.2), r: 0.1, gg: 0.7, b: 0.22, a: 0.6, add: 1, sl: 1 });
    }
    dyn.push([g.x, g.z, 3, 0.1, 0.42, 0.18]);
    if (g.lit) continue;
    const d = Math.hypot(P.x - g.x, P.z - g.z),
      it = bag[sel] && bag[sel].id;
    let fire = !P.dead && d < g.r + 0.5 && it === 'torch';
    for (let b = -2; b <= 2 && !fire; b++) for (let a = -2; a <= 2; a++) if (at(Math.floor(g.x) + a, Math.floor(g.z) + b) === 19 && Math.hypot(a, b) < g.r) fire = true;
    if (fire) {
      g.lit = 1;
      g.t = 0.9;
      sfx.hiss();
      mark(g.x, g.z, 2.3, 0.85, () => blast(g.x, g.z));
    } else if (!P.dead && d < g.r) hurt(9, g.x, g.z);
  }
  gas = gas.filter((g) => g.t > 0);
}

/* ---------- nests ---------- */
const KIN = ['gloop', 'husk', 'spore', 'scarab', 'rime', 'shardling', 'cinder', 'gnaw', 'shade'];
let nestT = 0,
  lairs = [],
  /* seconds until the next one crawls out, by tile */
  brood = {};
const calmed = () => (Array.isArray(known.quiet) ? known.quiet : (known.quiet = [])),
  quiet = (i, j) => calmed().some(([d, a, b]) => d === deep && Math.hypot(a - i, b - j) < 14);
function stepNests(dt) {
  if ((nestT -= dt) < 0) {
    nestT = 0.5;
    lairs = [];
    const x = Math.floor(P.x),
      z = Math.floor(P.z);
    for (let j = z - 8; j <= z + 8; j++) for (let i = x - 8; i <= x + 8; i++) if (NESTED(at(i, j))) lairs.push([i, j]);
  }
  if (P.dead || trial || boss || mobs.length > 13) return;
  for (const [i, j] of lairs) {
    const q = j * WW + i,
      k = at(i, j) - NEST;
    if (!NESTED(at(i, j))) continue;
    if (mobs.filter((m) => m.nest === q).length > 2) continue;
    if ((brood[q] = (brood[q] ?? 1.2) - dt) > 0) continue;
    const L = [];
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if ((a || b) && !D[at(i + a, j + b)].s && !lqAt(i + a, j + b) && Math.hypot(i + a + 0.5 - P.x, j + b + 0.5 - P.z) > 1) L.push([i + a + 0.5, j + b + 0.5]);
    brood[q] = 4;
    if (!L.length) continue;
    const [x, z] = pick(L);
    sfx.crawl();
    tellOnce('nest', D[NEST + k].n, 'They will not stop coming. Dig it out');
    mark(x, z, 0.6, 0.7, () => {
      if (!NESTED(at(i, j)) || trial) return;
      const m = spawn(KIN[k], x, z);
      m.nest = q;
      m.seen = 6;
      chips(x, 0.3, z, D[NEST + k].c, 12, 2.5);
    });
  }
}
/* the home is gone, and whoever lived there does not know what to do */
function rout(i, j, k) {
  const x = i + 0.5,
    z = j + 0.5,
    q = j * WW + i,
    first = !known['nest' + k];
  known['nest' + k] = 1;
  known.nests = (known.nests || 0) + 1;
  asked2('nest');
  calmed().push([deep, i, j]);
  for (const m of mobs) if (m.nest === q || (!m.boss && Math.hypot(m.x - x, m.z - z) < 4)) daze(m, 3);
  for (let n = 0; n < 4; n++)
    for (const [id, a, b] of MD[KIN[k]].d) {
      const c = Math.floor(rnd(a, b + 1));
      if (c) drop(id, c, x, z);
    }
  drop('coin', 8 + k * 3, x, z);
  drop('potion', 1, x, z);
  if (first) drop('bloom', 1, x, z);
  chips(x, 0.8, z, D[NEST + k].c, 50, 5);
  sparks(x, 0.7, z, D[NEST + k].l.map((v) => v * 4), 34, 4.5);
  hold(0.12);
  shake = Math.max(shake, 0.5);
  sfx.boom();
  sfx.level();
  xp('dig', 14 + k * 4);
  const b = bioAt(i, j),
    tells = stands[b] && !known['won' + b] && !known['hint' + b];
  if (tells) known['hint' + b] = 1;
  banner('It goes quiet', tells ? 'They had been guarding the way to something. It is on your map' : 'Nothing comes out of the dark round here any more', 4);
}

/* ---------- every creature has its trick ---------- */
const TRICK = {
  gloop: 'Hit it in mid-jump and it splats',
  husk: 'Let its lunge meet a wall',
  bat: 'Dash right through it',
  spore: 'Hit it while it is puffed up',
  scarab: 'Let its charge meet a wall. It breaks the wall too',
  rime: 'It goes soft near a torch',
  shardling: 'Let its charge meet a wall',
  wisp: 'Swing at its bolt and send it back',
  cinder: 'Pour a watering can over it',
  gnaw: 'It cannot dig up through a floor you laid',
  shade: 'It cannot vanish where a torch is burning',
  thorn: 'Get behind it while its thorns come up',
};
/* seeing stars: it stands still, does no harm, and every blow counts for more */
function daze(m, t, taught) {
  if (m.boss || m.hp <= 0 || m.dz > 0 || (taught && m.dw > 0)) return;
  if (known.perk3) t *= 1.5;
  m.dz = t;
  m.dw = t + 1.4;
  if (taught) asked2('daze');
  m.st = 0;
  m.wt = 0;
  m.vy = 0;
  m.cd = rnd(0.8, 1.5);
  if (m.k === 'gnaw') m.y = 0;
  sfx.bonk();
  sparks(m.x, 1, m.z, [2, 1.6, 0.5], 12, 2.5);
  if (taught && !known['w_' + m.k]) {
    known['w_' + m.k] = 1;
    say(`${KINDS[m.k]}: ${TRICK[m.k]}`, 'good');
  }
}
const FIRE = ['torch', 'lantern', 'glowlamp'];
/* is something burning here, in the hand or on the ground? */
function litBy(x, z, r) {
  if (!P.dead && bag[sel] && FIRE.includes(bag[sel].id) && Math.hypot(P.x - x, P.z - z) < r + 0.8) return true;
  const R = Math.ceil(r);
  for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) if ([19, 31, 42, 66].includes(at(Math.floor(x) + a, Math.floor(z) + b)) && Math.hypot(a, b) <= r) return true;
  return false;
}
/* a charge that met something solid */
const SOFT = [1, 3, 4, 5, 8, 9, 10, 11, 12, 13, 14, 15, 16, 76, 77];
function rammed(m) {
  const i = Math.floor(m.x + Math.sin(m.la) * (MD[m.k].r + 0.35)),
    j = Math.floor(m.z + Math.cos(m.la) * (MD[m.k].r + 0.35));
  if (![1, 4].includes(D[at(i, j)].s)) return;
  shake = Math.max(shake, 0.3);
  if (m.k === 'scarab' && SOFT.includes(at(i, j)) && !settled(i, j)) breakTile(i, j);
  if (m.k === 'shardling') chips(m.x, 0.6, m.z, '#c090ff', 20, 4);
  daze(m, 2.4, 1);
}

/* ---------- creatures ---------- */
const MD = {
  gloop: { hp: 22, dmg: 9, r: 0.34, sp: 2.6, d: [['gel', 1, 3]], c: '#7ac74e' },
  husk: {
    hp: 48,
    dmg: 15,
    r: 0.28,
    sp: 1.9,
    d: [
      ['cloth', 1, 2],
      ['wood', 0, 1],
    ],
    c: '#8a7a60',
  },
  bat: { hp: 18, dmg: 8, r: 0.25, sp: 4, fly: 1, d: [['wing', 1, 1]], c: '#6a4a7a' },
  spore: {
    hp: 42,
    dmg: 13,
    r: 0.3,
    sp: 1.5,
    d: [
      ['cap', 1, 2],
      ['gel', 0, 1],
    ],
    c: '#40c0c0',
  },
  scarab: {
    hp: 62,
    dmg: 18,
    r: 0.36,
    sp: 2.6,
    d: [
      ['cactus', 0, 2],
      ['copper', 1, 2],
    ],
    c: '#c08a3a',
  },
  rime: {
    hp: 105,
    dmg: 25,
    r: 0.28,
    sp: 2.2,
    d: [
      ['cloth', 1, 3],
      ['iron', 0, 2],
    ],
    c: '#a8d8f0',
  },
  shardling: { hp: 130, dmg: 29, r: 0.36, sp: 2.9, d: [['shard', 1, 3]], c: '#a070e0' },
  wisp: { hp: 75, dmg: 25, r: 0.24, sp: 3, fly: 1, ghost: 1, d: [['shard', 1, 2]], c: '#d0a0ff' },
  cinder: { hp: 190, dmg: 38, r: 0.34, sp: 2.3, d: [['ember', 0, 2]], c: '#ff7a34' },
  gnaw: { hp: 260, dmg: 46, r: 0.38, sp: 3.1, d: [['star', 0, 1], ['gel', 1, 3]], c: '#f0c8b4' },
  shade: { hp: 210, dmg: 40, r: 0.28, sp: 2.6, fly: 1, ghost: 1, d: [['star', 0, 1], ['cloth', 0, 2]], c: '#4c5a94' },
  thorn: { hp: 420, dmg: 56, r: 0.36, sp: 1.8, d: [['star', 1, 2], ['wood', 1, 3]], c: '#cabcac' },
};
const SPAWN = [
  ['gloop', 'gloop', 'gloop', 'bat'],
  ['husk', 'husk', 'bat', 'gloop'],
  ['spore', 'gloop', 'spore', 'bat'],
  ['scarab', 'scarab', 'husk'],
  ['rime', 'rime', 'bat', 'wisp'],
  ['shardling', 'shardling', 'wisp', 'spore'],
  ['cinder', 'cinder', 'cinder', 'shardling'],
  ['gnaw', 'gnaw', 'thorn', 'spore'],
  ['shade', 'shade', 'gnaw', 'thorn'],
];
let mobs = [],
  shots = [],
  marks = [],
  boss = null;
const bye = (m) => {
  m.a.remove();
  if (m.seg) for (const s of m.seg) s.g.removeFromParent();
};
function spawn(k, x, z) {
  const d = MD[k],
    a = stage.actor(k === 'gloop' && Math.random() < 0.3 ? 'amber' : k),
    m = {
      k,
      a,
      g: a.group,
      hit: 0,
      mv: 0,
      x,
      z,
      vx: 0,
      vz: 0,
      y: d.fly ? 0.8 : 0,
      vy: 0,
      hp: d.hp,
      mhp: d.hp,
      mob: 1,
      fly: d.fly,
      ghost: d.ghost,
      t: rnd(2),
      st: 0,
      yaw: rnd(TAU),
      kx: 0,
      kz: 0,
      seen: 0,
    };
  m.g.position.set(x, 0, z);
  mobs.push(m);
  return m;
}
function shoot(x, z, a, v, dmg, o) {
  const g = stage.shot(!!o.arrow, o.s || 1, o.c || [1, 1, 1]);
  const q = Object.assign({ x, z, y: 0.55, vx: Math.sin(a) * v, vz: Math.cos(a) * v, dmg, l: 2.2, c: [1, 1, 1], r: 0.22 }, o, { m: g, a });
  g.rotation.y = a;
  shots.push(q);
  return q;
}
/* from one to the next, a little weaker each time */
function leap(m, s) {
  let from = m;
  const been = new Set([m]);
  for (let n = 0; n < s.chain; n++) {
    let to = null,
      d = 4.2;
    for (const o of mobs) {
      const r = Math.hypot(o.x - from.x, o.z - from.z);
      if (o.hp > 0 && !been.has(o) && r < d) ((d = r), (to = o));
    }
    if (!to) return;
    been.add(to);
    for (let q = 0; q <= 1; q += 0.1) puff(lerp(from.x, to.x, q) + rnd(-0.1, 0.1), 0.6 + rnd(-0.15, 0.15), lerp(from.z, to.z, q) + rnd(-0.1, 0.1), { l: 0.22, s: 0.13, r: 0.9, gg: 0.8, b: 2.2, add: 1 });
    hurtMob(to, s.dmg * 0.6 ** (n + 1), Math.atan2(to.x - from.x, to.z - from.z), 3, 'staff');
    from = to;
  }
}
const mark = (x, z, r, t, f) => marks.push({ x, z, r, t, T: t, f });
/* a blink of stillness when something lands: the hand feels it before the eye does */
let still = 0;
const hold = (t) => (still = Math.max(still, t));
function hurtMob(m, dmg, a, kb = 5, how = 'melee') {
  if (m.hp <= 0) return;
  if (how && !m.boss) {
    if (m.k === 'gloop' && m.y > 0.3 && !m.gold) daze(m, 1.5, 1);
    else if (m.k === 'spore' && m.st) {
      /* it goes off in its own face, and in everybody else's */
      daze(m, 2.2, 1);
      sparks(m.x, 0.7, m.z, [0.3, 1.6, 1.5], 30, 4);
      for (const o of [...mobs]) if (o !== m && !o.boss && Math.hypot(o.x - m.x, o.z - m.z) < 2) hurtMob(o, 20, Math.atan2(o.x - m.x, o.z - m.z), 5, '');
    } else if (m.k === 'thorn' && m.st) {
      const q = Math.atan2(P.x - m.x, P.z - m.z) - m.la;
      if (Math.cos(q) < -0.2) daze(m, 2.4, 1);
    }
  }
  if (m.dz > 0) dmg *= 1.6;
  const crit = Math.random() < 0.1;
  if (how && !m.boss && known['k_' + m.k] >= 40) dmg *= 1.1;
  dmg = Math.max(1, Math.round(dmg * rnd(0.88, 1.12) * (crit ? 1.8 : 1)));
  m.hp -= dmg;
  m.hit = 0.16;
  m.seen = 6;
  if (!m.boss) {
    m.kx = Math.sin(a) * kb;
    m.kz = Math.cos(a) * kb;
  }
  num(m.x, m.boss ? 2.8 : 1.5, m.z, dmg, crit ? 'crit' : '');
  if (fed('venom') && how) m.ven = Math.max(m.ven || 0, dmg * fed('venom'));
  sfx.hit();
  chips(m.x, 0.6, m.z, m.c || MD[m.k].c, crit ? 9 : 5, 3);
  if (how) xp(how, dmg * 0.06);
  if (m.hp <= 0) die(m);
}
function die(m) {
  if (m.boss) hold(0.3);
  else if (Math.hypot(m.x - P.x, m.z - P.z) < 5) hold(0.055);
  const d = m.boss ? null : MD[m.k];
  sfx.die();
  chips(m.x, 0.5, m.z, m.c || d.c, m.boss ? 60 : 16, m.boss ? 6 : 3.5);
  if (d)
    for (const [id, a, b] of d.d) {
      const n = Math.floor(rnd(a, b + 1));
      if (n) drop(id, n, m.x, m.z);
    }
  if (d && KINDS[m.k]) {
    asked2('slay', m.k);
    const n = (known['k_' + m.k] = (known['k_' + m.k] || 0) + 1);
    if (n === 40) say(`${KINDS[m.k]}: you know where to hit them now`, 'good');
  }
  if (m.gold) drop('coin', 14 + Math.floor(rnd(8)) + 6 * hearts.reduce((a, b) => a + b, 0), m.x, m.z);
  if (m.big) drop('coin', 6, m.x, m.z);
  if (d && ev && ev.k === 'dark') drop('coin', 1 + (Math.random() < 0.4 ? 1 : 0), m.x, m.z);
  if (d && Math.random() < 0.1) drop('berry', 1, m.x, m.z);
  if (m.boss) m.boss.end();
  else bye(m);
}
function hurt(dmg, x, z) {
  if (P.inv > 0 || P.dead) return false;
  if (boss && boss.night) dmg *= 1.5;
  dmg = Math.max(1, Math.round((dmg * rnd(0.9, 1.1) * 100) / (100 + (P.arm + fed('arm')) * 7)));
  P.hp -= dmg;
  P.inv = 0.7;
  P.last = 0;
  if (line) reelIn('The line went slack');
  hero.hit = 0.2;
  const a = Math.atan2(P.x - x, P.z - z);
  P.kx = Math.sin(a) * 7;
  P.kz = Math.cos(a) * 7;
  num(P.x, 1.9, P.z, dmg, 'bad');
  shake = Math.min(1, shake + 0.35);
  sfx.hurt();
  flash();
  if (P.hp <= 0) faint();
  return true;
}
function faint() {
  P.dead = 2.6;
  P.hp = 0;
  deaths++;
  meals = null;
  reelIn();
  chips(P.x, 0.6, P.z, '#8fd04a', 30, 4);
  hero.on = false;
  sfx.faint();
  banner('You fell asleep', 'The roots will carry you home', 2.6);
  if (boss) boss.leave();
}
function wake() {
  if (deep !== ((bed && bed[2]) || 0)) climb();
  let b = bed && at(bed[0], bed[1]) === 25 ? bed : null;
  if (!b && deep) climb();
  P.dead = 0;
  P.x = b ? b[0] + 0.5 : MID + 0.5;
  P.z = b ? b[1] + 0.5 : MID + 4.5;
  P.hp = P.mhp;
  P.inv = 2;
  hero.on = true;
  P.kx = P.kz = 0;
  settle();
}
/* arrive somewhere new, with a little room to breathe */
function settle() {
  CA.snap = true;
  P.inv = Math.max(P.inv, 1.2);
  mobs = mobs.filter((m) => {
    if (!m.boss && Math.hypot(m.x - P.x, m.z - P.z) < 9) {
      bye(m);
      return false;
    }
    return true;
  });
}

function stepMob(m, dt) {
  const d = MD[m.k],
    dx = P.x - m.x,
    dz = P.z - m.z,
    r = Math.hypot(dx, dz) || 1,
    a = Math.atan2(dx, dz);
  m.t -= dt;
  m.hit = Math.max(0, m.hit - dt);
  m.dw = Math.max(0, (m.dw || 0) - dt);
  if (m.k === 'bat' && P.dt > 0 && r < d.r + 0.65) daze(m, 2, 1);
  if (m.k === 'rime') {
    if ((m.wq = (m.wq || 0) - dt) < 0) {
      m.wq = 0.3;
      m.warm = litBy(m.x, m.z, 1.9);
    }
    m.heat = clamp((m.heat || 0) + (m.warm ? dt : -dt), 0, 1);
    if (m.heat > 0.2 && Math.random() < dt * 14) puff(m.x + rnd(-0.25, 0.25), rnd(0.4, 1.1), m.z + rnd(-0.25, 0.25), { vy: -0.4, g: -5, l: 0.45, s: 0.07, r: 0.5, gg: 0.85, b: 1 });
    if (m.heat >= 1 && !m.dw) ((m.heat = 0), daze(m, 2.4, 1));
  }
  if (m.dz > 0) {
    m.dz -= dt;
    m.t = Math.max(m.t, 0.5);
    m.mv = 0;
    m.y = Math.max(0, m.y - dt * 4);
    m.kx *= Math.exp(-dt * 7);
    m.kz *= Math.exp(-dt * 7);
    move(m, m.kx * dt, m.kz * dt, d.r);
    if (m.k === 'gloop') m.g.scale.set(1.3, 0.5, 1.3);
    else if (m.k === 'spore') m.g.scale.set(1.12, 0.78, 1.12);
    m.g.position.set(m.x, m.y, m.z);
    return;
  }
  if (!P.dead && r < 8.5 && (m.ghost || clearLine(m.x, m.z, P.x, P.z))) m.seen = 4;
  else m.seen -= dt;
  const on = m.seen > 0 && !P.dead;
  let vx = 0,
    vz = 0,
    sp = d.sp * (fed('chill') && r < 4 ? 0.6 : 1);
  const wander = () => {
    if (m.t < 0) {
      m.t = rnd(1, 3);
      m.wa = Math.random() < 0.5 ? null : rnd(TAU);
    }
    if (m.wa != null) {
      vx = Math.sin(m.wa) * sp * 0.4;
      vz = Math.cos(m.wa) * sp * 0.4;
    }
  };
  if (m.k === 'gloop') {
    if (m.y <= 0 && m.t < 0) {
      m.t = on ? rnd(0.35, 0.7) : rnd(1, 2);
      m.vy = on ? 5.2 : 3.6;
      m.ja = m.gold ? a + Math.PI + rnd(-0.7, 0.7) : on ? a + rnd(-0.25, 0.25) : rnd(TAU);
      if (m.gold) m.t = 0.16;
    }
    if (m.y > 0 || m.vy > 0) {
      m.vy -= 17 * dt;
      m.y = Math.max(0, m.y + m.vy * dt);
      if (m.y <= 0) {
        m.vy = 0;
        m.sq = 0.35;
      }
      vx = Math.sin(m.ja) * sp * (on ? 1.5 : 0.8);
      vz = Math.cos(m.ja) * sp * (on ? 1.5 : 0.8);
    }
    m.sq = (m.sq || 0) * Math.exp(-dt * 8);
    const s = m.y > 0 ? 1 + m.vy * 0.03 : 1 - m.sq - (m.t < 0.18 ? (0.18 - m.t) * 1.5 : 0);
    m.g.scale.set(1 / Math.sqrt(Math.max(0.4, s)), s, 1 / Math.sqrt(Math.max(0.4, s)));
  } else if (m.k === 'husk' || m.k === 'rime') {
    if (m.st === 1) {
      m.wt -= dt;
      if (m.wt < 0) {
        m.st = 2;
        m.wt = 0.32;
        m.la = a;
      }
    } else if (m.st === 2) {
      m.wt -= dt;
      vx = Math.sin(m.la) * 8.5;
      vz = Math.cos(m.la) * 8.5;
      if (m.wt < 0) {
        m.st = 0;
        m.cd = 1.1;
      }
    } else if (on) {
      m.cd = (m.cd || 0) - dt;
      if (r < 2.3 && m.cd < 0) {
        m.st = 1;
        m.wt = 0.42;
      } else {
        vx = Math.sin(a) * sp;
        vz = Math.cos(a) * sp;
      }
    } else wander();
  } else if (m.k === 'bat') {
    m.y = 0.95 + Math.sin(time * 5 + m.yaw) * 0.12;
    if (on) {
      if (m.t < 0 || m.wa == null) {
        m.t = rnd(0.5, 1.1);
        m.wa = a + rnd(-0.9, 0.9);
      }
      vx = Math.sin(m.wa) * sp;
      vz = Math.cos(m.wa) * sp;
    } else wander();
  } else if (m.k === 'spore') {
    const s = 1 + Math.sin(time * 3 + m.x) * 0.04 + (m.st ? 0.15 : 0);
    m.g.scale.set(1 / s, s, 1 / s);
    if (on) {
      if (m.t < 0) {
        m.st = m.st ? 0 : 1;
        m.t = m.st ? 0.5 : 1.9;
        if (!m.st) for (const o of [-0.28, 0, 0.28]) shoot(m.x, m.z, a + o, 5.2, d.dmg, { c: [0.3, 1.5, 1.5], s: 0.9, l: 1.8 });
      }
      if (!m.st) {
        const k = r < 3.5 ? -1 : r > 6 ? 1 : 0;
        vx = Math.sin(a) * sp * k;
        vz = Math.cos(a) * sp * k;
      }
    } else wander();
  } else if (m.k === 'scarab' || m.k === 'shardling') {
    if (on) {
      m.cd = (m.cd || rnd(1, 2)) - dt;
      if (m.st) {
        m.wt -= dt;
        if (m.wt > 0.55) {
        } else {
          vx = Math.sin(m.la) * 8;
          vz = Math.cos(m.la) * 8;
        }
        if (m.wt < 0) {
          m.st = 0;
          m.cd = rnd(1.4, 2.4);
          if (m.k === 'shardling')
            for (let i = 0; i < 6; i++) shoot(m.x, m.z, (i / 6) * TAU + a, 6, d.dmg * 0.7, { c: [1.1, 0.6, 1.7], s: 0.8, l: 1 });
        }
      } else if (m.cd < 0 && r < 6) {
        m.st = 1;
        m.wt = 1;
        m.la = a;
      } else {
        const w = a + Math.sin(time * 2 + m.yaw) * 0.7;
        vx = Math.sin(w) * sp;
        vz = Math.cos(w) * sp;
      }
    } else wander();
  } else if (m.k === 'wisp') {
    m.y = 0.8 + Math.sin(time * 3 + m.yaw) * 0.15;
    if (on) {
      const w = a + 1.2 * Math.sin(time * 0.7 + m.yaw),
        k = r > 4 ? 1 : r < 2.6 ? -0.8 : 0.2;
      vx = Math.sin(w) * sp * k;
      vz = Math.cos(w) * sp * k;
      if (m.t < 0) {
        m.t = 2.2;
        shoot(m.x, m.z, a, 7.5, d.dmg, { c: [1.3, 0.8, 2], s: 1.1 });
      }
    } else wander();
  } else if (m.k === 'gnaw') {
    /* under the floor it cannot be touched; the ring shows where it comes up */
    if (m.st === 1) {
      m.y = Math.max(-2, m.y - dt * 7);
      m.wt -= dt;
      vx = Math.sin(a) * 5.5;
      vz = Math.cos(a) * 5.5;
      if ((m.y < -1 || m.wt < 0 || r < 0.8) && FL[flAt(Math.floor(m.x), Math.floor(m.z))].made) {
        daze(m, 2.6, 1);
        if (m.dz > 0) return;
      }
      if (Math.random() < dt * 26) puff(m.x + rnd(-0.3, 0.3), 0.08, m.z + rnd(-0.3, 0.3), { vy: rnd(0.6, 1.6), g: -5, l: 0.5, s: rnd(0.08, 0.16), ...lc() });
      if (m.wt < 0 || r < 0.8) {
        m.st = 2;
        m.wt = 0.62;
        const x = m.x,
          z = m.z;
        mark(x, z, 1.15, 0.6, () => m.hp > 0 && burst(x, z, 1.15, d.dmg, [1.1, 0.9, 0.8]));
      }
    } else if (m.st === 2) {
      m.wt -= dt;
      m.y = m.wt > 0.05 ? -2 : m.y;
      if (m.wt < 0) {
        m.st = 0;
        m.y = 0;
        m.cd = rnd(1.8, 3);
      }
    } else {
      m.y = 0;
      if (on) {
        m.cd = (m.cd ?? rnd(0.6, 1.6)) - dt;
        vx = Math.sin(a) * sp;
        vz = Math.cos(a) * sp;
        if (m.cd < 0) {
          m.st = 1;
          m.wt = rnd(1.1, 1.9);
          sfx.step('soil');
        }
      } else wander();
    }
  } else if (m.k === 'shade') {
    m.y = 0.85 + Math.sin(time * 2.4 + m.yaw) * 0.12;
    if (on) {
      if (m.t < 0) {
        m.n = (m.n || 0) + 1;
        m.t = 1.7;
        for (const o of [-0.24, 0, 0.24]) shoot(m.x, m.z, a + o, 6, d.dmg, { c: [0.7, 1.4, 2.2], s: 1, l: 1.8 });
        /* every other time it is suddenly somewhere else */
        if (m.n % 2 === 0 && litBy(m.x, m.z, 3)) daze(m, 2.4, 1);
        else if (m.n % 2 === 0) {
          const w = rnd(TAU);
          sparks(m.x, 0.9, m.z, [0.5, 0.9, 1.8], 14, 2.5);
          m.x = P.x + Math.sin(w) * 4.6;
          m.z = P.z + Math.cos(w) * 4.6;
          sparks(m.x, 0.9, m.z, [0.5, 0.9, 1.8], 14, 2.5);
        }
      }
      const k = r > 5 ? 1 : r < 3 ? -1 : 0;
      vx = Math.sin(a + 0.6) * sp * k;
      vz = Math.cos(a + 0.6) * sp * k;
    } else wander();
  } else if (m.k === 'thorn') {
    if (m.st) {
      m.wt -= dt;
      if (m.wt < 0) {
        m.st = 0;
        m.cd = rnd(1.4, 2.2);
      }
    } else if (on) {
      m.cd = (m.cd ?? 0.6) - dt;
      if (r < 5.5 && m.cd < 0) {
        /* thorns come up in a row, one after another */
        m.st = 1;
        m.wt = 1.4;
        m.la = a;
        for (let n = 1; n < 6; n++) {
          const x = m.x + Math.sin(a) * n * 1.15,
            z = m.z + Math.cos(a) * n * 1.15;
          mark(x, z, 0.72, 0.5 + n * 0.12, () => m.hp > 0 && !(m.dz > 0) && burst(x, z, 0.72, d.dmg * 0.8, [1.2, 1.1, 0.9]));
        }
      } else if (r > 1) {
        vx = Math.sin(a) * sp;
        vz = Math.cos(a) * sp;
      }
    } else wander();
  } else if (m.k === 'cinder') {
    m.y = 0;
    if (on) {
      if (m.t < 0) {
        m.t = 2.4;
        const x = P.x + P.vx * 0.4,
          z = P.z + P.vz * 0.4;
        mark(x, z, 1.25, 0.85, () => {
          burst(x, z, 1.25, d.dmg, [2, 0.7, 0.15]);
        });
      }
      const k = r > 5 ? 1 : r < 3 ? -1 : 0;
      vx = Math.sin(a) * sp * k;
      vz = Math.cos(a) * sp * k;
    } else wander();
    if (Math.random() < dt * 9) puff(m.x + rnd(-0.2, 0.2), 0.8, m.z, { vy: 1.4, l: 0.6, s: 0.1, r: 1.6, gg: 0.5, b: 0.1, add: 1 });
  }
  m.mv = Math.hypot(vx, vz);
  m.kx *= Math.exp(-dt * 7);
  m.kz *= Math.exp(-dt * 7);
  const ox = m.x,
    oz = m.z,
    c = move(m, (vx + m.kx) * dt, (vz + m.kz) * dt, d.r);
  if (c && m.mv > 6 && m.st && Math.hypot(m.x - ox, m.z - oz) < m.mv * dt * 0.75) rammed(m);
  if (c && !on) m.wa = rnd(TAU);
  if (c && on && !d.fly && m.k !== 'gloop' && Math.random() < dt * 2) m.wa = 0;
  if (Math.hypot(vx, vz) > 0.2 || on) {
    const w = m.k === 'thorn' && m.st ? m.la : on && m.st !== 2 ? a : Math.atan2(vx, vz);
    let q = w - m.yaw;
    q = Math.atan2(Math.sin(q), Math.cos(q));
    m.yaw += q * Math.min(1, dt * 9);
  }
  m.g.position.set(m.x, m.y, m.z);
  m.g.rotation.y = m.yaw;
  if (!(m.dz > 0) && r < d.r + 0.32 && m.y < 1.2 && m.y > -0.5 && !P.dead) hurt(d.dmg, m.x, m.z);
}
function burst(x, z, r, dmg, c) {
  sparks(x, 0.3, z, c, 26, r * 3);
  sfx.boom();
  shake = Math.min(1, shake + 0.25);
  if (Math.hypot(P.x - x, P.z - z) < r + 0.15) hurt(dmg, x, z);
  dyn2.push({ x, z, t: 0.25, c });
}
let dyn2 = [];

/* ---------- traps ---------- */
const UP = 0.75,
  beat = (i, j) => (time + ((i + j) % 2) * 1.3) % 2.6;
let armed = {};
function traps(dt) {
  const x = Math.floor(P.x),
    z = Math.floor(P.z),
    /* does something that touches the ground stand here? */
    on = (e, i, j) => Math.floor(e.x) === i && Math.floor(e.z) === j && (e.y || 0) < 0.3 && !e.fly && !e.boss;
  for (let j = z - 9; j <= z + 9; j++)
    for (let i = x - 9; i <= x + 9; i++) {
      const t = at(i, j);
      if (t === 50 && beat(i, j) < UP) {
        if (!P.dead && P.dt <= 0 && !fed('sure') && !fed('toe') && on(P, i, j)) hurt(12 + 4 * Math.min(4, bioAt(i, j)), i + 0.5, j + 0.5);
        for (const m of [...mobs]) if (on(m, i, j) && !(m.spk > time)) ((m.spk = time + 0.8), hurtMob(m, 18, m.yaw, 0, ''));
      } else if (t === 49) {
        const q = j * WW + i;
        if (armed[q] > 0) {
          const was = armed[q];
          armed[q] -= dt;
          if (was > 2.6 && armed[q] <= 2.6)
            for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
              let n = 1;
              while (n < 7 && !cube(i + a * n, j + b * n)) n++;
              if (n > 1 && n < 7) shoot(i + 0.5 + a * (n - 0.75), j + 0.5 + b * (n - 0.75), Math.atan2(-a, -b), 10, 14 + 5 * Math.min(4, bioAt(i, j)), { arrow: 1, l: 0.9, both: 1, c: null });
            }
        } else if ((!P.dead && !fed('sure') && on(P, i, j)) || mobs.some((m) => on(m, i, j))) {
          armed[q] = 3;
          sfx.clink();
          sparks(i + 0.5, 0.2, j + 0.5, [1, 0.5, 0.3], 5, 1.5);
        }
      }
    }
}

/* ---------- the guardians: three that hold a heart, two that only hold a grudge ---------- */
const KEEP = [20, 21, 22, 25, 46, 47, 48, 51, 53, 60, 61, 62, 63, 64, 65, 66, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89];
const smash = (x, z, r) => {
  for (let j = Math.floor(z - r); j <= Math.floor(z + r); j++)
    for (let i = Math.floor(x - r); i <= Math.floor(x + r); i++)
      if (Math.hypot(i + 0.5 - x, j + 0.5 - z) < r + 0.3) {
        const t = at(i, j);
        if (t && t !== 27 && t !== 32 && !KEEP.includes(t)) breakTile(i, j, t === 23 || BURIED(t) || NESTED(t) ? 1 : 0);
      }
};
const BN = ['Old Mossback', 'The Prism Moth', 'The Cinder Wyrm', 'The Lamp Stinger', 'The Vault Warden', 'The Sleepless'],
  BH = [760, 2300, 6200, 1600, 3700, 24000];
function summon(k) {
  const b = bioAt(Math.floor(P.x), Math.floor(P.z));
  if (boss) return (say('Something is already listening', 'bad'), false);
  if (k === 0 && ![0, 2].includes(b)) return (say('Old Mossback only answers in the hollow or the moss', 'bad'), false);
  if (k === 1 && b !== 5) return (say('The moth lives in the violet deep', 'bad'), false);
  if (k === 2 && b !== 6) return (say('The wyrm sleeps in the basalt', 'bad'), false);
  if (k === 3 && b !== 3) return (say('It sleeps under the buried sands', 'bad'), false);
  if (k === 4 && b !== 4) return (say('The warden keeps the frostvault', 'bad'), false);
  if (k === 5 && !deep) return (say('It only listens in the Underroot', 'bad'), false);
  /* once the root is awake, whatever was put to rest before dreams badly */
  const night = k < 5 && !!bossDown[k] && hearts.every((v) => v);
  if (Math.hypot(P.x - MID, P.z - MID) < 14) return (say(deep ? 'Further out, away from the Taproot' : 'Not so close to the Great Root', 'bad'), false);
  const ac = stage.actor('boss' + k),
    g = ac.group,
    a = rnd(TAU),
    x = clamp(P.x + Math.sin(a) * 7, 12, WW - 12),
    z = clamp(P.z + Math.cos(a) * 7, 12, WW - 12),
    m = {
      k: 'boss',
      x,
      z,
      y: 0,
      hp: BH[k],
      mhp: BH[k],
      mob: 1,
      ghost: 1,
      a: ac,
      g,
      hit: 0,
      mv: 0,
      t: 2,
      st: 'in',
      yaw: a + Math.PI,
      c: ['#7aa04a', '#c090ff', '#ff7030', '#e0a850', '#a4d4f4', '#e8dcc8'][k],
      r: [1.5, 0.95, 0.8, 1.1, 0.95, 1.15][k],
      kx: 0,
      kz: 0,
      n: 0,
    };
  if (night) {
    m.hp = m.mhp = Math.round(BH[k] * 1.1 + 5000);
    ac.rig.mat.color.setRGB(0.5, 0.42, 0.95);
    m.c = '#8a7ae0';
    m.nt = 5;
  }
  if (k === 0) {
    m.y = 9;
    smash(x, z, 3);
  } else if (k === 1) {
    m.y = 6;
  } else if (k > 2) {
    m.y = k === 3 ? -3 : k === 5 ? 5 : 0;
    smash(x, z, 2.4);
  } else {
    m.seg = [];
    for (let i = 0; i < 13; i++) {
      const q = stage.segment(ac, i);
      q.scale.setScalar(1.08 - i * 0.045);
      m.seg.push({ g: q, x, z });
    }
    m.va = a;
    m.x = clamp(P.x + Math.sin(a) * 13, 8, WW - 8);
    m.z = clamp(P.z + Math.cos(a) * 13, 8, WW - 8);
  }
  boss = {
    k,
    m,
    n: BN[k] + (night ? "'s nightmare" : ''),
    night,
    end() {
      const X = m.x,
        Z = m.z;
      bossDown[k] = night ? 2 : Math.max(1, bossDown[k]);
      if (night) {
        drop('night', 1, X, Z);
        drop('star', 6, X, Z);
      } else if (k === 5) {
        if (!known.dawn && !has('dawn')) drop('dawn', 1, X, Z);
        if (!has('mask')) drop('mask', 1, X, Z);
        drop('star', 12, X, Z);
        drop('night', 2, X, Z);
      } else if (k < 3) drop('heart' + k, 1, X, Z);
      else {
        const g = k === 3 ? 'band' : 'crown';
        if (!has(g)) drop(g, 1, X, Z);
        else drop('bloom', 1, X, Z);
      }
      drop(['cubar', 'subar', 'subar', 'febar', 'subar', 'stbar'][k], 10, X, Z);
      drop('potion', 3, X, Z);
      if (k === 0) drop('bloom', 1, X, Z);
      banner(BN[k] + (night ? ' sleeps soundly' : k === 5 ? ' shuts its eyes' : ' rests'), k === 5 ? 'At last. It was only ever tired' : night ? 'The bad dream is yours to keep' : k < 3 ? 'It left its heart behind' : 'It will not need that any more', 4);
      sfx.win();
      this.gone();
      shake = 1;
      for (let i = 0; i < 5; i++) dyn2.push({ x: X, z: Z, t: 0.8, c: [1, 1, 0.6] });
    },
    leave() {
      this.gone();
      say(BN[k] + ' goes back to sleep');
    },
    gone() {
      bye(m);
      mobs = mobs.filter((q) => q !== m);
      m.hp = Math.min(m.hp, 0);
      boss = null;
    },
  };
  m.boss = boss;
  mobs.push(m);
  say(['Something heavy smells the horn', 'Wings open in the dark', 'The floor is getting warm', 'The sand is moving', 'A door shuts somewhere behind you', 'Two eyes open, and they were never shut'][k], 'bad');
  sfx.roar(k);
  shake = 0.8;
  return true;
}
function stepBoss(m, dt) {
  const k = m.boss.k,
    dx = P.x - m.x,
    dz = P.z - m.z,
    r = Math.hypot(dx, dz) || 1,
    a = Math.atan2(dx, dz),
    hot = m.hp < m.mhp * 0.5;
  m.t -= dt * (hot ? 1.35 : 1) * (m.boss.night ? 1.2 : 1);
  if (m.boss.night && m.st !== 'in') {
    if (Math.random() < dt * 24) puff(m.x + rnd(-1, 1), rnd(0.2, 1.8), m.z + rnd(-1, 1), { vy: rnd(0.4, 1), l: 1, s: rnd(0.08, 0.16), r: 0.7, gg: 0.4, b: 1.8, add: 1, sl: 1 });
    /* the dream reaches further than the dreamer */
    if ((m.nt -= dt) < 0) {
      m.nt = hot ? 3 : 4.4;
      for (let n = 0; n < 3; n++) {
        const w = rnd(TAU),
          x = P.x + (n ? Math.sin(w) * 2.4 : P.vx * 0.4),
          z = P.z + (n ? Math.cos(w) * 2.4 : P.vz * 0.4);
        mark(x, z, 1.1, 1 + n * 0.12, () => burst(x, z, 1.1, 20, [0.8, 0.5, 1.9]));
      }
    }
  }
  m.hit = Math.max(0, m.hit - dt);
  if (r > 34 && m.boss) return m.boss.leave();
  const turn = (w, s) => {
    let q = w - m.yaw;
    q = Math.atan2(Math.sin(q), Math.cos(q));
    m.yaw += q * Math.min(1, dt * s);
  };
  if (k === 0) {
    if (m.st === 'in') {
      m.y = Math.max(0, m.y - dt * 14);
      if (m.y <= 0 && m.t < 1.2) {
        m.st = 'idle';
        m.t = 0.8;
        burst(m.x, m.z, 2.2, 20, [0.7, 1.1, 0.3]);
      }
    } else if (m.st === 'idle') {
      turn(a, 4);
      if (m.t < 0) {
        m.n++;
        if (m.n % 3 === 0) {
          m.st = 'aim';
          m.t = 0.75;
          m.ca = a;
        } else {
          m.st = 'jump';
          m.t = 0;
          m.jt = 0;
          m.sx = m.x;
          m.sz = m.z;
          m.ex = clamp(P.x + P.vx * 0.35, 6, WW - 6);
          m.ez = clamp(P.z + P.vz * 0.35, 6, WW - 6);
          mark(m.ex, m.ez, 2.1, 0.85, () => 0);
        }
      }
    } else if (m.st === 'jump') {
      m.jt += dt / 0.85;
      const q = Math.min(1, m.jt);
      m.x = lerp(m.sx, m.ex, q);
      m.z = lerp(m.sz, m.ez, q);
      m.y = Math.sin(q * Math.PI) * 3.2;
      if (q >= 1) {
        m.y = 0;
        smash(m.x, m.z, 1.9);
        burst(m.x, m.z, 2.1, 24, [0.7, 1.1, 0.3]);
        for (let i = 0; i < (hot ? 12 : 8); i++) shoot(m.x, m.z, (i / (hot ? 12 : 8)) * TAU, 5, 13, { c: [0.8, 1.3, 0.3], l: 1.1 });
        if (m.n % 4 === 1 && mobs.length < 12) {
          const s = spawn('gloop', m.x, m.z);
          s.vy = 6;
          s.ja = rnd(TAU);
          s.y = 0.1;
          s.fly = 0;
        }
        m.st = 'idle';
        m.t = 1.15;
      }
    } else if (m.st === 'aim') {
      turn(m.ca, 10);
      if (m.t < 0) {
        m.st = 'run';
        m.t = 1.15;
        sfx.roar(0);
      }
    } else if (m.st === 'run') {
      const v = hot ? 12 : 10;
      m.x = clamp(m.x + Math.sin(m.ca) * v * dt, 6, WW - 6);
      m.z = clamp(m.z + Math.cos(m.ca) * v * dt, 6, WW - 6);
      smash(m.x, m.z, 1.3);
      m.y = Math.abs(Math.sin(time * 14)) * 0.18;
      shake = Math.max(shake, 0.25);
      if (m.t < 0) {
        m.st = 'idle';
        m.y = 0;
        m.t = 1.5;
      }
    }
  } else if (k === 1) {
    m.y += ((m.st === 'dash' ? 0.5 : 1.5) - m.y) * Math.min(1, dt * 4);
    if (Math.random() < dt * 30)
      puff(m.x + rnd(-2, 2), m.y, m.z + rnd(-1, 1), { vy: -0.6, l: 1.2, s: 0.1, r: 1.2, gg: 0.6, b: 1.6, add: 1 });
    if (m.st === 'in') {
      if (m.t < 0.5) {
        m.st = 'fly';
        m.t = 1.6;
      }
    } else if (m.st === 'fly') {
      const w = time * 0.9,
        X = P.x + Math.sin(w) * 5.5,
        Z = P.z + Math.cos(w) * 4.5;
      m.x += (X - m.x) * dt * 1.7;
      m.z += (Z - m.z) * dt * 1.7;
      turn(a, 5);
      if (m.t < 0) {
        m.n++;
        m.st = ['ring', 'fan', 'aim'][m.n % 3];
        m.t = m.st === 'aim' ? 0.7 : 0.4;
        m.c2 = 0;
      }
    } else if (m.st === 'ring') {
      if (m.t < 0) {
        const n = hot ? 18 : 13;
        for (let i = 0; i < n; i++) shoot(m.x, m.z, ((i + m.c2 * 0.5) / n) * TAU, 4.6, 30, { c: [1.5, 0.6, 1.7], l: 2.6, s: 1.1 });
        sfx.shot();
        if (++m.c2 >= (hot ? 4 : 3)) {
          m.st = 'fly';
          m.t = 1.8;
        } else m.t = 0.55;
      }
    } else if (m.st === 'fan') {
      turn(a, 8);
      if (m.t < 0) {
        for (let i = -2; i <= 2; i++) shoot(m.x, m.z, a + i * 0.16, 8.2, 32, { c: [0.8, 0.9, 2.2], s: 1.1, l: 2 });
        sfx.shot();
        if (++m.c2 >= (hot ? 5 : 4)) {
          m.st = 'fly';
          m.t = 1.6;
        } else m.t = 0.34;
      }
    } else if (m.st === 'aim') {
      turn(a, 12);
      m.ca = a;
      if (m.t < 0) {
        m.st = 'dash';
        m.t = 0.75;
        sfx.roar(1);
      }
    } else if (m.st === 'dash') {
      m.x += Math.sin(m.ca) * 15 * dt;
      m.z += Math.cos(m.ca) * 15 * dt;
      if (m.t < 0) {
        m.st = hot && m.n % 2 ? 'aim' : 'fly';
        m.n++;
        m.t = 1;
      }
    }
    m.x = clamp(m.x, 6, WW - 6);
    m.z = clamp(m.z, 6, WW - 6);
  } else if (k === 3) {
    /* claws up close, the tail from further off, and under the sand when it has had enough */
    if (m.st === 'in' || m.st === 'rise') {
      m.y = Math.min(0, m.y + dt * 6);
      if (Math.random() < dt * 40) chips(m.x + rnd(-1, 1), 0.2, m.z + rnd(-1, 1), '#c8a060', 1, 2);
      if (m.y >= 0 && m.t < 1) {
        m.st = 'stalk';
        m.t = 0.9;
      }
    } else if (m.st === 'stalk') {
      turn(a, 5);
      const v = (hot ? 3.6 : 2.8) * (r > 2.4 ? 1 : 0),
        w = a + Math.sin(time * 1.3) * 0.7;
      m.mv = v;
      m.x += Math.sin(w) * v * dt;
      m.z += Math.cos(w) * v * dt;
      smash(m.x, m.z, 0.8);
      if (m.t < 0) {
        m.n++;
        m.mv = 0;
        m.c2 = 0;
        if (m.n % 4 === 0) {
          m.st = 'dig';
          m.t = hot ? 1.6 : 2;
          sfx.roar(3);
        } else if (r < 3.6) {
          m.st = 'aim';
          m.t = 0.55;
          m.ca = a;
        } else {
          m.st = 'sting';
          m.t = 0.35;
        }
      }
    } else if (m.st === 'aim') {
      if (m.t < 0) {
        m.st = 'snap';
        m.t = 0.42;
      }
    } else if (m.st === 'snap') {
      m.x += Math.sin(m.ca) * 11 * dt;
      m.z += Math.cos(m.ca) * 11 * dt;
      smash(m.x, m.z, 1);
      if (m.t < 0) {
        m.ca = a;
        m.st = ++m.c2 < (hot ? 3 : 2) ? 'aim' : 'stalk';
        m.t = m.st === 'aim' ? 0.4 : 1.4;
      }
    } else if (m.st === 'sting') {
      turn(a, 9);
      if (m.t < 0) {
        const x = P.x + P.vx * 0.35,
          z = P.z + P.vz * 0.35;
        mark(x, z, 1.15, 0.7, () => {
          burst(x, z, 1.15, 28, [2, 1.1, 0.2]);
          if (hot) for (let i = 0; i < 6; i++) shoot(x, z, (i / 6) * TAU, 5, 16, { c: [1.7, 1, 0.2], l: 0.8 });
        });
        m.jab = 0.7;
        if (++m.c2 >= (hot ? 5 : 3)) {
          m.st = 'stalk';
          m.t = 1.5;
        } else m.t = 0.5;
      }
    } else if (m.st === 'dig') {
      m.y = Math.max(-3, m.y - dt * 7);
      if (m.y <= -3) {
        const v = Math.min(6.5, r * 3);
        m.x += Math.sin(a) * v * dt;
        m.z += Math.cos(a) * v * dt;
      }
      if (Math.random() < dt * 40) chips(m.x + rnd(-0.7, 0.7), 0.1, m.z + rnd(-0.7, 0.7), '#c8a060', 1, 2);
      shake = Math.max(shake, 0.12);
      if (m.t < 0) {
        m.st = 'under';
        m.t = 0.75 * (hot ? 1.35 : 1);
        mark(m.x, m.z, 2.1, 0.75, () => 0);
      }
    } else if (m.st === 'under' && m.t < 0) {
      m.st = 'rise';
      m.y = -1;
      m.t = 0.8;
      smash(m.x, m.z, 1.8);
      burst(m.x, m.z, 2.1, 32, [2, 1.2, 0.4]);
      if (hot && mobs.length < 10) for (const s of [-1, 1]) spawn('scarab', m.x + s, m.z);
    }
    m.jab = Math.max(0, (m.jab || 0) - dt);
    m.x = clamp(m.x, 6, WW - 6);
    m.z = clamp(m.z, 6, WW - 6);
    if (m.y > -1) dyn.push([m.x, m.z, 4.5, 0.42, 0.22, 0.05]);
  } else if (k === 4) {
    /* slow, and it never misses twice in the same way */
    const walk = (v, w) => {
      m.mv = v;
      m.x = clamp(m.x + Math.sin(w) * v * dt, 6, WW - 6);
      m.z = clamp(m.z + Math.cos(w) * v * dt, 6, WW - 6);
      smash(m.x, m.z, 0.9);
    };
    m.mv = 0;
    if (m.st === 'in') {
      if (m.t < 0.9) {
        m.st = 'walk';
        m.t = 1.2;
      }
    } else if (m.st === 'walk') {
      turn(a, 3.5);
      if (r > 1.9) walk(hot ? 3.1 : 2.3, a);
      if (m.t < 0) {
        m.n++;
        m.st = r > 5.5 || m.n % 3 === 0 ? 'line' : m.n % 3 === 1 ? 'slam' : 'spin';
        m.t = m.T = { line: 0.8, slam: 0.95, spin: 0.7 }[m.st];
        m.ca = a;
        m.hitB = 0;
        if (m.st === 'slam') {
          const x = m.x + Math.sin(a) * 1.9,
            z = m.z + Math.cos(a) * 1.9;
          mark(x, z, 2.2, hot ? 0.49 : 0.66, () => {
            if (m.hp <= 0) return;
            smash(x, z, 1.7);
            burst(x, z, 2.2, 38, [0.7, 1.3, 1.9]);
            for (let i = 0; i < (hot ? 14 : 9); i++) shoot(x, z, m.ca + (i / (hot ? 14 : 9)) * TAU, 5.4, 26, { c: [0.5, 1.2, 1.9], l: 1.2 });
          });
        }
      }
    } else if (m.st === 'slam') {
      turn(m.ca, 8);
      if (m.t < 0) {
        m.st = 'walk';
        m.t = 1.5;
      }
    } else if (m.st === 'line') {
      /* the floor breaks open in a row, towards where you were standing */
      turn(m.ca, 8);
      if (m.t < 0) {
        for (const o of hot ? [-0.42, 0, 0.42] : [0])
          for (let i = 1; i < 8; i++) {
            const x = m.x + Math.sin(m.ca + o) * i * 1.35,
              z = m.z + Math.cos(m.ca + o) * i * 1.35;
            mark(x, z, 0.85, 0.28 + i * 0.11, () => burst(x, z, 0.85, 30, [0.6, 1.3, 2]));
          }
        shake = Math.max(shake, 0.5);
        m.st = 'walk';
        m.t = 1.9;
      }
    } else if (m.st === 'spin') {
      if (m.t < 0) {
        m.st = 'whirl';
        m.t = hot ? 3.4 : 2.3;
        sfx.roar(4);
      }
    } else if (m.st === 'whirl') {
      walk(hot ? 4.9 : 4, a);
      if (r < 2.3) hurt(30, m.x, m.z);
      if (m.t < 0) {
        m.st = 'walk';
        m.t = 1.8;
      }
    }
    if (hot) {
      m.fc = (m.fc || 0) - dt;
      if (m.fc < 0) {
        m.fc = 1.5;
        const x = P.x + rnd(-3, 3),
          z = P.z + rnd(-3, 3);
        mark(x, z, 0.95, 1, () => burst(x, z, 0.95, 26, [0.6, 1.3, 2]));
      }
    }
    dyn.push([m.x, m.z, 5, 0.14, 0.36, 0.55]);
  } else if (k === 5) {
    /* it keeps its distance; the hands do not */
    const ROSE = [2, 0.7, 1.2],
      fly = (v, w) => {
        m.x = clamp(m.x + Math.sin(w) * v * dt, 8, WW - 8);
        m.z = clamp(m.z + Math.cos(w) * v * dt, 8, WW - 8);
        m.mv = v;
      },
      lane = (x, z, w, t) => {
        for (let i = -5; i <= 5; i++) {
          const X = x + Math.sin(w) * i * 1.45,
            Z = z + Math.cos(w) * i * 1.45;
          mark(X, Z, 0.9, t + Math.abs(i) * 0.05, () => m.hp > 0 && burst(X, Z, 0.9, 82, ROSE));
        }
      },
      rest = (t) => {
        m.st = 'float';
        m.t = t;
      };
    m.mv = 0;
    m.up = [0, 1].map((s) => {
      const v = m.up ? m.up[s] : 0,
        to = (m.st === 'palm' && s === m.c2 % 2) || m.st === 'stars' || m.st === 'lanes' ? 1 : 0;
      return v + (to - v) * Math.min(1, dt * (to ? 9 : 16));
    });
    if (m.st !== 'gone' && m.st !== 'in') turn(a, 5);
    if (m.st === 'in') {
      m.y = Math.max(0.5, m.y - dt * 4);
      if (m.t < 0.4) rest(0.8);
    } else if (m.st === 'float') {
      m.y = 0.5 + Math.sin(time * 2) * 0.14;
      /* in reach most of the time, but it circles */
      if (r > 3.2) fly(hot ? 4 : 3.2, a);
      else fly(1.3, a + 1.5);
      if (m.t < 0) {
        m.st = ['palm', 'stars', 'lanes', 'gone'][m.n++ % 4];
        m.c2 = 0;
        m.fc = 0;
        m.va = a;
        m.t = m.T = { palm: 0.3, stars: hot ? 3.4 : 2.6, lanes: 0.35, gone: 1.5 }[m.st];
        if (m.st === 'stars' || m.st === 'gone') sfx.roar(5);
      }
    } else if (m.st === 'palm') {
      if (r > 2.6) fly(2.2, a);
      if (m.t < 0) {
        if (m.c2 >= (hot ? 5 : 3)) rest(1.7);
        else {
          m.c2++;
          m.t = 0.62;
          const x = P.x + P.vx * 0.3,
            z = P.z + P.vz * 0.3,
            w = rnd(TAU);
          mark(x, z, 1.6, 0.8, () => {
            if (m.hp <= 0) return;
            burst(x, z, 1.6, 96, ROSE);
            for (let i = 0; i < 6; i++) shoot(x, z, w + (i / 6) * TAU, 4.6, 60, { c: ROSE, l: 1.1 });
          });
        }
      }
    } else if (m.st === 'stars') {
      /* two arms of it, turning: walk with them */
      if ((m.fc -= dt) < 0) {
        m.fc = 0.17;
        m.va += 0.23 * (m.n % 8 < 4 ? 1 : -1);
        for (let i = 0; i < (hot ? 3 : 2); i++) shoot(m.x, m.z, m.va + (i / (hot ? 3 : 2)) * TAU, 4.4, 64, { c: [0.7, 1.4, 2], l: 2.4 });
      }
      if (m.t < 0) rest(1.6);
    } else if (m.st === 'lanes') {
      if (m.t < 0) {
        const w = m.c2 % 2 ? TAU / 8 : 0;
        lane(P.x, P.z, w, 0.95);
        lane(P.x, P.z, w + TAU / 4, 0.95);
        m.t = 1.15;
        if (++m.c2 >= (hot ? 3 : 2)) rest(2.2);
      }
    } else if (m.st === 'gone') {
      m.y = Math.min(7, m.y + dt * 14);
      if (!m.c2 && m.t < 0.9) {
        /* it closes a hand round you: one finger is missing */
        m.c2 = 1;
        const w = rnd(TAU),
          [X, Z] = [P.x, P.z];
        for (let i = 1; i < 9; i++) {
          const x = X + Math.sin(w + (i / 9) * TAU) * 2.5,
            z = Z + Math.cos(w + (i / 9) * TAU) * 2.5;
          mark(x, z, 1, 0.95, () => m.hp > 0 && burst(x, z, 1, 82, ROSE));
        }
        mark(X, Z, 1.5, 1.45, () => m.hp > 0 && burst(X, Z, 1.5, 96, ROSE));
      }
      if (m.t < 0) {
        const w = rnd(TAU);
        m.x = clamp(P.x + Math.sin(w) * 5.5, 8, WW - 8);
        m.z = clamp(P.z + Math.cos(w) * 5.5, 8, WW - 8);
        m.st = 'in';
        m.t = 1.6;
        smash(m.x, m.z, 1.6);
        if (hot && mobs.length < 6) for (const s of [-1, 1]) spawn('shade', m.x + s * 2, m.z);
      }
    }
    if (m.st !== 'gone' && m.mv) smash(m.x, m.z, 1);
    if (Math.random() < dt * 30) puff(m.x + rnd(-1.2, 1.2), m.y + rnd(0.2, 2.4), m.z + rnd(-1.2, 1.2), { vy: rnd(0.3, 0.9), l: 1.1, s: rnd(0.06, 0.13), r: 1.6, gg: 0.6, b: 1.1, add: 1, sl: 1 });
    dyn.push([m.x, m.z, 6.5, 0.5, 0.26, 0.42]);
  } else {
    const v = (hot ? 8.4 : 7) + (m.st === 'lunge' ? 5 : 0);
    if (m.st === 'in' && m.t < 1) {
      m.st = 'hunt';
      m.t = 4;
    }
    let q = (m.st === 'circle' ? a + 1.15 : a) - m.va;
    q = Math.atan2(Math.sin(q), Math.cos(q));
    m.va += clamp(q, -1, 1) * dt * (m.st === 'lunge' ? 0.7 : hot ? 2.3 : 1.9);
    m.x = clamp(m.x + Math.sin(m.va) * v * dt, 5, WW - 5);
    m.z = clamp(m.z + Math.cos(m.va) * v * dt, 5, WW - 5);
    m.yaw = m.va;
    m.y = Math.sin(time * 4) * 0.12 + 0.1;
    const ci = Math.floor(m.x),
      cj = Math.floor(m.z);
    if (ci !== m.ci || cj !== m.cj) {
      m.ci = ci;
      m.cj = cj;
      smash(m.x, m.z, 0.9);
      if (m.st !== 'in') shake = Math.max(shake, 0.15);
    }
    if (m.t < 0) {
      m.n++;
      m.st = ['circle', 'lunge', 'hunt'][m.n % 3];
      m.t = [3.2, 1.3, 2.6][m.n % 3];
      if (m.st === 'lunge') {
        sfx.roar(2);
      }
    }
    if (m.st === 'circle') {
      m.fc = (m.fc || 0) - dt;
      if (m.fc < 0) {
        m.fc = hot ? 0.55 : 0.8;
        const x = P.x + P.vx * 0.4 + rnd(-1.4, 1.4),
          z = P.z + P.vz * 0.4 + rnd(-1.4, 1.4);
        mark(x, z, 1.35, 0.9, () => burst(x, z, 1.35, 42, [2.2, 0.7, 0.12]));
      }
    }
    let px = m.x,
      pz = m.z;
    for (const s of m.seg) {
      const X = px - s.x,
        Z = pz - s.z,
        l = Math.hypot(X, Z) || 1,
        w = 0.86;
      if (l > w) {
        s.x += (X / l) * (l - w);
        s.z += (Z / l) * (l - w);
      }
      s.g.position.set(s.x, 0.05 + Math.sin(time * 4 - s.g.scale.x * 20) * 0.1, s.z);
      s.g.rotation.y = Math.atan2(X, Z);
      px = s.x;
      pz = s.z;
      if (!P.dead && Math.hypot(P.x - s.x, P.z - s.z) < 0.8) hurt(34, s.x, s.z);
    }
    dyn.push([m.x, m.z, 6, 1.2, 0.45, 0.1]);
  }
  m.g.position.set(m.x, m.y, m.z);
  m.g.rotation.y = m.yaw;
  if (!P.dead && m.st !== 'in' && r < m.r + 0.25 && m.y < 1.2 && m.y > -0.8) hurt([22, 34, 46, 24, 32, 66][k], m.x, m.z);
}

let endT = 0,
  gloom = 0;
const rootLight = () => {
  const w = awake * 0.4;
  if (deep) return [MID + 0.5, MID + 0.9, 11, 0.6, 0.95, 0.5];
  if (known.dawn) return [MID + 0.5, MID + 0.8, 26, 1.25, 1.12, 0.7];
  return [MID + 0.5, MID + 0.8, 13 + (hearts[0] + hearts[1] + hearts[2]) * 1.5, 0.62 + w, 0.72 + w, 0.36 + w * 0.6];
};
/* ---------- one step of the world ---------- */
const inp = { x: 0, z: 0, use: false, aimed: false, wx: 0, wz: 0, ci: 0, cj: 0, dash: false };
let shake = 0,
  uiDirty = true,
  spawnT = 20,
  growT = 0;
const minable = (i, j) => {
  const t = at(i, j);
  return t && D[t].h < 1e8;
};
function target() {
  const it = bag[sel],
    k = it ? I[it.id] : {},
    dx = Math.sin(P.aim),
    dz = Math.cos(P.aim);
  const near = (i, j, r) => Math.hypot(i + 0.5 - P.x, j + 0.5 - P.z) < r;
  if (k.k === 'block') {
    if (inp.aimed && near(inp.ci, inp.cj, 4.6)) return [inp.ci, inp.cj];
    return [Math.floor(P.x + dx * 1.15), Math.floor(P.z + dz * 1.15)];
  }
  if (k.k === 'can' || k.k === 'keg') {
    if (inp.aimed) return near(inp.ci, inp.cj, k.k === 'keg' ? 6.5 : 4.4) ? [inp.ci, inp.cj] : null;
    const r = k.k === 'keg' ? 3.6 : 1.2;
    if (k.k === 'can') for (let q = 0.6; q < 2.6; q += 0.3) if (lqAt(Math.floor(P.x + dx * q), Math.floor(P.z + dz * q)) === 1) return [Math.floor(P.x + dx * q), Math.floor(P.z + dz * q)];
    return [Math.floor(P.x + dx * r), Math.floor(P.z + dz * r)];
  }
  if (k.k === 'rod') {
    if (line) return [Math.floor(line.x), Math.floor(line.z)];
    if (inp.aimed) return near(inp.ci, inp.cj, REACH) && lqAt(inp.ci, inp.cj) && !at(inp.ci, inp.cj) ? [inp.ci, inp.cj] : null;
    /* no pointer: the furthest open water that way, up to a short throw */
    let w = null;
    for (let r = 0.6; r < 3.6; r += 0.2) {
      const i = Math.floor(P.x + dx * r),
        j = Math.floor(P.z + dz * r);
      if (cube(i, j)) break;
      if (lqAt(i, j) && !at(i, j)) w = [i, j];
    }
    return w;
  }
  if (inp.aimed && near(inp.ci, inp.cj, 2.7) && (minable(inp.ci, inp.cj) || FL[flAt(inp.ci, inp.cj)].made)) return [inp.ci, inp.cj];
  for (let r = 0.35; r < 2; r += 0.08) {
    const i = Math.floor(P.x + dx * r),
      j = Math.floor(P.z + dz * r);
    if (minable(i, j)) return [i, j];
  }
  return null;
}
function canPlace(i, j, k) {
  const t = at(i, j);
  if (k.floor) return D[t].s !== 1 && t !== 32 && flAt(i, j) !== k.floor;
  if (t || lqAt(i, j)) return false;
  const s = D[k.place].s;
  if (RIPE[k.place] && FL[flAt(i, j)].made) return false;
  if ((s === 1 || s === 4 || s === 3) && Math.abs(i + 0.5 - P.x) < 0.76 && Math.abs(j + 0.5 - P.z) < 0.76) return false;
  if (s === 1 || s === 4) for (const m of mobs) if (Math.hypot(m.x - i - 0.5, m.z - j - 0.5) < 0.8) return false;
  return true;
}
function place(i, j, it) {
  const k = I[it.id];
  if (!canPlace(i, j, k)) return false;
  if (k.floor) {
    const q = j * WW + i;
    if (!under[q]) under[q] = [fl[q], lq[q]];
    fl[q] = k.floor;
    lq[q] = 0;
    stage.touch(i, j);
    mapDot(i, j);
  } else {
    setTile(i, j, k.place);
    if (k.place === 19) known.torch2 = 1;
    if (k.place > 77 && k.place < 82) raise(k.place - 78, i, j);
  }
  take(it.id, 1);
  sfx.place();
  chips(i + 0.5, 0.2, j + 0.5, k.floor ? FL[k.floor].c : D[k.place].c, 5, 1.5);
  return true;
}
function liftFloor(i, j) {
  const q = j * WW + i,
    u = under[q],
    f = FL[fl[q]];
  if (u && u[1] && Math.abs(i + 0.5 - P.x) < 0.82 && Math.abs(j + 0.5 - P.z) < 0.82) {
    say('You are standing on that', 'bad');
    return;
  }
  fl[q] = u ? u[0] : BIO[bioAt(i, j)].f;
  lq[q] = u ? u[1] : 0;
  delete under[q];
  drop(f.made, 1, i + 0.5, j + 0.5);
  stage.touch(i, j);
  mapDot(i, j);
  sfx.brk('wood');
}
function useItem(dt) {
  const it = bag[sel],
    k = it ? I[it.id] : {};
  P.cd -= dt;
  const tg = target();
  P.tg = tg;
  const fresh = inp.use && !P.held;
  P.held = inp.use;
  if (k.k === 'rod') return angle(k, tg, fresh, dt);
  if (line) reelIn();
  if (!inp.use || P.dead) {
    P.dig = null;
    return;
  }
  /* a strike held through a dash comes out as something else */
  let burst2 = false;
  if (P.dsh && BURST[k.k]) {
    if (time - P.dsh > 0.5 || time - (P.bst ?? -9) < 0.9) P.dsh = 0;
    else if (P.dt > 0.03) return;
    else if (k.k !== 'bow' || count('arrow')) {
      P.dsh = 0;
      P.cd = 0;
      burst2 = true;
      P.bst = time;
      known.burst = 1;
      hold(0.03);
    }
  }
  const lance = k.k === 'spear';
  if (k.k === 'sword' || lance || !it || (!k.k && k.heal === undefined && !k.life && k.boss === undefined) || (k.k === 'pick' && !tg)) {
    if (P.cd <= 0) {
      /* one, two, and the third with the whole body behind it */
      P.combo = k.k === 'sword' && time - (P.swt || 0) < 0.8 ? ((P.combo || 0) + 1) % 3 : 0;
      P.swt = time;
      if (burst2) P.combo = 0;
      P.whirl = burst2 && k.k === 'sword';
      const big = P.combo === 2 || burst2;
      P.cd = big ? 0.5 : k.k === 'sword' ? 0.36 : 0.44;
      P.sw = 1;
      P.swd = k.k === 'sword' ? 1.18 : lance ? 1.35 : 0.9;
      big ? sfx.heavy() : sfx.swing();
      const R = k.k === 'sword' ? (burst2 ? 2.35 : big ? 2.05 : 1.75) : lance ? (burst2 ? 4.3 : 2.75) : 1.25,
        dm = (k.dmg || 3) * (burst2 ? 1.9 : big ? 1.6 : 1) * (1 + 0.05 * lvl('melee') + fed('dmg'));
      let cut = 0;
      P.swR = R;
      if (burst2)
        for (let n = 0; n < 26; n++) {
          const a = lance ? P.aim + rnd(-0.04, 0.04) : (n / 26) * TAU,
            r = lance ? 0.6 + (n / 26) * (R - 0.5) : R - 0.25;
          puff(P.x + Math.sin(a) * r, 0.6, P.z + Math.cos(a) * r, { vx: Math.sin(a) * (lance ? 3 : 1), vz: Math.cos(a) * (lance ? 3 : 1), l: 0.16 + (n / 26) * 0.16, s: 0.15, r: 2, gg: 1.8, b: 1.3, add: 1 });
        }
      for (const m of [...mobs]) {
        const pr = [[m.x, m.z, m.boss ? m.r : MD[m.k].r]];
        if (m.seg) for (const s of m.seg) pr.push([s.x, s.z, 0.6]);
        for (const [x, z, rr] of pr) {
          const a = Math.atan2(x - P.x, z - P.z),
            d = Math.hypot(x - P.x, z - P.z),
            q = Math.abs(Math.atan2(Math.sin(a - P.aim), Math.cos(a - P.aim)));
          if (d < R + rr && (P.whirl || q < (lance ? (burst2 ? 0.16 : 0.3) + rr * 0.35 : big ? 1.5 : 1.05) || d < 0.5 + rr) && (!m.boss || (m.y < 2.4 && m.y > -1.5))) {
            hurtMob(m, dm, a, lance ? (burst2 ? 13 : 7) : big ? 11 : 6);
            cut = 1;
            if (k.venom) m.ven = Math.max(m.ven || 0, dm * k.venom);
            break;
          }
        }
      }
      if (cut) hold(big ? 0.06 : 0.017);
      if (cut && big) shake = Math.max(shake, 0.22);
      if (cut && k.sip && P.hp < P.mhp) {
        P.hp = Math.min(P.mhp, P.hp + k.sip);
        num(P.x, 1.9, P.z, '+' + k.sip, 'good');
      }
      for (let r = 0.6; r < 1.5; r += 0.4) {
        const i = Math.floor(P.x + Math.sin(P.aim) * r),
          j = Math.floor(P.z + Math.cos(P.aim) * r),
          t = at(i, j);
        if ([34, 35, 40, 45].includes(t)) breakTile(i, j);
      }
      if (k.beam) shoot(P.x, P.z, P.aim, 13, k.dmg * 0.6 * (1 + fed('dmg')), { mine: 1, c: [1.8, 0.7, 1.7], s: 1.4, l: 0.7, pierce: 1 });
    }
    return;
  }
  if (k.k === 'pick') {
    const [i, j] = tg,
      t = at(i, j),
      d = t ? D[t] : { h: 0.3, t: 0, sn: 'wood' },
      q = j * WW + i;
    if (P.cd <= 0) {
      P.cd = 0.27;
      P.sw = 1;
      P.swd = 0.8;
      if (d.t > k.tier) {
        sfx.clink();
        sparks(i + 0.5, 0.9, j + 0.5, [1, 0.9, 0.6], 4, 2);
        if (!P.told || time - P.told > 4) {
          P.told = time;
          say(`${d.n} needs a ${['', '', 'copper', 'iron', 'sunsteel', 'prism'][d.t]} pick`, 'bad');
        }
      } else {
        sfx.dig(d.sn, P.dig && P.dig.q === q ? P.dig.p : 0);
        chips(i + 0.5, d.s === 1 ? 0.8 : 0.3, j + 0.5, d.c || '#a37046', 4, 2);
        if (d.s === 1) listen(i, j);
        /* somebody is at home */
        if (NESTED(t)) brood[q] = Math.min(brood[q] ?? 1, 0.35);
      }
    }
    if (d.t > k.tier) {
      P.dig = null;
      return;
    }
    if (!P.dig || P.dig.q !== q) P.dig = { q, p: 0 };
    P.dig.p += ((dt * k.pow * (1 + 0.05 * lvl('dig') + fed('dig'))) / d.h) * 1.15;
    if (P.dig.p >= 1) {
      P.dig = null;
      if (t) {
        breakTile(i, j);
        upset(i, j, t);
      } else liftFloor(i, j);
    }
    return;
  }
  if (k.k === 'block') {
    if (P.cd <= 0 && tg && place(tg[0], tg[1], it)) {
      P.cd = 0.14;
      P.sw = 1;
      P.swd = 0.6;
    }
    return;
  }
  if (k.k === 'bow') {
    if (P.cd <= 0) {
      if (!count('arrow')) {
        P.cd = 0.8;
        say('Out of arrows', 'bad');
        return;
      }
      P.cd = 0.5;
      take('arrow', 1);
      const fan = burst2 ? new Set() : null;
      P.sw = 1;
      P.swd = 0.2;
      sfx.bow();
      for (const o of burst2 ? [-0.36, -0.18, 0, 0.18, 0.36] : k.twin ? [-0.06, 0.06] : [0]) shoot(P.x + Math.sin(P.aim + (burst2 ? o : o * 8)) * 0.4, P.z + Math.cos(P.aim + (burst2 ? o : o * 8)) * 0.4, P.aim + o, 15, k.dmg * (burst2 ? 0.7 : 1) * (1 + 0.05 * lvl('bow') + fed('dmg') + fed('bow')), {
        mine: 1,
        arrow: 1,
        fan,
        again: 0.45,
        pierce: fed('pierce') > 0,
        how: 'bow',
        c: k.glow ? [1.6, 0.6, 1.6] : null,
        l: 1.2,
      });
    }
    return;
  }
  if (k.k === 'staff') {
    if (P.cd <= 0) {
      P.cd = 0.62;
      P.sw = 1;
      P.swd = 1.5;
      sfx.shot();
      if (burst2) {
        const fan = new Set();
        for (let n = 0; n < 12; n++) {
          const a = P.aim + (n / 12) * TAU;
          shoot(P.x + Math.sin(a) * 0.5, P.z + Math.cos(a) * 0.5, a, 9, k.dmg * 0.7 * (1 + 0.05 * lvl('staff') + fed('dmg') + fed('staff')), { mine: 1, how: 'staff', bolt: 1, c: k.ray, s: 0.8, l: 0.38, pierce: 1, fan, again: 0.2 });
        }
        return;
      }
      for (const o of fed('fan') ? [-0.2, 0, 0.2] : [0])
        shoot(P.x + Math.sin(P.aim) * 0.6, P.z + Math.cos(P.aim) * 0.6, P.aim + o, 10.5, k.dmg * (o ? 0.3 : 1) * (1 + 0.05 * lvl('staff') + fed('dmg') + fed('staff')), {
          mine: 1,
          how: 'staff',
          bolt: 1,
          chain: o ? 0 : k.chain,
          c: k.ray,
          s: o ? 0.8 : 1.1,
          l: 0.95,
          seek: !o && k.seek,
          blast: o ? 0 : k.blast,
        });
    }
    return;
  }
  if (P.cd > 0) return;
  if (it && it.id === 'chart') {
    P.cd = 0.6;
    if (fresh) readChart();
    return;
  }
  if (k.k === 'can') {
    P.cd = 0.4;
    if (!tg) return;
    P.sw = 1;
    P.swd = 1;
    if (lqAt(tg[0], tg[1]) === 1) {
      water = 12;
      sfx.plop();
      splash({ x: tg[0] + 0.5, z: tg[1] + 0.5 }, 8);
    } else if (!water) return say('The can is empty. Dip it in a lake', 'bad');
    else {
      water--;
      sfx.plop();
      for (let b = -1; b <= 1; b++)
        for (let a = -1; a <= 1; a++) {
          const i = tg[0] + a,
            j = tg[1] + b;
          if (cube(i, j) || lqAt(i, j) || FL[flAt(i, j)].made) continue;
          wet.set(j * WW + i, known.perk2 ? 160 : 80);
          for (let n = 0; n < 3; n++) puff(i + rnd(1), rnd(0.3, 0.9), j + rnd(1), { vy: -1, g: -5, l: 0.5, s: 0.06, r: 0.5, gg: 0.85, b: 1 });
        }
      for (const m of [...mobs])
        if (m.k === 'cinder' && m.hp > 0 && Math.hypot(m.x - tg[0] - 0.5, m.z - tg[1] - 0.5) < 2) {
          daze(m, 3, 1);
          sfx.hiss();
          for (let n = 0; n < 16; n++) puff(m.x + rnd(-0.3, 0.3), rnd(0.4, 1.1), m.z + rnd(-0.3, 0.3), { vy: rnd(0.8, 1.8), l: 0.9, s: 0.18, r: 0.8, gg: 0.85, b: 0.9, a: 0.6 });
          hurtMob(m, m.mhp * 0.2, P.aim, 3, '');
        }
      known.watered = 1;
    }
    txt('hn', `Watering can ${water}/12`);
    hnT = 1.6;
    return;
  }
  if (k.k === 'keg') {
    P.cd = 0.7;
    if (!tg) return;
    P.sw = 1;
    P.swd = 1;
    sfx.swing();
    const x = tg[0] + 0.5,
      z = tg[1] + 0.5,
      g = stage.item('keg');
    kegs.push({ m: g, sx: P.x, sz: P.z, x, z, t: 0 });
    take('keg', 1);
    mark(x, z, 2.3, 1.3, () => blast(x, z));
    return;
  }
  P.cd = 0.5;
  if (k.k === 'pet') return call(it.id);
  if (k.k === 'gear') {
    wear(it.id, bag, sel);
    say(`You put on the ${k.n.toLowerCase()}`, 'good');
  } else if (k.fed) eat(it.id);
  else if (k.heal) {
    if (P.hp >= P.mhp) return say('You feel fine');
    quaff(it.id);
  } else if (k.life) {
    if (P.mhp >= 260) return say('You could not feel better');
    P.mhp += k.life;
    P.hp = Math.min(P.mhp, P.hp + 60);
    take(it.id, 1);
    sfx.level();
    sparks(P.x, 0.8, P.z, [1.6, 0.4, 0.7], 24);
    say(`Health is now ${P.mhp}`, 'good');
  } else if (k.boss !== undefined) {
    if (summon(k.boss)) take(it.id, 1);
  }
}
function quaff(id) {
  take(id, 1);
  P.hp = Math.min(P.mhp, P.hp + I[id].heal);
  sfx.drink();
  sparks(P.x, 0.8, P.z, [0.4, 1.4, 0.5], 14);
  num(P.x, 1.9, P.z, '+' + I[id].heal, 'good');
}
function eat(id) {
  const k = I[id];
  quaff(id);
  meals = { id, t: k.last };
  known.ate = 1;
  say(k.last > 300 ? 'You could dig up the moon' : `${k.d.split('. ')[1]}`, 'good');
}

/* ---------- fishing: cast, wait for the dip, then reel while it rests and give line while it pulls ---------- */
const REACH = 4.4;
/* [fish, how hard it pulls, how long the fight is] */
const FISH = { minnow: [0.7, 2.4], glowfin: [0.95, 2], char: [1.05, 2.3], moonray: [1.2, 2.6], eel: [1.35, 2.8], king: [1.6, 4] },
  SHOAL = ['minnow', 'minnow', 'glowfin', 'minnow', 'char', 'moonray', 'eel'],
  WRACK = [
    ['cloth', 1, 3],
    ['wood', 2, 5],
    ['copper', 2, 6],
    ['arrow', 4, 10],
    ['iron', 2, 5],
    ['shard', 1, 3],
  ];
function nibble(lava, i, j, tier) {
  const q = Math.random(),
    luck = lvl('fish') * 0.002,
    b = bioAt(i, j);
  if (q < 0.03 + (tier > 1 ? 0.03 : 0) + luck) return 'king';
  if (lava) return q < 0.8 ? 'eel' : 'ember';
  if (q > 0.86) return pick(WRACK.slice(0, b < 4 ? 4 : 6))[0];
  return q > 0.66 ? 'minnow' : SHOAL[b];
}
function reelIn(why) {
  if (!line) return;
  line.m.removeFromParent();
  line = null;
  P.cd = 0.45;
  if (why) say(why, 'bad');
}
function landed(l) {
  const w = WRACK.find((q) => q[0] === l.id),
    n = w ? Math.round(rnd(w[1], w[2])) : l.id === 'ember' ? 2 : 1,
    first = !known[l.id];
  /* it flies out of the water and comes down at your feet */
  drop(l.id, n, l.x, l.z);
  const d = drops[drops.length - 1];
  d.vx = (P.x - l.x) / 0.62;
  d.vz = (P.z - l.z) / 0.62;
  d.vy = 3.8;
  splash(l, 14);
  sfx.land();
  known.fish = 1;
  xp('fish', FISH[l.id] ? 5 + FISH[l.id][0] * 6 : 3);
  reelIn();
  if (FISH[l.id]) say(first ? `Your first ${I[l.id].n.toLowerCase()}` : `Caught a ${I[l.id].n.toLowerCase()}`, 'good');
  else say('Not a fish, but you can use it');
}
const splash = (l, n) => {
  for (let i = 0; i < n; i++)
    puff(l.x + rnd(-0.2, 0.2), 0, l.z + rnd(-0.2, 0.2), {
      vx: rnd(-1, 1),
      vz: rnd(-1, 1),
      vy: rnd(1, 2.8),
      g: -9,
      l: rnd(0.3, 0.6),
      s: rnd(0.05, 0.11),
      ...(l.lava ? { r: 2, gg: 0.7, b: 0.1, add: 1 } : { r: 0.6, gg: 0.9, b: 1 }),
    });
};
function angle(k, tg, fresh, dt) {
  P.dig = null;
  if (P.dead) return reelIn();
  if (!line) {
    if (!inp.use || P.cd > 0 || !fresh) return;
    P.cd = 0.4;
    if (!tg) return say('Point at open water, not too far off', 'bad');
    const x = tg[0] + 0.5,
      z = tg[1] + 0.5,
      lava = lqAt(tg[0], tg[1]) === 2;
    if (lava && k.tier < 2) return say('That line would burn. It takes an iron rod', 'bad');
    if (!clearLine(P.x, P.z, x, z)) return say('There is a wall in the way', 'bad');
    line = { x, z, sx: P.x, sz: P.z, st: 'fly', t: 0, lava, k, m: stage.float(), y: 1.4 };
    P.sw = 1;
    P.swd = 1;
    sfx.swing();
    return;
  }
  const l = line,
    far = Math.hypot(l.x - P.x, l.z - P.z);
  l.t += dt;
  if (far > REACH + 1.8 || !lqAt(Math.floor(l.x), Math.floor(l.z))) return reelIn('The line came loose');
  if (l.st === 'fly') {
    const q = Math.min(1, l.t / 0.42);
    l.px = lerp(l.sx, l.x, q);
    l.pz = lerp(l.sz, l.z, q);
    l.y = lerp(1.4, -0.1, q) + Math.sin(q * Math.PI) * 1.1;
    if (q >= 1) {
      l.st = 'wait';
      l.t = 0;
      l.w = rnd(1.6, 4.6) * (k.tier > 1 ? 0.75 : 1) * (known.perk0 ? 0.5 : 1);
      l.nib = Math.random() < 0.5 ? l.w * rnd(0.4, 0.7) : 0;
      splash(l, 7);
      sfx.plop();
    }
    return;
  }
  l.px = l.x;
  l.pz = l.z;
  l.y = -0.13 + Math.sin(time * 2.6) * 0.03;
  if (l.st === 'wait') {
    if (l.nib && l.t > l.nib) {
      l.nib = 0;
      l.dip = 0.18;
      splash(l, 2);
      sfx.tick();
    }
    l.dip = Math.max(0, (l.dip || 0) - dt);
    l.y -= l.dip * 0.6;
    if (l.t > l.w) {
      l.st = 'bite';
      l.t = 0;
      l.id = nibble(l.lava, Math.floor(l.x), Math.floor(l.z), k.tier);
      splash(l, 9);
      sfx.bite();
    } else if (fresh) reelIn();
    return;
  }
  if (l.st === 'bite') {
    l.y = -0.36 + Math.sin(time * 40) * 0.03;
    if (fresh) {
      const f = FISH[l.id];
      if (!f) return landed(l);
      Object.assign(l, { st: 'reel', t: 0, p: 0.12, s: 0, pull: 0, turn: rnd(0.7, 1.2) });
      sfx.tick();
    } else if (l.t > (k.tier > 1 ? 1.3 : 1)) {
      say('It got away');
      Object.assign(l, { st: 'wait', t: 0, w: rnd(1.6, 4), nib: 0 });
    }
    return;
  }
  /* the fight: p is how far in it is, s is how near the line is to snapping */
  const [hard, long] = FISH[l.id];
  l.turn -= dt;
  if (l.turn < 0) {
    l.pull = l.pull ? 0 : 1;
    l.turn = l.pull ? rnd(0.55, 0.95) + hard * 0.12 : rnd(0.8, 1.5);
    if (l.pull) {
      splash(l, 6);
      sfx.bite();
    }
  }
  /* a moment to let go before a pull starts to strain */
  l.grace = l.pull ? (l.grace || 0) + dt : 0;
  if (inp.use) {
    if (l.pull) {
      if (l.grace > 0.22) l.s += (dt * hard * 1.7) / (k.tier > 1 ? 1.45 : 1);
    } else {
      l.p += (dt / long) * (1 + 0.03 * lvl('fish'));
      l.s -= dt * 0.25;
      if (time - (l.tk || 0) > 0.11) {
        l.tk = time;
        sfx.tick();
      }
    }
  } else {
    l.s -= dt * 1.1;
    l.p -= dt * (l.pull ? 0.07 : 0.1) * hard;
  }
  l.s = clamp(l.s, 0, 1);
  if (l.pull && Math.random() < dt * 14) splash(l, 1);
  const w = l.pull ? 0.26 : 0.1;
  l.px = l.x + Math.sin(time * (l.pull ? 9 : 3)) * w;
  l.pz = l.z + Math.cos(time * (l.pull ? 7 : 2.4)) * w;
  l.y = l.pull ? -0.3 : -0.18;
  if (l.s >= 1) {
    sfx.snap();
    return reelIn('The line snapped. Let go while it pulls');
  }
  if (l.p <= 0) return reelIn('It slipped the hook');
  if (l.p >= 1) landed(l);
}

/* ---------- blast kegs ---------- */
function blast(x, z) {
  burst(x, z, 2.3, 26, [2.2, 1, 0.3]);
  for (let j = Math.floor(z - 2.3); j <= z + 2.3; j++)
    for (let i = Math.floor(x - 2.3); i <= x + 2.3; i++) {
      const t = at(i, j);
      if (t && Math.hypot(i + 0.5 - x, j + 0.5 - z) < 2.4 && D[t].t < 4 && !KEEP.includes(t)) breakTile(i, j);
    }
  for (const m of [...mobs]) if (m.hp > 0 && Math.hypot(m.x - x, m.z - z) < 2.5 + (m.boss ? m.r : 0)) hurtMob(m, 65, Math.atan2(m.x - x, m.z - z), 9, '');
  for (const k of kegs) if (k.x === x && k.z === z) k.gone = 1;
}

/* ---------- small company ---------- */
function call(id) {
  if (pet === id) {
    pet = null;
    say(`The ${{ pup: 'gloopling', mole: 'mole', mothling: 'mothling' }[id]} goes home`);
  } else {
    pet = id;
    known.pet = 1;
    say(`A ${{ pup: 'gloopling', mole: 'mole', mothling: 'mothling' }[id]} comes along`, 'good');
  }
  sfx.level();
}
const petGone = () => {
  if (petA) petA.a.remove();
  petA = null;
};
function stepPet(dt) {
  if (petA && petA.k !== pet) petGone();
  if (!pet) return;
  if (!petA) petA = { k: pet, a: stage.actor(pet), x: P.x, z: P.z, y: 0, yaw: 0, mob: 1, fly: pet === 'mothling', cd: 0, mv: 0, lost: 0 };
  const p = petA;
  let X = P.x - Math.sin(P.yaw) * 0.9 + Math.cos(P.yaw) * 0.8,
    Z = P.z - Math.cos(P.yaw) * 0.9 - Math.sin(P.yaw) * 0.8,
    stop = 0.5,
    prey = null;
  p.cd -= dt;
  if (p.k === 'mole') {
    let b = 7;
    for (const d of drops) {
      const r = Math.hypot(d.x - P.x, d.z - P.z);
      if (d.t > 0.6 && !d.full && !d.fetch && r < b && r > 1.9) ((b = r), (prey = d));
    }
  } else if (p.k === 'pup') {
    let b = 5;
    for (const m of mobs) {
      const r = Math.hypot(m.x - P.x, m.z - P.z);
      if (m.hp > 0 && r < b && (m.y || 0) < 1.6 && (m.y || 0) > -1) ((b = r), (prey = m));
    }
  }
  if (prey) {
    X = prey.x;
    Z = prey.z;
    stop = p.k === 'mole' ? 0.35 : 0.3 + (prey.boss ? prey.r : MD[prey.k].r);
  }
  const dx = X - p.x,
    dz = Z - p.z,
    r = Math.hypot(dx, dz);
  p.mv = 0;
  if (r > stop) {
    const v = Math.min(prey ? 5.6 : 3 + r * 1.6, 9),
      hit = move(p, (dx / r) * Math.min(r, v * dt), (dz / r) * Math.min(r, v * dt), 0.18);
    p.mv = v;
    p.yaw = angTo(p.yaw, Math.atan2(dx, dz), Math.min(1, dt * 10));
    p.lost = hit ? p.lost + dt : 0;
    /* long arms, for what fell behind a root */
    if (prey && p.k === 'mole' && p.lost > 0.25 && r < 2.2) {
      prey.fetch = 1;
      p.lost = 0;
    }
  } else {
    p.lost = 0;
    if (prey && p.k === 'mole') {
      prey.fetch = 1;
      sfx.tick();
    } else if (prey && p.cd < 0) {
      p.cd = 0.9;
      p.bite = 0.25;
      hurtMob(prey, 6 + 5 * bossDown.reduce((a, b) => a + b, 0), Math.atan2(dx, dz), 3, '');
    }
  }
  p.bite = Math.max(0, (p.bite || 0) - dt);
  /* never left behind for long */
  if (p.lost > 1.2 || Math.hypot(P.x - p.x, P.z - p.z) > 11) {
    p.x = P.x;
    p.z = P.z;
    p.lost = 0;
  }
  p.y = p.fly ? 1.15 + Math.sin(time * 2.4) * 0.12 : 0;
  p.a.group.position.set(p.x, p.y, p.z);
  p.a.group.rotation.y = p.yaw;
  if (p.k === 'mothling') dyn.push([p.x, p.z, 7.5, 0.85, 0.7, 1.05]);
}

/* ---------- a room, and who moves into it ---------- */
const FOLK = [
  {
    n: 'Bram',
    job: 'Fishmonger',
    look: { suit: 5, dye: 5, scarf: 1, hat: 'sou' },
    says: ['Bring me anything that swims.', 'The big ones pull hardest just before they tire.', 'I had a boat once. There was no way to get it down here.'],
    buys: { minnow: 3, glowfin: 6, char: 8, moonray: 11, eel: 14, king: 60, cactus: 1 },
    sells: [['arrow', 20, 6], ['potion', 1, 10], ['torch', 10, 4], ['cloth', 4, 8], ['bloom', 1, 90]],
  },
  {
    n: 'Ilse',
    job: 'Tinker',
    look: { suit: 0, dye: 6, scarf: 2, hat: 'goggles', hand: 'gloves' },
    says: ['Buy the plan once and make it as often as you like.', 'Do not hold the keg. Throw the keg.', 'Everything is a door if you are in a hurry.'],
    buys: { shard: 2, sun: 3, prism: 6, ember: 7, wing: 2 },
    sells: PLAN.map((id, k) => [id, 0, [15, 10, 10, 30, 40, 35][k]]),
  },
  {
    n: 'Fenn',
    job: 'Gardener',
    look: { suit: 6, scarf: 9, hat: 'straw' },
    says: ['Wet ground, a little light, and leave it alone.', 'The mole found me, really.', 'They all like you. I asked.'],
    buys: { turnip: 3, pepper: 5, oats: 2, herb: 1, cap: 1 },
    sells: [['turnip', 1, 5], ['pepper', 1, 8], ['oats', 1, 4], ['seed', 2, 4], ['can', 1, 12], ['pup', 1, 40], ['mole', 1, 80], ['mothling', 1, 120]],
  },
  {
    n: 'Nell',
    job: 'Beast watcher',
    look: { suit: 0, dye: 3, scarf: 4, hat: 'antlers' },
    says: ['They are not angry. They are at home, and you walked in.', 'Watch the feet. The feet always tell you first.', 'I sat under a bat for nine days once. It was a good nine days.'],
    buys: { gel: 1, cloth: 2, wing: 3, cactus: 2, ember: 8, star: 10 },
    sells: [['potion', 3, 26], ['keg', 2, 14], ['spikes', 4, 10], ['lantern', 2, 10], ['feast', 1, 32], ['bloom', 1, 90]],
  },
];
/* the last of them only comes down here once a nest has gone quiet */
const comes = (k) => !folk.some((q) => q.k === k) && (k < 3 || !!known.nests);
/* what makes a room more than a box with a bed in it */
const COSY = [
  ['a rug', (t) => t === 63],
  ['a bookshelf', (t) => t === 62],
  ['a planter', (t) => t === 64],
  ['a fish tank', (t) => t === 65],
  ['a hearth', (t) => t === 66],
  ['a geode', (t) => t > 81 && t < 90],
  ['a skeleton', (t) => t > 77 && t < 82],
];
/* put by for you: what each of them leaves, the better the more hearts beat */
const PUTBY = [
  [[['glowfin', 2], ['stew', 1]], [['char', 2], ['broth', 1]], [['moonray', 2], ['pie', 1]], [['eel', 2], ['feast', 1]]],
  [[['cubar', 5], ['torch', 8]], [['febar', 4], ['keg', 1]], [['subar', 4], ['keg', 2]], [['stbar', 2], ['keg', 3]]],
  [[['herb', 3], ['berry', 4]], [['oats', 4], ['seed', 2]], [['turnip', 4], ['potion', 2]], [['pepper', 5], ['potion', 3]]],
  [[['gel', 6], ['potion', 1]], [['cloth', 6], ['potion', 2]], [['shard', 8], ['potion', 2]], [['ember', 3], ['potion', 3]]],
];
const READY = 420;
/* walk outwards from the bed until walls or a door stop it */
function room(i, j) {
  const seenT = new Set([j * WW + i]),
    q = [[i, j]];
  let open = false,
    doors = 0,
    bare = 0;
  const has2 = {};
  for (let k = 0; k < q.length; k++) {
    if (q.length > 64) {
      open = true;
      break;
    }
    const [x, z] = q[k],
      t = at(x, z);
    has2[t] = (has2[t] || 0) + 1;
    if (!FL[flAt(x, z)].made) bare++;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const X = x + a,
        Z = z + b,
        s = D[at(X, Z)].s,
        n = Z * WW + X;
      if (s === 3) doors++;
      if (s === 1 || s === 3 || seenT.has(n)) continue;
      seenT.add(n);
      q.push([X, Z]);
    }
  }
  const need = [
    ['Walls all the way round', !open],
    ['A door', doors > 0],
    ['Wooden or brick floor on every tile', !open && !bare],
    ['Between 9 and 64 tiles', !open && q.length > 8],
    ['A torch, a lantern or a hearth', !!(has2[19] || has2[31] || has2[42] || has2[66])],
    ['A table and a chair', !!(has2[60] && has2[61])],
    ['One bed only', (has2[53] || 0) < 2],
  ];
  const kinds = Object.keys(has2).map(Number),
    lacks = COSY.filter(([, f]) => !kinds.some(f)).map(([n]) => n);
  return { ok: need.every((n) => n[1]), need, tiles: q, cosy: open ? 0 : Math.min(5, COSY.length - lacks.length), lacks, snug: need.slice(0, 6).every((n) => n[1]) };
}
const dwell = (f) => {
  if (f.rig) stage.leave(f.rig);
  f.rig = null;
};
let roomT = 2,
  /* how homely the room you are standing in is, or -1; how long you have sat there; how long it carries you */
  snug = -1,
  sat = 0,
  rested = 0;
function rest() {
  const i = Math.floor(P.x),
    j = Math.floor(P.z),
    r = !P.dead && !boss && FL[flAt(i, j)].made && !D[at(i, j)].s ? room(i, j) : null;
  snug = r && r.snug ? r.cosy : -1;
  sat = snug < 0 ? 0 : sat + 2;
  if (snug > 2 && sat > 7) {
    if (rested < 60) {
      say('Well rested: you dig and walk faster for a while', 'good');
      sfx.level();
    }
    rested = 120 + snug * 60;
    known.rested = 1;
  }
}
function stepFolk(dt) {
  roomT -= dt;
  if (roomT < 0) {
    roomT = 2;
    rest();
    for (const c of cots) {
      const f = folk.find((q) => q.i === c[0] && q.j === c[1]),
        r = room(c[0], c[1]);
      if (f) {
        f.out = r.ok ? 0 : (f.out || 0) + 2;
        f.cosy = r.cosy;
        if (r.ok) f.g = Math.min(READY, (f.g || 0) + 2 * (0.6 + 0.3 * r.cosy));
        f.tiles = r.ok ? r.tiles.filter(([x, z]) => !D[at(x, z)].s) : f.tiles;
        if (f.out > 40) {
          dwell(f);
          folk = folk.filter((q) => q !== f);
          say(`${FOLK[f.k].n} left. The room is not what it was`, 'bad');
        }
      } else if (r.ok) {
        c[2] = (c[2] || 0) + 2;
        const k = FOLK.findIndex((_, n) => comes(n));
        if (c[2] > 8 && k >= 0) {
          folk.push({ k, i: c[0], j: c[1], x: c[0] + 0.5, z: c[1] + 0.5, tiles: r.tiles.filter(([x, z]) => !D[at(x, z)].s) });
          c[2] = 0;
          known.folk = 1;
          banner(`${FOLK[k].n} moves in`, `A ${FOLK[k].job.toLowerCase()}. Go and say hello`, 4);
          sfx.win();
        }
      } else c[2] = 0;
    }
    for (const f of [...folk])
      if (at(f.i, f.j) !== 53) {
        dwell(f);
        folk = folk.filter((q) => q !== f);
        say(`${FOLK[f.k].n} left. The bed is gone`, 'bad');
      }
  }
  for (const f of folk) {
    if (Math.hypot(f.i - P.x, f.j - P.z) > 26) {
      dwell(f);
      continue;
    }
    const T = f.tiles || [];
    if (!f.rig) {
      f.rig = stage.person(FOLK[f.k].look);
      f.yaw = f.yaw || 0;
      f.t = 0;
      f.mob = 1;
      f.go = null;
      if (!T.some(([x, z]) => Math.floor(f.x) === x && Math.floor(f.z) === z) && T.length) [f.x, f.z] = pick(T).map((v) => v + 0.5);
    }
    f.t -= dt;
    f.mv = 0;
    const near = Math.hypot(P.x - f.x, P.z - f.z) < 2.6;
    if (near) {
      f.yaw = angTo(f.yaw, Math.atan2(P.x - f.x, P.z - f.z), Math.min(1, dt * 7));
      f.go = null;
    } else if (f.go) {
      const dx = f.go[0] - f.x,
        dz = f.go[1] - f.z,
        r = Math.hypot(dx, dz);
      if (r < 0.1 || f.t < 0 || move(f, (dx / r) * 1.3 * dt, (dz / r) * 1.3 * dt, 0.2)) {
        f.go = null;
        f.t = rnd(1, 4);
      } else {
        f.mv = 1.3;
        f.yaw = angTo(f.yaw, Math.atan2(dx, dz), Math.min(1, dt * 8));
      }
    } else if (f.t < 0 && T.length) {
      f.go = pick(T).map((v) => v + 0.5);
      f.t = 6;
    }
    f.rig.root.position.set(f.x, 0, f.z);
    f.rig.root.rotation.y = f.yaw;
  }
}
/* who is standing about there, if anyone */
const whoAt = (x, z, r) => (ev && ev.f ? [...folk, ev.f] : folk).find((f) => f.rig && Math.hypot(f.x - x, f.z - z) < r && Math.hypot(f.x - P.x, f.z - P.z) < 3.2);

/* ---------- the trial in a sunken hall: gates shut, three waves, gates open ---------- */
let trial = null;
function startTrial(i, j) {
  if (trial || boss) return say('One thing at a time', 'bad');
  if (Math.hypot(P.x - i - 0.5, P.z - j - 0.5) > 4) return;
  trial = { i, j, n: 0, t: 1.4, b: bioAt(i, j), due: 0, mobs: [] };
  setTile(i, j + 5, 73);
  sfx.roar(4);
  shake = 0.6;
  hold(0.12);
  banner('The gates shut', 'Three waves. It wants to see what you can do', 3);
}
const inHall = (x, z) => trial && x > trial.i - 6 && x < trial.i + 7 && z > trial.j - 3 && z < trial.j + 5;
function endTrial(won) {
  const { i, j, b } = trial;
  for (const m of mobs) if (trial.mobs.includes(m)) bye(m);
  mobs = mobs.filter((m) => !trial.mobs.includes(m));
  trial = null;
  setTile(i, j + 5, 0);
  if (!won) return;
  setTile(i, j, 75);
  setTile(i, j - 4, 0);
  drop('coin', 8 + b * 3, i + 0.5, j + 1.6);
  sparks(i + 0.5, 1, j - 3.5, [2, 1.3, 0.5], 40, 4);
  shake = 0.5;
  sfx.win();
  banner('The gates open', 'Take what they were guarding', 4);
}
function stepTrial(dt) {
  if (!trial) return;
  const T = trial;
  if (P.dead || Math.hypot(P.x - T.i, P.z - T.j) > 13) return endTrial(false);
  /* nothing slips out through the brick */
  for (const m of T.mobs) {
    m.x = clamp(m.x, T.i - 5.6, T.i + 6.6);
    m.z = clamp(m.z, T.j - 2.6, T.j + 4.6);
    m.seen = 6;
  }
  T.mobs = T.mobs.filter((m) => m.hp > 0);
  if (T.due || T.mobs.length) return;
  if ((T.t -= dt) > 0) return;
  if (T.n > 2) return endTrial(true);
  T.n++;
  T.t = 1.6;
  const n = 2 + T.n + (T.b > 3 ? 1 : 0);
  for (let k = 0; k < n; k++) {
    let x = 0,
      z = 0;
    for (let q = 0; q < 40; q++) {
      x = T.i + rnd(-5, 6);
      z = T.j + rnd(-2, 4);
      if (!D[at(Math.floor(x), Math.floor(z))].s && Math.hypot(x - P.x, z - P.z) > 2.6) break;
    }
    if (D[at(Math.floor(x), Math.floor(z))].s) continue;
    const chief = T.n === 3 && !k;
    T.due++;
    mark(x, z, chief ? 1.2 : 0.7, 0.9 + k * 0.12, () => {
      if (trial !== T) return;
      T.due--;
      const m = spawn(pick(SPAWN[T.b]), x, z);
      sparks(x, 0.4, z, [2, 0.8, 0.4], 14, 2.5);
      if (chief) crown2(m);
      T.mobs.push(m);
    });
  }
  say(T.n === 3 ? 'The last of them, and the biggest' : `Wave ${T.n} of 3`, 'bad');
}
/* one of its kind, only more so */
function crown2(m) {
  m.hp = m.mhp = m.hp * 4;
  m.big = 1;
  m.a.rig.root.scale.multiplyScalar(1.4);
  m.a.rig.mat.color.setRGB(1.7, 0.85, 0.7);
}

/* ---------- what the neighbours want ---------- */
/* [what they say, kind, what, how many, coins, a present, how many of it] */
const ASKS = [
  [
    ['Supper first. Then we can talk business.', 'bring', 'glowfin', 3, 20, 'torch', 10],
    ['Something under the caps keeps cutting my line.', 'slay', 'spore', 6, 25, 'potion', 3],
    ['There is a fish that lives below the ice. I would like to meet three.', 'bring', 'char', 3, 40, 'bloom', 1],
    ['The cold ones stamp on the lake and frighten everything away.', 'slay', 'rime', 6, 45, 'potion', 4],
    ['The blind king. Just once. Just to look at him.', 'bring', 'king', 1, 90, 'bloom', 1],
  ],
  [
    ['I need something that hums. Shards will do.', 'bring', 'shard', 12, 20, 'febar', 6],
    ['Behind cracked brick there is always something good. Go and prove it.', 'vault', '', 1, 35, 'subar', 6],
    ['Shardlings. They follow me home. Make them not.', 'slay', 'shardling', 6, 40, 'potion', 4],
    ['Prism, for the lens. Do not breathe on it.', 'bring', 'prism', 8, 45, 'subar', 8],
    ['The sunken halls lock from the inside. I want to know how. Get through one.', 'hall', '', 1, 90, 'bloom', 1],
  ],
  [
    ['Oats, for the animals. They will not say so but they are hungry.', 'bring', 'oats', 6, 15, 'seed', 4],
    ['Husks walk through my rows without even looking.', 'slay', 'husk', 6, 25, 'cloth', 8],
    ['Ten moon turnips. I will tell you why when it works.', 'bring', 'turnip', 10, 35, 'pepper', 3],
    ['Gloops. A few fewer, please.', 'slay', 'gloop', 12, 30, 'soup', 2],
    ['Peppers, ten, the angry kind. This is the last thing, I promise.', 'bring', 'pepper', 10, 90, 'bloom', 1],
  ],
  [
    ['Each of them has one bad moment. Catch three of them in it.', 'daze', '', 3, 20, 'potion', 3],
    ['There is a nest too near where I walk. Any nest will do.', 'nest', '', 1, 30, 'keg', 3],
    ['Wisps. Pretty, and no manners at all.', 'slay', 'wisp', 5, 40, 'potion', 4],
    ['Ten this time. I want to know it was not luck.', 'daze', '', 10, 45, 'feast', 2],
    ['Three more nests, and then I think we can leave them be.', 'nest', '', 3, 90, 'bloom', 1],
  ],
];
/* what each of them leaves you with when all five are done */
const THANKS = [
  ['Fish find your line twice as fast', 'Bram shows you where they sleep'],
  ['Your pick digs faster, for good', 'Ilse regrinds everything you own'],
  ['Ground stays wet twice as long, and crops give more', 'Fenn tells you the secret. It was patience'],
  ['Creatures see stars half as long again', 'Nell shows you where to look'],
];
const KINDS = { gloop: 'Gloops', husk: 'Husks', bat: 'Bats', spore: 'Spores', scarab: 'Scarabs', rime: 'Rimes', shardling: 'Shardlings', wisp: 'Wisps', cinder: 'Cinders', gnaw: 'Gnaws', shade: 'Shades', thorn: 'Thorns' };
let asks = [];
const newAsks = () => FOLK.map(() => ({ n: 0, on: 0, got: 0 }));
/* after the five, small jobs that never run out */
function askOf(k) {
  const a = asks[k];
  if (a.n < 5) return ASKS[k][a.n];
  const r = rngOf(seed + k * 977 + a.n * 31),
    any = (L) => L[Math.floor(r() * L.length)];
  if (k !== 1 && r() < 0.5) {
    const [m, c] = any(hearts[1] ? [['shardling', 6], ['cinder', 7], ['rime', 5]] : [['gloop', 2], ['husk', 3], ['spore', 4]]),
      n = 5 + Math.floor(r() * 5);
    return ['The usual trouble. You know what to do.', 'slay', m, n, n * c, null, 0];
  }
  const L = Object.entries(FOLK[k].buys).filter(([id, p]) => known[id] && p < 20),
    [id, p] = L.length ? any(L) : Object.entries(FOLK[k].buys)[0],
    n = 5 + Math.floor(r() * 8);
  return ['If you happen to have some. No hurry.', 'bring', id, n, Math.round(n * p * 1.7), null, 0];
}
const askGot = (k) => {
  const [, kind, id, n] = askOf(k);
  return Math.min(n, kind === 'bring' ? count(id) : asks[k].got);
};
const askText = (k) => {
  const [, kind, id, n] = askOf(k),
    what = kind === 'bring' ? I[id].n : kind === 'slay' ? KINDS[id] : kind === 'daze' ? 'Creatures caught out' : kind === 'nest' ? 'Nests dug out' : kind === 'vault' ? 'Old vault opened' : 'Sunken hall finished';
  return `${what} ${askGot(k)}/${n}`;
};
/* something happened that somebody may have asked for */
function asked2(kind, id = '') {
  asks.forEach((a, k) => {
    if (!a.on) return;
    const q = askOf(k);
    if (q[1] !== kind || q[2] !== id || a.got >= q[3]) return;
    a.got++;
    if (a.got === q[3]) {
      say(`${FOLK[k].n} will want to hear about this`, 'good');
      sfx.level();
    }
  });
}
function askClick(k) {
  const a = asks[k],
    q = askOf(k);
  if (!a.on) {
    a.on = 1;
    a.got = 0;
    sfx.ui();
    return 'I will be here.';
  }
  if (askGot(k) < q[3]) return deal ? deal.line : '';
  if (q[1] === 'bring') take(q[2], q[3]);
  for (const [id, n] of [['coin', q[4]], [q[5], q[6]]])
    if (id) {
      const left = give(id, n);
      if (left) drop(id, left, P.x, P.z);
      known[id] = 1;
    }
  a.n++;
  a.on = a.got = 0;
  known.helped = 1;
  sfx.win();
  if (a.n === 5) {
    known['perk' + k] = 1;
    banner(THANKS[k][0], THANKS[k][1], 5);
    return 'I will not forget this.';
  }
  return pick(['You are better at this than you look.', 'Just what I needed.', 'There is always one more thing, though.']);
}
function drawAsk(k) {
  const e = $('ask');
  e.hidden = k < 0;
  if (k < 0) return;
  const a = asks[k],
    [line, , , n, c, id, m] = askOf(k),
    ok = a.on && askGot(k) >= n;
  e.innerHTML = `<div><h3>${a.n < 5 ? `Favour ${a.n + 1} of 5` : 'Small job'}</h3><p>${esc(line)}</p><p class="aw"><b>${esc(a.on ? askText(k) : askText(k).replace(/ \d+\/(\d+)$/, ' x$1'))}</b><span>For</span><img alt="" src="${icon('coin')}"><b>${c}</b>${id ? `<img alt="" src="${icon(id)}"><b>${esc(I[id].n)}${m > 1 ? ' x' + m : ''}</b>` : ''}</p></div><button class="btn${ok || !a.on ? '' : ' sec'}" data-ask="1"${a.on && !ok ? ' disabled' : ''}>${!a.on ? 'I will do it' : ok ? 'Here you are' : 'Not yet'}</button>`;
}

/* ---------- the notebook: what you have met, caught, cooked and walked through ---------- */
const PAGES = [
  ['Creatures', 'Settle ten of each. After forty they feel every blow', { bloom: 1, coin: 60 }],
  ['Guardians', 'Put all six to sleep', { bloom: 1, coin: 100 }],
  ['Waters', 'Land every fish there is', { feast: 2, coin: 60 }],
  ['Kitchen', 'Cook everything once', { bloom: 1, coin: 60 }],
  ['Places', 'Set foot in all nine countries', { potion: 8, coin: 80 }],
  ['Rock', 'Crack every kind of geode and stand up all four skeletons', { bloom: 2, coin: 120 }],
  ['Wonders', 'Wake the one great thing in every country. Nests know the way', { bloom: 2, coin: 150 }],
];
const CALL = ['horn', 'lure', 'drum', 'rattle', 'chime', 'tune'],
  SHOALS = ['minnow', 'glowfin', 'char', 'moonray', 'eel', 'king'],
  DISHES = ['stew', 'broth', 'roast', 'pie', 'skewer', 'bread', 'chili', 'soup', 'feast'],
  LAND = ['soil', 'oldbrick', 'moss', 'sand', 'snow', 'slate', 'basalt', 'pale', 'nightglass'];
let page = 0;
/* every entry: a picture, a name, a line, done or not, known at all or not */
function entries(p) {
  if (p === 0)
    return Object.keys(KINDS).map((k) => {
      const n = known['k_' + k] || 0,
        b = SPAWN.findIndex((l) => l.includes(k));
      return { img: () => stage.creature(k), n: KINDS[k], d: n >= 40 ? `${n} settled. You hit them 10% harder` : n ? `${n} of ${n < 10 ? 10 : 40}` : known['r' + b] ? `Look in ${BIO[b].n}` : 'Somewhere you have not been', ok: n >= 10, met: n > 0, x: known['w_' + k] || n >= 10 ? TRICK[k] : n ? 'It must have a weak moment' : '' };
    });
  if (p === 1) return CALL.map((id, k) => ({ img: () => stage.creature('boss' + k), n: BN[k], d: bossDown[k] > 1 ? 'Asleep, and dreaming well' : bossDown[k] ? 'Asleep' : k === 5 ? 'Something never slept' : `${I[id].n} wakes it`, ok: bossDown[k] > 0, met: bossDown[k] > 0 }));
  if (p === 6)
    return WONDER.map(([n, line, id, m, , gives], k) => {
      const up = !!known['won' + k],
        met = up || known['hint' + k];
      return { img: () => icon('won' + k), n: met ? n : 'Unknown', d: up ? line : met ? `It wants ${m} ${I[id].n}` : `Somewhere in ${BIO[k].n}`, x: up ? gives : '', ok: up, met };
    });
  if (p === 5)
    return [
      ...GEO.map(([n], k) => ({ img: () => icon('geo' + k), n, d: known['geo' + k] ? I['geo' + k].d : `Somewhere in the walls of ${BIO[k].n}`, ok: !!known['geo' + k], met: !!known['geo' + k] })),
      ...BEAST.map((n, k) => {
        const c = [0, 1, 2].filter((q) => known[`bone${k}${q}`]).length,
          up = !!known['beast' + k + 'up'];
        return { img: () => icon('beast' + k), n: I['beast' + k].n, d: up ? ['You dig faster', 'You walk faster', 'You hit harder', 'Armour 6'][k] : c > 2 ? 'All three pieces. Put it together and set it down' : `${c} of 3 pieces. Try the walls of ${BIO[[0, 2, 4, 6][k]].n}`, ok: up, met: c > 0 };
      }),
    ];
  if (p === 4) return LAND.map((id, b) => ({ img: () => icon(id), n: BIO[b].n, d: known['r' + b] ? BIO[b].s : 'Not found yet', ok: !!known['r' + b], met: !!known['r' + b] }));
  return (p === 2 ? SHOALS : DISHES).map((id) => ({ img: () => icon(id), n: I[id].n, d: p === 3 && !known[id] ? 'Not cooked yet' : I[id].d, ok: !!known[id], met: !!known[id] }));
}
const pageDone = (p) => entries(p).every((e) => e.ok);
function drawBook() {
  const E = entries(page),
    [n, how, prize] = PAGES[page],
    k = E.filter((e) => e.ok).length,
    full = k === E.length;
  $('tabs').innerHTML = PAGES.map((q, i) => `<button class="btn${i === page ? '' : ' sec'}" data-p="${i}" aria-pressed="${i === page}">${q[0]}${pageDone(i) && !known['pg' + i] ? ' !' : ''}</button>`).join('');
  $('pgh').innerHTML = `<div><h3>${n} ${k}/${E.length}</h3><p>${how}</p></div>${
    known['pg' + page] ? '<b class="fin">Page finished</b>' : `<button class="btn" id="prz"${full ? '' : ' disabled'} aria-label="Take ${Object.entries(prize).map(([id, m]) => `${m} ${I[id].n}`).join(' and ')}">${Object.entries(prize).map(([id, m]) => `<img alt="" src="${icon(id)}">${m}`).join(' ')}</button>`
  }`;
  $('ents').innerHTML = E.map((e) => `<li class="${e.ok ? 'ok' : ''}${e.met ? '' : ' un'}"><img alt="" src="${e.img()}"><div><b>${e.met || page !== 0 ? esc(e.n) : 'Unknown'}</b><span>${esc(e.d)}</span>${e.x ? `<span class="tk">${esc(e.x)}</span>` : ''}</div></li>`).join('');
}
$('bookp').addEventListener('click', (e) => {
  const t = e.target.closest('[data-p]');
  if (t) {
    page = +t.dataset.p;
    sfx.ui();
    drawBook();
    $('tabs').children[page].focus({ preventScroll: true });
  } else if (e.target.closest('#prz') && pageDone(page) && !known['pg' + page]) {
    known['pg' + page] = 1;
    for (const [id, n] of Object.entries(PAGES[page][2])) {
      const left = give(id, n);
      if (left) drop(id, left, P.x, P.z);
    }
    sfx.win();
    drawBook();
    $('tabs').children[page].focus({ preventScroll: true });
  }
});
/* said once, the moment a page fills up */
function pageTold() {
  for (let p = 0; p < PAGES.length; p++)
    if (!known['pn' + p] && !known['pg' + p] && pageDone(p)) {
      known['pn' + p] = 1;
      say(`${PAGES[p][0]}: a page of your notebook is full`, 'good');
      sfx.level();
    }
}

/* ---------- settings ---------- */
const SET = [
  ['music', 'Music', 4],
  ['sound', 'Sounds', 4],
  ['shake', 'Screen shake', 2],
  ['nums', 'Damage numbers', 1],
];
const setText = (k, v, m) => (m === 1 ? (v ? 'On' : 'Off') : m === 2 ? ['Off', 'Less', 'Full'][v] : v ? `${v * 25}%` : 'Off');
function drawSet() {
  $('sl').innerHTML = SET.map(
    ([k, n, m]) =>
      `<div role="group" aria-label="${n}"><span>${n}</span><button class="btn sec" data-k="${k}" data-v="-1" aria-label="${n}, less"${opt[k] > 0 ? '' : ' disabled'}>-</button><b role="status">${setText(k, opt[k], m)}</b><button class="btn sec" data-k="${k}" data-v="1" aria-label="${n}, more"${opt[k] < m ? '' : ' disabled'}>+</button></div>`,
  ).join('');
}
$('sl').onclick = (e) => {
  const b = e.target.closest('[data-k]');
  if (!b) return;
  const { k, v } = b.dataset,
    m = SET.find((q) => q[0] === k)[2];
  opt[k] = clamp(opt[k] + +v, 0, m);
  saveOpt();
  audio();
  loud();
  sfx.ui();
  if (k === 'shake') shake = 0.7;
  drawSet();
  const q = (d) => $('sl').querySelector(`[data-k=${k}][data-v="${d}"]:not(:disabled)`);
  (q(v) || q(-v)).focus({ preventScroll: true });
};
for (const [id, p] of [['toset', 'set'], ['tobook', 'book']]) $(id).onclick = () => openPanel(p);
for (const b of document.querySelectorAll('.back')) b.onclick = () => openPanel('pause');

/* ---------- things that happen when nobody planned them ---------- */
const ODA = {
  n: 'Oda',
  job: 'Peddler',
  look: { suit: 7, dye: 4, scarf: 3, hat: 'hood' },
  says: ['I never stay. Look quickly.', 'I found it. That is all you need to know.', 'The tunnels move when you are asleep. I like that about them.'],
  buys: { gel: 1, wing: 3, cloth: 2, shard: 3, sun: 4, night: 40 },
  sells: [],
};
let ev = null,
  evT = 300;
const EV = {
  star: ['A star is falling', 'Follow the light before it goes out'],
  oda: ['A bell, not far off', 'Somebody with a very large bag is passing through'],
  gold: ['Something glitters', 'Catch the golden gloop'],
  horde: ['The ground is humming', 'They are coming up. Hold on'],
  dark: ['The dark leans in', 'Lamps burn low for a minute. What hunts now is worth more'],
};
/* somewhere to stand, so far off, that is not a wall or a lake */
function openSpot(a, b) {
  for (let n = 0; n < 300; n++) {
    const w = rnd(TAU),
      r = rnd(a, b),
      i = Math.floor(P.x + Math.sin(w) * r),
      j = Math.floor(P.z + Math.cos(w) * r);
    if (i < 5 || j < 5 || i > WW - 6 || j > WW - 6 || at(i, j) || lqAt(i, j)) continue;
    return [i + 0.5, j + 0.5];
  }
  return null;
}
function startEvent(k) {
  if (ev || boss || trial || P.dead) return false;
  const home = FL[flAt(Math.floor(P.x), Math.floor(P.z))].made || Math.hypot(P.x - MID, P.z - MID) < 16;
  if (k === 'horde' && home) return false;
  const p = k === 'star' ? openSpot(18, 30) : k === 'oda' ? openSpot(5, 9) : k === 'gold' ? openSpot(4, 7) : [P.x, P.z];
  if (!p) return false;
  ev = { k, x: p[0], z: p[1], t: { star: 150, oda: 150, gold: 40, horde: 60, dark: 60 }[k], n: 0, due: 0, mobs: [] };
  if (k === 'oda') {
    const all = [['bloom', 1, 70], ['potion', 3, 18], ['keg', 3, 16], ['sun', 6, 18], ['seed', 3, 5], ['cloth', 6, 9], ['shard', 8, 14], ['feast', 1, 30]];
    if (hearts[1]) all.push(['prism', 5, 28], ['ember', 4, 26]);
    if (known.deep) all.push(['star', 5, 40]);
    const sells = [];
    if (!deep && unspent().length) sells.push(['chart', 1, 25]);
    while (sells.length < 5) sells.push(all.splice(Math.floor(Math.random() * all.length), 1)[0]);
    ev.f = { k: -1, who: { ...ODA, sells }, x: p[0], z: p[1], yaw: 0, mob: 1, rig: stage.person(ODA.look) };
  } else if (k === 'gold') {
    const m = spawn('gloop', ...p);
    m.gold = 1;
    m.hp = m.mhp = 40 + 50 * hearts.reduce((a, b) => a + b, 0);
    m.a.rig.mat.color.setRGB(2.4, 1.7, 0.35);
    m.c = '#ffc83c';
    ev.mobs.push(m);
  }
  banner(EV[k][0], EV[k][1], 4);
  k === 'horde' || k === 'dark' ? sfx.roar(0) : sfx.level();
  return true;
}
function endEvent() {
  if (!ev) return;
  if (ev.f) dwell(ev.f);
  if (deal && ev.f && deal.f === ev.f) deal = null;
  ev = null;
  evT = rnd(260, 440);
}
function stepEvent(dt) {
  if (!ev) {
    if (boss || trial || !known.furnace || line) return;
    if ((evT -= dt) > 0) return;
    evT = 20;
    startEvent(pick(['star', 'star', 'oda', 'oda', 'gold', 'gold', 'horde', 'dark']));
    return;
  }
  const r = Math.hypot(P.x - ev.x, P.z - ev.z);
  ev.t -= dt;
  if (ev.k === 'star') {
    for (let n = 0; n < 2; n++) if (Math.random() < dt * 40) puff(ev.x + rnd(-0.3, 0.3), rnd(0, 5), ev.z + rnd(-0.3, 0.3), { vy: 1.5, l: 1.2, s: rnd(0.08, 0.18), r: 1.2, gg: 1.6, b: 2.2, add: 1, sl: 1 });
    dyn.push([ev.x, ev.z, 7, 0.8, 1.2, 1.8]);
    if (r < 1.5 && !P.dead) {
      const h = hearts.reduce((a, b) => a + b, 0);
      drop('coin', 8 + h * 5, ev.x, ev.z);
      drop(known.deep ? 'star' : h > 1 ? 'prism' : h ? 'sun' : 'febar', 5 + h, ev.x, ev.z);
      drop('potion', 2, ev.x, ev.z);
      if (Math.random() < 0.3) drop('bloom', 1, ev.x, ev.z);
      sparks(ev.x, 0.5, ev.z, [1.2, 1.6, 2.2], 60, 5);
      sfx.win();
      say('Still warm', 'good');
      return endEvent();
    }
  } else if (ev.k === 'oda') {
    const f = ev.f;
    if (r < 3) f.yaw = angTo(f.yaw, Math.atan2(P.x - f.x, P.z - f.z), Math.min(1, dt * 7));
    f.rig.root.position.set(f.x, 0, f.z);
    f.rig.root.rotation.y = f.yaw;
    dyn.push([f.x, f.z, 4.5, 0.8, 0.55, 0.25]);
    if (r > 60) return endEvent();
  } else if (ev.k === 'gold') {
    const m = ev.mobs[0];
    ev.x = m.x;
    ev.z = m.z;
    dyn.push([m.x, m.z, 3.5, 0.9, 0.65, 0.12]);
    if (Math.random() < dt * 14) puff(m.x + rnd(-0.4, 0.4), 0.3 + m.y, m.z + rnd(-0.4, 0.4), { vy: 1, l: 0.6, s: 0.07, r: 2.2, gg: 1.6, b: 0.4, add: 1 });
    if (m.hp <= 0) return endEvent();
    if (ev.t < 0 || r > 26) {
      if (mobs.includes(m)) {
        bye(m);
        mobs = mobs.filter((q) => q !== m);
      }
      say('It got away');
      return endEvent();
    }
  } else if (ev.k === 'horde') {
    ev.mobs = ev.mobs.filter((m) => m.hp > 0 && mobs.includes(m));
    if (!ev.due && !ev.mobs.length) {
      if (ev.n > 2) {
        drop('coin', 12 + 4 * bioAt(Math.floor(P.x), Math.floor(P.z)), P.x + 0.8, P.z);
        drop('potion', 2, P.x - 0.8, P.z);
        banner('Quiet again', 'They leave what they were carrying', 3);
        sfx.win();
        return endEvent();
      }
      ev.n++;
      for (let k = 0; k < 2 + ev.n; k++) {
        const p = openSpot(2.6, 5.5);
        if (!p) continue;
        const E = ev;
        E.due++;
        mark(p[0], p[1], 0.7, 1 + k * 0.15, () => {
          if (ev !== E) return;
          E.due--;
          const m = spawn(pick(SPAWN[bioAt(Math.floor(p[0]), Math.floor(p[1]))]), p[0], p[1]);
          m.seen = 9;
          E.mobs.push(m);
        });
      }
    }
  }
  if (ev && P.dead) return endEvent();
  if (ev && ev.t < 0 && !(deal && deal.f === ev.f)) {
    say({ star: 'The star went out', oda: 'The bell moves on', horde: 'The humming stops', dark: 'The lamps catch again' }[ev.k] || '');
    endEvent();
  }
}
const COMPASS = ['down', 'down and right', 'right', 'up and right', 'up', 'up and left', 'left', 'down and left'];
/* one line under the goal: whatever is going on, or a favour somebody is waiting for */
function chore() {
  if (trial) return `Wave ${Math.max(1, trial.n)} of 3`;
  if (ev && ev.k !== 'horde') {
    const x = ev.x - P.x,
      z = ev.z - P.z,
      s = Math.ceil(ev.t),
      far = Math.round(Math.hypot(x, z)),
      way = COMPASS[Math.round((Math.atan2((x - z) * 0.7071, (x + z) * 0.7071) / TAU) * 8 + 8) % 8];
    return `${{ star: 'Fallen star', oda: 'Peddler', gold: 'Golden gloop', dark: 'The dark' }[ev.k]}${ev.k === 'dark' || far < 3 ? '' : `, ${far} steps ${way}`}, ${Math.floor(s / 60)}:${String(Math.max(0, s % 60)).padStart(2, '0')}`;
  }
  const k = asks.findIndex((a) => a.on);
  return k < 0 ? '' : `${FOLK[k].n}: ${askText(k)}`;
}
/* the chart: open one hall's surroundings on the map */
function readChart() {
  const L = deep ? [] : unspent().filter(([i, j]) => !seen[j * WW + i]);
  if (!L.length) return say(deep ? 'It is a chart of the floor above' : 'You have found every hall there is', 'bad');
  L.sort((a, b) => Math.hypot(a[0] - P.x, a[1] - P.z) - Math.hypot(b[0] - P.x, b[1] - P.z));
  const [i, j] = L[0];
  take('chart', 1);
  for (let b = -16; b < 22; b++)
    for (let a = -13; a < 14; a++) {
      const x = i + a,
        z = j + b;
      if (x > 0 && z > 0 && x < WW && z < WW && Math.hypot(a, (b - 3) * 0.75) < 14) {
        seen[z * WW + x] = 1;
        mapDot(x, z);
      }
    }
  sfx.level();
  openPanel('map');
  say(BIO[bioAt(i, j)].n, 'good');
}

/* ---------- walking between stones ---------- */
const spots = () => [
  deep ? ['The Taproot', MID, MID] : ['The Great Root', MID, MID + 3],
  ...ways.map(([i, j], n) => [`${n + 1}. ${BIO[bioAt(i, j)].n}`, i, j]),
  /* an awake wonder calls you to the ground in front of it */
  ...Object.keys(stands)
    .filter((k) => known['won' + k])
    .map((k) => [WONDER[k][0], stands[k][0], stands[k][1] + 2]),
  ...(deep ? [['Up to the Great Root', MID, MID + 3, 1]] : hearts.every((v) => v) ? [['Down to the Underroot', MID, MID, 1]] : []),
];
/* the nearest place to stand beside a stone, or null if it is walled in */
function beside(i, j) {
  let b = null,
    d = 1e9;
  for (let y = -2; y <= 2; y++)
    for (let x = -2; x <= 2; x++) {
      const X = i + x + 0.5,
        Z = j + y + 0.5,
        q = Math.hypot(x, y - 0.4);
      if (q < d && (x || y) && !hits(X, Z, 0.26, P) && clearLine(X, Z, i + 0.5, j + 0.5)) {
        d = q;
        b = [X, Z];
      }
    }
  return b;
}
function travel(n) {
  const s = spots()[n];
  if (!s) return;
  if (boss || trial) return say('Not while something is awake', 'bad'), closePanel();
  if (s[3]) climb();
  const b = beside(s[1], s[2]) || (s[3] && [MID + 0.5, MID + 4.5]);
  if (!b) return say('That stone is walled in', 'bad'), closePanel();
  closePanel();
  reelIn();
  sparks(P.x, 0.8, P.z, [0.5, 1.6, 1.4], 24, 4);
  [P.x, P.z] = b;
  P.vx = P.vz = P.kx = P.kz = 0;
  P.dt = 0;
  settle();
  known.walked = 1;
  sparks(P.x, 0.8, P.z, [0.5, 1.6, 1.4], 30, 4);
  dyn2.push({ x: P.x, z: P.z, t: 0.6, c: [0.4, 1.4, 1.2] });
  sfx.warp();
}
function interact(i, j) {
  const t = at(i, j),
    f = whoAt(i + 0.5, j + 0.5, 0.9);
  if (f) return (openTrade(f), true);
  if (Math.hypot(i + 0.5 - P.x, j + 0.5 - P.z) > 3.4) return false;
  if (t === 53) return (openTrade(null, i, j), true);
  if (t >= 99) return (offer(i, j), true);
  if (t === 23 || t === 51) {
    breakTile(i, j);
    return true;
  }
  if (t === 74) return (startTrial(i, j), true);
  if (t === 75) return (say('It has seen enough'), true);
  if (t === 73) return (say('Shut fast. Something else has to open it'), true);
  if (t === 48 || t === 70) {
    openPanel('map', true);
    return true;
  }
  if (t === 20 || t === 21 || t === 22 || t === 47) {
    openBag();
    return true;
  }
  if (t === 46) {
    openBox(j * WW + i);
    return true;
  }
  if (t === 25) {
    bed = [i, j, deep];
    P.hp = P.mhp;
    say('You will wake here', 'good');
    sfx.place();
    return true;
  }
  if (t === 32) {
    let any = 0;
    for (let k = 0; k < 3; k++)
      if (!hearts[k] && count('heart' + k)) {
        take('heart' + k, 1);
        hearts[k] = 1;
        any = 1;
        sparks(MID + 0.5 + (k - 1) * 1.15, 1, MID + 2.4, [1, 1.5, 0.6], 40, 4);
        sfx.win();
      }
    if (hearts.every((v) => v) && count('dawn')) {
      take('dawn', 1);
      known.dawn = 1;
      sparks(MID + 0.5, 3.4, MID + 0.5, [2, 1.6, 0.6], 80, 7);
      for (let i = 0; i < 6; i++) dyn2.push({ x: MID + 0.5, z: MID + 1, t: 1.4, c: [2, 1.6, 0.7] });
      shake = 0.5;
      sfx.win();
      banner('Morning, underground', 'The Great Root lights its own lamps', 6);
      endT = 4.5;
      uiDirty = true;
      return true;
    }
    if (!any && (ways.length || hearts.every((v) => v))) openPanel('map', true);
    else if (!any) say(hearts.every((v) => v) ? 'The Great Root is awake' : 'Three hearts are missing: moss, moon and ember');
    else if (hearts.every((v) => v)) banner('The Great Root wakes', 'You kept it alive. Something opens underneath it', 7);
    else banner('A heart beats again', `${hearts.reduce((a, b) => a + b)} of 3`, 3);
    uiDirty = true;
    return true;
  }
  return false;
}
function useNear() {
  const [f, b] = inReach();
  return f ? (openTrade(f), true) : b ? interact(b[0], b[1]) : false;
}
/* it wants something, it always has; bring it and it wakes for good */
function offer(i, j) {
  for (let c = -1; c <= 1; c++)
    for (let a = -1; a <= 1; a++) {
      const t = at(i + a, j + c);
      if (t < WON) continue;
      const k = t % 10,
        [n, line, id, m, , gives, l] = WONDER[k],
        x = i + a + 0.5,
        z = j + c + 0.5;
      if (t >= WON + 10) return openPanel('map', true);
      if (count(id) < m) {
        banner(n, line, 4);
        say(`It wants ${m} ${I[id].n}. You have ${count(id)}`);
        return;
      }
      take(id, m);
      known['won' + k] = 1;
      setTile(i + a, j + c, t + 10);
      for (let q = 0; q < 5; q++) after(q * 0.22, () => (sparks(x, 0.6 + q * 0.5, z, l.map((v) => v * 1.8), 26, 3 + q), dyn2.push({ x, z, t: 0.8, c: l.map((v) => v * 1.5) })));
      hold(0.12);
      shake = Math.max(shake, 0.4);
      sfx.wonder(k);
      xp('dig', 20);
      drop('bloom', 1, x, z + 2);
      drop('coin', 15 + k * 5, x, z + 2);
      banner(n, gives, 5);
      uiDirty = true;
      return;
    }
}
/* somebody to talk to, or the nearest thing that opens */
function inReach() {
  const f = whoAt(P.x, P.z, 2.2);
  if (f) return [f];
  let b = null,
    d = 2.2;
  for (let j = -2; j <= 2; j++)
    for (let i = -2; i <= 2; i++) {
      const a = Math.floor(P.x) + i,
        c = Math.floor(P.z) + j;
      if ([20, 21, 22, 23, 25, 32, 46, 47, 48, 51, 53, 70, 74].includes(at(a, c)) || at(a, c) >= 99) {
        const q = Math.hypot(a + 0.5 - P.x, c + 0.5 - P.z);
        if (q < d) {
          d = q;
          b = [a, c];
        }
      }
    }
  return [null, b];
}
function stations() {
  const s = [1, 0, 0, 0, 0];
  for (let j = -4; j <= 4; j++)
    for (let i = -4; i <= 4; i++) {
      const t = at(Math.floor(P.x) + i, Math.floor(P.z) + j);
      if (t === 20) s[1] = 1;
      if (t === 21) s[2] = 1;
      if (t === 22) s[3] = 1;
      if (t === 47) s[4] = 1;
    }
  return s;
}
function canMake(r, s) {
  return s[r[2]] && Object.entries(r[3]).every(([k, n]) => count(k) >= n);
}
function make(r) {
  if (!canMake(r, stations())) return false;
  for (const [k, n] of Object.entries(r[3])) take(k, n);
  if (I[r[0]].k === 'gear' && better(r[0])) {
    wear(r[0]);
    sfx.craft();
    return true;
  }
  const left = give(r[0], r[1], 1);
  if (left) {
    drop(r[0], left, P.x, P.z);
    say('Your bag is full. It is at your feet', 'bad');
  }
  sfx.craft();
  uiDirty = true;
  return true;
}

function step(dt) {
  if (!Number.isFinite(P.x + P.z + P.vx + P.vz)) {
    P.x = MID + 0.5;
    P.z = MID + 4.5;
    P.vx = P.vz = P.kx = P.kz = 0;
  }
  runT += dt;
  if (rested > 0 && snug < 0) rested -= dt;
  dyn = [];
  if (meals && (meals.t -= dt) <= 0) {
    meals = null;
    say('You could eat again');
  }
  if (P.dead > 0) {
    P.dead -= dt;
    if (P.dead <= 0) wake();
  } else {
    let ix = inp.x,
      iz = inp.z,
      l = Math.hypot(ix, iz);
    if (l > 1) {
      ix /= l;
      iz /= l;
    }
    const sp = 4.5 * (1 + 0.012 * lvl('run') + fed('run'));
    P.dcd = (P.dcd || 0) - dt;
    P.dt = (P.dt || 0) - dt;
    if (inp.dash && P.dcd < 0) {
      P.dcd = fed('dash') ? 0.45 : 0.95;
      P.dt = 0.17;
      P.dsh = time;
      P.inv = Math.max(P.inv || 0, 0.24);
      P.rv = 0;
      const a = l > 0.1 ? Math.atan2(ix, iz) : P.aim;
      P.dx = Math.sin(a) * 14;
      P.dz = Math.cos(a) * 14;
      sfx.dash();
      for (let i = 0; i < 8; i++)
        puff(P.x + rnd(-0.2, 0.2), 0.1, P.z + rnd(-0.2, 0.2), { vy: rnd(1), vx: -P.dx * 0.1, vz: -P.dz * 0.1, l: 0.4, s: 0.16, ...lc() });
    }
    inp.dash = false;
    const k = Math.min(1, dt * 14);
    P.vx += (ix * sp - P.vx) * k;
    P.vz += (iz * sp - P.vz) * k;
    let vx = P.vx,
      vz = P.vz;
    if (P.dt > 0) {
      vx = P.dx;
      vz = P.dz;
    }
    P.kx = (P.kx || 0) * Math.exp(-dt * 9);
    P.kz = (P.kz || 0) * Math.exp(-dt * 9);
    const ox = P.x,
      oz = P.z;
    move(P, (vx + P.kx) * dt, (vz + P.kz) * dt, 0.26);
    const mv = Math.hypot(P.x - ox, P.z - oz);
    if (l > 0.1) xp('run', mv * 0.05);
    P.walk = (P.walk || 0) + mv;
    if (P.walk - (P.stp || 0) > 0.85 && P.dt <= 0) {
      P.stp = P.walk;
      sfx.step(FL[flAt(Math.floor(P.x), Math.floor(P.z))].n);
    }
    if (line) P.aim = Math.atan2(line.x - P.x, line.z - P.z);
    else if (inp.aimed) P.aim = Math.atan2(inp.wx - P.x, inp.wz - P.z);
    else if (inp.ax || inp.az) P.aim = Math.atan2(inp.ax, inp.az);
    else if (l > 0.1) P.aim = Math.atan2(ix, iz);
    P.inv = (P.inv || 0) - dt;
    P.last = (P.last || 0) + dt;
    const home = Math.hypot(P.x - MID, P.z - MID) < 9;
    if (P.last > 5 || home || snug >= 0) P.hp = Math.min(P.mhp, P.hp + dt * (home ? 9 : snug >= 0 ? 5 + snug * 2 : 2.2));
    P.hp = Math.min(P.mhp, P.hp + dt * fed('mend'));
    P.cd = P.cd || 0;
    useItem(dt);
  }
  hero.hit = Math.max(0, hero.hit - dt);
  const lamp = fed('lamp');
  if (!P.dead) dyn.push([P.x, P.z, lamp ? 7.5 : 5.6, ...(lamp ? [0.7, 0.95, 0.88] : [0.74, 0.58, 0.38])]);
  const he = bag[sel] && bag[sel].id;
  if (!P.dead && (he === 'torch' || he === 'lantern' || he === 'glowlamp'))
    dyn.push([P.x + Math.sin(P.aim) * 0.4, P.z + Math.cos(P.aim) * 0.4, 8, ...D[I[he].place].l]);
  dyn.push(rootLight());
  if (endT > 0 && (endT -= dt) <= 0) P.dead > 0 ? (endT = 1) : openPanel('end');
  traps(dt);
  stepRock(dt);
  stepNests(dt);
  stepFolk(dt);
  stepTrial(dt);
  stepEvent(dt);
  if (!P.dead) stepPet(dt);
  for (const k of kegs) {
    k.t += dt;
    const q = Math.min(1, k.t / 0.45);
    k.m.position.set(lerp(k.sx, k.x, q), 0.02 + Math.sin(q * Math.PI) * 1.2, lerp(k.sz, k.z, q));
    k.m.rotation.y = k.t * 7;
    if (Math.random() < dt * 40) puff(k.m.position.x, k.m.position.y + 0.7, k.m.position.z, { vy: 1, l: 0.3, s: 0.07, r: 2, gg: 1.1, b: 0.3, add: 1 });
    if (k.gone) k.m.removeFromParent();
  }
  kegs = kegs.filter((k) => !k.gone);
  for (const m of [...mobs])
    if (m.ven > 0 && m.hp > 0) {
      const q = Math.min(m.ven, dt * Math.max(3, m.mhp * 0.02));
      m.ven -= q;
      m.hp = Math.max(0.01, m.hp - q);
      if (Math.random() < dt * 8) puff(m.x + rnd(-0.2, 0.2), 0.8, m.z, { vy: 0.7, l: 0.5, s: 0.08, r: 1.3, gg: 0.9, b: 0.1, add: 1 });
    }
  for (const m of [...mobs]) if (m.hp > 0) m.boss ? stepBoss(m, dt) : stepMob(m, dt);
  mobs = mobs.filter((m) => {
    if (m.hp <= 0) return false;
    if (!m.boss && Math.hypot(m.x - P.x, m.z - P.z) > 30) {
      bye(m);
      return false;
    }
    return true;
  });
  for (const m of mobs)
    if (m.k === 'wisp') dyn.push([m.x, m.z, 3.5, 0.6, 0.35, 0.9]);
    else if (m.k === 'cinder') dyn.push([m.x, m.z, 3.5, 0.9, 0.32, 0.06]);
    else if (m.k === 'spore') dyn.push([m.x, m.z, 2.5, 0.1, 0.45, 0.45]);
    else if (m.k === 'shade') dyn.push([m.x, m.z, 3.5, 0.3, 0.5, 0.85]);
    else if (m.k === 'thorn') dyn.push([m.x, m.z, 2.6, 0.2, 0.36, 0.5]);
    else if (m.boss && m.boss.night) dyn.push([m.x, m.z, 6, 0.55, 0.3, 1.1]);
    else if (m.boss && m.boss.k === 1) dyn.push([m.x, m.z, 8, 1, 0.5, 1.3]);
  for (const q of marks) {
    q.t -= dt;
    if (q.t <= 0) q.f();
  }
  marks = marks.filter((q) => q.t > 0);
  for (const d of dyn2) {
    d.t -= dt;
    dyn.push([d.x, d.z, 6, d.c[0] * d.t * 4, d.c[1] * d.t * 4, d.c[2] * d.t * 4]);
  }
  dyn2 = dyn2.filter((d) => d.t > 0);
  for (const s of shots) {
    s.l -= dt;
    if (s.seek) {
      /* bend towards whatever is nearest ahead */
      let b = null,
        bd = 5;
      for (const m of mobs) {
        const d = Math.hypot(m.x - s.x, m.z - s.z);
        if (d < bd && m.hp > 0) ((bd = d), (b = m));
      }
      if (b) {
        const w = Math.atan2(b.x - s.x, b.z - s.z),
          v = Math.hypot(s.vx, s.vz);
        let q = w - s.a;
        q = Math.atan2(Math.sin(q), Math.cos(q));
        if (Math.abs(q) < 1.6) {
          s.a += clamp(q, -1, 1) * Math.min(1, dt * 7);
          s.vx = Math.sin(s.a) * v;
          s.vz = Math.cos(s.a) * v;
          s.m.rotation.y = s.a;
        }
      }
    }
    s.x += s.vx * dt;
    s.z += s.vz * dt;
    s.m.position.set(s.x, s.y, s.z);
    if (s.c) {
      s.glow = 1;
      if (Math.random() < dt * 24) puff(s.x, s.y, s.z, { l: 0.35, s: 0.1, r: s.c[0], gg: s.c[1], b: s.c[2], add: 1 });
      if (shots.length < 26) dyn.push([s.x, s.z, 2.6, s.c[0] * 0.35, s.c[1] * 0.35, s.c[2] * 0.35]);
    }
    const i = Math.floor(s.x),
      j = Math.floor(s.z);
    if (cube(i, j)) {
      s.l = 0;
      chips(s.x, 0.6, s.z, D[at(i, j)].c, 4, 2);
      if (s.arrow && s.mine && Math.random() < 0.5) drop('arrow', 1, s.x - s.vx * 0.03, s.z - s.vz * 0.03);
    }
    if (s.mine) {
      for (const m of mobs) {
        if (s.hitS && s.hitS.has(m)) continue;
        let h = Math.hypot(m.x - s.x, m.z - s.z) < (m.boss ? m.r : MD[m.k].r) + 0.22;
        if (!h && m.seg) h = m.seg.some((q) => Math.hypot(q.x - s.x, q.z - s.z) < 0.75);
        if (h && m.hp > 0) {
          if (s.back && m.k === 'wisp') daze(m, 2.4, 1);
          /* many let go at once are for many creatures: the second into the same one does little */
          hurtMob(m, s.dmg * (s.fan && s.fan.has(m) ? s.again : 1), s.a, 4, s.how || 'melee');
          if (s.fan) s.fan.add(m);
          if (s.chain) leap(m, s);
          if (s.pierce) {
            (s.hitS = s.hitS || new Set()).add(m);
          } else {
            s.l = 0;
            s.on = m;
            break;
          }
        }
      }
    } else {
      if (s.both)
        for (const m of [...mobs])
          if (s.l > 0 && !m.boss && m.hp > 0 && Math.hypot(m.x - s.x, m.z - s.z) < MD[m.k].r + 0.15) {
            hurtMob(m, s.dmg, s.a, 4, '');
            s.l = 0;
          }
      /* a swing sends a bolt back where you are looking; a guardian's are too heavy for that */
      if (s.l > 0 && !P.dead && !boss && time - (P.swt || -9) < 0.14) {
        const q = Math.atan2(s.x - P.x, s.z - P.z) - P.aim;
        if (Math.hypot(s.x - P.x, s.z - P.z) < P.swR + 0.2 && Math.cos(q) > 0.2) {
          const v = Math.hypot(s.vx, s.vz) * 1.5;
          Object.assign(s, { mine: 1, back: 1, both: 0, how: 'melee', a: P.aim, vx: Math.sin(P.aim) * v, vz: Math.cos(P.aim) * v, dmg: s.dmg * 1.5, l: 1.1 });
          s.m.rotation.y = s.a;
          sfx.ting();
          sparks(s.x, 0.6, s.z, [2, 1.8, 1.2], 9, 3);
          hold(0.03);
          if (!known.sent) {
            known.sent = 1;
            say('A good swing sends a bolt back', 'good');
          }
          continue;
        }
      }
      if (s.l <= 0 || P.dead || Math.hypot(P.x - s.x, P.z - s.z) >= 0.42) continue;
      if (hurt(s.dmg, s.x - s.vx, s.z - s.vz)) s.l = 0;
    }
  }
  for (const s of shots)
    if (s.blast && s.l <= 0) {
      sparks(s.x, 0.4, s.z, s.c, 22, s.blast * 3);
      dyn2.push({ x: s.x, z: s.z, t: 0.25, c: s.c });
      sfx.boom();
      for (const m of [...mobs]) {
        const d = Math.hypot(m.x - s.x, m.z - s.z);
        if (m.hp > 0 && m !== s.on && d < s.blast + (m.boss ? m.r : 0.3)) hurtMob(m, s.dmg * 0.7, Math.atan2(m.x - s.x, m.z - s.z), 5, 'staff');
      }
    }
  shots = shots.filter((s) => {
    if (s.l > 0) return true;
    s.m.removeFromParent();
    return false;
  });
  const mr = fed('pull') ? 4.8 : 1.9;
  for (const d of drops) {
    d.t += dt;
    d.vy -= 12 * dt;
    d.y += d.vy * dt;
    if (d.y < 0.28) {
      d.y = 0.28;
      d.vy = 0;
      d.vx *= 0.8;
      d.vz *= 0.8;
    }
    const nx = d.x + d.vx * dt,
      nz = d.z + d.vz * dt;
    if (!cube(Math.floor(nx), Math.floor(nz))) {
      d.x = nx;
      d.z = nz;
    }
    const X = P.x - d.x,
      Z = P.z - d.z,
      r = Math.hypot(X, Z);
    if (!P.dead && d.t > 0.35 && (r < mr || d.fetch)) {
      const v = Math.min(1, dt * (4 + Math.max(0, mr - r) * 5));
      d.x += X * v;
      d.z += Z * v;
      if (r < 0.45) {
        const q = give(d.id, d.n);
        if (q < d.n) {
          sfx.pick();
          d.n = q;
          if (!q) d.gone = 1;
        } else if (!d.full) {
          d.full = 1;
          d.fetch = 0;
          say('Your bag is full', 'bad');
        }
      }
    }
    d.m.position.set(d.x, d.y - 0.1 + Math.sin(time * 3 + d.ph) * 0.05, d.z);
    d.m.rotation.y = time * 1.6 + d.ph;
  }
  drops = drops.filter((d) => {
    if (!d.gone && d.t < 400 && Math.hypot(d.x - P.x, d.z - P.z) < 70) return true;
    d.m.removeFromParent();
    return false;
  });
  spawnT -= dt;
  if (spawnT < 0) {
    spawnT = rnd(0.8, 1.7);
    if (ev && ev.k === 'dark') spawnT *= 0.45;
    if (mobs.length < (boss ? 3 : 9) && !P.dead && !trial)
      for (let k = 0; k < 9; k++) {
        const a = rnd(TAU),
          r = rnd(9, 19),
          i = Math.floor(P.x + Math.cos(a) * r),
          j = Math.floor(P.z + Math.sin(a) * r);
        if (
          (at(i, j) && D[at(i, j)].s) ||
          lqAt(i, j) ||
          i < 4 ||
          j < 4 ||
          i > WW - 4 ||
          j > WW - 4 ||
          FL[flAt(i, j)].made ||
          Math.hypot(i - MID, j - MID) < 15 ||
          quiet(i, j) ||
          stage.sees(i + 0.5, j + 0.5, 0.6)
        )
          continue;
        const v = lightAt(i + 0.5, j + 0.5);
        if (v[0] + v[1] + v[2] > 0.5 && bioAt(i, j) !== 6 && bioAt(i, j) !== 2) continue;
        spawn(pick(SPAWN[bioAt(i, j)]), i + 0.5, j + 0.5);
        break;
      }
  }
  growT -= dt;
  if (growT < 0) {
    growT = 0.5;
    for (const [q, t] of wet) {
      const i = q % WW,
        j = Math.floor(q / WW),
        to = RIPE[at(i, j)];
      if (t < 0.5) wet.delete(q);
      else wet.set(q, t - 0.5);
      if (to && Math.random() < 0.5 / 32 && (to !== 36 || Math.hypot(i + 0.5 - P.x, j + 0.5 - P.z) > 1.2)) {
        setTile(i, j, to);
        sparks(i + 0.5, 0.4, j + 0.5, [0.5, 1.4, 0.4], 8, 1.5);
      }
    }
    for (let k = 0; k < 40; k++) {
      const i = Math.floor(P.x + rnd(-25, 25)),
        j = Math.floor(P.z + rnd(-25, 25)),
        t = at(i, j);
      if ((t === 43 || t === 44 || t === 38) && Math.random() < 0.32) {
        if (t === 38 && Math.hypot(i + 0.5 - P.x, j + 0.5 - P.z) < 1.2) continue;
        setTile(i, j, t === 43 ? 30 : t === 44 ? 29 : 36);
      }
    }
  }
  shake = Math.max(0, shake - dt * 1.8);
  if (hearts.every((v) => v)) awake = Math.min(1, awake + dt * 0.25);
}
const lc = () => {
  const v = lightAt(P.x, P.z);
  return { r: v[0] * 0.6, gg: v[1] * 0.5, b: v[2] * 0.45, a: 0.8 };
};

const env = (g, t, a, p, d) => {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(p, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
};
function tone(f, t, a, d, p, type = 'sine', dst = out, wet = true, to) {
  if (!AC) return;
  const o = AC.createOscillator(),
    g = AC.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  env(g, t, a, p, d);
  o.connect(g);
  g.connect(dst);
  if (wet && dst !== mus) g.connect(verb);
  o.start(t);
  o.stop(t + a + d + 0.05);
}
function noise(t, d, p, f, type = 'lowpass', to) {
  if (!AC) return;
  const s = AC.createBufferSource();
  s.buffer = audio.nb;
  const b = AC.createBiquadFilter();
  b.type = type;
  b.frequency.setValueAtTime(f, t);
  if (to) b.frequency.exponentialRampToValueAtTime(to, t + d);
  const g = AC.createGain();
  env(g, t, 0.01, p, d);
  s.connect(b).connect(g);
  g.connect(out);
  g.connect(verb);
  s.start(t, Math.random() * 2, d + 0.1);
}

/* ---------- sounds ---------- */
const now = () => AC.currentTime,
  note = (r, s, i) => r * Math.pow(2, (s[((i % s.length) + s.length) % s.length] + 12 * Math.floor(i / s.length)) / 12);
const plk = {};
function pluck(f, t, v, dst = mus) {
  if (!AC) return;
  const k = Math.round(f);
  let b = plk[k];
  if (!b) {
    const sr = AC.sampleRate,
      n = Math.floor(sr * 1.5);
    b = plk[k] = AC.createBuffer(1, n, sr);
    const d = b.getChannelData(0),
      L = Math.max(2, Math.round(sr / f)),
      q = new Float32Array(L);
    for (let i = 0; i < L; i++) q[i] = (Math.random() * 2 - 1) * 0.8;
    let j = 0,
      l = 0;
    for (let i = 0; i < n; i++) {
      const c = q[j],
        m = (j + 1) % L;
      q[j] = (c + q[m]) * 0.4975;
      d[i] = l = l * 0.45 + c * 0.55;
      j = m;
    }
    for (let i = 0; i < 900; i++) d[n - 1 - i] *= i / 900;
  }
  const s = AC.createBufferSource(),
    g = AC.createGain();
  s.buffer = b;
  g.gain.value = v;
  s.connect(g).connect(dst);
  s.start(t);
}
function thud(t, f, v, d, dst = out) {
  if (!AC) return;
  const o = AC.createOscillator(),
    g = AC.createGain();
  o.frequency.setValueAtTime(f * 1.8, t);
  o.frequency.exponentialRampToValueAtTime(f, t + 0.05);
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(dst);
  o.start(t);
  o.stop(t + d + 0.02);
}
const S0 = {
  ring(k) {
    const t = now(),
      f = note(392, [0, 2, 4, 7, 9], Math.round(k * 9));
    tone(f, t + 0.02, 0.002, 0.3 + k * 0.4, 0.035 + k * 0.05);
    tone(f * 2.76, t + 0.02, 0.002, 0.16 + k * 0.2, 0.012 + k * 0.02);
  },
  geode() {
    const t = now();
    noise(t, 0.2, 0.3, 3200, 'bandpass', 700);
    thud(t, 90, 0.5, 0.2);
    [0, 4, 7, 9, 12, 16, 19].forEach((n, i) => tone(784 * Math.pow(2, n / 12), t + 0.06 + i * 0.05, 0.002, 0.9, 0.04));
  },
  rumble() {
    const t = now();
    for (let i = 0; i < 6; i++) thud(t + i * 0.13 + rnd(0.05), 44 + rnd(22), 0.42, 0.3);
    noise(t, 1.1, 0.26, 260, 'lowpass', 90);
  },
  /* something very large, waking up kindly */
  wonder(k) {
    const t = now(),
      f = 130.8 * Math.pow(2, [0, 2, 4, 7, 9, 5, -3, 0, 4][k] / 12);
    thud(t, f / 2, 0.5, 0.9);
    [1, 1.5, 2, 3, 4, 5, 6].forEach((m, i) => tone(f * m, t + 0.1 + i * 0.14, 0.03, 2.2 - i * 0.12, 0.075 - i * 0.006, i % 2 ? 'triangle' : 'sine'));
  },
  /* a knock on something hollow, and the head still ringing */
  bonk() {
    const t = now();
    thud(t, 210, 0.45, 0.13);
    [1180, 940, 1060].forEach((f, i) => tone(f, t + 0.05 + i * 0.08, 0.003, 0.16, 0.035, 'triangle'));
  },
  ting() {
    const t = now();
    tone(2350, t, 0.001, 0.3, 0.07, 'triangle');
    tone(3520, t, 0.001, 0.22, 0.035);
    noise(t, 0.05, 0.16, 5200, 'bandpass', 2400);
  },
  /* something pushing its way out */
  crawl() {
    const t = now();
    for (let i = 0; i < 4; i++) noise(t + i * 0.09, 0.08, 0.16, 520 + i * 160, 'bandpass', 240);
    thud(t + 0.3, 80, 0.3, 0.16);
  },
  hiss() {
    noise(now(), 0.8, 0.13, 3800, 'bandpass', 1500);
  },
  ore(n) {
    const t = now(),
      f = note(523.25, [0, 2, 4, 7, 9], n);
    tone(f, t, 0.003, 0.3, 0.09, 'triangle');
    tone(f * 2, t + 0.03, 0.003, 0.2, 0.04);
  },
  heavy() {
    const t = now();
    noise(t, 0.22, 0.2, 500, 'bandpass', 2200);
    thud(t + 0.02, 90, 0.2, 0.12);
  },
  /* the pitch climbs as the rock gives */
  dig(s, p = 0) {
    const t = now(),
      k = rnd(0.92, 1.08) * (0.85 + p * 0.5);
    if (s === 'soft') noise(t, 0.1, 0.22, 650 * k);
    else if (s === 'wood') {
      noise(t, 0.05, 0.14, 1500 * k, 'bandpass');
      thud(t, 190 * k, 0.22, 0.09);
    } else {
      noise(t, 0.06, 0.17, 3000 * k, 'bandpass', 1400);
      thud(t, 280 * k, 0.14, 0.07);
    }
  },
  brk(s) {
    const t = now(),
      k = rnd(0.85, 1.15);
    if (s === 'soft') {
      noise(t, 0.22, 0.34, 800 * k, 'lowpass', 200);
      thud(t, 95, 0.28, 0.14);
    } else if (s === 'wood') {
      noise(t, 0.12, 0.22, 1700 * k, 'bandpass', 500);
      thud(t, 150 * k, 0.38, 0.15);
    } else {
      noise(t, 0.24, 0.32, 2600 * k, 'bandpass', 500);
      thud(t, 110 * k, 0.42, 0.17);
    }
  },
  clink() {
    const t = now();
    tone(1900 + rnd(300), t, 0.002, 0.18, 0.07, 'triangle');
    tone(2750, t, 0.002, 0.12, 0.04);
  },
  place() {
    const t = now();
    thud(t, 170 * rnd(0.9, 1.1), 0.34, 0.1);
    noise(t, 0.05, 0.12, 1100);
  },
  step(n) {
    const t = now(),
      k = rnd(0.8, 1.2);
    if (['soil', 'grass', 'sand', 'snow', 'moss'].includes(n)) noise(t, 0.07, 0.05, (n === 'snow' ? 1700 : 700) * k);
    else if (n === 'plank') thud(t, 150 * k, 0.07, 0.06);
    else noise(t, 0.04, 0.045, 2100 * k, 'bandpass');
  },
  swing() {
    noise(now(), 0.14, 0.12, 900, 'bandpass', 2600);
  },
  hit() {
    const t = now();
    thud(t, 140 * rnd(0.9, 1.2), 0.42, 0.11);
    noise(t, 0.07, 0.22, 1900, 'bandpass', 700);
  },
  die() {
    const t = now();
    noise(t, 0.28, 0.24, 1300, 'lowpass', 150);
    tone(330 * rnd(0.8, 1.2), t, 0.004, 0.22, 0.1, 'triangle', out, true, 90);
  },
  hurt() {
    const t = now();
    thud(t, 85, 0.6, 0.2);
    noise(t, 0.14, 0.24, 900);
    tone(240, t, 0.004, 0.2, 0.1, 'sawtooth', out, false, 110);
  },
  faint() {
    const t = now();
    [7, 5, 3, 0].forEach((n, i) => pluck(note(146.83, [0, 2, 3, 5, 7, 8, 10], n), t + i * 0.24, 0.4, out));
  },
  dash() {
    noise(now(), 0.2, 0.14, 500, 'bandpass', 2200);
  },
  pick() {
    const t = now(),
      f = 620 * rnd(0.96, 1.05);
    tone(f, t, 0.002, 0.09, 0.07, 'triangle');
    tone(f * 1.5, t + 0.05, 0.002, 0.12, 0.06, 'triangle');
  },
  boom() {
    const t = now();
    thud(t, 46, 0.8, 0.45);
    noise(t, 0.5, 0.42, 700, 'lowpass', 70);
  },
  roar(k) {
    const t = now(),
      f = [68, 190, 52, 118, 84, 62][k];
    for (const d of [1, 1.02, 1.51])
      tone(f * d, t, 0.12, k === 1 ? 0.9 : 1.3, 0.13, k === 1 ? 'triangle' : 'sawtooth', out, true, f * d * (k === 1 ? 2.2 : 0.55));
    noise(t, 1.2, 0.24, k === 1 ? 2600 : 500, 'bandpass', k === 1 ? 800 : 150);
  },
  shot() {
    const t = now();
    tone(880, t, 0.003, 0.22, 0.05, 'triangle', out, true, 330);
  },
  bow() {
    const t = now();
    pluck(196, t, 0.24, out);
    noise(t + 0.02, 0.12, 0.09, 2400, 'bandpass');
  },
  drink() {
    const t = now();
    for (let i = 0; i < 3; i++) tone(300 + i * 90, t + i * 0.09, 0.01, 0.08, 0.09, 'sine', out, false, 480 + i * 90);
  },
  craft() {
    const t = now();
    thud(t, 240, 0.3, 0.07);
    thud(t + 0.1, 310, 0.3, 0.07);
    tone(1240, t + 0.18, 0.002, 0.35, 0.05, 'triangle');
  },
  chest() {
    const t = now();
    thud(t, 120, 0.35, 0.16);
    [0, 4, 7, 12].forEach((n, i) => tone(523 * Math.pow(2, n / 12), t + 0.08 + i * 0.06, 0.003, 0.4, 0.05, 'triangle'));
  },
  level() {
    const t = now();
    [0, 7, 12].forEach((n, i) => pluck(294 * Math.pow(2, n / 12), t + i * 0.08, 0.35, out));
  },
  win() {
    const t = now();
    [0, 4, 7, 11, 12, 16].forEach((n, i) => {
      tone(294 * Math.pow(2, n / 12), t + i * 0.12, 0.01, 1.8, 0.06, 'triangle');
      pluck(147 * Math.pow(2, n / 12), t + i * 0.12, 0.35, out);
    });
  },
  plop() {
    const t = now();
    tone(300, t, 0.004, 0.12, 0.12, 'sine', out, true, 120);
    noise(t + 0.02, 0.16, 0.1, 1400, 'lowpass', 400);
  },
  bite() {
    const t = now();
    noise(t, 0.2, 0.2, 1800, 'lowpass', 500);
    tone(760, t, 0.003, 0.1, 0.09, 'triangle');
    tone(1010, t + 0.08, 0.003, 0.14, 0.09, 'triangle');
  },
  wear() {
    const t = now();
    noise(t, 0.12, 0.14, 900, 'lowpass', 300);
    tone(880, t + 0.05, 0.002, 0.12, 0.04, 'triangle');
  },
  tick() {
    noise(now(), 0.02, 0.09, 3200, 'bandpass');
  },
  snap() {
    const t = now();
    noise(t, 0.05, 0.3, 3600, 'bandpass', 900);
    pluck(120, t, 0.4, out);
  },
  land() {
    const t = now();
    noise(t, 0.3, 0.24, 1500, 'lowpass', 300);
    [0, 5, 9].forEach((n, i) => tone(587 * Math.pow(2, n / 12), t + 0.06 + i * 0.07, 0.003, 0.3, 0.06, 'triangle'));
  },
  warp() {
    const t = now();
    [0, 7, 12, 19].forEach((n, i) => tone(196 * Math.pow(2, n / 12), t + i * 0.06, 0.08, 0.9, 0.06, 'sine', out, true, 220 * Math.pow(2, n / 12)));
    noise(t, 0.7, 0.1, 500, 'bandpass', 2600);
  },
  ui() {
    tone(520, now(), 0.002, 0.05, 0.045, 'triangle', out, false);
  },
};
const sfx = {};
for (const k in S0)
  sfx[k] = (...a) => {
    if (AC && AC.state === 'running') S0[k](...a);
  };
/* slow plucked music; each country has its own mode and pace */
const MUS = [
  [146.83, [0, 2, 4, 7, 9], 0.62],
  [130.81, [0, 2, 3, 7, 8], 0.74],
  [164.81, [0, 2, 4, 6, 9], 0.7],
  [146.83, [0, 1, 4, 5, 7], 0.52],
  [174.61, [0, 2, 4, 7, 11], 0.86],
  [138.59, [0, 2, 3, 6, 9], 0.66],
  [110, [0, 1, 3, 7, 8], 0.58],
  [123.47, [0, 2, 5, 7, 10], 0.94],
  [103.83, [0, 2, 6, 7, 11], 1.02],
];
let mI = 0;
function music() {
  if (!AC || AC.state !== 'running') return;
  while (nextBar < now() + 0.3) {
    if (nextBar < now() - 1) nextBar = now() + 0.05;
    const t = nextBar,
      m = MUS[Math.max(0, bio)],
      st = boss ? 0.3 : m[2],
      r = m[0];
    if (mI % 16 === 0 && !boss) {
      for (const n of [0, 2, pick([3, 4])]) tone(note(r, m[1], n), t, st * 5, st * 11, 0.055, 'sine', mus);
      tone(r / 2, t, st * 3, st * 12, 0.1, 'triangle', mus);
    }
    if (boss) {
      thud(t, mI % 4 === 0 ? 52 : 84, mI % 4 === 0 ? 0.5 : mI % 2 ? 0.1 : 0.24, 0.16, mus);
      if (mI % 8 === 0) tone(r / 2, t, 0.02, st * 7, 0.13, 'sawtooth', mus);
      if ([0, 3, 6, 10, 13].includes(mI % 16))
        pluck(note(r, m[1], [0, 3, 1, 4, 2][Math.floor(mI / 3) % 5] + (mI % 32 > 15 ? 2 : 0)), t, 0.32);
    } else if (Math.random() < (mI % 4 === 0 ? 0.72 : 0.26))
      pluck(note(r * 2, m[1], Math.floor(rnd(-2, 8))), t + rnd(0.02), rnd(0.1, 0.24));
    mI++;
    nextBar += st;
  }
  const ct = now();
  windN.gain.setTargetAtTime(mode === 'play' ? 0.012 : 0.006, ct, 0.6);
  let hot = 0;
  if (mode === 'play')
    for (let j = -5; j < 6; j += 2) for (let i = -6; i < 7; i += 2) if (lqAt(Math.floor(P.x) + i, Math.floor(P.z) + j) === 2) hot++;
  rumN.gain.setTargetAtTime(0.05 + hot * 0.012, ct, 0.7);
}

/* ---------- words on the screen ---------- */
let mode = 'menu',
  paused = false,
  panel = null,
  bio = 0,
  sayT = 0,
  banT = 0;
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
function say(m, c = '') {
  const e = $('say');
  e.textContent = m;
  e.className = 'on ' + c;
  sayT = 2.6;
}
function banner(a, b, t = 3) {
  $('ban').innerHTML = `<b>${esc(a)}</b><span>${esc(b)}</span>`;
  $('ban').classList.add('on');
  banT = t;
}
const nums = [];
function num(x, y, z, v, c) {
  if (!opt.nums && (!c || c === 'crit')) return;
  if (nums.length > 24) {
    const o = nums.shift();
    o.e.remove();
  }
  const e = document.createElement('i');
  e.textContent = v;
  e.className = c || '';
  $('nums').append(e);
  nums.push({ e, x: x + rnd(-0.25, 0.25), y, z, t: 0 });
}
const feed = new Map();
function got(id, n) {
  const f = feed.get(id);
  known[id] = 1;
  if (f) {
    f.n += n;
    f.t = 2.6;
    f.e.lastChild.textContent = `${f.n} ${I[id].n}`;
    return;
  }
  const e = document.createElement('div');
  e.innerHTML = `<img alt="" src="${icon(id)}"><span>${n} ${esc(I[id].n)}</span>`;
  $('feed').append(e);
  feed.set(id, { e, n, t: 2.6 });
  if (feed.size > 5) {
    const [k, o] = feed.entries().next().value;
    o.e.remove();
    feed.delete(k);
  }
}
let hurtA = 0;
const flash = () => {
  hurtA = 1;
};
let known = {};

/* ---------- map ---------- */
const mapC = document.createElement('canvas');
mapC.width = mapC.height = WW;
const mx = mapC.getContext('2d'),
  mapI = mx.createImageData(WW, WW);
let mapDirty = true;
const colN = new Map(),
  cN = (h) => {
    if (!colN.has(h)) colN.set(h, rgb(h.length < 7 ? '#000000' : h));
    return colN.get(h);
  };
function mapDot(i, j) {
  const q = j * WW + i,
    k = q * 4,
    /* the map does not tell on what is still buried */
    t = BURIED(tl[q]) && !bared(i, j) ? BIO[bioAt(i, j)].w : tl[q];
  if (!seen[q]) {
    mapI.data[k + 3] = 0;
    return;
  }
  const c = t && t !== 35 && t !== 40 ? cN(D[t].mc || D[t].c) : lq[q] ? (lq[q] === 2 ? [255, 96, 24] : [54, 120, 190]) : cN(FL[fl[q]].c),
    m = D[t].s === 1 ? 0.92 : t ? 1.1 : lq[q] ? 1 : 0.62;
  mapI.data[k] = Math.min(255, c[0] * m);
  mapI.data[k + 1] = Math.min(255, c[1] * m);
  mapI.data[k + 2] = Math.min(255, c[2] * m);
  mapI.data[k + 3] = 255;
  mapDirty = true;
}
/* where they stand on this floor */
let stands = {};
const mapAll = () => {
  stands = {};
  for (let q = 0; q < N; q++) if (tl[q] >= WON) stands[tl[q] % 10] = [q % WW, Math.floor(q / WW)];
  for (let j = 0; j < WW; j++) for (let i = 0; i < WW; i++) mapDot(i, j);
  mapDirty = true;
};
function reveal() {
  const x = Math.floor(P.x),
    z = Math.floor(P.z);
  for (let j = -12; j <= 12; j++)
    for (let i = -12; i <= 12; i++) {
      const a = x + i,
        b = z + j;
      if (i * i + j * j > 150 || a < 0 || b < 0 || a >= WW || b >= WW || seen[b * WW + a]) continue;
      const v = lightAt(a + 0.5, b + 0.5);
      if (v[0] + v[1] + v[2] > 0.16 || i * i + j * j < 14) {
        seen[b * WW + a] = 1;
        mapDot(a, b);
      }
    }
}
/* both maps are turned an eighth, so up on the map is up on the screen */
function paintMap(x, n, cx, cz, k, s) {
  if (mapDirty) {
    mx.putImageData(mapI, 0, 0);
    mapDirty = false;
  }
  x.imageSmoothingEnabled = false;
  x.fillStyle = '#0d090a';
  x.fillRect(0, 0, n, n);
  x.save();
  x.translate(n / 2, n / 2);
  x.rotate(Math.PI / 4);
  x.drawImage(mapC, -cx * k, -cz * k, WW * k, WW * k);
  x.restore();
  const dot = (i, j, c, r) => {
    const a = (i - cx) * k,
      b = (j - cz) * k,
      X = n / 2 + (a - b) * 0.7071,
      Y = n / 2 + (a + b) * 0.7071;
    x.fillStyle = '#120c0a';
    x.fillRect(Math.round(X - r - 1.5), Math.round(Y - r - 1.5), 2 * r + 3, 2 * r + 3);
    x.fillStyle = c;
    x.fillRect(Math.round(X - r), Math.round(Y - r), 2 * r, 2 * r);
  };
  dot(MID + 0.5, MID + 0.5, '#a9f060', s);
  for (const [d, i, j] of calmed()) if (d === deep) dot(i + 0.5, j + 0.5, '#6f8f7a', s - 1);
  if (bed && (bed[2] || 0) === deep) dot(bed[0] + 0.5, bed[1] + 0.5, '#ff7a7a', s);
  if (boss) dot(boss.m.x, boss.m.z, '#ff5030', s + 1);
  for (const [i, j] of ways) dot(i + 0.5, j + 0.5, '#7cf0d8', s);
  /* off the edge of the small map these wait at the rim */
  const rim = (i, j, c, r) => {
    const a = i - cx,
      b = j - cz,
      q = Math.min(1, (n * 0.44) / (k * (Math.max(Math.abs(a - b), Math.abs(a + b)) * 0.7071 || 1)));
    dot(cx + a * q, cz + b * q, c, r);
  };
  /* the ones a nest has told you about, or that you have walked past */
  for (const b in stands) {
    const [i, j] = stands[b];
    if (known['won' + b]) dot(i + 0.5, j + 0.5, '#ffd8ff', s);
    else if (known['hint' + b] || seen[j * WW + i]) rim(i + 0.5, j + 0.5, '#d890ff', s);
  }
  if (goalAt) rim(goalAt[0], goalAt[1], '#a9f060', s);
  if (ev && ev.k !== 'horde' && ev.k !== 'dark') rim(ev.x, ev.z, '#ffe08a', s + 1);
  dot(P.x, P.z, '#ffffff', s);
}
function drawMini() {
  const c = $('mini');
  paintMap(c.getContext('2d'), c.width, P.x, P.z, 5, 4);
}
function drawMap() {
  const c = $('mapc'),
    b = c.getBoundingClientRect(),
    n = Math.max(300, Math.round(Math.min(b.width, b.height) * Math.min(2, devicePixelRatio || 1)));
  c.width = c.height = n;
  let a = 1e9,
    b2 = -1e9,
    c0 = 1e9,
    d = -1e9;
  const see = (i, j) => {
    a = Math.min(a, i - j);
    b2 = Math.max(b2, i - j);
    c0 = Math.min(c0, i + j);
    d = Math.max(d, i + j);
  };
  see(MID - 4, MID - 4);
  see(MID + 4, MID + 4);
  see(MID - 4, MID + 4);
  see(MID + 4, MID - 4);
  for (const [i, j] of ways) see(i, j);
  for (let j = 0; j < WW; j += 2) for (let i = 0; i < WW; i += 2) if (seen[j * WW + i]) see(i, j);
  const w = Math.max(80, b2 - a + 10, d - c0 + 10) * 0.7071,
    u = (a + b2) / 2,
    v = (c0 + d) / 2;
  drawMap.at = [(u + v) / 2, (v - u) / 2, 1 / w];
  paintMap(c.getContext('2d'), n, ...drawMap.at.slice(0, 2), n / w, Math.max(4, n / 110));
}

/* ---------- what to do next ---------- */
const made1 = (id) => !!known[id],
  near2 = (t) => {
    const s = stations();
    return s[t];
  };
const GOALS = [
  ['Chop a root knot for wood', '{dig}', () => known.wood || known.plank, () => 36],
  ['Make planks, then a workbench', '{bag}', () => made1('bench')],
  ['Set the workbench down', '{put}', () => near2(1) || known.furnace],
  ['Make torches and light the way', 'Things that bite come out of the dark', () => known.torch2],
  ['Mine 16 stone and make a furnace', 'Grey rock. The furnace needs torches too', () => made1('furnace'), () => count('stone') < 16 && 3],
  ['Smelt copper into bars', 'Stand by the furnace and open the bag', () => made1('cubar'), () => count('copper') < 3 && 11],
  ['Make a copper pick and sword', 'Six bars each, at the workbench', () => made1('pick2') && (made1('sword2') || made1('sword3'))],
  ['Dash, then strike', 'Hold the strike through the dash. Every weapon has its own', () => known.burst || made1('pick3') || bossDown[0]],
  ['Dig where the rock rings', 'Sparks fly towards what it is hiding', () => known.geode || known.bones || made1('pick3') || bossDown[0]],
  ['Dig out a nest', 'Red on the map. Everything round it goes quiet for good', () => known.nests || made1('pick3') || bossDown[0]],
  ['Make a rod, then cook what you catch', 'Lakes in the hollow. A pot needs copper bars', () => known.ate || bossDown[0]],
  ['Make a mossy horn', 'Gloop, sunherb and copper', () => made1('horn') || bossDown[0]],
  ['Blow it and put Old Mossback to sleep', 'Wear mail, carry tonics, dash through the charge', () => bossDown[0]],
  ['Set the Mossheart by the Great Root', 'The green square on your map', () => hearts[0], () => 'root'],
  ['Set a waystone somewhere far off', 'It takes you back to the Great Root. Glowcaps grow in the moss', () => known.way || made1('pick3')],
  ['Make a guest bed and build a room round it', 'Open the bed to see what the room still needs', () => known.folk || made1('pick4')],
  ['Put three homely things in one room, then sit down', 'A rug, a shelf, a planter, a tank, a hearth, a geode', () => known.rested || made1('pick4')],
  ['Find three things of one set', 'Look for the set name when you pick a thing in the bag', () => SETS.some((s) => s[3].filter((id) => own[id]).length > 2) || made1('pick4')],
  ['Make an anvil and an iron pick', 'Iron hides in the ring past the hollow', () => made1('pick3'), () => 12],
  ['Find sunstone under the ice', 'Make a sunsteel pick', () => made1('pick4'), () => 13],
  ['Shake a pod rattle in the buried sands', 'Cactus, cloth and copper. What comes up wears a good band', () => bossDown[3] || made1('pick4')],
  ['Make a moth lure and wake the Prism Moth', 'It answers only in the violet deep', () => bossDown[1]],
  ['Set the Moonheart by the Great Root', '', () => hearts[1], () => 'root'],
  ['Mine prism for the last pick', 'The pink stone in violet slate', () => made1('pick5'), () => 14],
  ['Make an ember drum and beat it in the basalt', 'Ember ore burns at the rim of the world', () => bossDown[2]],
  ['Set the Emberheart by the Great Root', '', () => hearts[2], () => 'root'],
  ['Open an old vault', 'Cracked brick with light behind it. Mind the floor', () => known.vault],
  ['Get through a sunken hall', 'Blue brick no pick can cut. A peddler may sell you a chart', () => known.hall],
  ['Ring an ice chime in the frostvault', 'The warden still keeps the door', () => bossDown[4]],
  ['Shake a pod rattle in the buried sands', 'One more of them is still down there', () => bossDown[3]],
  ['Go down below the Great Root', 'Touch it and choose the Underroot. Wear your best', () => known.deep],
  ['Mine fallen stars in the nightglass', 'Dark glass with blue light in it. Smelt them with sunsteel', () => made1('stbar'), () => 69],
  ['Wake a guardian again and win its nightheart', 'They dream badly now, and hit harder', () => known.night],
  ['Settle all five nightmares', 'Each one leaves a nightheart', () => bossDown.slice(0, 5).every((v) => v > 1)],
  ['Make a music box from three nighthearts', 'Something under all this never slept. At the anvil', () => made1('tune') || bossDown[5]],
  ['Play it far out in the Underroot', 'Bring feasts and tonics. Watch the hands', () => bossDown[5]],
  ['Bring the Dawn seed to the Great Root', 'Up the Taproot, and home', () => known.dawn, () => 'root'],
  ['Everything sleeps soundly', 'It is all yours. Build something', () => false],
];
/* the nearest thing the goal is about, if it has been seen; the root is always known */
let goalAt = null;
function seek(f) {
  const w = f && f();
  if (!w || boss || trial) return null;
  if (w === 'root') return deep ? null : [MID + 0.5, MID + 0.5, 3.4];
  const x = Math.floor(P.x),
    z = Math.floor(P.z);
  let b = null,
    d = 18;
  for (let j = Math.max(1, z - 18); j < Math.min(WW - 1, z + 19); j++)
    for (let i = Math.max(1, x - 18); i < Math.min(WW - 1, x + 19); i++) {
      if (tl[j * WW + i] !== w || !seen[j * WW + i]) continue;
      const q = Math.hypot(i + 0.5 - P.x, j + 0.5 - P.z);
      if (q < d) {
        d = q;
        b = [i + 0.5, j + 0.5, 1.7];
      }
    }
  return b;
}
/* the first few goals say which button, for a mouse, a finger or a gamepad */
const HOW = {
  dig: ['Hold the left mouse button on a brown stump', 'Push the right stick towards a brown stump', 'Aim with the right stick, hold the right trigger'],
  bag: ['Press Tab to open the bag and make things', 'Tap the bag at the top right to make things', 'Press Y to open the bag and make things'],
  put: ['Press its number in the bar, then click the floor', 'Tap it in the bar, then push the right stick', 'Bumpers pick it, the right trigger sets it down'],
};
function goals() {
  let g = goal;
  while (g < GOALS.length - 1 && GOALS[g][2]()) g++;
  if (g !== goal) {
    goal = g;
    sfx.level();
  }
  const [a, b] = GOALS[goal];
  txt('ga', a);
  txt('gb', b.replace(/^\{(\w+)\}$/, (_, k) => HOW[k][isT ? 1 : padOn.v ? 2 : 0]));
  txt('gq', chore());
  goalAt = seek(GOALS[goal][3]);
  pageTold();
}

/* ---------- the bar, the bag and making things ---------- */
const txt = (id, v) => {
  const e = $(id);
  if (e.textContent !== v) e.textContent = v;
};
let tip = '',
  grab = -1,
  rec = null,
  box = null;
const BN2 = 24,
  cell = (i) => (i < 100 ? [bag, i] : [box, i - 100]),
  at2 = (i) => {
    const [a, k] = cell(i);
    return a && a[k];
  };
function openBox(q) {
  box = boxes[q] = boxes[q] || new Array(BN2).fill(null);
  sfx.chest();
  openPanel('bag');
  $('bagp').querySelector('.bagside').scrollIntoView({ block: 'nearest' });
}
const slotH = (b, i) =>
  `<button class="sl${i === sel && i < 8 ? ' on' : ''}${i === grab ? ' gr' : ''}" data-i="${i}" aria-label="${b ? esc(I[b.id].n) + (b.n > 1 ? ' ' + b.n : '') : 'Empty'}"${b ? ` title="${esc(I[b.id].n)}"` : ''}>${b ? `<img alt="" src="${icon(b.id)}">${b.n > 1 ? `<b>${b.n}</b>` : ''}` : ''}${i < 8 && !coarse ? `<u>${i + 1}</u>` : ''}</button>`;
function drawBar() {
  $('bar').innerHTML = bag.slice(0, 8).map(slotH).join('');
}
function select(i) {
  sel = (i + 8) % 8;
  P.dig = null;
  uiDirty = true;
  const b = bag[sel];
  if (b) txt('hn', b.id === 'can' ? `Watering can ${water}/12` : I[b.id].n);
  else txt('hn', '');
  hnT = 1.6;
}
let hnT = 0;
const recId = (r) => REC.indexOf(r);
function recs() {
  const s = stations();
  return REC.filter(
    (r) => !(I[r[0]].k === 'gear' && has(r[0])) && (!PLAN.includes(r[0]) || known['plan_' + r[0]]) && Object.keys(r[3]).every((k) => known[k] || (k === 'plank' && known.wood)),
  )
    .map((r) => ({ r, ok: canMake(r, s), st: s[r[2]] }))
    .sort((a, b) => b.ok - a.ok || b.st - a.st)
    .filter((q, i, L) => L.findIndex((p) => p.r[0] === q.r[0]) === i);
}
function drawBag() {
  if (panel !== 'bag') return;
  $('slots').innerHTML = bag.map(slotH).join('');
  $('mkp').hidden = !!box;
  $('bxp').hidden = !box;
  if (box) $('bxs').innerHTML = box.map((b, i) => slotH(b, i + 100)).join('');
  const L = recs();
  if (!rec || !L.some((q) => q.r === rec)) rec = L[0] && L[0].r;
  $('recs').innerHTML =
    L.map(
      (q) =>
        `<button class="sl rc${q.ok ? '' : ' no'}${q.r === rec ? ' on' : ''}" data-r="${recId(q.r)}" title="${esc(I[q.r[0]].n)}" aria-label="${esc(I[q.r[0]].n)}${q.ok ? '' : ', not yet'}"><img alt="" src="${icon(q.r[0])}">${q.r[1] > 1 ? `<b>${q.r[1]}</b>` : ''}</button>`,
    ).join('') || '<p>Pick up some wood first.</p>';
  const s = stations();
  if (rec) {
    const it = I[rec[0]],
      ok = canMake(rec, s);
    $('det').innerHTML =
      `<img alt="" src="${icon(rec[0])}"><div><h3>${esc(it.n)}${rec[1] > 1 ? ` <small>makes ${rec[1]}</small>` : ''}</h3><p>${esc(it.d || (it.k === 'block' ? 'Can be placed' : 'Used to make other things'))}</p></div><ul>${Object.entries(
        rec[3],
      )
        .map(
          ([k, n]) => `<li class="${count(k) >= n ? '' : 'no'}"><img alt="" src="${icon(k)}">${esc(I[k].n)} <b>${count(k)}/${n}</b></li>`,
        )
        .join(
          '',
        )}${rec[2] ? `<li class="${s[rec[2]] ? '' : 'no'}">${s[rec[2]] ? '' : 'Stand by the '}${STN[rec[2]]}</li>` : ''}</ul><div class="row"><button class="btn" id="mk"${ok ? '' : ' disabled'}>Make</button>${it.k === 'gear' || it.max === 1 ? '' : `<button class="btn sec" id="mk5"${ok ? '' : ' disabled'}>Make 5</button>`}</div>`;
    $('mk').onclick = () => craft(1);
    if ($('mk5')) $('mk5').onclick = () => craft(5);
  } else $('det').innerHTML = '';
  const gb = grab >= 0 && at2(grab),
    fits = gb && I[gb.id].k === 'gear' ? partOf(gb.id) : null;
  for (const w in WEAR) {
    const id = wornOn(w);
    $('w-' + w).innerHTML =
      `<button class="sl${fits === w ? ' gr' : ''}" data-w="${w}" aria-label="${PLACE[w]}: ${id ? `${esc(I[id].n)}, take off` : 'nothing'}"${id ? ` title="${esc(I[id].n)}. ${esc(I[id].d)}"` : ''}>${id ? `<img alt="" src="${icon(id)}">` : `<em>${PLACE[w]}</em>`}</button>`;
  }
  const face = stage.portrait(look());
  if ($('me').src !== face) $('me').src = face;
  const S = (n, v) => `<dt>${n}</dt><dd>${v}</dd>`;
  $('skl').innerHTML =
    S('Health', `${Math.ceil(P.hp)}/${P.mhp}`) +
    S('Armour', P.arm + fed('arm')) +
    Object.entries(SKILL)
      .map(([k, n]) => S(n, lvl(k)))
      .join('');
  $('sets').innerHTML = SETS.map(([n, w, , L]) => [n, w, L.filter((id) => own[id]).length])
    .filter((q) => q[2])
    .map(([n, w, k]) => `<p class="${k > 2 ? 'on' : ''}"><b>${n} ${Math.min(3, k)}/3</b> ${w}</p>`)
    .join('');
  $('dye').innerHTML = ['Clothes', 'Scarf']
    .map(
      (n, r) =>
        `<span>${n}</span>${DYE.map(([t, m], k) =>
          !m || known[m] ? `<button class="${dyed[r] === k ? 'on' : ''}" data-d="${r}${k}" style="--c:${k ? SWATCH[k] : r ? '#2f9c96' : ['#e0682a', '#b08650', '#4f8648', '#40489c'][suitNo() > 7 ? 0 : Math.max(0, suitNo() - 4)]}" aria-pressed="${dyed[r] === k}" aria-label="${n}: ${t}" title="${t}${m ? `, 1 ${I[m].n.toLowerCase()}` : ''}"></button>` : '',
        ).join('')}`,
    )
    .map((h) => `<div>${h}</div>`)
    .join('');
  const b = grab >= 0 && at2(grab);
  $('wearb').hidden = !fits;
  $('inf').textContent = tip
    ? tip
    : b
    ? `${I[b.id].n}. ${I[b.id].d || 'Pick a slot to move it to'}`
    : coarse
      ? 'Tap a thing, then a slot to move it'
      : `Click a thing, then a slot to move it. ${box ? 'Shift-click sends it across' : 'Shift-click sends it to the other half'}`;
  tip = '';
  $('dropb').hidden = !b;
}
const SWATCH = ['', '#c23a34', '#e8b02e', '#5c9a44', '#2f9c96', '#4f8fd0', '#7c54c4', '#e07aa8', '#4c4858', '#e8dcc0'];
$('dye').onclick = (e) => {
  const b = e.target.closest('[data-d]');
  if (!b) return;
  const r = +b.dataset.d[0],
    k = +b.dataset.d[1],
    m = DYE[k][1];
  if (dyed[r] === k) return;
  if (m && !count(m)) tip = `That colour takes 1 ${I[m].n.toLowerCase()}`;
  else {
    if (m) take(m, 1);
    dyed[r] = k;
    known.dyed = 1;
    sfx.wear();
  }
  uiDirty = true;
  drawBag();
  const q = $('dye').querySelector(`[data-d="${r}${k}"]`);
  if (q) q.focus({ preventScroll: true });
};
function craft(n) {
  const id = rec[0];
  let k = 0;
  while (k < n && make(rec)) k++;
  if (k) {
    known[id] = 1;
    promote(id);
    uiDirty = true;
    num(P.x, 1.9, P.z, '+' + rec[1] * k, 'good');
  }
}
/* a better tool takes the place of the old one in the bar */
function promote(id) {
  const k = I[id].k;
  if (!['pick', 'sword', 'spear', 'staff', 'bow', 'rod'].includes(k)) return;
  const v = (q) => I[q].pow || I[q].dmg || I[q].tier,
    n = bag.findIndex((b) => b && b.id === id);
  let o = -1;
  for (let i = 0; i < 8; i++)
    if (bag[i] && I[bag[i].id].k === k && bag[i].id !== id && v(bag[i].id) < v(id)) {
      o = i;
      break;
    }
  if (n >= 0 && o >= 0 && o !== n) [bag[n], bag[o]] = [bag[o], bag[n]];
}
const sendTo = (L, b, from = 0) => {
  for (let k = from; k < L.length && b.n; k++)
    if (L[k] && L[k].id === b.id && L[k].n < I[b.id].max) {
      const m = Math.min(b.n, I[b.id].max - L[k].n);
      L[k].n += m;
      b.n -= m;
    }
  for (let k = from; k < L.length && b.n; k++)
    if (!L[k]) {
      L[k] = { id: b.id, n: b.n };
      b.n = 0;
    }
};
function slotClick(i, sh) {
  sfx.ui();
  const [A, p] = cell(i);
  if (sh && A[p]) {
    const b = A[p];
    if (I[b.id].k === 'gear' && !box) {
      wear(b.id, A, p);
      grab = -1;
      return;
    }
    A[p] = null;
    if (box) sendTo(A === bag ? box : bag, b);
    else if (p < 8) sendTo(bag, b, 8);
    else {
      const h = bag.slice(0, 8);
      sendTo(h, b);
      for (let k = 0; k < 8; k++) bag[k] = h[k];
    }
    if (b.n) A[p] = b;
    grab = -1;
  } else if (grab < 0) {
    if (A[p]) grab = i;
  } else {
    const [G, g] = cell(grab),
      a = G[g],
      b = A[p];
    if (grab !== i) {
      if (a && b && a.id === b.id && I[a.id].max > 1) {
        const m = Math.min(a.n, I[a.id].max - b.n);
        b.n += m;
        a.n -= m;
        if (!a.n) G[g] = null;
      } else {
        A[p] = a;
        G[g] = b;
      }
    }
    grab = -1;
  }
  uiDirty = true;
}
function stackAlike() {
  for (let i = 8; i < NS; i++) {
    const b = bag[i];
    if (b && box.some((q) => q && q.id === b.id)) {
      sendTo(box, b);
      if (!b.n) bag[i] = null;
    }
  }
  for (let i = 0; i < 8; i++) {
    const b = bag[i];
    if (b && I[b.id].k === undefined && box.some((q) => q && q.id === b.id)) {
      sendTo(box, b);
      if (!b.n) bag[i] = null;
    }
  }
  sfx.place();
  grab = -1;
  uiDirty = true;
}
function openPanel(p, go) {
  if (mode !== 'play' || P.dead > 0) return;
  panel = p;
  grab = -1;
  if (p !== 'bag') box = null;
  if (p !== 'trade') deal = null;
  $('tradep').hidden = p !== 'trade';
  clearIn();
  $('bagp').hidden = p !== 'bag';
  $('mapp').hidden = p !== 'map';
  $('pausep').hidden = p !== 'pause';
  $('endp').hidden = p !== 'end';
  $('setp').hidden = p !== 'set';
  $('bookp').hidden = p !== 'book';
  if (p === 'set') drawSet();
  if (p === 'book') drawBook();
  document.body.classList.toggle('open', !!p);
  if (p === 'bag') drawBag();
  if (p === 'map') {
    txt('mapn', go ? 'Where to?' : BIO[bioAt(Math.floor(P.x), Math.floor(P.z))].n);
    drawMap();
    $('goto').hidden = !go;
    $('mapp').classList.toggle('go', !!go);
    if (go)
      $('goto').innerHTML = spots()
        .map(([n], k) => `<button class="btn sec" data-w="${k}">${esc(n)}</button>`)
        .join('');
  }
  if (p === 'end') {
    save();
    const m = Math.round(runT / 60),
      n = bossDown.slice(0, 5).filter((v) => v > 1).length;
    $('ends').innerHTML = [
      ['Time underground', m < 90 ? `${m} min` : `${Math.round(m / 6) / 10} hours`],
      ['Nightmares settled', `${n} of 5`],
      ['Neighbours', folk.length + (other && other.folk ? other.folk.length : 0)],
      ['Times you fainted', deaths],
    ]
      .map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`)
      .join('');
    $('stay').focus({ preventScroll: true });
  }
  if (p === 'pause') {
    save();
    $('resume').focus({ preventScroll: true });
  }
  if (p) sfx.ui();
}
const closePanel = () => openPanel(null),
  openBag = () => {
    box = null;
    openPanel('bag');
  };

/* ---------- buying and selling, and what a room still needs ---------- */
let deal = null;
/* things worth remarking on: who says it (-1 for anybody), when, and what */
const WORDS = [
  [-1, () => known.nests, 'It is quieter lately. I slept right through.'],
  [-1, () => known.nests > 4, 'Five nests. You know they talk about you down there?'],
  [-1, () => bossDown[0], 'I heard the big frog snoring, all the way from here.'],
  [-1, () => bossDown[1], 'There is moth dust on everything. It will not wash out. I like it.'],
  [-1, () => bossDown[2], 'The floor stopped shaking. I had got used to it.'],
  [-1, () => known.deep, 'You went under it? What does it sound like, from underneath?'],
  [-1, () => known.dawn, 'I had forgotten what colour things are.'],
  [-1, () => deaths > 2, 'You came home on your back again. Eat something.'],
  [-1, () => known.beast0up || known.beast1up || known.beast2up || known.beast3up, 'Those bones look better standing up. So would you, probably.'],
  [-1, () => pet, 'It followed me about all morning. Did you train it to do that?'],
  [-1, () => folk.length > 2, 'We had supper together, all of us. Nobody said much. It was lovely.'],
  [0, () => known.king, 'You met the king. Did he look at you? He cannot, you know. But did he?'],
  [0, () => folk.some((f) => f.k === 2), 'Fenn put a flower in my boot. I have not said anything.'],
  [0, () => known.k_wisp, 'I hung a lamp for the fish and got a wisp. We do not get along.'],
  [1, () => known.sent, 'You hit it back? With a sword? Do it again and I will hold a ruler.'],
  [1, () => known.geode, 'A geode is just a rock that kept a secret.'],
  [1, () => folk.some((f) => f.k === 0), 'Bram fixed my door with fishing line. It is better than mine was.'],
  [1, () => known.hall, 'So the gate opens when nobody is left. That is a terrible lock.'],
  [2, () => known.watered, 'You water them like you are putting out a fire. They do not mind.'],
  [2, () => known.w_cinder, 'You used my watering can on a cinder. Good.'],
  [2, () => folk.some((f) => f.k === 3), 'Nell says hello to the beetles. By name.'],
  [3, () => known.w_scarab, 'On its back, legs going. You gave it a moment before you hit it, I hope.'],
  [3, () => known.w_bat, 'Through it, not past it. Most people never think of that.'],
  [3, () => known.w_thorn, 'So you have seen the back of a thorn. There are not many of us.'],
  [3, () => bossDown[5], 'It never slept, and you sang to it. I would have liked to be there.'],
];
function chat(k) {
  const n = WORDS.findIndex(([who, when], q) => (who < 0 || who === k) && !known['say' + q] && when());
  /* news first, but not every single time */
  if (k >= 0 && n >= 0 && Math.random() < 0.75) {
    known['say' + n] = 1;
    return WORDS[n][2];
  }
  return '';
}
/* what they have put by since the last time */
function parcel(f) {
  if (f.k < 0 || !((f.g || 0) >= READY)) return '';
  f.g = 0;
  const h = known.deep ? 3 : hearts.reduce((a, b) => a + b, 0) > 1 ? 2 : hearts[0] ? 1 : 0;
  for (const [id, n] of PUTBY[f.k][h]) {
    known[id] = 1;
    const left = give(id, n);
    if (left) drop(id, left, P.x, P.z);
  }
  if ((f.cosy || 0) > 2) drop('coin', 3 + f.cosy * 2, P.x, P.z);
  known.parcel = 1;
  sfx.win();
  return 'I put this by for you.';
}
function openTrade(f, i, j) {
  deal = f ? { f, line: parcel(f) || chat(f.k) || pick((f.who || FOLK[f.k]).says) } : { bed: [i, j] };
  openPanel('trade');
  drawTrade();
}
function drawTrade() {
  if (!deal) return;
  const f = deal.f && (deal.f.who || FOLK[deal.f.k]),
    pic = (id) => `<img alt="" src="${icon(id)}">`;
  $('purse').hidden = !f;
  $('sellc').hidden = $('buyc').hidden = !f;
  $('needs').hidden = !!f;
  drawAsk(deal.f ? deal.f.k : -1);
  if (!f) {
    const who = folk.find((q) => q.i === deal.bed[0] && q.j === deal.bed[1]),
      r = room(...deal.bed),
      next = FOLK.find((_, n) => comes(n));
    txt('tn', who ? `${FOLK[who.k].n}'s bed` : 'Guest bed');
    txt('tl', who ? (r.ok ? 'Made, and slept in.' : 'Put this right soon, or they will go.') : !next ? (known.nests ? 'Nobody else is looking for a room.' : 'Somebody would come if the dark were quieter. Dig out a nest.') : r.ok ? 'Somebody is on their way.' : 'Somebody would move in if the room had all of this.');
    $('needs').innerHTML = r.need.map(([n, ok]) => `<li class="${ok ? 'ok' : ''}">${n}<span class="sr">${ok ? ', done' : ', still needed'}</span></li>`).join('') + (r.cosy > 4 ? '<li class="ok">As homely as it gets</li>' : `<li class="${r.cosy > 2 ? 'ok' : ''}">Homely ${r.cosy} of 5. It could use ${r.lacks.slice(0, 2).join(', or else ')}</li>`) + '<li class="nb">Three homely things and a rest here sends you off quicker. They also leave you more, sooner</li>';
    return;
  }
  txt('tn', `${f.n}, ${f.job.toLowerCase()}`);
  txt('tl', deal.line);
  const c = count('coin');
  $('purse').innerHTML = `${pic('coin')}<b>${c}</b>`;
  $('sells').innerHTML = f.sells
    .map(([id, n, p], k) => {
      const had = !n && known['plan_' + id];
      return `<button class="deal" data-b="${k}"${had || c < p ? ' disabled' : ''} title="${esc(I[id].d || '')}">${pic(id)}<span>${n ? '' : 'Plan: '}${esc(I[id].n)}${n > 1 ? ` x${n}` : ''}</span><b>${had ? 'Yours' : p}</b></button>`;
    })
    .join('');
  const L = Object.entries(f.buys).filter(([id]) => known[id]);
  $('buys').innerHTML =
    L.map(([id, p]) => {
      const n = count(id);
      return `<div class="deal">${pic(id)}<span>${esc(I[id].n)} <i>${n}</i></span><button class="btn sec" data-s="${id}"${n ? '' : ' disabled'} aria-label="Sell one ${esc(I[id].n)} for ${p}">${p}</button><button class="btn sec" data-s="${id}" data-all="1"${n > 1 ? '' : ' disabled'} aria-label="Sell every ${esc(I[id].n)} for ${p * n}">All</button></div>`;
    }).join('') || '<p>Nothing you have found yet.</p>';
}
$('tradep').addEventListener('click', (e) => {
  const w = e.target.closest('[data-ask]');
  if (w && deal && deal.f && deal.f.k >= 0 && !w.disabled) {
    deal.line = askClick(deal.f.k);
    drawTrade();
    const q = $('ask').querySelector('button:not(:disabled)');
    if (q) q.focus({ preventScroll: true });
    return;
  }
  const b = e.target.closest('[data-b],[data-s]');
  if (!b || !deal || !deal.f || b.disabled) return;
  const f = deal.f.who || FOLK[deal.f.k];
  if (b.dataset.b) {
    const [id, n, p] = f.sells[+b.dataset.b];
    if (count('coin') < p) return;
    if (n && I[id].max === 1 && count(id)) deal.line = 'You already have one of those.';
    else {
      take('coin', p);
      if (n) {
        const left = give(id, n, 1);
        if (left) drop(id, left, P.x, P.z);
        known[id] = 1;
      } else {
        known['plan_' + id] = 1;
        deal.line = `Good choice. You can make a ${I[id].n.toLowerCase()} now.`;
      }
      sfx.craft();
    }
  } else {
    const id = b.dataset.s,
      n = b.dataset.all ? count(id) : Math.min(1, count(id));
    if (!n) return;
    take(id, n);
    const left = give('coin', n * f.buys[id], 1);
    if (left) drop('coin', left, P.x, P.z);
    known.coin = known.sold = 1;
    sfx.pick();
  }
  const sel2 = b.dataset.b ? `[data-b="${b.dataset.b}"]` : `[data-s="${b.dataset.s}"]${b.dataset.all ? '[data-all]' : ''}`;
  drawTrade();
  const q = $('tradep').querySelector(sel2);
  if (q && !q.disabled) q.focus({ preventScroll: true });
});

/* ---------- saving ---------- */
let hasSave = false,
  saveT = 0;
/* three worlds side by side; the first keeps the name it always had */
const keyOf = (n = opt.slot | 0) => KEY + (n ? '-' + (n + 1) : '');
const layer = (o) => ({
  tl: pack(o.tl),
  fl: pack(o.fl),
  lq: pack(o.lq),
  se: pack(o.se),
  under: o.under,
  boxes: o.boxes,
  ways: o.ways,
  folk: o.folk.map((f) => [f.k, f.i, f.j, Math.round(f.g || 0)]),
  wet: [...o.wet],
});
function save() {
  if (mode !== 'play') return;
  /* a world saved mid-fight wakes up with the way out open */
  const shut = trial && (trial.j + 5) * WW + trial.i;
  if (trial) tl[shut] = 0;
  const here = pocket(),
    top = deep ? other : here,
    low = deep ? here : other;
  try {
    localStorage.setItem(
      keyOf(),
      JSON.stringify({
        v: 1,
        seed,
        ...layer(top),
        low: low ? layer(low) : null,
        deep,
        bag,
        sel,
        own,
        dyed,
        hearts,
        bossDown,
        skill,
        goal,
        runT,
        bed,
        deaths,
        known,
        asks,
        meals,
        vt: 1,
        ht: 1,
        gt: 1,
        nt: 1,
        wt: 1,
        pet,
        water,
        p: [P.x, P.z, Math.max(1, P.hp), P.mhp],
      }),
    );
    hasSave = true;
  } catch (e) {
    if (!save.w) {
      save.w = 1;
      say('This browser will not let the game save', 'bad');
    }
  }
  if (trial) tl[shut] = 73;
  saveT = 0;
}
/* everything that moves goes quiet */
function hush() {
  if (trial) endTrial(false);
  endEvent();
  reelIn();
  if (boss) boss.gone();
  for (const m of mobs) bye(m);
  mobs = [];
  for (const s of shots) s.m.removeFromParent();
  shots = [];
  for (const d of drops) d.m.removeFromParent();
  drops = [];
  marks = [];
  armed = {};
  for (const k of kegs) k.m.removeFromParent();
  kegs = [];
  dyn2 = [];
  parts = [];
  later = [];
  gas = [];
  fussT = 0;
  P.dig = null;
}
function clearAll() {
  hush();
  meals = null;
  for (const f of folk) dwell(f);
  folk = [];
  petGone();
  pet = null;
  wet = new Map();
  water = 0;
  stage.clear();
  spawnT = 14;
  awake = 0;
  endT = 0;
  P.dead = 0;
  P.inv = 0;
  P.cd = 0;
  P.vx = P.vz = P.kx = P.kz = 0;
  P.dig = null;
  P.told = 0;
  CA.snap = true;
  for (const n of nums) n.e.remove();
  nums.length = 0;
  for (const f of feed.values()) f.e.remove();
  feed.clear();
}
function freshWorld(s) {
  clearAll();
  makeWorld(s);
  bag.fill(null);
  sel = 0;
  own = {};
  dyed = [0, 0];
  hearts = [0, 0, 0];
  bossDown = [0, 0, 0, 0, 0, 0];
  skill = { dig: 0, melee: 0, bow: 0, staff: 0, run: 0, fish: 0 };
  ways = [];
  cots = [];
  under = {};
  boxes = {};
  box = null;
  goal = 0;
  runT = 0;
  bed = null;
  deaths = 0;
  known = {};
  asks = newAsks();
  rested = sat = 0;
  brood = {};
  evT = 300;
  P.x = MID + 0.5;
  P.z = MID + 4.5;
  P.hp = P.mhp = 100;
  P.arm = 0;
  P.aim = 0;
  P.yaw = 0;
  bag[0] = { id: 'pick1', n: 1 };
  mapAll();
  uiDirty = true;
}
/* a saved floor, checked before it is used */
function unlayer(o) {
  const a = [o.tl, o.fl, o.lq, o.se].map((s) => unpack(s, N)),
    q = { tl: a[0], fl: a[1], lq: a[2], se: a[3], under: o.under || {}, boxes: {}, wet: new Map(o.wet || []), cots: [] };
  for (let i = 0; i < N; i++) if (!D[q.tl[i]] || !FL[q.fl[i]]) throw 0;
  const on = (i, j) => q.tl[j * WW + i];
  for (const k in o.boxes || {}) q.boxes[+k] = o.boxes[k].map(clean);
  q.ways = (o.ways || []).filter(([i, j]) => on(i, j) === 48);
  for (let i = 0; i < N; i++) if (q.tl[i] === 53) q.cots.push([i % WW, Math.floor(i / WW)]);
  q.folk = (o.folk || []).filter(([k, i, j]) => FOLK[k] && on(i, j) === 53).map(([k, i, j, g]) => ({ k, i, j, g: clamp(+g || 0, 0, READY), x: i + 0.5, z: j + 0.5, tiles: [] }));
  return q;
}
/* a file from somewhere else may say anything */
const clean = (b) => (b && Object.hasOwn(I, b.id) ? { id: b.id, n: clamp(Math.floor(+b.n) || 1, 1, 9999) } : null);
function loadWorld() {
  let o = null;
  try {
    o = JSON.parse(localStorage.getItem(keyOf()));
  } catch (e) {}
  if (!o || o.v !== 1 || !o.tl) return false;
  try {
    clearAll();
    makeWorld(o.seed);
    unpocket(unlayer(o));
    box = null;
    for (let i = 0; i < NS; i++) bag[i] = clean(o.bag[i]);
    sel = o.sel & 7;
    own = {};
    for (const k in o.own || {}) if (Object.hasOwn(I, k) && I[k].k === 'gear') own[k] = 1;
    hearts = o.hearts;
    bossDown = [0, 1, 2, 3, 4, 5].map((k) => o.bossDown[k] || 0);
    skill = { fish: 0, staff: 0, ...o.skill };
    dyed = [0, 1].map((k) => (o.dyed && DYE[o.dyed[k]] ? o.dyed[k] : 0));
    pet = o.pet && I[o.pet] && I[o.pet].k === 'pet' ? o.pet : null;
    water = o.water || 0;
    meals = o.meals && I[o.meals.id] && I[o.meals.id].fed ? o.meals : null;
    goal = o.goal || 0;
    runT = o.runT || 0;
    bed = o.bed;
    deaths = o.deaths || 0;
    known = o.known || {};
    /* notebooks are newer than some worlds: the map says where you have been */
    if (!known.r0) for (let q = 0; q < WW * WW; q++) if (seen[q]) known['r' + bioAt(q % WW, Math.floor(q / WW))] = 1;
    asks = newAsks().map((a, k) => {
      const q = (o.asks || [])[k] || a;
      return { n: q.n | 0, on: q.on | 0, got: q.got | 0 };
    });
    [P.x, P.z, P.hp, P.mhp] = o.p.map(Number);
    /* older worlds kept every suit at once: the best stays on, the rest go in the bag */
    for (const q of WEAR.body.filter((q) => own[q]).slice(0, -1)) {
      delete own[q];
      if (give(q, 1, 1)) drop(q, 1, P.x, P.z);
    }
    dress();
    if (hearts.every((v) => v)) awake = 1;
    if (!o.vt) vaults(true);
    if (!o.ht) halls(true);
    if (o.low) other = unlayer(o.low);
    /* older worlds get theirs too, in rock nobody has seen */
    if (!o.gt || !o.nt || !o.wt) {
      const more = () => {
        if (!o.wt) wonders(true);
        if (!o.gt) hide(true);
        if (!o.nt) nests(true);
      };
      more();
      if (other) {
        const top = pocket();
        unpocket(other);
        deep = 1;
        more();
        other = pocket();
        unpocket(top);
        deep = 0;
      }
    }
    if (o.deep && other) {
      const top = pocket();
      unpocket(other);
      other = top;
      deep = 1;
    }
    for (const f of folk) f.tiles = room(f.i, f.j).tiles.filter(([x, z]) => !D[at(x, z)].s);
    mapAll();
    uiDirty = true;
    return true;
  } catch (e) {
    return false;
  }
}

/* ---------- screens ---------- */
function startPlay() {
  mode = 'play';
  panel = null;
  $('menu').hidden = true;
  $('sure').hidden = true;
  $('hud').hidden = false;
  document.body.classList.remove('open');
  CA.snap = true;
  hero.on = true;
  uiDirty = true;
  last = performance.now();
  drawBar();
  bio = -1;
  audio();
}
function toMenu() {
  save();
  mode = 'menu';
  for (const i of ['bagp', 'mapp', 'pausep', 'tradep', 'hud', 'sure', 'slotp', 'endp', 'setp', 'bookp']) $(i).hidden = true;
  panel = null;
  document.body.classList.remove('open');
  $('menu').hidden = false;
  $('cont').hidden = !hasSave;
  $('newg').hidden = hasSave;
  $('worlds').hidden = !worlds().some(Boolean);
  txt('best', hasSave ? `World ${(opt.slot | 0) + 1}: ${telling({ hearts, runT, bossDown, known })}` : '');
  hero.on = false;
  CA.snap = true;
}
$('cont').onclick = () => {
  audio();
  startPlay();
};
$('newg').onclick = () => {
  audio();
  startPlay();
};

/* ---------- three worlds: play, start, copy out, copy in ---------- */
const telling = (o) => {
  const h = (o.hearts || []).reduce((a, b) => a + (+b || 0), 0),
    n = (o.bossDown || []).slice(0, 5).filter((v) => v > 1).length,
    m = Math.max(1, Math.round((+o.runT || 0) / 60));
  return `${o.known && o.known.dawn ? 'Morning came. ' : ''}${h} of 3 hearts, ${n ? `${n} of 5 nightmares, ` : ''}${m < 90 ? `${m} min` : `${Math.round(m / 6) / 10} hours`} underground`;
};
const worlds = () =>
  [0, 1, 2].map((n) => {
    try {
      const o = JSON.parse(localStorage.getItem(keyOf(n)));
      return o && o.v === 1 && o.tl ? o : null;
    } catch (e) {
      return null;
    }
  });
let asked = 0,
  told = '';
function drawWorlds() {
  $('wl').innerHTML = worlds()
    .map(
      (o, n) =>
        `<li><div><h3>World ${n + 1}</h3><p>${o ? esc(telling(o)) : 'Nothing here yet'}</p></div><div class="row">${
          o
            ? `<button class="btn" data-go="${n}">Go on</button><button class="btn sec" data-out="${n}">Save a copy</button><button class="btn sec" data-new="${n}">Start over</button>`
            : `<button class="btn" data-new="${n}">Wake up</button>`
        }<button class="btn sec" data-in="${n}">Load a copy</button></div></li>`,
    )
    .join('');
  txt('wt', told);
  told = '';
}
function openWorlds() {
  for (const i of ['menu', 'sure']) $(i).hidden = true;
  $('slotp').hidden = false;
  drawWorlds();
  $('wl').querySelector('button').focus({ preventScroll: true });
}
function useSlot(n) {
  opt.slot = n;
  saveOpt();
  $('slotp').hidden = true;
}
function begin(n) {
  useSlot(n);
  freshWorld(1 + Math.floor(Math.random() * 1e8));
  startPlay();
  save();
}
$('stay').onclick = () => closePanel();
$('worlds').onclick = () => {
  audio();
  openWorlds();
};
$('wl').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const { go, out, new: fresh } = b.dataset;
  if (go) {
    useSlot(+go);
    hasSave = loadWorld();
    if (hasSave) startPlay();
    else {
      told = 'That world could not be read';
      openWorlds();
    }
  } else if (out) {
    const a = document.createElement('a'),
      u = URL.createObjectURL(new Blob([localStorage.getItem(keyOf(+out))], { type: 'application/json' }));
    a.href = u;
    a.download = `deeproot-world-${+out + 1}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 4000);
    txt('wt', 'Saved to your downloads. Load it on any device');
  } else if (fresh) {
    asked = +fresh;
    if (!worlds()[asked]) return begin(asked);
    $('slotp').hidden = true;
    $('sure').hidden = false;
    $('sno').focus({ preventScroll: true });
  } else {
    asked = +b.dataset.in;
    $('wf').value = '';
    $('wf').click();
  }
};
$('wf').onchange = async () => {
  const f = $('wf').files[0];
  if (!f) return;
  const n = asked,
    was = opt.slot | 0,
    old = localStorage.getItem(keyOf(n));
  let ok = false;
  try {
    if (f.size < 4e6) {
      const o = JSON.parse(await f.text());
      if (o && o.v === 1 && o.tl) {
        opt.slot = n;
        localStorage.setItem(keyOf(n), JSON.stringify(o));
        ok = loadWorld();
      }
    }
  } catch (e) {}
  if (!ok) {
    /* put back exactly what was there */
    if (old) localStorage.setItem(keyOf(n), old);
    else localStorage.removeItem(keyOf(n));
    opt.slot = was;
    hasSave = loadWorld();
    if (!hasSave) freshWorld(1 + Math.floor(Math.random() * 1e8));
  } else hasSave = true;
  saveOpt();
  told = ok ? `Loaded into world ${n + 1}` : 'That file is not a Deeproot world. Nothing was changed';
  drawWorlds();
};
$('syes').onclick = () => begin(asked);
$('sno').onclick = openWorlds;
$('resume').onclick = closePanel;
$('quit').onclick = () => toMenu();
$('bagb').onclick = () => (panel === 'bag' ? closePanel() : openBag());
$('mini').onclick = () => openPanel('map');
$('pauseb').onclick = () => openPanel('pause');
$('goto').onclick = (e) => {
  const b = e.target.closest('[data-w]');
  if (b) travel(+b.dataset.w);
};
/* or press the stone itself on the map */
$('mapc').onclick = (e) => {
  if ($('goto').hidden) return;
  const b = e.currentTarget.getBoundingClientRect(),
    [cx, cz, k] = drawMap.at,
    X = (e.clientX - b.left) / b.width - 0.5,
    Y = (e.clientY - b.top) / b.height - 0.5,
    u = cx + ((X + Y) * 0.7071) / k,
    v = cz + ((Y - X) * 0.7071) / k;
  let n = -1,
    d = 0.05 / k;
  spots().forEach(([, i, j, far], q) => {
    if (far) return;
    const r = Math.hypot(i + 0.5 - u, j + 0.5 - v);
    if (r < d) {
      d = r;
      n = q;
    }
  });
  if (n >= 0) travel(n);
};
for (const b of document.querySelectorAll('.x')) b.onclick = () => (mode === 'menu' ? toMenu() : closePanel());
$('dropb').onclick = () => {
  const b = at2(grab);
  if (!b) return;
  {
    const [G, g] = cell(grab);
    G[g] = null;
  }
  grab = -1;
  const a = P.aim;
  drop(b.id, b.n, P.x + Math.sin(a) * 0.5, P.z + Math.cos(a) * 0.5);
  const d = drops[drops.length - 1];
  d.vx = Math.sin(a) * 5;
  d.vz = Math.cos(a) * 5;
  d.t = -1.2;
  uiDirty = true;
};
const wearGrab = () => {
  const b = at2(grab);
  if (!b || I[b.id].k !== 'gear') return;
  const [G, g] = cell(grab);
  wear(b.id, G, g);
  grab = -1;
};
$('wearb').onclick = wearGrab;
$('you').onclick = (e) => {
  const b = e.target.closest('[data-w]');
  if (!b) return;
  const w = b.dataset.w,
    q = grab >= 0 && at2(grab);
  if (q && partOf(q.id) === w) wearGrab();
  else {
    if (q) tip = `That does not go on your ${PLACE[w].toLowerCase()}`;
    else takeOff(w);
    grab = -1;
  }
  uiDirty = true;
  $('w-' + w).firstElementChild.focus({ preventScroll: true });
};
$('stk').onclick = stackAlike;
$('slots').onclick = $('bxs').onclick = (e) => {
  const b = e.target.closest('[data-i]');
  if (b) slotClick(+b.dataset.i, e.shiftKey);
};
$('bar').onclick = (e) => {
  const b = e.target.closest('[data-i]');
  if (b) {
    select(+b.dataset.i);
    sfx.ui();
  }
};
$('recs').onclick = (e) => {
  const b = e.target.closest('[data-r]');
  if (b) {
    rec = REC[+b.dataset.r];
    sfx.ui();
    drawBag();
  }
};
const muteSync = () => {
  $('mw').setAttribute('d', opt.mute ? 'M17 9.5l5 5M22 9.5l-5 5' : 'M16.5 9a4 4 0 010 6M19 6.5a8 8 0 010 11');
  $('mute').setAttribute('aria-label', opt.mute ? 'Sound off' : 'Sound on');
  loud();
};
$('mute').onclick = (e) => {
  opt.mute = !opt.mute;
  saveOpt();
  audio();
  muteSync();
  e.currentTarget.blur();
};

/* ---------- input ---------- */
const keys = {},
  ptr = { x: 0, y: 0, down: false, on: false },
  stk = { id: null, x: 0, y: 0 },
  aimS = { id: null, x: 0, y: 0 };
function clearIn() {
  for (const k in keys) keys[k] = 0;
  ptr.down = ptr.tap = aimS.tap = false;
  stk.id = aimS.id = null;
  stk.x = stk.y = aimS.x = aimS.y = 0;
  inp.use = inp.dash = false;
}
const live = () => mode === 'play' && !panel;
cv.addEventListener('pointerdown', (e) => {
  audio();
  if (!live()) return;
  if (e.pointerType === 'mouse') {
    ptr.x = e.clientX;
    ptr.y = e.clientY;
    ptr.on = true;
    if (e.button === 2) tapUse();
    else if (e.button === 0) ptr.down = ptr.tap = true;
  } else {
    touchOn();
    const p = pickTile(e.clientX, e.clientY);
    if (!interact(p[0], p[1])) P.aim = Math.atan2(p[2] - P.x, p[3] - P.z);
  }
});
addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse') {
    ptr.x = e.clientX;
    ptr.y = e.clientY;
    ptr.on = true;
  }
});
addEventListener('pointerup', (e) => {
  if (e.pointerType === 'mouse') ptr.down = false;
});
addEventListener('pointerdown', () => audio(), { passive: true });
cv.addEventListener('contextmenu', (e) => e.preventDefault());
function tapUse() {
  const p = pickTile(ptr.x, ptr.y);
  if (!interact(p[0], p[1])) useNear();
}
cv.addEventListener(
  'wheel',
  (e) => {
    if (live()) {
      e.preventDefault();
      if (performance.now() - (cv.w || 0) > 60) {
        cv.w = performance.now();
        select(sel + (e.deltaY > 0 ? 1 : -1));
      }
    }
  },
  { passive: false },
);
const best = () => {
    const a = P.mhp - P.hp,
      h = ['berry', 'potion'].filter((k) => count(k));
    return h.length ? (a > 55 && count('potion') ? 'potion' : h[0]) : null;
  },
  heal = () => {
    const k = best();
    if (!k) say('Nothing to eat. Roast a glowcap', 'bad');
    else if (P.hp >= P.mhp) say('You feel fine');
    else if ((P.hcd || 0) < time) {
      P.hcd = time + 1;
      quaff(k);
    }
  };
addEventListener('keydown', (e) => {
  const c = e.code;
  if (c === 'Escape' && mode === 'menu' && $('menu').hidden) return toMenu();
  if (mode !== 'play') return;
  if (c === 'Tab' || (c === 'Space' && !panel) || (c.startsWith('Arrow') && !panel)) e.preventDefault();
  if (e.repeat) return;
  if (c === 'Escape' || c === 'KeyP') return openPanel(panel ? null : 'pause');
  if (c === 'Tab' || c === 'KeyI' || c === 'KeyB' || c === 'KeyC') return panel === 'bag' ? closePanel() : openBag();
  if (c === 'KeyL') return openPanel(panel === 'book' ? null : 'book');
  if (c === 'KeyM') return openPanel(panel === 'map' ? null : 'map');
  if (c === 'KeyN') return $('mute').click();
  if (panel) {
    if (c === 'KeyE') closePanel();
    return;
  }
  keys[c] = 1;
  if (c === 'Space' || c === 'ShiftLeft') inp.dash = true;
  if (c === 'KeyE' && !useNear()) openBag();
  if (c === 'KeyQ') heal();
  if (/^Digit[1-8]$/.test(c)) select(+c[5] - 1);
  if (['KeyJ', 'Enter', 'KeyF'].includes(c)) ptr.on = false;
});
addEventListener('keyup', (e) => {
  keys[e.code] = 0;
});
addEventListener('blur', clearIn);
let isT = false;
function touchOn() {
  if (!isT) {
    isT = true;
    document.body.classList.add('touch');
  }
  ptr.on = false;
}
if (coarse) touchOn();
function stick(el, s, big) {
  const k = el.firstElementChild;
  const mv = (e) => {
    const b = el.getBoundingClientRect(),
      r = b.width / 2;
    let x = ((e.clientX - b.left - r) / r) * 1.25,
      y = ((e.clientY - b.top - r) / r) * 1.25;
    const l = Math.hypot(x, y);
    if (l > 1) {
      x /= l;
      y /= l;
    }
    s.x = x;
    s.y = y;
    k.style.transform = `translate(${x * r * 0.55}px,${y * r * 0.55}px)`;
  };
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    touchOn();
    audio();
    s.id = e.pointerId;
    s.tap = true;
    try {
      el.setPointerCapture(e.pointerId);
    } catch (_) {}
    mv(e);
  });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerId === s.id) mv(e);
  });
  const up = (e) => {
    if (e.pointerId !== s.id) return;
    s.id = null;
    s.x = s.y = 0;
    k.style.transform = '';
  };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}
stick($('st1'), stk);
stick($('st2'), aimS);
const tb = (id, f) =>
  $(id).addEventListener('pointerdown', (e) => {
    e.preventDefault();
    touchOn();
    if (live()) f();
  });
tb('tdash', () => (inp.dash = true));
tb('tuse', () => {
  if (!useNear()) say('Nothing here to use');
});
$('healb').addEventListener('click', (e) => {
  e.currentTarget.blur();
  if (live()) heal();
});
/* ---------- a gamepad: sticks and buttons in play, a moving frame in the panels ---------- */
const padS = { x: 0, y: 0, ax: 0, ay: 0, use: false },
  padWas = [];
let padAt = null,
  padT = 0;
const padOn = (v) => {
  if (padOn.v === v) return;
  padOn.v = v;
  document.body.classList.toggle('pad', v);
};
for (const e of ['keydown', 'pointerdown', 'pointermove']) addEventListener(e, (q) => (q.isTrusted ? padOn(false) : 0), { passive: true });
const sheetOpen = () => [...document.querySelectorAll('.scr')].find((s) => !s.hidden);
function padMove(dx, dy) {
  const s = sheetOpen();
  if (!s) return;
  const L = [...s.querySelectorAll('button:not(:disabled),a[href]')].filter((b) => b.offsetParent),
    mid = (b) => {
      const r = b.getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2];
    },
    cur = document.activeElement,
    from = L.includes(cur) ? mid(cur) : padAt;
  let best2 = null,
    bd = 1e9;
  for (const b of L) {
    if (b === cur) continue;
    const [x, y] = mid(b);
    if (!from) {
      if (b.className === 'x') continue;
      best2 = b;
      break;
    }
    const X = x - from[0],
      Y = y - from[1],
      along = X * dx + Y * dy,
      off = Math.abs(X * dy) + Math.abs(Y * dx);
    if ((dx || dy) && along < 4) continue;
    const d = dx || dy ? along + off * 2.2 : Math.hypot(X, Y);
    if (d < bd) {
      bd = d;
      best2 = b;
    }
  }
  if (best2) {
    best2.focus({ preventScroll: true });
    best2.scrollIntoView({ block: 'nearest' });
    padAt = mid(best2);
  }
}
function pad(dt) {
  padS.x = padS.y = padS.ax = padS.ay = 0;
  padS.use = false;
  const g = navigator.getGamepads && [...navigator.getGamepads()].find((q) => q && q.connected && q.buttons.length > 9);
  if (!g) return;
  const down = g.buttons.map((b) => b.pressed || b.value > 0.4),
    hit = (k) => down[k] && !padWas[k],
    st = (a, b) => {
      const x = g.axes[a] || 0,
        y = g.axes[b] || 0,
        l = Math.hypot(x, y);
      return l < 0.22 ? [0, 0] : [(x / l) * Math.min(1, (l - 0.22) / 0.7), (y / l) * Math.min(1, (l - 0.22) / 0.7)];
    },
    [x, y] = st(0, 1),
    [ax, ay] = st(2, 3);
  if (down.some(Boolean) || x || y || ax || ay) {
    padOn(true);
    ptr.on = false;
  }
  if (live()) {
    padT = 0;
    padAt = null;
    Object.assign(padS, { x, y, ax, ay, use: down[7] });
    if (hit(1) || hit(6)) inp.dash = true;
    if (hit(0) && !useNear()) say('Nothing here to use');
    if (hit(2)) heal();
    if (hit(4)) select(sel - 1);
    if (hit(5)) select(sel + 1);
    if (hit(3)) openBag();
    else if (hit(8)) openPanel('map');
    else if (hit(9)) openPanel('pause');
  } else if (mode === 'play' || mode === 'menu') {
    const cur = document.activeElement,
      inside = sheetOpen() && sheetOpen().contains(cur);
    /* a list drawn afresh loses its place: pick up where it was */
    if (padOn.v && !inside && P.dead <= 0) padMove(0, 0);
    const dx = (down[15] || x > 0.5 ? 1 : 0) - (down[14] || x < -0.5 ? 1 : 0),
      dy = (down[13] || y > 0.5 ? 1 : 0) - (down[12] || y < -0.5 ? 1 : 0);
    if (dx || dy) {
      if ((padT -= dt) <= 0) {
        padMove(dy ? 0 : dx, dy);
        padT = pad.held ? 0.12 : 0.32;
        pad.held = 1;
      }
    } else {
      padT = 0;
      pad.held = 0;
    }
    if (hit(0) && inside) {
      padAt = [cur.getBoundingClientRect().left + cur.offsetWidth / 2, cur.getBoundingClientRect().top + cur.offsetHeight / 2];
      cur.click();
    } else if (hit(2) && panel === 'bag' && cur.dataset && cur.dataset.i) slotClick(+cur.dataset.i, true);
    else if (hit(1) || (hit(3) && panel === 'bag') || (hit(9) && panel === 'pause') || (hit(8) && panel === 'map')) {
      if (panel) closePanel();
      else if (mode === 'menu' && $('menu').hidden) toMenu();
    }
  }
  for (let k = 0; k < down.length; k++) padWas[k] = down[k];
}
/* the first wall the pointer's ray runs into, or the floor behind it */
function pickTile(sx, sy) {
  const g = (y) => {
    const v = stage.ground(sx, sy, y);
    return [v.x, v.z];
  };
  let t = null;
  for (let y = 1.18; y >= 0; y -= 0.06) {
    const [x, z] = g(y),
      i = Math.floor(x),
      j = Math.floor(z);
    if (rock(i, j) && stage.terrain.height(i, j) >= y - 0.05) {
      t = [i, j];
      break;
    }
  }
  const f = g(0),
    m = g(0.5);
  return [...(t || [Math.floor(f[0]), Math.floor(f[1])]), m[0], m[1]];
}
/* the world is seen from a corner, so right on the screen is right and away on the ground */
const turnX = (x, y) => (x + y) * 0.7071,
  turnZ = (x, y) => (y - x) * 0.7071;
function readIn() {
  const k = (...a) => (a.some((q) => keys[q]) ? 1 : 0),
    sx = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + stk.x + padS.x,
    sy = k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp') + stk.y + padS.y;
  inp.x = turnX(sx, sy);
  inp.z = turnZ(sx, sy);
  inp.aimed = ptr.on && !isT;
  if (inp.aimed) {
    const p = pickTile(ptr.x, ptr.y);
    [inp.ci, inp.cj, inp.wx, inp.wz] = p;
  }
  const X = aimS.x + padS.ax,
    Y = aimS.y + padS.ay,
    a = Math.hypot(X, Y);
  inp.ax = a > 0.3 ? turnX(X, Y) : 0;
  inp.az = a > 0.3 ? turnZ(X, Y) : 0;
  /* a press shorter than one frame still counts */
  inp.use = padS.use || ptr.down || ptr.tap || aimS.id !== null || aimS.tap || !!k('KeyJ', 'Enter', 'KeyF');
  ptr.tap = aimS.tap = false;
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (mode === 'play') {
      save();
      if (!panel) openPanel('pause');
    }
    if (AC) AC.suspend();
  } else {
    last = performance.now();
    if (AC) AC.resume();
  }
});
addEventListener('pagehide', () => save());
let rz = 0;
addEventListener('resize', () => {
  clearTimeout(rz);
  rz = setTimeout(() => {
    stage.resize();
    CA.snap = true;
    if (panel === 'map') drawMap();
  }, 80);
});
cv.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  save();
  mode = 'lost';
  $('load').hidden = false;
  $('load').style.opacity = 1;
  $('load').textContent = 'The graphics card reset. Your world is saved. Reload to go on.';
});

/* ---------- camera and picture ---------- */
const CA = { x: MID, z: MID, snap: true };
let shown = 0;
function camera(dt) {
  let x, z;
  if (mode === 'menu') {
    const w = innerWidth > innerHeight * 1.1,
      s = w ? 3.1 : 0,
      d = w ? 0.4 : 1.2;
    x = MID + 0.5 - s + d + Math.sin(time * 0.08) * 0.4;
    z = MID + 0.5 + s + d + Math.cos(time * 0.06) * 0.4;
    CA.snap = true;
  } else {
    x = P.x + (inp.aimed ? clamp((inp.wx - P.x) * 0.1, -1.2, 1.2) : 0);
    z = P.z + (inp.aimed ? clamp((inp.wz - P.z) * 0.1, -1.2, 1.2) : 0);
  }
  const k = CA.snap ? 1 : 1 - Math.exp(-dt * 7);
  CA.x += (x - CA.x) * k;
  CA.z += (z - CA.z) * k;
  if (CA.snap) shown = 0;
  CA.snap = false;
  stage.look(CA.x, 0.6, CA.z, shake * shake * 0.2 * opt.shake);
}
const angTo = (a, b, k) => {
  let q = b - a;
  q = Math.atan2(Math.sin(q), Math.cos(q));
  return a + q * k;
};
const WET = [
  [6, 0.8, 0.7, 0.5],
  [5, 0.7, 0.7, 0.8],
  [13, 0.3, 1.4, 1.3],
  [8, 1, 0.8, 0.5],
  [14, 1, 1.1, 1.3],
  [8, 1, 0.6, 1.5],
  [15, 1.8, 0.6, 0.15],
  [11, 0.4, 1.3, 1.2],
  [12, 0.8, 1.1, 1.8],
];
const suitNo = () => WEAR.body.indexOf(wornOn('body')) + 1,
  look = () => ({ suit: suitNo(), hat: wornOn('head'), hand: wornOn('hand'), feet: wornOn('feet'), dye: dyed[0], scarf: dyed[1] });
function keeper(dt) {
  P.sw = Math.max(0, (P.sw || 0) - dt / ((P.swd || 1) * 0.24));
  P.rv = (P.rv === undefined ? 9 : P.rv) + dt / 0.3;
  const h = bag[sel],
    kd = h && I[h.id].k,
    rig = stage.miner(look(), h ? h.id : null),
    l = Math.hypot(P.vx, P.vz),
    mv = l > 0.6,
    use = P.sw > 0 || inp.use || !!line;
  P.yaw = angTo(P.yaw, mv && !use && !inp.aimed ? Math.atan2(P.vx, P.vz) : P.aim, Math.min(1, dt * 16));
  rig.root.position.set(P.x, 0, P.z);
  rig.root.rotation.y = P.yaw;
  stage.pose(rig, {
    t: time,
    run: Math.min(1, l / 4.5),
    attack: P.sw > 0 ? 1 - P.sw : line ? 0.62 : -1,
    style: kd === 'sword' ? (P.whirl ? 'spin' : 'swing') : kd === 'bow' ? 'shoot' : kd === 'pick' ? 'chop' : kd === 'staff' ? 'cast' : h ? 'thrust' : 'chop',
    roll: P.rv < 1 ? P.rv : -1,
  });
  rig.root.visible = hero.on && P.dead <= 0 && !(P.inv > 0 && P.rv >= 1 && P.last < 0.6 && Math.floor(time * 16) % 2);
  rig.mat.hit.value = clamp(hero.hit * 7, 0, 1);
  stage.swing(P.x, P.z, P.whirl ? P.aim + (1 - P.sw) * TAU : P.aim, kd === 'sword' ? P.sw : 0, h && I[h.id].beam ? 0xff9cf0 : 0xfff0d0);
}
/* each creature's own state, told as a pose */
function posing(m) {
  const a = m.a,
    t = time + m.yaw * 0 + (m.ph || (m.ph = rnd(9)));
  let run = Math.min(1, (m.mv || 0) / 2),
    attack = -1,
    style = 'bite';
  const b = a.rig;
  if (m.boss) {
    const k = m.boss.k;
    if (k === 0) {
      a.pose({ t: time * 0.6, run: m.st === 'run' ? 1 : 0, attack: m.st === 'aim' ? 0.25 : -1, style });
      b.root.position.x = m.st === 'aim' ? Math.sin(time * 50) * 0.06 : 0;
      if (m.st === 'jump') {
        const q = Math.min(1, m.jt);
        b.body.scale.y = q > 0.9 ? 0.8 : 1.06;
      }
    } else if (k === 1) {
      a.pose({ t: time * 0.5, run: m.st === 'dash' ? 1 : 0.2 });
      const f = m.st === 'dash' ? Math.sin(time * 26) * 0.28 - 0.35 : Math.sin(time * 7) * 0.5 + 0.18;
      b.armL.rotation.z = f;
      b.armR.rotation.z = -f;
      b.body.rotation.x = m.st === 'dash' ? 0.35 : m.st === 'aim' ? -0.25 : 0.05;
    } else if (k === 3) {
      const j = m.jab > 0 ? 1 - m.jab / 0.7 : -1;
      a.pose({ t: time, run: m.st === 'snap' ? 1 : Math.min(1, (m.mv || 0) / 3), attack: j >= 0 ? j : m.st === 'snap' ? 0.5 : -1, style });
      if (m.st === 'aim') b.body.position.x += Math.sin(time * 60) * 0.06;
      b.root.visible = m.y > -2.9;
    } else if (k === 4) {
      const q = m.T ? clamp(1 - m.t / m.T, 0, 0.99) : 0;
      a.pose({
        t: time * 0.8,
        run: Math.min(1, m.mv / 3),
        attack: m.st === 'slam' ? (q < 0.6 ? q * 0.5 : 0.35 + (q - 0.6) * 1.6) : m.st === 'line' ? q * 0.34 : m.st === 'spin' ? 0.05 : m.st === 'whirl' ? 0.5 : -1,
        style: m.st === 'whirl' ? 'spin' : m.st === 'spin' ? 'swing' : 'slam',
      });
    } else if (k === 5) {
      a.pose({ t: time * 0.7, run: Math.min(1, (m.mv || 0) / 5) });
      const up = m.up || [0, 0];
      for (const [arm, s] of [[b.armL, 0], [b.armR, 1]]) {
        const u = up[s];
        arm.userData.at = arm.userData.at || arm.position.clone();
        arm.position.copy(arm.userData.at);
        arm.position.y += u * 1.5 + Math.sin(time * 2.2 + s * 2) * 0.1;
        arm.position.z += 0.25 - u * 0.5;
        arm.rotation.set(-u * 0.9 + Math.sin(time * 1.7 + s) * 0.08, 0, (s ? 1 : -1) * 0.12);
      }
    } else a.pose({ t: time * 0.5, attack: m.st === 'lunge' ? 0.5 : -1, style });
    return a.hit(clamp(m.hit * 7, 0, 0.3));
  }
  const over = m.dz > 0 && (m.k === 'scarab' || m.k === 'shardling');
  b.root.rotation.z = over ? Math.PI : 0;
  b.root.position.y = over ? 0.62 : 0;
  if (m.dz > 0) {
    b.root.visible = true;
    a.pose({ t: over ? time * 1.3 : time * 0.5, run: over ? 0.9 : 0, attack: -1, style });
    if (!over) b.body.rotation.set(0.12, 0, Math.sin(time * 5 + m.ph) * 0.2);
    /* a ring of stars */
    for (let k = 0; k < 3; k++) {
      const q = time * 5 + (k / 3) * TAU;
      put(m.x + Math.sin(q) * 0.42, m.y + (over ? 0.95 : 1.35), m.z + Math.cos(q) * 0.42, 0.15, 2.2, 1.7, 0.5, 1, 1);
    }
    return a.hit(clamp(m.hit * 7, 0, 1));
  }
  if (m.k === 'husk' || m.k === 'rime') {
    style = 'slam';
    if (m.st === 1) attack = 0.35 * (1 - m.wt / 0.42);
    else if (m.st === 2) attack = 0.35 + 0.65 * (1 - Math.max(0, m.wt) / 0.32);
  } else if (m.k === 'gloop') run = 0;
  else if (m.k === 'spore') {
    if (m.st) attack = clamp(1 - m.t / 0.5, 0, 0.99);
  } else if (m.k === 'scarab' || m.k === 'shardling') {
    if (m.st && m.wt <= 0.55) attack = 0.5;
  } else if (m.k === 'wisp') {
    if (m.t < 0.35 && m.seen > 0) attack = 1 - m.t / 0.35;
  } else if (m.k === 'gnaw') b.root.visible = m.y > -1.9;
  else if (m.k === 'shade') {
    if (m.seen > 0 && m.t < 0.35) attack = 1 - m.t / 0.35;
  } else if (m.k === 'thorn') {
    style = 'slam';
    if (m.st) attack = clamp(1 - m.wt / 1.4, 0, 0.99);
  } else if (m.k === 'cinder') {
    style = 'slam';
    if (m.seen > 0 && m.t > 1.75) attack = 1 - (m.t - 1.75) / 0.65;
  }
  a.pose({ t, run, attack, style });
  if ((m.k === 'scarab' || m.k === 'shardling') && m.st && m.wt > 0.55) b.body.position.x += Math.sin(time * 60) * 0.05;
  if (m.hit > 0) {
    const q = m.hit / 0.16;
    b.body.scale.x *= 1 + 0.24 * q;
    b.body.scale.z *= 1 + 0.24 * q;
    b.body.scale.y *= 1 - 0.22 * q;
  }
  a.hit(clamp(m.hit * 7, 0, 1));
}
/* from the tip of the rod to the float, hanging loose unless something is on it */
function drawLine() {
  const l = line,
    X = l.px ?? l.sx,
    Z = l.pz ?? l.sz,
    x = P.x + Math.sin(P.yaw) * 1.3,
    z = P.z + Math.cos(P.yaw) * 1.3,
    y = 0.62,
    tight = l.st === 'reel' && (inp.use || l.pull),
    n = 26,
    v = lightAt(X, Z),
    c = tight && l.s > 0.55 ? [1.5, 0.4, 0.3] : [0.35 + v[0], 0.35 + v[1], 0.35 + v[2]];
  l.m.position.set(X, l.y, Z);
  l.m.rotation.z = l.st === 'reel' ? Math.sin(time * 12) * 0.35 : Math.sin(time * 2) * 0.12;
  for (let i = 0; i <= n; i++) {
    const q = i / n;
    put(lerp(x, X, q), lerp(y, l.y + 0.36, q) - (tight ? 0 : Math.sin(q * Math.PI) * 0.16), lerp(z, Z, q), 0.035, ...c, 0.9, 0);
  }
}
function visuals(dt) {
  const b = Math.max(0, bio);
  if (mode === 'play') keeper(dt);
  else stage.miner({ suit: 0 }, null).root.visible = false;
  if (mode !== 'play') stage.swing(0, 0, 0, 0, 0);
  if (line) drawLine();
  /* a cloud you can see the edge of; it turns orange once something has lit it */
  for (const g of gas)
    for (let k = 0; k < 13; k++) {
      const a2 = k * 2.4 + time * (k % 2 ? 0.35 : -0.25),
        r = k < 9 ? g.r * 0.86 : g.r * 0.4,
        e = Math.min(1, g.t * 1.5) * (0.8 + 0.2 * Math.sin(time * 3 + k)),
        c = g.lit ? [0.9, 0.34, 0.06] : [0.1, 0.46, 0.13];
      put(g.x + Math.sin(a2) * r, 0.45 + 0.2 * Math.sin(time * 1.3 + k * 2), g.z + Math.cos(a2) * r, 1.15, c[0] * e, c[1] * e, c[2] * e, 0.62, 2);
    }
  for (const m of mobs) posing(m);
  /* a little light over anybody who has something for you */
  for (const f of folk)
    if (f.rig && f.g >= READY) {
      const y = 1.95 + (calm ? 0 : Math.sin(time * 3 + f.k) * 0.08);
      put(f.x, y, f.z, 0.7, 0.5, 0.4, 0.12, 1, 2);
      put(f.x, y, f.z, 0.2, 2.2, 1.7, 0.5, 1, 1);
    }
  for (const f of folk) if (f.rig) stage.pose(f.rig, { t: time + f.k * 3, run: Math.min(1, (f.mv || 0) / 2.6) });
  if (petA) petA.a.pose({ t: time * (petA.fly ? 0.8 : 1), run: petA.mv ? 1 : 0, attack: petA.bite > 0 ? 1 - petA.bite / 0.25 : -1, style: 'bite' });
  for (const m of marks) {
    stage.mark(m.x, m.z, m.r, 1 - m.t / m.T);
    if (m.rock && m.t < 0.45) stage.show('chunk', m.x, m.t * 16, m.z, m.x * 9);
  }
  for (const s of shots) if (s.glow) put(s.x, s.y, s.z, 0.8, s.c[0] * 0.7, s.c[1] * 0.7, s.c[2] * 0.7, 1, 2);
  const n = hearts[0] + hearts[1] + hearts[2],
    w = awake,
    near = !deep && Math.hypot(CA.x - MID, CA.z - MID) < 24;
  if (near) {
    stage.root.step(time, hearts, w, known.dawn ? 1 : 0);
    if (Math.random() < dt * (5 + n * 7 + w * 30)) {
      const a = rnd(TAU),
        r = rnd(0.5, 3 + w * 5);
      puff(MID + 0.5 + Math.cos(a) * r, rnd(0.1, 2.4), MID + 0.5 + Math.sin(a) * r, {
        vy: rnd(0.2, 0.7),
        vx: rnd(-0.2, 0.2),
        l: rnd(1.5, 3),
        s: rnd(0.05, 0.1),
        r: 0.8,
        gg: 1.5,
        b: 0.4,
        add: 1,
        sl: 1,
      });
    }
  }
  stage.root.group.visible = near;
  /* air: each country has something floating in it */
  if (!calm) {
    const cx = rnd(view.x0, view.x1),
      cz = rnd(view.z0, view.z1),
      v = lightAt(cx, cz),
      L = v[0] + v[1] + v[2],
      f = WET[b];
    if (Math.random() < dt * f[0] * 1.6 && stage.sees(cx, cz)) {
      const g = b === 2 || b > 4 ? 0.55 : Math.min(0.7, L * 0.5);
      if (g > 0.03)
        puff(cx, b === 4 ? rnd(1.5, 3) : rnd(0.2, 1.5), cz, {
          vx: rnd(-0.3, 0.3),
          vz: rnd(-0.2, 0.2),
          vy: b === 4 ? -0.5 : b === 6 ? rnd(0.5, 1.1) : rnd(-0.05, 0.18),
          l: rnd(2, 4),
          s: b === 2 ? rnd(0.05, 0.1) : rnd(0.04, 0.08),
          r: f[1] * g,
          gg: f[2] * g,
          b: f[3] * g,
          add: 1,
          sl: 1,
        });
    }
    for (let n = 0; n < 6; n++) {
      const i = Math.floor(rnd(view.x0, view.x1)),
        j = Math.floor(rnd(view.z0, view.z1));
      if (lqAt(i, j) === 2 && !cube(i, j) && Math.random() < 0.35)
        puff(i + rnd(1), 0, j + rnd(1), {
          vy: rnd(0.8, 2.2),
          vx: rnd(-0.3, 0.3),
          l: rnd(0.6, 1.4),
          s: rnd(0.05, 0.1),
          r: 2,
          gg: 0.6,
          b: 0.1,
          add: 1,
        });
    }
  }
  /* flames and smoke near what makes them */
  for (let j = Math.floor(view.z0); j < view.z1; j++)
    for (let i = Math.floor(view.x0); i < view.x1; i++) {
      const t = at(i, j);
      if (wet.size && wet.has(j * WW + i)) stage.show('wet', i + 0.5, 0.012, j + 0.5);
      if (t === 19) {
        const n = cube(i, j - 1),
          w = !n && cube(i - 1, j),
          x = w ? i + 0.28 : i + 0.5,
          z = n ? j + 0.28 : j + 0.5,
          y = n || w ? 1.14 : 1.28;
        put(x, y, z, 1.9 + Math.sin(time * 11 + i * 3) * 0.15, 0.42, 0.2, 0.05, 0.55, 2);
        if (Math.random() < dt * 4)
          puff(x + rnd(-0.05, 0.05), y, z, { vy: rnd(0.5, 1.1), l: rnd(0.3, 0.7), s: rnd(0.05, 0.09), r: 1.6, gg: 0.7, b: 0.15, add: 1 });
      } else if (t === 21 && Math.random() < dt * 3)
        puff(i + 0.5, 1.65, j + 0.42, { vy: rnd(0.4, 0.8), l: 1.4, s: rnd(0.12, 0.22), r: 0.25, gg: 0.2, b: 0.18, a: 0.4 });
      else if (t === 66 && Math.random() < dt * 6)
        puff(i + rnd(0.35, 0.65), 0.4, j + rnd(0.5, 0.8), { vy: rnd(0.4, 0.9), l: rnd(0.3, 0.6), s: rnd(0.05, 0.08), r: 1.7, gg: 0.7, b: 0.15, add: 1 });
      else if (t === 47 && Math.random() < dt * 4)
        puff(i + rnd(0.3, 0.7), 1, j + rnd(0.3, 0.7), { vy: rnd(0.4, 0.8), l: 1.3, s: rnd(0.08, 0.16), r: 0.6, gg: 0.55, b: 0.5, a: 0.35 });
      else if (t === 50) {
        const q = beat(i, j);
        if (q < UP) stage.show('spikes', i + 0.5, -0.56 + 0.56 * Math.min(1, q * 9, (UP - q) * 6), j + 0.5);
      } else if (t === 48 && Math.random() < dt * 2.5)
        puff(i + rnd(1), 0.2, j + rnd(1), { vy: rnd(0.4, 0.9), l: 1.6, s: 0.06, r: 0.4, gg: 1.4, b: 1.2, add: 1, sl: 1 });
      else if (t === 29 && Math.random() < dt * 0.5)
        puff(i + rnd(1), 0.4, j + rnd(1), { vy: rnd(0.2, 0.5), l: 1.6, s: 0.06, r: 0.3, gg: 1.3, b: 1.1, add: 1, sl: 1 });
    }
  for (const q of parts) {
    q.t += dt;
    q.vy += q.g * dt;
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.z += q.vz * dt;
    if (q.g < 0 && q.y < 0.04 && !q.add) {
      q.y = 0.04;
      q.vy *= -0.3;
      q.vx *= 0.6;
      q.vz *= 0.6;
    }
    const k = 1 - q.t / q.l;
    if (k <= 0) continue;
    if (q.add) {
      const e = q.sl ? Math.sin(Math.min(1, k) * Math.PI) : k;
      put(q.x, q.y, q.z, q.s, q.r * e, q.gg * e, q.b * e, q.a, 1);
    } else {
      const v = lightAt(q.x, q.z);
      put(q.x, q.y, q.z, q.s * (k < 0.3 ? k / 0.3 : 1), q.r * (v[0] + 0.06), q.gg * (v[1] + 0.06), q.b * (v[2] + 0.06), q.a, 0);
    }
  }
  parts = parts.filter((q) => q.t < q.l);
  /* the block under the hand */
  const tg = live() && P.dead <= 0 ? P.tg : null,
    h = bag[sel],
    k = h && I[h.id],
    bl = k && k.k === 'block';
  if (tg && k && (k.k === 'can' || k.k === 'keg')) return stage.aim(tg, 0, k.k === 'keg' || lqAt(tg[0], tg[1]) === 1 || water > 0);
  if (!tg || (k && ['sword', 'spear', 'staff'].includes(k.k)) || (!bl && (!k || (k.k !== 'pick' && k.k !== 'rod'))) || line) return stage.aim(null);
  const q = tg[1] * WW + tg[0];
  stage.aim(
    tg,
    P.dig && P.dig.q === q ? P.dig.p : 0,
    k.k === 'rod' ? lqAt(tg[0], tg[1]) === 1 || k.tier > 1 : bl ? canPlace(tg[0], tg[1], k) : D[at(tg[0], tg[1])].t <= ((k && k.tier) || 0) || !at(tg[0], tg[1]),
  );
}
const cellOut = { solid: false, clear: false, thing: false, liquid: 0, light: null },
  cellAt = (i, j) => {
    const d = D[at(i, j)];
    cellOut.solid = d.s === 1;
    cellOut.clear = !!d.cl;
    cellOut.thing = d.s === 4;
    cellOut.liquid = lqAt(i, j);
    cellOut.light = d.l;
    return cellOut;
  };
function lighting() {
  const lamps = dyn.map((d) => ({ x: d[0], z: d[1], reach: d[2], r: d[3], g: d[4], b: d[5] })),
    bodies = [];
  if (mode === 'play' && P.dead <= 0) bodies.push([P.x, P.z, 0.24]);
  for (const f of folk) if (f.rig) bodies.push([f.x, f.z, 0.22]);
  if (petA && !petA.fly) bodies.push([petA.x, petA.z, 0.16]);
  for (const m of mobs) if (m.y < 2) bodies.push([m.x, m.z, m.boss ? m.r * 0.9 : MD[m.k].r * 0.85]);
  const L = stage.lamp,
    on = mode === 'play' && P.dead <= 0;
  L.beam.set(P.x + Math.sin(P.yaw) * 0.3, P.z + Math.cos(P.yaw) * 0.3, P.yaw, fed('lamp') ? 9.5 : 7);
  L.beamPower = on ? (fed('lamp') ? 1 : 0.75) : 0;
  stage.light(CA.x, CA.z, cellAt, lamps, bodies, time, (0.34 + awake * 0.12) * (1 - 0.7 * gloom), SKY[Math.max(0, bio)]);
}

/* ---------- per frame ---------- */
let last = 0,
  slow = 0,
  cnt = 0,
  revT = 0;
/* hold a bit of the page over a spot in the world */
function pin(id, p) {
  $(id).hidden = !p;
  if (!p) return;
  const q = stage.view.toScreen(p[0], p[2], p[1]);
  $(id).style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px) translate(-50%,-100%)`;
}
function hud(dt) {
  if (sayT > 0) {
    sayT -= dt;
    if (sayT <= 0) $('say').classList.remove('on');
  }
  if (banT > 0) {
    banT -= dt;
    if (banT <= 0) $('ban').classList.remove('on');
  }
  if (hnT > 0) {
    hnT -= dt;
    $('hn').classList.toggle('on', hnT > 0);
  }
  for (const n of nums) {
    n.t += dt;
    const q = stage.view.toScreen(n.x, n.y + n.t * 1.1, n.z);
    n.e.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px) translate(-50%,-50%) scale(${n.t < 0.1 ? 0.6 + n.t * 6 : 1.2 - Math.min(0.2, (n.t - 0.1) * 0.8)})`;
    n.e.style.opacity = n.t > 0.6 ? 1 - (n.t - 0.6) / 0.35 : 1;
  }
  while (nums.length && nums[0].t > 0.95) nums.shift().e.remove();
  for (const [k, f] of feed) {
    f.t -= dt;
    f.e.style.opacity = Math.min(1, f.t * 2);
    if (f.t <= 0) {
      f.e.remove();
      feed.delete(k);
    }
  }
  hurtA = Math.max(0, hurtA - dt * 2.2);
  const lo = P.hp / P.mhp < 0.3 ? 0.35 + 0.15 * Math.sin(time * 5) : 0;
  $('hurt').style.opacity = Math.max(hurtA * 0.8, mode === 'play' ? lo : 0).toFixed(2);
  $('hpb').style.transform = `scaleX(${clamp(P.hp / P.mhp, 0, 1)})`;
  txt('hpn', `${Math.ceil(P.hp)}/${P.mhp}`);
  const h = best(),
    hb = $('healb');
  hb.classList.toggle('no', !h);
  if (hb.dataset.k !== (h || '')) {
    hb.dataset.k = h || '';
    hb.querySelector('img').src = icon(h || 'berry');
  }
  const hc = h ? String(count(h)) : '0';
  if (hb.lastElementChild.textContent !== hc) hb.lastElementChild.textContent = hc;
  $('meal').hidden = !meals;
  if (meals) {
    if ($('meal').dataset.k !== meals.id) {
      $('meal').dataset.k = meals.id;
      $('meal').firstElementChild.src = icon(meals.id);
    }
    const f = Object.keys(I[meals.id].fed),
      s = Math.ceil(meals.t);
    txt('mealt', `${f.length > 2 ? 'Feasted' : f.length > 1 ? I[meals.id].n : FED[f[0]]} ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);
  }
  /* what E would do from here, and where the goal is */
  let [who, thing] = isT || panel || boss || P.dead ? [] : inReach();
  /* the altars mean nothing until there is something to put on them */
  if (thing && at(...thing) === 32 && !bag.some((b) => b && /^heart\d|^dawn$/.test(b.id))) thing = null;
  pin('tip', who ? [who.x, who.z, 2.1] : thing && [thing[0] + 0.5, thing[1] + 0.5, 1.5]);
  if (who || thing) {
    txt('tipk', padOn.v ? 'A' : 'E');
    txt('tipn', who ? (who.who || FOLK[who.k]).n : at(...thing) >= 99 ? (Object.keys(stands).filter((k) => Math.hypot(stands[k][0] - thing[0], stands[k][1] - thing[1]) < 2).map((k) => WONDER[k][0])[0] || '') : D[at(...thing)].n);
  }
  pin('mark', !panel && !P.dead && goalAt && Math.hypot(goalAt[0] - P.x, goalAt[1] - P.z) > 1.8 && [goalAt[0], goalAt[1], goalAt[2] + (calm ? 0 : Math.abs(Math.sin(time * 4)) * 0.2)]);
  const l = line && (line.st === 'bite' || line.st === 'reel') ? line : null;
  $('reel').hidden = !l;
  if (l) {
    const q = stage.view.toScreen(l.x, 1.1, l.z),
      r = l.st === 'reel';
    $('reel').style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px) translate(-50%,-100%)`;
    $('reel').className = r ? (l.pull ? 'pull' : '') : 'bite';
    txt('rlt', r ? (l.pull ? 'Let go' : 'Hold') : isT ? 'Now!' : 'Click!');
    $('rlp').style.transform = `scaleX(${r ? l.p.toFixed(3) : 0})`;
    $('rls').style.transform = `scaleX(${r ? l.s.toFixed(3) : 0})`;
  }
  $('bossb').hidden = !boss;
  if (boss) {
    txt('bn', boss.n);
    $('bh').style.transform = `scaleX(${clamp(boss.m.hp / boss.m.mhp, 0, 1)})`;
  }
}
function frame(dt) {
  time += dt;
  pad(dt);
  stage.begin();
  if (live()) {
    readIn();
    const n = dt > 0.022 ? 2 : 1;
    if (still > 0) still -= dt;
    else for (let i = 0; i < n; i++) step(dt / n);
    if (P.sw === 1 && P.swd === 0.8 && P.cd > 0.25) shake = Math.max(shake, 0.1);
  } else if (mode === 'menu') dyn = [rootLight()];
  camera(dt);
  /* somewhere new: the ground is cut over a few frames, in the dark, instead of in one long one */
  if (mode === 'menu') stage.build(!shown);
  else {
    const whole = stage.build(false, shown === 1 ? 5 : 11);
    if (shown !== 1) {
      if (whole) shown = 1;
      else {
        shown = 2;
        P.inv = Math.max(P.inv || 0, 0.5);
      }
      $('veil').className = whole ? '' : 'on';
    }
  }
  if (mode === 'menu') shown = 1;
  lighting();
  visuals(dt);
  if (uiDirty) {
    uiDirty = false;
    for (const b of bag) if (b) known[b.id] = 1;
    drawBar();
    drawBag();
  }
  if (mode === 'play') {
    hud(dt);
    revT -= dt;
    if (revT < 0) {
      revT = 0.22;
      reveal();
      if (panel !== 'map') drawMini();
      goals();
      const b = bioAt(Math.floor(P.x), Math.floor(P.z));
      known['r' + b] = 1;
      if (b !== bio && !boss) {
        bio = b;
        banner(BIO[b].n, BIO[b].s, 2.8);
      }
    }
    if (!panel) {
      saveT += dt;
      if (saveT > 25) save();
    }
  } else bio = 0;
  music();
  gloom += ((ev && ev.k === 'dark' ? 1 : 0) - gloom) * Math.min(1, dt * 1.5);
}
let eased = 0;
function loop(t) {
  requestAnimationFrame(loop);
  const raw = (t - last) / 1000;
  last = t;
  if (document.hidden || mode === 'lost') return;
  frame(clamp(raw, 0.001, 0.04));
  stage.render();
  if (raw < 0.2) {
    slow += raw;
    cnt++;
    if (cnt >= 90) {
      if (slow / cnt > (eased > 1 ? 0.037 : 0.024) && eased < 3) {
        stage.ease(++eased);
        opt.thrift = eased;
        saveOpt();
      }
      slow = cnt = 0;
    }
  }
}
hasSave = loadWorld();
if (!hasSave) {
  /* the world last played may be gone while another is still there */
  const n = worlds().findIndex(Boolean);
  if (n >= 0 && n !== (opt.slot | 0)) {
    opt.slot = n;
    hasSave = loadWorld();
  }
}
/* start a step better than last time, in case that was only a bad moment */
if (opt.thrift > 1) stage.ease((eased = Math.min(3, opt.thrift - 1)));
if (!hasSave) freshWorld(1 + Math.floor(Math.random() * 1e8));
toMenu();
muteSync();
if (location.hash === '#dev')
  window.DR = {
    P,
    inp,
    stage,
    frame,
    step,
    give,
    setTile,
    freshWorld,
    startPlay,
    toMenu,
    save,
    loadWorld,
    spawn,
    summon,
    openPanel,
    closePanel,
    keys,
    ptr,
    CA,
    at,
    flAt,
    lqAt,
    bioAt,
    make,
    REC,
    I,
    D,
    GOALS,
    hurtMob,
    place,
    interact,
    stations,
    select,
    makeWorld,
    recs,
    pickTile,
    readIn,
    drop,
    use(v) {
      ptr.down = v;
      ptr.on = false;
    },
    travel,
    eat,
    fed,
    climb,
    spots,
    halls,
    unspent,
    startTrial,
    entries,
    PAGES,
    get goalAt() {
      return goalAt;
    },
    opt,
    startEvent,
    endEvent,
    askOf,
    askClick,
    get asks() {
      return asks;
    },
    get trial() {
      return trial;
    },
    get ev() {
      return ev;
    },
    hide,
    nests,
    wonders,
    WONDER,
    get stands() {
      return stands;
    },
    get snug() {
      return snug;
    },
    get rested() {
      return rested;
    },
    fill: () => (water = 12),
    daze,
    breakTile,
    get shots() {
      return shots;
    },
    upset,
    listen,
    get gas() {
      return gas;
    },
    get later() {
      return later;
    },
    set evT(v) {
      evT = v;
    },
    worlds,
    opt,
    MD,
    get deep() {
      return deep;
    },
    get other() {
      return other;
    },
    SETS,
    PLAN,
    room,
    openTrade,
    call,
    wet,
    get folk() {
      return folk;
    },
    get cots() {
      return cots;
    },
    get pet() {
      return petA;
    },
    get water() {
      return water;
    },
    get wet2() {
      return wet;
    },
    get dyed() {
      return dyed;
    },
    vaults,
    get bossDown() {
      return bossDown;
    },
    get seen() {
      return seen;
    },
    wear,
    takeOff,
    get line() {
      return line;
    },
    get ways() {
      return ways;
    },
    get meals() {
      return meals;
    },
    get skill() {
      return skill;
    },
    get shots() {
      return shots;
    },
    get marks() {
      return marks;
    },
    setAim(a) {
      P.aim = a;
    },
    get mobs() {
      return mobs;
    },
    get boss() {
      return boss;
    },
    get bag() {
      return bag;
    },
    get drops() {
      return drops;
    },
    get goal() {
      return goal;
    },
    get hearts() {
      return hearts;
    },
    get known() {
      return known;
    },
    get own() {
      return own;
    },
    get parts() {
      return parts;
    },
    get tl() {
      return tl;
    },
    get lq() {
      return lq;
    },
    get fl() {
      return fl;
    },
    get mode() {
      return mode;
    },
    get bio() {
      return bio;
    },
    set shake(v) {
      shake = v;
    },
    set awake(v) {
      awake = v;
    },
    lightAt,
    eased: () => eased,
  };
requestAnimationFrame((t) => {
  last = t;
  frame(0.016);
  stage.render();
  $('load').style.opacity = 0;
  setTimeout(() => {
    if (mode !== 'lost') $('load').hidden = true;
  }, 700);
  loop(t);
});
