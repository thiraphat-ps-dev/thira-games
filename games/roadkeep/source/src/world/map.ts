import * as THREE from 'three';
import { clamp, ease, hash, soft } from '../engine/noise';
import { S } from '../engine/vox';

// The lie of the land. Places are planned the way they look on screen: u runs to
// the right and v away from the viewer; the world itself is turned 45 degrees.

const R = Math.SQRT1_2;
export const uv = (u: number, v: number): [number, number] => [R * (u - v), -R * (u + v)];
export const toU = (x: number, z: number) => R * (x - z);
export const toV = (x: number, z: number) => -R * (x + z);

/** Half the size of the field, in u and v, a little more than can ever be seen. */
export const HALF_U = 20.5, HALF_V = 19;
export const CASTLE = { x: 6.4, z: -13.4 };
const GATE_Z = CASTLE.z + 2.3;
export const BRIDGE = { x: 3.2, z: 1.06 };

const spline = (pts: [number, number][], n: number) => {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  c.arcLengthDivisions = 800;
  return { at: c.getSpacedPoints(n).map((p) => [p.x, p.z] as [number, number]), length: c.getLength() };
};
const road = spline([uv(-24, 7.4), uv(-20.5, 8), uv(-15.5, 8.8), uv(-11, 8.2), uv(-7.6, 5.2), uv(-9, 1), uv(-13, -1.3), uv(-14, -5.5), uv(-10, -8.8), uv(-5, -8.8), uv(-1.6, -6.1),
  [3.2, 3], [3.2, 1.06], [3.3, -1.6], [5, -4], [7.7, -4.9], [8.3, -7.2], [6.7, -9], [6.4, -10.6], [6.4, GATE_Z - 0.6]], 1100);
export const ROAD = road.at;
export const LENGTH = road.length;
const river = spline([uv(3, 22), uv(1.8, 16), uv(0.6, 11), uv(1.2, 6), uv(-0.2, 1.6), [2, 1.02], [4.6, 1.1], uv(5.4, -7), uv(6.4, -11), uv(9, -15), uv(10, -22)], 700);

export interface Spot { x: number; z: number; y: number; dx: number; dz: number }
/** Where somebody `s` world units along the road is, and which way they face. */
export function along(s: number, side = 0, out: Spot = { x: 0, z: 0, y: 0, dx: 0, dz: 1 }): Spot {
  const n = ROAD.length - 1, f = clamp(s / LENGTH, 0, 0.99999) * n, i = Math.floor(f), t = f - i;
  const [a, b] = [ROAD[i], ROAD[i + 1]], [p, q] = [ROAD[Math.max(0, i - 8)], ROAD[Math.min(n, i + 9)]];
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
  out.dx = (q[0] - p[0]) / l; out.dz = (q[1] - p[1]) / l;
  out.x = a[0] + (b[0] - a[0]) * t + out.dz * side;
  out.z = a[1] + (b[1] - a[1]) * t - out.dx * side;
  out.y = Math.max(heightAt(out.x, out.z), deck(out.x, out.z));
  return out;
}
/** The arch of the bridge. */
export function deck(x: number, z: number) {
  const a = Math.abs(z - BRIDGE.z);
  return Math.abs(x - BRIDGE.x) < 1.2 && a < 2.3 ? 0.06 + 0.4 * Math.cos((a / 2.3) * Math.PI * 0.5) : -9;
}

// ------------------------------------------------------------------- grids

export const X0 = -28, Z0 = -28, SIZE = 56 / S;
const far = () => new Float32Array(SIZE * SIZE).fill(9);
const toRoad = far(), roadS = new Float32Array(SIZE * SIZE), toRiver = far();
function trace(pts: [number, number][], out: Float32Array, reach: number, len?: Float32Array) {
  const r = Math.ceil(reach / S);
  pts.forEach(([x, z], k) => {
    const [cx, cz] = [Math.round((x - X0) / S), Math.round((z - Z0) / S)];
    for (let j = Math.max(0, cz - r); j <= Math.min(SIZE - 1, cz + r); j++) for (let i = Math.max(0, cx - r); i <= Math.min(SIZE - 1, cx + r); i++) {
      const d = Math.hypot(X0 + (i + 0.5) * S - x, Z0 + (j + 0.5) * S - z), q = i + SIZE * j;
      if (d < out[q]) { out[q] = d; if (len) len[q] = (k / (pts.length - 1)) * LENGTH; }
    }
  });
}
trace(ROAD, toRoad, 3.4, roadS);
trace(river.at, toRiver, 4);
const cell = (x: number, z: number) => clamp(Math.floor((x - X0) / S), 0, SIZE - 1) + SIZE * clamp(Math.floor((z - Z0) / S), 0, SIZE - 1);
export const roadAt = (x: number, z: number) => toRoad[cell(x, z)];
export const riverAt = (x: number, z: number) => toRiver[cell(x, z)];
export const RIVER = toRiver;

// ------------------------------------------------------------------- places

/** Where towers may stand: beside the road, just off its edge. */
export const PLOTS = ([uv(-16, 6), uv(-10.4, 5.6), uv(-5.6, 3.4), uv(-11.6, -3.2), uv(-11.2, -6.3), uv(-6, -6.6), uv(-2.6, -9), [5.2, 3.4], [5.4, -1.9], [6, -6.8]] as [number, number][]).map(([x, z]) => {
  for (let i = 0; i < 60; i++) {
    const d = roadAt(x, z), e = 0.06, gx = roadAt(x + e, z) - roadAt(x - e, z), gz = roadAt(x, z + e) - roadAt(x, z - e), l = Math.hypot(gx, gz) || 1, k = clamp(1.78 - d, -0.1, 0.1);
    x += (gx / l) * k; z += (gz / l) * k;
  }
  return { x: Math.round(x / S) * S, z: Math.round(z / S) * S };
});
export const MILL = { x: uv(-3.4, 7.2)[0], z: uv(-3.4, 7.2)[1] };
export const HOMES = [[11, -7.4, 0], [14.6, -5.2, 1], [15.2, -9.6, 0], [-5.6, 12, 1]].map(([u, v, t]) => ({ x: Math.round(uv(u, v)[0] / S) * S, z: Math.round(uv(u, v)[1] / S) * S, turn: t }));
export const FIELDS = [{ x: uv(-15.6, 1.8)[0], z: uv(-15.6, 1.8)[1], w: 3.6, d: 2.6 }, { x: uv(12.6, -12)[0], z: uv(12.6, -12)[1], w: 3, d: 4 }];
/** Would something this tall, standing here, hide the road or a plot from the camera? */
export const hides = (x: number, z: number, tall: number) => {
  for (let k = 0.7; k < tall * 1.19; k += 0.35) { const a = x - R * k, b = z - R * k; if (roadAt(a, b) < 1.15 || PLOTS.some((p) => Math.hypot(p.x - a, p.z - b) < 1.35)) return true; }
  return false;
};
export const inField = (x: number, z: number, room = 0) => FIELDS.findIndex((f) => Math.abs(x - f.x) < f.w / 2 + room && Math.abs(z - f.z) < f.d / 2 + room);
/** Keeps clear of everything built, in world units. */
export function free(x: number, z: number) {
  let d = Math.min(9, Math.max(Math.abs(x - CASTLE.x) - 3.4, Math.abs(z - CASTLE.z) - 3));
  for (const p of PLOTS) d = Math.min(d, Math.hypot(x - p.x, z - p.z) - 0.95);
  for (const p of HOMES) d = Math.min(d, Math.hypot(x - p.x, z - p.z) - 1.5);
  for (const f of FIELDS) d = Math.min(d, Math.max(Math.abs(x - f.x) - f.w / 2, Math.abs(z - f.z) - f.d / 2) - 0.3);
  return Math.min(d, Math.hypot(x - MILL.x, z - MILL.z) - 1.3);
}

// ------------------------------------------------------------------- height

export const WATER = -0.27;
const PLATEAU = 12;
const half = (gx: number, gz: number) => 1.28 + soft(gx, gz, 22, 5) * 0.5;
export const roadHalf = (gx: number, gz: number) => 0.8 + soft(gx, gz, 9, 6) * 0.2;

function lift(gx: number, gz: number, x: number, z: number, q: number) {
  // The castle stands on steps of its own; the road climbs them as a ramp.
  const box = Math.max(Math.abs(x - CASTLE.x) - 3.3, Math.abs(z - CASTLE.z) - 2.6) + soft(gx, gz, 14, 31) * 0.7;
  let h = box < 0.1 ? PLATEAU : box < 1 ? 6 : 0;
  const ramp = Math.round((PLATEAU / 2) * ease((roadS[q] - (LENGTH - 5)) / 3.6)) * 2;
  const d = toRoad[q];
  if (d < 1.3) h = d < 1.02 || h < ramp ? ramp : h;
  return h;
}
function raw(gx: number, gz: number): number {
  const x = X0 + (gx + 0.5) * S, z = Z0 + (gz + 0.5) * S, q = gx + SIZE * gz;
  const w = half(gx, gz), dv = toRiver[q];
  if (dv < w) return dv > w - 0.13 ? -3 : -9 - Math.floor(clamp((w - dv) / w) * 3);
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
export const roadLength = (gx: number, gz: number) => roadS[gx + SIZE * gz];
export { half as riverHalf };
