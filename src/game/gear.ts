// 6 ô Trang Bị, 5 bậc màu, cường hóa theo Ô (đổi đồ không mất cấp) và ghép 3→1. Thuần TS.
import { heroDef } from './heroes';
import { oakTotal } from './oakTree';
import { trackQuest } from './quests';
import type { SaveData } from './types';

export const SLOTS = ['weapon', 'crown', 'cloak', 'ring', 'boots', 'relic'] as const;
export type Slot = (typeof SLOTS)[number];
export const RARITIES = ['green', 'blue', 'purple', 'gold', 'red'] as const;
export type Rarity = (typeof RARITIES)[number];
export const INNATE_IDS = ['start_troop', 'gate_x2', 'merge_fire', 'afk_gold', 'rage_haste', 'castle_hp', 'afk_dust', 'power_up'] as const;
export type InnateId = (typeof INNATE_IDS)[number];

/** nội tại mở lần lượt ở bậc Tím, Vàng, Đỏ. Phần combat (Đợt 2) đọc qua `activeInnates`. */
const TEMPLATES_DEF = {
  oak_bow: { slot: 'weapon', innates: ['start_troop', 'gate_x2', 'merge_fire'] },
  dawn_blade: { slot: 'weapon', innates: ['merge_fire', 'power_up', 'rage_haste'] },
  leaf_helm: { slot: 'crown', innates: ['start_troop', 'castle_hp', 'power_up'] },
  sunstone_crown: { slot: 'crown', innates: ['gate_x2', 'rage_haste', 'power_up'] },
  autumn_cloak: { slot: 'cloak', innates: ['castle_hp', 'start_troop', 'gate_x2'] },
  frost_cloak: { slot: 'cloak', innates: ['rage_haste', 'castle_hp', 'power_up'] },
  amber_ring: { slot: 'ring', innates: ['afk_gold', 'gate_x2', 'merge_fire'] },
  root_ring: { slot: 'ring', innates: ['afk_dust', 'castle_hp', 'power_up'] },
  wolf_boots: { slot: 'boots', innates: ['rage_haste', 'start_troop', 'power_up'] },
  moss_boots: { slot: 'boots', innates: ['afk_dust', 'afk_gold', 'start_troop'] },
  sun_lantern: { slot: 'relic', innates: ['afk_gold', 'merge_fire', 'gate_x2'] },
  oak_horn: { slot: 'relic', innates: ['start_troop', 'rage_haste', 'power_up'] },
} as const satisfies Record<string, { slot: Slot; innates: readonly [InnateId, InnateId, InnateId] }>;

export type TemplateId = keyof typeof TEMPLATES_DEF;
export const TEMPLATES: Record<TemplateId, { slot: Slot; innates: readonly InnateId[] }> = TEMPLATES_DEF;
export const TEMPLATE_IDS = Object.keys(TEMPLATES) as TemplateId[];

/** một món = mẫu + bậc; các bản giống nhau xếp chồng */
export type ItemKey = `${TemplateId}:${Rarity}`;
export interface GearState {
  bag: Partial<Record<ItemKey, number>>;
  equipped: Partial<Record<Slot, ItemKey>>;
  /** cấp gắn vào Ô, không gắn vào món */
  levels: Record<Slot, number>;
}

export const SLOT_MAX = 30;
export const FUSE_COUNT = 3;
const RARITY_POWER: Record<Rarity, number> = { green: 60, blue: 120, purple: 220, gold: 400, red: 700 };

export const itemKey = (tpl: TemplateId, rarity: Rarity): ItemKey => `${tpl}:${rarity}`;
export const parseKey = (key: ItemKey): { tpl: TemplateId; rarity: Rarity; slot: Slot } => {
  const [tpl, rarity] = key.split(':') as [TemplateId, Rarity];
  return { tpl, rarity, slot: TEMPLATES[tpl].slot };
};
export const isItemKey = (v: unknown): v is ItemKey => {
  if (typeof v !== 'string') return false;
  const [tpl, rarity, extra] = v.split(':');
  return extra === undefined && Object.hasOwn(TEMPLATES, tpl ?? '') && RARITIES.includes(rarity as Rarity);
};
export const rarityRank = (r: Rarity) => RARITIES.indexOf(r);
export const nextRarity = (r: Rarity): Rarity | null => RARITIES[rarityRank(r) + 1] ?? null;

const baseLevels = (): Record<Slot, number> => ({ weapon: 1, crown: 1, cloak: 1, ring: 1, boots: 1, relic: 1 });
export const starterGear = (): GearState => ({
  bag: { 'oak_bow:green': 1, 'autumn_cloak:green': 3 },
  equipped: { weapon: 'oak_bow:green' },
  levels: baseLevels(),
});

/** Nhận dữ liệu bất kỳ từ save. */
export function cleanGear(raw: unknown): GearState {
  if (!raw || typeof raw !== 'object') return starterGear();
  const src = raw as { bag?: unknown; equipped?: unknown; levels?: unknown };
  const out: GearState = { bag: {}, equipped: {}, levels: baseLevels() };
  if (src.bag && typeof src.bag === 'object')
    for (const [k, v] of Object.entries(src.bag)) if (isItemKey(k) && typeof v === 'number' && v >= 1) out.bag[k] = Math.min(999, Math.trunc(v));
  const equipped = (src.equipped ?? {}) as Record<string, unknown>;
  const levels = (src.levels ?? {}) as Record<string, unknown>;
  for (const slot of SLOTS) {
    const key = equipped[slot];
    if (isItemKey(key) && parseKey(key).slot === slot && out.bag[key]) out.equipped[slot] = key;
    const lv = levels[slot];
    if (typeof lv === 'number' && Number.isFinite(lv)) out.levels[slot] = Math.min(SLOT_MAX, Math.max(1, Math.trunc(lv)));
  }
  return out;
}

export function equip<T extends { gear: GearState }>(save: T, key: ItemKey): T {
  if (!save.gear.bag[key]) return save;
  return { ...save, gear: { ...save.gear, equipped: { ...save.gear.equipped, [parseKey(key).slot]: key } } };
}
export function unequip<T extends { gear: GearState }>(save: T, slot: Slot): T {
  const equipped = { ...save.gear.equipped };
  delete equipped[slot];
  return { ...save, gear: { ...save.gear, equipped } };
}

export const upgradeCost = (level: number): { gold: number; upgradeDust: number } | null =>
  level >= SLOT_MAX ? null : { gold: 60 + 40 * level, upgradeDust: 2 + Math.floor((level - 1) / 2) };

export function canUpgrade(save: SaveData, slot: Slot): boolean {
  const cost = upgradeCost(save.gear.levels[slot]);
  return !!cost && save.gold >= cost.gold && save.upgradeDust >= cost.upgradeDust;
}
export function upgradeGear(save: SaveData, slot: Slot, now = new Date()): SaveData {
  if (!canUpgrade(save, slot)) return save;
  const cost = upgradeCost(save.gear.levels[slot])!;
  const next: SaveData = {
    ...save,
    gold: save.gold - cost.gold,
    upgradeDust: save.upgradeDust - cost.upgradeDust,
    gear: { ...save.gear, levels: { ...save.gear.levels, [slot]: save.gear.levels[slot] + 1 } },
  };
  return trackQuest(next, 'upgrade', 1, now);
}

export const canFuse = (gear: GearState, key: ItemKey): boolean => (gear.bag[key] ?? 0) >= FUSE_COUNT && parseKey(key).rarity !== 'red';

/** 3 món giống hệt → 1 món bậc kế. Đang mặc đúng món đó thì ô trỏ sang món mới. */
function fuseState(gear: GearState, key: ItemKey): { gear: GearState; made: ItemKey } | null {
  if (!canFuse(gear, key)) return null;
  const { tpl, rarity, slot } = parseKey(key);
  const made = itemKey(tpl, nextRarity(rarity)!);
  const bag = { ...gear.bag };
  const left = bag[key]! - FUSE_COUNT;
  if (left) bag[key] = left;
  else delete bag[key];
  bag[made] = (bag[made] ?? 0) + 1;
  const equipped = gear.equipped[slot] === key ? { ...gear.equipped, [slot]: made } : gear.equipped;
  return { gear: { ...gear, bag, equipped }, made };
}

export function fuseGear(save: SaveData, key: ItemKey, now = new Date()): { save: SaveData; made: ItemKey } | null {
  const r = fuseState(save.gear, key);
  return r && { save: trackQuest({ ...save, gear: r.gear }, 'fuse', 1, now), made: r.made };
}

export const anyFusable = (gear: GearState): boolean => (Object.keys(gear.bag) as ItemKey[]).some((k) => canFuse(gear, k));

/** Ghép Nhanh: ghép dần từ bậc thấp lên tới khi không còn bộ 3 nào. */
export function fuseAllEligible(save: SaveData, now = new Date()): { save: SaveData; made: ItemKey[] } {
  let gear = save.gear;
  const made: ItemKey[] = [];
  for (const rarity of RARITIES) {
    for (const tpl of TEMPLATE_IDS) {
      for (let r = fuseState(gear, itemKey(tpl, rarity)); r; r = fuseState(gear, itemKey(tpl, rarity))) {
        gear = r.gear;
        made.push(r.made);
      }
    }
  }
  if (!made.length) return { save, made };
  return { save: trackQuest({ ...save, gear }, 'fuse', made.length, now), made };
}

export function activeInnates(gear: GearState): InnateId[] {
  return SLOTS.flatMap((slot) => {
    const key = gear.equipped[slot];
    if (!key) return [];
    const { tpl, rarity } = parseKey(key);
    return TEMPLATES[tpl].innates.slice(0, Math.max(0, rarityRank(rarity) - 1));
  });
}

export const itemPower = (key: ItemKey, level: number) => Math.round(RARITY_POWER[parseKey(key).rarity] * (1 + 0.08 * (level - 1)));

/** Lực Chiến tổng = (Tướng đang chọn + 6 ô) × Đại Thụ × nội tại "Lực Chiến". */
export function computeHeroPower(save: Pick<SaveData, 'selectedHero' | 'gear' | 'oakUpgrades'>): number {
  const h = heroDef(save.selectedHero);
  const hero = h.hp * 0.5 + h.attack * 8 + h.speed * 25;
  const gear = SLOTS.reduce((n, slot) => {
    const key = save.gear.equipped[slot];
    return key ? n + itemPower(key, save.gear.levels[slot]) : n;
  }, 0);
  const bonus = 1 + 0.08 * activeInnates(save.gear).filter((i) => i === 'power_up').length;
  return Math.round((hero + gear) * (1 + 0.02 * oakTotal(save.oakUpgrades)) * bonus);
}
