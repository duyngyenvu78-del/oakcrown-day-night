// Âm thanh tổng hợp bằng Web Audio, không tệp ngoài.
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
/** bus hiệu ứng và bus nhạc/âm nền: hai thanh trượt riêng */
let sfxBus: GainNode | null = null;
let musicBus: GainNode | null = null;
const volume = { music: 0.7, sfx: 1 };
let noise: AudioBuffer | null = null;
let enabled = true;

function ensure(): AudioContext | null {
  if (!enabled) return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    sfxBus = ctx.createGain();
    sfxBus.gain.value = volume.sfx;
    sfxBus.connect(master);
    musicBus = ctx.createGain();
    musicBus.gain.value = volume.music;
    musicBus.connect(master);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** iOS chỉ cho phát sau lần chạm đầu tiên. */
export function installAudioUnlock(): () => void {
  const unlock = () => void ensure();
  window.addEventListener('pointerdown', unlock, { once: true, capture: true });
  return () => window.removeEventListener('pointerdown', unlock, { capture: true });
}

export function setSoundEnabled(on: boolean): void {
  enabled = on;
  if (ctx) void (on ? ctx.resume() : ctx.suspend());
}

export function setVolumes(music: number, sfxLevel: number): void {
  volume.music = music;
  volume.sfx = sfxLevel;
  if (!ctx) return;
  musicBus!.gain.setTargetAtTime(music, ctx.currentTime, 0.05);
  sfxBus!.gain.setTargetAtTime(sfxLevel, ctx.currentTime, 0.05);
}

/** Cho âm nền: chỉ trả về khi đã được mở khóa bằng một lần chạm và đang bật tiếng. */
export function musicOutput(): { ctx: AudioContext; out: GainNode; noise: AudioBuffer } | null {
  return enabled && ctx && ctx.state === 'running' && musicBus && noise ? { ctx, out: musicBus, noise } : null;
}
export const suspendAudio = () => void (ctx?.state === 'running' && ctx.suspend());
export const resumeAudio = () => void (enabled && ctx?.state === 'suspended' && ctx.resume());

function tone(freq: number, dur: number, gain: number, type: OscillatorType = 'sine', delay = 0, endFreq = freq): void {
  const c = ensure();
  if (!c || !sfxBus) return;
  const t = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(sfxBus);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function hiss(dur: number, gain: number, from: number, to: number, q = 1.2): void {
  const c = ensure();
  if (!c || !sfxBus || !noise) return;
  const t = c.currentTime;
  const src = c.createBufferSource();
  src.buffer = noise;
  src.loop = true;
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = q;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + dur * 0.4);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(sfxBus);
  src.start(t);
  src.stop(t + dur + 0.02);
}

export const sfx = {
  woodClick() {
    tone(420, 0.09, 0.35, 'triangle', 0, 180);
    tone(860, 0.04, 0.12, 'sine', 0, 500);
  },
  swoosh() {
    hiss(0.35, 0.22, 300, 1600);
  },
  nightWind() {
    hiss(1.4, 0.16, 500, 220, 3);
    tone(330, 0.9, 0.05, 'sine', 0.2, 290);
  },
  morningBirds() {
    for (let i = 0; i < 3; i++) tone(1900 + i * 180, 0.11, 0.09, 'sine', i * 0.16, 2600 + i * 120);
  },
  openBell() {
    [523.25, 659.25, 783.99].forEach((f, i) => tone(f, 0.9, 0.13, 'sine', i * 0.09));
  },
  stake() {
    tone(190, 0.14, 0.5, 'triangle', 0, 70);
    tone(150, 0.12, 0.35, 'triangle', 0.13, 60);
    hiss(0.12, 0.2, 900, 400);
  },
  upgrade() {
    [392, 493.88, 587.33, 783.99].forEach((f, i) => tone(f, 0.7, 0.12, 'triangle', i * 0.06));
  },
  coins() {
    for (let i = 0; i < 7; i++) tone(1200 + (i % 3) * 260, 0.12, 0.1, 'sine', i * 0.11, 900);
  },
  undo() {
    tone(520, 0.2, 0.2, 'triangle', 0, 220);
  },
  error() {
    tone(160, 0.14, 0.25, 'square', 0, 130);
    tone(140, 0.16, 0.2, 'square', 0.15, 110);
  },
  /** tù và trầm báo hoàng hôn */
  horn() {
    tone(110, 1.8, 0.28, 'sawtooth', 0, 104);
    tone(164.8, 1.8, 0.14, 'sawtooth', 0.05, 156);
    tone(220, 1.5, 0.08, 'triangle', 0.1, 208);
  },
  slash() {
    hiss(0.14, 0.2, 2600, 900, 2);
  },
  bow() {
    tone(620, 0.09, 0.12, 'triangle', 0, 240);
    hiss(0.08, 0.06, 1800, 3200);
  },
  shield() {
    tone(240, 0.1, 0.16, 'square', 0, 130);
    hiss(0.07, 0.1, 1200, 700);
  },
  /** heo khịt mũi lấy đà */
  snort() {
    hiss(0.28, 0.3, 420, 180, 4);
    tone(95, 0.4, 0.2, 'sawtooth', 0.12, 70);
  },
  thud() {
    tone(80, 0.45, 0.55, 'sine', 0, 38);
    hiss(0.25, 0.22, 500, 140);
  },
  bat() {
    for (let i = 0; i < 4; i++) tone(2400 - i * 160, 0.05, 0.05, 'triangle', i * 0.07, 1500);
  },
  roar() {
    tone(190, 0.8, 0.35, 'sawtooth', 0, 70);
    tone(285, 0.7, 0.18, 'sawtooth', 0.03, 100);
    hiss(0.7, 0.3, 900, 220, 0.8);
  },
  rain() {
    for (let i = 0; i < 9; i++) tone(2000 + (i % 3) * 420, 0.18, 0.05, 'sine', i * 0.11, 500);
    hiss(1.2, 0.22, 3200, 800, 1.5);
  },
  /** trống báo Lâu Đài trúng đòn */
  drum() {
    tone(120, 0.2, 0.4, 'sine', 0, 55);
  },
  victory() {
    [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i === 4 ? 1.1 : 0.3, 0.16, 'triangle', i * 0.15));
  },
  defeat() {
    [330, 262, 196, 147].forEach((f, i) => tone(f, 0.6, 0.18, 'sawtooth', i * 0.28, f * 0.96));
  },
  plotBell() {
    tone(988, 0.55, 0.16);
    tone(1480, 0.4, 0.07, 'sine', 0.03);
  },
};
