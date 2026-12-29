import { HERO_IDS, LEVELS } from './game/catalog';
import type { HeroId, SaveData } from './game/types';

export const SAVE_KEY = 'oakcrown.save';
export const SAVE_VERSION = 1;
/** Các tham số chỉ để xem thử: có mặt một trong số này thì không ghi save. */
export const PREVIEW_PARAMS = ['lang', 'country', 'chapter', 'tod', 'preview', 'capture', 'day', 'night', 'level'] as const;

export const defaultSave = (): SaveData => ({
  version: SAVE_VERSION,
  crowns: 120,
  seeds: 3,
  unlockedLevel: 1,
  selectedHero: 'xich_vi',
  languageMode: 'auto',
  settings: { sound: true, haptics: true, reducedMotion: false },
});

export function isReadOnlySession(search: string): boolean {
  const params = new URLSearchParams(search);
  return PREVIEW_PARAMS.some((p) => params.has(p));
}

const int = (v: unknown, fallback: number, min = 0, max = 1e9): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.trunc(v))) : fallback;
const bool = (v: unknown, fallback: boolean): boolean => (typeof v === 'boolean' ? v : fallback);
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
    unlockedLevel: int(s.unlockedLevel, d.unlockedLevel, 1, LEVELS.length),
    selectedHero: HERO_IDS.includes(s.selectedHero as HeroId) ? (s.selectedHero as HeroId) : d.selectedHero,
    languageMode: s.languageMode === 'manual' && manualLocale ? 'manual' : 'auto',
    settings: {
      sound: bool(settings.sound, d.settings.sound),
      haptics: bool(settings.haptics, d.settings.haptics),
      reducedMotion: bool(settings.reducedMotion, d.settings.reducedMotion),
    },
  };
  if (manualLocale) out.manualLocale = manualLocale;
  if (Array.isArray(s.seenStoryChapters)) out.seenStoryChapters = [...new Set(s.seenStoryChapters.filter((n): n is number => Number.isInteger(n) && n >= 1 && n <= 6))];
  if (typeof s.dayTutorialDone === 'boolean') out.dayTutorialDone = s.dayTutorialDone;
  const stars = Object.entries(obj(s.levelStars)).filter(([k, v]) => Number(k) >= 1 && Number(k) <= LEVELS.length && typeof v === 'number');
  if (stars.length) out.levelStars = Object.fromEntries(stars.map(([k, v]) => [k, int(v, 0, 0, 3)]));
  if (typeof s.lives === 'number') out.lives = int(s.lives, 0);
  return out;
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
    save: {
      ...save,
      crowns: save.crowns + reward.crowns,
      seeds: save.seeds + reward.seeds,
      unlockedLevel: Math.max(save.unlockedLevel, Math.min(LEVELS.length, levelNumber + 1)),
      levelStars: { ...save.levelStars, [key]: Math.max(before, stars) },
    },
  };
}
