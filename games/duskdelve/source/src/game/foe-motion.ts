import type * as THREE from 'three';
import type { FoeId, Rig } from './models';

/**
 * How each enemy says "now": a wind-up you can read from its body alone, a
 * follow-through, and a way to die. Like the rest of the game, all by formula.
 */
export type Move = 'hit' | 'dash' | 'cast' | 'spit' | 'slam' | 'sweep' | 'pull' | 'rage' | 'beam';
interface Beat {
  /** 0..1 as the attack builds, already eased, with a shiver at the end. */
  w: number;
  /** 1..0 as the attack lands and settles; 1 throughout a charge. */
  a: number;
  shiver: number;
  t: number;
  move: Move;
}

const { sin, min, max, PI } = Math;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

const squash = (r: Rig, y: number) => {
  const side = 1 / Math.sqrt(y);
  r.body.scale.set(side, y, side);
};
const arms = (r: Rig, right: number, left: number, out = 0) => {
  r.armR?.rotation.set(right, 0, -out);
  r.armL?.rotation.set(left, 0, out);
};

const MOVES: Record<FoeId, (r: Rig, b: Beat) => void> = {
  // Crouches with its rump up, then throws itself at you mouth first.
  sproutling: (r, { w, a, shiver }) => {
    squash(r, 1 - w * 0.34 + a * 0.22);
    r.body.rotation.x = -w * 0.3 + a * 0.6;
    r.body.position.z = -w * 0.18 + a * 0.4 + shiver;
    r.body.position.y = a * 0.2;
  },
  // Swells up like a bellows, then spits the lot out.
  spitcap: (r, { w, a, shiver }) => {
    const s = 1 + w * 0.28 - a * 0.22;
    r.body.scale.set(s + shiver, 1 + w * 0.16 - a * 0.26, s - shiver);
    r.body.rotation.x = -w * 0.38 + a * 0.4;
  },
  // Nose down, back legs scraping; the claws do the rest.
  burrower: (r, { w, a, shiver, t }) => {
    r.body.rotation.x = w * 0.3 - a * 0.1;
    r.body.position.z = -w * 0.28;
    r.body.position.y = -w * 0.04 + a * 0.05;
    r.body.rotation.z = shiver * 2;
    if (w) r.legs.forEach((l, i) => (l.rotation.x = i % 2 ? sin(t * 34) * 0.9 : 0.3));
    if (a) r.legs.forEach((l, i) => (l.rotation.x = sin(t * 38 + i * PI) * 1.1));
  },
  // Lifts a live coal over its head with both hands, then lobs it.
  cinderling: (r, { w, a, shiver }) => {
    arms(r, -w * 2.9 - a * 1.2, -w * 2.9 - a * 1.2, -0.25 * w);
    r.body.rotation.x = -w * 0.28 + a * 0.45;
    r.body.position.y = w * 0.1 + shiver;
    if (r.head) r.head.rotation.x = -w * 0.35 + a * 0.3;
  },
  // Rears up on open wings, then folds them and drops.
  coalwing: (r, { w, a, shiver }) => {
    r.body.position.y = w * 0.55 - a * 0.35;
    r.body.rotation.x = -w * 0.75 + a * 0.55;
    if (w || a) {
      r.armL?.rotation.set(0, a * 0.9, lerp(0, 0.95, w) + shiver * 4);
      r.armR?.rotation.set(0, -a * 0.9, -lerp(0, 0.95, w) - shiver * 4);
    }
  },
  // The shell swells and rattles until something has to give.
  magmaback: (r, { w, a, shiver }) => {
    const s = 1 + w * 0.2 - a * 0.14;
    r.body.scale.set(s, 1 + w * 0.26 - a * 0.24, s);
    r.body.rotation.z = shiver * 3;
    r.body.position.y = -a * 0.06;
    r.legs.forEach((l) => (l.rotation.x = 0));
  },
  // Sword right back over the skull, shield forward.
  rattler: (r, { w, a, shiver }) => {
    r.armR?.rotation.set(-w * 3 - a * 0.7, 0, w * 0.3);
    r.armL?.rotation.set(-w * 1.1 - a * 0.3, w * 0.4, 0.1);
    r.weapon?.rotation.set(0.95 - w * 1.2 + a * 0.9, 0, 0.25);
    r.body.rotation.set(-w * 0.2 + a * 0.45, w * 0.45 - a * 0.5, 0);
    r.body.position.z = a * 0.2;
    if (r.head) r.head.rotation.z = shiver * 3;
  },
  // Spins the cold up around itself, small and tight, then lets go.
  rimewisp: (r, { w, a, t }) => {
    r.body.rotation.y = w * w * sin(t * 6) * 0.4 + w * w * w * PI * 4;
    const s = 1 - w * 0.2 + a * 0.3;
    r.body.scale.set(s, 1 + w * 0.22 - a * 0.2, s);
    r.body.position.y = w * 0.3;
  },
  // Mace up, one boot stamping; then the whole wall of him comes.
  tombguard: (r, { w, a, shiver, t }) => {
    r.armR?.rotation.set(-w * 2.6 - a * 1.4, 0, w * 0.25);
    r.armL?.rotation.set(-w * 0.5 - a * 1.2, 0, 0.1 + w * 0.3);
    r.weapon?.rotation.set(0.95 - w * 0.9 + a * 0.6, 0, 0.25);
    r.body.rotation.set(-w * 0.18 + a * 0.32, 0, shiver);
    if (w && r.legs[0]) r.legs[0].rotation.x = -max(0, sin(t * 16)) * 0.9;
  },
  // Pulls its head in, rocks back on its foot, and is a wheel.
  dewshell: (r, { w, a, shiver, t }) => {
    r.head?.scale.setScalar(1 - 0.9 * max(w, a));
    r.body.rotation.x = -w * 0.35;
    r.body.position.y = w * 0.12;
    r.body.rotation.z = shiver * 4;
    if (a > 0.99) {
      // Turns about the middle of the shell, not about its foot.
      const c = 0.6;
      const spin = t * 15;
      r.body.rotation.x = spin;
      r.body.position.y = c - c * Math.cos(spin) + Math.abs(sin(t * 11)) * 0.12;
      r.body.position.z = -c * sin(spin);
    }
  },
  // Lid up, arm back, and out comes a coal.
  kilnkin: (r, { w, a, shiver }) => {
    arms(r, -w * 3 - a * 0.5, -w * 0.6 + a * 0.6, 0.2);
    r.weapon?.scale.setScalar(a > 0.1 ? 0.01 : 1 + w * 0.5);
    r.body.rotation.x = -w * 0.3 + a * 0.45;
    squash(r, 1 - w * 0.08 + a * 0.06 + shiver);
    if (r.head) r.head.rotation.x = -w * 0.6;
  },
  // Lifts the staff high, then swings the bell down hard.
  gravebell: (r, { w, a, shiver }) => {
    r.armR?.rotation.set(-w * 2.3 - a * 1.1, 0, w * 0.15);
    r.armL?.rotation.set(-w * 1.6, 0, 0.6 * w + 0.2);
    r.weapon?.rotation.set(0.95 + w * 1.1 + a * 0.2 + shiver * 6, 0, 0.1);
    r.body.position.y = w * 0.12 - a * 0.05;
    r.body.rotation.x = -w * 0.15 + a * 0.35;
  },
  rootjaw: (r, { w, a, shiver, move, t }) => {
    if (move === 'spit') {
      squash(r, 1 + w * 0.14 - a * 0.14);
      r.body.rotation.x = -w * 0.3 + a * 0.25;
    } else if (move === 'cast' || move === 'rage') {
      // Drums on the ground with alternate roots.
      r.body.rotation.z = sin(t * 14) * 0.09 * w;
      r.body.position.y = Math.abs(sin(t * 14)) * 0.16 * w;
      r.legs.forEach((l, i) => (l.rotation.x = max(0, sin(t * 14 + (i % 2) * PI)) * -0.9 * w));
    } else {
      r.body.rotation.x = -w * 0.32 + a * 0.2;
      r.body.position.z = -w * 0.25 + shiver;
      r.legs.forEach((l, i) => (l.rotation.x = a ? sin(t * 30 + i * 2) * 0.9 : -w * 0.5));
    }
  },
  forgemaw: (r, { w, a, shiver, move, t }) => {
    if (move === 'sweep') {
      // Chest open, arms wide: the furnace door is the whole point.
      arms(r, -0.4 * w, -0.4 * w, 1.1 * w + 0.7 * a);
      r.body.rotation.x = -w * 0.22;
      r.body.scale.set(1 + shiver, 1, 1 + w * 0.08);
    } else if (move === 'pull' || move === 'rage') {
      const puff = sin(t * 9) * w;
      r.body.scale.set(1 + puff * 0.06, 1 - puff * 0.05, 1 + puff * 0.06);
      arms(r, -1.2 * w, -1.2 * w, 0.5 * w);
      if (r.head) r.head.rotation.x = -0.4 * w;
    } else if (move === 'dash') {
      arms(r, 0.7 * (w + a), 0.7 * (w + a), 0.3);
      r.body.rotation.x = w * 0.25 + a * 0.35;
    } else {
      r.armR?.rotation.set(-w * 3 - a * 0.5, 0, 0.2 * w);
      r.armL?.rotation.set(-w * 0.8 + a * 0.4, 0, 0.3);
      r.body.rotation.set(-w * 0.2 + a * 0.4, -w * 0.3 + a * 0.2, shiver);
    }
  },
  palelight: (r, { w, a, shiver, move, t }) => {
    if (move === 'beam') {
      r.armR?.rotation.set(-1.4 * (w + a), 0, -0.5);
      r.armL?.rotation.set(-1.4 * (w + a), 0, 0.5);
      r.body.position.y += 0.35 * (w + a);
      r.body.rotation.y = shiver;
    } else {
      r.armR?.rotation.set(0, 0, -lerp(0, 2.4, w) + a * 0.6);
      r.armL?.rotation.set(0, 0, lerp(0, 2.4, w) - a * 0.6);
      r.body.position.y += w * 0.4 - a * 0.25;
      const s = 1 + sin(t * 26) * 0.03 * w;
      r.body.scale.set(s, 1, s);
    }
  },
};

/** Lays an enemy's own attack over the walk that `animate` just posed. */
export function foeMove(id: FoeId, r: Rig, wind: number, act: number, t: number, move: Move) {
  if (r.kind !== 'biped') r.head?.rotation.set(0, 0, 0);
  r.head?.scale.setScalar(1);
  r.weapon?.scale.setScalar(1);
  if (wind < 0 && act <= 0) return;
  const k = max(0, wind);
  MOVES[id](r, { w: wind < 0 ? 0 : 1 - (1 - min(1, k * 1.7)) ** 3, a: act > 0 ? act * act * (3 - 2 * act) : 0, shiver: k > 0.55 ? sin(t * 70) * 0.03 * k : 0, t, move });
}

// ------------------------------------------------------------------ dying

export const DEATH_TIME: Partial<Record<FoeId, number>> = { magmaback: 0.6, dewshell: 0.7, kilnkin: 0.8, gravebell: 0.9, tombguard: 0.85, rattler: 0.75, rootjaw: 2, forgemaw: 2.1, palelight: 2.2 };

type Home = (o: THREE.Object3D) => THREE.Vector3;
/** A piece comes off: up and out along (x, z), then lies where it lands. */
function fly(o: THREE.Object3D | undefined, home: Home, k: number, x: number, z: number, up: number, floor: number, spin: number) {
  if (!o) return;
  const h = home(o);
  const land = (up + Math.sqrt(up * up + 4 * 9 * max(0, h.y - floor))) / 18;
  const s = min(k, land);
  o.position.set(h.x + x * s, h.y + up * s - 9 * s * s, h.z + z * s);
  o.rotation.x += (s < land ? spin : 0) * 0.1;
  o.rotation.z += (s < land ? spin : 0) * 0.06;
}
const toss = (r: Rig, home: Home, s: number) => {
  fly(r.head, home, s, 0.5, 0.9, 2.6, 0.05, 1.4);
  fly(r.armL, home, s, 1.6, 0.3, 1.4, 0.35, 1);
  fly(r.armR, home, s, -1.6, 0.2, 1.8, 0.35, -1);
};

const DEATHS: Record<FoeId, (r: Rig, k: number, s: number, home: Home, t: number) => void> = {
  // Popped off its feet, one somersault, flat on its back.
  sproutling: (r, k, s) => {
    r.body.position.y = max(0, 3.2 * s - 9 * s * s) + 0.25 * min(1, k * 3);
    r.body.rotation.x = -min(1, k * 1.8) * PI;
    r.body.position.z = -0.4 * k;
  },
  // Lets all its air out.
  spitcap: (r, k, _s, _h, t) => {
    const y = max(0.12, 1 - k * 1.5);
    r.body.scale.set(1 + (1 - y) * 0.55, y, 1 + (1 - y) * 0.55);
    r.body.rotation.z = sin(t * 40) * 0.12 * (1 - k);
  },
  burrower: (r, k) => {
    r.body.rotation.z = min(1, k * 2.2) * PI;
    r.body.position.y = sin(min(1, k * 2.2) * PI) * 0.5 + 0.55 * min(1, k * 2.2);
    r.legs.forEach((l) => (l.visible = k < 0.12));
  },
  // Burns down from the top until only the boots are left.
  cinderling: (r, k) => {
    const y = max(0.08, 1 - k * 1.25);
    r.body.scale.set(1 + k * 0.25, y, 1 + k * 0.25);
    r.mat.color.setScalar(1 - k * 0.85);
  },
  coalwing: (r, k, s) => {
    r.body.position.y = -min(0.62, 4 * s * s);
    r.body.rotation.set(k * 1.2, k * 9, 0.6);
    r.armL?.rotation.set(0, 0.8, 1.1);
    r.armR?.rotation.set(0, -0.8, -1.1);
  },
  // Holds it in for one long moment.
  magmaback: (r, k, _s, _h, t) => {
    const e = 1 + k * 0.42 + sin(t * 55) * 0.04 * k;
    r.body.scale.set(e, e, e);
    r.mat.emissive.setRGB(k * 0.5, k * 0.16, 0);
  },
  // Stands a moment as if nothing happened, then is a heap of bones.
  rattler: (r, k, s, home) => {
    const late = max(0, s - 0.12);
    toss(r, home, late);
    r.body.children[0].position.y = home(r.body.children[0]).y - min(0.42, late * late * 6);
    r.body.children[0].rotation.x = min(1.2, late * 4);
    r.legs.forEach((l, i) => (l.rotation.z = min(1.5, late * 5) * (i ? 1 : -1)));
    for (const c of r.cloth) c.chain[0].visible = k < 0.3;
  },
  // Freezes right through; the burst at the end does the rest.
  rimewisp: (r, k, s, _h, t) => {
    r.mat.emissive.setRGB(k * 0.5, k * 0.62, k * 0.7);
    r.body.position.y = -min(0.6, 5 * max(0, s - 0.15) ** 2);
    r.body.rotation.z = k < 0.4 ? sin(t * 60) * 0.06 : 0.3;
  },
  // To his knees, then the empty helmet rolls off.
  tombguard: (r, _k, s, home) => {
    const kneel = min(1, s * 4);
    r.body.position.y = -0.3 * kneel;
    r.body.rotation.x = 0.28 * kneel;
    r.legs.forEach((l) => (l.rotation.x = 1.3 * kneel));
    r.armR?.rotation.set(-0.3 - 0.6 * kneel, 0, -0.3);
    fly(r.head, home, max(0, s - 0.28), 0.4, 1.9, 1.6, -0.1, 1.5);
  },
  // The shell tips over and rocks; nobody comes out.
  dewshell: (r, k, s) => {
    r.head?.scale.setScalar(max(0.05, 1 - k * 5));
    const over = min(1, s * 4);
    r.body.rotation.z = over * 2.6 + sin(s * 16) * 0.35 * (1 - k);
    r.body.position.y = over * 0.95;
  },
  // Cracks, and the fire falls out of it.
  kilnkin: (r, k, s, home, t) => {
    toss(r, home, max(0, s - 0.15));
    r.body.children[0].scale.set(1 + k * 0.3, max(0.25, 1 - max(0, k - 0.2) * 1.4), 1 + k * 0.3);
    r.mat.emissive.setRGB((1 - k) * 0.4 * (sin(t * 40) > 0 ? 1 : 0.5), 0.05, 0);
  },
  // The robe empties from the top down.
  gravebell: (r, k, s, home) => {
    const y = max(0.1, 1 - k * 1.15);
    r.body.children[0].scale.set(1 + (1 - y) * 0.4, y, 1 + (1 - y) * 0.4);
    toss(r, home, s);
    for (const c of r.cloth) c.chain[0].visible = k < 0.25;
  },
  // Every root lets go at once and the ground takes it back.
  rootjaw: (r, k, _s, _h, t) => {
    r.body.rotation.z = sin(t * 34) * 0.07 * (1 - k);
    r.body.rotation.x = -min(0.5, k * 1.4);
    r.body.position.y = -max(0, k - 0.45) * 2.6;
    r.legs.forEach((l, i) => ((l.rotation.z = min(1.2, k * 3) * (i < 3 ? 1 : -1)), (l.position.y -= k > 0.45 ? 0.012 : 0)));
    r.mat.color.setRGB(1 - k * 0.5, 1 - k * 0.6, 1 - k * 0.6);
  },
  // The pressure has nowhere to go: arms first, then the head, then the rest.
  forgemaw: (r, k, s, home, t) => {
    const e = 1 + k * 0.14 + sin(t * 48) * 0.025;
    r.body.children[0].scale.set(e, e, e);
    fly(r.armL, home, max(0, s - 0.35), 2.2, 0.4, 2.2, 0.5, 1.2);
    fly(r.armR, home, max(0, s - 0.75), -2.2, 0.4, 2.2, 0.5, -1.2);
    fly(r.head, home, max(0, s - 1.15), 0.3, 1.4, 3.4, 0.2, 1);
    r.mat.emissive.setRGB(k * 0.55, k * 0.15, 0);
  },
  // The flame gutters, the hands fall, and it is only a lantern.
  palelight: (r, k, s, home, t) => {
    const dark = k < 0.5 ? (sin(t * 30) > 0.2 - k * 2 ? 1 : 0.35) : 0.3;
    r.mat.color.setScalar(dark);
    fly(r.armL, home, max(0, s - 0.3), 0.6, 0.4, 0, 0.35, 0.6);
    fly(r.armR, home, max(0, s - 0.45), -0.6, 0.4, 0, 0.35, -0.6);
    const drop = max(0, s - 0.9);
    r.body.children[0].position.y = home(r.body.children[0]).y - min(0.42, drop * drop * 6);
    r.body.rotation.z = min(0.35, drop * 1.2);
  },
};

const homes = new WeakMap<THREE.Object3D, THREE.Vector3>();
const home: Home = (o) => {
  let h = homes.get(o);
  if (!h) homes.set(o, (h = o.position.clone()));
  return h;
};
/** `s` seconds since the last hit, out of `len`. */
export function foeDeath(id: FoeId, r: Rig, s: number, len: number, t: number) {
  DEATHS[id](r, min(1, s / len), s, home, t);
}
