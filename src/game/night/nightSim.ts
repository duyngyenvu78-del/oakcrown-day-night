// Lõi combat ban đêm: TypeScript thuần, bước cố định, sửa trực tiếp state (không cấp phát nặng mỗi bước).
import { BOSS_STATS, CROW, DANCER, ECLIPSE, MONKEY, quadrantOf, STAG, updateBoss, type BossStats } from '../bosses';
import { buildingDef, covers, DIRS, isStanding, tierOf, type NightOutcome, type NightSetup, type Placed, type Wave } from '../daySim';
import { BASTION, BOMBS, EMERGENCY_TRAP, HERB, HERO_BOND, heroDef, MOON, QUAKE, WINGS } from '../heroes';
import { CAVE_DISTANCE, CAVE_VECTORS, PLOT_POSITIONS, RANGE } from '../layout';
import { castleMaxHp, TORCH_RADIUS, waveScale, WEATHER_RULES } from '../levels';
import { DAILY_SECONDS } from '../modes';
import { runeMods } from '../runes';
import type { BossId, CaveDir, EnemyId } from '../types';
import { dist, emit, makeEnemy, random, summon } from './core';
import { SpatialGrid } from './grid';
import type { Enemy, EnemyKind, Guard, Hero, NightInput, NightState, Shot, Structure } from './types';

export * from './types';
export { castleMaxHp, waveScale };

export const STEP = 1 / 60;
export const MAX_DT = 0.05;
export const CASTLE_RADIUS = 3.5;
export const TRUNK_RADIUS = 3.1;
export const ARENA_RADIUS = 17;
export const HERO_RADIUS = 0.55;
export const DASH_TIME = 0.25;
export const DASH_COOLDOWN = 2.2;
export const DOWN_TIME = 8;
export const ROAR = { cost: 40, cooldown: 14, radius: 5.5, stun: 2.2, bossStun: 1.6 } as const;
export const RAIN = { cost: 60, cooldown: 20, radius: 3.8, ticks: 6, duration: 1.2, dmg: 14 } as const;
export const REPAIR = { cost: 15, cooldown: 10 } as const;
export const CHARGE_WINDUP = 1.5;
export const BOSS_WINDUP = 1.8;
export const STOMP = { windup: 1.4, radius: 4.2, dmg: 34 } as const;

export const ENEMY_STATS: Record<EnemyKind, BossStats> = {
  shadow_wolf: { hp: 36, speed: 2.6, dmg: 4, rate: 1, radius: 0.55, armor: 0, loot: 2 },
  bat: { hp: 24, speed: 2.5, dmg: 3, rate: 1, radius: 0.45, armor: 0, loot: 2 },
  boar: { hp: 150, speed: 1.8, dmg: 10, rate: 1.4, radius: 0.8, armor: 0.35, loot: 6 },
  smoke_marten: { hp: 55, speed: 3.1, dmg: 4, rate: 1, radius: 0.5, armor: 0, loot: 3 },
  ash_stag: { hp: 100, speed: 1.7, dmg: 13, rate: 2.6, radius: 0.7, armor: 0.1, loot: 6 },
  crow_shade: { hp: 70, speed: 2.1, dmg: 2, rate: 1.4, radius: 1.2, armor: 0, loot: 1 },
  ...BOSS_STATS,
};
const STAG_RANGE = 9;
const CHARGE_DMG = 55;
const BOSS_CHARGE_DMG = 130;
/** Sát thương Boss tăng nhẹ hơn quái thường vì chỉ số gốc đã theo chương. */
const bossScale = (s: NightState) => 1 + (s.dmgScale - 1) * 0.4;

export const isBoss = (kind: EnemyKind): kind is BossId => kind in BOSS_STATS;

/* ---------- khởi tạo ---------- */
function structureOf(p: Placed, plot: number, setup: NightSetup, activeDirs: CaveDir[], bond: string): Structure {
  const [x, z] = PLOT_POSITIONS[plot]!;
  // bẫy và vũng nhựa đặt trên lối mòn gần nhất mà bãi này che được
  const lane = activeDirs.find((d) => covers(plot, d)) ?? DIRS.find((d) => covers(plot, d))!;
  const reach = Math.hypot(x, z) < 7 ? 6.6 : 9.4;
  const seal = setup.plots.some((q, i) => {
    if (!isStanding(q) || q.id !== 'rune_shrine' || q.branch !== 'b' || i === plot) return false;
    return buildingDef(q.id).tribe === buildingDef(p.id).tribe || Math.hypot(PLOT_POSITIONS[i]![0] - x, PLOT_POSITIONS[i]![1] - z) < 8.2;
  });
  return {
    plot, id: p.id, level: p.level, branch: p.branch, x, z, hp: p.hp, maxHp: p.maxHp, cooldown: 0.4 + plot * 0.07,
    zoneX: CAVE_VECTORS[lane][0] * reach, zoneZ: CAVE_VECTORS[lane][1] * reach,
    power: (1 + setup.synergies.defense[plot]! + (buildingDef(p.id).tribe === bond ? HERO_BOND : 0)) * (seal ? 1.2 : 1),
    frozen: 0,
  };
}

const GUARD_COUNT = [2, 3, 3] as const;
function guardsOf(t: Structure, activeDirs: CaveDir[]): Guard[] {
  const dirs = activeDirs.filter((d) => covers(t.plot, d));
  const dir = dirs[0] ?? DIRS.find((d) => covers(t.plot, d))!;
  const [dx, dz] = CAVE_VECTORS[dir];
  const count = GUARD_COUNT[t.level - 1]!;
  const iron = t.level === 3 && t.branch === 'a';
  const hammer = t.level === 3 && t.branch === 'b';
  const hp = Math.round((t.maxHp / count) * 0.75 * t.power);
  return Array.from({ length: count }, (_, i): Guard => {
    const side = (i - (count - 1) / 2) * 1.15;
    const postX = dx * 9.3 + dz * side;
    const postZ = dz * 9.3 + dx * side;
    const dmg = (hammer ? 18 : t.level === 1 ? 9 : 13) * t.power;
    return { plot: t.plot, x: postX, z: postZ, yaw: Math.atan2(dx, dz), postX, postZ, hp, maxHp: hp, dmg, cooldown: i * 0.2, respawn: 0, flash: 0, iron, hammer, ally: false };
  });
}
function allyWolves(count: number, levelNumber: number): Guard[] {
  return Array.from({ length: count }, (_, i): Guard => {
    const x = i ? -6.5 : 6.5;
    const hp = 260 + levelNumber * 6;
    return { plot: -1, x, z: 3, yaw: 0, postX: x, postZ: 3, hp, maxHp: hp, dmg: 14 + levelNumber * 0.3, cooldown: i * 0.4, respawn: 0, flash: 0, iron: false, hammer: false, ally: true };
  });
}

const PACK_GAP: Record<EnemyId, number> = { shadow_wolf: 0.55, bat: 0.6, boar: 2.4, smoke_marten: 1.6, ash_stag: 1.8 };

function spawnQueue(s: NightState, wave: Wave): void {
  const daily = s.mode === 'daily';
  const at = (kind: EnemyKind, dir: CaveDir, spawnAt: number, hp: number, index: number) => {
    const [dx, dz] = CAVE_VECTORS[dir];
    const side = (random(s) - 0.5) * 1.6;
    const e = makeEnemy(s, kind, dx * (CAVE_DISTANCE - 0.6) + dz * side, dz * (CAVE_DISTANCE - 0.6) + dx * side, dir, hp, spawnAt, index);
    s.enemies.push(e);
    return e;
  };
  wave.groups.forEach((g, gi) => {
    for (let i = 0; i < g.count; i++) {
      at(g.enemy, g.dir, 1.2 + gi * 4 + i * PACK_GAP[g.enemy] + (i >= g.count / 2 ? 5 : 0), Math.round(s.stats[g.enemy].hp * s.hpScale), i);
    }
  });
  if (wave.boss) {
    const kind = wave.boss.id;
    // Săn Boss Trăng Máu: máu vừa cho một trận 90 giây
    const hp = daily ? Math.round(4200 * (s.run?.mods?.includes('thick_hide') ? 1.25 : 1)) : Math.round(s.stats[kind].hp * (1 + (s.night - 1) * 0.05));
    s.boss = at(kind, wave.boss.dir, daily ? 2 : 9, hp, 0);
  }
}

export function createNight(setup: NightSetup, gold: number, seed = 1): NightState {
  const dirs = setup.wave.dirs;
  const base = heroDef(setup.heroId);
  const def = { ...base, hp: Math.round(base.hp * setup.oak.hero), attack: base.attack * setup.oak.hero };
  const run = setup.run;
  const mode = run?.mode ?? 'campaign';
  const has = (m: string) => !!run?.mods?.includes(m as never);
  const scale = waveScale(setup.levelNumber, mode === 'daily' ? 1 : setup.night);
  const mods = runeMods(setup.runes);
  const oak = setup.oak;
  mods.towerDamage *= oak.tower;
  mods.rage *= oak.flame;
  mods.light *= oak.flame;
  mods.rainPower *= oak.hero;
  if (has('brittle_walls')) mods.structureDamage *= 1.35;
  const rule = WEATHER_RULES[setup.weather];
  const stats = { ...ENEMY_STATS };
  if (has('swift_foes')) for (const k of Object.keys(stats) as EnemyKind[]) stats[k] = { ...stats[k], speed: stats[k].speed * 1.18 };
  const structures = setup.plots.flatMap((p, i) => (p ? [structureOf(p, i, setup, dirs, def.tribe)] : []));
  const hero: Hero = {
    def, armor: 0, traps: def.id === 'mien_lac' ? 1 : 0,
    x: 0, z: 5.6, yaw: Math.PI, hp: def.hp, maxHp: def.hp, down: 0, dashTime: 0, dashCooldown: 0, dashX: 0, dashZ: -1,
    attackCooldown: 0, combo: 0, comboTimer: 0, swing: 0, rage: has('full_rage') ? 100 : 20, roarCooldown: 0, rainCooldown: 0, moving: false, flash: 0, dashSerial: 0,
  };
  const castle = Math.round(castleMaxHp(setup.levelNumber) * oak.fortify * (has('iron_oak') ? 1.3 : 1));
  const state: NightState = {
    levelNumber: setup.levelNumber, night: setup.night, time: 0, seed: (seed * 2654435761 + setup.levelNumber * 97 + setup.night) >>> 0,
    enemies: [], structures,
    guards: [...structures.filter((t) => t.id === 'bear_barracks' && t.hp > 0).flatMap((t) => guardsOf(t, dirs)), ...allyWolves(rule.allies, setup.levelNumber)],
    shots: [], rains: [], hero, castleHp: castle, castleMax: castle, gold, loot: 0,
    repairCooldown: 0, hitStop: 0, synergies: setup.synergies, boss: null, events: [], result: 'running', grid: new SpatialGrid(3, 24),
    mode, run, weather: setup.weather, rule, mods, stats, hpScale: scale.hp, towerRate: oak.tower, heroPower: oak.hero, dmgScale: scale.dmg, dirs, timeLimit: mode === 'daily' ? DAILY_SECONDS : 0,
    mist: 0, gust: 0, bastion: 0, wings: 0, reveal: 0, gustClock: 0, frostTargets: [], lock: null, bossPhase: 1,
  };
  spawnQueue(state, setup.wave);
  return state;
}

export const remainingEnemies = (s: NightState) => s.enemies.reduce((n, e) => n + ((e.alive && e.kind !== 'crow_shade') || e.spawnAt > s.time ? 1 : 0), 0);
export const nightProgress = (s: NightState) => 1 - remainingEnemies(s) / Math.max(1, s.enemies.length);

export function nightOutcome(s: NightState): NightOutcome {
  const plotHp: (number | null)[] = Array(8).fill(null);
  for (const t of s.structures) plotHp[t.plot] = Math.max(0, Math.round(t.hp));
  return { plotHp, gold: s.gold, castleRatio: Math.max(0, s.castleHp / s.castleMax) };
}

export function nightStars(s: NightState): 1 | 2 | 3 {
  const castle = s.castleHp / s.castleMax;
  const intact = s.structures.length ? s.structures.filter((t) => t.hp > 0).length / s.structures.length : 1;
  return castle >= 0.85 && intact >= 0.8 ? 3 : castle >= 0.5 ? 2 : 1;
}

/* ---------- sát thương ---------- */
const flying = (e: Enemy) => e.kind === 'bat' || e.kind === 'night_dancer';

function gainRage(s: NightState, amount: number): void {
  s.hero.rage = Math.min(100, s.hero.rage + amount * s.mods.rage);
}

/** Boss gục: mọi bóng tối đi theo tan biến. */
function banishMinions(s: NightState): void {
  for (const o of s.enemies) {
    if (o === s.boss) continue;
    o.alive = false;
    o.spawnAt = -1;
    o.hp = 0;
  }
  s.lock = null;
  s.mist = 0;
  s.frostTargets = [];
}

function damageEnemy(s: NightState, e: Enemy, amount: number, pierce = false, byHero = false): void {
  if (!e.alive) return;
  const stats = s.stats[e.kind];
  // Ngân Dạ bắn xuyên giáp nhẹ
  const armor = pierce || e.exposed > 0 ? 0 : stats.armor * (byHero && s.hero.def.flies ? 0.4 : 1);
  let dmg = amount * (1 - armor) * (e.exposed > 0 ? 1.5 : 1);
  if (e.cocoon > 0) {
    e.cocoon -= dmg;
    dmg *= CROW.reduce;
    if (e.cocoon <= 0) {
      // phá kén: phân thân tan, lộ điểm yếu
      e.cocoon = 0;
      e.exposed = CROW.exposed;
      e.stun = Math.max(e.stun, 1.2);
      for (const o of s.enemies) if (o.kind === 'crow_shade') o.alive = false;
      emit(s, 'cocoon', e.x, e.z);
    }
  }
  e.hp -= dmg;
  e.flash = 0.08;
  emit(s, 'hit', e.x, e.z, Math.round(dmg));
  if (byHero) gainRage(s, 4);
  if (e.hp > 0) return;
  e.alive = false;
  const loot = stats.loot + (s.hero.def.id === 'mien_lac' && e.kind !== 'crow_shade' ? 1 : 0);
  s.gold += loot;
  s.loot += loot;
  gainRage(s, 6);
  emit(s, 'kill', e.x, e.z, loot);
  if (e.stolen) {
    // hạ kẻ trộm trước khi nó thoát: nhặt lại đủ
    s.gold += e.stolen;
    emit(s, 'refund', e.x, e.z, e.stolen);
    e.stolen = 0;
  }
  if (e === s.boss) {
    if (e.kind === 'eclipse_beast') emit(s, 'shards', e.x, e.z);
    if (e.kind === 'eclipse_beast' || e.kind === 'black_crow' || s.mode === 'daily') banishMinions(s);
    s.lock = null;
    s.mist = 0;
    s.frostTargets = [];
  }
}

function damageCastle(s: NightState, amount: number): void {
  if (s.result !== 'running') return;
  const dealt = amount * (s.bastion > 0 ? BASTION.reduce : 1);
  s.castleHp = Math.max(0, s.castleHp - dealt);
  emit(s, 'drum', 0, 0, dealt);
  if (s.castleHp <= 0) {
    s.result = 'lost';
    emit(s, 'lost');
  }
}

function damageStructure(s: NightState, t: Structure, amount: number): void {
  if (t.hp <= 0) return;
  t.hp = Math.max(0, t.hp - amount * s.mods.structureDamage * (s.bastion > 0 ? BASTION.reduce : 1));
  if (t.hp > 0) return;
  emit(s, 'collapse', t.x, t.z, t.plot);
  for (const g of s.guards) if (g.plot === t.plot) g.hp = 0;
}

function damageGuard(s: NightState, g: Guard, amount: number): void {
  if (g.hp <= 0) return;
  g.hp -= amount;
  g.flash = 0.08;
  emit(s, 'shield', g.x, g.z);
  if (g.hp <= 0) {
    g.hp = 0;
    g.respawn = g.ally ? 18 : 10;
  }
}

function damageHero(s: NightState, amount: number): void {
  const h = s.hero;
  if (h.down > 0 || h.dashTime > 0) return; // lướt né: bất tử
  h.hp -= amount * (h.armor > 0 ? 0.3 : 1);
  h.flash = 0.08;
  if (h.hp > 0) return;
  h.hp = 0;
  const herb = s.structures.some((t) => t.hp > 0 && t.id === 'berry_garden' && t.branch === 'b' && dist(t.x, t.z, h.x, h.z) < 6);
  h.down = DOWN_TIME * (herb ? 0.6 : 1);
  emit(s, 'heroDown', h.x, h.z);
}

/* ---------- tướng ---------- */
function pushOut(o: { x: number; z: number }, cx: number, cz: number, r: number): void {
  const dx = o.x - cx;
  const dz = o.z - cz;
  const d = Math.hypot(dx, dz);
  if (d >= r) return;
  if (d < 1e-4) {
    o.z = cz + r;
    return;
  }
  o.x = cx + (dx / d) * r;
  o.z = cz + (dz / d) * r;
}

const BLOCK_RADIUS: Partial<Record<Structure['id'], number>> = { berry_garden: 0.9, lumber_mill: 1.15, thorn_fence: 1.1, owl_tower: 1.1, bear_barracks: 1.15, rune_shrine: 1.1 };

/** Va chạm trượt: đẩy ra theo pháp tuyến nên tướng lướt quanh thân cây và công trình, không kẹt. */
export function collideHero(s: NightState): void {
  const h = s.hero;
  for (let pass = 0; pass < 2; pass++) {
    pushOut(h, 0, 0, TRUNK_RADIUS + HERO_RADIUS);
    // Ngân Dạ bay lướt trên công trình
    if (h.def.flies) break;
    for (const t of s.structures) {
      const r = BLOCK_RADIUS[t.id];
      if (r && t.hp > 0) pushOut(h, t.x, t.z, r + HERO_RADIUS);
    }
  }
  const d = Math.hypot(h.x, h.z);
  if (d > ARENA_RADIUS) {
    h.x *= ARENA_RADIUS / d;
    h.z *= ARENA_RADIUS / d;
  }
}

function nearestEnemy(s: NightState, x: number, z: number, range: number, ok: (e: Enemy) => boolean): Enemy | null {
  let best: Enemy | null = null;
  let bestD = Infinity;
  s.grid.query(x, z, range + 2, (id) => {
    const e = s.enemies[id]!;
    if (!e.alive || !ok(e)) return;
    const d = dist(x, z, e.x, e.z) - s.stats[e.kind].radius;
    if (d <= range && d < bestD) {
      bestD = d;
      best = e;
    }
  });
  return best;
}

function knock(e: Enemy, fromX: number, fromZ: number, force: number): void {
  if (isBoss(e.kind)) return;
  const d = dist(e.x, e.z, fromX, fromZ) || 1;
  const k = e.kind === 'boar' ? force * 0.4 : force;
  e.kx += ((e.x - fromX) / d) * k * 8;
  e.kz += ((e.z - fromZ) / d) * k * 8;
}

function freeShot(s: NightState): Shot {
  let shot = s.shots.find((x) => !x.alive);
  if (!shot) s.shots.push((shot = { alive: false, hostile: false, x: 0, y: 0, z: 0, target: -1, tx: 0, ty: 0, tz: 0, speed: 0, dmg: 0, hero: false }));
  return shot;
}

function swing(s: NightState, target: Enemy | null): void {
  const h = s.hero;
  const def = h.def;
  if (target) h.yaw = Math.atan2(target.x - h.x, target.z - h.z);
  h.combo = h.comboTimer > 0 ? (h.combo % 3) + 1 : 1;
  h.comboTimer = 1.2;
  const finisher = h.combo === 3;
  h.attackCooldown = def.rate * (finisher ? 1.45 : 1);
  h.swing = 0.22;
  const dmg = def.attack * (finisher ? 1.5 : 0.8);
  if (def.flies) {
    // cung Ánh Trăng: bắn xa, soi điểm yếu
    if (target) {
      Object.assign(freeShot(s), { alive: true, hostile: false, hero: true, x: h.x, y: 2.6, z: h.z, target: target.id, tx: target.x, ty: 0.8, tz: target.z, speed: 26, dmg });
      if (!isBoss(target.kind)) target.exposed = Math.max(target.exposed, 1);
    }
    // mũi tên thứ hai cho kẻ kế bên
    const second = target && s.enemies.find((e) => e !== target && e.alive && e.revealed && dist(h.x, h.z, e.x, e.z) <= def.reach);
    if (second) Object.assign(freeShot(s), { alive: true, hostile: false, hero: true, x: h.x, y: 2.6, z: h.z, target: second.id, tx: second.x, ty: 0.8, tz: second.z, speed: 26, dmg: dmg * 0.7 });
    emit(s, 'bow', h.x, h.z);
    return;
  }
  let hit = false;
  s.grid.query(h.x, h.z, 4.5, (id) => {
    const e = s.enemies[id]!;
    if (!e.alive || !e.revealed) return;
    const dx = e.x - h.x;
    const dz = e.z - h.z;
    const d = Math.hypot(dx, dz);
    if (d - s.stats[e.kind].radius > def.reach) return;
    // cung chém 160° phía trước
    if (d > 0.9 && (dx * Math.sin(h.yaw) + dz * Math.cos(h.yaw)) / d < 0.17) return;
    hit = true;
    knock(e, h.x, h.z, finisher ? 1.1 : 0.35);
    damageEnemy(s, e, flying(e) ? dmg * 0.6 : dmg, false, true);
  });
  if (hit && finisher) s.hitStop = 0.06;
  emit(s, 'slash', h.x, h.z, h.combo);
}

export type SkillSlot = 'roar' | 'rain';
const skillOf = (s: NightState, slot: SkillSlot) => s.hero.def.skills[slot === 'roar' ? 0 : 1];

export const skillReady = (s: NightState, slot: SkillSlot): boolean => {
  const h = s.hero;
  if (h.down > 0) return false;
  const cd = slot === 'roar' ? h.roarCooldown : h.rainCooldown;
  const def = skillOf(s, slot);
  // đủ Nộ hoặc hết hồi chiêu đều tung được (khóa 1.5s chống bấm đúp)
  return cd <= 0 || (h.rage >= def.rage && cd <= def.cooldown - 1.5);
};

function spend(s: NightState, slot: SkillSlot): void {
  const h = s.hero;
  const def = skillOf(s, slot);
  const cd = slot === 'roar' ? h.roarCooldown : h.rainCooldown;
  if (cd > 0) h.rage -= def.rage;
  if (slot === 'roar') h.roarCooldown = def.cooldown;
  else h.rainCooldown = def.cooldown;
}

function dawnBell(s: NightState): void {
  if (!s.structures.some((t) => t.hp > 0 && t.id === 'rune_shrine' && t.branch === 'a')) return;
  for (const e of s.enemies) if (e.alive && Math.hypot(e.x, e.z) < 7.5) knock(e, 0, 0, 2.4);
  emit(s, 'bell');
}

export function interrupt(s: NightState, e: Enemy, stun: number): void {
  if (e.state === 'windup' || e.state === 'charge' || e.state === 'stomp' || e.state === 'blink' || e.state === 'freeze') {
    if (isBoss(e.kind)) e.exposed = 3.5;
    if (e.state === 'freeze') s.frostTargets = [];
    e.state = 'walk';
    e.special = isBoss(e.kind) ? 7 : 5;
    emit(s, 'interrupt', e.x, e.z);
  }
  e.stun = Math.max(e.stun, stun);
  if (e.stolen) {
    s.gold += e.stolen;
    emit(s, 'refund', e.x, e.z, e.stolen);
    e.stolen = 0;
    e.state = 'walk';
  }
}

/** mọi quái trong bán kính quanh tướng */
function around(s: NightState, radius: number, cb: (e: Enemy) => void): void {
  const h = s.hero;
  for (const e of s.enemies) if (e.alive && dist(e.x, e.z, h.x, h.z) <= radius + s.stats[e.kind].radius) cb(e);
}

function areaRain(s: NightState, aimX: number, aimZ: number, radius: number, kind: 'arrow' | 'bomb'): void {
  const h = s.hero;
  let x = h.x + Math.sin(h.yaw) * 5;
  let z = h.z + Math.cos(h.yaw) * 5;
  if (Math.hypot(aimX, aimZ) > 0.3) {
    x = h.x + aimX * 6.5;
    z = h.z + aimZ * 6.5;
  } else {
    let best = 0;
    for (const c of s.enemies) {
      if (!c.alive || !c.revealed) continue;
      let score = 0;
      for (const e of s.enemies) if (e.alive && dist(c.x, c.z, e.x, e.z) < radius) score += isBoss(e.kind) ? 4 : flying(e) || e.kind === 'ash_stag' ? 2 : 1;
      if (score > best) {
        best = score;
        x = c.x;
        z = c.z;
      }
    }
  }
  s.rains.push({ x, z, time: 0, ticks: 0, kind });
  emit(s, 'rain', x, z);
}

/** Chiêu 1 của tướng đang dùng. */
export function castRoar(s: NightState): boolean {
  if (!skillReady(s, 'roar')) return false;
  const h = s.hero;
  const reach = s.mods.skillRadius;
  spend(s, 'roar');
  switch (h.def.id) {
    case 'xich_vi':
      emit(s, 'roar', h.x, h.z);
      around(s, ROAR.radius * reach, (e) => {
        e.revealed = true;
        knock(e, h.x, h.z, 1.8);
        interrupt(s, e, isBoss(e.kind) ? ROAR.bossStun : ROAR.stun);
      });
      break;
    case 'tram_son':
      emit(s, 'quake', h.x, h.z);
      around(s, QUAKE.radius * reach, (e) => {
        e.revealed = true;
        knock(e, h.x, h.z, 2.4);
        interrupt(s, e, isBoss(e.kind) ? QUAKE.bossStun : QUAKE.stun);
        damageEnemy(s, e, QUAKE.dmg * s.heroPower, true, true);
      });
      h.armor = QUAKE.armorTime;
      for (const g of s.guards) if (g.hp > 0) g.hp = Math.min(g.maxHp, g.hp + g.maxHp * QUAKE.guardHeal);
      break;
    case 'mien_lac':
      areaRain(s, 0, 0, BOMBS.radius * reach, 'bomb');
      break;
    case 'ngan_da':
      emit(s, 'moon', h.x, h.z);
      s.reveal = MOON.reveal;
      for (const e of s.enemies) {
        if (!e.alive) continue;
        e.revealed = true;
        if (dist(e.x, e.z, h.x, h.z) > MOON.radius * reach + s.stats[e.kind].radius) continue;
        if (flying(e)) interrupt(s, e, isBoss(e.kind) ? 1.2 : MOON.airStun);
        else if (e.state === 'blink' || e.state === 'freeze') interrupt(s, e, 0.8);
        e.exposed = Math.max(e.exposed, MOON.expose);
        e.cocoon = 0;
      }
      s.mist = 0;
      break;
  }
  dawnBell(s);
  return true;
}

/** Chiêu 2 của tướng đang dùng. */
export function castRain(s: NightState, aimX = 0, aimZ = 0): boolean {
  if (!skillReady(s, 'rain')) return false;
  const h = s.hero;
  spend(s, 'rain');
  switch (h.def.id) {
    case 'xich_vi':
      s.mist = 0; // mưa tên xua sương
      areaRain(s, aimX, aimZ, RAIN.radius * s.mods.skillRadius, 'arrow');
      break;
    case 'tram_son':
      s.bastion = BASTION.time;
      emit(s, 'bastion', h.x, h.z);
      break;
    case 'mien_lac':
      for (const t of s.structures) {
        if (t.hp <= 0 || t.hp >= t.maxHp) continue;
        t.hp = Math.min(t.maxHp, t.hp + t.maxHp * HERB.structure);
        emit(s, 'repair', t.x, t.z);
      }
      for (const g of s.guards) if (g.hp > 0) g.hp = g.maxHp;
      s.castleHp = Math.min(s.castleMax, s.castleHp + s.castleMax * HERB.castle);
      h.hp = h.maxHp;
      emit(s, 'herb', h.x, h.z);
      break;
    case 'ngan_da':
      s.wings = WINGS.time;
      emit(s, 'wings', h.x, h.z);
      break;
  }
  dawnBell(s);
  return true;
}

/** Miên Lạc: một bẫy khẩn cấp mỗi đêm, đặt ngay dưới chân. */
export function placeTrap(s: NightState): boolean {
  const h = s.hero;
  if (h.traps <= 0 || h.down > 0) return false;
  h.traps--;
  let left = EMERGENCY_TRAP.targets;
  for (const e of s.enemies) {
    if (left <= 0 || !e.alive || flying(e) || dist(e.x, e.z, h.x, h.z) > EMERGENCY_TRAP.radius + s.stats[e.kind].radius) continue;
    left--;
    e.revealed = true;
    if (e.state !== 'walk') interrupt(s, e, 0.5);
    e.root = isBoss(e.kind) ? 1.2 : EMERGENCY_TRAP.hold;
  }
  emit(s, 'snare', h.x, h.z);
  return true;
}

export function quickRepair(s: NightState): boolean {
  if (s.repairCooldown > 0 || s.gold < REPAIR.cost) return false;
  const broken = s.structures.filter((t) => t.hp > 0 && t.hp < t.maxHp * 0.6).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
  if (s.castleHp < s.castleMax && (s.castleHp < s.castleMax * 0.7 || !broken)) {
    s.castleHp = Math.min(s.castleMax, s.castleHp + Math.round(s.castleMax * 0.12));
    emit(s, 'repair', 0, 0);
  } else if (broken) {
    broken.hp = Math.min(broken.maxHp, broken.hp + Math.round(broken.maxHp * 0.4));
    emit(s, 'repair', broken.x, broken.z);
  } else return false;
  s.gold -= REPAIR.cost;
  s.repairCooldown = REPAIR.cooldown;
  return true;
}

function updateHero(s: NightState, input: NightInput, dt: number): void {
  const h = s.hero;
  h.dashCooldown = Math.max(0, h.dashCooldown - dt);
  h.roarCooldown = Math.max(0, h.roarCooldown - dt);
  h.rainCooldown = Math.max(0, h.rainCooldown - dt);
  h.attackCooldown = Math.max(0, h.attackCooldown - dt);
  h.comboTimer = Math.max(0, h.comboTimer - dt);
  h.swing = Math.max(0, h.swing - dt);
  h.flash = Math.max(0, h.flash - dt);
  h.armor = Math.max(0, h.armor - dt);
  if (h.down > 0) {
    h.down = Math.max(0, h.down - dt);
    h.moving = false;
    if (h.down === 0) {
      h.hp = h.maxHp;
      h.x = 0;
      h.z = 5.6;
      emit(s, 'heroUp', h.x, h.z);
    }
    return;
  }
  const len = Math.hypot(input.mx, input.mz);
  h.moving = len > 0.08;
  const nx = h.moving ? input.mx / len : Math.sin(h.yaw);
  const nz = h.moving ? input.mz / len : Math.cos(h.yaw);
  if (input.dash && h.dashCooldown <= 0) {
    h.dashTime = DASH_TIME;
    h.dashCooldown = DASH_COOLDOWN * s.mods.dashCooldown * (h.def.id === 'tram_son' ? 1.3 : 1);
    h.dashX = nx;
    h.dashZ = nz;
    h.dashSerial++;
    emit(s, 'dash', h.x, h.z);
  }
  if (h.dashTime > 0) {
    h.dashTime = Math.max(0, h.dashTime - dt);
    h.x += h.dashX * 16 * dt;
    h.z += h.dashZ * 16 * dt;
    s.grid.query(h.x, h.z, 3, (id) => {
      const e = s.enemies[id]!;
      if (e.alive && e.dashHit !== h.dashSerial && dist(h.x, h.z, e.x, e.z) < 1.1 + s.stats[e.kind].radius) {
        e.dashHit = h.dashSerial;
        // lao tới ngắt chiêu đóng băng của Lộc Băng
        if (e.state === 'freeze') interrupt(s, e, 1);
        damageEnemy(s, e, 14 * s.mods.dashDamage * s.heroPower, false, true);
      }
    });
  } else if (h.moving) {
    const speed = h.def.speed * s.rule.speed * Math.min(1, len);
    h.x += nx * speed * dt;
    h.z += nz * speed * dt;
    h.yaw = Math.atan2(nx, nz);
  }
  collideHero(s);

  if (h.attackCooldown <= 0) {
    const target = nearestEnemy(s, h.x, h.z, h.def.reach, (e) => e.revealed);
    if (target || input.attack) swing(s, target);
  }
  if (input.roar) castRoar(s);
  if (input.rain) castRain(s, h.moving ? nx : 0, h.moving ? nz : 0);
  if (input.trap) placeTrap(s);
  // góc sân bị sóng tối khóa: đứng trong đó mất máu
  if (s.lock && s.lock.windup <= 0 && quadrantOf(h.x, h.z) === s.lock.quadrant) damageHero(s, 22 * dt);
  const poison = s.run?.rule === 'poison_wind';
  if (s.mods.regen) h.hp = Math.min(h.maxHp, h.hp + s.mods.regen * dt);
  if (!poison && !nearestEnemy(s, h.x, h.z, 4, () => true)) h.hp = Math.min(h.maxHp, h.hp + 6 * dt);
}

/* ---------- công trình ---------- */
function fire(s: NightState, from: Structure, e: Enemy, dmg: number): void {
  Object.assign(freeShot(s), { alive: true, hostile: false, hero: false, x: from.x, y: 3.4, z: from.z, target: e.id, tx: e.x, ty: 0.8, tz: e.z, speed: 24, dmg });
  emit(s, 'bow', from.x, from.z);
}

const isBeacon = (t: Structure) => t.hp > 0 && t.id === 'owl_tower' && t.level === 3 && t.branch === 'a';
const lightScale = (s: NightState) => s.mods.light * (s.gust > 0 ? s.rule.gust!.light : 1);

export function towerRange(s: NightState, t: Structure): number {
  const base = RANGE.owl_tower + (t.level === 2 ? 0.8 : t.level === 3 ? (t.branch === 'a' ? 3.6 : 0.8) : 0);
  // sương của Vũ Đêm che tầm mọi tháp không được Đài Đuốc soi
  if (s.mist > 0 && !s.structures.some((b) => isBeacon(b) && dist(b.x, b.z, t.x, t.z) < 10)) return base * DANCER.range;
  return isBeacon(t) ? base * (s.gust > 0 ? 0.8 : 1) * s.mods.light ** 0.3 : base;
}

/** đang bị đóng băng hoặc bị sóng tối khóa */
export const isDisabled = (s: NightState, t: Structure) => t.frozen > 0 || (!!s.lock && s.lock.windup <= 0 && quadrantOf(t.x, t.z) === s.lock.quadrant);

function updateStructures(s: NightState, dt: number): void {
  const h = s.hero;
  for (const t of s.structures) {
    if (t.hp <= 0) continue;
    t.frozen = Math.max(0, t.frozen - dt);
    if (isDisabled(s, t)) continue;
    t.cooldown = Math.max(0, t.cooldown - dt);
    const stat = tierOf(t).stat;
    if (t.id === 'owl_tower') {
      const range = towerRange(s, t);
      const scout = t.level === 3 && t.branch === 'a';
      if (scout) for (const e of s.enemies) if (e.alive && !e.revealed && dist(t.x, t.z, e.x, e.z) < range) e.revealed = true;
      if (t.cooldown > 0) continue;
      // Dơi trước, rồi Boss, rồi kẻ gần Lâu Đài nhất
      let best: Enemy | null = null;
      let score = Infinity;
      for (const e of s.enemies) {
        if (!e.alive || !e.revealed || dist(t.x, t.z, e.x, e.z) > range) continue;
        const v = Math.hypot(e.x, e.z) - (e.kind === 'bat' ? 100 : isBoss(e.kind) ? 50 : 0);
        if (v < score) {
          score = v;
          best = e;
        }
      }
      if (!best) continue;
      const rapid = t.level === 3 && t.branch === 'b';
      const power = t.power * s.mods.towerDamage;
      fire(s, t, best, stat * (rapid ? 0.34 : scout ? 0.7 : 0.6) * power);
      if (rapid) {
        const second = s.enemies.find((e) => e !== best && e.alive && e.revealed && dist(t.x, t.z, e.x, e.z) <= range) ?? best;
        fire(s, t, second, stat * 0.34 * power);
      }
      if (scout && best.kind !== 'bat') best.exposed = Math.max(best.exposed, 0.01);
      // bão tuyết: ngoài vùng sáng đuốc thì bắn chậm
      const dark = s.rule.towerSlow > 1 && Math.hypot(t.x, t.z) > TORCH_RADIUS * s.mods.light && !s.structures.some((b) => isBeacon(b) && dist(b.x, b.z, t.x, t.z) < 8);
      t.cooldown = (rapid ? 0.45 : 0.85) * (dark ? s.rule.towerSlow : 1) * (s.wings > 0 ? WINGS.cooldown : 1) / s.towerRate;
    } else if (t.id === 'rabbit_trap') {
      if (t.branch === 'b' && t.level === 3) {
        s.grid.query(t.zoneX, t.zoneZ, 4, (id) => {
          const e = s.enemies[id]!;
          if (e.alive && !flying(e) && dist(t.zoneX, t.zoneZ, e.x, e.z) < 3.2) e.slow = Math.max(e.slow, isBoss(e.kind) ? 0.25 : 0.55);
        });
        continue;
      }
      if (t.cooldown > 0) continue;
      const net = t.branch === 'a' && t.level === 3;
      let left = net ? 99 : t.level;
      let caught = false;
      s.grid.query(t.zoneX, t.zoneZ, 4, (id) => {
        const e = s.enemies[id]!;
        // Lưới Dây Leo giữ được cả Hầu Khói
        const tough = isBoss(e.kind) && !(net && e.kind === 'smoke_monkey');
        if (left <= 0 || !e.alive || flying(e) || tough || dist(t.zoneX, t.zoneZ, e.x, e.z) > (net ? 2.8 : 2)) return;
        left--;
        caught = true;
        e.revealed = true;
        e.root = net ? 3 : stat;
        if (e.state === 'charge' || e.state === 'blink' || e.stolen) interrupt(s, e, 0.5);
      });
      if (caught) {
        t.cooldown = net ? 9 : 7;
        emit(s, 'trap', t.zoneX, t.zoneZ);
      }
    } else if (t.id === 'lumber_mill' && t.level === 3 && t.branch === 'b') {
      s.grid.query(t.zoneX, t.zoneZ, 3, (id) => {
        const e = s.enemies[id]!;
        if (!e.alive || flying(e) || dist(t.zoneX, t.zoneZ, e.x, e.z) > 2.3) return;
        e.slow = Math.max(e.slow, isBoss(e.kind) ? 0.15 : Math.min(0.6, 0.35 * s.mods.resin));
        e.hp -= 4 * t.power * s.mods.resin * dt;
        if (e.hp <= 0) damageEnemy(s, e, 1, true);
      });
    } else if (t.id === 'berry_garden' && t.level === 3 && t.branch === 'b') {
      if (h.down <= 0 && dist(t.x, t.z, h.x, h.z) < 5.5) h.hp = Math.min(h.maxHp, h.hp + 14 * t.power * dt);
      for (const g of s.guards) if (g.hp > 0 && dist(t.x, t.z, g.x, g.z) < 5.5) g.hp = Math.min(g.maxHp, g.hp + 10 * t.power * dt);
    } else if (t.id === 'rune_shrine') {
      gainRage(s, stat * 0.14 * t.power * dt);
    }
  }
}

function updateGuards(s: NightState, dt: number): void {
  for (const g of s.guards) {
    g.flash = Math.max(0, g.flash - dt);
    const home = g.ally ? null : s.structures.find((t) => t.plot === g.plot);
    if (g.hp <= 0) {
      if (!g.ally && (!home || home.hp <= 0)) continue;
      g.respawn -= dt;
      if (g.respawn <= 0) {
        g.hp = g.maxHp;
        g.x = home?.x ?? g.postX;
        g.z = home?.z ?? g.postZ;
      }
      continue;
    }
    g.cooldown = Math.max(0, g.cooldown - dt);
    const target = nearestEnemy(s, g.postX, g.postZ, g.ally ? 6 : 3.6, (e) => e.revealed && !flying(e));
    const gx = target ? target.x : g.postX;
    const gz = target ? target.z : g.postZ;
    const d = dist(g.x, g.z, gx, gz);
    const reach = target ? 0.7 + s.stats[target.kind].radius : 0.15;
    if (d > reach) {
      const step = Math.min(d - reach, (g.ally ? 4.5 : 3) * dt);
      g.x += ((gx - g.x) / d) * step;
      g.z += ((gz - g.z) / d) * step;
    }
    if (d > 0.2) g.yaw = Math.atan2(gx - g.x, gz - g.z);
    if (target && d <= reach + 0.25 && g.cooldown <= 0) {
      g.cooldown = g.hammer ? 1.2 : 0.95;
      if (g.hammer) {
        s.grid.query(target.x, target.z, 2.5, (id) => {
          const e = s.enemies[id]!;
          if (e.alive && !flying(e) && dist(target.x, target.z, e.x, e.z) < 1.7) {
            e.stun = Math.max(e.stun, isBoss(e.kind) ? 0 : 0.4);
            damageEnemy(s, e, g.dmg);
          }
        });
      } else damageEnemy(s, target, g.dmg);
      emit(s, 'shield', g.x, g.z);
    }
  }
}

function updateShots(s: NightState, dt: number): void {
  for (const shot of s.shots) {
    if (!shot.alive) continue;
    const e = shot.hostile ? null : s.enemies[shot.target];
    if (e?.alive) {
      shot.tx = e.x;
      shot.tz = e.z;
      shot.ty = flying(e) ? 3 : 0.8;
    }
    const dx = shot.tx - shot.x;
    const dy = shot.ty - shot.y;
    const dz = shot.tz - shot.z;
    const d = Math.hypot(dx, dy, dz);
    const step = shot.speed * dt;
    if (d > step) {
      shot.x += (dx / d) * step;
      shot.y += (dy / d) * step;
      shot.z += (dz / d) * step;
      continue;
    }
    shot.alive = false;
    if (!shot.hostile) {
      if (e) damageEnemy(s, e, shot.dmg, false, shot.hero);
    } else {
      // cầu bóng tối nổ tại chỗ nhắm
      if (dist(s.hero.x, s.hero.z, shot.tx, shot.tz) < 1.3) damageHero(s, shot.dmg);
      for (const g of s.guards) if (dist(g.x, g.z, shot.tx, shot.tz) < 1.2) damageGuard(s, g, shot.dmg);
      const t = s.structures.find((x) => x.hp > 0 && dist(x.x, x.z, shot.tx, shot.tz) < 1.3);
      if (t) damageStructure(s, t, shot.dmg);
      else if (Math.hypot(shot.tx, shot.tz) < CASTLE_RADIUS + 0.6) damageCastle(s, shot.dmg);
    }
  }
}

function updateRains(s: NightState, dt: number): void {
  for (let i = s.rains.length - 1; i >= 0; i--) {
    const r = s.rains[i]!;
    const bomb = r.kind === 'bomb';
    const spec = bomb ? BOMBS : RAIN;
    r.time += dt;
    while (r.ticks < spec.ticks && r.time >= ((r.ticks + 1) * spec.duration) / spec.ticks) {
      r.ticks++;
      emit(s, 'rainTick', r.x, r.z);
      for (const e of s.enemies) {
        if (!e.alive || dist(r.x, r.z, e.x, e.z) > spec.radius * s.mods.skillRadius + s.stats[e.kind].radius) continue;
        e.revealed = true;
        if (bomb) {
          s.gold += BOMBS.gold;
          s.loot += BOMBS.gold;
        }
        damageEnemy(s, e, spec.dmg * s.mods.rainPower * (e.kind === 'bat' || e.kind === 'ash_stag' ? 1.8 : 1), true);
      }
    }
    if (r.ticks >= spec.ticks && r.time > spec.duration + 0.3) s.rains.splice(i, 1);
  }
}

/* ---------- quái ---------- */
interface Target {
  x: number;
  z: number;
  radius: number;
  structure?: Structure;
  guard?: Guard;
  hero?: boolean;
  castle?: boolean;
}
const CASTLE: Target = { x: 0, z: 0, radius: CASTLE_RADIUS, castle: true };
const asTarget = (t: Structure): Target => ({ x: t.x, z: t.z, radius: t.id === 'thorn_fence' ? 1.5 : 1.1, structure: t });

function nearestStructure(s: NightState, e: Enemy, range: number, ok: (t: Structure) => boolean): Structure | null {
  let best: Structure | null = null;
  let bestD = range;
  for (const t of s.structures) {
    if (t.hp <= 0 || !ok(t)) continue;
    const d = dist(e.x, e.z, t.x, t.z);
    if (d < bestD) {
      bestD = d;
      best = t;
    }
  }
  return best;
}

const fenceFor = (s: NightState, e: Enemy) => nearestStructure(s, e, 14, (t) => t.id === 'thorn_fence' && covers(t.plot, e.dir));
const gardenFor = (s: NightState, e: Enemy) =>
  nearestStructure(s, e, 99, (t) => t.id === 'berry_garden' && t.branch === 'a' && t.level === 3) ?? nearestStructure(s, e, 99, (t) => t.id === 'berry_garden');

function chooseTarget(s: NightState, e: Enemy): Target {
  const radius = s.stats[e.kind].radius;
  if (flying(e)) {
    const tower = !isBoss(e.kind) && e.id % 2 === 0 ? nearestStructure(s, e, 12, (t) => t.id === 'owl_tower') : null;
    return tower ? asTarget(tower) : CASTLE;
  }
  const h = s.hero;
  if (!isBoss(e.kind) && e.kind !== 'smoke_marten') {
    for (const g of s.guards) if (g.hp > 0 && dist(e.x, e.z, g.x, g.z) < 1.9 + radius) return { x: g.x, z: g.z, radius: 0.55, guard: g };
    if (e.kind !== 'ash_stag' && !h.def.flies && h.down <= 0 && dist(e.x, e.z, h.x, h.z) < 2.6) return { x: h.x, z: h.z, radius: HERO_RADIUS, hero: true };
  }
  if (e.kind === 'smoke_marten' || (e.kind === 'smoke_monkey' && !e.stolen)) {
    const garden = gardenFor(s, e);
    return garden ? asTarget(garden) : CASTLE;
  }
  if (e.flank) {
    // móc sườn: chỉ khi hướng này không có rào che
    const garden = fenceFor(s, e) ? null : nearestStructure(s, e, 18, (t) => t.id === 'berry_garden');
    if (garden) return asTarget(garden);
  }
  const fence = fenceFor(s, e);
  return fence ? asTarget(fence) : CASTLE;
}

function moveToward(e: Enemy, x: number, z: number, speed: number, dt: number): void {
  const d = dist(e.x, e.z, x, z);
  if (d < 1e-3) return;
  const step = Math.min(d, speed * dt);
  e.x += ((x - e.x) / d) * step;
  e.z += ((z - e.z) / d) * step;
  e.yaw = Math.atan2(x - e.x, z - e.z);
}

function strike(s: NightState, e: Enemy, target: Target, dmg: number): void {
  if (target.castle) damageCastle(s, dmg);
  else if (target.hero) damageHero(s, dmg);
  else if (target.guard) damageGuard(s, target.guard, dmg);
  else if (target.structure) {
    const t = target.structure;
    damageStructure(s, t, dmg);
    if (t.id === 'thorn_fence' && !flying(e)) {
      // gai phản đòn; Rào Gai Độc trả đòn mạnh
      const thorns = t.level === 3 ? (t.branch === 'b' ? 12 : 1) : t.level;
      damageEnemy(s, e, thorns * t.power, true);
    }
  }
}

/** Đường húc: trả về vật đầu tiên chắn trước mặt. */
function chargeStep(s: NightState, e: Enemy, dt: number): void {
  const boss = e.kind === 'iron_fang';
  const stats = s.stats[e.kind];
  moveToward(e, e.tx, e.tz, boss ? 10 : 11, dt);
  e.timer -= dt;
  const dmg = boss ? BOSS_CHARGE_DMG * bossScale(s) : CHARGE_DMG * s.dmgScale;
  const stop = (stun: number) => {
    e.state = 'walk';
    e.special = boss ? 7 : 6;
    e.cooldown = 1.5;
    e.stun = Math.max(e.stun, stun);
    emit(s, 'thud', e.x, e.z);
  };
  const h = s.hero;
  // Trầm Sơn đứng chắn là Heo Rừng phải khựng lại
  if (h.def.blocksCharge && !boss && h.down <= 0 && dist(e.x, e.z, h.x, h.z) < stats.radius + 0.8) {
    damageHero(s, dmg * 0.3);
    return stop(2);
  }
  for (const g of s.guards) {
    if (g.hp <= 0 || dist(e.x, e.z, g.x, g.z) > stats.radius + 0.7) continue;
    if (g.iron && !boss) {
      damageGuard(s, g, dmg * 0.3);
      return stop(2);
    }
    damageGuard(s, g, dmg);
    knock(e, g.x, g.z, 0);
  }
  if (!h.def.flies && h.down <= 0 && dist(e.x, e.z, h.x, h.z) < stats.radius + 0.5 && e.dashHit >= 0) {
    damageHero(s, dmg * 0.6);
    e.dashHit = -1;
  }
  for (const t of s.structures) {
    if (t.hp <= 0 || t.id === 'rabbit_trap' || dist(e.x, e.z, t.x, t.z) > stats.radius + 1) continue;
    const moss = t.id === 'thorn_fence' && t.level === 3 && t.branch === 'a';
    damageStructure(s, t, dmg * (moss && !boss ? 0.25 : moss ? 0.5 : 1));
    return stop(moss ? 1.8 : boss ? 0 : 0.6);
  }
  if (Math.hypot(e.x, e.z) <= CASTLE_RADIUS + stats.radius) {
    damageCastle(s, dmg);
    return stop(0.5);
  }
  if (dist(e.x, e.z, e.tx, e.tz) < 0.2 || e.timer <= 0) stop(0);
}

function startWindup(s: NightState, e: Enemy, target: Target): void {
  e.state = 'windup';
  e.timer = e.kind === 'iron_fang' ? BOSS_WINDUP : CHARGE_WINDUP;
  // đường húc kéo dài quá mục tiêu (dừng ở vật chắn đầu tiên) để vạch cảnh báo luôn đọc được
  const d = dist(e.x, e.z, target.x, target.z) || 1;
  const reach = Math.max(d, 7);
  e.tx = e.x + ((target.x - e.x) / d) * reach;
  e.tz = e.z + ((target.z - e.z) / d) * reach;
  e.dashHit = 0;
  e.yaw = Math.atan2(e.tx - e.x, e.tz - e.z);
  emit(s, 'snort', e.x, e.z);
}

function updateEnemy(s: NightState, e: Enemy, dt: number): void {
  if (!e.alive) {
    if (e.hp > 0 && e.spawnAt <= s.time && e.spawnAt >= 0) {
      e.alive = true;
      e.spawnAt = -1;
      if (e.kind === 'bat') emit(s, 'bat', e.x, e.z);
    }
    return;
  }
  const stats = s.stats[e.kind];
  e.flash = Math.max(0, e.flash - dt);
  e.exposed = Math.max(0, e.exposed - dt);
  e.cooldown = Math.max(0, e.cooldown - dt);
  e.x += e.kx * dt;
  e.z += e.kz * dt;
  const damp = Math.max(0, 1 - 9 * dt);
  e.kx *= damp;
  e.kz *= damp;

  if (e.kind === 'smoke_marten') {
    // lộ hình trong vùng lửa đuốc, cạnh tướng, hoặc dưới Đài Đuốc Trinh Sát
    const [dx, dz] = CAVE_VECTORS[e.dir];
    const light = lightScale(s);
    const torch = dist(e.x, e.z, dx * 15.2, dz * 15.2) < 2.6 * light || Math.hypot(e.x, e.z) < 5 * light;
    const near = s.hero.down <= 0 && dist(e.x, e.z, s.hero.x, s.hero.z) < 4.2;
    const beacon = s.structures.some((t) => isBeacon(t) && !isDisabled(s, t) && dist(t.x, t.z, e.x, e.z) < towerRange(s, t));
    e.revealed = torch || near || beacon || s.reveal > 0 || e.stun > 0 || e.root > 0;
  }
  const slow = e.slow;
  e.slow = 0;
  if (e.stun > 0) {
    e.stun = Math.max(0, e.stun - dt);
    return;
  }
  const speed = stats.speed * s.rule.speed * (1 - slow) * (e.root > 0 ? 0 : 1);
  e.root = Math.max(0, e.root - dt);

  if (e.state === 'windup') {
    e.timer -= dt;
    if (e.timer <= 0) {
      e.state = 'charge';
      e.timer = 1.8;
    }
    return;
  }
  if (e.state === 'charge') {
    if (e.root > 0) return;
    return chargeStep(s, e, dt);
  }
  if (e.state === 'stomp') {
    e.timer -= dt;
    if (e.timer > 0) return;
    const dmg = STOMP.dmg * bossScale(s);
    emit(s, 'stomp', e.tx, e.tz);
    if (dist(s.hero.x, s.hero.z, e.tx, e.tz) < STOMP.radius) damageHero(s, dmg * 2.5);
    for (const g of s.guards) if (dist(g.x, g.z, e.tx, e.tz) < STOMP.radius) damageGuard(s, g, dmg * 2);
    for (const t of s.structures) if (dist(t.x, t.z, e.tx, e.tz) < STOMP.radius) damageStructure(s, t, dmg * 2);
    if (Math.hypot(e.tx, e.tz) < STOMP.radius + CASTLE_RADIUS - 1) damageCastle(s, dmg);
    e.state = 'walk';
    e.special = 6;
    return;
  }
  if (e.state === 'flee') {
    const [dx, dz] = CAVE_VECTORS[e.dir];
    moveToward(e, dx * CAVE_DISTANCE, dz * CAVE_DISTANCE, speed * 1.1, dt);
    if (dist(e.x, e.z, dx * CAVE_DISTANCE, dz * CAVE_DISTANCE) < 0.6) {
      e.alive = false;
      e.stolen = 0; // thoát được: mất hẳn
    }
    return;
  }

  e.special -= dt;
  if (isBoss(e.kind) && updateBoss(s, e, dt)) return;

  // qua cửa thành trước rồi mới tản ra
  const [dx, dz] = CAVE_VECTORS[e.dir];
  const along = e.x * dx + e.z * dz;
  const target = chooseTarget(s, e);
  const gap = dist(e.x, e.z, target.x, target.z) - target.radius - stats.radius;

  if (e.kind === 'boar' && e.special <= 0 && e.root <= 0 && along < 14.5) {
    const fence = fenceFor(s, e);
    const goal = fence ? asTarget(fence) : CASTLE;
    const d = dist(e.x, e.z, goal.x, goal.z);
    if (d < 11 && d > 3) return startWindup(s, e, goal);
  }
  if (e.kind === 'iron_fang' && e.special <= 0 && along < 14) {
    const h = s.hero;
    if (h.down <= 0 && dist(e.x, e.z, h.x, h.z) < 6 && random(s) < 0.6) {
      e.state = 'stomp';
      e.timer = STOMP.windup;
      e.tx = h.x;
      e.tz = h.z;
      emit(s, 'snort', e.x, e.z);
      return;
    }
    const fence = fenceFor(s, e);
    return startWindup(s, e, fence ? asTarget(fence) : CASTLE);
  }

  // Lõi Hư Không giai đoạn 3 thu về trước cổng
  if (e.kind === 'eclipse_beast' && s.bossPhase === 3 && dist(e.x, e.z, dx * ECLIPSE.core, dz * ECLIPSE.core) > 0.3 && along > ECLIPSE.core) {
    moveToward(e, dx * ECLIPSE.core, dz * ECLIPSE.core, speed * 1.6, dt);
    return;
  }
  const ranged = e.kind === 'ash_stag' || e.kind === 'frost_stag' || e.kind === 'eclipse_beast';
  const reach = e.kind === 'ash_stag' ? STAG_RANGE : e.kind === 'frost_stag' ? STAG.range : e.kind === 'eclipse_beast' ? 4.5 : 0.15;
  if (gap <= reach) {
    if (e.cooldown > 0) return;
    e.cooldown = stats.rate;
    e.yaw = Math.atan2(target.x - e.x, target.z - e.z);
    const dmg = stats.dmg * (isBoss(e.kind) ? bossScale(s) : s.dmgScale);
    if (e.kind === 'smoke_marten') {
      const stolen = Math.min(25, s.gold);
      s.gold -= stolen;
      e.stolen = stolen;
      e.state = 'flee';
      emit(s, 'steal', e.x, e.z, stolen);
    } else if (e.kind === 'smoke_monkey' && !e.stolen && s.gold > 0 && e.special <= 0) {
      // cướp vàng rồi lấy đà nhảy đi: ngắt chiêu để rơi lại
      e.stolen = Math.min(MONKEY.steal, s.gold);
      s.gold -= e.stolen;
      e.state = 'blink';
      e.timer = MONKEY.leap;
      emit(s, 'steal', e.x, e.z, e.stolen);
    } else if (ranged) {
      // đạn bay chậm: dash né được
      Object.assign(freeShot(s), { alive: true, hostile: true, hero: false, x: e.x, y: 2.2, z: e.z, target: -1, tx: target.x, ty: 0.8, tz: target.z, speed: 7.5, dmg });
    } else strike(s, e, target, dmg);
    return;
  }
  const atGate = along > 10.4 && !target.hero && !target.guard && !flying(e);
  moveToward(e, atGate ? dx * 10 : target.x, atGate ? dz * 10 : target.z, speed, dt);
}

function separate(s: NightState, dt: number): void {
  for (const e of s.enemies) {
    if (!e.alive || isBoss(e.kind)) continue;
    const r = s.stats[e.kind].radius;
    s.grid.query(e.x, e.z, r * 2, (id) => {
      const o = s.enemies[id]!;
      if (o === e || !o.alive || flying(o) !== flying(e)) return;
      const dx = e.x - o.x;
      const dz = e.z - o.z;
      const d = Math.hypot(dx, dz);
      const min = (r + s.stats[o.kind].radius) * 0.85;
      if (d >= min || d < 1e-4) return;
      const push = Math.min(min - d, 3 * dt);
      e.x += (dx / d) * push;
      e.z += (dz / d) * push;
    });
    if (flying(e)) continue;
    pushOut(e, 0, 0, TRUNK_RADIUS);
  }
}

function updateField(s: NightState, dt: number): void {
  s.mist = Math.max(0, s.mist - dt);
  s.bastion = Math.max(0, s.bastion - dt);
  s.wings = Math.max(0, s.wings - dt);
  s.reveal = Math.max(0, s.reveal - dt);
  s.gust = Math.max(0, s.gust - dt);
  const gust = s.rule.gust;
  if (gust) {
    s.gustClock += dt;
    if (s.gustClock >= gust.every) {
      s.gustClock = 0;
      s.gust = gust.length;
      emit(s, 'gust');
    }
  }
  if (s.lock) {
    if (s.lock.windup > 0) s.lock.windup -= dt;
    else if ((s.lock.time -= dt) <= 0) s.lock = null;
  }
}

/** Một bước mô phỏng. dt được kẹp ≤ 0.05s. */
export function stepNightCombat(s: NightState, dt: number, input: NightInput): void {
  if (s.result !== 'running') return;
  let step = Math.min(MAX_DT, Math.max(0, dt));
  if (s.hitStop > 0) {
    s.hitStop -= step;
    step *= 0.15;
  }
  s.time += step;
  s.repairCooldown = Math.max(0, s.repairCooldown - step);
  gainRage(s, 1.5 * step);

  s.grid.clear();
  for (const e of s.enemies) if (e.alive) s.grid.insert(e.id, e.x, e.z);

  updateField(s, step);
  updateHero(s, input, step);
  if (input.repair) quickRepair(s);
  updateStructures(s, step);
  updateGuards(s, step);
  for (let i = 0; i < s.enemies.length; i++) updateEnemy(s, s.enemies[i]!, step);
  separate(s, step);
  updateShots(s, step);
  updateRains(s, step);

  // updateShots/strike có thể đã đặt 'lost'
  if ((s.result as NightState['result']) !== 'running') return;
  const bossDown = !!s.boss && !s.boss.alive && s.boss.hp <= 0;
  if (remainingEnemies(s) === 0 || (s.mode === 'daily' && bossDown)) {
    s.result = 'won';
    emit(s, 'won');
  } else if (s.timeLimit && s.time >= s.timeLimit) {
    s.result = 'lost';
    emit(s, 'lost');
  }
}

export { summon };
