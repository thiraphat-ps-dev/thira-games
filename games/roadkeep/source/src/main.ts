import * as THREE from 'three';
import { FOES, KINDS, TOWERS, type FoeKind, type TowerKind } from './data';
import { Game, HEARTS } from './game';
import { battle, music, mute, play, wake } from './sound';
import { heightAt, PLOTS } from './world/map';
import { PLACES } from './world/places';
import { STAGES, type PlaceName } from './world/stages';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('view'), touch = matchMedia('(pointer: coarse)').matches;
const menu = $('menu'), banner = $('banner'), end = $('end'), card = $('card'), rest = $('rest');
const spot = new THREE.Vector3();
let game: Game;

// ------------------------------------------------------------------- what is remembered

interface Save { stars: Record<string, number[]>; best: Record<string, number>; seen: string[]; hard: number; sound: boolean; tune: boolean }
const KEY = 'roadkeep-v1', save: Save = { stars: {}, best: {}, seen: [], hard: 1, sound: true, tune: true };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) ?? '{}')); } catch { /* a fresh start */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private window */ } };
const starsAt = (i: number) => Math.max(0, ...(save.stars[STAGES[i].id] ?? [0]));
const cleared = () => { let n = 0; while (n < STAGES.length && starsAt(n)) n++; return n; };
const UNLOCK: Record<TowerKind, number> = { bow: 0, bomb: 0, mage: 1, camp: 2 };
const reached = () => Math.max(game.stage, cleared()), open = (k: TowerKind) => reached() >= UNLOCK[k], splits = () => reached() >= 2;

// ------------------------------------------------------------------- during a stage

const stars = (n: number, big = '') => `<span class="stars ${big}" role="img" aria-label="${n}/3">${[1, 2, 3].map((i) => `<i class="${i <= n ? 'got' : ''}"></i>`).join('')}</span>`;
const face = (key: string) => `<img src="${game.portrait(key)}" alt="" draggable="false">`;

function paint() {
  const g = game;
  $('gold').textContent = String(g.gold);
  $('hearts').textContent = String(g.hearts);
  $('wave').textContent = g.endless ? String(g.wave) : `${g.wave}/${g.waves}`;
  document.body.dataset.phase = g.phase;
  const more = g.phase === 'play' && g.wave < g.waves;
  $('call').hidden = !more; $('next').hidden = !more;
  if (more && $('next').dataset.key !== `${g.stage}|${g.wave}|${g.endless}`) {
    $('next').dataset.key = `${g.stage}|${g.wave}|${g.endless}`;
    const sum = new Map<FoeKind, number>();
    for (const [who, n] of g.party(g.wave + 1)) sum.set(who, (sum.get(who) ?? 0) + n);
    $('next').innerHTML = [...sum].map(([who, n]) => `<li class="${FOES[who].boss ? 'boss' : ''}" title="${FOES[who].name}">${face(who)}<b>${n}</b></li>`).join('');
  }
  fill();
}
/** The little menu beside the chosen plot. */
function fill() {
  const c = game.chosen;
  menu.hidden = c < 0 || game.phase !== 'play';
  if (menu.hidden) { menu.dataset.key = ''; return; }
  const t = game.towers[c], key = `${c}|${t?.kind}|${t?.level}`;
  if (menu.dataset.key !== key) {
    menu.dataset.key = key;
    if (!t) {
      menu.innerHTML = KINDS.filter(open).map((k) => `<button class="pick" data-kind="${k}" data-level="0" data-cost="${TOWERS[k].levels[0].cost}">${face(`${k}:0`)}<span><b>${TOWERS[k].name}</b><small>${TOWERS[k].say}</small></span><b class="coin">${TOWERS[k].levels[0].cost}</b></button>`).join('');
    } else {
      const T = TOWERS[t.kind], L = T.levels[t.level], ways = game.next(c).filter((n) => n < 3 || splits()), n = ways.length === 1 ? T.levels[ways[0]] : undefined, camp = t.kind === 'camp';
      const stat = (name: string, a: number, b?: number) => `<li><span>${name}</span><b>${a}${b !== undefined && b !== a ? ` <i>→ ${b}</i>` : ''}</b></li>`, rate = (l: typeof L) => Math.round(60 / l.every);
      menu.innerHTML = `<h2>${t.level > 2 ? T.splits[t.level - 3][0] : T.name}</h2>${t.level > 2 ? `<p>${T.splits[t.level - 3][1]}</p>` : `<p>Level ${t.level + 1}</p>`}<ul>${stat('Damage', L.harm, n?.harm)}${camp ? stat('Health', L.hp!, n?.hp) : stat('Shots a minute', rate(L), n && rate(n))}${stat('Reach', L.reach, n?.reach)}</ul>`
        + (camp ? '<button id="move"><span>Move soldiers</span></button>' : '')
        + ways.map((w) => w < 3 ? `<button class="gold up" data-kind="${t.kind}" data-level="${w}" data-cost="${T.levels[w].cost}"><span>Upgrade</span><b class="coin">${T.levels[w].cost}</b></button>` : `<button class="pick up" data-kind="${t.kind}" data-level="${w}" data-cost="${T.levels[w].cost}">${face(`${t.kind}:${w}`)}<span><b>${T.splits[w - 3][0]}</b><small>${T.splits[w - 3][1]}</small></span><b class="coin">${T.levels[w].cost}</b></button>`).join('')
        + (ways.length ? '' : `<p class="full">${t.level === 2 ? 'Two more forms unlock on stage 3' : 'Fully upgraded'}</p>`)
        + `<button id="sell"><span>Sell</span><b class="coin">${game.worth(c)}</b></button>`;
    }
    for (const b of menu.querySelectorAll<HTMLButtonElement>('[data-kind]')) {
      const kind = b.dataset.kind as TowerKind, level = +b.dataset.level!;
      b.onclick = () => (t ? game.upgrade(c, level) : game.build(c, kind));
      b.onpointerenter = b.onfocus = () => { game.preview = { kind, level }; };
      b.onpointerleave = b.onblur = () => { game.preview = null; };
    }
    document.getElementById('sell')?.addEventListener('click', () => game.sell(c));
    document.getElementById('move')?.addEventListener('click', () => { game.moving = c; game.chosen = -1; fill(); say('<span>Tap the road where they should stand</span>', 4000); });
  }
  for (const b of menu.querySelectorAll<HTMLElement>('[data-cost]')) b.classList.toggle('poor', game.gold < +b.dataset.cost!);
  place();
}
function place() {
  if (menu.hidden) return;
  const p = PLOTS[game.chosen], a = game.view.toScreen(p.x, heightAt(p.x, p.z) + 1, p.z), k = game.view.cssPerUnit, { offsetWidth: w, offsetHeight: h } = menu, W = innerWidth, H = innerHeight;
  // On a phone it docks to whichever end the tower is not at.
  if (W < 620) { menu.style.transform = `translate(${Math.round((W - w) / 2)}px, ${a.y > H * 0.5 ? 64 : H - h - 12}px)`; return; }
  const right = a.x + k * 1.4 + w < W - 8, x = right ? a.x + k * 1.4 : a.x - k * 1.4 - w;
  menu.style.transform = `translate(${Math.round(Math.max(8, Math.min(W - w - 8, x)))}px, ${Math.round(Math.max(64, Math.min(H - h - 12, a.y - h / 2)))}px)`;
}
let bannerOff = 0;
function say(html: string, ms = 2000) {
  banner.innerHTML = html; banner.classList.remove('on'); void banner.offsetWidth; banner.classList.add('on');
  clearTimeout(bannerOff); bannerOff = window.setTimeout(() => banner.classList.remove('on'), ms);
}
// Somebody new: a card in the corner, one at a time, that never stops the game.
const cards: string[] = [];
let cardOff = 0;
function meet(key: string, html: string) {
  if (save.seen.includes(key)) return;
  save.seen.push(key); keep(); cards.push(html); if (card.hidden) deal();
}
function deal() {
  clearTimeout(cardOff);
  const html = cards.shift(); card.hidden = !html;
  if (html) { card.innerHTML = html; card.animate([{ transform: 'translateX(-110%)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,1.3,.4,1)' }); cardOff = window.setTimeout(deal, 8000); }
}

// ------------------------------------------------------------------- the map

let busy = false;
/** Carving a country takes a moment, so a curtain comes down while it happens. */
function go(stage: number, then?: () => void) {
  if (busy) return;
  if (stage === game.stage && game.phase === 'title') { then?.(); return; }
  busy = true; document.body.classList.add('dark');
  setTimeout(() => { game.lay(stage); choose(); requestAnimationFrame(() => { document.body.classList.remove('dark'); busy = false; then?.(); }); }, 240);
}
function choose() {
  const done = cleared(), n = game.stage, st = STAGES[n], third = n % 3 === 2, sum = STAGES.reduce((a, _, i) => a + starsAt(i), 0);
  $('places').innerHTML = (Object.keys(PLACES) as PlaceName[]).map((p) => `<section><h2>${PLACES[p].title}</h2><div>${STAGES.map((s, i) => (s.place !== p ? '' : `<button data-stage="${i}" class="${i === n ? 'on' : ''}" ${i > done ? 'disabled' : ''} aria-label="${s.name}">${i > done ? '<svg viewBox="0 0 12 12"><path fill="currentColor" d="M3 5V3h1V2h1V1h2v1h1v1h1v2h1v6H2V5zM5 5h2V3H5z"/></svg>' : `<b>${i + 1}</b>`}${stars(starsAt(i))}</button>`)).join('')}</div></section>`).join('');
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-stage]')) b.onclick = () => { wake(); play.tap(); go(+b.dataset.stage!); };
  $('name').textContent = st.name; $('about').textContent = st.say; $('sum').textContent = `${sum}/27`;
  document.querySelectorAll<HTMLButtonElement>('[data-hard]').forEach((b) => { b.setAttribute('aria-pressed', String(+b.dataset.hard! === save.hard)); });
  $('forever').hidden = !(third && starsAt(n));
  $('best').textContent = save.best[st.id] ? String(save.best[st.id]) : '';
}
function begin(endless = false) {
  wake(); game.endless = endless; game.hard = save.hard;
  end.hidden = rest.hidden = true; cards.length = 0; card.hidden = true;
  game.start(); music(save.tune ? STAGES[game.stage].place : null);
  const first = game.stage === 0 && !cleared();
  say(`<b>${endless ? 'Endless' : STAGES[game.stage].name}</b><span>${first ? 'Pick a flagged plot and build a tower' : 'Build first, then call the wave'}</span>`, 3600);
  for (const k of KINDS) if (UNLOCK[k] === game.stage && k !== 'bow' && game.stage) meet(`t-${k}`, `${face(`${k}:0`)}<div><small>New tower</small><b>${TOWERS[k].name}</b><p>${TOWERS[k].say}</p></div>`);
  if (game.stage === 2) meet('t-split', `${face('bow:3')}<div><small>New</small><b>Two ways to finish</b><p>Level 3 towers can now become one of two forms</p></div>`);
}
function leave() { end.hidden = rest.hidden = true; cards.length = 0; card.hidden = true; music(null); battle(false); game.phase = 'play'; go(game.stage); }
function finish(won: boolean) {
  const id = STAGES[game.stage].id, n = game.hearts >= HEARTS - 1 ? 3 : game.hearts >= 5 ? 2 : 1, last = game.stage === STAGES.length - 1;
  if (won) { const a = (save.stars[id] ??= [0, 0, 0]); a[game.hard] = Math.max(a[game.hard] ?? 0, n); }
  let record = false;
  if (game.endless) { record = game.wave - 1 > (save.best[id] ?? 0); if (record) save.best[id] = game.wave - 1; }
  keep(); battle(false);
  end.innerHTML = won ? `<h2>${last ? 'Every road is held' : 'The castle stands'}</h2>${stars(n, 'big')}<p>${game.kills} goblins sent home</p>`
    : game.endless ? `<h2>The gate has fallen</h2><p>You held for ${game.wave - 1} waves</p>${record ? '<p class="new">Your best yet</p>' : ''}` : `<h2>The gate has fallen</h2><p>They got through on wave ${game.wave}</p>`;
  const row = document.createElement('div'); row.className = 'row';
  const add = (text: string, fn: () => void, main = false) => { const b = document.createElement('button'); b.className = main ? 'big gold' : 'big'; b.textContent = text; b.onclick = fn; row.append(b); };
  if (won && !last) add('Next stage', () => { music(null); game.phase = 'play'; go(game.stage + 1, () => { $('start').focus(); }); end.hidden = true; }, true);
  add(won ? 'Play again' : 'Try again', () => begin(game.endless), !won || last);
  add('Map', leave);
  end.append(row); end.hidden = false; paint();
  if (won) [...end.querySelectorAll<HTMLElement>('.got')].forEach((e, i) => { e.animate([{ transform: 'scale(0) rotate(-60deg)' }, { transform: 'scale(1.25)' }, { transform: 'none' }], { duration: 420, delay: 300 + i * 260, fill: 'backwards' }); setTimeout(() => play.star(i), 400 + i * 260); });
}

function wire() {
  game.changed = paint;
  game.told = (what, n = 0, who) => {
    if (what === 'wave') { battle(true); say(`<b>${n === game.waves ? 'Last wave' : `Wave ${n}`}</b>`); }
    if (what === 'early') $('gold').parentElement!.animate([{ transform: 'scale(1.18)' }, { transform: 'none' }], 300);
    if (what === 'leak') { document.body.classList.remove('hurt'); void document.body.offsetWidth; document.body.classList.add('hurt'); }
    if (what === 'boss' && who) say(n ? '<b>It takes to the air</b><span>Only arrows, spears and magic can reach it</span>' : `<b>${FOES[who].name}</b><span>${FOES[who].say}</span>`, 3600);
    if (what === 'meet' && who && !FOES[who].boss) meet(who, `${face(who)}<div><b>${FOES[who].name}</b><p>${FOES[who].say}</p></div>`);
    if (what === 'won' || what === 'lost') { cards.length = 0; card.hidden = true; setTimeout(() => { if (game.phase === what) finish(what === 'won'); }, 1400); }
  };
  $('start').onclick = () => begin(); $('forever').onclick = () => begin(true);
  document.querySelectorAll<HTMLButtonElement>('[data-hard]').forEach((b) => { b.onclick = () => { save.hard = +b.dataset.hard!; keep(); wake(); play.tap(); choose(); }; });
  card.onclick = deal;
  const call = () => { wake(); game.call(); };
  $('call').onclick = call;
  const show = () => { $('pause').classList.toggle('on', game.paused); $('pause').setAttribute('aria-label', game.paused ? 'Resume' : 'Pause'); };
  const pause = () => { game.paused = !game.paused; show(); };
  const fast = () => { game.speed = game.speed === 1 ? 2 : 1; $('fast').classList.toggle('on', game.speed === 2); };
  const stop = (on: boolean) => { if (game.phase !== 'play') return; rest.hidden = !on; game.paused = on; show(); };
  const sounds = () => { $('sound').setAttribute('aria-pressed', String(save.sound)); $('tune').setAttribute('aria-pressed', String(save.tune)); mute(!save.sound); };
  $('pause').onclick = pause; $('fast').onclick = fast; $('more').onclick = () => stop(!!rest.hidden);
  $('sound').onclick = () => { save.sound = !save.sound; keep(); sounds(); };
  $('tune').onclick = () => { save.tune = !save.tune; keep(); sounds(); music(save.tune ? STAGES[game.stage].place : null); };
  $('carry').onclick = () => stop(false); $('again').onclick = () => { stop(false); begin(game.endless); }; $('leave').onclick = () => { stop(false); leave(); };
  sounds(); choose();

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
    if (game.moving >= 0) {
      const p = PLOTS[game.moving], g = game.view.toGround(e.clientX, e.clientY, heightAt(p.x, p.z), spot);
      if (!game.rally(game.moving, g.x, g.z)) { play.no(); say('<span>Too far. Tap the road inside the circle</span>', 1800); return; }
      game.moving = -1; banner.classList.remove('on'); return;
    }
    const c = game.plotAt(e.clientX, e.clientY);
    game.chosen = c === game.chosen ? -1 : c; game.preview = null;
    if (game.chosen >= 0) { play.tap(); banner.classList.remove('on'); }
    fill();
  };
  canvas.onpointerup = up; canvas.onpointercancel = up;
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (game.phase === 'play') game.want.zoom *= Math.exp(-e.deltaY * 0.0012); }, { passive: false });
  addEventListener('keydown', (e) => {
    if (game.phase !== 'play' || e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === 'escape') { if (game.moving >= 0) { game.moving = -1; banner.classList.remove('on'); } else if (game.chosen >= 0) { game.chosen = -1; game.preview = null; fill(); } else stop(!!rest.hidden); return; }
    if (!rest.hidden) return;
    if (e.code === 'Space') { e.preventDefault(); call(); } else if (k === 'p') pause(); else if (k === 'f') fast();
    else if (/^[1-4]$/.test(k)) menu.querySelectorAll<HTMLButtonElement>('[data-kind]')[+k - 1]?.click();
  });
  addEventListener('resize', () => game.resize());
  document.addEventListener('visibilitychange', () => { if (document.hidden && game.phase === 'play' && game.wave) { game.paused = true; show(); } });
}

function run() {
  let last = performance.now(), slow = 0, seen = 0;
  const loop = (now: number) => {
    const dt = (now - last) / 1000; last = now;
    if (!busy) game.frame(dt);
    place();
    const r = game.rest, T = $('call'), b = game.boss;
    T.style.setProperty('--left', r > 0 ? String(Math.min(1, r / 30)) : '1');
    $('early').textContent = r > 0 && game.wave ? `+${Math.ceil(r)}` : '';
    $('boss').hidden = !b || game.phase !== 'play';
    if (b) { const name = FOES[b.kind].name; if ($('bname').dataset.is !== name) { $('bname').dataset.is = name; $('bname').textContent = name; } $('bbar').style.transform = `scaleX(${Math.max(0, b.hp / b.max)})`; }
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
  wire();
  const n = Math.min(cleared(), STAGES.length - 1);
  if (n) game.lay(n);
  choose(); paint(); run();
  document.body.classList.add('ready');
}, 60);
