// Contact sheet of the heroes. In the dev build's console:
//   (await import('/test/pose-sheet.js')).sheet('turn' | 'weapons' | 'gear' | 'moves' | 'foes' | 'arms-<hero>' | 'gear-<hero>' | 'foes-<id>,<id>' | a hero's id)
import * as THREE from '/node_modules/.vite/deps/three.js';
import { heroRig as build, lookOf } from '/src/game/heroes.ts';
import * as props from '/src/game/props.ts';
import { voxelMaterial } from '/src/engine/voxel.ts';
import { DEATH_TIME, foeDeath, foeMove } from '/src/game/foe-motion.ts';
import { soldierRig } from '/src/game/soldier.ts';
import { animate, foeRig, SHOWOFF } from '/src/game/models.ts';

const HEROES = ['warden', 'thornshot', 'emberwright', 'cogwright'];
const KINDS = { warden: ['maul', 'hatchets', 'pike'], thornshot: ['bow', 'crossbow', 'ringblade'], emberwright: ['staff', 'wand', 'censer'], cogwright: ['wrench', 'coil', 'popper'] };

const heroRig = (id, gem = 0xd8dee6, kind = KINDS[id][0], worn = {}) => build(id, { ...lookOf(id, worn), kind, gem });
const GEAR = [
  {},
  { helm: { rarity: 1, name: 'Cap' }, armor: { rarity: 1, name: 'Vest' }, charm: { rarity: 1, name: 'Ring' } },
  { helm: { rarity: 2, name: 'Circlet' }, armor: { rarity: 2, name: 'Plate' }, charm: { rarity: 2, name: 'Bell' } },
  { helm: { rarity: 3, name: 'Visor' }, armor: { rarity: 3, name: 'Mantle' }, charm: { rarity: 3, name: 'Locket' } },
  { helm: { rarity: 4, name: 'Hood' }, armor: { rarity: 4, name: 'Coat' }, charm: { rarity: 4, name: 'Lantern' } },
];

export function sheet(mode = 'turn', time = 2, zoom = 1) {
  const { view, ui } = window.game;
  view.resize();
  view.unit /= zoom;
  for (const k of ['left', 'right', 'top', 'bottom']) view.camera[k] /= zoom;
  view.camera.updateProjectionMatrix();
  ui.root.style.display = 'none';
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x4a5a48);
  scene.add(new THREE.HemisphereLight(0xcfd8ff, 0x4a4038, 1.6));
  const sun = new THREE.DirectionalLight(0xffe2b8, 2);
  sun.position.set(3, 6, 5);
  scene.add(sun);
  const at = (rig, col, row, face, pose) => {
    // Columns run along the screen, rows go down it.
    const x = (col - 2) * 2.9;
    const y = (1 - row) * 4.6;
    rig.root.position.set(x * 0.707 - y * 0.707, 0, -x * 0.707 - y * 0.707);
    rig.root.rotation.y = face;
    animate(rig, { t: time, run: 0, attack: -1, style: 'swing', roll: -1, ...pose });
    scene.add(rig.root);
  };
  if (mode.startsWith('props')) {
    // 'props' is objects, 'props-0' to 'props-2' the scenery of a zone.
    const mat = voxelMaterial();
    const zone = +mode.slice(6);
    const list = mode === 'props'
      ? [props.campfireGeo(), props.peddlerGeo(), props.portalGeo(), props.crateGeo(), ...[0, 1, 2].map(props.chestGeo), props.rugGeo(), props.potionGeo(), props.candleGeo(), props.coinGeo(), props.heartGeo(), props.manaGeo(), props.brazierGeo(false), props.brazierGeo(true), props.altarGeo(), ...['fury', 'stone', 'gale'].map(props.blessingGeo), ...['helm', 'armor', 'charm'].map((k, i) => props.lootGeo(k, i + 2, [0x4fa8ff, 0xb06aff, 0xffb02e][i]))]
      : [...props.SCENERY[zone].map((d, i) => props.propGeo(`${zone}-${i}`, d)), props.torchGeo(zone, [0xffa040, 0xff9450, 0x9adcff][zone])];
    if (!mode.includes('-')) [0, 1, 2].forEach((t) => {
      const lid = new THREE.Mesh(props.lidGeo(t), mat);
      lid.position.set(0, props.LID_AT.y, props.LID_AT.z);
      const m = new THREE.Mesh(list[4 + t], mat);
      m.add(lid);
      if (t === 2) lid.rotation.x = -1.6;
      list[4 + t] = m;
    });
    list.forEach((g, i) => {
      const m = g.isMesh ? g : new THREE.Mesh(g, mat);
      const x = ((i % 6) - 2.5) * 1.7;
      const y = (1 - Math.floor(i / 6)) * 3.2;
      m.position.set(x * 0.707 - y * 0.707, 0, -x * 0.707 - y * 0.707);
      m.rotation.y = 0.785;
      scene.add(m);
    });
  } else if (mode.startsWith('foes-')) {
    // Named enemies ('foes-sproutling,spitcap'): front, running from the side, and behind.
    mode.slice(5).split(',').forEach((id, i, all) => {
      if (all.length === 1) {
        [0.785, 2, 3.7].forEach((a, k) => at(foeRig(id), 0.75 + k * 1.25, 1.1, a, { run: k === 1 ? 1 : 0 }));
        return;
      }
      at(foeRig(id), 0.95 + i * 1.05, 0.45, 0.785, {});
      at(foeRig(id), 0.95 + i * 1.05, 1.0, 1.9, { run: 1 });
      at(foeRig(id), 0.95 + i * 1.05, 1.55, 3.7, {});
    });
  } else if (mode.startsWith('tells-')) {
    // Winding up, striking, and halfway through dying.
    mode.slice(6).split(',').forEach((id, i, all) => {
      [0.9, -1, 0].forEach((wind, row) => {
        const r = foeRig(id);
        at(r, 0.4 + (i * 3.4) / Math.max(1, all.length - 1), row * 0.62 + 0.35, 1.1, {});
        if (row < 2) foeMove(id, r, wind, row, time, 'hit');
        else for (let k = 0; k < 24; k++) foeDeath(id, r, ((k + 1) / 24) * 0.6 * (DEATH_TIME[id] ?? 0.5), DEATH_TIME[id] ?? 0.5, time);
      });
    });
  } else if (mode.startsWith('gear-')) {
    // The four cuts of armour, helm and charm: from the front above, from behind below.
    const id = mode.slice(5);
    for (let i = 0; i < 4; i++) {
      const rarity = (i + time) % 5;
      const worn = { helm: { rarity, name: ['Cap', 'Hood', 'Circlet', 'Visor'][i] }, armor: { rarity, name: ['Vest', 'Coat', 'Plate', 'Mantle'][i] }, charm: { rarity, name: ['Lantern', 'Ring', 'Bell', 'Locket'][i] } };
      at(heroRig(id, undefined, undefined, worn), 0.8 + i * 0.8, 0.55, 0.9, { t: 2 });
      at(heroRig(id, undefined, undefined, worn), 0.8 + i * 0.8, 1.4, 3.7, { t: 2 });
    }
  } else if (mode.startsWith('arms-')) {
    // One hero with each weapon: at rest above, attacking below.
    const id = mode.slice(5);
    KINDS[id].forEach((k, i) => {
      at(heroRig(id, 0x4fa8ff, k), 0.95 + i * 1.05, 0.55, 0.785, {});
      at(heroRig(id, 0x4fa8ff, k), 0.95 + i * 1.05, 1.4, 1.5, { attack: 0.45, style: SHOWOFF[k] });
    });
  } else if (mode === 'toys') {
    [0.785, 2, 3.7].forEach((a, k) => at(soldierRig(), 0.9 + k, 0.6, a, { run: k === 1 ? 1 : 0 }));
    const mat = voxelMaterial();
    [props.boxGeo(), props.jackGeo(), props.mouseGeo()].forEach((g, i) => {
      const m = new THREE.Mesh(g, mat);
      m.position.set((i - 1) * 1.6, i === 1 ? 1 : 0, -(i - 1) * 1.6);
      m.position.x += 2.4;
      m.position.z += 2.4;
      m.rotation.y = 0.785;
      scene.add(m);
    });
  } else if (mode === 'foes') {
    const all = ['sproutling', 'spitcap', 'burrower', 'dewshell', 'cinderling', 'coalwing', 'magmaback', 'kilnkin', 'rattler', 'rimewisp', 'tombguard', 'gravebell'];
    all.forEach((id, i) => at(foeRig(id), (i % 4) * 1.35, Math.floor(i / 4), 0.785, {}));
  } else if (mode in KINDS) {
    // One hero from eight sides.
    if (zoom > 1) [0, 0.9, Math.PI * 0.9].forEach((a, i) => at(heroRig(mode), 0.95 + i * 1.05, 1, 0.785 + a, {}));
    else for (let i = 0; i < 8; i++) at(heroRig(mode), (i % 4) * 1.35, Math.floor(i / 4) * 1.1 + 0.4, 0.785 + (i * Math.PI) / 4, {});
  } else HEROES.forEach((id, row) => {
    if (mode === 'turn') for (let c = 0; c < 5; c++) at(heroRig(id), c, row, 0.785 + [0, 0.8, 1.6, 3.14, -0.8][c], {});
    if (mode === 'weapons')
      KINDS[id].forEach((k, i) => {
        if (i < 2) at(heroRig(id, 0xb06aff, k), i * 2, row, 0.785, {}), at(heroRig(id, 0xb06aff, k), i * 2 + 1, row, 1.3, { attack: 0.5, style: SHOWOFF[k] });
        else at(heroRig(id, 0xb06aff, k), 4, row, 0.785, {});
      });
    if (mode === 'gear') GEAR.forEach((g, c) => at(heroRig(id, undefined, undefined, g), c, row, 0.785, {}));
    if (mode === 'moves') {
      at(heroRig(id), 0, row, 1.6, { run: 1, t: time });
      at(heroRig(id), 1, row, 1.6, { run: 1, t: time + 0.12 });
      at(heroRig(id), 2, row, 3.6, { run: 1, t: time + 0.24 });
      at(heroRig(id), 3, row, 1.6, { roll: 0.3 });
      at(heroRig(id), 4, row, 0.785, { attack: 0.5, style: 'spin', t: time });
    }
  });
  view.focus.set(0, 0.9, 0);
  view.gl.setAnimationLoop(() => view.render(scene));
}
