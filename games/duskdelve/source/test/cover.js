// Dev-only: the picture for the Thira Games page, all four heroes in front of a boss.
//   (await import('/test/cover.js')).cover()  at 960x600, then take a screenshot
import * as THREE from 'three';
import { bossScene } from '/test/scene.js';
import { heroRig } from '/src/game/heroes.ts';
import { animate } from '/src/game/models.ts';

const CAST = [
  // hero, weapon, along the screen, towards the viewer, turn, moment of the swing
  ['warden', 'maul', -3.5, 2.4, 0.5, 'slam', 0.3],
  ['thornshot', 'bow', -1.25, 3.5, 0.15, 'shoot', 0.5],
  ['emberwright', 'staff', 1.25, 3.5, -0.15, 'cast', 0.45],
  ['cogwright', 'wrench', 3.5, 2.4, -0.5, 'swing', 0.2],
];

export function cover({ depth = 6, secs = 0.6, zoom = 0.72, up = 1.9 } = {}) {
  const { world: w, view, ui } = window.game;
  bossScene({ depth, secs });
  ui.root.style.display = 'none';
  w.fx.clear();
  w.rig.root.visible = false;
  const b = w.boss;
  b.rig.root.rotation.y = Math.PI / 4;
  for (const [id, kind, side, near, turn, style, k] of CAST) {
    const rig = heroRig(id, { kind, gem: 0xffae3a });
    const [x, z] = [b.x + (side + near) * Math.SQRT1_2, b.z + (near - side) * Math.SQRT1_2];
    rig.root.position.set(x, 0, z);
    rig.root.rotation.y = Math.PI / 4 + turn;
    for (let i = 0; i < 12; i++) animate(rig, { t: 1 + i / 30, run: 0, attack: k, style, roll: -1 });
    w.scene.add(rig.root);
  }
  const l = new THREE.PointLight(0xffd9a0, 30, 12, 1.4);
  l.position.set(b.x + 5, 4, b.z + 5);
  w.scene.add(l);
  view.shake = 0;
  view.flash.set(0, 0, 0, 0);
  view.unit *= zoom;
  const c = view.camera;
  for (const k of ['left', 'right', 'top', 'bottom']) c[k] *= zoom;
  c.updateProjectionMatrix();
  view.focus.set(b.x + up, 0.8, b.z + up);
  view.gl.setAnimationLoop(() => view.render(w.scene));
}
