// Every sound is made here, from noise and simple waves. No voices.
let ac: AudioContext | null = null, out: GainNode, noise: AudioBuffer;
export let muted = false;
export function wake() {
  if (ac) return void ac.resume();
  try {
    ac = new AudioContext();
    out = ac.createGain(); out.gain.value = muted ? 0 : 0.5;
    const c = ac.createDynamicsCompressor(); out.connect(c).connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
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
const last: Record<string, number> = {};
const often = (k: string, gap: number) => { const n = performance.now(); if (n - (last[k] ?? 0) < gap) return false; last[k] = n; return true; };
export const play = {
  bow() { if (!often('bow', 45)) return; const r = 0.92 + Math.random() * 0.16; tone('triangle', 330 * r, 150, 0.12, 0.2); hiss(2600, 1.2, 0.09, 0.14, 0.01); },
  hit() { if (!often('hit', 40)) return; hiss(900, 1.5, 0.07, 0.4); tone('sine', 210, 90, 0.09, 0.3); },
  fall() { hiss(420, 0.8, 0.22, 0.4); tone('sine', 150, 48, 0.2, 0.4); },
  coin() { if (!often('coin', 60)) return; const r = 1 + Math.random() * 0.06; tone('square', 1180 * r, 1180 * r, 0.05, 0.035); tone('square', 1760 * r, 1760 * r, 0.16, 0.035, 0.05); },
  build() { for (const w of [0, 0.13, 0.26]) { hiss(1300, 3, 0.06, 0.4, w); tone('triangle', 240, 130, 0.07, 0.3, w); } hiss(300, 0.6, 0.4, 0.35, 0.36); tone('sine', 110, 50, 0.3, 0.45, 0.36); },
  sell() { hiss(500, 0.7, 0.35, 0.4); play.coin(); },
  no() { tone('triangle', 190, 150, 0.12, 0.2); },
  tap() { tone('triangle', 620, 520, 0.05, 0.12); },
  horn() { for (const [f, w, l] of [[196, 0, 0.32], [196, 0.36, 0.14], [294, 0.52, 0.75]] as const) { tone('sawtooth', f, f * 1.005, l, 0.09, w); tone('triangle', f, f, l, 0.2, w); tone('sawtooth', f * 1.5, f * 1.5, l, 0.03, w); } },
  gate() { tone('sine', 90, 36, 0.6, 0.7); hiss(240, 0.6, 0.5, 0.6); hiss(2400, 5, 0.3, 0.1, 0.05); },
  win() { [392, 494, 587, 784, 988, 1175].forEach((f, i) => { tone('triangle', f, f, 0.6, 0.18, i * 0.13); tone('square', f, f, 0.3, 0.03, i * 0.13); }); },
  lose() { [294, 262, 220, 147].forEach((f, i) => tone('triangle', f, f * 0.98, 0.7, 0.22, i * 0.24)); },
  bird() { const f = 2300 + Math.random() * 1400; for (let i = 0; i < 2 + Math.random() * 3; i++) tone('sine', f * (1 + Math.random() * 0.2), f * 0.86, 0.07, 0.018, i * 0.11); },
};
