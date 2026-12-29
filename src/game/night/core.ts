// Hàm nền của combat: sự kiện, ngẫu nhiên có seed, tạo quái.
import type { CaveDir } from '../types';
import type { Enemy, EnemyKind, NightEventType, NightState } from './types';

export const dist = (ax: number, az: number, bx: number, bz: number) => Math.hypot(ax - bx, az - bz);
export const emit = (s: NightState, type: NightEventType, x = 0, z = 0, n = 0) => void s.events.push({ type, x, z, n });
export function random(s: { seed: number }): number {
  s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0;
  return s.seed / 4294967296;
}
export const aliveCount = (s: NightState) => s.enemies.reduce((n, e) => n + (e.alive ? 1 : 0), 0);

export function makeEnemy(s: NightState, kind: EnemyKind, x: number, z: number, dir: CaveDir, hp: number, spawnAt: number, index = 0): Enemy {
  return {
    id: s.enemies.length, kind, x, z, yaw: Math.atan2(-x, -z), hp, maxHp: hp, alive: false, spawnAt, dir, state: 'walk', timer: 0, cooldown: 0,
    special: 3 + random(s) * 2, stun: 0, root: 0, slow: 0, kx: 0, kz: 0, tx: 0, tz: 0, flash: 0, revealed: kind !== 'smoke_marten',
    flank: kind === 'shadow_wolf' && index % 3 === 2, stolen: 0, exposed: 0, dashHit: 0, cocoon: 0, casts: 0,
  };
}

/** Quái được gọi giữa trận: vào sân ngay. Tái dùng chỗ của quái đã chết để không phình mảng. */
export function summon(s: NightState, kind: EnemyKind, x: number, z: number, dir: CaveDir): Enemy | null {
  const e = makeEnemy(s, kind, x, z, dir, Math.round(s.stats[kind].hp * s.hpScale), -1);
  e.alive = true;
  const free = s.enemies.findIndex((o) => !o.alive && o.spawnAt < 0 && o !== s.boss);
  if (free >= 0) {
    e.id = free;
    s.enemies[free] = e;
  } else if (s.enemies.length < 500) s.enemies.push(e);
  else return null;
  return e;
}
