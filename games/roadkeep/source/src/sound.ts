// Every sound is made here, from noise and simple waves. No voices.
let ac: AudioContext | null = null, out: GainNode, band: GainNode, noise: AudioBuffer;
export let muted = false;
export function wake() {
  if (ac) return void ac.resume();
  try {
    ac = new AudioContext();
    out = ac.createGain(); out.gain.value = muted ? 0 : 0.5;
    const c = ac.createDynamicsCompressor(); out.connect(c).connect(ac.destination);
    band = ac.createGain(); band.gain.value = 0.5; band.connect(out);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    beat = ac.currentTime + 0.2; setInterval(keep, 120);
  } catch { ac = null; }
}
export function mute(v: boolean) { muted = v; if (ac) out.gain.setTargetAtTime(v ? 0 : 0.5, ac.currentTime, 0.02); }
function tone(type: OscillatorType, from: number, to: number, len: number, vol: number, wait = 0) {
  if (!ac) return;
  const t = ac.currentTime + wait, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02);
}
function hiss(freq: number, q: number, len: number, vol: number, wait = 0, type: BiquadFilterType = 'bandpass') {
  if (!ac) return;
  const t = ac.currentTime + wait, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 0.5, len + 0.05);
}
// ------------------------------------------------------------------- music
// Three small tunes, one for each country. Letters are steps of a scale, dots
// are rests; a tune is eight bars of eight, over eight chords.

interface Tune { root: number; scale: number[]; pace: number; lead: string[]; bass: number[]; pluck: [OscillatorType, number]; swing: number }
const TUNES: Record<string, Tune> = {
  meadow: { root: 392, scale: [0, 2, 4, 5, 7, 9, 11], pace: 0.23, swing: 0.16, pluck: ['triangle', 0.5], bass: [0, 3, 0, 4, 5, 3, 4, 0], lead: ['c.e.g.e.', 'f.a.c.a.', 'g.e.c.d.', 'd..e d...', 'e.g.a.g.', 'f.e.d.c.', 'd.f.b,d.', 'c...c...', 'g.gfe.g.', 'a.agf.a.', 'g.e.c.e.', 'd...g...', 'a.c.b.a.', 'g.f.e.c.', 'd.e.d.b,', 'c.......'] },
  coast: { root: 329.6, scale: [0, 1, 4, 5, 7, 8, 10], pace: 0.2, swing: 0, pluck: ['sawtooth', 0.3], bass: [0, 1, 0, 1, 3, 2, 1, 0], lead: ['c.cde.dc', 'd...e.d.', 'c.edc.b,', 'd.......', 'g.fef.ed', 'e.dcd...', 'f.ed.edc', 'c.......', 'g...a.gf', 'a.gfg.fe', 'g...f.ed', 'f.edd...', 'c.d.e.f.', 'e.g.f.e.', 'd.fed.b,', 'c.......'] },
  snow: { root: 440, scale: [0, 2, 3, 5, 7, 8, 10], pace: 0.3, swing: 0, pluck: ['sine', 1.5], bass: [0, 5, 2, 4, 0, 3, 5, 4], lead: ['c...g...', 'e...d.c.', 'e...g...', 'd.......', 'c...e.g.', 'a...g.f.', 'e...d.e.', 'd.......', 'g...a.g.', 'e...c...', 'g...e.d.', 'e.d.b,..', 'c...e...', 'f...e.d.', 'e...d...', 'c.......'] },
};
let tune: Tune | null = null, beat = 0, at = 0, war = false;
export function music(name: string | null) { const t = name ? TUNES[name] : null; if (t !== tune) { tune = t; at = 0; if (ac) beat = ac.currentTime + 0.3; } }
/** Drums join in while there is fighting. */
export function battle(on: boolean) { war = on; }
const step = (t: Tune, n: number) => t.root * 2 ** ((t.scale[((n % 7) + 7) % 7] + 12 * Math.floor(n / 7)) / 12);
function note(type: OscillatorType, f: number, len: number, vol: number, t: number) {
  const o = ac!.createOscillator(), g = ac!.createGain(), p = ac!.createBiquadFilter();
  o.type = type; o.frequency.value = f; p.type = 'lowpass'; p.frequency.setValueAtTime(f * 6, t); p.frequency.exponentialRampToValueAtTime(f * 1.5, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(p).connect(g).connect(band); o.start(t); o.stop(t + len + 0.02);
}
function knock(freq: number, len: number, vol: number, t: number) {
  const s = ac!.createBufferSource(), f = ac!.createBiquadFilter(), g = ac!.createGain();
  s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f).connect(g).connect(band); s.start(t, Math.random() * 0.5, len + 0.02);
}
/** Writes the next half second of the tune. */
function keep() {
  if (!ac || !tune || muted || document.hidden) { if (ac) beat = Math.max(beat, ac.currentTime + 0.1); return; }
  if (beat < ac.currentTime) beat = ac.currentTime + 0.05;
  while (beat < ac.currentTime + 0.5) {
    const T = tune, k = at % 8, bar = Math.floor(at / 8), row = T.lead[bar % 16].replace(/ /g, '.').match(/[a-g.],?/g)!, ch = row[k] ?? '.', root = T.bass[bar % 8], t = beat + (k % 2 ? T.swing * T.pace : 0);
    // Twice through with the melody, then once with only the strings, so it does not wear.
    const sings = Math.floor(bar / 16) % 3 !== 2;
    if (ch !== '.' && sings) { const n = 'cdefgab'.indexOf(ch[0]) - (ch[1] ? 7 : 0); note(T.pluck[0], step(T, n), T.pluck[1] + 0.25, 0.13, t); if (T === TUNES.snow) note('sine', step(T, n) * 2, 1.2, 0.04, t); }
    if (k % 4 === 0) note('triangle', step(T, root - 14 + (k ? 4 : 0)), T.pace * 4, 0.2, t);
    if (k % 2 === 1 || T !== TUNES.snow) note('triangle', step(T, root - 7 + [0, 2, 4, 2, 7, 4, 2, 4][k]), 0.5, 0.045, t);
    if (war) { if (k % 4 === 0) note('sine', 72, 0.2, 0.3, t); if (k % 4 === 2) knock(1700, 0.08, 0.1, t); if (k === 7 || k === 3) knock(5200, 0.03, 0.05, t); }
    beat += T.pace; at++;
  }
}

// ------------------------------------------------------------------- noises

const last: Record<string, number> = {};
const often = (k: string, gap: number) => { const n = performance.now(); if (n - (last[k] ?? 0) < gap) return false; last[k] = n; return true; };
export const play = {
  bow() { if (!often('bow', 45)) return; const r = 0.92 + Math.random() * 0.16; tone('triangle', 330 * r, 150, 0.12, 0.2); hiss(2600, 1.2, 0.09, 0.14, 0.01); },
  snap() { tone('triangle', 200, 70, 0.2, 0.35); hiss(1800, 0.8, 0.16, 0.3, 0.01); },
  cannon(level: number) { if (!often('cannon', 50)) return; const small = level === 4; tone('sine', small ? 190 : 130, 40, small ? 0.14 : 0.3, small ? 0.4 : 0.6); hiss(small ? 900 : 420, 0.6, small ? 0.1 : 0.24, 0.5, 0, 'lowpass'); if (level === 3) tone('sine', 900, 1500, 0.7, 0.025, 0.1); },
  boom(size: number) { if (!often('boom', 60)) return; const v = Math.min(1, 0.3 + size * 0.4); tone('sine', 110, 28, 0.3 + size * 0.25, v * 0.8); hiss(500, 0.4, 0.3 + size * 0.3, v * 0.8, 0, 'lowpass'); hiss(2600, 0.7, 0.14, v * 0.2); },
  cast(cold: boolean) { if (!often('cast', 60)) return; const f = cold ? 1320 : 660; for (const [k, w] of [[1, 0], [1.5, 0.04], [2, 0.08]]) tone('sine', f * k, f * k * 1.06, 0.2, 0.07, w); hiss(3800, 3, 0.18, 0.05); },
  ice() { if (!often('ice', 80)) return; for (let i = 0; i < 5; i++) tone('sine', 2100 + Math.random() * 2200, 1900, 0.12, 0.045, i * 0.025); hiss(6000, 1, 0.2, 0.08); },
  zap() { if (!often('zap', 60)) return; tone('sawtooth', 1900, 90, 0.13, 0.09); hiss(4200, 0.6, 0.12, 0.28); hiss(700, 0.6, 0.3, 0.14, 0.05); },
  clash() { if (!often('clash', 90)) return; const f = 1500 + Math.random() * 900; tone('square', f, f * 0.96, 0.08, 0.035); tone('triangle', f * 1.47, f * 1.4, 0.16, 0.06); hiss(5000, 2, 0.04, 0.12); },
  clink() { if (!often('clink', 70)) return; tone('triangle', 2300 + Math.random() * 500, 2100, 0.1, 0.07); },
  down() { hiss(700, 0.8, 0.2, 0.3); tone('triangle', 900, 300, 0.18, 0.08); },
  march() { for (const w of [0, 0.12, 0.24]) hiss(600, 2, 0.05, 0.3, w); tone('triangle', 440, 440, 0.2, 0.12); tone('triangle', 660, 660, 0.3, 0.12, 0.12); },
  heal() { if (!often('heal', 400)) return; for (const [f, w] of [[523, 0], [659, 0.07], [784, 0.14]]) tone('sine', f, f, 0.4, 0.05, w); },
  drum() { if (!often('drum', 200)) return; tone('sine', 150, 70, 0.16, 0.34); hiss(1100, 1, 0.04, 0.12); },
  split() { hiss(1600, 0.7, 0.24, 0.35); tone('triangle', 300, 700, 0.14, 0.12); },
  boss() { for (const [f, w] of [[98, 0], [92.5, 0.55], [73.4, 1.1]]) { tone('sawtooth', f, f, 0.6, 0.13, w); tone('sawtooth', f * 1.5, f * 1.5, 0.6, 0.06, w); tone('sine', 60, 34, 0.5, 0.5, w); } },
  roar() { hiss(300, 1.4, 1.1, 0.9, 0, 'lowpass'); hiss(900, 2, 0.8, 0.3, 0.1); tone('sine', 60, 34, 1, 0.4); },
  breath() { hiss(3200, 0.8, 0.9, 0.35); hiss(7000, 1, 0.7, 0.12, 0.1); play.ice(); },
  gull() { for (let i = 0; i < 3; i++) tone('sine', 1500 + Math.random() * 200, 1050, 0.2, 0.014, i * 0.3); },
  star(i: number) { tone('triangle', [660, 830, 990][i], [660, 830, 990][i], 0.5, 0.2); tone('sine', [1320, 1660, 1980][i], [1320, 1660, 1980][i], 0.6, 0.08, 0.03); },
  hit() { if (!often('hit', 40)) return; hiss(900, 1.5, 0.07, 0.4); tone('sine', 210, 90, 0.09, 0.3); },
  fall() { hiss(420, 0.8, 0.22, 0.4); tone('sine', 150, 48, 0.2, 0.4); },
  coin() { if (!often('coin', 60)) return; const r = 1 + Math.random() * 0.06; tone('square', 1180 * r, 1180 * r, 0.05, 0.035); tone('square', 1760 * r, 1760 * r, 0.16, 0.035, 0.05); },
  build() { for (const w of [0, 0.13, 0.26]) { hiss(1300, 3, 0.06, 0.4, w); tone('triangle', 240, 130, 0.07, 0.3, w); } hiss(300, 0.6, 0.4, 0.35, 0.36); tone('sine', 110, 50, 0.3, 0.45, 0.36); },
  better() { play.build(); for (const [f, w] of [[523, 0.3], [659, 0.38], [784, 0.46], [1047, 0.54]]) tone('triangle', f, f, 0.3, 0.12, w); },
  sell() { hiss(500, 0.7, 0.35, 0.4); play.coin(); },
  no() { tone('triangle', 190, 150, 0.12, 0.2); },
  tap() { tone('triangle', 620, 520, 0.05, 0.12); },
  horn() { for (const [f, w, l] of [[196, 0, 0.32], [196, 0.36, 0.14], [294, 0.52, 0.75]] as const) { tone('sawtooth', f, f * 1.005, l, 0.09, w); tone('triangle', f, f, l, 0.2, w); tone('sawtooth', f * 1.5, f * 1.5, l, 0.03, w); } },
  gate() { tone('sine', 90, 36, 0.6, 0.7); hiss(240, 0.6, 0.5, 0.6); hiss(2400, 5, 0.3, 0.1, 0.05); },
  win() { [392, 494, 587, 784, 988, 1175].forEach((f, i) => { tone('triangle', f, f, 0.6, 0.18, i * 0.13); tone('square', f, f, 0.3, 0.03, i * 0.13); }); },
  lose() { [294, 262, 220, 147].forEach((f, i) => tone('triangle', f, f * 0.98, 0.7, 0.22, i * 0.24)); },
  bird() { const f = 2300 + Math.random() * 1400; for (let i = 0; i < 2 + Math.random() * 3; i++) tone('sine', f * (1 + Math.random() * 0.2), f * 0.86, 0.07, 0.018, i * 0.11); },
};
