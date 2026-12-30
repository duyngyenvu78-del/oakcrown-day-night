// Đại Thụ Phục Hồi: 6 nhánh nâng cấp vĩnh viễn ngoài trận. Thuần dữ liệu và phép tính.
export type OakId = 'roots' | 'bark' | 'bow' | 'flame' | 'blood' | 'lore';
export type OakCurrency = 'crowns' | 'seeds';
export type OakUpgrades = Record<OakId, number>;

export const OAK_MAX = 5;
export const OAK_NODES: readonly { id: OakId; currency: OakCurrency; icon: string; step: number }[] = [
  { id: 'roots', currency: 'crowns', icon: '🌱', step: 0.05 },
  { id: 'bark', currency: 'crowns', icon: '🛡️', step: 0.08 },
  { id: 'bow', currency: 'crowns', icon: '🏹', step: 0.05 },
  { id: 'flame', currency: 'seeds', icon: '🔥', step: 0.06 },
  { id: 'blood', currency: 'seeds', icon: '❤️', step: 0.06 },
  { id: 'lore', currency: 'seeds', icon: '📜', step: 0.25 },
];
export const OAK_IDS: readonly OakId[] = OAK_NODES.map((n) => n.id);
/** giá của cấp 1..5 */
export const OAK_COSTS: Record<OakCurrency, readonly number[]> = { crowns: [60, 100, 150, 220, 300], seeds: [2, 3, 5, 7, 9] };
/** Cổ Ngữ Hiếm từ cấp này được đổi lại 3 thẻ một lần mỗi màn. */
export const REROLL_LEVEL = 3;

export const noOak = (): OakUpgrades => ({ roots: 0, bark: 0, bow: 0, flame: 0, blood: 0, lore: 0 });

/** Nhận dữ liệu bất kỳ từ save: cấp nguyên trong 0..5. */
export function cleanOak(raw: unknown): OakUpgrades {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const out = noOak();
  for (const id of OAK_IDS) {
    const v = src[id];
    if (typeof v === 'number' && Number.isFinite(v)) out[id] = Math.min(OAK_MAX, Math.max(0, Math.trunc(v)));
  }
  return out;
}

export interface OakWallet {
  crowns: number;
  seeds: number;
  oakUpgrades: OakUpgrades;
}
export const oakNode = (id: OakId) => OAK_NODES.find((n) => n.id === id)!;
/** giá cấp kế tiếp; null khi đã tối đa */
export const oakCost = (up: OakUpgrades, id: OakId): number | null => (up[id] >= OAK_MAX ? null : OAK_COSTS[oakNode(id).currency][up[id]]!);
export const canBuyOak = (w: OakWallet, id: OakId): boolean => {
  const cost = oakCost(w.oakUpgrades, id);
  return cost !== null && w[oakNode(id).currency] >= cost;
};
export const anyOakAffordable = (w: OakWallet) => OAK_IDS.some((id) => canBuyOak(w, id));

export function buyOak<T extends OakWallet>(w: T, id: OakId): T {
  if (!canBuyOak(w, id)) return w;
  const { currency } = oakNode(id);
  return { ...w, [currency]: w[currency] - oakCost(w.oakUpgrades, id)!, oakUpgrades: { ...w.oakUpgrades, [id]: w.oakUpgrades[id] + 1 } };
}

export function oakSpent(up: OakUpgrades): Record<OakCurrency, number> {
  const out = { crowns: 0, seeds: 0 };
  for (const n of OAK_NODES) for (let i = 0; i < up[n.id]; i++) out[n.currency] += OAK_COSTS[n.currency][i]!;
  return out;
}
/** Đặt lại: hoàn đúng 100% số đã bỏ ra. */
export function resetOak<T extends OakWallet>(w: T): T {
  const back = oakSpent(w.oakUpgrades);
  return { ...w, crowns: w.crowns + back.crowns, seeds: w.seeds + back.seeds, oakUpgrades: noOak() };
}

export const oakTotal = (up: OakUpgrades) => OAK_IDS.reduce((n, id) => n + up[id], 0);

/** Hệ số áp vào pha ngày và đêm. */
export interface OakMods {
  economy: number;
  fortify: number;
  tower: number;
  /** tốc nạp Nộ và tầm rọi đuốc */
  flame: number;
  hero: number;
  /** cấp Cổ Ngữ Hiếm: tăng trọng số thẻ hiếm */
  rare: number;
  rerolls: number;
}

export function oakMods(up: OakUpgrades = noOak()): OakMods {
  const m = (id: OakId) => 1 + oakNode(id).step * up[id];
  return { economy: m('roots'), fortify: m('bark'), tower: m('bow'), flame: m('flame'), hero: m('blood'), rare: up.lore, rerolls: up.lore >= REROLL_LEVEL ? 1 : 0 };
}
