// Quà Tuần Tra treo máy: tối đa 12 giờ, sản lượng theo chương đã mở. Thuần TS.
import { activeInnates, itemKey, TEMPLATE_IDS, type ItemKey } from './gear';
import { LEVELS_PER_CHAPTER } from './levels';
import { trackQuest } from './quests';
import { grant, seededRng, type Loot } from './rewards';
import type { SaveData } from './types';

const HOUR = 3600_000;
export const AFK_CAP_MS = 12 * HOUR;
export const AFK_MIN_MS = 60_000;

export const afkChapter = (save: Pick<SaveData, 'unlockedLevel'>) => Math.ceil(save.unlockedLevel / LEVELS_PER_CHAPTER);

export function afkRates(save: Pick<SaveData, 'unlockedLevel' | 'gear'>) {
  const chapter = afkChapter(save);
  const innates = activeInnates(save.gear);
  const bonus = (id: 'afk_gold' | 'afk_dust') => 1 + 0.2 * innates.filter((i) => i === id).length;
  return {
    goldPerHour: Math.round((120 + 60 * (chapter - 1)) * bonus('afk_gold')),
    dustPerHour: Math.round((4 + 2 * (chapter - 1)) * bonus('afk_dust')),
    gemsPer2h: 4 + chapter,
  };
}

/** đồng hồ máy bị vặn lùi thì coi như chưa tích gì */
export const afkElapsed = (save: Pick<SaveData, 'afk'>, now: number) => Math.min(AFK_CAP_MS, Math.max(0, now - save.afk.lastClaimAt));

export function afkPending(save: SaveData, now = Date.now()): Loot {
  const ms = afkElapsed(save, now);
  const hours = ms / HOUR;
  const rate = afkRates(save);
  // mỗi khối 4 giờ có cơ hội rớt; hạt = mốc nhận trước nên xem trước khớp lúc nhận
  const rng = seededRng(Math.floor(save.afk.lastClaimAt / 1000));
  let silverKeys = 0;
  const items: ItemKey[] = [];
  for (let block = 0; block < Math.floor(hours / 4); block++) {
    if (rng() < 0.5) silverKeys++;
    if (rng() < 0.25) items.push(itemKey(TEMPLATE_IDS[Math.floor(rng() * TEMPLATE_IDS.length)]!, 'green'));
  }
  return {
    gold: Math.floor(rate.goldPerHour * hours),
    upgradeDust: Math.floor(rate.dustPerHour * hours),
    gems: Math.floor(hours / 2) * rate.gemsPer2h,
    silverKeys,
    items,
  };
}

export const canClaimAfk = (save: Pick<SaveData, 'afk'>, now = Date.now()) => afkElapsed(save, now) >= AFK_MIN_MS;

export function claimAfk(save: SaveData, now = Date.now()): { save: SaveData; loot: Loot } | null {
  if (!canClaimAfk(save, now)) return null;
  const loot = afkPending(save, now);
  return { loot, save: trackQuest({ ...grant(save, loot), afk: { lastClaimAt: now } }, 'afk', 1, new Date(now)) };
}
