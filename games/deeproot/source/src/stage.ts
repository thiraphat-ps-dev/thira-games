import * as THREE from 'three';
import { GreatRoot } from './art/root';
import { arrow, heldPart, Icons, itemGeo, LONG } from './art/gear';
import * as foes from './art/creatures';
import { gnaw, shade, thorn } from './art/below';
import { stinger, warden } from './art/guardians';
import { sleepless } from './art/sleepless';
import { mole, mothling } from './art/home';
import { geo } from './art/kit';
import { bobber } from './art/larder';
import { lookKey, minerRig, type Look } from './art/miner';
import { N, Terrain, type Plan } from './art/terrain';
import { LIVE, Things, thingOn, type Put } from './art/things';
import { LAMP_GLSL, Lamplight, shared, type Cell, type Lamp } from './engine/lamplight';
import { bodyMaterial, rockMaterial } from './engine/materials';
import { PixelRenderer } from './engine/pixel-renderer';
import { animate, assemble, partMesh, type Pose, type Rig } from './engine/rig';
import { GLOW } from './engine/voxel';

// Everything on the screen that is not a menu. The game hands it a plan of the
// world and a list of who is where; it knows nothing about rules.

const MARKS = 40;
const POINTS = 1400;
const BUILD: Record<string, () => foes.Any> = {
  gloop: () => foes.gloop('moss'),
  amber: () => foes.gloop('amber'),
  husk: () => foes.husk(),
  rime: () => foes.husk(true),
  bat: foes.bat,
  spore: foes.spore,
  scarab: foes.scarab,
  shardling: foes.shardling,
  wisp: foes.wisp,
  cinder: foes.cinder,
  gnaw,
  shade,
  thorn,
  pup: () => ({ ...foes.gloop('moss'), scale: 0.5, fill: 0.2 }),
  mole,
  mothling,
  boss0: foes.mossback,
  boss1: foes.moth,
  boss2: foes.wyrm,
  boss3: stinger,
  boss4: warden,
  boss5: sleepless,
};
const still = (over: Partial<Pose>): Pose => ({ t: 0, run: 0, attack: -1, style: 'swing', roll: -1, ...over });

function body(kind: string): Rig {
  const rig = assemble(BUILD[kind]());
  if (kind === 'boss1')
    [rig.armL!, rig.armR!].forEach((a, i) => {
      const low = partMesh(foes.mothTail(), rig.mat);
      if (i) low.scale.x = -1;
      a.add(low);
    });
  return rig;
}
/** A creature: `group` belongs to the game (place, turn, squash), the rig inside to the animation. */
export class Actor {
  readonly group = new THREE.Group();
  readonly rig: Rig;
  constructor(
    readonly kind: string,
    scene: THREE.Scene,
  ) {
    this.rig = body(kind);
    this.group.add(this.rig.root);
    scene.add(this.group);
  }
  pose(over: Partial<Pose>) {
    animate(this.rig, still(over));
  }
  hit(v: number) {
    this.rig.mat.hit.value = v;
  }
  remove() {
    this.group.removeFromParent();
    this.rig.mat.dispose();
  }
}

export class Stage {
  readonly view: PixelRenderer;
  readonly scene = new THREE.Scene();
  readonly lamp: Lamplight;
  readonly terrain: Terrain;
  readonly icons: Icons;
  readonly root: GreatRoot;
  private things = new Things();
  /** Things that move or come and go, listed again for every picture. */
  private live = new Things();
  private shown: Put[] = [];
  private loose = bodyMaterial(0.12);
  private hemi = new THREE.HemisphereLight(0x9ab0e8, 0x4a3a50, 1);
  private sun = new THREE.DirectionalLight(0xffe6c8, 1);
  private wet: THREE.Mesh;
  private danger: THREE.Mesh;
  private dangerAt = new Float32Array(MARKS * 12);
  private dangerInk = new Float32Array(MARKS * 16);
  private marks = 0;
  private pts: THREE.Points;
  private pAt = new Float32Array(POINTS * 3);
  private pInk = new Float32Array(POINTS * 4);
  private pSize = new Float32Array(POINTS * 2);
  private pn = 0;
  private px = { value: 32 };
  private cursor: THREE.Mesh;
  private cur = { p: { value: 0 }, ok: { value: 1 }, h: { value: 1 } };
  private crescent: THREE.Mesh;
  private slash = { a: { value: 0 }, ink: { value: new THREE.Color() } };
  private stale = true;
  private last = [0, 0];
  private heroes = new Map<string, Rig>();
  private hero?: Rig;
  /** The ground seen right now, as a box in world units. */
  readonly box = { x0: 0, x1: 0, z0: 0, z1: 0 };

  constructor(
    canvas: HTMLCanvasElement,
    private plan: Plan,
    size: number,
    mid: number,
    light: boolean,
  ) {
    this.view = new PixelRenderer(canvas);
    const { scene, view } = this;
    scene.background = new THREE.Color(0x0b0810);
    this.lamp = new Lamplight(light ? 5 : 8);
    this.terrain = new Terrain(plan, size, rockMaterial());
    this.icons = new Icons(view.gl);
    this.root = new GreatRoot(mid);
    const { sun } = this;
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(light ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 1, far: 60 });
    sun.shadow.normalBias = 0.05;
    sun.shadow.bias = -0.0008;
    scene.add(this.terrain.group, this.things.group, this.live.group, this.root.group, this.hemi, sun, sun.target);

    const shader = (vertex: string, fragment: string, uniforms = {}, more: THREE.ShaderMaterialParameters = {}) =>
      new THREE.ShaderMaterial({
        uniforms: { ...shared, ...uniforms },
        vertexShader: vertex,
        fragmentShader: LAMP_GLSL + fragment,
        transparent: true,
        depthWrite: false,
        ...more,
      });
    const add = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;
    const flat =
      'varying vec3 at; void main() { vec4 w = modelMatrix * vec4(position, 1.); at = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';

    // Water and lava: one sheet, shown only where the plan says there is some.
    this.wet = new THREE.Mesh(
      new THREE.PlaneGeometry(this.lamp.size, this.lamp.size).rotateX(-Math.PI / 2),
      shader(
        flat,
        /* glsl */ `
      varying vec3 at;
      void main() {
        vec4 own = planAt(floor(at.xz) + .5); if (own.b < .5) discard;
        vec2 p = floor(at.xz * 16.) / 16.; float deep = planAt(p).b, t = floor(uTime * 8.) / 8.;
        if (own.a > .5) {
          float n = vnoise(p * 1.3 + vec2(t * .12, t * .07)) * .65 + vnoise(p * 3.1 - t * .16) * .35;
          vec3 c = n < .40 ? vec3(.10, .02, .018) : n < .48 ? vec3(.36, .045, .015) : n < .62 ? vec3(.82, .15, .02) : n < .74 ? vec3(1.2, .36, .04) : vec3(1.5, .78, .16);
          gl_FragColor = vec4(mix(c, vec3(1.5, .8, .18), step(deep, .72) * step(.4, vnoise(p * 4. + t * .5))), 1.); return;
        }
        vec3 l = lampAt(p) + .05;
        float a = vnoise(p * 1.4 + vec2(t * .3, t * .2)), b = vnoise(p * 2. - vec2(t * .28, -t * .15));
        float line = step(.93, 1. - abs(a - b)) * step(.42, vnoise(p * .6 - t * .07));
        vec3 w = deep > .9 ? vec3(.03, .17, .32) : deep > .74 ? vec3(.05, .26, .42) : vec3(.12, .44, .54);
        float foam = step(deep, .69 + .04 * sin(t * 2. + p.x * 3. + p.y * 2.));
        w = w * l * 1.5 + l * line * vec3(.2, .42, .46) * .55 + l * foam * vec3(.4, .62, .64) * .5;
        gl_FragColor = vec4(w, deep > .9 ? 1. : deep > .74 ? .94 : .84);
      }`,
      ),
    );
    this.wet.position.y = -0.17;
    this.wet.renderOrder = 3;

    // Where something is about to land.
    const dg = new THREE.BufferGeometry();
    dg.setIndex(Array.from({ length: MARKS }, (_, i) => [0, 1, 2, 0, 2, 3].map((k) => i * 4 + k)).flat());
    dg.setAttribute('position', new THREE.BufferAttribute(this.dangerAt, 3).setUsage(THREE.DynamicDrawUsage));
    dg.setAttribute('ink', new THREE.BufferAttribute(this.dangerInk, 4).setUsage(THREE.DynamicDrawUsage));
    this.danger = new THREE.Mesh(
      dg,
      shader(
        'attribute vec4 ink; varying vec4 v; void main() { v = ink; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
        /* glsl */ `
      varying vec4 v;
      void main() {
        vec2 q = floor(v.xy * v.z * 16.) / (v.z * 16.); float r = length(q); if (r > 1.) discard;
        float e = step(.9, r) + step(r, v.w) * .35 + step(abs(r - v.w), .04) * .6;
        gl_FragColor = vec4(vec3(1.9, .34, .14) * e * .8, e * .3);
      }`,
        {},
        { ...add, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -40 },
      ),
    );
    this.danger.renderOrder = 4;

    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(this.pAt, 3).setUsage(THREE.DynamicDrawUsage));
    pg.setAttribute('ink', new THREE.BufferAttribute(this.pInk, 4).setUsage(THREE.DynamicDrawUsage));
    pg.setAttribute('size', new THREE.BufferAttribute(this.pSize, 2).setUsage(THREE.DynamicDrawUsage));
    this.pts = new THREE.Points(
      pg,
      shader(
        'attribute vec4 ink; attribute vec2 size; uniform float px; varying vec4 v; varying float soft; void main() { v = ink; soft = size.y; gl_PointSize = clamp(size.x * px, 1., 300.); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
        /* glsl */ `
      varying vec4 v; varying float soft;
      void main() {
        if (soft < .5) { gl_FragColor = vec4(v.rgb * v.a, v.a); return; }
        if (soft < 1.5) { gl_FragColor = vec4(v.rgb * v.a, 0.); return; }
        float r = length(gl_PointCoord - .5) * 2.; if (r > 1.) discard;
        gl_FragColor = vec4(v.rgb * pow(1. - r, 2.2) * v.a, 0.);
      }`,
        { px: this.px },
        add,
      ),
    );
    this.pts.renderOrder = 7;

    // The block under the hand: bright corners, and cracks that spread as it gives.
    this.cursor = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
      shader(
        'varying vec2 vUv; varying vec3 n; void main() { vUv = uv; n = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        /* glsl */ `
      varying vec2 vUv; varying vec3 n; uniform float p, ok, h;
      void main() {
        vec2 s = abs(n.y) > .5 ? vec2(16.) : vec2(16., max(1., floor(h * 16.))); vec2 q = floor(vUv * s), r = s - 1. - q;
        float edge = min(min(q.x, r.x), min(q.y, r.y)); vec2 m = min(q, r);
        float corner = edge < .5 && max(m.x, m.y) < min(4., s.y * .4) ? 1. : 0.;
        vec2 c = q - s * .5 + .5; float a = atan(c.y, c.x), d = length(c);
        float w = abs(fract(a * 1.114 + sin(d * .9) * .12) - .5);
        float crack = p > 0. && d < p * 12. && w < .1 + .05 * hash2(q) ? 1. : 0.;
        if (corner + crack < .5) discard;
        gl_FragColor = corner > .5 ? vec4(mix(vec3(1.5, .3, .2), vec3(1.15, 1.05, .8), ok), .95) : vec4(.02, .01, .02, .8);
      }`,
        this.cur,
        { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -8 },
      ),
    );
    this.cursor.renderOrder = 5;
    this.cursor.visible = false;

    // A pale crescent follows every swing.
    this.crescent = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 1, 32, 1, -1.15, 2.3).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2),
      shader(
        'varying vec3 q; void main() { q = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        /* glsl */ `
      varying vec3 q; uniform float a; uniform vec3 ink;
      void main() {
        float r = length(q.xz), t = atan(q.x, q.z) / 1.15, head = 1. - a * 2.4 + 1.2;
        float k = smoothstep(head + .05, head + .9, t + .9) * smoothstep(1., .9, abs(t)) * smoothstep(.45, .95, r);
        k = floor(k * 5.) / 5. * min(a * 2.5, 1.); if (k < .05) discard;
        gl_FragColor = vec4(ink * k * .8, k * .3);
      }`,
        this.slash,
        { ...add, side: THREE.DoubleSide },
      ),
    );
    this.crescent.renderOrder = 6;
    for (const m of [this.wet, this.danger, this.pts, this.cursor, this.crescent]) {
      m.frustumCulled = false;
      scene.add(m);
    }
    this.resize();
  }

  resize() {
    this.view.resize();
    this.px.value = 1 / this.view.unit;
    this.stale = true;
  }
  /** Give up some sharpness of light on slow machines. */
  ease(level: number) {
    const s = this.sun.shadow;
    const n = level > 1 ? 512 : 1024;
    if (s.mapSize.x > n) {
      s.mapSize.setScalar(n);
      s.map?.dispose();
      s.map = null;
    }
    if (level > 1) this.sun.castShadow = false;
    if (level !== this.view.thrift) {
      this.view.thrift = level;
      this.resize();
    }
  }

  // ------------------------------------------------------------ the world

  /** Look at a point; works out what can be seen. */
  look(x: number, y: number, z: number, shake: number) {
    this.view.focus.set(x, y, z);
    this.view.shake = shake;
    const c = this.view.corners();
    const b = this.box;
    b.x0 = Math.min(...c.map((p) => p[0]));
    b.x1 = Math.max(...c.map((p) => p[0]));
    b.z0 = Math.min(...c.map((p) => p[1]));
    b.z1 = Math.max(...c.map((p) => p[1]));
  }
  /** Is this spot on the picture, give or take? */
  sees(x: number, z: number, room = 1): boolean {
    const p = this.view.toScreen(x, 0.4, z);
    const k = room * this.view.cssPerUnit;
    return p.x > -k && p.x < this.view.cssW + k && p.y > -k * 0.8 && p.y < this.view.cssH + k * 1.1;
  }
  /** What the pointer is over, at some height. */
  ground(px: number, py: number, y: number): THREE.Vector3 {
    return this.view.toGround(px, py, y, over);
  }
  touch(i: number, j: number) {
    this.terrain.touch(i, j);
    this.stale = true;
  }
  clear() {
    this.terrain.clear();
    this.stale = true;
  }
  /** True once all the ground in the picture has been cut. */
  build(all = false, ms = 5): boolean {
    const { box, plan } = this;
    const { x, z } = this.view.focus;
    const whole = this.terrain.update(box.x0, box.z0, box.x1, box.z1, (a, b) => (this.sees(a, b, 3.4) ? Math.hypot(a - x, b - z) : Infinity), ms, all);
    const [i, j] = [Math.floor(x), Math.floor(z)];
    if (!this.stale && i === this.last[0] && j === this.last[1]) return whole;
    this.stale = false;
    this.last = [i, j];
    const list: Put[] = [];
    const wall = (a: number, b: number) => plan.solid(a, b);
    for (let b = Math.floor(box.z0) - 2; b <= box.z1 + 2; b++)
      for (let a = Math.floor(box.x0) - 2; a <= box.x1 + 2; a++) {
        if (plan.solid(a, b) || !this.sees(a + 0.5, b + 0.5, 2.6)) continue;
        const t = plan.at(a, b);
        const f = plan.floor(a, b);
        if (t || f === 10) list.push(...thingOn(t, a, b, f, (dx, dz) => wall(a + dx, b + dz)));
      }
    this.things.rebuild(list);
    return whole;
  }
  light(
    x: number,
    z: number,
    cell: (i: number, j: number) => Cell,
    lamps: Lamp[],
    bodies: [number, number, number][],
    time: number,
    sky: number,
    tint: number,
  ) {
    shared.uTime.value = time;
    this.lamp.spread(x, z, cell, lamps, bodies, time);
    this.wet.position.x = this.lamp.x0 + this.lamp.size / 2;
    this.wet.position.z = this.lamp.z0 + this.lamp.size / 2;
    this.hemi.color.lerp(ink.setHex(tint), 0.05);
    this.hemi.intensity = sky;
    // The shadows only move in whole steps, so their edges do not crawl.
    const s = 38 / this.sun.shadow.mapSize.x;
    const [a, b] = [Math.round(x / s / 8) * s * 8, Math.round(z / s / 8) * s * 8];
    this.sun.position.set(a + 7, 20, b - 9);
    this.sun.target.position.set(a, 0, b);
    this.sun.target.updateMatrixWorld();
  }
  render() {
    this.live.rebuild(this.shown);
    const p = this.pts.geometry;
    p.setDrawRange(0, this.pn);
    for (const k of ['position', 'ink', 'size']) p.attributes[k].needsUpdate = true;
    const d = this.danger.geometry;
    d.setDrawRange(0, this.marks * 6);
    d.attributes.position.needsUpdate = d.attributes.ink.needsUpdate = true;
    this.lamp.render(this.view.gl);
    this.view.render(this.scene);
  }
  /** Start the next picture's sparks and danger marks. */
  begin() {
    this.pn = this.marks = 0;
    this.shown.length = 0;
  }
  /** kind: 0 a solid chip, 1 a glowing square, 2 a soft glow. */
  put(x: number, y: number, z: number, s: number, r: number, g: number, b: number, a: number, kind: number) {
    if (this.pn >= POINTS) return;
    const i = this.pn++;
    this.pAt.set([x, y, z], i * 3);
    this.pInk.set([r, g, b, a], i * 4);
    this.pSize.set([s, kind], i * 2);
  }
  show(key: string, x: number, y: number, z: number, turn = 0, size = 1) {
    this.shown.push({ key, draw: LIVE[key], x, y, z, turn, size });
  }
  mark(x: number, z: number, r: number, k: number) {
    if (this.marks >= MARKS) return;
    const i = this.marks++;
    this.dangerAt.set([x - r, 0.03, z + r, x + r, 0.03, z + r, x + r, 0.03, z - r, x - r, 0.03, z - r], i * 12);
    this.dangerInk.set([-1, 1, r, k, 1, 1, r, k, 1, -1, r, k, -1, -1, r, k], i * 16);
  }
  /** Shows the block under the hand, or hides it. */
  aim(tile: number[] | null, progress = 0, ok = true) {
    this.cursor.visible = !!tile;
    if (!tile) return;
    const [i, j] = tile;
    const h = this.plan.solid(i, j) ? this.terrain.height(i, j) + 1.5 / N : this.plan.at(i, j) ? 0.72 : 0.03;
    this.cursor.position.set(i + 0.5, 0, j + 0.5);
    this.cursor.scale.set(1.04, h + 0.02, 1.04);
    this.cur.h.value = h;
    this.cur.p.value = progress;
    this.cur.ok.value = ok ? 1 : 0;
  }
  swing(x: number, z: number, a: number, k: number, hex: number) {
    this.crescent.visible = k > 0;
    if (k <= 0) return;
    this.crescent.position.set(x, 0.62, z);
    this.crescent.rotation.y = a;
    this.crescent.scale.setScalar(1.65);
    this.slash.a.value = k;
    this.slash.ink.value.setHex(hex);
  }

  // ------------------------------------------------------------- the cast

  actor(kind: string): Actor {
    return new Actor(kind, this.scene);
  }
  segment(owner: Actor, i: number): THREE.Group {
    const g = new THREE.Group();
    const m = partMesh(foes.wyrmSeg(i > 9), owner.rig.mat);
    g.add(m);
    this.scene.add(g);
    return g;
  }
  /** The miner, dressed and holding whatever the bag says. */
  miner(look: Look, held: string | null): Rig {
    const key = `${lookKey(look)}${held}`;
    let r = this.heroes.get(key);
    if (!r) {
      const how = !held ? 'none' : held.startsWith('rod') ? 'pick' : LONG.test(held) && held !== 'arrow' ? (held.slice(0, -1) as 'pick') : 'thing';
      r = minerRig(look, how, held ? heldPart(held) : undefined);
      if (this.heroes.size > 24) {
        for (const o of this.heroes.values()) o.mat.dispose();
        this.heroes.clear();
      }
      this.heroes.set(key, r);
    }
    if (r !== this.hero) {
      this.hero?.root.removeFromParent();
      this.hero = r;
      this.scene.add(r.root);
    }
    return r;
  }
  /** Somebody else, with a face and a hat of their own. */
  person(look: Look): Rig {
    const r = minerRig(look);
    this.scene.add(r.root);
    return r;
  }
  leave(r: Rig) {
    r.root.removeFromParent();
    r.mat.dispose();
  }
  /** The miner standing still, for the bag: a picture in the same style as the items. */
  portrait(look: Look): string {
    return this.icons.person(lookKey(look), () => {
      const r = minerRig(look);
      animate(r, still({ t: 1 }));
      r.root.rotation.y = Math.PI / 4 + 0.25;
      return r;
    });
  }
  /** A creature for the notebook, made to fit the same frame whatever its size. */
  creature(kind: string): string {
    return this.icons.person(`foe-${kind}`, () => {
      const r = body(kind);
      // Early in a wingbeat, with the wings held a little up.
      animate(r, still({ t: 0.03 }));
      // The moth is all wing: lean it over so they show.
      if (kind === 'boss1') r.root.rotation.x = 0.75;
      const box = new THREE.Box3().setFromObject(r.root);
      const [size, mid] = [box.getSize(new THREE.Vector3()), box.getCenter(new THREE.Vector3())];
      const k = 1.75 / Math.max(size.y * 1.05, size.x * (kind === 'boss1' ? 0.75 : 1), size.z);
      const holder = r.root;
      holder.scale.multiplyScalar(k);
      holder.position.sub(mid).multiplyScalar(k);
      holder.position.y += 0.55;
      const turn = new THREE.Group();
      turn.rotation.y = Math.PI / 4 + 0.35;
      turn.add(holder);
      return { ...r, root: turn };
    });
  }
  pose(r: Rig, over: Partial<Pose>) {
    animate(r, still(over));
  }
  item(id: string): THREE.Group {
    const g = new THREE.Group();
    const m = new THREE.Mesh(itemGeo(id), this.loose);
    m.castShadow = true;
    m.scale.setScalar(LONG.test(id) ? 0.6 : 0.46);
    if (LONG.test(id) && id !== 'arrow') m.position.y = 0.3;
    g.add(m);
    this.scene.add(g);
    return g;
  }
  /** The float at the end of a line. */
  float(): THREE.Group {
    const g = new THREE.Group();
    const m = new THREE.Mesh(geo('bobber', bobber), this.loose);
    m.scale.setScalar(0.62);
    m.castShadow = true;
    g.add(m);
    this.scene.add(g);
    return g;
  }
  /** An arrow, or a bolt of light in the colour it was thrown with. */
  shot(flying: boolean, s: number, c: number[]): THREE.Group {
    const g = new THREE.Group();
    const top = Math.max(...c, 0.01);
    const hex = c.reduce((h, v) => h * 256 + Math.round(255 * Math.sqrt(v / top)), 0);
    const m = new THREE.Mesh(
      flying
        ? geo('arrow', arrow)
        : geo(`bolt${hex}`, (d) =>
            d
              .box(-3, -2, -3, 3, 2, 3, hex + GLOW)
              .box(-2, -3, -2, 2, 3, 2, hex + GLOW)
              .box(-1, -1, -1, 1, 4, 1, 0xffffff + GLOW)
              .pair(3, -2, -3, 3, 2, -3, -1)
              .pair(3, -2, 3, 3, 2, 3, -1),
          ),
      this.loose,
    );
    m.scale.setScalar(s);
    m.castShadow = flying;
    g.add(m);
    this.scene.add(g);
    return g;
  }
}
const ink = new THREE.Color();
const over = new THREE.Vector3();
