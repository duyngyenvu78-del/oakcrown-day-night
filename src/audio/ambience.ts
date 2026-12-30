// Âm nền tổng hợp Ngày / Hoàng Hôn / Đêm / Boss / Bình Minh. Không tệp ngoài.
// Lịch nốt nhìn trước 0.4s nên dừng là im ngay; đổi cảnh thì crossfade ~3s.
import { musicOutput, resumeAudio, suspendAudio } from './sound';

export type Mood = 'day' | 'dusk' | 'calm' | 'battle' | 'boss' | 'dawn';
export const MOODS: readonly Mood[] = ['day', 'dusk', 'calm', 'battle', 'boss', 'dawn'];
const FADE = 3;
const AHEAD = 0.4;
const WIND: Record<Mood, [gain: number, cutoff: number]> = {
  day: [0.05, 700], dusk: [0.13, 520], calm: [0.08, 420], battle: [0.07, 380], boss: [0.09, 340], dawn: [0.05, 900],
};
/** ngũ cung Đô: C D E G A */
const PENTA = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25];

interface Layer {
  mood: Mood;
  gain: GainNode;
  /** nhịp kế tiếp (giây của AudioContext) và số thứ tự */
  next: number;
  step: number;
  /** tiếng động vật / chuông thưa */
  cue: number;
}

let target: Mood | null = null;
let paused = false;
let layer: Layer | null = null;
let timer: ReturnType<typeof setInterval> | null = null;
let wind: { gain: GainNode; filter: BiquadFilterNode; src: AudioBufferSourceNode } | null = null;

function note(ctx: AudioContext, out: AudioNode, at: number, freq: number, dur: number, gain: number, type: OscillatorType = 'sine', endFreq = freq, attack = 0.02): void {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(endFreq, at + dur);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(g).connect(out);
  osc.start(at);
  osc.stop(at + dur + 0.05);
}

/** sáo / harp gỗ: nốt cơ bản và một bồi âm mỏng */
function pluck(ctx: AudioContext, out: AudioNode, at: number, freq: number, gain: number): void {
  note(ctx, out, at, freq, 1.6, gain, 'triangle');
  note(ctx, out, at, freq * 2, 0.7, gain * 0.25);
}
const drum = (ctx: AudioContext, out: AudioNode, at: number, gain: number, from = 110) => note(ctx, out, at, from, 0.32, gain, 'sine', from * 0.42, 0.006);
const rim = (ctx: AudioContext, out: AudioNode, at: number, gain: number) => note(ctx, out, at, 420, 0.07, gain, 'triangle', 190, 0.003);

const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]!;

/** một nhịp của mỗi cảnh; trả về độ dài nhịp (giây) */
function beat(ctx: AudioContext, l: Layer): number {
  const { gain: out, next: at, step: n } = l;
  const cue = at >= l.cue;
  switch (l.mood) {
    case 'day': {
      if (n % 8 === 0) for (const f of pick([[130.81, 196], [146.83, 220], [110, 164.81]])) note(ctx, out, at, f, 6.5, 0.045, 'sine', f, 1.6);
      if (Math.random() < 0.62) pluck(ctx, out, at, pick(PENTA), 0.075);
      if (cue) {
        const base = 1900 + Math.random() * 900;
        for (let i = 0; i < 3; i++) note(ctx, out, at + i * 0.13, base + i * 90, 0.09, 0.035, 'sine', base * 1.35);
        l.cue = at + 4 + Math.random() * 6;
      }
      return 0.75;
    }
    case 'dusk': {
      // tù và trầm và nhịp trống dạo
      if (n % 12 === 0) for (const [f, g] of [[98, 0.11], [146.83, 0.05]] as const) note(ctx, out, at, f, 3.4, g, 'sawtooth', f * 0.96, 0.7);
      if (n % 4 === 0) drum(ctx, out, at, 0.16, 90);
      if (n % 4 === 3) drum(ctx, out, at, 0.08, 90);
      if (Math.random() < 0.22) pluck(ctx, out, at, pick([220, 261.63, 329.63]), 0.05);
      return 0.5;
    }
    case 'calm': {
      if (n % 8 === 0) for (const f of [110, 164.81]) note(ctx, out, at, f, 6, 0.04, 'sine', f, 2);
      if (cue) {
        if (Math.random() < 0.6) {
          // cú xa
          note(ctx, out, at, 390, 0.35, 0.06, 'sine', 360, 0.08);
          note(ctx, out, at + 0.55, 360, 0.6, 0.07, 'sine', 320, 0.08);
        } else {
          // sói xa
          note(ctx, out, at, 280, 1.1, 0.03, 'triangle', 520, 0.3);
          note(ctx, out, at + 1.05, 520, 1.8, 0.03, 'triangle', 310, 0.1);
        }
        l.cue = at + 7 + Math.random() * 8;
      }
      return 0.8;
    }
    case 'battle':
    case 'boss': {
      const boss = l.mood === 'boss';
      const s = n % 8;
      if (s === 0 || s === 3 || s === 4) drum(ctx, out, at, s === 0 ? 0.24 : 0.14);
      if (s === 2 || s === 6) rim(ctx, out, at, 0.06);
      if (boss && s % 2 === 1) drum(ctx, out, at, 0.09, 80);
      if (boss && n % 2 === 0) note(ctx, out, at, [55, 55, 65.41, 49][Math.floor(n / 4) % 4]!, 0.34, 0.14, 'sawtooth');
      if (n % 16 === 0) for (const f of boss ? [110, 155.56] : [110, 164.81]) note(ctx, out, at, f, boss ? 2.4 : 3.4, 0.035, 'sawtooth', f, 1);
      if (!boss && cue) {
        note(ctx, out, at, 390, 0.35, 0.04, 'sine', 350, 0.08);
        l.cue = at + 8 + Math.random() * 6;
      }
      return boss ? 0.24 : 0.3;
    }
    case 'dawn': {
      // kèn sáng êm rồi chuông sồi ngân
      if (n === 0) [261.63, 329.63, 392, 523.25].forEach((f, i) => note(ctx, out, at + i * 0.22, f, 3.6, 0.055, 'triangle', f, 0.35));
      else if (n % 3 === 0) {
        const f = pick([1046.5, 1318.5, 1567.98]);
        note(ctx, out, at, f, 2.2, 0.035);
        note(ctx, out, at, f * 2.76, 0.6, 0.01);
      }
      return 0.6;
    }
  }
}

function fadeOut(ctx: AudioContext, l: Layer, seconds: number): void {
  l.gain.gain.cancelScheduledValues(ctx.currentTime);
  l.gain.gain.setValueAtTime(l.gain.gain.value, ctx.currentTime);
  l.gain.gain.linearRampToValueAtTime(0, ctx.currentTime + seconds);
  setTimeout(() => l.gain.disconnect(), (seconds + 0.2) * 1000);
}

function silence(seconds: number): void {
  const audio = musicOutput();
  if (!audio) return;
  if (layer) fadeOut(audio.ctx, layer, seconds);
  layer = null;
  wind?.gain.gain.setTargetAtTime(0, audio.ctx.currentTime, seconds / 3);
}

function tick(): void {
  const audio = musicOutput();
  if (!audio || paused || !target || document.hidden) return;
  const { ctx, out, noise } = audio;
  const now = ctx.currentTime;
  if (!wind) {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    const gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(out);
    src.start();
    wind = { gain, filter, src };
  }
  // gió phập phồng chậm
  const [level, cutoff] = WIND[target];
  wind.gain.gain.setTargetAtTime(level * (1 + 0.35 * Math.sin(now * 0.7)), now, FADE / 3);
  wind.filter.frequency.setTargetAtTime(cutoff * (1 + 0.2 * Math.sin(now * 0.43)), now, FADE / 3);
  if (layer?.mood !== target) {
    if (layer) fadeOut(ctx, layer, FADE);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(1, now + (layer ? FADE : 1));
    gain.connect(out);
    layer = { mood: target, gain, next: now + 0.05, step: 0, cue: now + 2 };
  }
  if (layer.next < now) layer.next = now + 0.05;
  while (layer.next < now + AHEAD) {
    layer.next += beat(ctx, layer);
    layer.step++;
  }
}

export const ambience = {
  set(mood: Mood | null): void {
    target = mood;
    if (!mood) silence(1);
    else tick();
  },
  /** tạm dừng trận: im ngay, tiếp tục thì vào lại nhẹ nhàng */
  setPaused(next: boolean): void {
    if (paused === next) return;
    paused = next;
    if (next) silence(0.25);
  },
  /** bật lịch nốt và dừng sạch khi ẩn tab */
  install(): () => void {
    timer ??= setInterval(tick, 100);
    const visibility = () => (document.hidden ? suspendAudio() : resumeAudio());
    document.addEventListener('visibilitychange', visibility);
    return () => {
      document.removeEventListener('visibilitychange', visibility);
      silence(0.1);
      wind?.src.stop();
      wind = null;
      if (timer) clearInterval(timer);
      timer = null;
    };
  },
};
