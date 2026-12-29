// Mùa 1: bảng cân bằng 30 màn, hàm sinh đợt quái và thời tiết.
import { BOSS_STATS } from './bosses';
import type { BiomeId, BossDef, BossId, CaveDir, ChapterDef, EnemyId, LevelDef, WeatherId } from './types';

export const LEVELS_PER_CHAPTER = 5;

export const ENEMIES: Record<EnemyId, { power: number; flying?: boolean; charger?: boolean; icon: string }> = {
  shadow_wolf: { power: 3, icon: '🐺' },
  bat: { power: 2.5, flying: true, icon: '🦇' },
  boar: { power: 12, charger: true, icon: '🐗' },
  smoke_marten: { power: 9, icon: '🦨' },
  ash_stag: { power: 15, charger: true, icon: '🦌' },
};

interface ChapterSeed {
  biome: BiomeId;
  weather: WeatherId;
  caves: CaveDir[];
  boss: BossId;
  /** loài mới của chương đứng thứ hai để xuất hiện ngay đêm đầu */
  enemies: EnemyId[];
  /** mỗi màn: [số hướng hang, số đêm, Quả Mọng đầu màn, Gỗ đầu màn] */
  levels: [number, number, number, number][];
}

const SEEDS: ChapterSeed[] = [
  {
    biome: 'oak_spring', weather: 'fireflies', caves: ['north', 'east'], boss: 'iron_fang', enemies: ['shadow_wolf', 'bat', 'boar'],
    levels: [[1, 3, 110, 40], [1, 3, 120, 45], [2, 3, 130, 50], [2, 3, 140, 55], [2, 4, 160, 65]],
  },
  {
    biome: 'sakura_valley', weather: 'petals', caves: ['north', 'east'], boss: 'night_dancer', enemies: ['shadow_wolf', 'smoke_marten', 'bat', 'boar'],
    levels: [[2, 3, 170, 70], [2, 3, 180, 75], [2, 4, 190, 80], [2, 4, 200, 85], [2, 4, 230, 100]],
  },
  {
    biome: 'autumn_blaze', weather: 'leaves', caves: ['north', 'west', 'east'], boss: 'smoke_monkey', enemies: ['shadow_wolf', 'boar', 'smoke_marten', 'bat'],
    levels: [[2, 3, 230, 100], [2, 4, 240, 105], [3, 4, 250, 110], [3, 4, 260, 115], [3, 4, 290, 130]],
  },
  {
    biome: 'observatory_ridge', weather: 'mist', caves: ['north', 'east', 'west'], boss: 'frost_stag', enemies: ['shadow_wolf', 'ash_stag', 'bat', 'smoke_marten'],
    levels: [[2, 4, 290, 130], [3, 4, 300, 135], [3, 4, 310, 140], [3, 4, 320, 145], [3, 5, 350, 160]],
  },
  {
    biome: 'frost_peak', weather: 'snow', caves: ['north', 'south', 'east'], boss: 'black_crow', enemies: ['shadow_wolf', 'boar', 'bat', 'smoke_marten', 'ash_stag'],
    levels: [[3, 4, 350, 160], [3, 4, 360, 165], [3, 4, 370, 170], [3, 5, 380, 175], [3, 5, 420, 190]],
  },
  {
    biome: 'eclipse_finale', weather: 'eclipse', caves: ['north', 'east', 'south', 'west'], boss: 'eclipse_beast', enemies: ['shadow_wolf', 'bat', 'boar', 'smoke_marten', 'ash_stag'],
    levels: [[4, 4, 430, 195], [4, 4, 450, 205], [4, 5, 470, 215], [4, 5, 490, 225], [4, 5, 560, 260]],
  },
];

export const CHAPTERS: readonly ChapterDef[] = SEEDS.map((seed, c): ChapterDef => {
  const number = c + 1;
  const boss: BossDef = { id: seed.boss, chapter: number, hp: BOSS_STATS[seed.boss].hp, attack: BOSS_STATS[seed.boss].dmg };
  const levels = seed.levels.map(([caves, nights, startGold, startWood], i): LevelDef => ({
    id: `${number}-${i + 1}`,
    chapter: number,
    index: i + 1,
    caves: seed.caves.slice(0, caves),
    nights,
    startGold,
    startWood,
    enemies: seed.enemies,
    ...(i === LEVELS_PER_CHAPTER - 1 ? { boss: seed.boss } : {}),
  }));
  return { number, biome: seed.biome, weather: seed.weather, caves: seed.caves, boss, levels };
});

export const LEVELS: readonly LevelDef[] = CHAPTERS.flatMap((c) => c.levels);
export const BOSSES: readonly BossDef[] = CHAPTERS.map((c) => c.boss);
export const chapterByNumber = (n: number): ChapterDef => CHAPTERS[Math.min(CHAPTERS.length, Math.max(1, Math.trunc(n) || 1)) - 1]!;
export const levelByOrdinal = (n: number): LevelDef => LEVELS[Math.min(LEVELS.length, Math.max(1, Math.trunc(n) || 1)) - 1]!;
export const levelOrdinal = (l: LevelDef): number => (l.chapter - 1) * LEVELS_PER_CHAPTER + l.index;

/* ---------- đợt quái ---------- */
export interface WaveGroup {
  dir: CaveDir;
  enemy: EnemyId;
  count: number;
}
export interface Wave {
  night: number;
  dirs: CaveDir[];
  groups: WaveGroup[];
  boss?: { id: BossId; dir: CaveDir; power: number };
  threatPower: number;
}

/** Hệ số đợt quái cho cả 30 màn. */
export function waveScale(levelNumber: number, night: number) {
  return { hp: 1 + 0.085 * (levelNumber - 1) + 0.1 * (night - 1), dmg: 1 + 0.045 * (levelNumber - 1) + 0.05 * (night - 1) };
}
export const castleMaxHp = (levelNumber: number) => 600 + 30 * (levelNumber - 1);

const MAX_GROUP = 22;

export function buildWave(level: LevelDef, night: number, dirs: CaveDir[], boss?: BossId): Wave {
  // từ Chương 2, loài mới của chương xuất hiện ngay đêm đầu
  const kinds = level.enemies.slice(0, Math.min(level.enemies.length, night + Math.floor((level.index - 1) / 2) + (level.chapter > 1 ? 1 : 0)));
  const size = 2 + Math.min(night, 12) + level.chapter * 0.75;
  const groups: WaveGroup[] = kinds.map((enemy, i) => ({
    enemy,
    dir: dirs[(i + night - 1) % dirs.length]!,
    count: Math.min(MAX_GROUP, Math.max(2, Math.round(size * (6 / ENEMIES[enemy].power) * (i === 0 ? 1 : 0.8)))),
  }));
  // mọi cửa đã mở đều có ít nhất một nhóm
  for (const dir of dirs) {
    if (!groups.some((g) => g.dir === dir)) groups.push({ dir, enemy: kinds[0]!, count: Math.min(8, 1 + night) });
  }
  const head = boss ? { id: boss, dir: dirs[0]!, power: 30 + level.chapter * 20 } : undefined;
  const threatPower = groups.reduce((n, g) => n + g.count * ENEMIES[g.enemy].power, head?.power ?? 0);
  return { night, dirs, groups, ...(head ? { boss: head } : {}), threatPower };
}

export function waveFor(level: LevelDef, night: number): Wave {
  const dirs = level.caves.slice(0, Math.max(1, Math.ceil((level.caves.length * night) / level.nights)));
  return buildWave(level, night, dirs, night === level.nights ? level.boss : undefined);
}

/* ---------- thời tiết ---------- */
export interface WeatherRule {
  /** hệ số tốc độ quái và tướng (mưa) */
  speed: number;
  /** đợt gió làm đuốc thu hẹp: chu kỳ và độ dài (giây), hệ số tầm rọi */
  gust?: { every: number; length: number; light: number };
  /** tháp ngoài vùng sáng đuốc bắn chậm hơn */
  towerSlow: number;
  /** Sói Tro đồng minh tiếp ứng */
  allies: number;
}
export const WEATHER_RULES: Record<WeatherId, WeatherRule> = {
  fireflies: { speed: 1, towerSlow: 1, allies: 0 },
  petals: { speed: 0.9, towerSlow: 1, allies: 0 },
  leaves: { speed: 1, towerSlow: 1, allies: 0, gust: { every: 15, length: 6, light: 0.5 } },
  mist: { speed: 1, towerSlow: 1, allies: 0 },
  snow: { speed: 1, towerSlow: 1.22, allies: 0 },
  eclipse: { speed: 1, towerSlow: 1, allies: 2 },
};
/** vùng sáng đuốc quanh Cây Sồi: tháp vòng ngoài nằm ngoài vùng này */
export const TORCH_RADIUS = 7.5;
