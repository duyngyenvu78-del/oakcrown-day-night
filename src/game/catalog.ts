// Dữ liệu gốc Mùa 1. Chữ hiển thị nằm trong src/i18n/locales (khóa theo id).
import type {
  BiomeId, BossDef, BuildingDef, BuildingId, CaveDir, ChapterDef, EnemyId, HeroDef, HeroId, LevelDef, ShardDef, StorySlide, TribeId, WeatherId,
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
  { biome: 'oak_spring', weather: 'fireflies', caves: ['north'], boss: { id: 'iron_fang', hp: 900, attack: 30 }, enemies: ['ash_pup', 'ash_runner'] },
  { biome: 'sakura_valley', weather: 'petals', caves: ['north', 'east'], boss: { id: 'night_dancer', hp: 1400, attack: 38 }, enemies: ['ash_pup', 'ash_runner', 'bone_shield'] },
  { biome: 'autumn_blaze', weather: 'leaves', caves: ['north', 'west'], boss: { id: 'smoke_monkey', hp: 2100, attack: 46 }, enemies: ['ash_runner', 'bone_shield', 'cinder_howler'] },
  { biome: 'observatory_ridge', weather: 'mist', caves: ['north', 'east', 'west'], boss: { id: 'frost_stag', hp: 3000, attack: 55 }, enemies: ['bone_shield', 'cinder_howler', 'night_stalker'] },
  { biome: 'frost_peak', weather: 'snow', caves: ['north', 'south', 'east'], boss: { id: 'black_crow', hp: 4200, attack: 66 }, enemies: ['night_stalker', 'ash_shaman', 'frost_fang'] },
  { biome: 'eclipse_finale', weather: 'eclipse', caves: ['north', 'east', 'south', 'west'], boss: { id: 'eclipse_beast', hp: 6500, attack: 84 }, enemies: ['ash_shaman', 'frost_fang', 'eclipse_wraith'] },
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
      nights: 2 + Math.floor((i + c) / 3),
      startCrowns: 60 + c * 10,
      enemies: seed.enemies.slice(0, Math.min(seed.enemies.length, 1 + i)),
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

export const SYNERGIES: readonly { id: string; tribes: TribeId[] }[] = [
  { id: 'shield_blade', tribes: ['fox', 'bear'] },
  { id: 'scout_snare', tribes: ['rabbit', 'owl'] },
  { id: 'honey_wall', tribes: ['bear', 'rabbit'] },
  { id: 'oak_alliance', tribes: ['fox', 'rabbit', 'bear', 'owl'] },
];

function building(
  id: BuildingId, core: boolean, statKey: BuildingDef['statKey'],
  cost: [number, number], hp: [number, number], stat: [number, number],
  a: [string, number, number, number], b: [string, number, number, number],
): BuildingDef {
  const branch = (slot: 'a' | 'b', [bid, c, h, s]: [string, number, number, number]) => ({ id: bid, slot, cost: c, hp: h, stat: s });
  return { id, core, statKey, cost, hp, stat, branches: [branch('a', a), branch('b', b)] };
}

export const BUILDINGS: readonly BuildingDef[] = [
  building('berry_garden', true, 'income', [30, 45], [120, 180], [12, 20], ['glasshouse', 70, 220, 38], ['herb_bed', 70, 260, 26]),
  building('lumber_mill', true, 'income', [40, 55], [160, 240], [10, 18], ['quick_sawmill', 80, 300, 34], ['resin_store', 85, 360, 28]),
  building('thorn_fence', true, 'block', [20, 35], [320, 520], [6, 10], ['moss_wall', 65, 1100, 10], ['venom_briar', 65, 700, 28]),
  building('owl_tower', true, 'damage', [50, 70], [200, 300], [18, 30], ['scout_beacon', 110, 380, 44], ['wind_tower', 120, 360, 62]),
  building('bear_barracks', true, 'block', [60, 80], [380, 560], [2, 3], ['iron_bastion', 130, 1200, 3], ['hammer_band', 130, 760, 5]),
  building('rune_shrine', false, 'aura', [70, 90], [240, 340], [8, 14], ['dawn_bell', 140, 460, 24], ['alliance_seal', 150, 480, 22]),
  building('rabbit_trap', false, 'hold', [25, 40], [80, 120], [2, 3], ['vine_net', 60, 160, 5], ['honey_pit', 60, 180, 4]),
];
export const BUILDING_ICONS: Record<BuildingId, string> = {
  berry_garden: '🍓', lumber_mill: '🪵', thorn_fence: '🌿', owl_tower: '🦉', bear_barracks: '🐻', rune_shrine: '🔔', rabbit_trap: '🐇',
};

export const OPENING_SLIDES: readonly StorySlide[] = [
  { id: 'sunstone', art: 'sunstone' },
  { id: 'shatter', art: 'shatter' },
  { id: 'ash', art: 'ash' },
];

export const chapterByNumber = (n: number): ChapterDef => CHAPTERS[Math.min(CHAPTERS.length, Math.max(1, Math.trunc(n) || 1)) - 1]!;
export const levelByOrdinal = (n: number): LevelDef => LEVELS[Math.min(LEVELS.length, Math.max(1, Math.trunc(n) || 1)) - 1]!;
export const levelOrdinal = (l: LevelDef): number => (l.chapter - 1) * LEVELS_PER_CHAPTER + l.index;
