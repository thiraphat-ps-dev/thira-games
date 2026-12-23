import * as THREE from 'three';
import { PixelRenderer } from '../src/engine/pixel-renderer';
import { Lamplight, shared } from '../src/engine/lamplight';
import { animate, assemble, partMesh, type Build, type Rig } from '../src/engine/rig';
import { stinger, warden } from '../src/art/guardians';
import { gnaw, shade, thorn } from '../src/art/below';
import { sleepless } from '../src/art/sleepless';
import { mole, mothling } from '../src/art/home';
import * as K from '../src/art/creatures';
import { minerRig } from '../src/art/miner';
import { heldPart, Icons, LONG } from '../src/art/gear';
import { THING_DRAW, Things, thingOn } from '../src/art/things';
const view = new PixelRenderer(document.getElementById('view') as HTMLCanvasElement);
const lamp = new Lamplight(8);
const none = { solid: false, clear: false, thing: false, liquid: 0, light: [0.3, 0.29, 0.28] };
let scene: THREE.Scene;
function begin(zoom: number) {
  scene = new THREE.Scene(); scene.background = new THREE.Color(0x4a5a48);
  scene.add(new THREE.HemisphereLight(0xcfd8ff, 0x4a4038, 0.9));
  const sun = new THREE.DirectionalLight(0xffe2b8, 1.1); sun.position.set(3, 6, 5); scene.add(sun);
  view.resize(); const v = view as any; v.unit /= zoom; for (const k of ['left', 'right', 'top', 'bottom']) v.camera[k] /= zoom; v.camera.updateProjectionMatrix();
}
const spot = (col: number, row: number): [number, number] => [col * 0.707 + row * 1.1, -col * 0.707 + row * 1.1];
function end() { view.focus.set(0, 0.7, 0); lamp.spread(0, 0, () => none, [], [], 0); shared.uTime.value = 1; lamp.render(view.gl); view.render(scene); view.render(scene); }
const F = Math.PI / 4;
const cast: (() => Build)[] = [() => K.gloop('moss'), () => K.husk(), K.bat, K.spore, K.scarab, () => K.husk(true), K.shardling, K.wisp, K.cinder];
const W = window as any;
W.foes = (zoom = 1.5, pose = {}) => { begin(zoom); cast.forEach((b, i) => { const r = assemble(b()); const [x, z] = spot(((i % 5) - 2) * 2.1 + (i > 4 ? 1 : 0), i > 4 ? 1 : -1); r.root.position.set(x, r.kind === 'flyer' ? 0.7 : 0, z); r.root.rotation.y = F + 0.35; animate(r, { t: 2, run: 0, attack: -1, style: 'swing', roll: -1, ...pose }); scene.add(r.root); }); end(); };
W.bosses = (zoom = 1, turn = 0.35) => { begin(zoom); const put = (r: Rig, x: number, z: number, y = 0) => { r.root.position.set(x, y, z); r.root.rotation.y = F + turn; animate(r, { t: 2, run: 0, attack: -1, style: 'swing', roll: -1 }); scene.add(r.root); };
  put(assemble(K.mossback()), -3.5, 2.5); const m = assemble(K.moth()); for (const a of [m.armL!, m.armR!]) a.add(partMesh(K.mothTail(), m.mat)); m.armR!.children[1].scale.x = -1; m.armR!.children[1].position.x *= -1; put(m, 0.5, -3.5, 1.4); m.armL!.rotation.z = 0.4; m.armR!.rotation.z = -0.4;
  const w = assemble(K.wyrm()); put(w, 5, 0); for (let i = 0; i < 6; i++) { const s = partMesh(K.wyrmSeg(i > 3), w.mat); const a = F + turn; s.position.set(5 - Math.sin(a) * (1.1 + i * 0.86), 0.1, 0 - Math.cos(a) * (1.1 + i * 0.86)); s.rotation.y = a; s.scale.setScalar(1.1 - i * 0.05); scene.add(s); } end(); };
W.deep = (zoom = 1.1, turn = 0.35) => { begin(zoom); [stinger(), warden()].forEach((b, i) => { const r = assemble(b); const [x, z] = spot(i ? 2.6 : -2.6, 0.4); r.root.position.set(x, 0, z); r.root.rotation.y = F + turn; animate(r, { t: 2, run: 0, attack: -1, style: 'swing', roll: -1 }); scene.add(r.root); }); end(); };
W.things = (zoom = 1.3) => { begin(zoom); const T = new Things(); const ids = [19, 20, 21, 22, 23, 24, 25, 28, 29, 30, 31, 34, 35, 36, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66]; const list: any[] = []; ids.forEach((t, i) => { const [x, z] = spot(((i % 8) - 3.5) * 1.7, (Math.floor(i / 8) - 1) * 1.3); thingOn(t, Math.round(x), Math.round(z), i % 8 === 0 ? 6 : 1, () => false).forEach((p) => list.push({ ...p, x, z })); }); T.rebuild(list); scene.add(T.group); end(); };
void THING_DRAW;
W.miners = (zoom = 1.6) => { begin(zoom); ([[0, 'pick1'], [1, 'sword2'], [2, 'pick3'], [3, 'bow2'], [4, 'sword5'], [0, 'torch'], [0, 'stone'], [0, 'rod1']] as any[]).forEach(([suit, id], i) => { const r = minerRig({ suit, hat: suit > 2 ? 'lamp' : undefined }, id === 'rod1' ? 'pick' : LONG.test(id) ? id.slice(0, -1) : 'thing', heldPart(id)); const [x, z] = spot(((i % 4) - 1.5) * 2.4, i > 3 ? 1 : -1); r.root.position.set(x, 0, z); r.root.rotation.y = F + (i % 2 ? 0.6 : -0.2); animate(r, { t: 2, run: 0, attack: -1, style: 'swing', roll: -1 }); scene.add(r.root); }); end(); };
W.dressed = (zoom = 1.6, pose = {}) => { begin(zoom); ([[{ suit: 5, hat: 'lamp', hand: 'gloves', feet: 'toes' }, 'spear1'], [{ suit: 6, hat: 'hood', hand: 'band', feet: 'boots' }, 'bow2'], [{ suit: 2, hat: 'crown', hand: 'mitts', feet: 'treads' }, 'spear3'], [{ suit: 7, hat: 'hat', hand: 'ring' }, 'staff2'], [{ suit: 0, dye: 5, scarf: 1 }, 'staff1'], [{ suit: 7, dye: 1, scarf: 2, hat: 'hat' }, 'staff3'], [{ suit: 6, dye: 7, hat: 'hood', scarf: 9 }, 'spear4'], [{ suit: 5, dye: 8, scarf: 7, hat: 'crown' }, 'spear2']] as any[]).forEach(([look, id], i) => { const r = minerRig(look, id.slice(0, -1), heldPart(id)); const [x, z] = spot(((i % 4) - 1.5) * 2.4, i > 3 ? 1 : -1); r.root.position.set(x, 0, z); r.root.rotation.y = F + (i % 2 ? 0.5 : -0.1); animate(r, { t: 2, run: 0, attack: -1, style: 'swing', roll: -1, ...pose } as any); scene.add(r.root); }); end(); };
W.below = (zoom = 2.4) => { begin(zoom); const T = new Things(); const list: any[] = []; [70, 71].forEach((t, i) => { const [x, z] = spot(3 + i * 1.6, 0.4); thingOn(t, 0, 0, 12, () => false).forEach((p) => list.push({ ...p, x, z })); }); T.rebuild(list); scene.add(T.group);
  const put = (r: Rig, c: number, y = 0, attack = -1) => { const [x, z] = spot(c, 0.6); r.root.position.set(x, y, z); r.root.rotation.y = F; animate(r, { t: 2, run: 0, attack, style: 'slam', roll: -1 }); scene.add(r.root); };
  put(assemble(gnaw()), -4); put(assemble(shade()), -2, 0.8); put(assemble(thorn()), 0.2); put(minerRig({ suit: 8 }), 1.8); end(); };
W.last = (zoom = 2) => { begin(zoom); const put = (r: Rig, c: number, y = 0) => { const [x, z] = spot(c, 0.8); r.root.position.set(x, y, z); r.root.rotation.y = F; animate(r, { t: 2, run: 0, attack: -1, style: 'slam', roll: -1 }); scene.add(r.root); };
  put(assemble(sleepless()), -1.5, 0.5); put(minerRig({ suit: 8, hat: 'mask' }), 2.4); end(); };
W.home = (zoom = 1.9) => { begin(zoom); const T = new Things(); const list: any[] = []; [53, 60, 61, 62, 63, 64, 65, 66, 54, 55, 56, 57, 58, 59].forEach((t, i) => { const [x, z] = spot(((i % 8) - 3.5) * 1.55, (Math.floor(i / 8) - 1) * 1.5); thingOn(t, 0, 0, 1, () => false).forEach((p) => list.push({ ...p, x, z })); }); T.rebuild(list); scene.add(T.group);
  const put = (r: Rig, c: number, y = 0) => { const [x, z] = spot(c, 1.6); r.root.position.set(x, y, z); r.root.rotation.y = F; animate(r, { t: 2, run: 0, attack: -1, style: 'swing', roll: -1 }); scene.add(r.root); };
  put(minerRig({ suit: 5, dye: 5, scarf: 1, hat: 'sou' }), -5); put(minerRig({ suit: 0, dye: 6, scarf: 2, hat: 'goggles', hand: 'gloves' }), -2.6); put(minerRig({ suit: 6, scarf: 9, hat: 'straw' }), -0.2); put(assemble({ ...K.gloop('moss'), scale: 0.5 }), 2); put(assemble(mole()), 3.6); put(assemble(mothling()), 5.2, 0.7); end(); };
W.larder = () => { document.querySelector('[data-l]')?.remove(); const I = new Icons(view.gl); const d = document.createElement('div'); d.dataset.l = '1'; d.style.cssText = 'position:fixed;inset:0;background:#2a1f1c;display:flex;flex-wrap:wrap;gap:8px;padding:10px;align-content:flex-start'; d.innerHTML = 'rod1 rod2 minnow glowfin char moonray eel king stew broth roast pie skewer feast kettle way gloves band crown rattle chime coat cloak robe hood hat mitts toes treads spear1 spear2 spear3 spear4 staff1 staff2 staff3 turnip pepper oats can coin keg bread chili soup pup mole mothling cot shelf hearth pick6 sword6 bow4 arm5 star stbar night pale nightglass tune dawn mask'.split(' ').map((i) => `<div style="background:#4a3428;color:#fff;font:12px sans-serif;text-align:center"><img src="${I.url(i)}" style="width:144px;display:block;image-rendering:pixelated">${i}</div>`).join(''); document.body.append(d); };
W.icons = () => { const I = new Icons(view.gl); const ids = 'soil stone sand snow plank brick moss slate basalt ice glass oldbrick torch bench furnace anvil door bed lantern glowlamp box seed platform path wood copper iron sun prism ember cubar febar subar gel herb cap shard cactus cloth wing berry potion bloom pick1 pick2 pick3 pick4 pick5 sword1 sword2 sword3 sword4 sword5 bow1 bow2 bow3 arrow horn lure drum heart0 heart1 heart2 arm1 arm2 arm3 arm4 boots lamp ring rod1 rod2 minnow glowfin char moonray eel king stew broth roast pie skewer feast kettle way gloves band crown rattle chime coat cloak robe hood hat mitts toes treads spear1 spear2 spear3 spear4 staff1 staff2 staff3 turnip pepper oats can coin keg bread chili soup pup mole mothling cot shelf hearth pick6 sword6 bow4 arm5 star stbar night pale nightglass tune dawn mask'.split(' '); const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;background:#2a1f1c;display:flex;flex-wrap:wrap;gap:6px;padding:10px;align-content:flex-start'; const t = performance.now(); d.innerHTML = ids.map((i) => `<div style="background:#4a3428;width:76px;height:88px;color:#fff;font:10px sans-serif;text-align:center"><img src="${I.url(i)}" style="width:72px;image-rendering:pixelated">${i}</div>`).join(''); document.body.append(d); return performance.now() - t; };

W.things();
