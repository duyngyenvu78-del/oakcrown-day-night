// Đêm Vĩnh Hằng (luật tuần theo ISO week) và Săn Boss Trăng Máu (seed theo ngày). 100% offline.
import { buildWave, BOSSES, chapterByNumber, levelOrdinal, type Wave } from './levels';
import type { BossId, CaveDir, LevelDef } from './types';

export type GameMode = 'campaign' | 'endless' | 'daily';
export type WeekRuleId = 'poison_wind' | 'bat_swarm' | 'rich_soil' | 'blood_moon';
export type DailyModId = 'swift_foes' | 'thick_hide' | 'full_rage' | 'brittle_walls' | 'iron_oak' | 'bat_escort';
export const WEEK_RULES: readonly WeekRuleId[] = ['poison_wind', 'bat_swarm', 'rich_soil', 'blood_moon'];
export const DAILY_MODS: readonly DailyModId[] = ['swift_foes', 'thick_hide', 'full_rage', 'brittle_walls', 'iron_oak', 'bat_escort'];
export const DAILY_SECONDS = 90;
export const DAILY_REWARD = { crowns: 80, seeds: 2 } as const;
export const ENDLESS_UNLOCK_LEVEL = 5;
export const modesUnlocked = (unlockedLevel: number) => unlockedLevel > ENDLESS_UNLOCK_LEVEL;

export interface RunSpec {
  mode: GameMode;
  chapter: number;
  rule?: WeekRuleId;
  date?: string;
  boss?: BossId;
  mods?: DailyModId[];
}

export function isoWeek(date: Date): { year: number; week: number } {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7)); // thứ Năm cùng tuần
  const year = d.getUTCFullYear();
  return { year, week: Math.ceil(((d.getTime() - Date.UTC(year, 0, 1)) / 86400000 + 1) / 7) };
}
export function weekRule(date: Date): WeekRuleId {
  const { year, week } = isoWeek(date);
  return WEEK_RULES[(year * 53 + week) % WEEK_RULES.length]!;
}

/** Ngày theo giờ máy. */
export const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
export function hashSeed(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}
export function msToTomorrow(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1).getTime() - date.getTime();
}

export function dailyChallenge(key: string): { date: string; seed: number; boss: BossId; chapter: number; mods: DailyModId[] } {
  const seed = hashSeed(key);
  let x = seed;
  const next = (n: number) => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return Math.floor((x / 4294967296) * n);
  };
  const boss = BOSSES[next(BOSSES.length)]!;
  const pool = [...DAILY_MODS];
  const mods = [0, 1, 2].map(() => pool.splice(next(pool.length), 1)[0]!);
  return { date: key, seed, boss: boss.id, chapter: boss.chapter, mods };
}

/** Màn mẫu (bối cảnh, hướng hang, tài nguyên) của một chương trong chế độ dài. */
export const modeLevel = (chapter: number): LevelDef => chapterByNumber(chapter).levels[2]!;
export const modeLevelNumber = (chapter: number) => levelOrdinal(modeLevel(chapter));
export const bossNightEvery = (rule?: WeekRuleId) => (rule === 'blood_moon' ? 3 : 5);

export function endlessWave(spec: RunSpec, night: number): Wave {
  const chapter = chapterByNumber(spec.chapter);
  const level = modeLevel(spec.chapter);
  const dirs: CaveDir[] = chapter.caves.slice(0, Math.min(chapter.caves.length, 1 + Math.floor((night - 1) / 2)));
  const boss = night % bossNightEvery(spec.rule) === 0 ? chapter.boss.id : undefined;
  const wave = buildWave(level, night, dirs, boss);
  if (spec.rule === 'bat_swarm') wave.groups.push({ dir: dirs[night % dirs.length]!, enemy: 'bat', count: Math.min(16, 4 + night) });
  return wave;
}

export function dailyWave(spec: RunSpec): Wave {
  const chapter = chapterByNumber(spec.chapter);
  const dirs = chapter.caves.slice(0, 2);
  const groups: Wave['groups'] = [
    { dir: dirs[0]!, enemy: 'shadow_wolf', count: 6 },
    { dir: dirs[dirs.length - 1]!, enemy: spec.mods?.includes('bat_escort') ? 'bat' : chapter.number > 1 ? 'smoke_marten' : 'boar', count: spec.mods?.includes('bat_escort') ? 8 : 2 },
  ];
  return { night: 1, dirs, groups, boss: { id: spec.boss!, dir: dirs[0]!, power: 30 + chapter.number * 20 }, threatPower: 60 + chapter.number * 20 };
}
