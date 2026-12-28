import * as THREE from 'three';
import { bridge, castle } from '../art/castle';
import { boulder, bush, fence, home, mill, pennant, pine, plot, sails, sheep, tree, tuft } from '../art/scenery';
import { inkMaterial, shared } from '../engine/ink';
import { hash, soft } from '../engine/noise';
import { S } from '../engine/vox';
import { buildGround, buildWater } from './ground';
import { BRIDGE, CASTLE, FIELDS, flat, free, hides, HALF_U, HALF_V, heightAt, HOMES, inField, MILL, PLOTS, riverAt, roadAt, uv } from './map';

type Put = [x: number, y: number, z: number, turn: number, size: number];

/** Everything that is there before the first tower. */
export class Country {
  readonly plots: THREE.Object3D[] = [];
  readonly keep: THREE.Mesh;
  private sails: THREE.Mesh;
  private flags: { m: THREE.Mesh; at: number }[] = [];
  private flock: { m: THREE.Mesh; x: number; z: number; tx: number; tz: number; wait: number }[] = [];
  private solid = inkMaterial();
  private cloth: THREE.MeshLambertMaterial;
  private flagGeo = pennant();
  /** Where the sheep are, for their shadows. */
  get sheep() { return this.flock; }
  constructor(private scene: THREE.Scene) {
    buildGround(scene);
    buildWater(scene);
    this.cloth = inkMaterial();
    this.cloth.side = THREE.DoubleSide;
    const base = this.cloth.onBeforeCompile;
    this.cloth.onBeforeCompile = (s, r) => {
      base.call(this.cloth, s, r);
      s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z += sin(position.x * 7. - uTime * 7. + modelMatrix[3].x) * .16 * position.x; transformed.y += sin(position.x * 5. - uTime * 6.) * .05 * position.x;');
    };
    this.cloth.customProgramCacheKey = () => 'cloth';

    const top = heightAt(CASTLE.x, CASTLE.z);
    this.keep = this.stand(castle(), CASTLE.x, top, CASTLE.z);
    for (const [x, y, z, k] of [[25, 113, -20, 1.5], [-25, 99, -22, 1.2], [-15, 82, 35, 1], [15, 82, 35, 1], [-40, 79, 30, 1], [40, 79, 30, 1]]) this.flag(CASTLE.x + x * S, top + (y - 6) * S, CASTLE.z + z * S, k);
    this.stand(bridge(), BRIDGE.x, 0, BRIDGE.z);
    const my = heightAt(MILL.x, MILL.z);
    this.stand(mill(), MILL.x, my, MILL.z, 0.35);
    this.sails = this.stand(sails(), MILL.x + Math.sin(0.35) * 1.02, my + 40 * S, MILL.z + Math.cos(0.35) * 1.02);
    this.sails.rotation.order = 'YXZ'; this.sails.castShadow = false;
    this.sails.rotation.y = 0.35;
    const cottage = [home(0), home(1)];
    HOMES.forEach((h, i) => this.stand(cottage[i % 2], h.x, heightAt(h.x, h.z), h.z, h.turn * (Math.PI / 2)));
    const pad = plot();
    for (const p of PLOTS) this.plots.push(this.stand(pad, p.x, heightAt(p.x, p.z), p.z));
    this.plant();
    const wool = sheep();
    for (let i = 0; i < 6; i++) { const [x, z] = uv(-4.6 + hash(i, 1) * 2.4, -1.6 + hash(i, 2) * 3.6); this.flock.push({ m: this.stand(wool, x, heightAt(x, z), z, i * 2), x, z, tx: x, tz: z, wait: 1 + i }); }
  }
  private stand(g: THREE.BufferGeometry, x: number, y: number, z: number, turn = 0) {
    const m = new THREE.Mesh(g, this.solid);
    m.position.set(x, y, z);
    m.rotation.y = turn;
    m.castShadow = m.receiveShadow = true;
    this.scene.add(m);
    return m;
  }
  flag(x: number, y: number, z: number, size: number) {
    const m = new THREE.Mesh(this.flagGeo, this.cloth);
    m.position.set(x, y, z);
    m.scale.setScalar(size);
    m.rotation.y = 0.5;
    this.scene.add(m);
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
        const cold = soft(x * 16, z * 16, 110, 72);
        if (hides(x, z, cold > 0.56 ? 3.6 : 2.6)) continue;
        const kind = cold > 0.56 ? `pine${i % 2}` : `tree${hash(i, 5) < 0.4 ? 0 : hash(i, 5) < 0.68 ? 1 : hash(i, 5) < 0.88 ? 2 : 4}`;
        taken.push([x, z, 0.5]); add(kind, [x, heightAt(x, z), z, hash(i, 6) * 6.3, 0.82 + hash(i, 7) * 0.45]);
      } else if (r > 0.86 && room > 0.1 && clear(x, z, 0.3)) { taken.push([x, z, 0.3]); add(k < 0.42 ? 'bush0' : k < 0.6 ? 'bush2' : k < 0.8 ? 'rock0' : 'rock1', [x, heightAt(x, z), z, hash(i, 6) * 6.3, 0.6 + hash(i, 7) * 0.6]); }
    }
    // Blossom trees, placed by hand where the picture wants them.
    for (const [x, z] of [[CASTLE.x - 3.9, CASTLE.z + 3.3], [CASTLE.x + 4.1, CASTLE.z + 3.5], uv(-2.2, 3.4), uv(-6.4, 8.6), uv(8.4, -6.2), uv(13, -7.6), uv(-12.6, 3.4)]) if (roadAt(x, z) > 1.5) add('tree3', [x, heightAt(x, z), z, x, 1.05]);
    // Reeds and stones along the river.
    for (let i = 0; i < 900; i++) { const [x, z] = uv((hash(i, 11) * 2 - 1) * 12, (hash(i, 12) * 2 - 1) * HALF_V), d = riverAt(x, z); if (d > 1.18 && d < 1.95 && roadAt(x, z) > 1.3 && free(x, z) > 0) add(i % 7 ? 'tuft0' : 'rock1', [x, heightAt(x, z), z, i, i % 7 ? 1.5 : 0.45]); }
    for (let i = 0; i < 15000; i++) {
      const [x, z] = uv((hash(i, 21) * 2 - 1) * HALF_U, (hash(i, 22) * 2 - 1) * HALF_V);
      if (roadAt(x, z) < 1.04 || riverAt(x, z) < 1.85 || free(x, z) < 0.05) continue;
      const drift = soft(x * 16, z * 16, 30, 73), r = hash(i, 23);
      if (drift > 0.63 && r < 0.42) add(`tuft${1 + Math.floor(soft(x * 16, z * 16, 60, 74) * 3.99)}`, [x, heightAt(x, z), z, i, 0.8 + hash(i, 24) * 0.4]);
      else if (r < 0.13 + drift * 0.16) add('tuft0', [x, heightAt(x, z), z, i, 0.6 + hash(i, 24) * 0.6]);
    }
    FIELDS.forEach((f, n) => {
      for (let a = -f.w / 2 + 0.12; a < f.w / 2; a += 0.21) for (let b = -f.d / 2 + 0.1; b < f.d / 2; b += 0.25) { const x = f.x + a + (hash(a * 99, b * 99) - 0.5) * 0.08, z = f.z + b; if (roadAt(x, z) > 1.1) add('tuft5', [x, heightAt(x, z), z, 0, 0.95 + hash(a * 99, b * 99, 2) * 0.3]); }
      for (let a = 0; a <= f.w + 0.01; a += 1.2) for (const e of [-1, 1]) add('fence', [f.x - f.w / 2 + a, 0, f.z + e * (f.d / 2 + 0.28), 0, 1]);
      for (let b = 0.6; b <= f.d; b += 1.2) add('fence', [f.x + (n ? -1 : 1) * (f.w / 2 + 0.45), 0, f.z - f.d / 2 + b, Math.PI / 2, 1]);
    });
    const make: Record<string, () => THREE.BufferGeometry> = { fence, pine0: () => pine(9), pine1: () => pine(11), bush0: () => bush(0), bush2: () => bush(2), rock0: () => boulder(0), rock1: () => boulder(1) };
    for (let k = 0; k < 5; k++) make[`tree${k}`] = () => tree(k);
    for (let k = 0; k < 6; k++) make[`tuft${k}`] = () => tuft(k);
    const blade = inkMaterial({ sway: 0.09 }), crown = inkMaterial({ sway: 0.012 }), o = new THREE.Object3D();
    for (const [key, list] of put) {
      const grass = key.startsWith('tuft'), m = new THREE.InstancedMesh(make[key](), grass ? blade : /tree|pine/.test(key) ? crown : this.solid, list.length);
      list.forEach(([x, y, z, turn, size], i) => {
        if (key === 'fence' && (roadAt(x, z) < 1.1 || inField(x, z) >= 0)) size = 0.0001;
        // Nothing planted turns: it was carved with one side to the camera.
        o.position.set(x, y, z); o.rotation.y = key === 'fence' ? turn : 0; o.scale.setScalar(size); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
      });
      m.castShadow = !grass || key === 'tuft5';
      m.receiveShadow = true;
      m.computeBoundingSphere();
      this.scene.add(m);
    }
  }
  update(dt: number) {
    this.sails.rotation.z = -shared.uTime.value * 0.7;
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
