// Dữ liệu gốc Mùa 1. Chữ hiển thị nằm trong src/i18n/locales (khóa theo id).
import type {
  BiomeId, BossDef, BuildingDef, BuildingId, CaveDir, ChapterDef, EnemyId, HeroDef, HeroId, LevelDef, ShardDef, StorySlide, SynergyId, TribeId, WeatherId,
} from './types';

export const BIOME_IDS: readonly BiomeId[] = ['oak_spring', 'sakura_valley', 'autumn_blaze', 'observatory_ridge', 'frost_peak', 'eclipse_finale'];
export const TRIBE_IDS: readonly TribeId[] = ['fox', 'rabbit', 'bear', 'owl', 'ash_wolf'];
export const LEVELS_PER_CHAPTER = 5;

interface ChapterSeed {
  biome: BiomeId;
  weather: WeatherId;
  caves: CaveDir[];
  boss: Omit<BossDef, 'chapter'>;
  enemies: EnemyId[];
}

const SEEDS: ChapterSeed[] = [
  { biome: 'oak_spring', weather: 'fireflies', caves: ['north'], boss: { id: 'iron_fang', hp: 900, attack: 30 }, enemies: ['shadow_wolf', 'bat', 'boar'] },
  { biome: 'sakura_valley', weather: 'petals', caves: ['north', 'east'], boss: { id: 'night_dancer', hp: 1400, attack: 38 }, enemies: ['shadow_wolf', 'smoke_marten', 'bat', 'boar'] },
  { biome: 'autumn_blaze', weather: 'leaves', caves: ['north', 'west'], boss: { id: 'smoke_monkey', hp: 2100, attack: 46 }, enemies: ['shadow_wolf', 'ash_stag', 'boar', 'bat', 'smoke_marten'] },
  { biome: 'observatory_ridge', weather: 'mist', caves: ['north', 'east', 'west'], boss: { id: 'frost_stag', hp: 3000, attack: 55 }, enemies: ['shadow_wolf', 'bat', 'smoke_marten', 'ash_stag'] },
  { biome: 'frost_peak', weather: 'snow', caves: ['north', 'south', 'east'], boss: { id: 'black_crow', hp: 4200, attack: 66 }, enemies: ['boar', 'bat', 'smoke_marten', 'ash_stag'] },
  { biome: 'eclipse_finale', weather: 'eclipse', caves: ['north', 'east', 'south', 'west'], boss: { id: 'eclipse_beast', hp: 6500, attack: 84 }, enemies: ['shadow_wolf', 'bat', 'boar', 'smoke_marten', 'ash_stag'] },
];

export const CHAPTERS: readonly ChapterDef[] = SEEDS.map((seed, c): ChapterDef => {
  const number = c + 1;
  const boss: BossDef = { ...seed.boss, chapter: number };
  const levels = Array.from({ length: LEVELS_PER_CHAPTER }, (_, i): LevelDef => {
    // Hướng hang tăng dần trong chương, màn cuối dùng đủ hướng của chương.
    const count = Math.max(1, Math.min(seed.caves.length, seed.caves.length - 1 + (i >= 2 ? 1 : 0)));
    return {
      id: `${number}-${i + 1}`,
      chapter: number,
      index: i + 1,
      caves: seed.caves.slice(0, count),
      nights: 3 + Math.floor((i + c) / 4),
      startGold: 110 + c * 25 + i * 5,
      startWood: 40 + c * 10,
      enemies: seed.enemies,
      ...(i === LEVELS_PER_CHAPTER - 1 ? { boss: boss.id } : {}),
    };
  });
  return { number, biome: seed.biome, weather: seed.weather, caves: seed.caves, boss, levels };
});

export const LEVELS: readonly LevelDef[] = CHAPTERS.flatMap((c) => c.levels);
export const BOSSES: readonly BossDef[] = CHAPTERS.map((c) => c.boss);

export const SHARDS: readonly ShardDef[] = [
  { id: 'dawn', chapter: 1, color: '#ffcf5a' },
  { id: 'noon', chapter: 2, color: '#fff08a' },
  { id: 'dusk', chapter: 3, color: '#ff8a3d' },
  { id: 'daybreak', chapter: 5, color: '#ffa8c4' },
  { id: 'wolf_moon', chapter: 6, color: '#a9c4ff' },
];

export const HEROES: readonly HeroDef[] = [
  { id: 'xich_vi', tribe: 'fox', unlockChapter: 1, hp: 420, attack: 36, speed: 5.2, skills: [{ id: 'sun_slash', rage: 40 }, { id: 'oak_banner', rage: 70 }] },
  { id: 'tram_son', tribe: 'bear', unlockChapter: 2, hp: 760, attack: 44, speed: 3.6, skills: [{ id: 'quake', rage: 50 }, { id: 'stone_hide', rage: 70 }] },
  { id: 'mien_lac', tribe: 'rabbit', unlockChapter: 3, hp: 340, attack: 28, speed: 6.4, skills: [{ id: 'snare_rain', rage: 40 }, { id: 'clover_mend', rage: 60 }] },
  { id: 'ngan_da', tribe: 'owl', unlockChapter: 5, hp: 380, attack: 48, speed: 4.8, skills: [{ id: 'moon_volley', rage: 50 }, { id: 'silent_watch', rage: 80 }] },
];
export const HERO_IDS: readonly HeroId[] = HEROES.map((h) => h.id);
export const HERO_COLORS: Record<HeroId, string> = { xich_vi: '#e4611f', tram_son: '#8a5a37', mien_lac: '#e59bb0', ngan_da: '#7d8fc4' };

/** economy/defense: phần cộng thêm cho mỗi cặp đang kích hoạt. */
export const SYNERGIES: readonly { id: SynergyId; tribes: TribeId[]; economy: number; defense: number }[] = [
  { id: 'hawk_eye', tribes: ['owl', 'bear'], economy: 0, defense: 0.15 },
  { id: 'quick_supply', tribes: ['rabbit', 'fox'], economy: 0.15, defense: 0 },
  { id: 'stronghold', tribes: ['rabbit', 'bear'], economy: 0, defense: 0.15 },
  { id: 'shield_blade', tribes: ['fox', 'bear'], economy: 0, defense: 0.1 },
  { id: 'scout_snare', tribes: ['rabbit', 'owl'], economy: 0, defense: 0.1 },
  { id: 'moon_beacon', tribes: ['fox', 'owl'], economy: 0.05, defense: 0.05 },
  { id: 'kin', tribes: [], economy: 0.1, defense: 0.1 },
  { id: 'oak_alliance', tribes: ['fox', 'rabbit', 'bear', 'owl'], economy: 0.1, defense: 0.1 },
];

function building(
  id: BuildingId, core: boolean, tribe: TribeId, statKey: BuildingDef['statKey'],
  cost: [number, number], wood: [number, number], hp: [number, number], stat: [number, number],
  a: [string, number, number, number, number], b: [string, number, number, number, number],
  extra: Partial<Pick<BuildingDef, 'unlockChapter' | 'yields'>> = {},
): BuildingDef {
  const branch = (slot: 'a' | 'b', [bid, c, w, h, s]: [string, number, number, number, number]) => ({ id: bid, slot, cost: c, wood: w, hp: h, stat: s });
  return { id, core, tribe, statKey, cost, wood, hp, stat, branches: [branch('a', a), branch('b', b)], unlockChapter: 1, ...extra };
}

export const BUILDINGS: readonly BuildingDef[] = [
  building('berry_garden', true, 'rabbit', 'income', [30, 40], [0, 10], [120, 180], [22, 36], ['glasshouse', 60, 25, 220, 64], ['herb_bed', 55, 20, 260, 46], { yields: 'gold' }),
  building('lumber_mill', true, 'fox', 'income', [40, 45], [0, 0], [160, 240], [16, 28], ['quick_sawmill', 65, 10, 300, 52], ['resin_store', 70, 10, 360, 42], { yields: 'wood' }),
  building('thorn_fence', true, 'bear', 'block', [20, 25], [10, 20], [320, 520], [6, 10], ['moss_wall', 45, 40, 1100, 10], ['venom_briar', 50, 35, 700, 28]),
  building('owl_tower', true, 'owl', 'damage', [50, 55], [20, 25], [200, 300], [18, 30], ['scout_beacon', 80, 40, 380, 44], ['wind_tower', 90, 45, 360, 62]),
  building('bear_barracks', true, 'bear', 'block', [60, 60], [25, 30], [380, 560], [2, 3], ['iron_bastion', 90, 50, 1200, 3], ['hammer_band', 95, 45, 760, 3]),
  building('rune_shrine', false, 'fox', 'aura', [70, 70], [30, 30], [240, 340], [8, 14], ['dawn_bell', 100, 50, 460, 24], ['alliance_seal', 110, 50, 480, 22], { unlockChapter: 3 }),
  building('rabbit_trap', false, 'rabbit', 'hold', [25, 30], [10, 15], [80, 120], [2, 3], ['vine_net', 45, 25, 160, 5], ['honey_pit', 50, 20, 180, 4], { unlockChapter: 2 }),
];
export const BUILDING_ICONS: Record<BuildingId, string> = {
  berry_garden: '🍓', lumber_mill: '🪵', thorn_fence: '🌿', owl_tower: '🦉', bear_barracks: '🐻', rune_shrine: '🔔', rabbit_trap: '🐇',
};

export const ENEMIES: Record<EnemyId, { power: number; flying?: boolean; charger?: boolean; icon: string }> = {
  shadow_wolf: { power: 3, icon: '🐺' },
  bat: { power: 2.5, flying: true, icon: '🦇' },
  boar: { power: 12, charger: true, icon: '🐗' },
  smoke_marten: { power: 9, icon: '🦨' },
  ash_stag: { power: 15, charger: true, icon: '🦌' },
};

export const OPENING_SLIDES: readonly StorySlide[] = [
  { id: 'sunstone', art: 'sunstone' },
  { id: 'shatter', art: 'shatter' },
  { id: 'ash', art: 'ash' },
];

export const chapterByNumber = (n: number): ChapterDef => CHAPTERS[Math.min(CHAPTERS.length, Math.max(1, Math.trunc(n) || 1)) - 1]!;
export const levelByOrdinal = (n: number): LevelDef => LEVELS[Math.min(LEVELS.length, Math.max(1, Math.trunc(n) || 1)) - 1]!;
export const levelOrdinal = (l: LevelDef): number => (l.chapter - 1) * LEVELS_PER_CHAPTER + l.index;
