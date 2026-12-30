// Sự kiện Tân Thủ 7 Ngày: mỗi ngày (theo lịch máy) nhận một ô, không cần liên tiếp. Thuần TS.
import { grant, type Loot } from './rewards';
import type { SaveData } from './types';

export const LOGIN_REWARDS: readonly Loot[] = [
  { gold: 500, chestKeys: 3 },
  { items: ['dawn_blade:purple'] },
  { gems: 150, upgradeDust: 20 },
  { gold: 1000, silverKeys: 5 },
  { chestKeys: 10 },
  { gems: 200, items: ['frost_cloak:blue'] },
  { hero: 'mien_lac' },
];
/** đã có Miên Lạc thì ngày 7 đổi thành Đá Nhật Thạch */
export const HERO_REFUND: Loot = { gems: 500 };

export interface LoginState {
  claimed: number;
  lastDate?: string;
}

export function cleanLogin(raw: unknown): LoginState {
  const src = (raw && typeof raw === 'object' ? raw : {}) as { claimed?: unknown; lastDate?: unknown };
  const claimed = typeof src.claimed === 'number' && Number.isFinite(src.claimed) ? Math.min(LOGIN_REWARDS.length, Math.max(0, Math.trunc(src.claimed))) : 0;
  return typeof src.lastDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(src.lastDate) ? { claimed, lastDate: src.lastDate } : { claimed };
}

export const loginReward = (save: Pick<SaveData, 'unlockedHeroes'>, index: number): Loot => {
  const loot = LOGIN_REWARDS[index]!;
  return loot.hero && save.unlockedHeroes.includes(loot.hero) ? HERO_REFUND : loot;
};

/** `today` dạng YYYY-MM-DD; chỉ tiến về sau nên vặn lùi đồng hồ không nhận lại được. */
export const canClaimLogin = (save: Pick<SaveData, 'login'>, today: string) =>
  save.login.claimed < LOGIN_REWARDS.length && (!save.login.lastDate || today > save.login.lastDate);

export function claimLogin(save: SaveData, today: string): { save: SaveData; loot: Loot } | null {
  if (!canClaimLogin(save, today)) return null;
  const loot = loginReward(save, save.login.claimed);
  return { loot, save: { ...grant(save, loot), login: { claimed: save.login.claimed + 1, lastDate: today } } };
}
