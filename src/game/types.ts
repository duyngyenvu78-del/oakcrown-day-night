// Kiểu dữ liệu dài hạn của Oakcrown (dùng chung cho Prompt 1–6).
export type TimePhase = 'dawn' | 'day' | 'dusk' | 'night';
export type BiomeId = 'oak_spring' | 'sakura_valley' | 'autumn_blaze' | 'observatory_ridge' | 'frost_peak' | 'eclipse_finale';
export type TribeId = 'fox' | 'rabbit' | 'bear' | 'owl' | 'ash_wolf';
export type HeroId = 'xich_vi' | 'tram_son' | 'mien_lac' | 'ngan_da';
export type BuildingId = 'berry_garden' | 'lumber_mill' | 'thorn_fence' | 'owl_tower' | 'bear_barracks' | 'rune_shrine' | 'rabbit_trap';
export type EnemyId = 'shadow_wolf' | 'bat' | 'boar' | 'smoke_marten' | 'ash_stag';
export type SynergyId = 'hawk_eye' | 'quick_supply' | 'stronghold' | 'shield_blade' | 'scout_snare' | 'moon_beacon' | 'kin' | 'oak_alliance';
export type ResourceId = 'gold' | 'wood';
export type BossId = 'iron_fang' | 'night_dancer' | 'smoke_monkey' | 'frost_stag' | 'black_crow' | 'eclipse_beast';
export type ShardId = 'dawn' | 'noon' | 'dusk' | 'daybreak' | 'wolf_moon';
export type CaveDir = 'north' | 'east' | 'south' | 'west';
export type WeatherId = 'fireflies' | 'petals' | 'leaves' | 'mist' | 'snow' | 'eclipse';
export type StatKey = 'income' | 'damage' | 'block' | 'aura' | 'hold';

export interface BranchDef {
  id: string;
  slot: 'a' | 'b';
  cost: number;
  wood: number;
  hp: number;
  stat: number;
}

export interface BuildingDef {
  id: BuildingId;
  core: boolean;
  tribe: TribeId;
  unlockChapter: number;
  /** công trình kinh tế sinh tài nguyên gì */
  yields?: ResourceId;
  cost: [lv1: number, lv2: number];
  wood: [lv1: number, lv2: number];
  hp: [lv1: number, lv2: number];
  statKey: StatKey;
  stat: [lv1: number, lv2: number];
  branches: [BranchDef, BranchDef];
}

export interface HeroDef {
  id: HeroId;
  tribe: TribeId;
  unlockChapter: number;
  hp: number;
  attack: number;
  speed: number;
  skills: [{ id: string; rage: number }, { id: string; rage: number }];
}

export interface BossDef {
  id: BossId;
  chapter: number;
  hp: number;
  attack: number;
}

export interface LevelDef {
  id: string;
  chapter: number;
  index: number;
  caves: CaveDir[];
  nights: number;
  startGold: number;
  startWood: number;
  enemies: EnemyId[];
  boss?: BossId;
}

export interface ChapterDef {
  number: number;
  biome: BiomeId;
  weather: WeatherId;
  caves: CaveDir[];
  boss: BossDef;
  levels: LevelDef[];
}

export interface StorySlide {
  id: string;
  art: 'sunstone' | 'shatter' | 'ash';
}

export interface ShardDef {
  id: ShardId;
  chapter: number;
  color: string;
}

export type LanguageMode = 'auto' | 'manual';

export interface SaveData {
  version: number;
  crowns: number;
  seeds: number;
  unlockedLevel: number;
  selectedHero: HeroId;
  languageMode: LanguageMode;
  manualLocale?: string;
  settings: { sound: boolean; haptics: boolean; reducedMotion: boolean };
  seenStoryChapters?: number[];
  dayTutorialDone?: boolean;
  /** số sao cao nhất theo số màn 1–30 */
  levelStars?: Record<string, number>;
  /** Để dành cho v1.1; v1.0 không có UI. */
  lives?: number;
}
