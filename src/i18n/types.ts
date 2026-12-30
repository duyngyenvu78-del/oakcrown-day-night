import type { InnateId, Rarity, Slot, TemplateId } from '../game/gear';
import type { QuestId } from '../game/quests';
import type { DailyModId, WeekRuleId } from '../game/modes';
import type { OakId } from '../game/oakTree';
import type { StoryId } from '../game/story';
import type { BiomeId, BuildingId, EnemyId, HeroId, RuneId, ShardId, SynergyId, TribeId, WeatherId } from '../game/types';

export const LOCALES = ['vi', 'en', 'ja', 'ko', 'zh-CN', 'zh-TW', 'th', 'id', 'fr', 'de', 'es', 'pt'] as const;
export type Locale = (typeof LOCALES)[number];

export const NATIVE_NAMES: Record<Locale, string> = {
  vi: 'Tiếng Việt', en: 'English', ja: '日本語', ko: '한국어', 'zh-CN': '简体中文', 'zh-TW': '繁體中文',
  th: 'ไทย', id: 'Bahasa Indonesia', fr: 'Français', de: 'Deutsch', es: 'Español', pt: 'Português',
};

export interface UiMessages {
  appTitle: string; brand: string; subtitle: string; tagline: string; pillDayNight: string; pillOffline: string; pill3d: string;
  enterKingdom: string; continueChapter: string; skipHint: string; privacyLink: string; privacyTitle: string;
  privacy1: string; privacy2: string; privacy3: string; privacyFull: string;
  close: string; back: string; sound: string; haptics: string; reducedMotion: string; on: string; off: string;
  language: string; languageAuto: string; languageAutoHint: string; localeSwitched: string; undo: string;
  guide: string; settings: string; crowns: string; seeds: string; chapter: string; chapterShort: string; level: string;
  codex: string; heroes: string; day: string; dusk: string; night: string; dawn: string; timeOfDay: string;
  selectStage: string; playStage: string; watchIntro: string; locked: string; codexShards: string; codexPrologue: string; codexBosses: string; boss: string;
  heroChoose: string; heroChosen: string; weapon: string; rage: string; synergyTitle: string;
  statHp: string; statAttack: string; statSpeed: string;
  cavesCount: string; nights: string; plot: string; innerRing: string; outerRing: string; tapPlot: string; buildCost: string;
  statIncome: string; statDamage: string; statBlock: string; statAura: string; statHold: string;
  coreBuilding: string; specialBuilding: string; lv1: string; lv2: string; lv3: string; branchA: string; branchB: string;
  guide1Title: string; guide1: string; guide2Title: string; guide2: string; guide3Title: string; guide3: string; guide4Title: string; guide4: string;
  restoring3d: string; webglMissing: string; rotateTitle: string; rotateHint: string;
}
export type UiKey = keyof UiMessages;

export type ChapterText = [name: string, weather: string, boss: string, bossDesc: string, l1: string, l2: string, l3: string, l4: string, l5: string];
export type HeroText = [name: string, title: string, bio: string, weapon: string, skill1: string, skill1Desc: string, skill2: string, skill2Desc: string];
export type BuildingText = [name: string, desc: string, aName: string, aDesc: string, bName: string, bDesc: string];
export type Pair = [title: string, text: string];
export type DayKey =
  | 'berries'
  | 'wood'
  | 'stageNight'
  | 'synergy'
  | 'synergyNone'
  | 'build'
  | 'upgrade'
  | 'demolish'
  | 'evolve'
  | 'maxed'
  | 'callNight'
  | 'courage'
  | 'innerBuff'
  | 'outerBuff'
  | 'radar'
  | 'north'
  | 'south'
  | 'east'
  | 'west'
  | 'safe'
  | 'defense'
  | 'threat'
  | 'warnAir'
  | 'warnBlock'
  | 'warnBoss'
  | 'warnWeak'
  | 'ready'
  | 'nightReady'
  | 'nextDawn'
  | 'rearrange'
  | 'replay'
  | 'courageGain'
  | 'skip'
  | 'next'
  | 'start'
  | 'hintGarden'
  | 'hintDefense'
  | 'hintNight'
  | 'dawnHarvest'
  | 'notEnough'
  | 'chooseBuilding'
  | 'close'
  | 'castle'
  | 'lastNight';

export type NightKey =
  | 'castle'
  | 'pause'
  | 'resume'
  | 'retry'
  | 'rearrangeDay'
  | 'backLobby'
  | 'victory'
  | 'defeat'
  | 'nextLevel'
  | 'nearMiss'
  | 'bossMiss'
  | 'castleLeft'
  | 'attack'
  | 'dash'
  | 'roar'
  | 'rain'
  | 'patch'
  | 'recovering'
  | 'warnBat'
  | 'warnBoar'
  | 'warnMarten'
  | 'warnStag'
  | 'warnBoss'
  | 'preserved'
  | 'repair'
  | 'ruined'
  | 'enemiesLeft';

export type SeasonKey =
  | 'trap' | 'runeTitle' | 'runeHint' | 'runesTaken' | 'storyIn' | 'storyOut' | 'stories' | 'bestiary' | 'unmet' | 'unlockAfter' | 'heroJoined'
  | 'shardLit' | 'modesOpened' | 'bond' | 'passive' | 'endless' | 'endlessDesc' | 'daily' | 'dailyDesc' | 'weekRule' | 'best' | 'start' | 'nightN'
  | 'reached' | 'nextIn' | 'claimed' | 'reward' | 'timeLeft' | 'score' | 'modifiers' | 'dailyWin' | 'dailyLose';

/** Nội dung Mùa 1: tướng, thẻ, truyện, thời tiết, chế độ dài. */
export interface SeasonText {
  ui: Record<SeasonKey, string>;
  passive: Record<HeroId, string>;
  /** nhãn nút chiêu ngắn */
  short: Record<HeroId, Pair>;
  runes: Record<RuneId, Pair>;
  weather: Record<WeatherId, string>;
  rules: Record<WeekRuleId, Pair>;
  mods: Record<DailyModId, Pair>;
  enemyDesc: Record<EnemyId, string>;
  /** mỗi khung một câu; mở đầu Chương 1 dùng `slides` */
  stories: Record<Exclude<StoryId, 'c1_in'>, string[]>;
}

/** Đại Thụ, cài đặt âm thanh / đồ họa, bia đá Chương 3. */
export type MetaKey =
  | 'title' | 'intro' | 'upgrade' | 'maxed' | 'reset' | 'lv' | 'reroll' | 'rare' | 'music' | 'sfx' | 'quality' | 'qAuto' | 'qLow' | 'qMedium' | 'qHigh'
  | 'fps' | 'torn' | 'tornText';

export type KingdomKey =
  | 'oakShort' | 'fused' | 'gear' | 'chest' | 'afk' | 'day7' | 'quests' | 'power' | 'gold' | 'gems' | 'chestKeys' | 'silverKeys' | 'dust' | 'passPoints' | 'fight' | 'equip' | 'unequip' | 'equipped' | 'upgradeSlot' | 'fuse' | 'fuseAll' | 'slotLevel' | 'maxed' | 'emptySlot' | 'innates' | 'silverChest' | 'goldChest' | 'pityPurple' | 'pityLegendary' | 'open' | 'skip' | 'done' | 'perHour' | 'per2h' | 'waiting' | 'claim' | 'claimGift' | 'rateTitle' | 'dayN' | 'claimed' | 'comeTomorrow' | 'allClaimed' | 'daily' | 'weekly' | 'claimAll' | 'received' | 'bagEmpty' | 'stageChip';

export interface Messages {
  kingdom: Record<KingdomKey, string>;
  slots: Record<Slot, string>;
  rarities: Record<Rarity, string>;
  items: Record<TemplateId, string>;
  innates: Record<InnateId, string>;
  quests: Record<QuestId, string>;
  meta: Record<MetaKey, string>;
  oak: Record<OakId, Pair>;
  season: SeasonText;
  ui: UiMessages;
  chapters: Record<BiomeId, ChapterText>;
  heroes: Record<HeroId, HeroText>;
  tribes: Record<TribeId, string>;
  synergies: Record<SynergyId, Pair>;
  day: Record<DayKey, string>;
  night: Record<NightKey, string>;
  enemies: Record<EnemyId, string>;
  buildings: Record<BuildingId, BuildingText>;
  shards: Record<ShardId, Pair>;
  slides: Record<'sunstone' | 'shatter' | 'ash', Pair>;
}
