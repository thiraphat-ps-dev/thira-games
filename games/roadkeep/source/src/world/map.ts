import * as THREE from 'three';
import { PLACES, type Place } from './places';
import type { Pt, Stage } from './stages';
import { clamp, ease, hash, soft } from '../engine/noise';
import { S } from '../engine/vox';

// The lie of the land. Places are planned the way they look on screen: u runs to
// the right and v away from the viewer; the world itself is turned 45 degrees.

const R = Math.SQRT1_2;
export const uv = (u: number, v: number): [number, number] => [R * (u - v), -R * (u + v)];
export const toU = (x: number, z: number) => R * (x - z);
export const toV = (x: number, z: number) => -R * (x + z);

/** Half the size of the field, in u and v, a little more than can ever be seen. */
export let LAND: Place;
export const HALF_U = 20.5, HALF_V = 19;
export const CASTLE = { x: 0, z: 0 };
export interface Bridge { x: number; z: number; along: 'x' | 'z' }
export let BRIDGES: Bridge[] = [];
export let ROADS: { at: [number, number][]; length: number }[] = [];
export let STAGE: Stage;

const spline = (pts: [number, number][], n: number) => {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  c.arcLengthDivisions = 800;
  return { at: c.getSpacedPoints(n).map((p) => [p.x, p.z] as [number, number]), length: c.getLength() };
};
const wide = (pts: Pt[], river: boolean) => pts.flatMap((p): [number, number][] => {
  if (p[0] === 'gate') return [[CASTLE.x, CASTLE.z + 2.8], [CASTLE.x, CASTLE.z + 1.7]];
  if (p[0] !== 'b') return [uv(p[0], p[1] as number)];
  // A road crosses along the bridge, a river across it; +1 is towards the right of the screen.
  const b = BRIDGES[p[1]], k = (p[2] as number) * 1.9, z = (b.along === 'z') !== river, way = z ? (river ? k : -k) : k;
  return [-1, 0, 1].map((t) => (z ? [b.x, b.z + way * t] : [b.x + way * t, b.z]));
});

export interface Spot { x: number; z: number; y: number; dx: number; dz: number }
/** Where somebody `s` world units along a road is, and which way they face. */
export function along(road: number, s: number, side = 0, out: Spot = { x: 0, z: 0, y: 0, dx: 0, dz: 1 }): Spot {
  const { at, length } = ROADS[road], n = at.length - 1, f = clamp(s / length, 0, 0.99999) * n, i = Math.floor(f), t = f - i;
  const [a, b] = [at[i], at[i + 1]], [p, q] = [at[Math.max(0, i - 8)], at[Math.min(n, i + 9)]];
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
  out.dx = (q[0] - p[0]) / l; out.dz = (q[1] - p[1]) / l;
  out.x = a[0] + (b[0] - a[0]) * t + out.dz * side;
  out.z = a[1] + (b[1] - a[1]) * t - out.dx * side;
  out.y = floorAt(out.x, out.z);
  return out;
}
/** Ground, or the arch of a bridge over it. */
export function floorAt(x: number, z: number) {
  let y = heightAt(x, z);
  for (const b of BRIDGES) { const a = Math.abs(b.along === 'z' ? z - b.z : x - b.x), w = Math.abs(b.along === 'z' ? x - b.x : z - b.z); if (w < 1.2 && a < 2.3) y = Math.max(y, 0.06 + 0.4 * Math.cos((a / 2.3) * Math.PI * 0.5)); }
  return y;
}
/** The nearest place on any road: which road, and how far along it. */
export function onRoad(x: number, z: number) {
  let best = { road: 0, s: 0, d: 1e9 };
  ROADS.forEach((r, road) => r.at.forEach(([a, b], i) => { const d = Math.hypot(a - x, b - z); if (d < best.d) best = { road, s: (i / (r.at.length - 1)) * r.length, d }; }));
  return best;
}

// ------------------------------------------------------------------- grids

export const X0 = -28, Z0 = -28, SIZE = 56 / S;
const far = () => new Float32Array(SIZE * SIZE).fill(9);
const toRoad = far(), toGate = far(), toRiver = far();
function trace(pts: [number, number][], out: Float32Array, reach: number, left?: Float32Array, length = 0) {
  const r = Math.ceil(reach / S);
  pts.forEach(([x, z], k) => {
    const [cx, cz] = [Math.round((x - X0) / S), Math.round((z - Z0) / S)];
    for (let j = Math.max(0, cz - r); j <= Math.min(SIZE - 1, cz + r); j++) for (let i = Math.max(0, cx - r); i <= Math.min(SIZE - 1, cx + r); i++) {
      const d = Math.hypot(X0 + (i + 0.5) * S - x, Z0 + (j + 0.5) * S - z), q = i + SIZE * j;
      if (d < out[q]) { out[q] = d; if (left) left[q] = (1 - k / (pts.length - 1)) * length; }
    }
  });
}
const cell = (x: number, z: number) => clamp(Math.floor((x - X0) / S), 0, SIZE - 1) + SIZE * clamp(Math.floor((z - Z0) / S), 0, SIZE - 1);
export const roadAt = (x: number, z: number) => toRoad[cell(x, z)];
export const riverAt = (x: number, z: number) => toRiver[cell(x, z)];
export const RIVER = toRiver;

// ------------------------------------------------------------------- places

/** Where towers may stand: beside the road, just off its edge. */
export let PLOTS: { x: number; z: number }[] = [];
export let MILL: { x: number; z: number } | null = null;
export let HOMES: { x: number; z: number; turn: number }[] = [];
export let FIELDS: { x: number; z: number; w: number; d: number }[] = [];

const snap = (v: number) => Math.round(v / S) * S;
/** The spots beside the bends, where a tower sees the most road, none too near another. */
function findPlots(n: number) {
  const list: { x: number; z: number; score: number }[] = [], [cu, cv] = STAGE.castle;
  ROADS.forEach((r, k) => {
    const steps = Math.floor(r.length / 0.4);
    for (let i = 0; i < steps; i++) for (const side of [-1.82, 1.82]) {
      const p = along(k, i * 0.4, side), u = toU(p.x, p.z), v = toV(p.x, p.z);
      if (Math.abs(u) > 15.6 || v < -11 || v > 10.6 || roadAt(p.x, p.z) < 1.72 || riverAt(p.x, p.z) < 2.75) continue;
      if (Math.max(Math.abs(p.x - CASTLE.x) - 3.5, Math.abs(p.z - CASTLE.z) - 3.1) < 1.15 || (Math.abs(u - cu) < 5 && v > cv - 1)) continue;
      if (BRIDGES.some((b) => Math.hypot(b.x - p.x, b.z - p.z) < 2.6)) continue;
      let score = 0;
      ROADS.forEach((q) => { for (let j = 0; j < q.at.length; j += 9) { const d = Math.hypot(q.at[j][0] - p.x, q.at[j][1] - p.z); if (d < 4) score += 1 + (4 - d) * 0.12; } });
      list.push({ x: p.x, z: p.z, score: score / Math.sqrt(ROADS.length) });
    }
  });
  const out: { x: number; z: number }[] = [];
  while (out.length < n) {
    let best: (typeof list)[0] | null = null, top = 0;
    // A little is lost for every neighbour, so they spread along the whole road.
    for (const c of list) { const near = Math.min(99, ...out.map((o) => Math.hypot(o.x - c.x, o.z - c.z))); if (near < 2.7) continue; const s = c.score * Math.min(1, near / 7.5); if (s > top) { top = s; best = c; } }
    if (!best) break;
    out.push({ x: snap(best.x), z: snap(best.z) });
  }
  return out;
}
export const inField = (x: number, z: number, room = 0) => FIELDS.findIndex((f) => Math.abs(x - f.x) < f.w / 2 + room && Math.abs(z - f.z) < f.d / 2 + room);
/** Would something this tall, standing here, hide the road or a plot from the camera? */
export const hides = (x: number, z: number, tall: number) => {
  for (let k = 0.7; k < tall * 1.19; k += 0.35) { const a = x - R * k, b = z - R * k; if (roadAt(a, b) < 1.15 || PLOTS.some((p) => Math.hypot(p.x - a, p.z - b) < 1.35)) return true; }
  return false;
};
/** Keeps clear of everything built, in world units. */
export function free(x: number, z: number) {
  let d = Math.min(9, Math.max(Math.abs(x - CASTLE.x) - 3.4, Math.abs(z - CASTLE.z) - 3));
  for (const p of PLOTS) d = Math.min(d, Math.hypot(x - p.x, z - p.z) - 0.95);
  for (const p of HOMES) d = Math.min(d, Math.hypot(x - p.x, z - p.z) - 1.5);
  for (const f of FIELDS) d = Math.min(d, Math.max(Math.abs(x - f.x) - f.w / 2, Math.abs(z - f.z) - f.d / 2) - 0.3);
  return MILL ? Math.min(d, Math.hypot(x - MILL.x, z - MILL.z) - 1.3) : d;
}

/** Lay out one stage. Everything above reads the last one laid out. */
export function layOut(stage: Stage) {
  STAGE = stage; LAND = PLACES[stage.place];
  [CASTLE.x, CASTLE.z] = uv(...stage.castle).map(snap);
  BRIDGES = (stage.bridges ?? []).map(([u, v, along]) => ({ x: snap(uv(u, v)[0]), z: snap(uv(u, v)[1]), along }));
  toRoad.fill(9); toRiver.fill(9); toGate.fill(99); heights.fill(-100);
  ROADS = stage.roads.map((p) => spline(wide(p, false), 1100));
  for (const r of ROADS) trace(r.at, toRoad, 3.4, toGate, r.length);
  if (stage.river) trace(spline(wide(stage.river, true), 700).at, toRiver, 4);
  if (stage.sea) for (let j = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++) { const x = X0 + (i + 0.5) * S, z = Z0 + (j + 0.5) * S, q = i + SIZE * j; toRiver[q] = Math.min(toRiver[q], Math.max(0, 1.5 + stage.sea(toU(x, z), toV(x, z)))); }
  PLOTS = []; HOMES = []; FIELDS = []; MILL = null;
  PLOTS = stage.plots ? stage.plots.map(([u, v]) => {
    let [x, z] = uv(u, v);
    for (let i = 0; i < 60; i++) {
      const d = roadAt(x, z), e = 0.06, gx = roadAt(x + e, z) - roadAt(x - e, z), gz = roadAt(x, z + e) - roadAt(x, z - e), l = Math.hypot(gx, gz) || 1, k = clamp(1.78 - d, -0.1, 0.1);
      x += (gx / l) * k; z += (gz / l) * k;
    }
    return { x: snap(x), z: snap(z) };
  }) : findPlots(stage.nPlots ?? 11);
  // Whatever would stand on a road, a plot or the water is simply left out.
  const fits = (x: number, z: number, r: number) => roadAt(x, z) > r + 0.9 && riverAt(x, z) > Math.min(3.9, r + 1.7) && free(x, z) > r - 0.4;
  if (stage.mill) { const [x, z] = uv(...stage.mill); if (fits(x, z, 1.2)) MILL = { x, z }; }
  for (const [u, v, turn] of stage.homes ?? []) { const [x, z] = uv(u, v).map(snap); if (fits(x, z, 1.4) && !hides(x, z, 1.9)) HOMES.push({ x, z, turn }); }
  for (const [u, v, w, d] of stage.fields ?? []) { const [x, z] = uv(u, v); if (fits(x, z, Math.max(w, d) / 2 - 0.2)) FIELDS.push({ x, z, w, d }); }
}

// ------------------------------------------------------------------- height

const PLATEAU = 12;
const half = (gx: number, gz: number) => 1.28 + soft(gx, gz, 22, 5) * 0.5;
export const roadHalf = (gx: number, gz: number) => 0.8 + soft(gx, gz, 9, 6) * 0.2;

function lift(gx: number, gz: number, x: number, z: number, q: number) {
  // The castle stands on steps of its own; the road climbs them as a ramp.
  const box = Math.max(Math.abs(x - CASTLE.x) - 3.3, Math.abs(z - CASTLE.z) - 2.6) + soft(gx, gz, 14, 31) * 0.7;
  let h = box < 0.1 ? PLATEAU : box < 1 ? 6 : 0;
  const ramp = Math.round((PLATEAU / 2) * ease((5 - toGate[q]) / 3.6)) * 2;
  const d = toRoad[q];
  if (d < 1.3) h = d < 1.02 || h < ramp ? ramp : h;
  return h;
}
function raw(gx: number, gz: number): number {
  const x = X0 + (gx + 0.5) * S, z = Z0 + (gz + 0.5) * S, q = gx + SIZE * gz;
  const w = half(gx, gz), dv = toRiver[q];
  if (dv < w) return dv > w - 0.13 && !LAND.cliff ? -3 : LAND.level - 5 - Math.floor(clamp((w - dv) / w) * 3);
  let h = lift(gx, gz, x, z, q);
  if (h === 0) {
    // Low grassy terraces wherever nothing else needs the ground to be flat.
    const wob = soft(gx, gz, 11, 12) * 0.6;
    const room = Math.min((toRoad[q] - 1.55 - wob) / 0.9, (dv - w - 0.5 - wob) / 0.9, (free(x, z) - 0.1 - wob * 0.6) / 0.8);
    const v = toV(x, z);
    const n = soft(gx, gz, 90, 14) * 0.7 + soft(gx, gz, 38, 15) * 0.3 + clamp((v - 6) / 14, 0, 0.35);
    const level = Math.min((n - 0.52) * 11, room);
    h = level > 0 ? Math.min(3, Math.floor(level)) * 8 : 0;
  }
  if (toRoad[q] < roadHalf(gx, gz)) h -= 1;
  return h;
}
const heights = new Int8Array(SIZE * SIZE).fill(-100);
/** Height of the top of a ground voxel column, in voxels. */
export function top(gx: number, gz: number) {
  if (gx < 0 || gz < 0 || gx >= SIZE || gz >= SIZE) return 0;
  const q = gx + SIZE * gz;
  return heights[q] === -100 ? (heights[q] = raw(gx, gz)) : heights[q];
}
export const heightAt = (x: number, z: number) => top(Math.floor((x - X0) / S), Math.floor((z - Z0) / S)) * S;
/** Level ground, for planting things that would look wrong on an edge. */
export const flat = (x: number, z: number, r: number) => {
  const h = heightAt(x, z);
  return [[r, 0], [-r, 0], [0, r], [0, -r]].every(([a, b]) => heightAt(x + a, z + b) === h);
};
export const chance = (x: number, z: number, s: number) => hash(Math.floor(x * 16), Math.floor(z * 16), s);
export { half as riverHalf };
