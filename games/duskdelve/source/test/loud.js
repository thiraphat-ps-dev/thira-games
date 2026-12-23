// Dev-only: peak and loudness of every sound effect, rendered offline.
//   (await import('/test/loud.js')).loud()
import { audio, SFX } from '/src/engine/audio.ts';

export async function loud() {
  const kept = ['ctx', 'sfx', 'music', 'noise'].map((k) => [k, audio[k]]);
  const out = [];
  for (const name of Object.keys(SFX)) {
    const ctx = new OfflineAudioContext(1, 48000 * 1.2, 48000);
    audio.ctx = ctx;
    audio.sfx = ctx.createGain();
    audio.sfx.connect(ctx.destination);
    audio.noise = ctx.createBuffer(1, 48000, 48000);
    const d = audio.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    SFX[name]((...a) => audio.tone(...a), (...a) => audio.hiss(...a), 1);
    const x = (await ctx.startRendering()).getChannelData(0);
    let peak = 0;
    let best = 0;
    // Loudest 100 ms, which is about what the ear judges a short sound by.
    for (let i = 0; i < x.length; i += 480) {
      let e = 0;
      for (let k = i; k < Math.min(x.length, i + 4800); k++) e += x[k] * x[k];
      best = Math.max(best, e / 4800);
    }
    for (const v of x) peak = Math.max(peak, Math.abs(v));
    out.push([name, +(10 * Math.log10(best)).toFixed(1), +peak.toFixed(2)]);
  }
  for (const [k, v] of kept) audio[k] = v;
  return out.sort((a, b) => b[1] - a[1]).map((r) => r.join(' ')).join(' | ');
}
