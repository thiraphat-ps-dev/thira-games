import { Game, LEVELS } from './game';
import { heightAt, PLOTS } from './world/map';
import { mute, muted, play, wake } from './sound';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('view'), touch = matchMedia('(pointer: coarse)').matches;
const menu = $('menu'), banner = $('banner'), end = $('end');
let game: Game;

function paint() {
  const g = game;
  $('gold').textContent = String(g.gold);
  $('hearts').textContent = String(g.hearts);
  $('wave').textContent = `${g.wave}/${g.waves}`;
  document.body.dataset.phase = g.phase;
  $('call').hidden = g.phase !== 'play' || g.wave >= g.waves;
  fill();
}
/** The little menu beside the chosen plot. */
function fill() {
  const c = game.chosen;
  menu.hidden = c < 0 || game.phase !== 'play';
  if (menu.hidden) return;
  const t = game.towers[c], key = `${c}|${t?.level}`, next = LEVELS[t ? t.level + 1 : 0];
  if (menu.dataset.key !== key) {
    menu.dataset.key = key;
    const L = LEVELS[t?.level ?? 0], stat = (name: string, a: number, b?: number) => `<li><span>${name}</span><b>${a}${b !== undefined && b !== a ? ` <i>→ ${b}</i>` : ''}</b></li>`, n = t ? next : undefined;
    const rate = (l: number) => Math.round((60 / LEVELS[l].every) * (l === 2 ? 2 : 1));
    menu.innerHTML = `<h2>Archer tower</h2><p>${t ? `Level ${t.level + 1}` : 'Quick arrows, one target at a time'}</p><ul>${stat('Damage', L.harm, n?.harm)}${stat('Arrows a minute', rate(t?.level ?? 0), n && t ? rate(t.level + 1) : undefined)}${stat('Reach', L.reach, n?.reach)}</ul>
      ${next ? `<button id="go" class="gold"><span>${t ? 'Upgrade' : 'Build'}</span><b class="coin">${next.cost}</b></button>` : '<p class="full">Fully upgraded</p>'}${t ? `<button id="sell"><span>Sell</span><b class="coin">${game.worth(c)}</b></button>` : ''}`;
    document.getElementById('go')?.addEventListener('click', () => (t ? game.upgrade(c) : game.build(c)));
    document.getElementById('sell')?.addEventListener('click', () => game.sell(c));
  }
  document.getElementById('go')?.classList.toggle('poor', game.gold < (next?.cost ?? 0));
  place();
}
function place() {
  if (menu.hidden) return;
  const p = PLOTS[game.chosen], a = game.view.toScreen(p.x, heightAt(p.x, p.z) + 1, p.z), k = game.view.cssPerUnit, { offsetWidth: w, offsetHeight: h } = menu, W = innerWidth, H = innerHeight;
  // On a phone it docks to whichever end the tower is not at.
  if (W < 620) { menu.style.transform = `translate(${Math.round((W - w) / 2)}px, ${a.y > H * 0.5 ? 108 : H - h - 84}px)`; return; }
  const right = a.x + k * 1.4 + w < W - 8;
  const x = right ? a.x + k * 1.4 : a.x - k * 1.4 - w;
  menu.style.transform = `translate(${Math.round(Math.max(8, Math.min(W - w - 8, x)))}px, ${Math.round(Math.max(64, Math.min(H - h - 12, a.y - h / 2)))}px)`;
}
let bannerOff = 0;
function say(html: string, ms = 2000) {
  banner.innerHTML = html; banner.classList.remove('on'); void banner.offsetWidth; banner.classList.add('on');
  clearTimeout(bannerOff); bannerOff = window.setTimeout(() => banner.classList.remove('on'), ms);
}
function begin() { wake(); game.start(); $('title').hidden = true; end.hidden = true; paint(); say('<b>Hold the road</b><span>Pick a flagged plot and build a tower</span>', 3600); }

function wire() {
  game.changed = paint;
  game.told = (what, n) => {
    if (what === 'wave') say(`<b>${n === game.waves ? 'Last wave' : `Wave ${n}`}</b>`);
    if (what === 'early') { $('gold').parentElement!.animate([{ transform: 'scale(1.18)' }, { transform: 'none' }], 300); }
    if (what === 'leak') { document.body.classList.remove('hurt'); void document.body.offsetWidth; document.body.classList.add('hurt'); }
    if (what === 'won' || what === 'lost') setTimeout(() => {
      const stars = game.hearts >= 9 ? 3 : game.hearts >= 5 ? 2 : 1;
      end.innerHTML = what === 'won' ? `<h2>The castle stands</h2><div class="stars" aria-label="${stars}/3">${[1, 2, 3].map((i) => `<i class="${i <= stars ? 'got' : ''}"></i>`).join('')}</div><p>${game.kills} goblins sent home</p>` : `<h2>The gate has fallen</h2><p>They got through on wave ${game.wave}</p>`;
      const b = document.createElement('button'); b.className = 'gold big'; b.textContent = 'Play again'; b.onclick = begin; end.append(b); end.hidden = false; paint();
    }, 1400);
  };
  $('start').onclick = begin;
  const call = () => { wake(); game.call(); };
  $('call').onclick = call;
  const pause = () => { game.paused = !game.paused; $('pause').classList.toggle('on', game.paused); $('pause').setAttribute('aria-label', game.paused ? 'Resume' : 'Pause'); };
  const fast = () => { game.speed = game.speed === 1 ? 2 : 1; $('fast').classList.toggle('on', game.speed === 2); };
  $('pause').onclick = pause; $('fast').onclick = fast;
  $('sound').onclick = () => { mute(!muted); $('sound').classList.toggle('off', muted); };

  // One finger drags the view, two pinch it, a tap chooses.
  const held = new Map<number, { x: number; y: number }>();
  let moved = 0, gap = 0;
  const slide = (dx: number, dy: number) => { const k = game.view.cssPerUnit; for (const c of [game.want, game.cam]) { c.u -= dx / k; c.v += dy / k / 0.643; game.limit(c); } };
  canvas.onpointerdown = (e) => { canvas.setPointerCapture(e.pointerId); held.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (held.size === 1) moved = 0; gap = 0; wake(); };
  canvas.onpointermove = (e) => {
    const p = held.get(e.pointerId);
    if (!p) { canvas.style.cursor = game.phase === 'play' && game.plotAt(e.clientX, e.clientY) >= 0 ? 'pointer' : ''; return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y; moved += Math.abs(dx) + Math.abs(dy); p.x = e.clientX; p.y = e.clientY;
    if (game.phase !== 'play') return;
    if (held.size === 2) { const [a, b] = [...held.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (gap) game.want.zoom *= d / gap; gap = d; slide(dx / 2, dy / 2); }
    else if (moved > 7) slide(dx, dy);
  };
  const up = (e: PointerEvent) => {
    const tap = held.delete(e.pointerId) && !held.size && moved <= 7 && e.type === 'pointerup';
    if (!tap || game.phase !== 'play') return;
    const c = game.plotAt(e.clientX, e.clientY);
    game.chosen = c === game.chosen ? -1 : c;
    if (game.chosen >= 0) { play.tap(); banner.classList.remove('on'); }
    fill();
  };
  canvas.onpointerup = up; canvas.onpointercancel = up;
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (game.phase === 'play') game.want.zoom *= Math.exp(-e.deltaY * 0.0012); }, { passive: false });
  addEventListener('keydown', (e) => {
    if (game.phase !== 'play' || e.repeat) return;
    const k = e.key.toLowerCase();
    if (e.code === 'Space') { e.preventDefault(); call(); } else if (k === 'p') pause(); else if (k === 'f') fast(); else if (k === 'escape') { game.chosen = -1; fill(); }
  });
  addEventListener('resize', () => game.resize());
  addEventListener('langchange', () => { menu.dataset.key = ''; fill(); });
}

function run() {
  let last = performance.now(), slow = 0, seen = 0;
  const loop = (now: number) => {
    const dt = (now - last) / 1000; last = now;
    game.frame(dt); place();
    const r = game.rest, T = $('call');
    T.style.setProperty('--left', r > 0 ? String(Math.min(1, r / 30)) : '1');
    $('early').textContent = r > 0 ? `+${Math.ceil(r)}` : '';
    // A machine that cannot keep up gets a cheaper picture.
    if (dt < 0.25 && !document.hidden) { seen++; slow += dt; if (seen === 90) { if (slow / seen > 0.03) game.ease(); seen = slow = 0; } }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
// Let the page show its name before the heavy carving starts.
setTimeout(() => {
  game = new Game(canvas, touch);
  Object.assign(window, { roadkeep: game });
  wire(); paint(); run();
  document.body.classList.add('ready');
}, 60);
