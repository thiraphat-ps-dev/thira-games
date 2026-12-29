'use strict';
/* Press Me Not: the studio, the button, the hand, sound and speech. The stages are in stages.js. */
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a), $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- save ---------- */
const KEY = 'tg-pressmenot';
let SAVE = { stage: 0, best: 0, ends: {}, sound: 1, music: 1 };
try { Object.assign(SAVE, JSON.parse(localStorage.getItem(KEY) || localStorage.getItem('press-me-not') || '{}')); } catch (e) {}
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(SAVE)); } catch (e) {} };

/* ---------- sound: everything is made here, no voices ---------- */
const A = { ac: null };
function audio() {
  if (A.ac) { if (A.ac.state === 'suspended') A.ac.resume(); return; }
  try {
    const a = A.ac = new AudioContext(), c = a.createDynamicsCompressor();
    c.connect(a.destination);
    A.out = a.createGain(); A.out.gain.value = SAVE.sound ? .5 : 0; A.out.connect(c);
    A.mus = a.createGain(); A.mus.gain.value = SAVE.music ? .16 : 0; A.mus.connect(c);
    A.noise = a.createBuffer(1, a.sampleRate, a.sampleRate);
    const d = A.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    A.next = a.currentTime + .3; A.bar = 0;
  } catch (e) { A.ac = null; }
}
function tone(f0, f1, len, vol, type = 'sine', wait = 0, out = A.out) {
  if (!A.ac) return;
  const a = A.ac, t = a.currentTime + wait, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0006, t + len);
  o.connect(g).connect(out); o.start(t); o.stop(t + len + .02);
}
function hiss(f0, f1, len, vol, q = 1, type = 'bandpass', wait = 0, out = A.out) {
  if (!A.ac) return;
  const a = A.ac, t = a.currentTime + wait, s = a.createBufferSource(), b = a.createBiquadFilter(), g = a.createGain();
  s.buffer = A.noise; s.loop = true; b.type = type; b.Q.value = q;
  b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0006, t + len);
  s.connect(b).connect(g).connect(out); s.start(t, rnd(0, .8)); s.stop(t + len + .02);
}
const SND = {
  press() { tone(210, 70, .12, .9, 'triangle'); hiss(2400, 900, .05, .8); tone(1500, 1100, .03, .25, 'square'); tone(320, 420, .07, .3, 'triangle', .11); hiss(3200, 2600, .03, .4, 1, 'bandpass', .11); },
  miss() { tone(170, 110, .07, .3, 'triangle'); hiss(700, 400, .05, .3); },
  hop() { tone(260, 620, .13, .3, 'sine'); },
  step() { hiss(1300, 700, .03, .16, 2); },
  squeak() { tone(900, 1500, .07, .22, 'sine'); tone(1500, 1000, .08, .18, 'sine', .07); },
  land() { tone(130, 55, .16, .7, 'triangle'); hiss(500, 200, .1, .4); },
  crack() { hiss(5200, 3000, .07, .7, 3); tone(2400, 1900, .05, .2, 'square'); },
  smash() { hiss(6000, 1800, .5, .9, .6, 'highpass'); for (let i = 0; i < 9; i++) tone(rnd(1800, 5200), rnd(1500, 4200), rnd(.1, .4), .12, 'sine', i * .035); },
  honk() { for (const f of [311, 392]) tone(f, f * .98, .55, .3, 'sawtooth'); },
  bell() { tone(988, 985, .5, .4); tone(784, 780, .8, .4, 'sine', .28); },
  ding() { tone(1319, 1316, .7, .35); tone(2637, 2630, .4, .12); },
  tada() { [523, 659, 784, 1047].forEach((f, i) => tone(f, f, i === 3 ? .7 : .14, .3, 'triangle', i * .09)); },
  peel() { hiss(1400, 4200, .22, .5, 1.5); },
  paper() { hiss(3000, 1800, .1, .35, .8); },
  slam() { tone(120, 38, .3, 1, 'triangle'); hiss(900, 120, .2, .8, .7, 'lowpass'); },
  buzz() { tone(130, 120, .28, .3, 'square'); },
  pop() { tone(500, 1200, .06, .35); hiss(2600, 1200, .05, .4); },
  talk() { tone(rnd(620, 760), 600, .025, .1, 'triangle'); },
  off() { tone(300, 40, .9, .4, 'sawtooth'); },
  pat() { hiss(420, 260, .12, .35, .9); },
};
const snd = (n) => { if (A.ac && SAVE.sound) SND[n](); };
/* lift music: slow bossa on soft keys */
const CH = [[53, 57, 60, 64], [50, 53, 57, 60], [55, 58, 62, 65], [48, 52, 58, 62]], TUNE = [72, 0, 69, 0, 0, 67, 65, 0, 0, 65, 67, 69, 0, 0, 0, 0, 70, 0, 67, 0, 0, 65, 62, 0, 0, 64, 0, 67, 0, 0, 0, 0];
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
function music() {
  if (!A.ac || !SAVE.music || document.hidden || A.ac.state !== 'running') { if (A.ac) A.next = Math.max(A.next, A.ac.currentTime + .1); return; }
  const E = 60 / 116 / 2;
  while (A.next < A.ac.currentTime + .25) {
    const n = A.bar++, w = Math.max(0, A.next - A.ac.currentTime), c = CH[(n / 8 | 0) % 4], s = n % 8;
    if (s === 0 || s === 3 || s === 6) c.forEach((m) => tone(hz(m), hz(m), .34, .16, 'triangle', w, A.mus));
    if (s === 0 || s === 4) tone(hz(c[s ? 2 : 0] - 12), hz(c[s ? 2 : 0] - 12), .5, .55, 'sine', w, A.mus);
    hiss(7000, 6500, .04, s % 2 ? .1 : .2, 1, 'bandpass', w, A.mus);
    const m = TUNE[n % 32]; if (m && (n / 64 | 0) % 2 === 0) { tone(hz(m), hz(m), .5, .3, 'sine', w, A.mus); tone(hz(m + 12), hz(m + 12), .2, .06, 'sine', w, A.mus); }
    A.next += E;
  }
}

/* ---------- studio ---------- */
const canvas = $('c'), R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
R.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 1, 80);
{ /* soft boxes for the reflections */
  const s = new THREE.Scene(), box = (x, y, z, w, h, d, k) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k) })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.background = new THREE.Color(.42, .42, .44);
  box(-5, 8, 2, 5, 5, .1, 9); box(7, 5, -3, 2, 7, .1, 5); box(0, 5, -9, 9, 2, .1, 3.5); box(0, -8, 0, 20, 20, .1, .35);
  const p = new THREE.PMREMGenerator(R); scene.environment = p.fromScene(s, .03).texture;
}
const hemi = new THREE.HemisphereLight('#ffffff', '#ffffff', .75), sun = new THREE.DirectionalLight('#fff6e8', 2.1);
sun.position.set(-5.5, 11, 4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 34 });
scene.add(hemi, sun, sun.target);
const floorMat = new THREE.ShadowMaterial({ opacity: .3 }), floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), floorMat);
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

const phys = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .32, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: .55, ...o });
const matte = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .75, envMapIntensity: .5, ...o });
const MAT = { chrome: new THREE.MeshStandardMaterial({ color: '#d9dade', roughness: .18, metalness: 1, envMapIntensity: 1.1 }), black: matte('#1d1b20', { roughness: .5 }), white: matte('#fbfaf6'), cream: phys('#efe8d8', { roughness: .45, clearcoat: .4 }) };
function mesh(geo, mat, x = 0, y = 0, z = 0, parent = scene) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
const GEO = {}, geo = (k, f) => GEO[k] || (GEO[k] = f());
const ball = () => geo('ball', () => new THREE.SphereGeometry(1, 28, 20)), rod = () => geo('rod', () => new THREE.CylinderGeometry(1, 1, 1, 14).translate(0, .5, 0));
const lathe = (pts, seg = 72) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
/* profile with rounded corners: every corner has its own radius */
function round(pts) {
  const out = [];
  pts.forEach(([x, y, r], i) => {
    if (!r) return out.push([x, y]);
    const p = pts[i - 1], n = pts[i + 1], a = Math.hypot(p[0] - x, p[1] - y), b = Math.hypot(n[0] - x, n[1] - y);
    const s = [x + (p[0] - x) / a * r, y + (p[1] - y) / a * r], e = [x + (n[0] - x) / b * r, y + (n[1] - y) / b * r];
    for (let k = 0; k <= 7; k++) { const t = k / 7, u = 1 - t; out.push([u * u * s[0] + 2 * u * t * x + t * t * e[0], u * u * s[1] + 2 * u * t * y + t * t * e[1]]); }
  });
  return out;
}
const UP = V(0, 1, 0), tmpA = V(), tmpB = V();
function span(m, a, b, r) { tmpA.subVectors(b, a); const l = tmpA.length() || .001; m.position.copy(a); m.scale.set(r, l, r); m.quaternion.setFromUnitVectors(UP, tmpA.divideScalar(l)); }

/* ---------- pictures with words ---------- */
const FONT = '"Mali","Leelawadee UI",sans-serif', PLEX = '"IBM Plex Sans Thai","Leelawadee UI",sans-serif';
const painted = new Set(); /* everything with words is painted again when the language changes */
function canvasTex(w, h, paint) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.redraw = (p) => { if (p) paint = p; const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); paint(g, w, h); t.needsUpdate = true; };
  t.redraw(); painted.add(t); return t;
}
function fit(g, text, x, y, width, size, font = FONT, weight = 700, gap = 1.12) {
  const lines = Lang.tr(text).split('\n'), set = (s) => (g.font = `${weight} ${s}px ${font}`);
  set(size); const w = Math.max(...lines.map((l) => g.measureText(l).width)); if (w > width) set(size = size * width / w);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((l, i) => g.fillText(l, x, y + (i - (lines.length - 1) / 2) * size * gap));
}
const repaint = () => painted.forEach((t) => t.redraw());
addEventListener('langchange', repaint);
if (document.fonts) document.fonts.ready.then(() => Promise.all([document.fonts.load('700 40px Mali', 'กa'), document.fonts.load('700 40px "IBM Plex Sans Thai"', 'กa')])).then(repaint, () => {});

/* the stage number painted on the floor */
let floorNo = '', floorInk = '#000';
const numTex = canvasTex(1024, 640, (g, w, h) => { g.fillStyle = floorInk; g.font = `700 620px ${PLEX}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(floorNo, w / 2, h * .85); });
const numMat = new THREE.MeshBasicMaterial({ map: numTex, transparent: true, depthWrite: false, opacity: .13 }), num = new THREE.Mesh(new THREE.PlaneGeometry(11.2, 7), numMat);
num.rotation.x = -Math.PI / 2; num.position.set(0, .004, -.9); num.renderOrder = -1; scene.add(num);

/* ---------- characters ---------- */
const CAP = () => geo('cap', () => {
  const g = lathe(round([[0, 0], [.93, 0, .02], [.93, .44, .17], [.62, .56, .2], [0, .58]])), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, .5 + p.getX(i) / 1.9, .5 - p.getZ(i) / 1.9);
  return g;
});
const BODY = () => geo('body', () => lathe(round([[0, 0], [1.16, 0, .12], [1.3, .66, .13], [1.02, .7, .03], [1, .5], [0, .5]])));
const RING = () => geo('ring', () => new THREE.TorusGeometry(1.02, .055, 14, 72).rotateX(Math.PI / 2));
const cast = new Set(), LEG = 1.4, TILT = .24;
class Button {
  constructor({ cap = '#e0182a', body = null, label = 'PRESS', ink = '#fff', scale = 1, shoe = '#1d1b20' } = {}) {
    this.g = new THREE.Group(); scene.add(this.g); this.cap = cap; this.ink = ink; this.size = scale;
    this.trunk = new THREE.Group(); this.g.add(this.trunk);
    this.bodyMat = body ? phys(body, { roughness: .45, clearcoat: .4 }) : MAT.cream;
    this.body = mesh(BODY(), this.bodyMat, 0, 0, 0, this.trunk); mesh(RING(), MAT.chrome, 0, .7, 0, this.trunk);
    this.text = label; this.tex = canvasTex(512, 512, (g, w, h) => this.paint(g, w, h));
    this.capMat = phys('#fff', { map: this.tex, roughness: .28, envMapIntensity: .62 });
    this.top = mesh(CAP(), this.capMat, 0, .52, 0, this.trunk);
    this.legs = [-1, 1].map((s) => {
      const f = new THREE.Group(); this.g.add(f);
      const sh = mesh(ball(), matte(shoe, { roughness: .4 }), 0, .13, .09, f); sh.scale.set(.19, .14, .3);
      const so = mesh(ball(), MAT.white, 0, .045, .09, f); so.scale.set(.205, .05, .315);
      return { s, f, l: mesh(rod(), MAT.black, 0, 0, 0, this.g), sock: mesh(rod(), MAT.white, 0, 0, 0, this.g) };
    });
    this.arms = [-1, 1].map((s) => {
      const h = new THREE.Group(); this.g.add(h);
      mesh(ball(), MAT.white, 0, 0, 0, h).scale.set(.19, .2, .17); const t = mesh(ball(), MAT.white, -s * .14, .1, .02, h); t.scale.set(.07, .12, .07); t.rotation.z = s * .6;
      return { s, h, p: V(s * 1.5, .3, .2), u: mesh(rod(), MAT.black, 0, 0, 0, this.g), l: mesh(rod(), MAT.black, 0, 0, 0, this.g) };
    });
    this.x = this.z = this.y = 0; this.vx = this.vz = this.vy = 0; this.leg = 0; this.legT = 0; this.arm = 0; this.armT = 0; this.pose = 'down';
    this.down = 0; this.downV = 0; this.hold = 0; this.sq = 1; this.sqV = 0; this.walk = 0; this.shake = 0; this.face = 0; this.lean = V(); this.spin = 0; this.flip = 0; this.grow = 1;
    this.top.userData.who = this; this.body.userData.who = this; this.body.userData.part = 'body';
    cast.add(this); this.sync(0);
  }
  paint(g, w, h) {
    g.fillStyle = this.cap; g.fillRect(0, 0, w, h); g.fillStyle = this.ink;
    /* taller and a little lower than flat type: the camera sees the cap at an angle */
    g.save(); g.translate(w / 2, h * .6); g.scale(1, 1.22); fit(g, this.text, 0, 0, w * .7, this.text.length < 4 ? 190 : 150); g.restore();
  }
  label(t) { if (t !== this.text) { this.text = t; this.tex.redraw(); } return this; }
  colour(c) { if (c !== this.cap) { this.cap = c; this.tex.redraw(); } return this; }
  at(x, z, y = 0) { this.x = x; this.z = z; this.y = y; this.vx = this.vz = this.vy = 0; return this; }
  stand(v = 1) { this.legT = v; return this; }
  hands(v = 1, pose = 'down') { this.armT = v; this.pose = pose; return this; }
  hop(v = 5) { if (this.y <= .01) { this.vy = v; this.sq = .8; } return this; }
  punch() { this.downV = -14; this.sqV -= 3.4; }
  headY() { return (this.leg * LEG + 1.08) * this.size * this.grow + this.y; }
  sync(dt) {
    const S = this.size * this.grow, run = Math.hypot(this.vx, this.vz);
    this.x += this.vx * dt; this.z += this.vz * dt;
    if (this.y > 0 || this.vy) { this.vy -= 22 * dt; this.y += this.vy * dt; if (this.y <= 0) { if (this.vy < -6) { snd('land'); this.sqV -= 5; } this.y = 0; this.vy = 0; } }
    this.leg += (this.legT - this.leg) * Math.min(1, dt * 9); this.arm += (this.armT - this.arm) * Math.min(1, dt * 10);
    this.downV += (-420 * (this.down - (this.hold ? -.3 : 0)) - 24 * this.downV) * dt; this.down = clamp(this.down + this.downV * dt, -.34, .07);
    this.sqV += (-260 * (this.sq - 1) - 13 * this.sqV) * dt; this.sq = clamp(this.sq + this.sqV * dt, .55, 1.4);
    const before = this.walk; this.walk += (run > .15 ? 5 + run * 2.4 / S : 0) * dt;
    if (run > .15 && this.leg > .5 && (this.walk / Math.PI | 0) !== (before / Math.PI | 0)) snd('step');
    const go = clamp(run / 2.5, 0, 1); this.lean.x += (clamp(this.vx * .055, -.38, .38) - this.lean.x) * Math.min(1, dt * 9); this.lean.z += (clamp(this.vz * .05, -.3, .3) - this.lean.z) * Math.min(1, dt * 9);
    if (run > .3) { let d = Math.atan2(this.vx, this.vz) - this.face; d = Math.atan2(Math.sin(d), Math.cos(d)); this.face += d * Math.min(1, dt * 12); } else this.face += -this.face * Math.min(1, dt * 6);
    this.g.position.set(this.x + (this.shake ? rnd(-1, 1) * this.shake : 0), this.y, this.z); this.g.scale.setScalar(S);
    const h = this.leg * LEG + Math.abs(Math.sin(this.walk)) * .13 * go * this.leg, w = 1 / Math.sqrt(this.sq), T = this.trunk;
    T.position.y = h; T.scale.set(w, this.sq, w); T.rotation.set(this.lean.z + TILT * this.leg, this.spin, -this.lean.x + this.flip); this.top.position.y = .52 + this.down;
    if (this.flip) T.position.y += Math.abs(Math.sin(this.flip / 2)) * 1.25;
    const sf = Math.sin(this.face), cf = Math.cos(this.face);
    for (const L of this.legs) {
      const vis = this.leg > .04; L.f.visible = L.l.visible = L.sock.visible = vis; if (!vis) continue;
      const ph = this.walk + (L.s > 0 ? Math.PI : 0), sw = Math.sin(ph) * .42 * go, up = Math.max(0, Math.cos(ph)) * .3 * go + (this.y > .1 ? .12 : 0), side = L.s * .45;
      const fx = side * cf + sw * sf, fz = -side * sf + sw * cf + .42;
      L.f.position.set(fx, up * this.leg, fz); L.f.rotation.set(up * 1.2, this.face + L.s * .18, 0, 'YXZ'); L.f.scale.setScalar(clamp(this.leg * 1.3, .01, 1));
      const hip = V(side * cf * .95, h - .02, -side * sf * .95 + .5), an = V(fx, up * this.leg + .2, fz);
      span(L.l, an, hip, .062); span(L.sock, an, an.clone().lerp(hip, .28), .085);
    }
    const t = performance.now() / 1000, flap = Math.sin(t * 22);
    for (const M of this.arms) {
      const vis = this.arm > .05, s = M.s; M.h.visible = M.u.visible = M.l.visible = vis; if (!vis) continue;
      const P = { down: [1.55, h + .05 + Math.sin(this.walk + s) * .1, .25 + Math.sin(this.walk) * s * .5 * go], up: [1.75 + flap * .12, h + 1.5 + flap * s * .15, .1], cover: [.34, h + 1.32, .3 - s * .12], hips: [1.42, h + .22, .5], beg: [.2, h + .75, 1.55 + Math.sin(t * 9) * .08], wave: s > 0 ? [1.8 + Math.sin(t * 11) * .3, h + 1.6, .2] : [1.5, h + .1, .3], chin: s > 0 ? [.55, h + .55, 1.42] : [1.45, h + .2, .4], wai: [.1, h + .95 + Math.sin(t * 3) * .04, 1.5] }[this.pose];
      const k = Math.min(1, dt * 14 || 1); M.p.x += (P[0] * s - M.p.x) * k; M.p.y += (P[1] - M.p.y) * k; M.p.z += (P[2] - M.p.z) * k;
      const sh = V(s * 1.2, h + .42, 0), hand = sh.clone().lerp(M.p, this.arm), el = sh.clone().lerp(hand, .5); el.x += s * .3; el.y -= .12;
      M.h.position.copy(hand); M.h.scale.setScalar(clamp(this.arm, .01, 1)); span(M.u, sh, el, .05); span(M.l, el, hand, .05);
    }
  }
  leave() { scene.remove(this.g); painted.delete(this.tex); this.tex.dispose(); cast.delete(this); if (bubble.who === this) hush(); }
}

/* the finger: its tip is the origin, the arm runs towards the player */
class Hand {
  constructor(skin, cuff) {
    const g = this.g = new THREE.Group(), i = this.i = new THREE.Group(); scene.add(g); g.add(i);
    const m = matte(skin, { roughness: .62 }), c = phys(cuff), seg = (ax, ay, az, bx, by, bz, r) => { const a = V(ax, ay, az), b = V(bx, by, bz), q = mesh(new THREE.CapsuleGeometry(r, a.distanceTo(b), 8, 20), m, 0, 0, 0, i); q.position.copy(a).lerp(b, .5); q.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize()); return q; };
    seg(0, .16, .06, 0, .26, .95, .17);
    seg(.33, .3, .72, .33, .32, 1.05, .175); seg(.62, .27, .8, .62, .3, 1.1, .165); seg(.87, .22, .92, .87, .26, 1.15, .145);
    seg(-.2, .3, 1.3, -.36, .34, .78, .15);
    const palm = mesh(ball(), m, .4, .33, 1.38, i); palm.scale.set(.6, .34, .56);
    const ln = matte('#2a2830'); for (const x of [.18, .42, .66]) { const q = mesh(new THREE.CapsuleGeometry(.018, .3, 4, 8), ln, x, .665, 1.4, i); q.rotation.x = Math.PI / 2; q.castShadow = false; }
    const cu = mesh(new THREE.TorusGeometry(.36, .13, 16, 40), c, .42, .33, 1.92, i); cu.scale.y = .8;
    const sl = mesh(new THREE.CylinderGeometry(.33, .6, 14, 32), c, .42, .33, 8.9, i); sl.rotation.x = -Math.PI / 2; sl.scale.z = .8;
    i.rotation.set(.5, -.34, 0, 'YXZ'); this.p = V(0, 2, 6); this.t = V(0, 2, 6); this.dip = 0; this.flat = 0; this.v = 0;
    g.traverse((o) => (o.receiveShadow = false));
  }
  sync(dt) {
    const ox = this.p.x, oz = this.p.z; this.p.lerp(this.t, Math.min(1, dt * 28)); this.dip = Math.max(0, this.dip - dt * 5.5); this.flat = Math.max(0, this.flat - dt * .8);
    const v = dt ? Math.hypot(this.p.x - ox, this.p.z - oz) / dt : 0; this.v = lerp(this.v, v, .3);
    this.g.position.copy(this.p); this.i.position.y = .42 * (1 - Math.sin(Math.min(1, this.dip * 1.4) * Math.PI / 2)); this.i.scale.set(1 + this.flat * .35, 1 - this.flat * .65, 1 + this.flat * .2);
  }
}

/* ---------- bits: confetti, glass, drops ---------- */
const BITS = 320, bitGeo = new THREE.BoxGeometry(1, 1, 1), bitMesh = new THREE.InstancedMesh(bitGeo, matte('#fff', { roughness: .4 }), BITS), bits = [];
bitMesh.castShadow = true; bitMesh.frustumCulled = false; scene.add(bitMesh);
const D = new THREE.Object3D(), COL = new THREE.Color(), PAPER = ['#ffcf3f', '#e0182a', '#2f7df6', '#19b37d', '#ffffff', '#ff8a3c', '#9b5cf6'];
for (let i = 0; i < BITS; i++) { bitMesh.setMatrixAt(i, D.matrix.makeScale(0, 0, 0)); bitMesh.setColorAt(i, COL.set('#fff')); }
let bitN = 0;
function bit(o) { bits[bitN] = { x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0, w: .12, h: .02, d: .18, g: 9, drag: 0, life: 3, r: rnd(0, 6), s: rnd(0, 6), vr: rnd(-8, 8), vs: rnd(-8, 8), ...o }; bitMesh.setColorAt(bitN, COL.set(o.c || '#fff')); bitMesh.instanceColor.needsUpdate = true; bitN = (bitN + 1) % BITS; }
function confetti(x, y, z, n = 60) { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(1, 5); bit({ x, y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rnd(5, 11), drag: 1.6, c: PAPER[Math.random() * PAPER.length | 0], life: rnd(2.5, 4.5) }); } }
function puff(x, z, c = '#fff', n = 8) { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), s = rnd(.08, .2); bit({ x, y: .1, z, vx: Math.cos(a) * 2.4, vz: Math.sin(a) * 2.4, vy: rnd(1, 2.5), w: s, h: s, d: s, c, life: .5 }); } }
function drop(x, y, z) { bit({ x, y, z, vx: rnd(-1.6, 1.6), vy: rnd(2, 3.4), vz: rnd(0, 1.6), w: .08, h: .13, d: .08, c: '#8fd8ff', life: .7, vr: 0, vs: 0 }); }
/* biscuits */
const crumbs = [], cookieTex = canvasTex(256, 256, (g) => { g.fillStyle = '#d39a55'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#c0843f'; for (let i = 0; i < 40; i++) g.fillRect((i * 97) % 256, (i * 61) % 256, 7, 5); g.fillStyle = '#4a2814'; for (const [x, y, r] of [[86, 80, 17], [160, 66, 14], [196, 130, 18], [128, 134, 15], [70, 158, 15], [150, 196, 17], [40, 112, 10]]) { g.beginPath(); g.ellipse(x, y, r, r * .85, x, 0, TAU); g.fill(); } });
const cookieMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(.5, .46, .16, 26), [matte('#c0843f'), matte('#fff', { map: cookieTex }), matte('#c0843f')], 140); cookieMesh.castShadow = cookieMesh.receiveShadow = true; cookieMesh.frustumCulled = false; cookieMesh.count = 0; scene.add(cookieMesh);
function cookie() { if (crumbs.length < 140) crumbs.push({ x: rnd(-view.hw, view.hw), y: rnd(8, 11), z: rnd(view.z0, view.z1), v: 0, r: rnd(0, 6), s: rnd(0, 6), vr: rnd(-6, 6), k: rnd(.55, .95) }); }
function stepCookies(dt) {
  if (!crumbs.length && !cookieMesh.count) return; cookieMesh.count = crumbs.length;
  crumbs.forEach((b, i) => { const f = .08 * b.k + i * .0004; if (b.y > f || b.v > 0) { b.v -= 20 * dt; b.y += b.v * dt; b.r += b.vr * dt; if (b.y <= f) { b.y = f; b.v = b.v < -4 ? -b.v * .28 : 0; b.vr *= .5; if (!b.v) b.r = 0; if (Math.random() < .3) snd('step'); } } D.position.set(b.x, b.y, b.z); D.rotation.set(b.r, b.s, 0); D.scale.setScalar(b.k); D.updateMatrix(); cookieMesh.setMatrixAt(i, D.matrix); }); cookieMesh.instanceMatrix.needsUpdate = true;
}
function stepBits(dt) {
  stepCookies(dt);
  bits.forEach((b, i) => {
    if (!b) return; b.life -= dt; if (b.life <= 0) { bits[i] = null; bitMesh.setMatrixAt(i, D.matrix.makeScale(0, 0, 0)); return; }
    b.vy -= b.g * dt; const k = Math.exp(-b.drag * dt); b.vx *= k; b.vy *= k; b.vz *= k; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.r += b.vr * dt; b.s += b.vs * dt;
    if (b.y < .03) { b.y = .03; b.vy *= -.25; b.vx *= .6; b.vz *= .6; b.vr = b.vs = 0; if (Math.abs(b.vy) < .6) { b.r = 0; } }
    const s = Math.min(1, b.life * 3); D.position.set(b.x, b.y, b.z); D.rotation.set(b.r, b.s, 0); D.scale.set(b.w * s, b.h * s, b.d * s); D.updateMatrix(); bitMesh.setMatrixAt(i, D.matrix);
  });
  bitMesh.instanceMatrix.needsUpdate = true;
}

/* ---------- camera and pointer ---------- */
const view = { hw: 5, z0: -3, z1: 3, shake: 0, zoom: 1, tall: false };
function resize() {
  const w = innerWidth, h = innerHeight; R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setSize(w, h, false); cam.aspect = w / h; view.tall = w < h;
  const tan = Math.tan(14 * Math.PI / 180); view.dist = Math.max(16.4, 3.35 / (tan * cam.aspect)); view.hw = Math.min(7, view.dist * tan * cam.aspect);
  view.shake = 0; view.zoom = 1; placeCam(); cam.updateMatrixWorld();
  /* how far back and forward the button may stand: under the headline, above the small print */
  const o = [ptr.x, ptr.y], top = Math.max(.27 * h, 190); ptr.y = top; view.z0 = onPlane(3).z + .2; ptr.y = h * .86; view.z1 = onPlane(0).z; [ptr.x, ptr.y] = o;
}
function placeCam() {
  const d = view.dist * view.zoom, a = .64, k = view.shake * view.shake; cam.position.set(rnd(-1, 1) * k * .35, Math.sin(a) * d + .5, Math.cos(a) * d + rnd(-1, 1) * k * .35 + .1); cam.lookAt(0, 1.05, .1); cam.updateProjectionMatrix();
}
addEventListener('resize', resize);
const ptr = { x: innerWidth / 2, y: innerHeight * .8, touch: false, seen: false, ray: new THREE.Raycaster(), down: false };
const ndc = new THREE.Vector2(), planeAt = new THREE.Plane(V(0, 1, 0), 0);
function aim() { ndc.set(ptr.x / innerWidth * 2 - 1, 1 - ptr.y / innerHeight * 2); ptr.ray.setFromCamera(ndc, cam); }
function onPlane(y, out = V()) { planeAt.constant = -y; aim(); return ptr.ray.ray.intersectPlane(planeAt, out) || out; }
function toScreen(x, y, z) { tmpB.set(x, y, z).project(cam); return [(tmpB.x + 1) / 2 * innerWidth, (1 - tmpB.y) / 2 * innerHeight]; }

/* ---------- speech ---------- */
const bubble = { el: $('bub'), who: null, until: 0, x: 0, y: 0 };
function say(text, who = hero, secs) {
  const b = bubble; if (!text) return; b.who = who; b.el.textContent = text; b.el.classList.remove('on'); void b.el.offsetWidth; b.el.classList.add('on'); b.el.style.setProperty('--c', who && who.cap || '#e0182a');
  const t = secs || clamp(Lang.tr(text).length * .055 + 1.1, 1.6, 4.6); b.until = clock + t; for (let i = 0; i < 4; i++) setTimeout(snd, i * 55, 'talk'); placeBubble(); return wait(t);
}
function hush() { bubble.el.classList.remove('on'); bubble.who = null; }
function placeBubble() {
  const b = bubble, w = b.who; if (!w) return; const [x, y] = toScreen(w.x, w.headY() + .5 * w.size * w.grow, w.z - .5), e = b.el, hw = e.offsetWidth / 2, eh = e.offsetHeight, top = $('head').getBoundingClientRect().bottom + 8;
  const px = clamp(x, hw + 10, innerWidth - hw - 10); let py = y - 16, below = false; if (py - eh < top) { const s = toScreen(w.x, 0, w.z + 1.7 * w.size * w.grow); if (s[1] + eh + 20 < innerHeight - 60) { py = s[1] + eh + 20; below = true; } else py = top + eh; }
  e.classList.toggle('below', below); e.style.transform = `translate(${px - hw}px,${py - eh}px)`; e.style.setProperty('--tail', clamp(x - px, -hw + 22, hw - 22) + 'px');
}

/* ---------- time: waits belong to a stage and are forgotten when it ends ---------- */
let clock = 0, token = 0, waits = [], hero = null;
const wait = (s) => new Promise((ok) => waits.push({ t: clock + s, ok, k: token }));
const until = (f) => new Promise((ok) => waits.push({ f, ok, k: token }));
function runWaits() { const l = waits; waits = []; for (const w of l) { if (w.k !== token) continue; if (w.f ? w.f() : clock >= w.t) w.ok(); else waits.push(w); } }
