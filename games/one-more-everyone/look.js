'use strict';
/* One More, Everyone: wool, felt, puppets and the painted cloths behind them. The game is in game.js. */
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a)), pick = (a) => a[Math.random() * a.length | 0], $ = (id) => document.getElementById(id);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const ease = (dt, k) => 1 - Math.exp(-dt * k);

const canvas = $('c'), R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.12;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(27, 1, .5, 60);
const hemi = new THREE.HemisphereLight('#fff3e2', '#8a6a5a', 1.25), key = new THREE.DirectionalLight('#ffe9c9', 3.1), rim = new THREE.DirectionalLight('#cfe2ff', 2.2);
key.position.set(-4.5, 7.5, 8); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 6; key.shadow.bias = -.0006; key.shadow.normalBias = .04;
Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -4, near: 1, far: 26 }); rim.position.set(5, 6, -5); scene.add(hemi, key, rim);

/* ---------- wool: the mesh is drawn many times, a little bigger each time, and only the hairs are kept ---------- */
/* phones get fewer layers */ const LAYERS = matchMedia('(pointer:coarse)').matches ? .6 : 1, wools = new Map();
function wool(color, len = .035, dens = 34, shells = 12) {
  shells = Math.max(5, Math.round(shells * LAYERS));
  const k = [color, len, dens, shells].join(); if (wools.has(k)) return wools.get(k);
  const m = new THREE.MeshStandardMaterial({ color, roughness: 1 }); m.userData.shells = shells;
  m.onBeforeCompile = (s) => {
    s.uniforms.uLen = { value: len }; s.uniforms.uN = { value: shells }; s.uniforms.uD = { value: dens };
    s.vertexShader = 'varying vec3 vP;varying float vS;uniform float uLen,uN;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vS=float(gl_InstanceID)/(uN-1.);vP=position;vec3 transformed=position+normal*uLen*vS;transformed.y-=uLen*vS*vS*.55;');
    s.fragmentShader = 'varying vec3 vP;varying float vS;uniform float uD;float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\n' + s.fragmentShader.replace('#include <color_fragment>', `
      vec3 q=vP*uD;q+=.35*sin(q.yzx*.7);vec3 ce=floor(q);float hh=h3(ce),d=length(fract(q)-.5);
      if(vS>0.&&(hh<vS*.92||d>mix(.72,.2,vS)))discard;
      float big=h3(floor(vP*uD*.16));diffuseColor.rgb*=(.6+.5*vS)*(.9+.2*hh)*(.96+.08*big);`);
  };
  m.customProgramCacheKey = () => 'wool'; wools.set(k, m); return m;
}
const ID = new THREE.Matrix4();
function furry(geo, mat, parent, x = 0, y = 0, z = 0) {
  const n = mat.userData.shells || 1, m = new THREE.InstancedMesh(geo, mat, n); for (let i = 0; i < n; i++) m.setMatrixAt(i, ID);
  m.frustumCulled = false; m.receiveShadow = true; m.position.set(x, y, z); parent.add(m);
  const s = new THREE.Mesh(geo, HIDE); s.castShadow = true; m.add(s); return m;
}
const HIDE = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .8, ...o });
const GLOSS = std('#141216', { roughness: .12 }), WHITE = std('#fffaf0', { roughness: .55 }), MOUTH = std('#5a1420', { roughness: .95 }), TONGUE = std('#e8707e', { roughness: .9 });
function solid(geo, mat, parent, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.position.set(x, y, z); parent.add(m); return m; }

const CUT = Math.PI * .6, GEO = {
  skull: new THREE.SphereGeometry(1, 40, 24, 0, TAU, 0, CUT), jaw: new THREE.SphereGeometry(1, 40, 14, 0, TAU, CUT, Math.PI - CUT), disc: new THREE.CircleGeometry(Math.sin(CUT) * .985, 36),
  ball: new THREE.SphereGeometry(1, 28, 20), half: new THREE.SphereGeometry(1, 24, 12, 0, TAU, 0, Math.PI / 2), tube: new THREE.CapsuleGeometry(1, 1, 6, 16), cyl: new THREE.CylinderGeometry(1, 1, 1, 32), cone: new THREE.ConeGeometry(1, 1, 32), box: new THREE.BoxGeometry(1, 1, 1),
  body: new THREE.LatheGeometry([[.01, 1.02], [.2, 1], [.36, .93], [.47, .78], [.53, .55], [.57, .3], [.62, .06], [.6, 0]].reverse().map(([x, y]) => new THREE.Vector2(x, y)), 36),
};
const UP = V(0, 1, 0), t1 = V(), t2 = V();

/* ---------- a puppet ---------- */
/* o: skin nose wear trim tall wide hair hairc hat glasses beard bow kid */
class Puppet {
  constructor(o) {
    this.o = o; const g = this.g = new THREE.Group(); scene.add(g); this.size = o.size || 1;
    const skin = wool(o.skin, .035), wear = wool(o.wear, .026, 46, 9), W = o.wide || 1; this.H = (o.tall || 1) * 1.25;
    this.sway = new THREE.Group(); g.add(this.sway);
    const body = this.body = furry(GEO.body, wear, this.sway); body.scale.set(W, this.H, W * .82); this.clothes = [body];
    if (o.trim) { const c = furry(GEO.tube, wool(o.trim, .05, 26, 10), this.sway, 0, this.H * .86, .02); c.scale.set(.1, .3, .1); c.rotation.z = Math.PI / 2; c.scale.set(.13, .34 * W, .17); this.clothes.push(c); }
    if (o.buttons) for (let i = 0; i < 3; i++) this.clothes.push(solid(GEO.ball, std(o.buttons, { roughness: .3 }), this.sway, 0, this.H * (.72 - i * .2), (.4 + i * .05) * W)), this.clothes.at(-1).scale.set(.05, .05, .025);
    if (o.tie) { const t = furry(GEO.cone, wool(o.tie, .015, 46, 6), this.sway, 0, this.H * .62, .44 * W); t.scale.set(.09, .5, .03); this.clothes.push(t); }
    if (o.bow) for (const s of [-1, 1]) { const b = furry(GEO.cone, wool(o.bow, .015, 46, 6), this.sway, s * .1, this.H * .86, .42 * W); b.scale.set(.09, .18, .05); b.rotation.z = s * Math.PI / 2; this.clothes.push(b); }
    /* head */
    const n = this.neck = new THREE.Group(); n.position.y = this.H * .98; this.sway.add(n); const h = this.head = new THREE.Group(); h.position.y = .42; n.add(h);
    const hs = o.head || [.52, .56, .48], S = this.hs = V(...hs); this.meat = [];
    const up = furry(GEO.skull, skin, h); up.scale.copy(S); const cy = Math.cos(CUT) * S.y; const roof = solid(GEO.disc, MOUTH, h, 0, cy, 0); roof.rotation.x = Math.PI / 2; roof.scale.set(S.x, S.z, 1);
    const jp = this.jaw = new THREE.Group(); jp.position.set(0, cy, -S.z * .7); h.add(jp); const jw = furry(GEO.jaw, skin, jp, 0, -cy, S.z * .7); jw.scale.copy(S);
    const fl = solid(GEO.disc, MOUTH, jp, 0, .002, S.z * .7); fl.rotation.x = -Math.PI / 2; fl.scale.set(S.x, S.z, 1); const tg = solid(GEO.ball, TONGUE, jp, 0, .01, S.z * 1.02); tg.scale.set(S.x * .5, .05, S.z * .5);
    const nose = this.nose = furry(GEO.ball, wool(o.nose, .02, 40, 8), h, 0, -.02, S.z * 1.02); const ns = o.noses || [.13, .12, .14]; nose.scale.set(...ns);
    this.eyes = [-1, 1].map((s) => {
      const e = new THREE.Group(); e.position.set(s * S.x * .36, S.y * .34, S.z * .84); e.rotation.x = -.12; h.add(e); const r = (o.eye || .135);
      const w = solid(GEO.ball, WHITE, e); w.scale.set(r, r * 1.12, r * .7); const pv = new THREE.Group(); e.add(pv); const p = solid(GEO.ball, GLOSS, pv, 0, 0, r * .62); p.scale.set(r * .44, r * .48, r * .22); const gl = solid(GEO.ball, new THREE.MeshBasicMaterial({ color: '#fff' }), pv, -r * .13, r * .17, r * .82); gl.scale.setScalar(r * .1);
      const lid = furry(GEO.half, wool(o.lid || o.skin, .012, 60, 6), e); lid.scale.set(r * 1.14, r * 1.26, r * .84); const low = furry(GEO.half, wool(o.lid || o.skin, .012, 60, 6), e); low.scale.copy(lid.scale);
      const b = furry(GEO.tube, wool(o.brow || o.hairc || '#4a3428', .04, 34, 9), h, s * S.x * .37, S.y * .34 + r * 1.55, S.z * .86); b.scale.set(.026, r * .72, .026); b.rotation.z = Math.PI / 2;
      return { s, e, pv, lid, low, b, r, by: b.position.y };
    });
    for (const s of [-1, 1]) if (!o.noears) { const er = furry(GEO.ball, skin, h, s * S.x * .98, .02, -.02); er.scale.set(.07, .13, .1); }
    this.dress(o, h, S);
    /* arms */
    this.arms = [-1, 1].map((s) => { const u = furry(GEO.cyl, wear, this.sway), hd = new THREE.Group(); this.sway.add(hd); const p = furry(GEO.ball, skin, hd); p.scale.set(.12, .13, .1); const f = [-1, 1].map((q) => { const c = furry(GEO.tube, skin, hd, q * .05, .15, 0); c.scale.set(.034, .1, .034); c.rotation.z = -q * .22; c.visible = false; return c; }); const th = furry(GEO.ball, skin, hd, -s * .1, .05, .02); th.scale.set(.045, .08, .045); this.clothes.push(u); return { s, u, hd, f, p: V(s * .62 * W, this.H * .4, .1), to: V() }; });
    this.W = W; g.traverse((q) => { q.userData.pup = this; });
    this.x = this.z = this.y = 0; this.lx = this.ly = 0; this.turn = this.turnT = 0; this.lidA = 0; this.lidT = .12; this.open = 0; this.openT = .1; this.tilt = this.tiltT = 0; this.nod = this.nodT = 0; this.browT = 0; this.brow = 0; this.smile = 1; this.look = [0, 0]; this.pose = 'rest'; this.bounce = 0; this.bv = 0; this.sink = 0; this.sinkT = 0; this.ph = rnd(TAU); this.lift = 0;
  }
  dress(o, h, S) {
    const hc = wool(o.hairc || '#4a3428', o.hairl || .1, 20, 18), H = (sx, sy, sz, x, y, z, m = hc) => { const q = furry(GEO.ball, m, h, x, y, z); q.scale.set(sx, sy, sz); return q; };
    const k = o.hair; if (k === 'mop') { H(S.x * .98, S.y * .62, S.z * .96, 0, S.y * .56, -.1); }
    if (k === 'afro') H(S.x * 1.35, S.y * 1.1, S.z * 1.1, 0, S.y * .52, -.24);
    if (k === 'bun') { H(S.x * 1.02, S.y * .7, S.z * .98, 0, S.y * .46, -.12); H(.2, .2, .2, 0, S.y * 1.28, -.1); }
    if (k === 'sides') for (const s of [-1, 1]) H(.14, .2, .22, s * S.x * .93, .12, -.1);
    if (k === 'long') { H(S.x * 1.03, S.y * .68, S.z, 0, S.y * .48, -.11); for (const s of [-1, 1]) H(.17, .5, .22, s * S.x * .98, -.2, -.14); }
    if (k === 'pig') { H(S.x * 1.01, S.y * .68, S.z * .98, 0, S.y * .48, -.12); for (const s of [-1, 1]) { H(.17, .24, .17, s * (S.x + .16), .12, -.08); const r = furry(GEO.ball, wool('#ff5d73', .015, 46, 6), h, s * (S.x + .04), .24, -.06); r.scale.set(.07, .06, .07); } }
    if (k === 'tuft') H(.1, .2, .1, 0, S.y * 1.08, .02);
    if (k === 'mohawk') for (let i = 0; i < 5; i++) { const a = -.5 + i * .42; H(.07, .2, .12, 0, Math.cos(a) * S.y * 1.08, Math.sin(-a) * S.z * 1.02); }
    if (o.beard) { const b = furry(GEO.ball, wool(o.beard, .12, 20, 18), this.jaw, 0, -.2, S.z * 1.15); b.scale.set(S.x * .72, .2, .2); }
    if (o.tache) for (const s of [-1, 1]) { const b = furry(GEO.tube, wool(o.tache, .05, 26, 12), h, s * .13, -.12, S.z * .99); b.scale.set(.045, .13, .05); b.rotation.z = s * 1.25; }
    if (o.fangs) for (const s of [-1, 1]) { const f = solid(GEO.cone, WHITE, h, s * .12, Math.cos(CUT) * S.y - .05, S.z * .88); f.scale.set(.035, .11, .035); f.rotation.x = Math.PI; }
    if (o.glasses) for (const s of [-1, 1]) { const r = solid(new THREE.TorusGeometry(.17, .018, 10, 36), std(o.glasses, { roughness: .3 }), h, s * S.x * .37, S.y * .32, S.z * 1.02); r.castShadow = false; if (s > 0) { const b = solid(GEO.cyl, r.material, h, 0, S.y * .34, S.z * 1.05); b.scale.set(.014, .06, .014); b.rotation.z = Math.PI / 2; } }
    const hat = this.hat = new THREE.Group(); hat.position.set(0, S.y * .8, -.05); h.add(hat); const F = (geo, c, l, sx, sy, sz, x, y, z) => { const q = furry(geo, wool(c, l, 40, 8), hat, x, y, z); q.scale.set(sx, sy, sz); return q; };
    if (o.hat === 'top') { F(GEO.cyl, o.hatc, .015, .62, .05, .56, 0, .06, 0); F(GEO.cyl, o.hatc, .015, .4, .72, .36, 0, .42, 0); F(GEO.cyl, o.hatb || '#e0483e', .012, .41, .12, .37, 0, .16, 0); }
    if (o.hat === 'sun') { F(GEO.cyl, o.hatc, .02, 1.02, .05, .92, 0, .05, 0); F(GEO.half, o.hatc, .02, .45, .34, .42, 0, .06, 0); F(GEO.cyl, o.hatb || '#ff7a59', .012, .46, .09, .43, 0, .12, 0); F(GEO.ball, '#fff2c9', .03, .13, .13, .1, .3, .16, .34); }
    if (o.hat === 'cap') { F(GEO.half, o.hatc, .015, .54, .36, .5, 0, -.04, 0); F(GEO.cyl, o.hatb || o.hatc, .012, .34, .04, .3, 0, -.02, .48); }
    if (o.hat === 'veil') { F(GEO.ball, '#ffffff', .05, .6, .3, .5, 0, .02, -.14); F(GEO.ball, '#ffffff', .05, .5, .9, .16, 0, -.62, -.52); for (let i = 0; i < 5; i++) F(GEO.ball, ['#ff9bb0', '#fff', '#ffc857'][i % 3], .03, .1, .1, .08, (i - 2) * .19, .24 - Math.abs(i - 2) * .05, .26); }
    if (o.hat === 'party') { F(GEO.cone, o.hatc, .015, .26, .6, .26, .08, .42, .04); F(GEO.ball, o.hatb || '#fff', .06, .08, .08, .08, .08, .74, .04); }
    if (o.hat === 'bobble') { F(GEO.half, o.hatc, .04, .56, .5, .52, 0, -.06, 0); F(GEO.ball, o.hatb || '#fff', .1, .13, .13, .13, 0, .5, 0); }
  }
  at(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  kick(v = 2.4) { this.bv = v; }
  face(out = V()) { return this.head.localToWorld(out.set(0, .04, this.hs.z)); }
  sync(dt, t) {
    const k = ease(dt, 11), P = this; P.lx += (P.look[0] - P.lx) * k; P.ly += (P.look[1] - P.ly) * k; P.turn += (P.turnT - P.turn) * ease(dt, 8); P.lidA += (P.lidT - P.lidA) * ease(dt, 26); P.open += (P.openT - P.open) * ease(dt, 20);
    P.tilt += (P.tiltT - P.tilt) * k; P.nod += (P.nodT - P.nod) * k; P.brow += (P.browT - P.brow) * k; P.sink += (P.sinkT - P.sink) * ease(dt, 7);
    P.bv += (-170 * P.bounce - 11 * P.bv) * dt; P.bounce += P.bv * dt; const b = 1 + clamp(P.bounce, -.35, .35);
    P.g.position.set(P.x, P.y - P.sink + P.lift, P.z); P.g.scale.setScalar(P.size); P.g.rotation.y = P.turn; P.sway.scale.set(1 / Math.sqrt(b), b, 1 / Math.sqrt(b)); P.sway.rotation.z = Math.sin(t * 1.3 + P.ph) * .018 + P.tilt * .12;
    P.head.scale.set(Math.sqrt(b), 1 / Math.sqrt(b), Math.sqrt(b)); P.neck.rotation.set(P.nod - P.ly * .32, P.lx * .75, P.tilt + Math.sin(t * 1.1 + P.ph * 2) * .025, 'YXZ');
    P.jaw.rotation.x = clamp(P.open, 0, 1) * .75;
    for (const e of P.eyes) { e.pv.rotation.set(-P.ly * .55, P.lx * .6, 0); const L = clamp(P.lidA, 0, 1); e.lid.rotation.x = lerp(-1.15, .62, L); e.low.rotation.x = Math.PI - lerp(-1.1, .52, L) + .1; e.b.position.y = e.by + P.brow * .07 - L * .02; e.b.rotation.z = Math.PI / 2 + e.s * (P.brow < 0 ? -P.brow * .5 : -.12); }
    const H = P.H, W = P.W, wv = Math.sin(t * 9 + P.ph);
    for (const a of P.arms) {
      const s = a.s, Z = { rest: [.64 * W, H * .36, .18], wave: s > 0 ? [.95 * W, H * 1.05 + wv * .12, .3] : [.64 * W, H * .36, .18], nose: s > 0 ? [.1, H + .3, .62] : [.64 * W, H * .36, .18], phone: [.17, H * .72, .62], ears: s > 0 ? [P.earX || .95, H + 1.02, -.1] : [.64 * W, H * .36, .18], up: [.85 * W, H * 1.2 + wv * s * .08, .2], cry: [.2, H + .28, .56], hips: [.75 * W, H * .5, .1], sneeze: [.16, H + .2, .6], yawn: s > 0 ? [.75, H * 1.25, .1] : [.7, H * 1.2, .1] }[P.pose];
      a.to.set(Z[0] * s, Z[1], Z[2]); a.p.lerp(a.to, ease(dt, 13)); const sh = t1.set(s * .36 * W, H * .8, .05); t2.subVectors(a.p, sh); const l = t2.length(); a.u.position.copy(sh).addScaledVector(t2, .5); a.u.scale.set(.105, l, .105); a.u.quaternion.setFromUnitVectors(UP, t2.normalize()); a.hd.position.copy(a.p); a.hd.quaternion.copy(a.u.quaternion); const ears = P.pose === 'ears' && s > 0; a.f[0].visible = ears; a.f[1].visible = ears || (P.pose === 'nose' && s > 0); if (ears) a.hd.rotation.set(0, 0, 0);
    }
  }
  remove() { scene.remove(this.g); this.g.traverse((m) => { if (m.isInstancedMesh) m.dispose(); }); }
}

/* ---------- the painted cloth behind ---------- */
function clothTex(paint, soft = 3) {
  const w = 1536, h = 1024, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const S = { g, w, h, fill(p, col, sh = 12) { g.save(); g.shadowColor = '#0006'; g.shadowBlur = sh * 2; g.shadowOffsetY = sh; g.fillStyle = col; g.fill(p); g.restore(); }, blob(x, y, a, b, col, sh, n = 40, j = .05) { const p = new Path2D(); for (let i = 0; i <= n; i++) { const q = i / n * TAU, r = 1 + Math.sin(q * 5 + x) * j + Math.sin(q * 9 + y) * j * .5; p.lineTo(x + Math.cos(q) * a * r, y + Math.sin(q) * b * r); } S.fill(p, col, sh); }, box(x, y, ww, hh, col, r = 10, sh) { const p = new Path2D(); p.roundRect(x, y, ww, hh, r); S.fill(p, col, sh); }, poly(pts, col, sh) { const p = new Path2D(); pts.forEach((q) => p.lineTo(...q)); p.closePath(); S.fill(p, col, sh); } };
  paint(S); /* felt fibres */
  const f = document.createElement('canvas'); f.width = f.height = 256; const q = f.getContext('2d'); for (let i = 0; i < 2600; i++) { q.strokeStyle = Math.random() < .5 ? '#ffffff24' : '#00000020'; q.lineWidth = rnd(.5, 1.3); const x = rnd(256), y = rnd(256), a = rnd(TAU); q.beginPath(); q.moveTo(x, y); q.quadraticCurveTo(x + Math.cos(a) * 7, y + Math.sin(a) * 7, x + Math.cos(a + .7) * 13, y + Math.sin(a + .7) * 13); q.stroke(); }
  g.fillStyle = g.createPattern(f, 'repeat'); g.fillRect(0, 0, w, h);
  const o = document.createElement('canvas'); o.width = w; o.height = h; const og = o.getContext('2d'); og.filter = `blur(${soft}px)`; og.drawImage(c, -8, -8, w + 16, h + 16); const t = new THREE.CanvasTexture(o); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const backMat = new THREE.MeshStandardMaterial({ roughness: 1 }), back = new THREE.Mesh(new THREE.PlaneGeometry(19, 12.67, 60, 1), backMat); back.receiveShadow = true; back.position.set(0, 4.3, -4.4);
{ const p = back.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 2.1) * .07 + Math.sin(p.getX(i) * 5.3) * .03); back.geometry.computeVertexNormals(); } scene.add(back);
const ground = { mesh: null };
function setFloor(col) { if (ground.mesh) { scene.remove(ground.mesh); ground.mesh.dispose(); } const g = new THREE.PlaneGeometry(34, 34).rotateX(-Math.PI / 2); ground.mesh = furry(g, wool(col, .05, 24, 9), scene, 0, 0, 11.4); ground.mesh.children[0].castShadow = false; }
const risers = [];
function setRisers(rows, col) { risers.splice(0).forEach((r) => { scene.remove(r); r.dispose(); }); rows.forEach((r) => { if (r.y < .05) return; const m = furry(GEO.box, wool(col, .02, 24, 7), scene, 0, r.y / 2, r.z); m.scale.set(r.w, r.y, 1.15); risers.push(m); }); }
