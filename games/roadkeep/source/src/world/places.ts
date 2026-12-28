import type { PlaceName } from './stages';

// What each country is made of.

type Three = [number, number, number];
export interface Place {
  name: PlaceName; title: string;
  /** Water level in voxels, and whether its banks drop straight down. */
  level: number; cliff: boolean; ice: boolean;
  grass: Three; lush: Three; gold: Three;
  /** Light and dark strokes for each of the three. */
  strokes: [number, number][];
  dirt: Three; rut: [number, number]; rim: number; pebbles: Three; pave: number[]; joint: number;
  soil: Three; loam: [number, number]; rock: number[]; crack: number; hang: [number, number]; sand: [number, number]; bed: Three; furrow: [number, number];
  water: [string, string, string];
  sun: number; power: number; from: Three; sky: number; ground: number; ambient: number; back: number; tint: number;
  trees: [string, number][]; cold: string[]; tufts: string[]; bushes: string[];
}
export const PLACES: Record<PlaceName, Place> = {
  meadow: {
    name: 'meadow', title: 'The Meadows', level: -4, cliff: false, ice: false,
    grass: [0x6cb23e, 0x64a83b, 0x74ba43], lush: [0x4f9a42, 0x478f3f, 0x57a347], gold: [0x9cc94a, 0x94c046, 0xa6d152], strokes: [[0x94d056, 0x529434], [0x74b84e, 0x3a7c3a], [0xc4e46c, 0x7eae3e]],
    dirt: [0xd8b078, 0xcfa56c, 0xe0ba84], rut: [0xc0925c, 0xb88a56], rim: 0xb98c5a, pebbles: [0xefe0c0, 0xa88460, 0xc8b496], pave: [0xd6c6a6, 0xc8b696, 0xe2d4b6, 0xbcaa8c], joint: 0xa08a68,
    soil: [0xa06a42, 0x94603c, 0xac764c], loam: [0x7c4c36, 0x724432], rock: [0x9a94a4, 0x8a8496, 0xaaa4b2, 0x7c768a], crack: 0x5e5668, hang: [0x86c84c, 0x4c8c38], sand: [0xe6cf98, 0xdcc48c], bed: [0x4f8f88, 0x478480, 0x5a9a8e], furrow: [0x8a5a3a, 0xb58a4c],
    water: ['.10, .52, .58', '.03, .25, .47', '.32, .74, .78'],
    sun: 0xffedc8, power: 3.3, from: [-9, 25, 19], sky: 0xbcd4ff, ground: 0x8f8a62, ambient: 1.5, back: 0x4f9a42, tint: 0xffffff,
    trees: [['tree0', 0.4], ['tree1', 0.28], ['tree2', 0.2], ['tree4', 0.12]], cold: ['pine0', 'pine1'], tufts: ['tuft1', 'tuft2', 'tuft3', 'tuft4'], bushes: ['bush0', 'bush2'],
  },
  coast: {
    name: 'coast', title: 'The Coast', level: -26, cliff: true, ice: false,
    grass: [0xb4b45c, 0xaaaa54, 0xbebc66], lush: [0x8ca050, 0x83964a, 0x96aa58], gold: [0xdcc678, 0xd4bc6e, 0xe4d084], strokes: [[0xd0cc78, 0x929448], [0xaaba66, 0x728442], [0xf0e09c, 0xbca45a]],
    dirt: [0xf0dcb4, 0xe8d0a4, 0xf6e6c4], rut: [0xdcc090, 0xd4b684], rim: 0xcfae7c, pebbles: [0xffffff, 0xc4a888, 0xe8c8b0], pave: [0xf4ece0, 0xe8dccc, 0xfcf6ec, 0xdccebc], joint: 0xc0a888,
    soil: [0xe8c89c, 0xdebb8c, 0xf0d4ac], loam: [0xd8a87c, 0xce9c70], rock: [0xf4e6d0, 0xe8d6bc, 0xfcf2e2, 0xdcc6a8], crack: 0xb89878, hang: [0xd4cc70, 0x98984c], sand: [0xfaecc4, 0xf2e0b4], bed: [0x3fa8a0, 0x379c98, 0x4cb8ac], furrow: [0x9c7050, 0xc49a6c],
    water: ['.10, .70, .70', '.01, .26, .52', '.60, .95, .92'],
    sun: 0xffd9a0, power: 3.5, from: [-15, 21, 17], sky: 0xb0d8ff, ground: 0xb08a6a, ambient: 1.45, back: 0x1c7a9c, tint: 0xfff6ec,
    trees: [['olive', 0.36], ['umbrella', 0.34], ['cypress', 0.3]], cold: ['cypress', 'umbrella'], tufts: ['tuft6', 'tuft1', 'tuft3', 'tuft6'], bushes: ['bush3', 'bush4'],
  },
  snow: {
    name: 'snow', title: 'The Snows', level: -5, cliff: false, ice: true,
    grass: [0xe4ecfa, 0xdce6f6, 0xecf2fc], lush: [0xc8d8f0, 0xc0d0ec, 0xd0def4], gold: [0xf6f8fe, 0xf0f4fc, 0xfcfdff], strokes: [[0xffffff, 0xc4d4ee], [0xe0eafa, 0xaabfe2], [0xffffff, 0xdce6f6]],
    dirt: [0xa89c9c, 0x9e9294, 0xb2a6a4], rut: [0x8a7e86, 0x82767e], rim: 0xccd4e6, pebbles: [0xe8eef8, 0x746a78, 0xc0bcc8], pave: [0xb0b0c0, 0xa2a2b4, 0xbebecc, 0x9696aa], joint: 0x747488,
    soil: [0x7c7084, 0x72667a, 0x867a8e], loam: [0x5e546c, 0x564c64], rock: [0x8a90ac, 0x7c82a0, 0x9aa0ba, 0x70769a], crack: 0x4c5070, hang: [0xffffff, 0xd8e4f6], sand: [0xd4e0f2, 0xc8d6ee], bed: [0x5a94b8, 0x5088ae, 0x68a2c4], furrow: [0x8a7e86, 0xb8b0b8],
    water: ['.58, .82, .94', '.24, .52, .76', '.95, 1., 1.'],
    sun: 0xffcfa8, power: 2.7, from: [-19, 17, 12], sky: 0xa8b8ff, ground: 0x7c7cb4, ambient: 1.5, back: 0xa8bcdc, tint: 0xf6f4ff,
    trees: [['frost', 0.3], ['spruce0', 0.4], ['spruce1', 0.3]], cold: ['spruce0', 'spruce1'], tufts: ['tuft7', 'tuft8', 'tuft7', 'tuft8'], bushes: ['bush5', 'bush6'],
  },
};
