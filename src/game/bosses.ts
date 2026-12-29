// 6 Đại Địch: chỉ số và cơ chế riêng. AI chạy trên NightState qua night/core.
import { CAVE_DISTANCE, CAVE_VECTORS } from './layout';
import type { BossId, CaveDir } from './types';
import { aliveCount, dist, emit, random, summon } from './night/core';
import type { Enemy, NightState } from './night/types';

export interface BossStats {
  hp: number;
  speed: number;
  dmg: number;
  rate: number;
  radius: number;
  armor: number;
  loot: number;
}
export const BOSS_STATS: Record<BossId, BossStats> = {
  iron_fang: { hp: 1500, speed: 1.5, dmg: 22, rate: 1.6, radius: 1.6, armor: 0.3, loot: 40 },
  night_dancer: { hp: 1700, speed: 1.4, dmg: 14, rate: 1.4, radius: 1.3, armor: 0.1, loot: 50 },
  smoke_monkey: { hp: 2100, speed: 2.3, dmg: 18, rate: 1.3, radius: 1.1, armor: 0.15, loot: 60 },
  frost_stag: { hp: 2600, speed: 1.2, dmg: 24, rate: 2.4, radius: 1.5, armor: 0.2, loot: 70 },
  black_crow: { hp: 2200, speed: 2.1, dmg: 26, rate: 1.4, radius: 1.4, armor: 0.2, loot: 80 },
  eclipse_beast: { hp: 3300, speed: 1, dmg: 28, rate: 2, radius: 2, armor: 0.2, loot: 150 },
};

export const DANCER = { every: 9, veil: 5, bats: 3, range: 0.6, dip: 3 } as const;
export const MONKEY = { steal: 40, leap: 1.6 } as const;
export const STAG = { every: 11, windup: 2, freeze: 4, targets: 2, range: 8.5 } as const;
export const CROW = { every: 11, cocoon: 150, reduce: 0.4, shades: 2, exposed: 4 } as const;
export const ECLIPSE = { every: 12, lockWindup: 1.6, lock: 5, p2: 2 / 3, p3: 1 / 3, core: 6.2 } as const;
/** trần số quái cùng lúc khi Boss còn triệu hồi */
const SUMMON_CAP = 28;

const OPPOSITE: Record<CaveDir, CaveDir> = { north: 'south', south: 'north', east: 'west', west: 'east' };

export const eclipsePhase = (e: Enemy): 1 | 2 | 3 => (e.hp > e.maxHp * ECLIPSE.p2 ? 1 : e.hp > e.maxHp * ECLIPSE.p3 ? 2 : 3);
/** góc phần tư 0..3 theo dấu toạ độ: (+x,+z) (−x,+z) (−x,−z) (+x,−z) */
export const quadrantOf = (x: number, z: number) => (z >= 0 ? (x >= 0 ? 0 : 1) : x < 0 ? 2 : 3);

function summonPack(s: NightState, boss: Enemy, kinds: ('shadow_wolf' | 'bat' | 'boar' | 'ash_stag')[], dirs: CaveDir[], at?: { x: number; z: number }): void {
  kinds.forEach((kind, i) => {
    if (aliveCount(s) >= SUMMON_CAP) return;
    const dir = dirs[i % dirs.length]!;
    const [dx, dz] = CAVE_VECTORS[dir];
    const x = at ? at.x + (random(s) - 0.5) * 2 : dx * (CAVE_DISTANCE - 0.8) + dz * (random(s) - 0.5) * 2;
    const z = at ? at.z + (random(s) - 0.5) * 2 : dz * (CAVE_DISTANCE - 0.8) + dx * (random(s) - 0.5) * 2;
    summon(s, kind, x, z, dir);
  });
  emit(s, 'summon', boss.x, boss.z);
}

/** Đổi sang làn khác, giữ nguyên khoảng cách tới Cây Sồi. */
function switchLane(s: NightState, e: Enemy): void {
  const dirs = (['north', 'east', 'south', 'west'] as const).filter((d) => d !== e.dir && s.dirs.includes(d));
  const next = dirs.length ? dirs[Math.floor(random(s) * dirs.length)]! : OPPOSITE[e.dir];
  const r = Math.min(13, Math.max(8, Math.hypot(e.x, e.z)));
  e.dir = next;
  e.x = CAVE_VECTORS[next][0] * r;
  e.z = CAVE_VECTORS[next][1] * r;
  e.yaw = Math.atan2(-e.x, -e.z);
}

/**
 * Chiêu riêng của Boss. Trả về true nếu Boss đang bận (không di chuyển/đánh thường ở bước này).
 * Nanh Sắt dùng cú húc/giậm trong nightSim.
 */
export function updateBoss(s: NightState, e: Enemy, dt: number): boolean {
  const along = Math.max(Math.abs(e.x), Math.abs(e.z));
  if (e.kind === 'night_dancer') {
    if (e.special > 0 || along > 14.5) return false;
    e.special = DANCER.every;
    e.casts++;
    // luân phiên: gọi dơi con / thả màn sương
    if (e.casts % 2) summonPack(s, e, Array<'bat'>(DANCER.bats).fill('bat'), [e.dir], e);
    else {
      s.mist = DANCER.veil;
      emit(s, 'mist', e.x, e.z);
    }
    e.exposed = DANCER.dip;
    return false;
  }
  if (e.kind === 'smoke_monkey') {
    if (e.state !== 'blink') return false;
    e.timer -= dt;
    if (e.timer > 0) return true;
    // thoát: nhảy sang cửa hang đối diện, vẫn ôm vàng
    e.dir = OPPOSITE[e.dir];
    const [dx, dz] = CAVE_VECTORS[e.dir];
    e.x = dx * 13;
    e.z = dz * 13;
    e.state = 'walk';
    e.special = 6;
    emit(s, 'blink', e.x, e.z);
    return true;
  }
  if (e.kind === 'frost_stag') {
    if (e.state === 'freeze') {
      e.timer -= dt;
      if (e.timer > 0) return true;
      for (const t of s.structures) if (s.frostTargets.includes(t.plot)) t.frozen = STAG.freeze;
      s.frostTargets = [];
      e.state = 'walk';
      e.special = STAG.every;
      emit(s, 'freeze', e.x, e.z);
      return true;
    }
    if (e.special > 0 || along > 14) return false;
    const towers = s.structures
      .filter((t) => t.hp > 0 && t.id === 'owl_tower')
      .sort((a, b) => dist(e.x, e.z, a.x, a.z) - dist(e.x, e.z, b.x, b.z))
      .slice(0, STAG.targets);
    if (!towers.length) {
      e.special = 3;
      return false;
    }
    s.frostTargets = towers.map((t) => t.plot);
    e.state = 'freeze';
    e.timer = STAG.windup;
    emit(s, 'snort', e.x, e.z);
    return true;
  }
  if (e.kind === 'black_crow') {
    if (e.special > 0 || along > 14.5) return false;
    e.special = CROW.every;
    for (const o of s.enemies) if (o.kind === 'crow_shade') o.alive = false;
    switchLane(s, e);
    e.cocoon = CROW.cocoon;
    for (let i = 0; i < CROW.shades; i++) {
      const [dx, dz] = CAVE_VECTORS[e.dir];
      const side = i ? 2.6 : -2.6;
      summon(s, 'crow_shade', e.x + dz * side, e.z + dx * side, e.dir);
    }
    emit(s, 'blink', e.x, e.z);
    return true;
  }
  if (e.kind === 'eclipse_beast') {
    const phase = eclipsePhase(e);
    if (phase !== s.bossPhase) {
      s.bossPhase = phase;
      e.special = 2;
      emit(s, 'phase', e.x, e.z, phase);
    }
    if (s.lock && s.lock.windup > 0) return true;
    if (e.special > 0) return false;
    e.special = ECLIPSE.every;
    e.casts++;
    if (phase === 1) summonPack(s, e, ['shadow_wolf', 'bat', 'shadow_wolf', 'bat'], s.dirs.slice(0, 2));
    else if (phase === 2) {
      // khóa tạm góc sân đang đông công trình nhất
      const count = [0, 1, 2, 3].map((q) => s.structures.filter((t) => t.hp > 0 && quadrantOf(t.x, t.z) === q).length + random(s));
      s.lock = { quadrant: count.indexOf(Math.max(...count)), windup: ECLIPSE.lockWindup, time: ECLIPSE.lock };
      summonPack(s, e, ['boar', 'ash_stag'], s.dirs);
    } else summonPack(s, e, ['shadow_wolf', 'bat'], s.dirs);
    return false;
  }
  return false;
}
