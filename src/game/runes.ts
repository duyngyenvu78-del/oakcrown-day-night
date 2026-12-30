// Thẻ Cổ Ngữ Ánh Trăng: chọn 1 trong 3 giữa các đêm, hiệu lực tới hết màn.
export type RuneId =
  | 'twin_berry' | 'swift_axe' | 'courage_pouch'
  | 'wind_arrow' | 'oak_shield' | 'wide_torch' | 'thick_resin'
  | 'blaze_dash' | 'bright_rage' | 'far_roar' | 'dense_rain' | 'dawn_herb';
export type RuneGroup = 'economy' | 'building' | 'hero';

export interface RuneDef {
  id: RuneId;
  group: RuneGroup;
  icon: string;
  max: number;
  /** thẻ bậc cao (không cộng dồn): Cổ Ngữ Hiếm làm chúng ra nhiều hơn */
  rare: boolean;
}
const rune = (id: RuneId, group: RuneGroup, icon: string, max = 2): RuneDef => ({ id, group, icon, max, rare: max === 1 });
export const RUNES: readonly RuneDef[] = [
  rune('twin_berry', 'economy', '🍓'), rune('swift_axe', 'economy', '🪓'), rune('courage_pouch', 'economy', '🎒', 1),
  rune('wind_arrow', 'building', '🏹'), rune('oak_shield', 'building', '🛡️'), rune('wide_torch', 'building', '🔥', 1), rune('thick_resin', 'building', '🍯', 1),
  rune('blaze_dash', 'hero', '💨', 1), rune('bright_rage', 'hero', '✨'), rune('far_roar', 'hero', '📣', 1), rune('dense_rain', 'hero', '🌠', 1), rune('dawn_herb', 'hero', '🌱'),
];
export const runeDef = (id: RuneId): RuneDef => RUNES.find((r) => r.id === id)!;
export const stacksOf = (owned: readonly RuneId[], id: RuneId) => owned.reduce((n, x) => n + (x === id ? 1 : 0), 0);

/** 3 thẻ khác nhau, chưa max, cố định theo seed. `rare` là cấp Cổ Ngữ Hiếm (0 = mọi thẻ như nhau). */
export function offerRunes(seed: number, owned: readonly RuneId[], rare = 0): RuneId[] {
  const weight = (id: RuneId) => (runeDef(id).rare ? 1 + 0.3 * rare : 1);
  const pool = RUNES.filter((r) => stacksOf(owned, r.id) < r.max).map((r) => r.id);
  let x = (Math.imul(seed, 2654435761) ^ 0x9e3779b9) >>> 0;
  const out: RuneId[] = [];
  while (out.length < 3 && pool.length) {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    let at = (x / 4294967296) * pool.reduce((n, id) => n + weight(id), 0);
    let i = 0;
    while (i < pool.length - 1 && at >= weight(pool[i]!)) at -= weight(pool[i++]!);
    out.push(pool.splice(i, 1)[0]!);
  }
  return out;
}

export interface Mods {
  gardenYield: number;
  woodYield: number;
  courage: number;
  towerDamage: number;
  structureDamage: number;
  /** tầm rọi đuốc và Đài Trinh Sát */
  light: number;
  resin: number;
  dashDamage: number;
  dashCooldown: number;
  rage: number;
  skillRadius: number;
  rainPower: number;
  /** hồi máu tướng khi giao tranh (máu/giây) */
  regen: number;
}

export function runeMods(owned: readonly RuneId[]): Mods {
  const n = (id: RuneId) => Math.min(stacksOf(owned, id), runeDef(id).max);
  return {
    gardenYield: 1 + 0.3 * n('twin_berry'),
    woodYield: 1 + 0.3 * n('swift_axe'),
    courage: 1 + 1 * n('courage_pouch'),
    towerDamage: 1 + 0.2 * n('wind_arrow'),
    structureDamage: 1 - 0.18 * n('oak_shield'),
    light: 1 + 0.35 * n('wide_torch'),
    resin: 1 + 0.6 * n('thick_resin'),
    dashDamage: 1 + 1.5 * n('blaze_dash'),
    dashCooldown: 1 - 0.3 * n('blaze_dash'),
    rage: 1 + 0.3 * n('bright_rage'),
    skillRadius: 1 + 0.3 * n('far_roar'),
    rainPower: 1 + 0.4 * n('dense_rain'),
    regen: 4 * n('dawn_herb'),
  };
}
