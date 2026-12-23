import * as THREE from 'three';

// Light underground. A coarse flood of colour creeps round corners on the CPU; on
// top of it a small picture of the floor plan is lit by every lamp, with shadows.
// Everything in the scene reads that picture, so a base can hold any number of torches.

const L = 60;
const CELLS = L * L;
const LAMPS = 26;
const POSTS = 14;

export interface Lamp { x: number; z: number; reach: number; r: number; g: number; b: number }
export interface Cell { solid: boolean; clear: boolean; thing: boolean; liquid: number; light: number[] | null }

export const shared = {
  uMap: { value: null as THREE.Texture | null },
  uPlan: { value: null as THREE.Texture | null },
  uFrom: { value: new THREE.Vector2() },
  uTime: { value: 0 },
};
/** GLSL that reads the picture. */
export const LAMP_GLSL = /* glsl */ `
uniform sampler2D uMap, uPlan; uniform vec2 uFrom; uniform float uTime;
vec3 lampAt(vec2 p) { return texture2D(uMap, (p - uFrom) / ${L}.).rgb; }
vec4 planAt(vec2 p) { return texture2D(uPlan, (p - uFrom) / ${L}.); }
float lum(vec3 c) { return dot(c, vec3(.35, .5, .15)); }
vec3 lampOn(vec2 p, vec3 n) {
  vec3 l = lampAt(p);
  vec2 g = vec2(lum(lampAt(p + vec2(.55, 0.))) - lum(lampAt(p - vec2(.55, 0.))), lum(lampAt(p + vec2(0., .55))) - lum(lampAt(p - vec2(0., .55)))) / (lum(l) + .03);
  vec3 to = normalize(vec3(clamp(g.x, -1.6, 1.6), .8, clamp(g.y, -1.6, 1.6)));
  return l * (.35 + .95 * max(dot(n, to), 0.));
}
float hash2(vec2 p) { p = mod(p, 1021.); p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y); }
`;

/** Adds the lamps to one of three's Lambert materials. */
export function readLamps(s: THREE.WebGLProgramParametersWithUniforms, reach = 0.3) {
  Object.assign(s.uniforms, shared);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt, vFace;').replace(
    '#include <project_vertex>', /* glsl */ `#include <project_vertex>
    vec4 lampPos = vec4(transformed, 1.); vec3 lampNor = objectNormal;
    #ifdef USE_INSTANCING
      lampPos = instanceMatrix * lampPos; lampNor = mat3(instanceMatrix) * lampNor;
    #endif
    vAt = (modelMatrix * lampPos).xyz; vFace = mat3(modelMatrix) * lampNor;`,
  );
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vAt, vFace;\n${LAMP_GLSL}`).replace(
    '#include <lights_fragment_end>', /* glsl */ `#include <lights_fragment_end>
    { vec3 f = normalize(vFace); float seen = lum(lampAt(vAt.xz + f.xz * .5)); reflectedLight.directDiffuse *= .12 + .88 * smoothstep(.02, .5, seen); reflectedLight.indirectDiffuse += diffuseColor.rgb * lampOn(vAt.xz + f.xz * ${reach.toFixed(2)}, f); }`,
  );
}

export class Lamplight {
  readonly size = L;
  x0 = 0;
  z0 = 0;
  /** Where the headlamp stands, where it points and how far it carries. */
  readonly beam = new THREE.Vector4(0, 0, 0, 0);
  beamPower = 0;
  private r = new Float32Array(CELLS);
  private g = new Float32Array(CELLS);
  private b = new Float32Array(CELLS);
  private keep = new Float32Array(CELLS);
  private flood = new Uint8Array(CELLS * 4);
  private plan = new Uint8Array(CELLS * 4);
  private floodTex = tex(this.flood);
  private planTex = tex(this.plan);
  private target: THREE.WebGLRenderTarget;
  private lampAt = Array.from({ length: LAMPS }, () => new THREE.Vector4());
  private lampInk = Array.from({ length: LAMPS }, () => new THREE.Vector3());
  private posts = Array.from({ length: POSTS }, () => new THREE.Vector3());
  private mat: THREE.ShaderMaterial;
  private scene = new THREE.Scene();
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  constructor(fine: number) {
    this.target = new THREE.WebGLRenderTarget(L * fine, L * fine, { type: THREE.HalfFloatType, depthBuffer: false });
    shared.uMap.value = this.target.texture;
    shared.uPlan.value = this.planTex;
    this.mat = new THREE.ShaderMaterial({
      uniforms: {
        flood: { value: this.floodTex }, plan: { value: this.planTex }, from: shared.uFrom,
        at: { value: this.lampAt }, ink: { value: this.lampInk }, lamps: { value: 0 },
        post: { value: this.posts }, posts: { value: 0 }, beam: { value: this.beam }, power: { value: 0 },
      },
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: /* glsl */ `
        varying vec2 v; uniform sampler2D flood, plan; uniform vec2 from; uniform vec4 at[${LAMPS}]; uniform vec3 ink[${LAMPS}];
        uniform vec3 post[${POSTS}]; uniform int lamps, posts; uniform vec4 beam; uniform float power;
        float reachOf(vec2 w, vec2 d, float r) {
          float sh = 1.;
          for (int q = 1; q < 14; q++) {
            float f = float(q) / 14.; vec4 oc = texture2D(plan, (w + d * f - from) / ${L}.); float e = r * f;
            sh *= 1. - smoothstep(.42, .8, oc.r);
            sh *= 1. - .5 * smoothstep(.45, .95, oc.g) * smoothstep(.45, .7, e) * smoothstep(2.6, 1.2, e) * step(.9, r - e);
          }
          return sh;
        }
        void main() {
          vec2 w = from + v * ${L}.; vec3 b = texture2D(flood, v).rgb; b = b * b * 2.;
          vec3 l = b * .62; float own = texture2D(plan, v).r;
          for (int i = 0; i < ${LAMPS}; i++) {
            if (i >= lamps) break;
            vec2 d = at[i].xy - w; float r = length(d); if (r > at[i].z) continue;
            float k = 1. - r / at[i].z; k = k * k * (1. + 1.2 * k); float sh = reachOf(w, d, r);
            if (own < .5) for (int q = 0; q < ${POSTS}; q++) {
              if (q >= posts) break;
              vec2 g = post[q].xy - w; float cr = post[q].z; if (length(g) < cr) continue;
              float t = dot(g, d) / (r * r); if (t <= 0. || t * r > r - .62) continue;
              float e = length(g - d * t), far = t * r;
              sh *= 1. - .6 * smoothstep(cr * (1. + far * .25), cr * .45, e) * smoothstep(3., .4, far);
            }
            l += ink[i] * k * sh * (1. - own * .7);
          }
          if (power > 0.) {
            vec2 d = beam.xy - w; float r = length(d), a = dot(-d / max(r, .01), vec2(sin(beam.z), cos(beam.z)));
            if (r < beam.w) l += vec3(1.25, 1.08, .74) * power * smoothstep(.74, .93, a) * smoothstep(.3, 1.4, r) * pow(1. - r / beam.w, 1.3) * reachOf(w, d, r) * (1. - own * .5);
          }
          l /= 1. + .3 * max(l.r, max(l.g, l.b));
          gl_FragColor = vec4(l, 1.);
        }`,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat);
    quad.frustumCulled = false;
    this.scene.add(quad);
  }

  /** Light everything around a point. `extra` are lamps that move; `bodies` throw shadows. */
  spread(cx: number, cz: number, cell: (i: number, j: number) => Cell, extra: Lamp[], bodies: [number, number, number][], time: number) {
    this.x0 = Math.floor(cx) - L / 2;
    this.z0 = Math.floor(cz) - L / 2;
    shared.uFrom.value.set(this.x0, this.z0);
    const { r, g, b, keep, plan, flood } = this;
    const lamps: (Lamp & { d: number })[] = [];
    for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
      const q = y * L + x;
      const c = cell(this.x0 + x, this.z0 + y);
      const wall = c.solid && !c.clear;
      let [R, G, B] = c.light ?? NONE;
      if (R + G + B > 1.5) lamps.push({ x: this.x0 + x + 0.5, z: this.z0 + y + 0.5, reach: 7 + (R + G + B) * 0.9, r: R, g: G, b: B, d: 0 });
      if (c.liquid === 2 && !wall) [R, G, B] = [1, 0.32, 0.05];
      r[q] = R; g[q] = G; b[q] = B;
      keep[q] = wall ? 0.52 : 0.86;
      plan[q * 4] = wall ? 255 : 0;
      plan[q * 4 + 1] = c.thing ? 255 : 0;
      plan[q * 4 + 2] = c.liquid && !wall ? 255 : 0;
      plan[q * 4 + 3] = c.liquid === 2 ? 255 : 0;
    }
    for (const e of extra) {
      if (e.reach > 0) lamps.push({ ...e, d: 0 });
      const x = Math.floor(e.x) - this.x0, y = Math.floor(e.z) - this.z0;
      if (x < 0 || y < 0 || x >= L || y >= L) continue;
      const q = y * L + x;
      r[q] = Math.max(r[q], e.r); g[q] = Math.max(g[q], e.g); b[q] = Math.max(b[q], e.b);
    }
    const flow = (q: number, p: number) => {
      const k = keep[q];
      if (r[p] * k > r[q]) r[q] = r[p] * k;
      if (g[p] * k > g[q]) g[q] = g[p] * k;
      if (b[p] * k > b[q]) b[q] = b[p] * k;
    };
    for (let k = 0; k < 2; k++) {
      for (let y = 0; y < L; y++) {
        for (let x = 1; x < L; x++) flow(y * L + x, y * L + x - 1);
        for (let x = L - 2; x >= 0; x--) flow(y * L + x, y * L + x + 1);
      }
      for (let y = 1; y < L; y++) for (let x = 0; x < L; x++) flow(y * L + x, (y - 1) * L + x);
      for (let y = L - 2; y >= 0; y--) for (let x = 0; x < L; x++) flow(y * L + x, (y + 1) * L + x);
    }
    const e = (v: number) => Math.min(255, Math.sqrt(v / 2) * 255);
    for (let q = 0; q < CELLS; q++) {
      flood[q * 4] = e(r[q]); flood[q * 4 + 1] = e(g[q]); flood[q * 4 + 2] = e(b[q]); flood[q * 4 + 3] = 255;
    }
    this.floodTex.needsUpdate = this.planTex.needsUpdate = true;
    for (const s of lamps) s.d = Math.hypot(s.x - cx, s.z - cz) - s.reach * 0.5;
    lamps.sort((p, q) => p.d - q.d);
    const n = Math.min(LAMPS, lamps.length);
    for (let i = 0; i < n; i++) {
      const s = lamps[i];
      const f = 0.94 + 0.06 * Math.sin(time * 9 + s.x * 5 + s.z * 3) * Math.sin(time * 5.3 + s.x);
      this.lampAt[i].set(s.x, s.z, s.reach, 0);
      this.lampInk[i].set(s.r * f, s.g * f, s.b * f);
    }
    bodies.sort((p, q) => Math.hypot(p[0] - cx, p[1] - cz) - Math.hypot(q[0] - cx, q[1] - cz));
    const m = Math.min(POSTS, bodies.length);
    for (let i = 0; i < m; i++) this.posts[i].set(...bodies[i]);
    this.mat.uniforms.lamps.value = n;
    this.mat.uniforms.posts.value = m;
    this.mat.uniforms.power.value = this.beamPower;
  }

  /** The flood light on a tile, for things worked out on the CPU. */
  at(x: number, z: number): [number, number, number] {
    const q = clamp(Math.floor(z) - this.z0) * L + clamp(Math.floor(x) - this.x0);
    return [this.r[q] * 1.1, this.g[q] * 1.1, this.b[q] * 1.1];
  }
  render(gl: THREE.WebGLRenderer) {
    gl.setRenderTarget(this.target);
    gl.render(this.scene, this.cam);
  }
}
const NONE = [0, 0, 0];
const clamp = (v: number) => Math.max(0, Math.min(L - 1, v));
function tex(data: Uint8Array): THREE.DataTexture {
  const t = new THREE.DataTexture(data as Uint8Array<ArrayBuffer>, L, L, THREE.RGBAFormat);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  return t;
}
