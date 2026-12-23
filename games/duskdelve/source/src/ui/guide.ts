import type { Save } from '../game/save';
import type { World } from '../game/world';
import { icon } from './icons';

interface Tip {
  icon: string;
  keys: string;
  touch: string;
  /** Wait for this before showing it. */
  when?: (w: World) => boolean;
  done: (w: World, g: Guide) => boolean;
}

const TIPS: Tip[] = [
  { icon: 'dodge', keys: 'Move with W A S D', touch: 'Drag on the left side to move', done: (_w, g) => g.walked > 3 },
  { icon: 'weapon', keys: 'Hold the left mouse button to attack', touch: 'Hold the big button to attack. Aiming is automatic', done: (w) => w.hero.atkT >= 0 },
  { icon: 'dodge', keys: 'Press Space to roll. Nothing can hit you mid-roll', touch: 'Tap the arrow to roll. Nothing can hit you mid-roll', done: (w) => w.hero.roll >= 0 },
  { icon: 'star', keys: 'Walk into the next room. The map shows the way', touch: 'Walk into the next room. The map shows the way', done: (w) => !!w.active },
  { icon: 'star', keys: 'Q and E are your skills. They use the blue bar', touch: 'The two buttons above are your skills. They use the blue bar', when: (w) => !!w.active, done: (w) => w.hero.cds.some((c) => c > 0) },
  { icon: 'star', keys: 'Red marks on the floor are about to hurt. Step out', touch: 'Red marks on the floor are about to hurt. Step out', when: (w) => !!w.active, done: (w, g) => !w.active || g.shown > 6 },
  { icon: 'bag', keys: 'New gear! Press I to open the bag', touch: 'New gear! Tap the bag to try it on', when: (w) => !w.active && w.save.bag.length > 0, done: (_w, g) => g.looked },
  { icon: 'star', keys: 'The orange room on the map holds the way down', touch: 'The orange room on the map holds the way down', when: (w) => !w.active, done: (w, g) => g.shown > 9 || !!w.portal },
];
const POTION = { keys: 'You are badly hurt. Press R to drink a potion', touch: 'You are badly hurt. Tap the flask to drink a potion' };

/** Tips for the first run: each one stays until the player has done the thing. */
export class Guide {
  walked = 0;
  shown = 0;
  /** The bag was opened since the current tip came up. */
  looked = false;
  private at = { x: 0, z: 0 };
  /** The name of the place has the screen first. */
  private wait = 2.6;
  private depth = 0;
  private cheer = 0;
  private text = '';
  private drank = false;

  constructor(
    private save: Save,
    private el: HTMLElement,
    private store: () => void,
  ) {}

  update(w: World, dt: number, touch: boolean, bagOpen: boolean) {
    const s = this.save;
    if (s.guide < 0 || w.over) return this.show('');
    const h = w.hero;
    const step = Math.hypot(h.x - this.at.x, h.z - this.at.z);
    if (step < 1) this.walked += step;
    this.at = { x: h.x, z: h.z };
    if (w.depth !== this.depth) {
      this.depth = w.depth;
      this.wait = 2.6;
    }
    if (bagOpen) this.looked = true;
    if ((this.wait -= dt) > 0) return this.show('');
    if (this.cheer > 0) {
      this.cheer -= dt;
      if (this.cheer <= 0) this.next();
      return;
    }
    if (this.potions !== null && h.potions < this.potions) this.drank = true;
    if (!this.drank && h.hp < w.stats.maxHp * 0.45 && h.potions > 0) {
      this.potions = h.potions;
      return this.show(touch ? POTION.touch : POTION.keys, 'potion');
    }
    const tip = TIPS[s.guide];
    if (!tip) return this.finish();
    if (tip.when && !tip.when(w)) return this.show('');
    this.show(touch ? tip.touch : tip.keys, tip.icon);
    this.shown += dt;
    if (this.shown > 0.7 && tip.done(w, this)) {
      this.cheer = 0.7;
      this.el.classList.add('ok');
    }
  }
  private potions: number | null = null;
  private next() {
    this.save.guide++;
    this.shown = this.walked = 0;
    this.looked = false;
    this.show('');
    if (this.save.guide >= TIPS.length) this.finish();
    else this.store();
  }
  private finish() {
    this.save.guide = -1;
    this.show('');
    this.store();
  }
  private show(text: string, pic = 'star') {
    if (text === this.text) return;
    this.text = text;
    this.el.hidden = !text;
    this.el.classList.remove('ok');
    this.el.innerHTML = text ? `${icon(pic)}<span></span>` : '';
    if (text) this.el.lastElementChild!.textContent = text;
  }
}
