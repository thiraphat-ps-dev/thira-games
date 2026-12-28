import * as THREE from 'three';
import { clamp, hash, soft, stone } from '../engine/noise';
import { inkMaterial, shared, GLSL } from '../engine/ink';
import { pick, Quads, S, shift } from '../engine/vox';
import { HALF_U, HALF_V, inField, PLOTS, RIVER, riverHalf, roadHalf, SIZE, STAGE, LAND, top, toU, toV, X0, Z0 } from './map';
import { roadAt, CASTLE } from './map';

function paint(gx: number, gz: number, h: number): number {
  const r = hash(gx >> 1, gz, 2), x = X0 + (gx + 0.5) * S, z = Z0 + (gz + 0.5) * S;
  const L = LAND;
  if (h < L.level) return pick(L.bed, soft(gx, gz, 6, 3));
  if (h === -3) return pick(L.sand, r);
  const d = roadAt(x, z), w = roadHalf(gx, gz);
  const court = Math.max(Math.abs(x - CASTLE.x) - 3.3, Math.abs(z - CASTLE.z) - 2.6);
  if (d < w || court < -0.2) {
    const [id, edge] = stone(gx, gz, 6.5, 40);
    const laid = court < 0.5 || soft(gx, gz, 26, 41) > 0.62;
    if (laid) return edge < 0.9 ? L.joint : edge > 2.4 && r > 0.8 ? shift(L.pave[2], 12) : pick(L.pave, id);
    if (hash(gx >> 1, gz >> 1, 43) < 0.022) return pick(L.pebbles, hash(gx >> 1, gz >> 1, 44));
    if (d > w - 0.1) return L.rim;
    if (Math.abs(d - 0.36) < 0.09 && soft(gx, gz, 7, 45) > 0.3) return pick(L.rut, r);
    return pick(L.dirt, soft(gx, gz, 5, 46) * 0.7 + r * 0.3);
  }
  const f = inField(x, z);
  if (f >= 0) return L.furrow[gz % 8 < 3 ? 0 : 1];
  for (const p of PLOTS) {
    const q = Math.max(Math.abs(x - p.x), Math.abs(z - p.z));
    if (q < 0.86 + soft(gx, gz, 5, 47) * 0.12) return pick(L.dirt, soft(gx, gz, 4, 48) * 0.8 + r * 0.2);
  }
  if (h % 8 === 0 || h > 0) {
    const n = soft(gx, gz, 44, 50) * 0.65 + soft(gx, gz, 13, 51) * 0.35, k = n + (r - 0.5) * 0.09;
    const w = k > 0.6 ? 2 : k < 0.38 ? 1 : 0;
    // Short strokes, as if the grass were combed by the wind.
    const blade = hash(gx + (gz >> 2), gz >> 2, 52);
    if (blade < 0.05 || blade > 0.96) return L.strokes[w][blade < 0.05 ? 0 : 1];
    return pick([L.grass, L.lush, L.gold][w], soft(gx, gz, 4, 53));
  }
  return pick(L.grass, r);
}
function side(gx: number, gz: number, y: number, h: number): number {
  const L = LAND;
  if (h < L.level) return L.bed[1];
  const under = h - 1 - y, hang = 1 + Math.floor(hash(gx, gz, 60) * 2.6);
  const cut = roadAt(X0 + gx * S, Z0 + gz * S) < 0.95;
  if (cut && h > 0) return under ? L.joint : shift(L.pave[2], 14);
  if (!cut && under < hang) return L.hang[under ? 1 : 0];
  if (L.cliff && h <= 0) {
    // Sea cliffs: pale beds of stone, tilted a little, wet at the foot.
    const bed = Math.floor((y + 60 + soft(gx + gz, 3, 26, 62) * 5) / 4), [id, edge] = stone(gx + gz, y * 1.7 + 300, 7, 63);
    if (y < L.level + 2) return 0x9c8a74;
    return edge < 0.8 ? L.crack : bed % 4 === 0 ? pick(L.loam, id) : pick(L.rock, id * 0.75 + hash(gx >> 1, y, gz >> 1) * 0.25);
  }
  if (h <= 0) return under < 4 ? pick(L.sand, hash(gx, y, gz)) : L.joint;
  const [id, edge] = stone(gx + gz, y * 1.4 + 200, 6, 61);
  if (id > 0.45) return edge < 1 ? L.crack : pick(L.rock, id * 1.8 - 0.8);
  return under > 5 ? pick(L.loam, hash(gx >> 1, y, gz >> 1)) : pick(L.soil, hash(gx >> 1, y, gz >> 1));
}

const CHUNK = 112;
const mat = inkMaterial({ ground: true });
export function buildGround(scene: THREE.Object3D) {
  const seen = (gx: number, gz: number) => Math.abs(toU(X0 + gx * S, Z0 + gz * S)) < HALF_U && Math.abs(toV(X0 + gx * S, Z0 + gz * S)) < HALF_V;
  const p = new Float64Array(12);
  const put = (a: number[]) => { for (let i = 0; i < 12; i += 3) { p[i] = X0 + a[i] * S; p[i + 1] = a[i + 1] * S; p[i + 2] = Z0 + a[i + 2] * S; } return p; };
  for (let cz = 0; cz < SIZE; cz += CHUNK) for (let cx = 0; cx < SIZE; cx += CHUNK) {
    const q = new Quads();
    for (let z = cz; z < Math.min(SIZE, cz + CHUNK); z++) {
      let run = -1, ink = 0, high = 0;
      const flush = (x: number) => { if (run >= 0) q.add(put([run, high, z, run, high, z + 1, x, high, z + 1, x, high, z]), 0, 1, 0, ink, 1, 1, 1, 1); run = -1; };
      for (let x = cx; x < Math.min(SIZE, cx + CHUNK); x++) {
        if (!seen(x, z)) { flush(x); continue; }
        const h = top(x, z), c = paint(x, z, h);
        const n = [top(x + 1, z), top(x - 1, z), top(x, z + 1), top(x, z - 1)];
        const up = (a: number, b: number) => (top(x + a, z + b) > h ? 1 : 0);
        const e = up(1, 0), w = up(-1, 0), s = up(0, 1), t = up(0, -1);
        const nw = up(-1, -1), sw = up(-1, 1), se = up(1, 1), ne = up(1, -1);
        const rim = h > LAND.level && n.some((v) => v < h - 1);
        if (e + w + s + t + nw + sw + se + ne === 0) {
          const col = rim ? (Math.min(255, ((c >> 16) & 255) * 1.16) << 16) | (Math.min(255, ((c >> 8) & 255) * 1.13) << 8) | Math.min(255, (c & 255) * 1.1) : c;
          if (run >= 0 && (col !== ink || h !== high)) flush(x);
          if (run < 0) { run = x; ink = col; high = h; }
        } else {
          flush(x);
          const k = (a: number, b: number, d: number) => 1 - (a && b ? 3 : a + b + d) * 0.13;
          q.add(put([x, h, z, x, h, z + 1, x + 1, h, z + 1, x + 1, h, z]), 0, 1, 0, c, k(w, t, nw), k(w, s, sw), k(e, s, se), k(e, t, ne));
        }
        // The camera never turns, so walls that face away are not made.
        for (let d = 0; d < 4; d += 2) for (let y = Math.max(n[d], h - 40); y < h; y++) {
          const col = side(x, z, y, h), lo = y === n[d] && h - y > 1 ? 0.72 : 1;
          if (d === 0) q.add(put([x + 1, y, z, x + 1, y + 1, z, x + 1, y + 1, z + 1, x + 1, y, z + 1]), 1, 0, 0, col, lo, 1, 1, lo);
          if (d === 2) q.add(put([x + 1, y, z + 1, x + 1, y + 1, z + 1, x, y + 1, z + 1, x, y, z + 1]), 0, 0, 1, col, lo, 1, 1, lo);
        }
      }
      flush(Math.min(SIZE, cx + CHUNK));
    }
    if (!q.n) continue;
    const m = new THREE.Mesh(q.done(), mat);
    m.receiveShadow = m.castShadow = true;
    scene.add(m);
  }
}

/** One sheet of water; it reads how far it is from the middle of the river. */
export function buildWater(scene: THREE.Object3D) {
  if (!STAGE.river && !STAGE.sea) return;
  const near = new Uint8Array(SIZE * SIZE);
  for (let z = 0; z < SIZE; z++) for (let x = 0; x < SIZE; x++) near[x + SIZE * z] = clamp((RIVER[x + SIZE * z] - riverHalf(x, z)) / -1.6 , 0, 1) * 255;
  const tex = new THREE.DataTexture(near, SIZE, SIZE, THREE.RedFormat);
  tex.unpackAlignment = 1;
  tex.needsUpdate = true;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(56, 56).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: { ...shared, deep: { value: tex } },
    transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 at; void main() { vec4 w = modelMatrix * vec4(position, 1.); at = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: GLSL + (LAND.ice ? /* glsl */ `
      varying vec3 at; uniform sampler2D deep;
      void main() {
        vec2 p = (floor(at.xz * 16.) + .5) / 16.; float d = texture2D(deep, (p + 28.) / 56.).r; if (d <= .004) discard;
        // Ice: long cracks, wind-blown snow, and a shine that slides as clouds pass.
        float n = abs(vnoise(p * .8) - vnoise(p * .8 + 11.3)), m = abs(vnoise(p * 1.7 + 31.) - vnoise(p * 1.9 + 5.));
        float crack = step(n, .014) + step(m, .012) * step(.5, vnoise(p * .5 + 3.)) * .6;
        float drift = step(.60, vnoise(p * vec2(.5, 1.4) + 8.) * .7 + vnoise(p * 3.) * .3) + step(d, .1);
        vec3 c = mix(vec3(${LAND.water[0]}), vec3(${LAND.water[1]}), smoothstep(.05, .7, d) * .8 + .2 * vnoise(p * 2.));
        c = mix(c, vec3(${LAND.water[2]}), clamp(crack, 0., 1.) * .6); c = mix(c, vec3(.86, .92, 1.), clamp(drift, 0., 1.) * .8);
        c += step(.8, vnoise(vec2(p.x - p.y, p.x + p.y) * vec2(.5, 2.6) + uTime * .05)) * .12;
        gl_FragColor = vec4(c * (.35 + .65 * cloudAt(p)), .97);
      }` : /* glsl */ `
      varying vec3 at; uniform sampler2D deep;
      void main() {
        vec2 p = (floor(at.xz * 16.) + .5) / 16.; float d = texture2D(deep, (p + 28.) / 56.).r; if (d <= .004) discard;
        float t = floor(uTime * 10.) / 10.; vec2 f = vec2(.7071), g = vec2(-.7071, .7071); vec2 q = vec2(dot(p, f) - t * ${LAND.cliff ? '.3' : '.85'}, dot(p, g));
        float a = vnoise(q * ${LAND.cliff ? 'vec2(1.5, 1.7)' : 'vec2(1.1, 3.4)'}), b = vnoise(q * vec2(.8, 2.6) + vec2(t * .22, 9.));
        float line = step(.955, 1. - abs(a - b)) * step(.4, vnoise(q * .7 + 3.));
        float glint = step(.86, vnoise(q * vec2(2.4, 7.) + 21.)) * step(.5, vnoise(p * .8 + t * .1));
        float foam = step(d, .085 + .05 * sin(t * 2.2 + p.x * 3. + p.y * 2.)) + step(d, .2) * step(.62, vnoise(q * 4.));
        ${LAND.cliff ? 'foam += step(abs(d - .42 - .22 * sin(t * .7 + vnoise(p * .4) * 5.)), .02) * step(.45, vnoise(p * 1.6));' : ''}
        vec3 c = mix(vec3(${LAND.water[0]}), vec3(${LAND.water[1]}), smoothstep(.12, .85, d));
        c = mix(c, vec3(${LAND.water[2]}), line * .55); c = mix(c, vec3(.92, .98, .94), min(foam, 1.) * .72);
        c = c * (.35 + .65 * cloudAt(p)) + glint * vec3(1.1, 1.05, .8) * .7;
        gl_FragColor = vec4(c, mix(.72, .94, smoothstep(.05, .5, d)));
      }`),
  }));
  m.position.y = (LAND.level - 0.3) * S;
  m.userData.tex = tex;
  m.renderOrder = 3;
  scene.add(m);
}
