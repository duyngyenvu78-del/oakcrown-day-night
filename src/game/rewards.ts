// Ví tài nguyên Sảnh và phần thưởng dùng chung cho Rương, AFK, Đăng nhập, Nhiệm vụ. Thuần TS.
import type { ItemKey } from './gear';
import type { HeroId, SaveData } from './types';

export const CURRENCIES = ['gold', 'gems', 'chestKeys', 'silverKeys', 'upgradeDust', 'passPoints'] as const;
export type Currency = (typeof CURRENCIES)[number];

export type Loot = Partial<Record<Currency, number>> & { items?: ItemKey[]; hero?: HeroId };

export function grant(save: SaveData, loot: Loot): SaveData {
  const out = { ...save };
  for (const c of CURRENCIES) out[c] += loot[c] ?? 0;
  if (loot.items?.length) {
    const bag = { ...save.gear.bag };
    for (const key of loot.items) bag[key] = (bag[key] ?? 0) + 1;
    out.gear = { ...save.gear, bag };
  }
  if (loot.hero && !out.unlockedHeroes.includes(loot.hero)) out.unlockedHeroes = [...out.unlockedHeroes, loot.hero];
  return out;
}

/** RNG có hạt: cùng hạt cho cùng kết quả (xem trước khớp lúc nhận, test lặp lại được). */
export function seededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
