'use strict';
/* Press Me Not: the running order, the pointer and the loop. */
function clearStage() {
  if (G.st && G.st.end) G.st.end(); token++; waits = []; G.drag = null; [...cast].forEach((b) => b.leave()); [...props].forEach(unprop);
  scene.children.filter((o) => o.isMesh && o.home).forEach((o) => scene.remove(o)); hero = null; hush(); small(''); $('dot').className = ''; $('cnt').textContent = ''; $('dlg').className = ''; $('ch').className = ''; view.zoom = 1; lights(1);
}
function begin(n) {
  clearStage(); const s = G.st = STAGES[n]; G.n = n; G.mode = 'play'; crumbs.length = 0; G.t = 0; G.hint = 0; SAVE.stage = n; SAVE.best = Math.max(SAVE.best, n); store();
  $('stage').style.setProperty('--bg', s.bg); document.body.classList.toggle('dark', !!s.dark); $('ui').hidden = false; $('title').className = ''; $('stages').className = '';
  floorNo = String(n + 1); floorInk = s.ink; numTex.redraw(); floorMat.color.set(s.ink).multiplyScalar(.35); hemi.groundColor.set(s.bg); ask(s.ask); $('no').textContent = `${n + 1} / 15`; s.start(); popAsk();
}
const popAsk = () => { const h = $('head'); h.classList.remove('pop'); void h.offsetWidth; h.classList.add('pop'); };
async function win() {
  if (G.mode !== 'play') return; G.mode = 'won'; token++; const s = G.st; if (s.end) s.end(); hush(); small(''); halt(hero); hero.punch(); snd('press'); view.shake = Math.max(view.shake, .35); $('stamp').classList.remove('on'); void $('stamp').offsetWidth; $('stamp').classList.add('on');
  await wait(.55); if (s.after) await s.after(); else { hero.label('ow'); await wait(.75); } wipe(() => begin(G.n + 1));
}
function wipe(f) { const w = $('wipe'), next = STAGES[G.n + 1]; w.style.background = next ? next.bg : '#ffc629'; w.classList.remove('on'); void w.offsetWidth; w.classList.add('on'); const k = token; setTimeout(() => { if (k === token) f(); }, 330); }
function fromStart() { Object.assign(G, { wasted: 0, time: 0, bells: 0, pets: 0, from: 0 }); begin(0); }
function openTitle() {
  clearStage(); G.mode = 'title'; G.st = null; $('ui').hidden = true; $('title').className = 'on'; document.body.classList.remove('dark'); $('stage').style.setProperty('--bg', '#ffc629'); floorNo = ''; numTex.redraw(); floorMat.color.set('#3a2600'); hemi.groundColor.set('#ffc629');
  $('cont').hidden = !SAVE.stage; $('pick').hidden = SAVE.best < 1; fresh({ label: 'NO' }).stand().hands(1, 'cover'); hero.at(view.tall ? 0 : 2.6, view.tall ? 1.6 : .9, 7); hero.grow = view.tall ? 1.1 : 1.5;
}
function openStages() { const g = $('list'); g.innerHTML = ''; STAGES.forEach((s, i) => { const b = document.createElement('button'); b.textContent = i + 1; b.style.setProperty('--b', s.bg); b.disabled = i > SAVE.best; b.onclick = () => { $('card').className = ''; G.from = i; Object.assign(G, { wasted: 0, time: 0, bells: 0, pets: 0 }); begin(i); }; g.append(b); }); $('stages').className = 'on'; }

/* pointer */
const seen = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
function pickAt() {
  aim(); const l = []; cast.forEach((b) => l.push(b.top, b.body)); props.forEach((p) => p.traverse((m) => m.isMesh && l.push(m))); const h = ptr.ray.intersectObjects(l.filter(seen), false)[0]; if (h) return h;
  /* a finger is wider than a mouse pointer */
  let best = null, bd = ptr.touch ? 34 : 9; cast.forEach((b) => { const [x, y] = toScreen(b.x, b.headY(), b.z), r = Math.abs(toScreen(b.x + 1.2 * b.size * b.grow, b.headY(), b.z)[0] - x), d = Math.hypot(ptr.x - x, ptr.y - y) - r; if (d < bd) { bd = d; best = b; } }); return best ? { object: best.top, near: true } : null;
}
function tap() {
  audio(); hand.dip = 1; if (G.mode === 'title') { const h = pickAt(); if (h && h.object.userData.who) { hero.hop(6); snd('squeak'); hero.label(['HEY', 'NO', 'STOP', 'WHY'][Math.random() * 4 | 0]); } return; }
  const h = pickAt(), who = h && h.object.userData.who; if (G.mode === 'again') { if (who === hero) endParty(); return; } if (G.mode !== 'play') return; const s = G.st;
  if (h && h.object.userData.fn) { if (h.object.userData.grab) { s.grabbed(h.object.userData.root); s.moved = 0; } else h.object.userData.fn(h); return; }
  if (who) { if (s.soft) { G.soft = [ptr.x, ptr.y, who]; return; } press(who); return; }
  if (!s.free) { G.wasted++; snd('miss'); } if (s.miss) s.miss();
}
function press(who) { const s = G.st, r = s.press ? s.press(who) : who === hero; if (r) win(); else if (who === hero || !s.press) G.wasted++; }
function move(e) { ptr.touch = e.pointerType === 'touch'; ptr.x = e.clientX; ptr.y = e.clientY; ptr.seen = true; }
canvas.addEventListener('pointerdown', (e) => { if (e.button) return; move(e); ptr.down = true; try { canvas.setPointerCapture(e.pointerId); } catch (x) {} if (ptr.touch) { place(); if (!G.st || !G.st.shy) hand.p.lerp(hand.t, .6); } tap(); });
addEventListener('pointermove', move, { passive: true });
const lift = () => { ptr.down = false; const s = G.st; if (G.drag) { const m = G.drag; G.drag = null; const d = m.position.distanceTo(m.home); s.drop(m); if (d < .25) s.poke(); } if (G.soft) { const [x, y, w] = G.soft; G.soft = null; if (Math.hypot(ptr.x - x, ptr.y - y) < 12 && G.mode === 'play') press(w); } };
addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
/* keyboard: arrows move the finger, space presses */
const keys = {};
addEventListener('keydown', (e) => { if (/^(BUTTON|A)$/.test(document.activeElement.tagName)) return; if (/^Arrow|^Space$|^Enter$/.test(e.code)) { e.preventDefault(); if (!e.repeat && /Space|Enter/.test(e.code)) { ptr.touch = false; ptr.down = true; tap(); } keys[e.code] = 1; } });
addEventListener('keyup', (e) => { if (/Space|Enter/.test(e.code) && ptr.down) lift(); keys[e.code] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
function place() { const s = G.st, y = s && s.handY !== undefined && G.mode === 'play' ? s.handY : hero ? clamp(hero.headY() - .06, .4, 3.2) : .9; onPlane(y, hand.t); }

/* buttons of the page */
const press2 = (id, f) => ($(id).onclick = () => { audio(); snd('pop'); f(); });
press2('start', () => fromStart()); press2('cont', () => { G.from = SAVE.stage; begin(SAVE.stage); }); press2('pick', openStages); press2('shut', () => ($('stages').className = '')); press2('back', () => { $('stages').className = ''; $('card').className = ''; openTitle(); });
$('dot').onclick = () => { audio(); if (G.mode === 'play' && G.st.dot && $('dot').classList.contains('red')) G.st.dot(); };
const tog = (id, k) => { const b = $(id), put = () => b.setAttribute('aria-pressed', !!SAVE[k]); b.onclick = () => { SAVE[k] = SAVE[k] ? 0 : 1; store(); audio(); if (A.ac) { A.out.gain.value = SAVE.sound ? .5 : 0; A.mus.gain.value = SAVE.music ? .16 : 0; } put(); b.blur(); }; put(); }; tog('snd', 'sound'); tog('mus', 'music');

/* loop */
let lum = 1, last = 0;
function frame(dt) {
  clock += dt; const s = G.st; if (keys.ArrowLeft || keys.ArrowRight || keys.ArrowUp || keys.ArrowDown) { const v = 620 * dt; ptr.touch = false; ptr.x = clamp(ptr.x + ((keys.ArrowRight || 0) - (keys.ArrowLeft || 0)) * v, 0, innerWidth); ptr.y = clamp(ptr.y + ((keys.ArrowDown || 0) - (keys.ArrowUp || 0)) * v, 0, innerHeight); }
  runWaits(); place(); if (G.drag) s.drag(G.drag);
  if (G.mode === 'play') { G.t += dt; G.time += dt; if (s.step) s.step(dt); if (G.mode === 'play' && s.small[G.hint] && G.t > s.small[G.hint][0]) small(s.small[G.hint++][1]); }
  if (s && s.late && G.mode !== 'title') s.late(dt); if (G.mode === 'title' && hero) hero.sqV += Math.sin(clock * 3) * 4 * dt;
  cast.forEach((b) => b.sync(dt)); hand.sync(dt); hand.g.visible = !(G.mode === 'title' && ptr.touch); stepBits(dt); view.shake = Math.max(0, view.shake - dt * 2.6); placeCam();
  lum += (glow - lum) * Math.min(1, dt * 14); hemi.intensity = .75 * lum + .02; sun.intensity = 2.1 * lum; MATENV(lum); floorMat.opacity = .42 * lum; numMat.opacity = .3 * lum;
  if (bubble.who) { placeBubble(); if (clock > bubble.until) hush(); } R.render(scene, cam);
}
let envL = 1; function MATENV(l) { if (Math.abs(l - envL) < .004) return; envL = l; scene.traverse((o) => { for (const m of [].concat(o.material || [])) if (m.envMapIntensity !== undefined) { m.userData.e ??= m.envMapIntensity; m.envMapIntensity = m.userData.e * Math.max(.03, l); } }); }
function loop(t) { requestAnimationFrame(loop); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (window.__hold) return; music(); frame(dt); }
resize(); openTitle(); requestAnimationFrame(loop); window.__boot = 1;
