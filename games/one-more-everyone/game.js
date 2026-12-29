'use strict';
/* One More, Everyone: the running of a job, the camera, the photograph and the album. */
const KEY = 'tg-onemoreeveryone'; let SAVE = { got: {}, pics: {}, sound: 1, music: 1, open: 0 }; try { Object.assign(SAVE, JSON.parse(localStorage.getItem(KEY) || localStorage.getItem('one-more-everyone') || '{}')); } catch (e) {} const store = () => { try { localStorage.setItem(KEY, JSON.stringify(SAVE)); } catch (e) { try { SAVE.pics = {}; localStorage.setItem(KEY, JSON.stringify(SAVE)); } catch (x) {} } };

/* ---------- sound: made here, no voices ---------- */
const A = { ac: null };
function audio() { if (A.ac) { if (A.ac.state === 'suspended') A.ac.resume(); return; } try { const a = A.ac = new AudioContext(), c = a.createDynamicsCompressor(); c.connect(a.destination); A.out = a.createGain(); A.out.gain.value = SAVE.sound ? .5 : 0; A.out.connect(c); A.mus = a.createGain(); A.mus.gain.value = SAVE.music ? .2 : 0; A.mus.connect(c); A.noise = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = A.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; A.next = a.currentTime + .3; A.n = 0; } catch (e) { A.ac = null; } }
function tone(f0, f1, len, vol, type = 'sine', w = 0, out = A.out, atk = .004) { if (!A.ac) return; const a = A.ac, t = a.currentTime + w, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + atk); g.gain.exponentialRampToValueAtTime(.0006, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .02); }
function hiss(f0, f1, len, vol, q = 1, type = 'bandpass', w = 0, out = A.out) { if (!A.ac) return; const a = A.ac, t = a.currentTime + w, s = a.createBufferSource(), b = a.createBiquadFilter(), g = a.createGain(); s.buffer = A.noise; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0006, t + len); s.connect(b).connect(g).connect(out); s.start(t, rnd(.8)); s.stop(t + len + .02); }
const SND = {
  shutter() { hiss(5200, 2600, .04, .9); tone(1900, 900, .03, .3, 'square'); hiss(3800, 1600, .05, .8, 1, 'bandpass', .09); for (let i = 0; i < 9; i++) hiss(2400, 2000, .02, .25, 3, 'bandpass', .25 + i * .045); },
  poke() { tone(420, 760, .07, .3); hiss(1800, 1200, .04, .3); }, no() { tone(300, 210, .12, .3, 'triangle'); }, swap() { hiss(700, 1800, .16, .4); tone(260, 420, .12, .25); },
  sniff() { for (let i = 0; i < 3; i++) hiss(1500 + i * 500, 2600 + i * 500, .16, .16 + i * .07, 2, 'bandpass', i * .34); }, sneeze() { hiss(3600, 500, .32, 1, .7); tone(210, 60, .16, .5, 'triangle'); },
  honk() { tone(330, 290, .16, .4, 'sawtooth'); tone(520, 440, .16, .2, 'square'); tone(350, 270, .22, .4, 'sawtooth', .2); }, ball() { tone(150, 70, .14, .6, 'triangle'); }, tick() { tone(1200, 1190, .04, .3, 'square'); }, ui() { tone(520, 700, .06, .25); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, f, i === 3 ? .6 : .15, .3, 'triangle', i * .1)); }, meh() { [392, 370, 349, 262].forEach((f, i) => tone(f, f * .98, i === 3 ? .6 : .2, .28, 'triangle', i * .2)); }, star() { tone(1047, 1568, .16, .3, 'triangle'); }, pop() { tone(300, 900, .08, .3); }
};
const snd = (n) => { if (A.ac && SAVE.sound) SND[n](); };
/* a small waltz: bass, two chords, plucked tune */
const CH = [[48, 52, 55], [45, 48, 52], [50, 53, 57], [43, 47, 53]], TUNE = [76, 0, 79, 77, 76, 0, 72, 0, 76, 74, 0, 0, 74, 0, 77, 76, 74, 0, 71, 0, 74, 72, 0, 0, 72, 74, 76, 81, 0, 79, 77, 0, 74, 77, 76, 0, 71, 72, 74, 79, 0, 77, 71, 0, 74, 72, 0, 0], hz = (m) => 440 * 2 ** ((m - 69) / 12);
function music() { if (!A.ac || A.ac.state !== 'running' || document.hidden || !SAVE.music) { if (A.ac) A.next = Math.max(A.next, A.ac.currentTime + .1); return; } while (A.next < A.ac.currentTime + .25) { const n = A.n++, w = Math.max(0, A.next - A.ac.currentTime), c = CH[(n / 6 | 0) % 4], s = n % 6; if (s === 0) tone(hz(c[0] - 12), hz(c[0] - 12), .45, .6, 'triangle', w, A.mus); if (s === 2 || s === 4) c.forEach((m) => tone(hz(m + 12), hz(m + 12), .13, .16, 'square', w, A.mus)); const m = TUNE[n % 48]; if (m && (n / 96 | 0) % 2 === 0) { tone(hz(m), hz(m), .32, .34, 'triangle', w, A.mus); tone(hz(m + 12), hz(m + 12), .1, .12, 'sine', w, A.mus); } A.next += .19; } }

/* ---------- state ---------- */
const G = { mode: 'title', job: null, n: 0, folk: [], t: 0, film: 0, best: null, drag: null, count: 0, guest: null, clock: 0, tipped: 0 }, view = { x: 0, y: 0, w: 1, h: 1 };
let waits = [], token = 0; const wait = (s) => new Promise((ok) => waits.push([G.clock + s, ok, token]));
const DROPS = 60, dropMesh = new THREE.InstancedMesh(GEO.ball, new THREE.MeshStandardMaterial({ color: '#9fe0ff', roughness: .1, emissive: '#3b7f9f', emissiveIntensity: .4 }), DROPS), drops = [], D = new THREE.Object3D(); dropMesh.frustumCulled = false; scene.add(dropMesh); let dn = 0;
const drip = (p, v, s = .035) => { drops[dn] = { p: p.clone(), v, s, l: 1.1 }; dn = (dn + 1) % DROPS; };
function stepDrops(dt) { for (let i = 0; i < DROPS; i++) { const d = drops[i]; if (d && (d.l -= dt) > 0) { d.v.y -= 9 * dt; d.p.addScaledVector(d.v, dt); D.position.copy(d.p); D.scale.set(d.s, d.s * 1.3, d.s); } else D.scale.setScalar(0); D.updateMatrix(); dropMesh.setMatrixAt(i, D.matrix); } dropMesh.instanceMatrix.needsUpdate = true; }

/* ---------- the uninvited ---------- */
class Guest {
  constructor(k) {
    this.k = k; const g = this.g = new THREE.Group(); scene.add(g); this.dir = Math.random() < .5 ? 1 : -1; this.x = -this.dir * 7; this.t = 0; this.v = k === 'goose' ? 1.25 : 2.3; const W = wool('#fdfaf0', .05, 26, 12), O = std('#f08a2e');
    if (k === 'goose') { const b = furry(GEO.ball, W, g, 0, .62, 0); b.scale.set(.72, .46, .46); const t = furry(GEO.cone, W, g, -.74, .8, 0); t.scale.set(.2, .5, .2); t.rotation.z = 1; const n = this.n = new THREE.Group(); n.position.set(.5, .85, 0); g.add(n); const nk = furry(GEO.tube, W, n, .06, .5, 0); nk.scale.set(.13, .5, .13); const h = furry(GEO.ball, W, n, .12, 1.12, 0); h.scale.set(.24, .22, .2); const bk = solid(GEO.cone, O, n, .44, 1.08, 0); bk.scale.set(.09, .34, .1); bk.rotation.z = -Math.PI / 2; for (const s of [-1, 1]) { solid(GEO.ball, GLOSS, n, .22, 1.18, s * .17).scale.setScalar(.04); const br = solid(GEO.box, GLOSS, n, .22, 1.27, s * .17); br.scale.set(.14, .03, .03); br.rotation.z = -.5; } this.f = [-1, 1].map((s) => { const f = solid(GEO.box, O, g, 0, .05, s * .18); f.scale.set(.26, .05, .16); const l = solid(GEO.cyl, O, f, -.2, 3, 0); l.scale.set(.18, 6, .3); return f; }); }
    else { const b = this.b = furry(GEO.ball, wool('#fbf7ea', .02, 40, 8), g); b.scale.setScalar(.42); for (const [x, y, z] of [[0, 0, 1], [0, 0, -1], [1, .3, 0], [-1, .3, 0], [0, 1, .2], [0, -1, .2]]) { const p = furry(GEO.ball, wool('#2a2630', .02, 40, 8), b, x * .84, y * .84, z * .84); p.scale.setScalar(.3); } }
    g.scale.set(this.dir * 1.12, 1.12, 1.12); g.traverse((m) => { m.userData.guest = this; });
  }
  step(dt) {
    this.t += dt; this.x += this.dir * this.v * dt; const g = this.g; if (this.k === 'goose') { const w = this.t * 6 * (this.mad ? 2.4 : 1); g.position.set(this.x, Math.abs(Math.sin(w)) * .05, 1.75); g.rotation.z = Math.sin(w) * .05; this.f.forEach((f, i) => { f.position.x = Math.sin(w + i * Math.PI) * .2; f.position.y = .05 + Math.max(0, Math.cos(w + i * Math.PI)) * .13; }); this.n.rotation.z = this.mad ? -.6 : Math.sin(w) * .1; if (!this.mad && !this.st && Math.abs(this.x) < .6) { this.st = 1; this.v = 0; this.hold = 2.6; snd('honk'); } if (this.hold > 0 && (this.hold -= dt) <= 0) this.v = 1.25; }
    else { const y = Math.abs(Math.cos(this.t * 2.6)) * 1.9; if (y < .16 && !this.dn) { this.dn = 1; snd('ball'); } if (y > .5) this.dn = 0; g.position.set(this.x, .45 + y, 1.7); this.b.rotation.z -= dt * 5; }
    return Math.abs(this.x) < 7.6;
  }
  poke() { if (this.mad) return; this.mad = 1; this.hold = 0; this.v = 7; snd(this.k === 'goose' ? 'honk' : 'ball'); } remove() { scene.remove(this.g); }
}

/* ---------- people ---------- */
const gapT = () => rnd(.6, 1.5) * (G.folk.length * 1.05 + 1.3) / (1 + G.t / 80);
function calm(p, t) { p.act = null; p.next = G.clock + (t || gapT()); p.pose = 'rest'; p.turnT = 0; p.sinkT = 0; p.lidT = .12; p.openT = .16; p.tiltT = p.nodT = 0; p.browT = 0; p.look = [0, 0]; p.hatT = 0; }
function start(p, k) {
  const H = HAB[k], a = p.act = { k, t: 0, d: H.d ? rnd(...H.d) : 1e9 }, s = Math.random() < .5 ? -1 : 1; if (k === 'look') a.to = [s * rnd(.75, 1), rnd(-.2, .7)]; if (k === 'talk') a.to = [s * .7, 0]; if (k === 'sneeze') snd('sniff');
  if (k === 'ears') { let b = 9; for (const q of G.folk) if (q !== p && Math.abs(q.z - p.z) < .3) { const d = q.x - p.x; if (d > 0 && d < b) b = d; } p.earX = b < 1.6 ? b / p.size : .35; }
}
function act(p, dt) {
  const a = p.act; if (!a) { if (G.clock > p.next && p.habits.length && !p.sent) start(p, pick(p.habits)); return; } a.t += dt; const t = a.t;
  switch (a.k) {
    case 'look': p.look = a.to; break;
    case 'talk': p.look = a.to; p.openT = .35 + .45 * Math.sin(t * 13) * Math.sin(t * 5.1); p.browT = .5; break;
    case 'sleep': p.lidT = Math.min(1, .2 + t * .6); p.tiltT = Math.min(.45, t * .2); p.nodT = Math.min(.25, t * .12) + Math.sin(t * 1.8) * .04; p.openT = .22 + Math.sin(t * 1.8) * .14; break;
    case 'nose': p.pose = 'nose'; p.look = [.25, .5]; p.lidT = .3; p.openT = .25; break;
    case 'phone': p.pose = 'phone'; p.look = [0, -.75]; p.nodT = .3; p.openT = .05; p.lidT = .32; break;
    case 'turn': p.turnT = Math.PI; break;
    case 'ears': p.pose = 'ears'; p.openT = .45; p.browT = 1; break;
    case 'yawn': p.pose = 'yawn'; p.openT = Math.sin(Math.min(1, t / 2) * Math.PI) * 1.1; p.lidT = t > .4 && t < 1.8 ? .95 : .3; p.nodT = -.25; if (!a.c && t > .9) { a.c = 1; for (const q of G.folk) if (q !== p && !q.act && !q.sent && q.habits.includes('yawn') && Math.random() < .7) start(q, 'yawn'); } break;
    case 'sneeze': if (t < 1.25) { p.nodT = -.1 - t * .22; p.openT = .2 + t * .4; p.lidT = .5 + t * .3; p.browT = 1; } else { if (!a.c) { a.c = 1; snd('sneeze'); p.kick(-4); const f = p.face(); for (let i = 0; i < 22; i++) drip(f, V(rnd(-1.6, 1.6), rnd(-.3, 1.4), rnd(1, 4)), rnd(.02, .05)); for (const q of G.folk) if (q !== p && Math.hypot(q.x - p.x, q.z - p.z) < 2.3) { q.flinch = .75; q.kick(2); } } p.nodT = .5; p.lidT = 1; p.pose = 'sneeze'; p.openT = .7; } break;
    case 'duck': p.sinkT = p.H * p.size + .52 * p.size; break;
    case 'cry': p.pose = 'cry'; p.browT = -.7; p.openT = .3 + Math.sin(t * 16) * .14; p.lidT = .6; if (Math.random() < dt * 14) { const f = p.face(); drip(f.add(V(rnd(-.2, .2), .12, .1)), V(rnd(-1, 1), rnd(.6, 1.6), rnd(.3, .8))); } break;
    case 'grump': p.browT = -1; p.openT = 0; p.lidT = .38; p.pose = 'hips'; break;
    case 'hat': p.hatT = 1; p.pose = t > 1 ? 'up' : 'rest'; break;
  }
  if (t > a.d) calm(p);
}
/* what is wrong with this one right now, if anything */
function fault(p) {
  if (p.sent && p.sent !== 2) return 'late'; if (p.flinch > 0) return 'flinch'; const a = p.act; if (a) { const wait = { sleep: 1.1, look: .12, talk: .1, hat: .25, turn: .12, grump: .1 }[a.k] ?? .2; if (a.t > wait) return a.k; }
  if (p.what > 0) return 'what'; if (p.lidA > .55) return 'blink'; return null;
}
const RAY = new THREE.Raycaster(), solidOf = (o) => { const l = []; o.g.traverse((m) => { if (m.material === HIDE) l.push(m); }); return l; };
HIDE.side = THREE.DoubleSide;
function cover(p) {
  scene.updateMatrixWorld(); const n = {}; const e = p.eyes.map((q) => q.e.getWorldPosition(V())); e.push(p.nose.getWorldPosition(V())); const c = cam.position;
  const test = (o, name) => { const l = solidOf(o); let h = 0; for (const q of e) { t1.subVectors(q, c); const d = t1.length(); RAY.set(c, t1.normalize()); RAY.far = d - .3; if (RAY.intersectObjects(l, false).length) h++; } n[name] = Math.max(n[name] || 0, h); };
  if (G.guest) test(G.guest, G.guest.k); for (const q of G.folk) if (q !== p && q.z > p.z + .2 && Math.abs(q.x - p.x) < 1.9) test(q, 'blocked'); for (const k in n) if (n[k] >= 2) return k; return null;
}
function poke(p) {
  p.kick(3); if (p.sent === 1) { p.push = .9; snd('poke'); return; } if (p.act) { if (HAB[p.act.k].tap) { snd('poke'); const k = p.act.k; calm(p, rnd(4.5, 7.5) + (k === 'grump' ? -1.6 : 0) + Math.min(9, G.folk.length) * .36); p.browT = 1; p.up = .5; if (k === 'grump') { p.openT = .5; p.lidT = .05; } } else snd('no'); return; }
  /* poking someone who was being good */ p.what = .9; snd('no');
}
const slotOf = (p) => ({ x: p.sx, y: p.sy, z: p.sz });
function swap(a, b) { const s = slotOf(a), t = slotOf(b); Object.assign(a, { sx: t.x, sy: t.y, sz: t.z }); Object.assign(b, { sx: s.x, sy: s.y, sz: s.z }); a.kick(3); b.kick(3); snd('swap'); }

/* ---------- a job ---------- */
function clear() { token++; waits = []; G.folk.forEach((p) => p.remove()); G.folk = []; if (G.guest) G.guest.remove(); G.guest = null; G.drag = null; G.count = 0; $('count').textContent = ''; }
function setup(n) {
  clear(); const J = G.job = JOBS[n]; G.n = n; G.t = 0; G.film = J.film; G.best = null; if (backMat.map) backMat.map.dispose(); backMat.map = clothTex(J.cloth); backMat.needsUpdate = true; setFloor(J.floor); setRisers(J.rows, J.rise);
  hemi.intensity = J.night ? 1.5 : 1.25; key.intensity = J.night ? 2.7 : 3.1; key.color.set(J.night ? '#cfd0ff' : '#ffe9c9'); rim.intensity = J.night ? 4 : 2.2; backMat.color.set(J.night ? '#ffffff' : '#fff');
  J.who.forEach(([w, r, x, h]) => add(w, J.rows[r], x, h)); G.guestAt = G.clock + 5; layout();
}
function add(w, r, x, h) { const o = { ...WHO[w] }; if (G.job.kit && w !== 'coach') { o.wear = '#e8b23a'; o.trim = '#2f6f73'; if (w === 'keeper') o.wear = '#7a4bb0'; } const p = new Puppet(o); p.id = w; p.habits = h ? h.split(' ') : []; p.at(x, r.y, r.z); p.sx = x; p.sy = r.y; p.sz = r.z; calm(p, rnd(1.6, 3) + G.folk.length * .5); p.blinkAt = G.clock + rnd(1, 4); if (p.habits.length) { /* nobody is ever ready when you are */ const slow = p.habits.filter((k) => k !== 'sneeze' && k !== 'yawn'); if (slow.length) { start(p, pick(slow)); p.act.t = rnd(1.2, 2); if (p.act.d < 1e8) p.act.d += rnd(1, 4); } } G.folk.push(p); return p; }
function begin(n) { setup(n); G.mode = 'brief'; SAVE.open = Math.max(SAVE.open, n); store(); show('brief'); $('bn').textContent = `${n + 1} / ${JOBS.length}`; $('bh').textContent = G.job.name; $('bp').textContent = G.job.brief; hud(); }
function play() { G.mode = 'play'; show(''); tip(G.job.tip); hud(); }
function show(id) { for (const e of document.querySelectorAll('.sheet')) e.classList.toggle('on', e.id === id); document.body.dataset.mode = G.mode; if (G.job) layout(); }
function tip(t) { $('tip').textContent = t || ''; G.tipEnd = G.clock + 9; }
function hud() { const f = $('film'); f.innerHTML = ''; for (let i = 0; i < G.job.film; i++) { const q = document.createElement('i'); if (i >= G.film) q.className = 'used'; f.append(q); } $('jobname').textContent = G.job.name; $('need').textContent = `${needOf(G.job)} good faces or more`; }
const total = (J) => J.who.length + (J.self ? 1 : 0), needOf = (J) => Math.ceil(total(J) * .6);

/* ---------- taking it ---------- */
function shutter() { audio(); if (G.mode !== 'play' || G.count) return; if (G.drag) dropDrag(); tip(''); if (G.job.self) return selfie(); snap(); }
async function selfie() { const J = G.job, r = J.rows[0], y = add('you', { y: 0, z: 2 }, 5.2, ''); y.sx = J.gap[0]; y.sy = r.y; y.sz = r.z; y.sent = 1; y.push = 0; G.count = 10; const k = token; for (let i = 10; i > 0; i--) { $('count').textContent = i; snd('tick'); await wait(1); if (k !== token) return; } $('count').textContent = ''; G.count = 0; snap(); }
function snap() {
  G.film--; snd('shutter'); const good = [], bad = [], list = G.folk.map((p) => { const f = fault(p) || cover(p); (f ? bad : good).push(p); return { p, f }; });
  const print = develop(list); G.mode = 'photo'; $('flash').classList.remove('on'); void $('flash').offsetWidth; $('flash').classList.add('on');
  const J = G.job, N = total(J), g = good.length, stars = g >= N ? 3 : g >= N - Math.max(1, Math.round(N * .15)) ? 2 : g >= needOf(J) ? 1 : 0, shot = { print, g, N, stars }; if (!G.best || g > G.best.g) G.best = shot; G.last = shot; for (const p of [...G.folk]) if (p.id === 'you') { p.remove(); G.folk.splice(G.folk.indexOf(p), 1); }
  setTimeout(() => result(shot), 420); hud();
}
function develop(list) {
  /* vampires: the clothes are there, the rest is not */
  const hid = []; if (G.job.vamp) for (const { p } of list) if (p.o.fangs) for (const m of [p.neck, ...p.arms.map((a) => a.hd)]) { m.visible = false; hid.push(m); }
  R.render(scene, cam); const src = R.domElement, asp = clamp(view.w / view.h, 1.15, 1.6), W = 1200, H = Math.round(W / asp), c = document.createElement('canvas'), m = 44, foot = 150; c.width = W + m * 2; c.height = H + m + foot; const g = c.getContext('2d'); g.fillStyle = '#fbf8f0'; g.fillRect(0, 0, c.width, c.height);
  let sw = src.width, sh = src.height; if (sw / sh > asp) sw = sh * asp; else sh = sw / asp; const ox = (src.width - sw) / 2, oy = (src.height - sh) / 2; g.filter = 'contrast(1.06) saturate(1.05)'; g.drawImage(src, ox, oy, sw, sh, m, m, W, H); g.filter = 'none'; hid.forEach((q) => (q.visible = true));
  const v = g.createRadialGradient(c.width / 2, m + H / 2, H * .45, c.width / 2, m + H / 2, W * .72); v.addColorStop(0, '#0000'); v.addColorStop(1, '#1a08004d'); g.fillStyle = v; g.fillRect(m, m, W, H); const fade = g.createLinearGradient(0, m, 0, m + H); fade.addColorStop(0, '#ffb56a22'); fade.addColorStop(1, '#5a3cff14'); g.fillStyle = fade; g.fillRect(m, m, W, H);
  const clean = document.createElement('canvas'); clean.width = c.width; clean.height = c.height; clean.getContext('2d').drawImage(c, 0, 0);
  const at = (p) => { const q = p.face(V()); if (p.sinkT > .5) q.set(p.sx, p.sy + p.H + .3, p.sz); q.project(cam); return [m + ((q.x + 1) / 2 * src.width - ox) / sw * W, m + ((1 - q.y) / 2 * src.height - oy) / sh * H]; }, unit = Math.abs(V(1, 1, 0).project(cam).x - V(0, 1, 0).project(cam).x) / 2 * src.width / sw * W;
  return { c, clean, W, H, m, notes: list.filter((q) => q.f).map(({ p, f }) => ({ f, at: at(p), r: unit * .66, text: pick((HAB[f] ? HAB[f].say : NOTE[f])) })) };
}
const PEN = '"Mali","Leelawadee UI",sans-serif';
/* red pen: rings on every fault, words on a few, kept apart */
function marks(P, upto) {
  const g = P.c.getContext('2d'); g.drawImage(P.clean, 0, 0); g.strokeStyle = g.fillStyle = '#e3202f'; g.lineCap = g.lineJoin = 'round'; const used = [];
  P.notes.slice(0, upto).forEach((n, i) => {
    const [x, y] = n.at; g.lineWidth = 7; g.beginPath(); for (let k = 0; k <= 46; k++) { const a = k / 40 * TAU - 2 + i, r = n.r * (1 + Math.sin(k * .9 + i) * .03 + k * .0016); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 1.06); } g.stroke(); const small = document.body.classList.contains('tall'); if (i >= (small ? 4 : 5)) return;
    const size = small ? 62 : 44; g.font = `700 ${size}px ${PEN}`; const t = Lang.tr(n.text), w = g.measureText(t).width; let best = null; for (const [dx, dy] of [[0, -n.r * 1.32], [0, n.r * 1.5], [n.r * .6 + w / 2, -n.r * 1.1], [-n.r * .6 - w / 2, -n.r * 1.1], [n.r * .5 + w / 2, n.r * 1.3], [-n.r * .5 - w / 2, n.r * 1.3], [0, -n.r * 1.9], [0, n.r * 2.1], [0, n.r * 2.8]]) { const cx = clamp(x + dx, P.m + w / 2 + 14, P.m + P.W - w / 2 - 14), cy = clamp(y + dy, P.m + 44, P.m + P.H - 40); let c = Math.hypot(cx - x - dx, cy - y - dy) + Math.hypot(dx, dy) * .2; for (const u of used) if (Math.abs(u[0] - cx) < (u[2] + w) / 2 + 12 && Math.abs(u[1] - cy) < size * 1.25) c += 900; for (const o of P.notes) if (o !== n && Math.abs(o.at[0] - cx) < w / 2 + n.r * .7 && Math.abs(o.at[1] - cy) < n.r * .9) c += 130; if (!best || c < best[0]) best = [c, cx, cy]; }
    const [, cx, cy] = best; used.push([cx, cy, w]); g.save(); g.translate(cx, cy); g.rotate(-.035 + (i % 3) * .03); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 11; g.strokeStyle = '#fffaf0'; g.strokeText(t, 0, 0); g.fillText(t, 0, 0); g.restore(); g.strokeStyle = '#e3202f';
  });
  g.fillStyle = '#2b2630'; g.font = `700 54px ${PEN}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(Lang.tr(G.job.name), P.m + 10, P.m + P.H + 78); g.textAlign = 'right'; g.fillStyle = '#e3202f'; g.fillText(`${P.g} / ${P.N}`, P.m + P.W - 10, P.m + P.H + 78);
}
const VERDICT = { 0: ['"Is that... us?"', '"We will say the camera broke."', '"Can we have the money back?"'], 1: ['"It is certainly a picture."', '"Grandma will not zoom in."', '"Fine. Nobody looks at these anyway."'], 2: ['"So close. SO close."', '"We can put a sticker on that one."'], 3: ['"Who ARE these beautiful people?"', '"Nobody will believe this is real."'] };
async function result(s) {
  const J = G.job, P = s.print; P.g = s.g; P.N = s.N; marks(P, 0); $('print').replaceChildren(P.c); $('stars').innerHTML = ''; $('say').textContent = ''; $('acts').innerHTML = ''; show('photo'); const k = token; await wait(.5);
  for (let i = 1; i <= P.notes.length; i++) { if (k !== token) return; marks(P, i); snd('pop'); await wait(P.notes.length > 5 ? .22 : .42); } await wait(.2); if (k !== token) return;
  for (let i = 0; i < 3; i++) { const e = document.createElement('i'); e.textContent = '★'; if (i < s.stars) e.className = 'on'; $('stars').append(e); if (i < s.stars) { snd('star'); await wait(.16); } } if (k !== token) return;
  $('say').textContent = J.vamp && s.g >= needOf(J) ? '"Finally. It looks exactly like us."' : J.self && s.stars ? '"That is the one. That is all of us."' : pick(VERDICT[s.stars]); snd(s.stars ? 'win' : 'meh');
  const add = (t, f, c) => { const b = document.createElement('button'); b.textContent = t; b.className = c || ''; b.onclick = () => { audio(); snd('ui'); f(); }; $('acts').append(b); return b; }, B = G.best;
  if (G.film > 0 && s.stars < 3) add('One more!', again, 'go'); if (s.stars) add('Keep this one', () => keep(s), s.stars === 3 || !G.film ? 'go' : ''); if (B !== s && B.stars && B.stars >= s.stars) add('Keep the best one', () => keep(B), !G.film && !s.stars ? 'go' : ''); if (!G.film && !B.stars) { $('say').textContent = 'Out of film.'; add('Start this job again', () => begin(G.n), 'go'); add('Album', album); } add('Save picture', () => savePic(P));
}
function again() { G.mode = 'play'; show(''); G.t *= .5; G.folk.forEach((p) => { if (!p.act && p.habits.length && Math.random() < .6) p.next = G.clock + rnd(.1, 1.2); }); G.guestAt = Math.max(G.guestAt, G.clock + 3); hud(); }
function keep(s) { const n = G.n, c = document.createElement('canvas'), q = s.print.c; c.width = 420; c.height = Math.round(420 * q.height / q.width); c.getContext('2d').drawImage(q, 0, 0, c.width, c.height); if (s.stars >= (SAVE.got[n] || 0)) { SAVE.got[n] = s.stars; SAVE.pics[n] = c.toDataURL('image/jpeg', .82); } SAVE.open = Math.max(SAVE.open, Math.min(JOBS.length - 1, n + 1)); store(); if (n + 1 < JOBS.length) begin(n + 1); else album(1); }
function savePic(P) { const a = document.createElement('a'); a.download = `one-more-everyone-${G.n + 1}.png`; a.href = P.c.toDataURL('image/png'); a.click(); }
function album(end) {
  G.mode = 'album'; show('album'); $('ah').textContent = end === 1 ? 'All of them. In one album.' : 'Album'; $('ap').textContent = end === 1 ? 'Eight jobs, one goose, and not a single normal picture. Thank you.' : ''; const g = $('pics'); g.innerHTML = '';
  JOBS.forEach((J, i) => { const b = document.createElement('button'); b.disabled = i > SAVE.open; const im = SAVE.pics[i]; b.style.setProperty('--r', ((i * 37) % 7 - 3) * .7 + 'deg'); if (im) { const e = new Image(); e.src = im; e.alt = ''; b.append(e); } else { const e = document.createElement('span'); e.className = 'none'; e.textContent = i > SAVE.open ? '?' : '+'; b.append(e); } const t = document.createElement('small'); t.textContent = i > SAVE.open ? 'Not yet' : J.name; const s = document.createElement('em'); s.dataset.nolang = ''; s.textContent = '★'.repeat(SAVE.got[i] || 0); b.append(t, s); b.onclick = () => { audio(); snd('ui'); begin(i); }; g.append(b); });
}
function title() { setup(0); G.mode = 'title'; show('title'); $('go').textContent = SAVE.open ? 'Carry on' : 'Open the studio'; $('alb').hidden = !SAVE.open; }

/* ---------- pointer ---------- */
const px = (p, y, out = V()) => { out.set(p.x, y, p.z).project(cam); return [view.x + (out.x + 1) / 2 * view.w, view.y + (1 - out.y) / 2 * view.h]; };
function hit(x, y) { if (G.guest) { const a = G.guest.g.position, q = px({ x: a.x, z: a.z }, a.y + .8), u = unitAt(a.z); if (Math.hypot(q[0] - x, q[1] - y) < u * .95) return G.guest; } const l = [...G.folk].sort((a, b) => b.z - a.z); for (const p of l) { const f = p.sinkT > .5 ? px({ x: p.sx, z: p.sz }, p.sy + p.H * .8) : px(p, p.y + p.lift + (p.H + .42) * p.size), u = unitAt(p.z); if (Math.hypot(f[0] - x, f[1] - y) < u * .68) return p; const b = px(p, p.y); if (Math.abs(x - f[0]) < u * .6 && y > f[1] && y < b[1]) return p; } return null; }
const unitAt = (z) => view.h / (2 * Math.tan(cam.fov / 2 * Math.PI / 180) * (cam.position.z - z)), ptr = { x: 0, y: 0 };
canvas.addEventListener('pointerdown', (e) => { if (e.button) return; audio(); ptr.x = e.clientX; ptr.y = e.clientY; if (G.mode !== 'play') return; const h = hit(e.clientX, e.clientY); if (!h) return; try { canvas.setPointerCapture(e.pointerId); } catch (x) {} if (h instanceof Guest) { h.poke(); return; } G.drag = { p: h, x: e.clientX, y: e.clientY, on: false }; });
addEventListener('pointermove', (e) => { ptr.x = e.clientX; ptr.y = e.clientY; const d = G.drag; if (d && !d.on && !d.p.sent && Math.hypot(ptr.x - d.x, ptr.y - d.y) > 22) { d.on = true; d.p.kick(3); snd('swap'); } }, { passive: true });
function dropDrag() { const d = G.drag; G.drag = null; if (!d) return; if (!d.on) { poke(d.p); return; } const t = target(d.p); if (t) swap(d.p, t); d.p.lifted = 0; }
function target(p) { let b = null, bd = 1e9; const u = unitAt(0); for (const q of G.folk) if (q !== p && !q.sent) { const f = px({ x: q.sx, z: q.sz }, q.sy + q.H + .3), d = Math.hypot(f[0] - ptr.x, f[1] - ptr.y); if (d < bd) { bd = d; b = q; } } const o = px({ x: p.sx, z: p.sz }, p.sy + p.H + .3); return bd < u * 1.3 && bd < Math.hypot(o[0] - ptr.x, o[1] - ptr.y) ? b : null; }
addEventListener('pointerup', dropDrag); addEventListener('pointercancel', () => { G.drag = null; });
addEventListener('keydown', (e) => { if (e.code === 'Space' && !/^(BUTTON|A)$/.test(document.activeElement.tagName)) { e.preventDefault(); if (!e.repeat) shutter(); } });
$('shut').onclick = () => { shutter(); $('shut').blur(); };
const on = (id, f) => ($(id).onclick = () => { audio(); snd('ui'); f(); }); on('go', () => begin(SAVE.open)); on('alb', album); on('ready', play); on('ab', title); on('albm', album);
const tog = (id, k) => { const b = $(id), put = () => b.setAttribute('aria-pressed', !!SAVE[k]); b.onclick = () => { SAVE[k] = SAVE[k] ? 0 : 1; store(); audio(); if (A.ac) { A.out.gain.value = SAVE.sound ? .5 : 0; A.mus.gain.value = SAVE.music ? .2 : 0; } put(); b.blur(); }; put(); }; tog('snd', 'sound'); tog('mus', 'music');

/* ---------- the camera ---------- */
function layout() {
  const w = innerWidth, h = innerHeight, tall = w < h * .9, top = $('title').classList.contains('on'), bar = top ? 0 : h < 520 ? 76 : 104; if (tall) { view.x = 0; view.y = 52; view.w = w; view.h = Math.min(h - 52 - 200, w * 1.12); if (h - 52 - 200 > view.h) view.y = 52 + Math.min(60, (h - 252 - view.h) * .4); } else { view.x = 0; view.y = 0; view.w = w; view.h = h - bar; }
  document.body.classList.toggle('tall', tall); const s = document.documentElement.style; for (const k of 'xywh') s.setProperty('--v' + k, view[k] + 'px'); R.setPixelRatio(Math.min(devicePixelRatio || 1, LAYERS < 1 ? 1.6 : 2)); R.setSize(Math.round(view.w), Math.round(view.h), false); cam.aspect = view.w / view.h;
  const J = G.job, T = Math.tan(cam.fov / 2 * Math.PI / 180), d = Math.max(J.w / (2 * T * cam.aspect), J.h / (2 * T)) * (top && !tall ? 1.42 : 1) + .8; cam.position.set(0, 2.5, d); cam.lookAt(0, J.h * .5 - .34, 0);
  /* on the title the family stands to the right of the words */ { const D = d + 4.4, vh = 2 * T * D * 1.12, sc = Math.max(vh * cam.aspect * (top && !tall ? 1.55 : 1.05) / 24, (J.h * .5 - .42 + vh * .62) / 12.67, .5); back.scale.set(sc * 1.26, sc, 1); back.position.y = 6.33 * sc - .7 * sc; }
  if (top && !tall) cam.setViewOffset(view.w, view.h, -view.w * .22, 0, view.w, view.h); else if (top) cam.setViewOffset(view.w, view.h, 0, -view.h * .1, view.w, view.h); else cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
addEventListener('resize', layout); addEventListener('langchange', () => { if (G.mode === 'photo' && G.last) marks(G.last.print, 99); });

/* ---------- loop ---------- */
let last = 0;
function frame(dt) {
  G.clock += dt; const l = waits; waits = []; for (const w of l) if (w[2] === token) (G.clock >= w[0] ? w[1]() : waits.push(w)); const J = G.job, live = G.mode === 'play' || G.mode === 'title' || G.mode === 'brief';
  if (live) {
    if (G.mode === 'play') G.t += dt; if (G.tipEnd && G.clock > G.tipEnd) { tip(''); G.tipEnd = 0; }
    for (const p of G.folk) {
      p.flinch = Math.max(0, (p.flinch || 0) - dt); p.what = Math.max(0, (p.what || 0) - dt); if (G.mode !== 'brief') act(p, dt); if (!p.act) { p.lidT = .12; p.browT = p.browT > 0 ? Math.max(0, p.browT - dt) : p.browT; }
      if (G.clock > p.blinkAt) { p.bl = .16; p.blinkAt = G.clock + rnd(2.4, 5.5); } if (p.bl > 0) { p.bl -= dt; if (!p.act || p.act.k !== 'sleep') p.lidT = 1; } if (p.flinch > 0) { p.lidT = 1; p.browT = 1; p.tiltT = .3; } else if (!p.act) p.tiltT = 0; if (p.what > 0 && !p.act) { p.browT = -1; p.openT = .55; p.lidT = .3; } else if (!p.act && p.openT > .5) p.openT = .16;
      const dr = G.drag && G.drag.on && G.drag.p === p; let tx = p.sx, ty = p.sy, tz = p.sz; if (dr) { const u = unitAt(p.sz); tx = p.sx + (ptr.x - G.drag.x) / u; ty = p.sy + (G.drag.y - ptr.y) / u + .15; p.openT = .8; p.browT = 1; p.pose = 'up'; p.wasUp = 1; } else if (p.wasUp) { p.wasUp = 0; if (!p.act) { p.pose = 'rest'; p.openT = .16; } }
      if (p.sent === 1) { p.push = Math.max(0, p.push - dt); const v = (.55 + (p.push > 0 ? 1.5 : 0)) * dt, dx = tx - p.x; p.z = Math.abs(dx) > .1 ? 2 : lerp(p.z, tz, ease(dt, 6)); p.x += clamp(dx, -v, v); p.y = Math.abs(Math.sin(G.clock * (p.push > 0 ? 13 : 7))) * .12; p.look = [-.7, 0]; p.pose = p.push > 0 ? 'up' : 'rest'; if (Math.abs(dx) < .1 && Math.abs(p.z - tz) < .12) { p.sent = 2; p.y = ty; calm(p, 99); p.pose = 'wave'; snd('pop'); } } else { const k = ease(dt, dr ? 22 : 9); p.x += (tx - p.x) * k; p.y += (ty - p.y) * k; p.z += (tz + (dr ? .5 : 0) - p.z) * k; }
      const hs = p.hat; p.ha = lerp(p.ha || 0, p.hatT || 0, ease(dt, 9)); hs.position.y = p.hs.y * (.8 - p.ha * .62); hs.position.z = -.05 + p.ha * .2; hs.rotation.x = p.ha * .16;
    }
    if (G.drag && G.drag.on) { const t = target(G.drag.p); if (t && !t.act) { t.browT = 1; t.look = [0, .3]; } }
    if (G.mode === 'play' && (J.goose || J.ball)) { if (!G.guest && G.clock > G.guestAt) G.guest = new Guest(J.goose ? 'goose' : 'ball'); if (G.guest && !G.guest.step(dt)) { G.guest.remove(); G.guest = null; G.guestAt = G.clock + rnd(...(J.goose || J.ball)); } }
    stepDrops(dt); for (const p of G.folk) p.sync(dt, G.clock);
  }
  if (G.mode !== 'album') R.render(scene, cam);
}
function loop(t) { requestAnimationFrame(loop); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (window.__hold) return; music(); frame(dt); }
title(); layout(); requestAnimationFrame(loop); if (document.fonts) document.fonts.load('700 40px Mali', 'กa').catch(() => {}); window.__boot = 1;
