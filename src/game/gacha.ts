// Rương Bạc / Rương Vàng Nhật Thạch và bảo hiểm kép (10 → Tím, 50 → Vàng/Đỏ). Thuần TS, nhận rng.
import { itemKey, RARITIES, rarityRank, TEMPLATE_IDS, type ItemKey, type Rarity } from './gear';
import { trackQuest } from './quests';
import { grant } from './rewards';
import type { SaveData } from './types';

export type ChestId = 'silver' | 'gold';
export const PITY_PURPLE = 10;
export const PITY_LEGENDARY = 50;
export interface Pity {
  /** số lượt Rương Vàng từ lần gần nhất ra Tím trở lên */
  purple: number;
  /** … từ lần gần nhất ra Vàng/Đỏ */
  legendary: number;
}

/** tỷ lệ phần trăm, cộng lại đúng 100 */
export const RATES: Record<ChestId, Partial<Record<Rarity, number>>> = {
  silver: { green: 65, blue: 30, purple: 5 },
  gold: { blue: 72, purple: 23, gold: 4.5, red: 0.5 },
};

export interface ChestCost {
  currency: 'silverKeys' | 'gold' | 'chestKeys' | 'gems';
  amount: number;
}
/** ưu tiên chìa; thiếu chìa thì trả bằng Vàng / Đá */
export function chestPrice(save: Pick<SaveData, 'silverKeys' | 'gold' | 'chestKeys' | 'gems'>, chest: ChestId, count: 1 | 10): ChestCost {
  if (chest === 'silver') return save.silverKeys >= count ? { currency: 'silverKeys', amount: count } : { currency: 'gold', amount: 300 * count };
  return save.chestKeys >= count ? { currency: 'chestKeys', amount: count } : { currency: 'gems', amount: count === 10 ? 900 : 100 };
}
export const canOpen = (save: SaveData, chest: ChestId, count: 1 | 10): boolean => {
  const cost = chestPrice(save, chest, count);
  return save[cost.currency] >= cost.amount;
};

function roll(chest: ChestId, rng: () => number): Rarity {
  let x = rng() * 100;
  for (const r of RARITIES) {
    x -= RATES[chest][r] ?? 0;
    if (x < 0) return r;
  }
  return 'blue';
}

export function pullOne(chest: ChestId, pity: Pity, rng: () => number): { key: ItemKey; pity: Pity } {
  let rarity = roll(chest, rng);
  let next = pity;
  if (chest === 'gold') {
    const purple = pity.purple + 1;
    const legendary = pity.legendary + 1;
    if (legendary >= PITY_LEGENDARY && rarityRank(rarity) < rarityRank('gold')) rarity = rng() < 0.9 ? 'gold' : 'red';
    else if (purple >= PITY_PURPLE && rarityRank(rarity) < rarityRank('purple')) rarity = 'purple';
    next = {
      purple: rarityRank(rarity) >= rarityRank('purple') ? 0 : purple,
      legendary: rarityRank(rarity) >= rarityRank('gold') ? 0 : legendary,
    };
  }
  const tpl = TEMPLATE_IDS[Math.floor(rng() * TEMPLATE_IDS.length)]!;
  return { key: itemKey(tpl, rarity), pity: next };
}

export function openChest(save: SaveData, chest: ChestId, count: 1 | 10, rng: () => number, now = new Date()): { save: SaveData; items: ItemKey[] } | null {
  if (!canOpen(save, chest, count)) return null;
  const cost = chestPrice(save, chest, count);
  let pity = save.pity;
  const items: ItemKey[] = [];
  for (let i = 0; i < count; i++) {
    const r = pullOne(chest, pity, rng);
    pity = r.pity;
    items.push(r.key);
  }
  const paid: SaveData = { ...save, [cost.currency]: save[cost.currency] - cost.amount, pity };
  return { save: trackQuest(grant(paid, { items }), 'chest', count, now), items };
}
