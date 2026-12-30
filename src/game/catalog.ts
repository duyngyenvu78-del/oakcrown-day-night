// Dữ liệu gốc Mùa 1. Chữ hiển thị nằm trong src/i18n/locales (khóa theo id).
import type { BiomeId, BuildingDef, BuildingId, ShardDef, StorySlide, SynergyId, TribeId } from './types';

export const BIOME_IDS: readonly BiomeId[] = ['oak_spring', 'sakura_valley', 'autumn_blaze', 'observatory_ridge', 'frost_peak', 'eclipse_finale'];
export const TRIBE_IDS: readonly TribeId[] = ['fox', 'rabbit', 'bear', 'owl', 'ash_wolf'];

export * from './levels';
export * from './heroes';

export const SHARDS: readonly ShardDef[] = [
  { id: 'dawn', chapter: 1, color: '#ffcf5a' },
  { id: 'noon', chapter: 2, color: '#fff08a' },
  // Chương 3 chỉ tìm thấy bia đá bị xé: không có mảnh
  { id: 'dusk', chapter: 4, color: '#ff8a3d' },
  { id: 'daybreak', chapter: 5, color: '#ffa8c4' },
  { id: 'wolf_moon', chapter: 6, color: '#a9c4ff' },
];

/** economy/defense: phần cộng thêm cho mỗi cặp đang kích hoạt. */
export const SYNERGIES: readonly { id: SynergyId; tribes: TribeId[]; economy: number; defense: number }[] = [
  { id: 'hawk_eye', tribes: ['owl', 'bear'], economy: 0, defense: 0.15 },
  { id: 'quick_supply', tribes: ['rabbit', 'fox'], economy: 0.15, defense: 0 },
  { id: 'stronghold', tribes: ['rabbit', 'bear'], economy: 0, defense: 0.15 },
  { id: 'shield_blade', tribes: ['fox', 'bear'], economy: 0, defense: 0.1 },
  { id: 'scout_snare', tribes: ['rabbit', 'owl'], economy: 0, defense: 0.1 },
  { id: 'moon_beacon', tribes: ['fox', 'owl'], economy: 0.05, defense: 0.05 },
  { id: 'kin', tribes: [], economy: 0.1, defense: 0.1 },
  { id: 'oak_alliance', tribes: ['fox', 'rabbit', 'bear', 'owl'], economy: 0.1, defense: 0.1 },
];

function building(
  id: BuildingId, core: boolean, tribe: TribeId, statKey: BuildingDef['statKey'],
  cost: [number, number], wood: [number, number], hp: [number, number], stat: [number, number],
  a: [string, number, number, number, number], b: [string, number, number, number, number],
  extra: Partial<Pick<BuildingDef, 'unlockChapter' | 'yields'>> = {},
): BuildingDef {
  const branch = (slot: 'a' | 'b', [bid, c, w, h, s]: [string, number, number, number, number]) => ({ id: bid, slot, cost: c, wood: w, hp: h, stat: s });
  return { id, core, tribe, statKey, cost, wood, hp, stat, branches: [branch('a', a), branch('b', b)], unlockChapter: 1, ...extra };
}

export const BUILDINGS: readonly BuildingDef[] = [
  building('berry_garden', true, 'rabbit', 'income', [30, 40], [0, 10], [120, 180], [22, 36], ['glasshouse', 60, 25, 220, 64], ['herb_bed', 55, 20, 260, 46], { yields: 'gold' }),
  building('lumber_mill', true, 'fox', 'income', [40, 45], [0, 0], [160, 240], [16, 28], ['quick_sawmill', 65, 10, 300, 52], ['resin_store', 70, 10, 360, 42], { yields: 'wood' }),
  building('thorn_fence', true, 'bear', 'block', [20, 25], [10, 20], [320, 520], [6, 10], ['moss_wall', 45, 40, 1100, 10], ['venom_briar', 50, 35, 700, 28]),
  building('owl_tower', true, 'owl', 'damage', [50, 55], [20, 25], [200, 300], [18, 30], ['scout_beacon', 80, 40, 380, 44], ['wind_tower', 90, 45, 360, 62]),
  building('bear_barracks', true, 'bear', 'block', [60, 60], [25, 30], [380, 560], [2, 3], ['iron_bastion', 90, 50, 1200, 3], ['hammer_band', 95, 45, 760, 3]),
  building('rune_shrine', false, 'fox', 'aura', [70, 70], [30, 30], [240, 340], [8, 14], ['dawn_bell', 100, 50, 460, 24], ['alliance_seal', 110, 50, 480, 22], { unlockChapter: 3 }),
  building('rabbit_trap', false, 'rabbit', 'hold', [25, 30], [10, 15], [80, 120], [2, 3], ['vine_net', 45, 25, 160, 5], ['honey_pit', 50, 20, 180, 4], { unlockChapter: 2 }),
];
export const BUILDING_ICONS: Record<BuildingId, string> = {
  berry_garden: '🍓', lumber_mill: '🪵', thorn_fence: '🌿', owl_tower: '🦉', bear_barracks: '🐻', rune_shrine: '🔔', rabbit_trap: '🐇',
};

export const OPENING_SLIDES: readonly StorySlide[] = [
  { id: 'sunstone', art: 'sunstone' },
  { id: 'shatter', art: 'shatter' },
  { id: 'ash', art: 'ash' },
];
