import * as THREE from 'three';
import { bridge, castle, TIPS } from '../art/castle';
import { boulder, bush, cypress, fence, frost, home, mill, olive, pennant, pine, plot, sails, sheep, boat, spruce, tree, tuft, umbrella } from '../art/scenery';
import { inkMaterial, shared } from '../engine/ink';
import { hash, soft } from '../engine/noise';
import { S } from '../engine/vox';
import { buildGround, buildWater } from './ground';
import { BRIDGES, CASTLE, FIELDS, flat, free, hides, HALF_U, HALF_V, heightAt, HOMES, inField, LAND, MILL, PLOTS, riverAt, roadAt, STAGE, uv } from './map';

const TALLS: Record<string, number> = { pine0: 3.6, pine1: 3.6, umbrella: 3.4, cypress: 3.9, spruce0: 3.8, spruce1: 4.2, olive: 2.3, frost: 2.9 };
type Put = [x: number, y: number, z: number, turn: number, size: number];

const solid = inkMaterial(), blade = inkMaterial({ sway: 0.09 }), crown = inkMaterial({ sway: 0.012 }), flagGeo = pennant();
const cloth = inkMaterial();
cloth.side = THREE.DoubleSide;
const plain = cloth.onBeforeCompile;
cloth.onBeforeCompile = (s, r) => {
  plain.call(cloth, s, r);
  s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z += sin(position.x * 7. - uTime * 7. + modelMatrix[3].x) * .16 * position.x; transformed.y += sin(position.x * 5. - uTime * 6.) * .05 * position.x;');
};
cloth.customProgramCacheKey = () => 'cloth';

/** Everything that is there before the first tower, for the stage laid out last. */
export class Country {
  readonly root = new THREE.Group();
  readonly plots: THREE.Object3D[] = [];
  readonly keep: THREE.Mesh;
  private sails: THREE.Mesh | null = null;
  private boat: THREE.Mesh | null = null;
  private flock: { m: THREE.Mesh; x: number; z: number; tx: number; tz: number; wait: number }[] = [];
  /** Where the sheep are, for their shadows. */
  get sheep() { return this.flock; }
  constructor(scene: THREE.Scene) {
    scene.add(this.root);
    buildGround(this.root);
    buildWater(this.root);
    const place = STAGE.place, top = heightAt(CASTLE.x, CASTLE.z);
    this.keep = this.stand(castle(place), CASTLE.x, top, CASTLE.z);
    for (const [x, y, z, r] of TIPS) this.flag(CASTLE.x + x * S, top + (y - 7) * S, CASTLE.z + z * S, r > 8 ? 1.5 : r > 6 ? 1.2 : 1);
    for (const b of BRIDGES) this.stand(bridge(place, b.along), b.x, 0, b.z);
    if (MILL) {
      const my = heightAt(MILL.x, MILL.z);
      this.stand(mill(), MILL.x, my, MILL.z, 0.35);
      this.sails = this.stand(sails(), MILL.x + Math.sin(0.35) * 1.02, my + 40 * S, MILL.z + Math.cos(0.35) * 1.02);
      this.sails.rotation.order = 'YXZ'; this.sails.castShadow = false;
      this.sails.rotation.y = 0.35;
    }
    const cottage = [home(0, place), home(1, place)];
    HOMES.forEach((h, i) => this.stand(cottage[i % 2], h.x, heightAt(h.x, h.z), h.z, h.turn * (Math.PI / 2)));
    const pad = plot();
    for (const p of PLOTS) this.plots.push(this.stand(pad, p.x, heightAt(p.x, p.z), p.z));
    this.plant();
    const wool = sheep();
    if (STAGE.sheep) for (let i = 0; i < 14 && this.flock.length < 6; i++) { const [x, z] = uv(STAGE.sheep[0] - 1.2 + hash(i, 1) * 2.4, STAGE.sheep[1] - 1.8 + hash(i, 2) * 3.6); if (roadAt(x, z) > 1.4 && riverAt(x, z) > 2 && free(x, z) > 0.2) this.flock.push({ m: this.stand(wool, x, heightAt(x, z), z, i * 2), x, z, tx: x, tz: z, wait: 1 + i }); }
    if (LAND.cliff && STAGE.sea) this.sail();
  }
  private stand(g: THREE.BufferGeometry, x: number, y: number, z: number, turn = 0) {
    const m = new THREE.Mesh(g, solid);
    m.position.set(x, y, z);
    m.rotation.y = turn;
    m.castShadow = m.receiveShadow = true;
    this.root.add(m);
    return m;
  }
  /** A fishing boat, wherever there is most open water in view. */
  private sail() {
    let best = 0, at = [0, 0];
    for (let i = 0; i < 400; i++) { const [x, z] = uv((hash(i, 91) * 2 - 1) * 15, 2 - hash(i, 92) * 12.5), d = 1.5 - riverAt(x, z); if (d > 1.49 && heightAt(x, z) < -1.5) { const near = [0, 1, 2, 3, 4, 5].reduce((n, k) => n + (riverAt(x + Math.cos(k) * 1.6, z + Math.sin(k) * 1.6) < 0.4 ? 1 : 0), 0) + hash(i, 93); if (near > best) { best = near; at = [x, z]; } } }
    if (best < 5) return;
    this.boat = this.stand(boat(), at[0], (LAND.level + 1) * S, at[1], 0.9);
    this.boat.castShadow = false;
  }
  /** Take it all away again. */
  drop() {
    this.root.removeFromParent();
    this.root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; if (m.geometry !== flagGeo) m.geometry.dispose(); if (m.userData.tex) { (m.userData.tex as THREE.Texture).dispose(); (m.material as THREE.Material).dispose(); } if ((m as THREE.InstancedMesh).isInstancedMesh) (m as THREE.InstancedMesh).dispose(); });
  }
  flag(x: number, y: number, z: number, size: number) {
    const m = new THREE.Mesh(flagGeo, cloth);
    m.position.set(x, y, z);
    m.scale.setScalar(size);
    m.rotation.y = 0.5;
    this.root.add(m);
    return m;
  }
  /** Trees thick at the edges, thin inside; grass and flowers in drifts. */
  private plant() {
    const put = new Map<string, Put[]>(), add = (k: string, p: Put) => (put.get(k) ?? put.set(k, []).get(k)!).push(p);
    const taken: [number, number, number][] = [];
    const clear = (x: number, z: number, r: number) => taken.every(([a, b, c]) => Math.hypot(a - x, b - z) > r + c);
    for (let i = 0; i < 2600; i++) {
      const u = (hash(i, 1) * 2 - 1) * (HALF_U - 0.6), v = (hash(i, 2) * 2 - 1) * (HALF_V - 0.6), [x, z] = uv(u, v), r = hash(i, 3), k = hash(i, 4);
      const edge = Math.max(Math.abs(u) - 13.5, Math.abs(v) - 10.5) / 5, wood = Math.max(edge, (soft(x * 16, z * 16, 70, 71) - 0.62) * 2.4);
      const room = Math.min(free(x, z), roadAt(x, z) - 1.35, riverAt(x, z) - 1.9);
      if (r < 0.5 && room > 0.55 && k < wood && flat(x, z, 0.3) && clear(x, z, 0.62)) {
        const cold = soft(x * 16, z * 16, 110, 72), q = hash(i, 5);
        let kind = LAND.trees[0][0], sum = 0;
        if (cold > 0.56) kind = LAND.cold[i % 2]; else for (const [name, share] of LAND.trees) if (q < (sum += share)) { kind = name; break; }
        if (hides(x, z, TALLS[kind] ?? 2.6)) continue;
        taken.push([x, z, 0.5]); add(kind, [x, heightAt(x, z), z, hash(i, 6) * 6.3, 0.82 + hash(i, 7) * 0.45]);
      } else if (r > 0.86 && room > 0.1 && clear(x, z, 0.3)) { taken.push([x, z, 0.3]); add(k < 0.42 ? LAND.bushes[0] : k < 0.6 ? LAND.bushes[1] : k < 0.8 ? 'rock0' : 'rock1', [x, heightAt(x, z), z, hash(i, 6) * 6.3, 0.6 + hash(i, 7) * 0.6]); }
    }
    // Blossom trees, placed by hand where the picture wants them.
    for (const [x, z] of [[CASTLE.x - 3.9, CASTLE.z + 3.3], [CASTLE.x + 4.1, CASTLE.z + 3.5], ...(STAGE.bloom ?? []).map(([u, v]) => uv(u, v))]) if (roadAt(x, z) > 1.5 && riverAt(x, z) > 2.2 && !hides(x, z, 2) && PLOTS.every((p) => Math.hypot(p.x - x, p.z - z) > 1.5)) add({ meadow: 'tree3', coast: 'cypress', snow: 'spruce0' }[STAGE.place], [x, heightAt(x, z), z, x, 1.05]);
    // Reeds and stones along the river.
    if (!LAND.cliff && !LAND.ice) for (let i = 0; i < 900; i++) { const [x, z] = uv((hash(i, 11) * 2 - 1) * 12, (hash(i, 12) * 2 - 1) * HALF_V), d = riverAt(x, z); if (d > 1.18 && d < 1.95 && roadAt(x, z) > 1.3 && free(x, z) > 0) add(i % 7 ? 'tuft0' : 'rock1', [x, heightAt(x, z), z, i, i % 7 ? 1.5 : 0.45]); }
    for (let i = 0; i < 15000; i++) {
      const [x, z] = uv((hash(i, 21) * 2 - 1) * HALF_U, (hash(i, 22) * 2 - 1) * HALF_V);
      if (roadAt(x, z) < 1.04 || riverAt(x, z) < 1.85 || free(x, z) < 0.05) continue;
      const drift = soft(x * 16, z * 16, 30, 73), r = hash(i, 23);
      if (drift > 0.63 && r < 0.42) add(LAND.tufts[Math.floor(soft(x * 16, z * 16, 60, 74) * 3.99)], [x, heightAt(x, z), z, i, 0.8 + hash(i, 24) * 0.4]);
      else if (r < (0.13 + drift * 0.16) * (LAND.ice ? 0.3 : 1)) add(LAND.ice ? 'tuft7' : LAND.cliff ? 'tuft9' : 'tuft0', [x, heightAt(x, z), z, i, 0.6 + hash(i, 24) * 0.6]);
    }
    FIELDS.forEach((f, n) => {
      for (let a = -f.w / 2 + 0.12; a < f.w / 2; a += 0.21) for (let b = -f.d / 2 + 0.1; b < f.d / 2; b += 0.25) { const x = f.x + a + (hash(a * 99, b * 99) - 0.5) * 0.08, z = f.z + b; if (roadAt(x, z) > 1.1) add('tuft5', [x, heightAt(x, z), z, 0, 0.95 + hash(a * 99, b * 99, 2) * 0.3]); }
      for (let a = 0; a <= f.w + 0.01; a += 1.2) for (const e of [-1, 1]) add('fence', [f.x - f.w / 2 + a, 0, f.z + e * (f.d / 2 + 0.28), 0, 1]);
      for (let b = 0.6; b <= f.d; b += 1.2) add('fence', [f.x + (n ? -1 : 1) * (f.w / 2 + 0.45), 0, f.z - f.d / 2 + b, Math.PI / 2, 1]);
    });
    const make: Record<string, () => THREE.BufferGeometry> = { fence, pine0: () => pine(9), pine1: () => pine(11), bush0: () => bush(0), bush2: () => bush(2), rock0: () => boulder(0, STAGE.place), rock1: () => boulder(1, STAGE.place), olive, umbrella, cypress, frost, spruce0: () => spruce(9), spruce1: () => spruce(11), tuft9: () => tuft(9) };
    for (let k = 3; k < 7; k++) make[`bush${k}`] = () => bush(k);
    for (let k = 0; k < 5; k++) make[`tree${k}`] = () => tree(k);
    for (let k = 0; k < 9; k++) make[`tuft${k}`] = () => tuft(k);
    const o = new THREE.Object3D();
    for (const [key, list] of put) {
      const grass = key.startsWith('tuft'), m = new THREE.InstancedMesh(make[key](), grass ? blade : /tree|pine|spruce|olive|umb|cyp|frost/.test(key) ? crown : solid, list.length);
      list.forEach(([x, y, z, turn, size], i) => {
        if (key === 'fence' && (roadAt(x, z) < 1.1 || inField(x, z) >= 0)) size = 0.0001;
        // Nothing planted turns: it was carved with one side to the camera.
        o.position.set(x, y, z); o.rotation.y = key === 'fence' ? turn : 0; o.scale.setScalar(size); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
      });
      m.castShadow = !grass || key === 'tuft5';
      m.receiveShadow = true;
      m.computeBoundingSphere();
      this.root.add(m);
    }
  }
  update(dt: number) {
    if (this.sails) this.sails.rotation.z = -shared.uTime.value * 0.7;
    if (this.boat) { const t = shared.uTime.value; this.boat.rotation.z = Math.sin(t * 1.1) * 0.05; this.boat.position.y = (LAND.level + 1) * S + Math.sin(t * 0.9) * 0.04; }
    for (const s of this.flock) {
      s.wait -= dt;
      if (s.wait < 0) { s.wait = 3 + Math.random() * 6; const x = s.x + (Math.random() - 0.5) * 1.6, z = s.z + (Math.random() - 0.5) * 1.6; if (roadAt(x, z) > 1.5 && riverAt(x, z) > 2 && free(x, z) > 0.3 && flat(x, z, 0.3)) { s.tx = x; s.tz = z; } }
      const dx = s.tx - s.x, dz = s.tz - s.z, d = Math.hypot(dx, dz), go = d > 0.03;
      if (go) { s.x += (dx / d) * dt * 0.45; s.z += (dz / d) * dt * 0.45; s.m.rotation.y = Math.atan2(dx, dz); }
      s.m.castShadow = false;
      s.m.position.set(s.x, heightAt(s.x, s.z) + (go ? Math.abs(Math.sin(shared.uTime.value * 9)) * 0.06 : 0), s.z);
      s.m.rotation.x = go ? 0 : Math.max(0, Math.sin(shared.uTime.value * 0.6 + s.wait)) * 0.12;
    }
  }
}
