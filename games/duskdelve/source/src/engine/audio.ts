type Wave = OscillatorType;

/** Every sound is synthesised here; the game ships no audio files. */
class Sound {
  private ctx: AudioContext | null = null;
  private sfx!: GainNode;
  private music!: GainNode;
  private noise!: AudioBuffer;
  private last = new Map<string, number>();
  private step = 0;
  private nextAt = 0;
  private mood = -1;
  private tense = false;
  sfxVolume = 0.7;
  musicVolume = 0.45;

  /** Browsers only allow audio after a click or key press. */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const ctx = new AudioContext();
    this.ctx = ctx;
    this.wire(ctx);
    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.applyVolume();
    window.setInterval(() => this.schedule(), 60);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) void ctx.suspend();
      else void ctx.resume();
    });
  }
  /** Effects are squeezed on their own, so a big fight never pumps the music. */
  private wire(ctx: BaseAudioContext) {
    const ceiling = ctx.createDynamicsCompressor();
    ceiling.threshold.value = -4;
    ceiling.knee.value = 0;
    ceiling.ratio.value = 20;
    ceiling.attack.value = 0.002;
    ceiling.connect(ctx.destination);
    const squeeze = ctx.createDynamicsCompressor();
    squeeze.threshold.value = -18;
    squeeze.knee.value = 12;
    squeeze.ratio.value = 5;
    squeeze.connect(ceiling);
    this.sfx = ctx.createGain();
    this.music = ctx.createGain();
    this.sfx.connect(squeeze);
    this.music.connect(ceiling);
  }
  applyVolume() {
    if (!this.ctx) return;
    this.sfx.gain.value = this.sfxVolume * 0.5;
    this.music.gain.value = this.musicVolume * 0.32;
  }

  private tone(wave: Wave, from: number, to: number, dur: number, vol: number, delay = 0, out = this.sfx) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = wave;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  private hiss(freq: number, to: number, dur: number, vol: number, delay = 0, out = this.sfx) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const s = ctx.createBufferSource();
    s.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 0.8;
    f.frequency.setValueAtTime(freq, t);
    f.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f).connect(g).connect(out);
    s.start(t, Math.random() * 0.5, dur + 0.02);
  }

  play(name: keyof typeof SFX, gap = 0.035) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    if (now - (this.last.get(name) ?? -1) < gap) return;
    this.last.set(name, now);
    SFX[name](
      (...a) => this.tone(...a),
      (...a) => this.hiss(...a),
      0.94 + Math.random() * 0.12,
    );
  }

  /** mood: -1 silent, 0..2 one per biome, 3 camp, 4 boss. */
  setMusic(mood: number, tense = false) {
    this.tense = tense;
    if (mood !== this.mood) {
      this.mood = mood;
      this.step = 0;
    }
  }

  private schedule() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || this.mood < 0) return;
    if (this.nextAt < ctx.currentTime) this.nextAt = ctx.currentTime + 0.05;
    const song = SONGS[this.mood];
    const len = 60 / (this.tense ? song.bpm * 1.18 : song.bpm) / 4;
    while (this.nextAt < ctx.currentTime + 0.18) {
      const at = this.nextAt - ctx.currentTime;
      const s = this.step % 16;
      const bar = Math.floor(this.step / 16);
      const root = song.root + song.chords[bar % song.chords.length];
      const note = (deg: number) => {
        const n = song.scale.length;
        const oct = Math.floor(deg / n);
        return 440 * 2 ** ((root + song.scale[((deg % n) + n) % n] + oct * 12 - 69) / 12);
      };
      if (s % 8 === 0 || (this.tense && s % 4 === 2)) this.tone('triangle', note(0) / 2, note(0) / 2, len * 5, 0.5, at, this.music);
      // The melody comes from a tiny hash of the bar, so it wanders without repeating too soon.
      const h = Math.abs(Math.sin((bar * 16 + s) * 12.9898 + song.root) * 43758.5453) % 1;
      if (h < song.density && s % 2 === 0) {
        const f = note(Math.floor(h * 997) % 8);
        this.tone(song.lead, f * 2, f * 2, len * 6, 0.13, at, this.music);
        this.tone('sine', f * 2, f * 2, len * 8, 0.06, at + len * 3, this.music);
      }
      if (s % 4 === 0) this.tone('sine', note([0, 2, 4, 2][s / 4]), note([0, 2, 4, 2][s / 4]), len * 4, 0.16, at, this.music);
      if (this.tense) {
        if (s % 8 === 0) this.tone('sine', 120, 40, 0.16, 0.8, at, this.music);
        if (s % 8 === 4) this.hiss(1800, 900, 0.12, 0.35, at, this.music);
        if (s % 2 === 0) this.hiss(7000, 6000, 0.03, 0.12, at, this.music);
      }
      this.step++;
      this.nextAt += len;
    }
  }
}

const SONGS: { bpm: number; root: number; scale: number[]; chords: number[]; density: number; lead: Wave }[] = [
  { bpm: 88, root: 50, scale: [0, 2, 3, 7, 9], chords: [0, 0, 5, -2], density: 0.42, lead: 'triangle' },
  { bpm: 96, root: 45, scale: [0, 1, 5, 7, 8], chords: [0, 1, 0, -4], density: 0.4, lead: 'square' },
  { bpm: 76, root: 52, scale: [0, 3, 5, 7, 10], chords: [0, -4, 3, -2], density: 0.38, lead: 'sine' },
  { bpm: 72, root: 55, scale: [0, 2, 4, 7, 9], chords: [0, -3, 5, 0], density: 0.4, lead: 'triangle' },
  { bpm: 104, root: 43, scale: [0, 1, 3, 7, 8], chords: [0, 0, 1, -2, 0, 3, 1, -4], density: 0.62, lead: 'sawtooth' },
];

type Tone = (wave: Wave, from: number, to: number, dur: number, vol: number, delay?: number) => void;
type Hiss = (freq: number, to: number, dur: number, vol: number, delay?: number) => void;
export const SFX = {
  swing: (_t: Tone, h: Hiss, p: number) => h(900 * p, 2600 * p, 0.13, 1),
  slam: (t: Tone, h: Hiss, p: number) => (t('sine', 150 * p, 34, 0.38, 0.68), h(700, 140, 0.3, 0.8)),
  bow: (t: Tone, h: Hiss, p: number) => (t('triangle', 520 * p, 170, 0.09, 0.35), h(3200, 1300, 0.07, 0.25)),
  flame: (_t: Tone, h: Hiss, p: number) => h(700 * p, 380 * p, 0.2, 0.75),
  zap: (t: Tone, h: Hiss, p: number) => (t('sawtooth', 1500 * p, 240, 0.09, 0.2), h(5200 * p, 2200, 0.08, 0.6)),
  heavy: (t: Tone, h: Hiss, p: number) => (t('triangle', 260 * p, 70, 0.14, 0.5), h(2400, 700, 0.1, 0.4)),
  cast: (t: Tone, h: Hiss, p: number) => (t('sawtooth', 300 * p, 620 * p, 0.1, 0.2), h(1200, 2400, 0.12, 0.6)),
  boom: (t: Tone, h: Hiss, p: number) => (t('sine', 190 * p, 40, 0.3, 0.48), h(1200, 180, 0.32, 0.8)),
  hit: (t: Tone, h: Hiss, p: number) => (t('square', 240 * p, 110, 0.06, 0.22), h(2200 * p, 900, 0.05, 0.6)),
  crit: (t: Tone, h: Hiss, p: number) => (t('square', 520 * p, 160, 0.1, 0.22), h(3400, 900, 0.1, 0.5)),
  hurt: (t: Tone, h: Hiss, p: number) => (t('sawtooth', 260 * p, 80, 0.2, 0.4), h(800, 300, 0.15, 0.4)),
  shot: (t: Tone, _h: Hiss, p: number) => t('triangle', 420 * p, 210, 0.11, 0.22),
  parry: (t: Tone, _h: Hiss, p: number) => (t('sine', 1500 * p, 1900, 0.09, 0.22), t('sine', 2250 * p, 2300, 0.12, 0.12)),
  dodge: (_t: Tone, h: Hiss, p: number) => h(500 * p, 1700, 0.18, 0.9),
  coin: (t: Tone, _h: Hiss, p: number) => (t('square', 990 * p, 990 * p, 0.05, 0.09), t('square', 1480 * p, 1480 * p, 0.1, 0.09, 0.05)),
  orb: (t: Tone, _h: Hiss, p: number) => t('sine', 560 * p, 980, 0.14, 0.25),
  item: (t: Tone) => [523, 659, 784].forEach((f, i) => t('triangle', f, f, 0.18, 0.28, i * 0.06)),
  rare: (t: Tone) => [523, 784, 1047, 1319].forEach((f, i) => t('triangle', f, f, 0.34, 0.3, i * 0.08)),
  level: (t: Tone) => [392, 523, 659, 1047].forEach((f, i) => t('square', f, f, 0.24, 0.13, i * 0.09)),
  potion: (t: Tone) => [330, 440, 590].forEach((f, i) => t('sine', f, f * 1.2, 0.13, 0.35, i * 0.07)),
  gate: (t: Tone, h: Hiss) => (t('square', 90, 55, 0.24, 0.3), h(500, 200, 0.25, 0.5)),
  clear: (t: Tone) => [440, 554, 659].forEach((f, i) => t('triangle', f, f, 0.3, 0.26, i * 0.1)),
  chest: (t: Tone, h: Hiss) => (h(900, 300, 0.2, 0.4), [659, 880, 1175].forEach((f, i) => t('sine', f, f, 0.3, 0.25, 0.1 + i * 0.07))),
  portal: (t: Tone, h: Hiss) => (t('sine', 120, 900, 0.7, 0.3), h(400, 3000, 0.7, 0.3)),
  wind: (t: Tone, h: Hiss, p: number) => [0, 1, 2, 3].forEach((i) => (h(3600 * p, 2400, 0.03, 0.5, i * 0.055), t('square', (420 + i * 90) * p, (460 + i * 90) * p, 0.035, 0.09, i * 0.055))),
  spring: (t: Tone, h: Hiss, p: number) => (t('sine', 180 * p, 720, 0.12, 0.4), [0, 1, 2, 3].forEach((i) => t('triangle', (640 - i * 70) * p, (420 - i * 50) * p, 0.08, 0.26 - i * 0.05, 0.12 + i * 0.075)), h(2600, 900, 0.1, 0.3)),
  clink: (t: Tone, _h: Hiss, p: number) => (t('triangle', 1900 * p, 1500, 0.05, 0.12), t('sine', 2900 * p, 2700, 0.07, 0.06)),
  toll: (t: Tone) => ([1, 2.02, 2.76, 4.1].forEach((k, i) => t('sine', 156 * k, 155 * k, 1.6 - i * 0.3, 0.24 / (i + 1))), t('square', 620, 300, 0.03, 0.1)),
  heart: (t: Tone) => (t('sine', 78, 44, 0.13, 0.6), t('sine', 70, 40, 0.15, 0.45, 0.2)),
  warn: (t: Tone) => t('square', 330, 330, 0.09, 0.22),
  roar: (t: Tone, h: Hiss) => (t('sawtooth', 130, 48, 0.9, 0.42), h(500, 120, 0.9, 0.7)),
  click: (t: Tone) => t('square', 660, 880, 0.045, 0.1),
  deny: (t: Tone) => t('square', 170, 130, 0.12, 0.15),
  death: (t: Tone) => [392, 330, 262, 196].forEach((f, i) => t('triangle', f, f * 0.97, 0.4, 0.3, i * 0.19)),
};
export const audio = new Sound();
