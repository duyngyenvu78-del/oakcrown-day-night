import { BOSSES, HERO_IDS, heroUnlocked, LEVELS, LEVELS_PER_CHAPTER, SHARDS } from './game/catalog';
import { PITY_LEGENDARY, PITY_PURPLE } from './game/gacha';
import { cleanGear, starterGear } from './game/gear';
import { cleanLogin } from './game/loginRewards';
import { dateKey, DAILY_REWARD } from './game/modes';
import { cleanQuests, freshQuests } from './game/quests';
import { cleanOak, noOak } from './game/oakTree';
import { QUALITY_MODES, type QualityMode } from './game/quality';
import type { BossId, HeroId, SaveData } from './game/types';

export const SAVE_KEY = 'oakcrown.save';
export const SAVE_VERSION = 4;
/** Các tham số chỉ để xem thử: có mặt một trong số này thì không ghi save. */
export const PREVIEW_PARAMS = ['lang', 'country', 'chapter', 'tod', 'preview', 'capture', 'day', 'night', 'level', 'hero', 'boss', 'mode', 'runes', 'story', 'oak', 'qa', 'scene', 'clean', 'gear', 'chest', 'afk', 'day7', 'quests', 'map'] as const;

export const defaultSave = (): SaveData => ({
  version: SAVE_VERSION,
  crowns: 120,
  seeds: 3,
  gold: 1200,
  gems: 300,
  chestKeys: 5,
  silverKeys: 10,
  upgradeDust: 30,
  passPoints: 0,
  gear: starterGear(),
  pity: { purple: 0, legendary: 0 },
  afk: { lastClaimAt: Date.now() },
  login: { claimed: 0 },
  quests: freshQuests(),
  unlockedLevel: 1,
  selectedHero: 'xich_vi',
  languageMode: 'auto',
  settings: { sound: true, haptics: true, reducedMotion: false, musicVolume: 0.7, sfxVolume: 1, quality: 'auto', showFps: false },
  oakUpgrades: noOak(),
  unlockedHeroes: ['xich_vi'],
  seenStoryIds: [],
  bestEndlessNight: 0,
  dailyBestScore: 0,
  discoveredShards: [],
  defeatedBosses: [],
  chapterStars: {},
});

/** Chương đã phá: đã thắng màn cuối của chương. */
export function clearedChapters(save: Pick<SaveData, 'unlockedLevel' | 'levelStars'>): number[] {
  return BOSSES.map((b) => b.chapter).filter((c) => save.unlockedLevel > c * LEVELS_PER_CHAPTER || (save.levelStars?.[String(c * LEVELS_PER_CHAPTER)] ?? 0) > 0);
}

/** Các trường suy ra từ tiến trình màn; giữ nguyên thứ đã mở dù tiến trình thế nào. */
export function syncProgress(save: SaveData): SaveData {
  const cleared = clearedChapters(save);
  const union = <T,>(a: readonly T[], b: readonly T[]) => [...new Set([...a, ...b])];
  const chapterStars: Record<string, number> = {};
  for (const [level, stars] of Object.entries(save.levelStars ?? {})) {
    const c = String(Math.ceil(Number(level) / LEVELS_PER_CHAPTER));
    chapterStars[c] = (chapterStars[c] ?? 0) + stars;
  }
  return {
    ...save,
    unlockedHeroes: union(save.unlockedHeroes, HERO_IDS.filter((id) => heroUnlocked(id, save.unlockedLevel) || cleared.length * LEVELS_PER_CHAPTER >= LEVELS.length)),
    // mảnh suy ra hoàn toàn từ chương đã phá (save cũ gắn mảnh với Chương 3 được sửa lại)
    discoveredShards: SHARDS.filter((x) => cleared.includes(x.chapter)).map((x) => x.id),
    defeatedBosses: union(save.defeatedBosses, BOSSES.filter((b) => cleared.includes(b.chapter)).map((b) => b.id)),
    chapterStars,
  };
}

export function isReadOnlySession(search: string): boolean {
  const params = new URLSearchParams(search);
  return PREVIEW_PARAMS.some((p) => params.has(p));
}

const int = (v: unknown, fallback: number, min = 0, max = 1e9): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.trunc(v))) : fallback;
const bool = (v: unknown, fallback: boolean): boolean => (typeof v === 'boolean' ? v : fallback);
const volume = (v: unknown, fallback: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : fallback);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {});

/** Nhận dữ liệu bất kỳ (kể cả bản cũ không có version) và trả về SaveData hợp lệ. */
export function migrate(raw: unknown): SaveData {
  const d = defaultSave();
  const s = obj(raw);
  const settings = obj(s.settings);
  const manualLocale = typeof s.manualLocale === 'string' ? s.manualLocale : undefined;
  const out: SaveData = {
    version: SAVE_VERSION,
    crowns: int(s.crowns, d.crowns),
    seeds: int(s.seeds, d.seeds),
    gold: int(s.gold, d.gold),
    gems: int(s.gems, d.gems),
    chestKeys: int(s.chestKeys, d.chestKeys),
    silverKeys: int(s.silverKeys, d.silverKeys),
    upgradeDust: int(s.upgradeDust, d.upgradeDust),
    passPoints: int(s.passPoints, d.passPoints),
    gear: cleanGear(s.gear),
    pity: { purple: int(obj(s.pity).purple, 0, 0, PITY_PURPLE - 1), legendary: int(obj(s.pity).legendary, 0, 0, PITY_LEGENDARY - 1) },
    afk: { lastClaimAt: int(obj(s.afk).lastClaimAt, d.afk.lastClaimAt, 0, 1e14) },
    login: cleanLogin(s.login),
    quests: cleanQuests(s.quests),
    unlockedLevel: int(s.unlockedLevel, d.unlockedLevel, 1, LEVELS.length),
    selectedHero: HERO_IDS.includes(s.selectedHero as HeroId) ? (s.selectedHero as HeroId) : d.selectedHero,
    languageMode: s.languageMode === 'manual' && manualLocale ? 'manual' : 'auto',
    settings: {
      sound: bool(settings.sound, d.settings.sound),
      haptics: bool(settings.haptics, d.settings.haptics),
      reducedMotion: bool(settings.reducedMotion, d.settings.reducedMotion),
      musicVolume: volume(settings.musicVolume, d.settings.musicVolume),
      sfxVolume: volume(settings.sfxVolume, d.settings.sfxVolume),
      quality: QUALITY_MODES.includes(settings.quality as QualityMode) ? (settings.quality as QualityMode) : d.settings.quality,
      showFps: bool(settings.showFps, d.settings.showFps),
    },
    oakUpgrades: cleanOak(s.oakUpgrades),
    unlockedHeroes: d.unlockedHeroes, seenStoryIds: [], bestEndlessNight: 0, dailyBestScore: 0, discoveredShards: [], defeatedBosses: [], chapterStars: {},
  };
  if (manualLocale) out.manualLocale = manualLocale;
  const list = <T extends string>(v: unknown, ok: (x: string) => boolean): T[] => (Array.isArray(v) ? [...new Set(v.filter((x): x is T => typeof x === 'string' && ok(x)))] : []);
  // save Prompt 1–3 ghi số chương đã xem mở đầu
  const old = Array.isArray(s.seenStoryChapters) ? s.seenStoryChapters.filter((n): n is number => Number.isInteger(n) && n >= 1 && n <= 6).map((n) => `c${n}_in`) : [];
  out.seenStoryIds = [...new Set([...old, ...list<string>(s.seenStoryIds, (x) => /^c[1-6]_(in|out)$/.test(x))])];
  out.unlockedHeroes = [...new Set<HeroId>(['xich_vi', ...list<HeroId>(s.unlockedHeroes, (x) => HERO_IDS.includes(x as HeroId))])];
  out.defeatedBosses = list<BossId>(s.defeatedBosses, (x) => BOSSES.some((b) => b.id === x));
  out.bestEndlessNight = int(s.bestEndlessNight, 0);
  out.dailyBestScore = int(s.dailyBestScore, 0);
  if (typeof s.lastDailyClaimDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s.lastDailyClaimDate)) out.lastDailyClaimDate = s.lastDailyClaimDate;
  if (typeof s.dayTutorialDone === 'boolean') out.dayTutorialDone = s.dayTutorialDone;
  const stars = Object.entries(obj(s.levelStars)).filter(([k, v]) => Number(k) >= 1 && Number(k) <= LEVELS.length && typeof v === 'number');
  if (stars.length) out.levelStars = Object.fromEntries(stars.map(([k, v]) => [k, int(v, 0, 0, 3)]));
  if (typeof s.lives === 'number') out.lives = int(s.lives, 0);
  const synced = syncProgress(out);
  // không còn tướng chưa mở được chọn
  if (!synced.unlockedHeroes.includes(synced.selectedHero)) synced.selectedHero = 'xich_vi';
  return synced;
}

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;
const backend = (): StorageLike | null => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null; // Safari riêng tư / iframe bị chặn
  }
};

export function loadSave(store: StorageLike | null = backend()): SaveData {
  try {
    const raw = store?.getItem(SAVE_KEY);
    return raw ? migrate(JSON.parse(raw)) : defaultSave();
  } catch {
    return defaultSave();
  }
}

export function writeSave(data: SaveData, search: string, store: StorageLike | null = backend()): boolean {
  if (isReadOnlySession(search)) return false;
  try {
    // Bản mới hơn đã lưu (người chơi hạ cấp app): không đè.
    const old = store?.getItem(SAVE_KEY);
    if (old) {
      try {
        if (int(obj(JSON.parse(old)).version, 0) > SAVE_VERSION) return false;
      } catch {
        /* dữ liệu hỏng: cho phép ghi lại */
      }
    }
    store?.setItem(SAVE_KEY, JSON.stringify(data));
    return !!store;
  } catch {
    return false;
  }
}

export interface Reward {
  crowns: number;
  seeds: number;
  unlocked: boolean;
}

/** Thắng màn: lưu sao cao nhất, thưởng Vương Miện / Hạt Sáng (chơi lại chỉ nhận phần sao tăng thêm), mở màn kế. */
export function applyVictory(save: SaveData, levelNumber: number, stars: number): { save: SaveData; reward: Reward } {
  const key = String(levelNumber);
  const before = save.levelStars?.[key] ?? 0;
  const gained = Math.max(0, stars - before);
  const reward: Reward = {
    crowns: (before === 0 ? 40 + levelNumber * 2 : 0) + gained * 20,
    seeds: gained,
    unlocked: levelNumber === save.unlockedLevel && levelNumber < LEVELS.length,
  };
  return {
    reward,
    save: syncProgress({
      ...save,
      crowns: save.crowns + reward.crowns,
      seeds: save.seeds + reward.seeds,
      unlockedLevel: Math.max(save.unlockedLevel, Math.min(LEVELS.length, levelNumber + 1)),
      levelStars: { ...save.levelStars, [key]: Math.max(before, stars) },
    }),
  };
}

/** Kỷ lục Đêm Vĩnh Hằng: số đêm đã trụ qua. */
export const recordEndless = (save: SaveData, nights: number): SaveData => ({ ...save, bestEndlessNight: Math.max(save.bestEndlessNight, nights) });

/** Thắng Săn Boss: điểm cao và thưởng lần đầu trong ngày. */
export function claimDaily(save: SaveData, date: string, score: number, today = dateKey(new Date())): { save: SaveData; reward: Reward } {
  const first = date === today && save.lastDailyClaimDate !== date;
  const reward: Reward = { crowns: first ? DAILY_REWARD.crowns : 0, seeds: first ? DAILY_REWARD.seeds : 0, unlocked: false };
  return {
    reward,
    save: {
      ...save,
      crowns: save.crowns + reward.crowns,
      seeds: save.seeds + reward.seeds,
      dailyBestScore: Math.max(save.dailyBestScore, score),
      ...(first ? { lastDailyClaimDate: date } : {}),
    },
  };
}
