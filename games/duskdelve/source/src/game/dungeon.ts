import { Rng } from '../engine/rng';
import { isBossFloor } from './content';

export const T_VOID = 0;
export const T_FLOOR = 1;
export const T_WALL = 2;
/** Floor with something solid on it: a pillar, a rock, a shop table. */
export const T_PROP = 3;
export const T_CRATE = 4;

export type RoomType = 'start' | 'fight' | 'elite' | 'treasure' | 'shop' | 'trial' | 'shrine' | 'exit' | 'boss';

export interface Gate {
  x: number;
  z: number;
  /** True when the opening runs along x (the corridor leaves along z). */
  alongX: boolean;
}
export interface Room {
  id: number;
  gx: number;
  gz: number;
  x: number;
  z: number;
  /** Half sizes: floor covers x-hw .. x+hw. */
  hw: number;
  hh: number;
  type: RoomType;
  links: number[];
  gates: Gate[];
  state: 'idle' | 'active' | 'clear';
  seen: boolean;
}
export interface Corridor {
  a: number;
  b: number;
}
export interface Prop {
  kind: number;
  x: number;
  z: number;
  rot: number;
}

export const CELL = 24;
const GRID = 5;
export const SIZE = CELL * GRID;

export class Dungeon {
  readonly tiles = new Uint8Array(SIZE * SIZE);
  readonly rooms: Room[] = [];
  readonly corridors: Corridor[] = [];
  readonly props: Prop[] = [];
  readonly crates: { x: number; z: number }[] = [];
  readonly torches: { x: number; z: number; alongX: boolean }[] = [];
  private readonly shut = new Set<number>();

  constructor(
    readonly depth: number,
    readonly seed: number,
  ) {
    const rng = new Rng(seed);
    this.layout(rng);
    this.carve();
    this.decorate(rng);
  }

  at(x: number, z: number): number {
    return x < 0 || z < 0 || x >= SIZE || z >= SIZE ? T_VOID : this.tiles[x + z * SIZE];
  }
  put(x: number, z: number, t: number) {
    this.tiles[x + z * SIZE] = t;
  }
  setGate(g: Gate, closed: boolean) {
    for (let i = -1; i <= 1; i++) {
      const k = g.alongX ? g.x + i + g.z * SIZE : g.x + (g.z + i) * SIZE;
      if (closed) this.shut.add(k);
      else this.shut.delete(k);
    }
  }
  /** Blocks walking. Flyers cross props but not walls. */
  solid(x: number, z: number, fly = false): boolean {
    const tx = Math.round(x);
    const tz = Math.round(z);
    const t = this.at(tx, tz);
    if (t === T_VOID || t === T_WALL) return true;
    if (!fly && t !== T_FLOOR) return true;
    return this.shut.has(tx + tz * SIZE);
  }
  /** Move a circle, sliding along whatever it touches. */
  slide(p: { x: number; z: number }, dx: number, dz: number, r: number, fly = false): boolean {
    let hit = false;
    const free = (x: number, z: number) =>
      !this.solid(x - r, z - r, fly) && !this.solid(x + r, z - r, fly) && !this.solid(x - r, z + r, fly) && !this.solid(x + r, z + r, fly);
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / 0.3));
    for (let i = 0; i < steps; i++) {
      if (free(p.x + dx / steps, p.z)) p.x += dx / steps;
      else hit = true;
      if (free(p.x, p.z + dz / steps)) p.z += dz / steps;
      else hit = true;
    }
    return hit;
  }
  sees(x0: number, z0: number, x1: number, z1: number): boolean {
    const d = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.ceil(d / 0.4);
    for (let i = 1; i < n; i++) if (this.solid(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n)) return false;
    return true;
  }
  roomAt(x: number, z: number, inset = 0): Room | undefined {
    return this.rooms.find((r) => Math.abs(x - r.x) <= r.hw + 0.5 - inset && Math.abs(z - r.z) <= r.hh + 0.5 - inset);
  }

  private layout(rng: Rng) {
    const used = new Map<string, Room>();
    const boss = isBossFloor(this.depth);
    const add = (gx: number, gz: number, type: RoomType): Room => {
      const big = type === 'boss';
      const small = type === 'start' || type === 'shop' || type === 'treasure' || type === 'shrine';
      const half = () => (big ? 9 : small ? rng.int(4, 5) : rng.int(6, 8));
      const r: Room = {
        id: this.rooms.length,
        gx,
        gz,
        x: gx * CELL + CELL / 2,
        z: gz * CELL + CELL / 2,
        hw: half(),
        hh: half(),
        type,
        links: [],
        gates: [],
        state: small || type === 'trial' ? 'clear' : 'idle',
        seen: type === 'start',
      };
      this.rooms.push(r);
      used.set(`${gx},${gz}`, r);
      return r;
    };
    const join = (a: Room, b: Room) => {
      a.links.push(b.id);
      b.links.push(a.id);
      this.corridors.push({ a: a.id, b: b.id });
    };
    const spots = (r: Room) =>
      [[1, 0], [-1, 0], [0, 1], [0, -1]]
        .map(([dx, dz]) => [r.gx + dx, r.gz + dz])
        .filter(([x, z]) => x >= 0 && z >= 0 && x < GRID && z < GRID && !used.has(`${x},${z}`));

    // A trial by fire, or somewhere to ask for help: always help before a boss.
    const extra: RoomType = this.depth === 1 || boss ? 'shrine' : this.depth === 2 || rng.chance(0.6) ? 'trial' : 'shrine';
    // The spine: start, some fights, then the way down.
    const length = boss ? 5 : 5 + (this.depth > 3 ? 1 : 0);
    for (let attempt = 0; ; attempt++) {
      this.rooms.length = this.corridors.length = 0;
      used.clear();
      let cur = add(rng.int(1, GRID - 2), rng.int(1, GRID - 2), 'start');
      for (let i = 1; i < length; i++) {
        const free = spots(cur);
        if (!free.length) break;
        const [x, z] = rng.pick(free);
        const last = i === length - 1;
        const next = add(x, z, last ? (boss ? 'boss' : 'exit') : i === length - 2 && !boss ? 'elite' : 'fight');
        join(cur, next);
        cur = next;
      }
      if (this.rooms.length < length) continue;
      const spine = this.rooms.slice(1, -1);
      let ok = true;
      for (const type of rng.shuffle<RoomType>(['treasure', 'shop', extra])) {
        const hosts = spine.filter((r) => spots(r).length);
        if (!hosts.length) {
          ok = false;
          break;
        }
        const host = rng.pick(hosts);
        const [x, z] = rng.pick(spots(host));
        join(host, add(x, z, type));
      }
      if (ok || attempt > 60) break;
    }
  }

  private carve() {
    const floor = (x0: number, z0: number, x1: number, z1: number) => {
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.put(x, z, T_FLOOR);
    };
    for (const r of this.rooms) floor(r.x - r.hw, r.z - r.hh, r.x + r.hw, r.z + r.hh);
    for (const c of this.corridors) {
      let a = this.rooms[c.a];
      let b = this.rooms[c.b];
      if (a.x > b.x || a.z > b.z) [a, b] = [b, a];
      if (a.z === b.z) {
        floor(a.x + a.hw + 1, a.z - 1, b.x - b.hw - 1, a.z + 1);
        a.gates.push({ x: a.x + a.hw + 1, z: a.z, alongX: false });
        b.gates.push({ x: b.x - b.hw - 1, z: b.z, alongX: false });
      } else {
        floor(a.x - 1, a.z + a.hh + 1, a.x + 1, b.z - b.hh - 1);
        a.gates.push({ x: a.x, z: a.z + a.hh + 1, alongX: true });
        b.gates.push({ x: b.x, z: b.z - b.hh - 1, alongX: true });
      }
    }
    for (let z = 1; z < SIZE - 1; z++)
      for (let x = 1; x < SIZE - 1; x++) {
        if (this.at(x, z) !== T_VOID) continue;
        let near = false;
        for (let dz = -1; dz <= 1 && !near; dz++) for (let dx = -1; dx <= 1; dx++) if (this.at(x + dx, z + dz) === T_FLOOR) near = true;
        if (near) this.put(x, z, T_WALL);
      }
  }

  private decorate(rng: Rng) {
    for (const r of this.rooms) {
      // Torches on the two walls the camera can see.
      for (let x = r.x - r.hw + 2; x <= r.x + r.hw - 2; x += 4)
        if (this.at(x, r.z - r.hh - 1) === T_WALL && Math.abs(x - r.x) > 1) this.torches.push({ x, z: r.z - r.hh - 1, alongX: true });
      for (let z = r.z - r.hh + 2; z <= r.z + r.hh - 2; z += 4)
        if (this.at(r.x - r.hw - 1, z) === T_WALL && Math.abs(z - r.z) > 1) this.torches.push({ x: r.x - r.hw - 1, z, alongX: false });

      const fight = r.type === 'fight' || r.type === 'elite' || r.type === 'exit' || r.type === 'trial';
      // Keep the cross between the doors open so every room stays walkable.
      const open = (x: number, z: number) =>
        this.at(x, z) === T_FLOOR && Math.abs(x - r.x) > 2 && Math.abs(z - r.z) > 2 && Math.abs(x - r.x) < r.hw && Math.abs(z - r.z) < r.hh;
      if (fight) {
        const ox = rng.int(3, r.hw - 2);
        const oz = rng.int(3, r.hh - 2);
        if (rng.chance(0.75))
          for (const sx of [-1, 1])
            for (const sz of [-1, 1])
              if (open(r.x + ox * sx, r.z + oz * sz)) {
                this.put(r.x + ox * sx, r.z + oz * sz, T_PROP);
                this.props.push({ kind: 0, x: r.x + ox * sx, z: r.z + oz * sz, rot: rng.int(0, 3) });
              }
        for (let i = rng.int(2, 4); i > 0; i--) {
          const x = r.x + rng.pick([-1, 1]) * rng.int(3, r.hw - 1);
          const z = r.z + rng.pick([-1, 1]) * rng.int(3, r.hh - 1);
          for (const [dx, dz] of [[0, 0], [1, 0], [0, 1]])
            if (rng.chance(0.75) && open(x + dx, z + dz)) {
              this.put(x + dx, z + dz, T_CRATE);
              this.crates.push({ x: x + dx, z: z + dz });
            }
        }
      }
      // Small clutter you can walk through, mostly along the edges.
      const n = Math.round((r.hw * r.hh) / 3.2);
      for (let i = 0; i < n; i++) {
        const edge = rng.chance(0.65);
        const x = edge && rng.chance(0.5) ? r.x + rng.pick([-1, 1]) * r.hw : rng.int(r.x - r.hw, r.x + r.hw);
        const z = edge ? r.z + rng.pick([-1, 1]) * r.hh : rng.int(r.z - r.hh, r.z + r.hh);
        if (this.at(x, z) === T_FLOOR) this.props.push({ kind: rng.int(1, 3), x: x + rng.range(-0.3, 0.3), z: z + rng.range(-0.3, 0.3), rot: rng.range(0, 6.28) });
      }
    }
  }
}
