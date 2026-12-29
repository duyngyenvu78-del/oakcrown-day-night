// Âm thanh tổng hợp bằng Web Audio, không tệp ngoài.
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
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
  if (!on && ctx) void ctx.suspend();
}

function tone(freq: number, dur: number, gain: number, type: OscillatorType = 'sine', delay = 0, endFreq = freq): void {
  const c = ensure();
  if (!c || !master) return;
  const t = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function hiss(dur: number, gain: number, from: number, to: number, q = 1.2): void {
  const c = ensure();
  if (!c || !master || !noise) return;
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
  src.connect(f).connect(g).connect(master);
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
  plotBell() {
    tone(988, 0.55, 0.16);
    tone(1480, 0.4, 0.07, 'sine', 0.03);
  },
};

export function haptic(on: boolean, ms = 12): void {
  // Chrome báo lỗi console nếu rung trước khi người dùng chạm lần nào
  if (on && typeof navigator !== 'undefined' && navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(ms);
}
