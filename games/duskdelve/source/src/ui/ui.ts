import './style.css';
import { audio } from '../engine/audio';
import { biomeAt, FINAL_DEPTH, FOES, HEROES, HERO_IDS, MAX_RANK, TALENTS, TALENT_IDS, xpForLevel, type TalentId } from '../game/content';
import { CELL } from '../game/dungeon';
import { isJunk, itemScore, itemValue, RARITIES, SLOTS, STATS, UNIQUES, type Item, type Slot, type Stat } from '../game/items';
import type { HeroId } from '../game/heroes';
import { kindsOf, WEAPONS } from '../game/weapons';
import { canLearn, pathPoints, PATHS, type NodeId } from '../game/paths';
import { BAG_SIZE, resetHero, respec, startFloors, type HeroSave, type Save } from '../game/save';
import { deriveStats } from '../game/stats';
import type { World } from '../game/world';
import { icon } from './icons';

export interface UiActions {
  play(depth: number): void;
  select(id: HeroId): void;
  camp(): void;
  resume(): void;
  save(): void;
  gearChanged(): void;
}

const SKILL_ICONS: Record<HeroId, [string, string]> = {
  warden: ['quake', 'spin'],
  thornshot: ['fan', 'bramble'],
  emberwright: ['ring', 'meteor'],
  cogwright: ['soldier', 'jack'],
};
const heldBy = (h: HeroSave) => WEAPONS[h.equip.weapon?.kind ?? kindsOf(h.id)[0]];
const itemIcon = (it: Item) => icon(it.kind ? WEAPONS[it.kind].icon : it.slot);
const SLOT_NAME: Record<Slot, string> = { weapon: 'Weapon', helm: 'Head', armor: 'Body', charm: 'Charm' };

type Refs = Record<string, HTMLElement>;

export class Ui {
  /** Name of the open panel; the game is paused while there is one. */
  panel: 'camp' | 'talents' | 'paths' | 'bag' | 'pause' | 'dead' | 'win' | null = null;
  readonly root = document.getElementById('ui')!;
  private r: Refs = {};
  private last: Record<string, string | number> = {};
  private picked: { item: Item; from: 'bag' | 'equip' } | null = null;
  private nums: { el: HTMLElement; x: number; y: number; z: number; t: number }[] = [];
  private map: CanvasRenderingContext2D;
  private mapT = 0;

  constructor(
    private save: Save,
    private act: UiActions,
  ) {
    const sk = (a: string, key: string) =>
      `<button class="sk" data-action="${a}" data-r="${a}" tabindex="-1" aria-label="${a}"><span></span><i class="cd"></i><kbd>${key}</kbd><b></b></button>`;
    this.root.innerHTML = `
      <div class="zone" data-r="zone"></div>
      <div class="nums" data-r="nums"></div>
      <div class="stick hud" data-r="stick"><i data-r="knob"></i></div>
      <div class="bars hud"><div class="lvl box" data-r="lvl"></div><div class="stack">
        <div class="bar"><i class="lag" data-r="lag"></i><i class="hp" data-r="hp"></i><span data-r="hpt"></span></div>
        <div class="bar"><i class="mp" data-r="mp"></i><span data-r="mpt"></span></div>
        <div class="bar thin xp"><i data-r="xp"></i></div>
        <div class="gold">${icon('coin')}<span data-r="gold"></span></div></div></div>
      <div class="corner hud"><div class="map box"><canvas data-r="map" width="126" height="96"></canvas><span data-r="floor"></span></div>
        <div class="side"><button class="btn sq" data-r="pauseBtn" aria-label="Pause">${icon('pause')}</button><button class="btn sq" data-r="bagBtn" aria-label="Bag">${icon('bag')}</button><button class="btn sq" data-r="pathBtn" aria-label="Path skills">${icon('star')}<b class="dot" data-r="pathDot" hidden></b></button></div></div>
      <div class="boss hud" data-r="boss" hidden><span data-r="bossName"></span><div class="bar"><i class="hp" data-r="bossHp"></i></div></div>
      <div class="skills hud">${sk('attack', 'LMB')}${sk('skill1', 'Q')}${sk('skill2', 'E')}${sk('dodge', 'Spc')}${sk('potion', 'R')}</div>
      <button class="prompt box hud" data-r="prompt" hidden tabindex="-1"></button>
      <div class="tip box" data-r="tip" hidden role="status"></div>
      <div class="banner" data-r="banner"></div>
      <div class="toasts" data-r="toasts" aria-live="polite"></div>
      <div data-r="layer" style="inset:0"></div>`;
    this.root.querySelectorAll<HTMLElement>('[data-r]').forEach((e) => (this.r[e.dataset.r!] = e));
    this.map = (this.r.map as HTMLCanvasElement).getContext('2d')!;
    this.r.pauseBtn.onclick = () => this.openPause();
    this.r.bagBtn.onclick = () => this.openBag();
    this.r.pathBtn.onclick = () => this.openPaths();
    this.root.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('button:not(.sk)')) audio.play('click');
    });
  }

  get touchParts() {
    return { zone: this.r.zone, stick: this.r.stick, knob: this.r.knob, buttons: this.root.querySelectorAll<HTMLElement>('.sk'), prompt: this.r.prompt };
  }
  get tip() {
    return this.r.tip;
  }
  private get hero() {
    return this.save.heroes[this.save.last];
  }

  // ------------------------------------------------------------ in-game

  hud(show: boolean) {
    this.root.querySelectorAll<HTMLElement>('.hud').forEach((e) => {
      if (e !== this.r.boss && e !== this.r.prompt) e.hidden = !show;
      else if (!show) e.hidden = true;
    });
    this.last = {};
    if (!show) {
      this.r.tip.hidden = true;
      return;
    }
    const id = this.save.last;
    this.root.style.setProperty('--hero', HEROES[id].color);
    const icons = [heldBy(this.save.heroes[id]).icon, ...SKILL_ICONS[id], 'dodge', 'potion'];
    ['attack', 'skill1', 'skill2', 'dodge', 'potion'].forEach((k, i) => (this.r[k].firstElementChild!.innerHTML = icon(icons[i])));
  }

  /** Write to the DOM only when a value really changed. */
  private put(key: string, value: string | number, fn: (v: string) => void) {
    if (this.last[key] === value) return;
    this.last[key] = value;
    fn(String(value));
  }

  update(w: World, dt: number) {
    const { r } = this;
    const h = w.hero;
    const s = w.stats;
    const sv = w.save;
    const scale = (el: HTMLElement, key: string, v: number) => this.put(key, Math.max(0, Math.min(1, v)).toFixed(3), (x) => (el.style.transform = `scaleX(${x})`));
    scale(r.hp, 'hp', h.hp / s.maxHp);
    scale(r.lag, 'lag', h.hp / s.maxHp);
    scale(r.mp, 'mp', h.mp / s.maxMp);
    scale(r.xp, 'xp', sv.xp / xpForLevel(sv.level));
    this.put('hpt', `${Math.ceil(h.hp)} / ${s.maxHp}${h.shield > 0 ? ` +${Math.ceil(h.shield)}` : ''}`, (v) => (r.hpt.textContent = v));
    this.put('mpt', `${Math.floor(h.mp)} / ${s.maxMp}`, (v) => (r.mpt.textContent = v));
    this.put('lvl', sv.level, (v) => (r.lvl.textContent = v));
    this.put('points', pathPoints(sv.level, sv.path), (v) => {
      r.pathDot.hidden = v === '0';
      r.pathDot.textContent = v;
    });
    this.put('gold', sv.gold, (v) => (r.gold.textContent = v));
    this.put('floor', `Floor ${w.depth}`, (v) => (r.floor.textContent = v));

    const skills = HEROES[sv.id].skills;
    for (const i of [0, 1] as const) {
      const el = r[`skill${i + 1}`];
      const total = skills[i].cooldown * s.cooldown;
      this.put(`cd${i}`, Math.max(0, h.cds[i] / total).toFixed(2), (v) => ((el.children[1] as HTMLElement).style.transform = `scaleY(${v})`));
      this.put(`ct${i}`, h.cds[i] > 0 ? Math.ceil(h.cds[i]) : '', (v) => (el.children[3].textContent = v));
      this.put(`cs${i}`, h.mp < skills[i].cost ? 'sk off' : h.cds[i] <= 0 ? 'sk ready' : 'sk', (v) => (el.className = v));
    }
    this.put('dcd', Math.max(0, h.rollCd / s.dodgeCd).toFixed(2), (v) => ((r.dodge.children[1] as HTMLElement).style.transform = `scaleY(${v})`));
    this.put('pot', h.potions, (v) => {
      r.potion.children[3].textContent = v;
      r.potion.classList.toggle('off', v === '0');
    });

    this.put('boss', w.boss || w.trial ? 1 : 0, (v) => (r.boss.hidden = v === '0'));
    this.put('trial', w.trial ? 1 : 0, (v) => r.boss.classList.toggle('trial', v === '1'));
    if (w.trial) {
      this.put('bossName', w.trial.t > 0 ? `Trial by fire · ${Math.ceil(w.trial.t)} s` : 'The fire is out', (v) => (r.bossName.textContent = v));
      scale(r.bossHp, 'bossHp', w.trial.t / w.trial.len);
      this.put('bossRage', 0, () => r.boss.classList.remove('rage'));
    }
    if (w.boss) {
      this.put('bossName', FOES[w.boss.id].name, (v) => (r.bossName.textContent = v));
      scale(r.bossHp, 'bossHp', w.boss.hp / w.boss.max);
      this.put('bossRage', w.boss.phase, (v) => r.boss.classList.toggle('rage', v === '2'));
    }

    const p = w.prompt;
    this.put('prompt', p ? p.text + (p.item?.id ?? '') + (p.price ?? '') : '', (v) => {
      r.prompt.hidden = !v;
      if (!p) return;
      r.prompt.innerHTML = `<div class="row"><span>${p.text}${p.price ? ` · <span style="color:var(--brass-hi)">${p.price} gold</span>` : ''}</span><span class="key">F</span></div>${p.item ? this.itemText(p.item, true) : ''}`;
    });

    this.mapT -= dt;
    if (this.mapT <= 0) {
      this.mapT = 0.12;
      this.drawMap(w);
    }
  }

  private drawMap(w: World) {
    const g = this.map;
    const { rooms, corridors } = w.dungeon;
    g.clearRect(0, 0, 126, 96);
    // Isometric like the game view, so "up" on the map is up on screen.
    const at = (x: number, z: number) => {
      const dx = (x - w.hero.x) / CELL;
      const dz = (z - w.hero.z) / CELL;
      return [63 + (dx - dz) * 25, 48 + (dx + dz) * 16];
    };
    const known = (i: number) => rooms[i].seen || rooms[i].links.some((l) => rooms[l].seen);
    g.lineWidth = 3;
    for (const c of corridors) {
      if (!rooms[c.a].seen && !rooms[c.b].seen) continue;
      g.strokeStyle = '#5b4d7a';
      g.beginPath();
      g.moveTo(...(at(rooms[c.a].x, rooms[c.a].z) as [number, number]));
      g.lineTo(...(at(rooms[c.b].x, rooms[c.b].z) as [number, number]));
      g.stroke();
    }
    const colors = { start: '#8f83ab', fight: '#8f83ab', elite: '#c56bff', treasure: '#ffc53a', shop: '#5fd068', trial: '#ff7ad0', shrine: '#6fd8ff', exit: '#ff9a4a', boss: '#ff4a5a' };
    for (const r of rooms) {
      if (!known(r.id)) continue;
      const [x, y] = at(r.x, r.z);
      const a = r.type === 'boss' ? 17 : 13;
      g.beginPath();
      g.moveTo(x, y - a * 0.7);
      g.lineTo(x + a, y);
      g.lineTo(x, y + a * 0.7);
      g.lineTo(x - a, y);
      g.closePath();
      g.globalAlpha = r.seen ? 1 : 0.4;
      g.fillStyle = colors[r.type];
      g.fill();
      g.globalAlpha = 1;
      if (r.state === 'idle') {
        g.strokeStyle = '#15101f';
        g.lineWidth = 2;
        g.stroke();
      }
    }
    g.fillStyle = '#15101f';
    g.fillRect(60, 45, 7, 7);
    g.fillStyle = '#ffffff';
    g.fillRect(61, 46, 5, 5);
  }

  number(x: number, y: number, z: number, text: string, kind: string) {
    if (this.nums.length > 45) this.nums.shift()!.el.remove();
    const el = document.createElement('div');
    el.className = `num ${kind}`;
    el.innerHTML = '<span></span>';
    el.firstElementChild!.textContent = text;
    this.r.nums.append(el);
    this.nums.push({ el, x, y, z, t: 0 });
  }
  moveNumbers(project: (x: number, y: number, z: number) => { x: number; y: number }, dt: number) {
    this.nums = this.nums.filter((n) => {
      n.t += dt;
      if (n.t > 0.7) {
        n.el.remove();
        return false;
      }
      const p = project(n.x, n.y, n.z);
      n.el.style.transform = `translate(${p.x.toFixed(0)}px,${p.y.toFixed(0)}px)`;
      return true;
    });
  }

  toast(text: string, color = '#f3ecdf') {
    const el = document.createElement('div');
    el.className = 'toast';
    el.style.color = color;
    el.textContent = text;
    this.r.toasts.append(el);
    while (this.r.toasts.children.length > 5) this.r.toasts.firstElementChild!.remove();
    setTimeout(() => el.remove(), 3000);
  }
  banner(title: string, sub: string) {
    const b = this.r.banner;
    b.innerHTML = '<h2></h2><p></p>';
    b.children[0].textContent = title;
    b.children[1].textContent = sub;
    b.classList.remove('show');
    void b.offsetWidth;
    b.classList.add('show');
  }

  // ------------------------------------------------------------ panels

  private open(name: NonNullable<Ui['panel']>, html: string) {
    this.panel = name;
    this.r.layer.innerHTML = html;
    this.r.layer.style.pointerEvents = 'none';
  }
  close() {
    this.panel = null;
    this.picked = null;
    this.r.layer.innerHTML = '';
    this.act.resume();
  }
  private on(sel: string, fn: (el: HTMLElement) => void) {
    this.r.layer.querySelectorAll<HTMLElement>(sel).forEach((el) => (el.onclick = () => fn(el)));
  }
  private focus(sel: string) {
    this.r.layer.querySelector<HTMLElement>(sel)?.focus({ preventScroll: true });
  }

  openCamp() {
    this.hud(false);
    const id = this.save.last;
    const h = this.hero;
    const def = HEROES[id];
    const icons = SKILL_ICONS[id];
    const held = heldBy(this.save.heroes[id]);
    const floors = startFloors(h);
    this.open(
      'camp',
      `<div class="camp" style="position:absolute"><a class="brand" href="../../">Thira <b>Games</b></a><div class="logo"><h1>Duskdelve</h1><p>Take the lantern. Go down.</p></div><span></span>
      <section class="pick box" style="--c:${def.color}"><div class="tabs">${HERO_IDS.map(
        (k) => `<button class="tab" data-hero="${k}" aria-pressed="${k === id}" style="--c:${HEROES[k].color}">${icon(heldBy(this.save.heroes[k]).icon)}<span>${HEROES[k].name}<small><i>${HEROES[k].title} · </i>Lv ${this.save.heroes[k].level}</small></span></button>`,
      ).join('')}</div>
      <div class="info"><div class="head"><h2>${def.name}, ${def.title}</h2><span class="dim">Deepest: floor ${h.best}</span></div><p class="dim">${def.blurb}</p>
      <div class="moves"><div>${icon(held.icon)}<span>${held.noun}: <span class="dim">${held.text}</span></span></div>${def.skills.map((s, i) => `<div>${icon(icons[i])}<span>${s.name}: <span class="dim">${s.text}</span></span></div>`).join('')}</div>
      <div class="acts"><button class="btn main" data-go>Descend</button>${floors.length > 1 ? `<select aria-label="Start floor">${floors.map((f) => `<option value="${f}" ${f === floors[floors.length - 1] ? 'selected' : ''}>Floor ${f} · ${biomeAt(f).name}</option>`).join('')}</select>` : ''}
      <button class="btn" data-paths>Skills${pathPoints(h.level, h.path) ? ` <span class="pts">${pathPoints(h.level, h.path)}</span>` : ''}</button><button class="btn" data-bag>Gear</button><button class="btn" data-set>Options</button></div></div></section></div>`,
    );
    this.on('[data-hero]', (el) => {
      this.act.select(el.dataset.hero as HeroId);
      this.openCamp();
      this.focus(`[data-hero='${this.save.last}']`);
    });
    this.on('[data-go]', () => this.act.play(Number(this.r.layer.querySelector('select')?.value ?? 1)));
    this.on('[data-bag]', () => this.openBag(true));
    this.on('[data-paths]', () => this.openPaths(true));
    this.on('[data-set]', () => this.openPause(true));
  }

  openTalents() {
    const h = this.hero;
    const left = TALENT_IDS.filter((t) => (h.talents[t] ?? 0) < MAX_RANK);
    if (!left.length) {
      h.picks = 0;
      return;
    }
    const three: TalentId[] = [];
    while (three.length < Math.min(3, left.length)) {
      const t = left[Math.floor(Math.random() * left.length)];
      if (!three.includes(t)) three.push(t);
    }
    this.open(
      'talents',
      `<div class="veil" style="position:absolute"><div class="card box" style="--w:720px"><div class="title"><h2>Choose a talent</h2><span class="dim">${h.picks > 1 ? `${h.picks} choices left` : `Level ${h.level}`}</span></div>
      <div class="talents">${three
        .map((t) => {
          const rank = (h.talents[t] ?? 0) + 1;
          return `<button class="tal" data-t="${t}">${icon(TALENTS[t].icon)}<b>${TALENTS[t].name}</b><span>${TALENTS[t].text(rank)}</span><span class="pips">${'◆'.repeat(rank)}${'◇'.repeat(MAX_RANK - rank)}</span></button>`;
        })
        .join('')}</div></div></div>`,
    );
    this.on('[data-t]', (el) => {
      const t = el.dataset.t as TalentId;
      h.talents[t] = (h.talents[t] ?? 0) + 1;
      h.picks--;
      audio.play('rare');
      this.act.gearChanged();
      if (h.picks > 0) this.openTalents();
      else this.close();
    });
  }

  openPaths(fromCamp = this.panel === 'camp') {
    const h = this.hero;
    const points = pathPoints(h.level, h.path);
    this.open(
      'paths',
      `<div class="veil" style="position:absolute"><div class="card box" style="--w:820px;--c:${HEROES[h.id].color}"><div class="title"><h2>${HEROES[h.id].name}’s paths</h2><span class="${points ? 'pts' : 'dim'}">${points ? `${points} to spend` : `Next point at level ${(Math.floor(h.level / 2) + 1) * 2}`}</span><button class="btn" data-x>Close</button></div>
      <div class="paths">${PATHS[h.id]
        .map(
          (p) => `<section><h3>${p.name}</h3><p class="dim">${p.blurb}</p>${p.nodes
            .map((x) => {
              const got = h.path.includes(x.id);
              const open = canLearn(h.id, h.path, x.id) && points > 0;
              return `<button class="node ${got ? 'got' : open ? 'open' : ''}" data-n="${x.id}" ${open ? '' : 'aria-disabled="true"'}>${icon(x.icon)}<span><b>${x.name}${got ? ' <small>Learned</small>' : ''}</b><span>${x.text}</span></span></button>`;
            })
            .join('')}</section>`,
        )
        .join('')}</div>
      <p class="dim">One point every two levels. Skills open from top to bottom${fromCamp ? '. Reset them for free under Gear' : ', and reset for free at camp'}.</p></div></div>`,
    );
    this.on('[data-x]', () => this.leave(fromCamp));
    this.on('[data-n]', (el) => {
      const id = el.dataset.n as NodeId;
      if (!canLearn(h.id, h.path, id) || pathPoints(h.level, h.path) < 1) return;
      h.path.push(id);
      audio.play('rare');
      this.act.gearChanged();
      this.openPaths(fromCamp);
      this.focus(`[data-n='${id}']`);
    });
  }

  private itemText(it: Item, compare: boolean): string {
    const tier = RARITIES[it.rarity];
    const worn = compare ? this.hero.equip[it.slot] : undefined;
    const lines: string[] = [];
    const line = (label: string, now: number, old: number, pct: boolean) => {
      const d = Math.round((now - old) * 10) / 10;
      const diff = compare && d ? ` <span class="${d > 0 ? 'pos' : 'neg'}">(${d > 0 ? '+' : ''}${d}${pct ? '%' : ''})</span>` : '';
      lines.push(`<span>${label} ${now ? `+${now}${pct ? '%' : ''}` : '–'}${diff}</span>`);
    };
    if (it.slot === 'weapon') line('Power', it.power, worn?.power ?? 0, false);
    const keys = new Set([...Object.keys(it.stats), ...Object.keys(worn?.stats ?? {})] as Stat[]);
    for (const k of keys) line(STATS[k].label, it.stats[k] ?? 0, worn?.stats[k] ?? 0, STATS[k].pct);
    return `<div><div class="name" style="color:${tier.color}">${it.name}</div><div class="dim">${tier.name} ${it.kind ? WEAPONS[it.kind].noun.toLowerCase() : SLOT_NAME[it.slot].toLowerCase()} · level ${it.level}</div>${it.kind ? `<div class="how">${WEAPONS[it.kind].text}</div>` : ''}</div><div>${lines.join('<br>')}</div>${it.unique ? `<div class="uni">${UNIQUES[it.unique]}</div>` : ''}`;
  }

  openBag(fromCamp = this.panel === 'camp') {
    const h = this.hero;
    const s = deriveStats(h);
    const sel = this.picked;
    const color = (it: Item) => `color:${RARITIES[it.rarity].color}`;
    const pct = (n: number) => `${Math.round(n * 100)}%`;
    this.open(
      'bag',
      `<div class="veil" style="position:absolute"><div class="card box" style="--w:860px"><div class="title"><h2>${HEROES[h.id].name}’s gear</h2><span class="gold">${icon('coin')}${h.gold}</span><button class="btn" data-x>Close</button></div>
      <div class="bag"><div class="slots">${SLOTS.map((k) => {
        const it = h.equip[k];
        return `<button class="slot" data-slot="${k}" aria-pressed="${!!it && sel?.item === it}" ${it ? '' : 'disabled'} style="${it ? color(it) : ''}">${it ? itemIcon(it) : icon(k)}<span>${it ? it.name : 'Empty'}<small>${SLOT_NAME[k]}</small></span></button>`;
      }).join('')}
      <div class="stats"><span class="dim">Damage</span><span>${s.damage.toFixed(1)}</span><span class="dim">Health</span><span>${s.maxHp}</span><span class="dim">Mana</span><span>${s.maxMp}</span><span class="dim">Critical</span><span>${pct(s.crit)} · x${s.critMult.toFixed(2)}</span><span class="dim">Attack speed</span><span>${pct(s.aspd)}</span><span class="dim">Armor</span><span>${s.armor}</span></div></div>
      <div style="display:grid;gap:12px;align-content:start"><div class="grid">${Array.from({ length: BAG_SIZE }, (_, i) => {
        const it = h.bag[i];
        if (!it) return '<span class="cell"></span>';
        const up = itemScore(it) > itemScore(h.equip[it.slot]);
        return `<button class="cell has" data-i="${i}" aria-pressed="${sel?.item === it}" aria-label="${it.name}" style="${color(it)}">${itemIcon(it)}${up ? '<span class="up">▲</span>' : ''}</button>`;
      }).join('')}</div>
      <div class="detail">${sel ? this.itemText(sel.item, sel.from === 'bag') : '<span class="dim">Pick an item to see it. A green arrow means it looks better than what you wear.</span>'}</div>
      <div class="acts">${sel?.from === 'bag' ? `<button class="btn main" data-wear>Equip</button><button class="btn" data-sell>Sell for ${itemValue(sel.item)}</button>` : ''}
      <button class="btn" data-junk ${h.bag.some((b) => isJunk(b, h.equip[b.slot])) ? '' : 'disabled'}>Sell all worse items</button>${fromCamp ? '<button class="btn" data-respec>Reset talents and skills</button>' : ''}</div></div></div></div></div>`,
    );
    const again = () => this.openBag(fromCamp);
    const changed = () => {
      this.act.gearChanged();
      again();
    };
    this.on('[data-x]', () => this.leave(fromCamp));
    this.on('[data-slot]', (el) => {
      this.picked = { item: h.equip[el.dataset.slot as Slot]!, from: 'equip' };
      again();
      this.focus(`[data-slot='${el.dataset.slot}']`);
    });
    this.on('[data-i]', (el) => {
      this.picked = { item: h.bag[Number(el.dataset.i)], from: 'bag' };
      again();
      this.focus(`[data-i='${el.dataset.i}']`);
    });
    this.on('[data-wear]', () => {
      const it = sel!.item;
      const i = h.bag.indexOf(it);
      const old = h.equip[it.slot];
      h.equip[it.slot] = it;
      if (old) h.bag[i] = old;
      else h.bag.splice(i, 1);
      this.picked = { item: it, from: 'equip' };
      audio.play('item');
      changed();
    });
    this.on('[data-sell]', () => {
      h.gold += itemValue(sel!.item);
      h.bag.splice(h.bag.indexOf(sel!.item), 1);
      this.picked = null;
      audio.play('coin');
      changed();
    });
    this.on('[data-junk]', () => {
      h.bag = h.bag.filter((b) => {
        const keep = !isJunk(b, h.equip[b.slot]);
        if (!keep) h.gold += itemValue(b);
        return keep;
      });
      this.picked = null;
      audio.play('coin');
      changed();
    });
    this.on('[data-respec]', () => {
      respec(h);
      this.toast(h.picks ? `${h.picks} talents to choose on the next run` : 'Skills reset');
      changed();
    });
  }

  private leave(toCamp: boolean) {
    this.picked = null;
    if (toCamp) this.openCamp();
    else this.close();
  }

  openPause(fromCamp = false) {
    const st = this.save.settings;
    const own = Object.entries(this.hero.talents).filter(([, n]) => n) as [TalentId, number][];
    this.open(
      'pause',
      `<div class="veil" style="position:absolute"><div class="card box"><h2>${fromCamp ? 'Options' : 'Paused'}</h2>
      ${!fromCamp && own.length ? `<p class="dim">${own.map(([t, n]) => `${TALENTS[t].name} ${n}`).join(' · ')}</p>` : ''}
      <div class="set"><label for="o1">Sound</label><input id="o1" type="range" min="0" max="1" step="0.05" value="${st.sfx}"><label for="o2">Music</label><input id="o2" type="range" min="0" max="1" step="0.05" value="${st.music}">
      <label for="o3">Screen shake</label><input id="o3" type="checkbox" ${st.shake ? 'checked' : ''}><label for="o4">Aim at the nearest enemy</label><input id="o4" type="checkbox" ${st.autoAim ? 'checked' : ''}><label for="o5">Beginner tips</label><input id="o5" type="checkbox" ${this.save.guide >= 0 ? 'checked' : ''}></div>
      <div class="keys"><span>WASD</span><span>Move</span><span>Mouse / J</span><span>Aim and attack (J aims by itself)</span><span>Q or right click</span><span>First skill</span><span>E</span><span>Second skill</span><span>Space</span><span>Dodge: nothing hits you mid-roll</span><span>R</span><span>Potion</span><span>F</span><span>Buy, go deeper</span><span>I / Tab</span><span>Bag</span><span>T</span><span>Path skills</span></div>
      <div class="acts"><button class="btn main" data-ok>${fromCamp ? 'Done' : 'Resume'}</button>${fromCamp ? `<button class="btn" data-reset>Start ${HEROES[this.save.last].name} over</button>` : '<button class="btn" data-camp>Back to camp</button>'}</div></div></div>`,
    );
    const input = (id: string) => this.r.layer.querySelector<HTMLInputElement>(id)!;
    const apply = () => {
      Object.assign(st, { sfx: +input('#o1').value, music: +input('#o2').value, shake: input('#o3').checked, autoAim: input('#o4').checked });
      audio.sfxVolume = st.sfx;
      audio.musicVolume = st.music;
      audio.applyVolume();
      this.act.save();
    };
    for (const id of ['#o1', '#o2', '#o3', '#o4']) input(id).oninput = apply;
    input('#o5').oninput = () => {
      this.save.guide = input('#o5').checked ? 0 : -1;
      this.act.save();
    };
    this.on('[data-ok]', () => this.leave(fromCamp));
    this.on('[data-camp]', () => this.act.camp());
    this.on('[data-reset]', (el) => {
      if (el.dataset.sure) {
        resetHero(this.save, this.save.last);
        this.act.save();
        this.openCamp();
      } else {
        el.dataset.sure = '1';
        el.textContent = 'Erase level and gear? Press again';
      }
    });
  }

  openDeath(w: World, lost: number) {
    this.open(
      'dead',
      `<div class="veil" style="position:absolute"><div class="card box"><h2>The lantern goes out</h2><p>${HEROES[w.save.id].name} fell on floor ${w.depth} of ${biomeAt(w.depth).name} after beating ${w.kills} foes.</p>
      <p class="dim">You keep your level, gear and talents${lost ? `, and lose ${lost} gold` : ''}.</p><div class="acts"><button class="btn main" data-camp>Back to camp</button></div></div></div>`,
    );
    this.on('[data-camp]', () => this.act.camp());
  }
  openWin(next: () => void) {
    this.open(
      'win',
      `<div class="veil" style="position:absolute"><div class="card box"><h2>The Pale Light is out</h2><p>All ${FINAL_DEPTH} floors are behind you. The stairs keep going, though, and what lives further down is stronger and carries better gear.</p>
      <div class="acts"><button class="btn main" data-next>Keep going</button><button class="btn" data-camp>Back to camp</button></div></div></div>`,
    );
    this.on('[data-next]', () => {
      this.close();
      next();
    });
    this.on('[data-camp]', () => this.act.camp());
  }
}
