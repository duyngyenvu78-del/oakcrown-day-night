// Chạy nightSim theo bước cố định trong vòng lặp của cảnh 3D; gom input, phát âm thanh, báo HUD.
import { sfx } from '../audio/sound';
import { haptics } from '../haptics';
import { createNight, idleInput, isBoss, STEP, stepNightCombat, type NightEvent, type NightInput, type NightState } from '../game/night/nightSim';
import type { BossId } from '../game/types';
import type { NightSetup } from '../game/daySim';
import type { OffscreenMark } from '../scene/combat';

export const SLOWMO_SECONDS = 0.9;
export type NightAction = 'attack' | 'dash' | 'roar' | 'rain' | 'repair' | 'trap';
export type NightToast = { key: 'warnBat' | 'warnBoar' | 'warnMarten' | 'warnStag' | 'warnBoss'; boss?: BossId; seq: number } | null;

const SOUND: Partial<Record<NightEvent['type'], () => void>> = {
  slash: sfx.slash, bow: sfx.bow, shield: sfx.shield, snort: sfx.snort, thud: sfx.thud, stomp: sfx.thud, bat: sfx.bat, roar: sfx.roar,
  rain: sfx.rain, drum: sfx.drum, dash: sfx.swoosh, trap: sfx.stake, repair: sfx.stake, refund: sfx.coins, steal: sfx.error,
  collapse: sfx.undo, bell: sfx.openBell, won: sfx.victory, lost: sfx.defeat,
  summon: sfx.bat, mist: sfx.snort, blink: sfx.swoosh, freeze: sfx.openBell, phase: sfx.horn, gust: sfx.nightWind, quake: sfx.thud,
  bastion: sfx.upgrade, herb: sfx.morningBirds, moon: sfx.openBell, wings: sfx.upgrade, snare: sfx.stake, cocoon: sfx.thud, shards: sfx.victory,
};
/** giãn cách tối thiểu để âm không chồng thành tiếng ồn (giây) */
const GAP: Partial<Record<NightEvent['type'], number>> = { bow: 0.12, shield: 0.18, drum: 0.3, slash: 0.1, bat: 1.2 };

export class NightRunner {
  readonly state: NightState;
  private input = idleInput();
  private stick = { x: 0, y: 0 };
  private keys = new Set<string>();
  private queued = new Set<NightAction>();
  private acc = 0;
  private hudClock = 0;
  private endClock = 0;
  private ended = false;
  private heard = new Map<string, number>();
  private warned = new Set<string>();
  paused = false;
  /** sự kiện chờ vẽ khi tua trận lúc đang đóng băng (chụp ảnh QA) */
  private backlog: { events: NightEvent[]; dt: number } | null = null;
  marks: OffscreenMark[] = [];
  /** chế độ quay video: máy tự điều khiển tướng */
  autopilot: ((state: NightState, input: NightInput) => void) | null = null;
  toast: NightToast = null;
  onHud: () => void = () => {};
  onEnd: (result: 'won' | 'lost') => void = () => {};

  constructor(
    setup: NightSetup,
    gold: number,
    seed: number,
  ) {
    this.state = createNight(setup, gold, seed);
  }

  setStick(x: number, y: number): void {
    this.stick.x = x;
    this.stick.y = y;
  }
  setKey(code: string, down: boolean): void {
    if (down) this.keys.add(code);
    else this.keys.delete(code);
  }
  press(action: NightAction): void {
    if (!this.paused) this.queued.add(action);
  }
  releaseAll(): void {
    this.keys.clear();
    this.stick.x = this.stick.y = 0;
  }

  private axis(): [number, number] {
    const k = (a: string, b: string) => (this.keys.has(a) || this.keys.has(b) ? 1 : 0);
    const x = this.stick.x + k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft');
    const y = this.stick.y + k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp');
    const len = Math.hypot(x, y);
    return len > 1 ? [x / len, y / len] : [x, y];
  }

  /** tua câm (không vẽ, không âm) để vào cảnh giữa trận */
  warp(seconds: number): void {
    const input = idleInput();
    for (let t = 0; t < seconds && this.state.result === 'running'; t += STEP) {
      this.autopilot?.(this.state, input);
      stepNightCombat(this.state, STEP, input);
    }
    this.state.events.length = 0;
  }

  /** chỉ phiên ?qa=1: tua trận rồi đóng băng khung hình */
  qaStep(seconds: number, action?: NightAction): void {
    this.paused = true;
    const input = idleInput();
    if (action) input[action] = true;
    for (let t = 0; t < seconds && this.state.result === 'running'; t += STEP) {
      stepNightCombat(this.state, STEP, input);
      if (action) input[action] = false;
    }
    const events = this.state.events.splice(0);
    this.backlog = { events: events.filter((e) => ['roar', 'rain', 'hit', 'quake', 'moon', 'summon', 'freeze', 'shards', 'snare'].includes(e.type)).slice(-12), dt: Math.min(seconds, 0.18) };
    this.react(events, 1);
    this.onHud();
  }

  /** @returns sự kiện của khung hình này và bước thời gian cho hiệu ứng (nhỏ lại khi slow-motion) */
  frame(real: number, az: number): { events: NightEvent[]; dt: number } {
    const s = this.state;
    if (this.paused) {
      const held = this.backlog ?? { events: [], dt: 0 };
      this.backlog = null;
      return held;
    }
    const [jx, jy] = this.axis();
    // màn hình → thế giới theo phương vị camera
    this.input.mx = Math.cos(az) * jx + Math.sin(az) * jy;
    this.input.mz = -Math.sin(az) * jx + Math.cos(az) * jy;
    this.acc = Math.min(this.acc + real, STEP * 8);
    while (this.acc >= STEP && s.result === 'running') {
      this.acc -= STEP;
      for (const a of ['attack', 'dash', 'roar', 'rain', 'repair', 'trap'] as const) this.input[a] = this.queued.has(a);
      this.queued.clear();
      this.autopilot?.(s, this.input);
      stepNightCombat(s, STEP, this.input);
    }
    const events = s.events.splice(0);
    this.react(events, real);
    let dt = real;
    if (s.result !== 'running') {
      dt = real * 0.3; // slow-mo đón rạng đông
      this.endClock += real;
      // trận cuối: chờ 5 tia sáng bừng lên
      const hold = s.result === 'won' && s.boss?.kind === 'eclipse_beast' ? SLOWMO_SECONDS * 3 : SLOWMO_SECONDS;
      if (!this.ended && this.endClock >= hold) {
        this.ended = true;
        this.onEnd(s.result);
      }
    }
    this.hudClock += real;
    if (this.hudClock >= 0.1) {
      this.hudClock = 0;
      this.onHud();
    }
    return { events, dt };
  }

  private react(events: NightEvent[], real: number): void {
    for (const [k, v] of this.heard) this.heard.set(k, v - real);
    for (const e of events) {
      const gap = GAP[e.type];
      if (gap) {
        if ((this.heard.get(e.type) ?? 0) > 0) continue;
        this.heard.set(e.type, gap);
      }
      SOUND[e.type]?.();
      if (e.type === 'heroDown' || e.type === 'collapse') haptics.warning();
      else if (e.type === 'stomp' || e.type === 'quake') haptics.heavy();
      else if (e.type === 'thud' || e.type === 'roar') haptics.medium();
      else if (e.type === 'won') haptics.success();
    }
    // cảnh báo một lần cho mỗi loài nguy hiểm
    const warn = { bat: 'warnBat', boar: 'warnBoar', smoke_marten: 'warnMarten', ash_stag: 'warnStag' } as const;
    for (const e of this.state.enemies) {
      if (!e.alive || this.warned.has(e.kind)) continue;
      const boss = isBoss(e.kind) ? e.kind : undefined;
      const key = boss ? ('warnBoss' as const) : warn[e.kind as keyof typeof warn];
      if (!key) continue;
      this.warned.add(e.kind);
      this.toast = { key, boss, seq: (this.toast?.seq ?? 0) + 1 };
      break;
    }
  }
}
