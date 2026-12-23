import { audio } from './engine/audio';
import { Input } from './engine/input';
import { PixelRenderer } from './engine/pixel-renderer';
import { FINAL_DEPTH } from './game/content';
import { pathPoints } from './game/paths';
import { loadSave, storeSave } from './game/save';
import { World } from './game/world';
import { Guide } from './ui/guide';
import { Ui } from './ui/ui';

const save = loadSave();
const canvas = document.getElementById('view') as HTMLCanvasElement;
const view = new PixelRenderer(canvas);
const input = new Input(canvas);
const store = () => storeSave(save);
audio.sfxVolume = save.settings.sfx;
audio.musicVolume = save.settings.music;

const ui = new Ui(save, {
  play(depth) {
    ui.close();
    ui.hud(true);
    shownPoints = 0;
    world.start(save.heroes[save.last], depth);
  },
  select(id) {
    save.last = id;
    world.selectCamp(id);
    store();
  },
  camp() {
    ui.close();
    store();
    goCamp();
  },
  resume: () => input.clear(),
  save: store,
  gearChanged() {
    store();
    if (world.camp) return world.redress(save.heroes[save.last]);
    world.refreshStats();
    world.setHeroModel();
    ui.hud(true);
  },
});

const world: World = new World(
  view,
  input,
  {
    damage: (x, y, z, text, kind) => ui.number(x, y, z, text, kind),
    toast: (t, c) => ui.toast(t, c),
    banner: (a, b) => ui.banner(a, b),
    save: store,
    died() {
      const lost = Math.floor(world.save.gold * 0.25);
      world.save.gold -= lost;
      store();
      ui.openDeath(world, lost);
    },
    floorCleared() {
      const next = () => {
        world.heal(world.stats.maxHp * 0.3);
        world.enterFloor(world.depth + 1);
      };
      if (world.depth === FINAL_DEPTH && !save.won) {
        save.won = true;
        store();
        ui.openWin(next);
      } else next();
    },
  },
  save.heroes[save.last],
  save.settings,
);

const guide = new Guide(save, ui.tip, store);

function goCamp() {
  world.enterCamp(save.last, save.heroes);
  ui.openCamp();
}

const parts = ui.touchParts;
input.bindTouch(parts.zone, parts.stick, parts.knob, parts.buttons);
parts.prompt.addEventListener('click', () => input.press('use'));
const setTouch = (on: boolean) => ui.root.classList.toggle('touch', on);
if (matchMedia('(pointer: coarse)').matches) {
  setTouch(true);
  input.touch = true;
}
addEventListener('pointerdown', (e) => {
  audio.unlock();
  if (e.pointerType === 'touch') setTouch(true);
  else if (e.pointerType === 'mouse' && !matchMedia('(pointer: coarse)').matches) setTouch(false);
});
addEventListener('keydown', () => audio.unlock());
addEventListener('resize', () => view.resize());
addEventListener('blur', () => {
  if (!ui.panel && !world.camp && !world.over && import.meta.env.PROD) ui.openPause();
});

let shownPoints = 0;
function tick(dt: number) {
  if (!world.camp) {
    if (input.take('pause')) {
      if (!ui.panel) ui.openPause();
      else if (ui.panel === 'pause' || ui.panel === 'bag' || ui.panel === 'paths') ui.close();
    }
    if (input.take('bag')) {
      if (!ui.panel && !world.over) ui.openBag();
      else if (ui.panel === 'bag') ui.close();
    }
    if (input.take('paths')) {
      if (!ui.panel && !world.over) ui.openPaths();
      else if (ui.panel === 'paths') ui.close();
    }
    if (!ui.panel && !world.over && !world.active) {
      const points = pathPoints(world.save.level, world.save.path);
      if (world.save.picks > 0) ui.openTalents();
      else {
        // Show a new point once; after that the badge on the button is enough.
        if (points > shownPoints) ui.openPaths();
        shownPoints = points;
      }
    }
  }
  if (world.camp || !ui.panel) world.update(dt);
  if (!world.camp) {
    ui.update(world, dt);
    guide.update(world, ui.panel ? 0 : dt, ui.root.classList.contains('touch'), ui.panel === 'bag');
    ui.moveNumbers((x, y, z) => view.toScreen(x, y, z), ui.panel ? 0 : dt);
  }
  input.endFrame();
}

goCamp();
let last = performance.now();
view.gl.setAnimationLoop((now: number) => {
  const dt = Math.min(0.05, (now - last) / 1000);
  view.pace((now - last) / 1000);
  last = now;
  tick(dt);
  view.render(world.scene);
});

if (import.meta.env.DEV) Object.assign(window, { game: { world, ui, view, input, save, tick } });
