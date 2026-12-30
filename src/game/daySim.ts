// Lõi Pha Ban Ngày: TypeScript thuần, không DOM. Mọi hàm trả state mới, không sửa state cũ.
import { BUILDINGS, CHAPTERS, ENEMIES, levelByOrdinal, SYNERGIES } from './catalog';
import { waveFor, type Wave } from './levels';
import { dailyChallenge, dailyWave, endlessWave, modeLevelNumber, weekRule, type RunSpec } from './modes';
import { offerRunes, runeMods, type RuneId } from './runes';
import { oakMods, type OakMods } from './oakTree';
import { PLOT_ANGLES } from './layout';
import type { BuildingDef, BuildingId, CaveDir, HeroId, ResourceId, SynergyId, WeatherId } from './types';

export { waveFor, type Wave, type WaveGroup } from './levels';

/** day → dusk → night_ready → night → dawn → day */
export type Phase = 'dawn' | 'day' | 'dusk' | 'night_ready' | 'night';
export const PLOT_COUNT = 8;
export const RING_BUFF = 0.15;
export const DEMOLISH_REFUND = 0.75;
export const MAX_COURAGE = 0.25;
/** Cây Sồi cấp mỗi bình minh. */
export const STIPEND = { gold: 40, wood: 20 } as const;

export { PLOT_ANGLES } from './layout';
/** Cặp bãi đủ gần để hợp lực: 4 nan hoa trong–ngoài và 4 cạnh vòng trong. */
export const ADJACENT: readonly [number, number][] = [[0, 4], [1, 5], [2, 6], [3, 7], [0, 1], [1, 2], [2, 3], [3, 0]];
const DIR_ANGLE: Record<CaveDir, number> = { east: 0, south: 90, west: 180, north: 270 };
export const DIRS: readonly CaveDir[] = ['north', 'east', 'south', 'west'];

export const isInner = (plot: number) => plot < 4;
export const covers = (plot: number, dir: CaveDir) => {
  const d = Math.abs(PLOT_ANGLES[plot]! - DIR_ANGLE[dir]) % 360;
  return Math.min(d, 360 - d) <= 70;
};

export interface Placed {
  id: BuildingId;
  level: 1 | 2 | 3;
  branch?: 'a' | 'b';
  hp: number;
  maxHp: number;
  spentGold: number;
  spentWood: number;
}

export interface UndoAction {
  plot: number;
  before: Placed | null;
  gold: number;
  wood: number;
}

export interface HarvestEvent {
  /** -1 = phần Cây Sồi cấp */
  plot: number;
  resource: ResourceId;
  amount: number;
}

export interface BattleState {
  phase: Phase;
  levelNumber: number;
  chapterIndex: number;
  nightNumber: number;
  totalNights: number;
  gold: number;
  wood: number;
  dayElapsed: number;
  daySoftDuration: number;
  plots: (Placed | null)[];
  lastUndoAction?: UndoAction;
  /** thưởng Dũng Khí, cộng vào bình minh kế tiếp */
  courageBonusGold: number;
  harvestEvents: HarvestEvent[];
  /** Thẻ Cổ Ngữ đã lấy trong màn này */
  runes: RuneId[];
  /** 3 thẻ đang chờ chọn */
  runeOffer: RuneId[] | null;
  /** chế độ dài; không có = chiến dịch */
  run?: RunSpec;
  /** buff Đại Thụ Phục Hồi, chốt từ lúc vào màn */
  oak: OakMods;
  /** số lượt đổi lại 3 thẻ còn trong màn, và đã dùng */
  rerolls: number;
  rerolled: number;
}

export type BuildError = 'phase' | 'plot' | 'occupied' | 'empty' | 'locked' | 'gold' | 'wood' | 'max' | 'branch' | 'full_hp' | 'ruined';
export type Result = { ok: true; state: BattleState } | { ok: false; state: BattleState; error: BuildError };

export const buildingDef = (id: BuildingId): BuildingDef => BUILDINGS.find((b) => b.id === id)!;
export const isUnlocked = (id: BuildingId, chapterIndex: number) => chapterIndex + 1 >= buildingDef(id).unlockChapter;

export function createBattle(levelNumber: number, night = 1, oak: OakMods = oakMods()): BattleState {
  const level = levelByOrdinal(levelNumber);
  const n = Math.min(level.nights, Math.max(1, Math.trunc(night) || 1));
  return {
    phase: 'day',
    levelNumber,
    chapterIndex: level.chapter - 1,
    nightNumber: n,
    totalNights: level.nights,
    // vào thẳng đêm sau (URL test) được bù tài nguyên của các bình minh đã qua
    gold: level.startGold + (n - 1) * 90,
    wood: level.startWood + (n - 1) * 45,
    dayElapsed: 0,
    daySoftDuration: 110 + level.chapter * 10,
    plots: Array.from({ length: PLOT_COUNT }, () => null),
    courageBonusGold: 0,
    harvestEvents: [],
    runes: [],
    runeOffer: null,
    oak,
    rerolls: oak.rerolls,
    rerolled: 0,
  };
}

/** Đêm Vĩnh Hằng: số đêm không giới hạn. */
export function createEndless(chapter: number, now: Date, oak?: OakMods): BattleState {
  const rule = weekRule(now);
  return { ...createBattle(modeLevelNumber(chapter), 1, oak), totalNights: Infinity, run: { mode: 'endless', chapter, rule } };
}

/** Săn Boss Trăng Máu: đội hình dựng sẵn, một trận 90 giây. */
export function createDaily(key: string, oak?: OakMods): BattleState {
  const c = dailyChallenge(key);
  const base = createBattle(modeLevelNumber(c.chapter), 1, oak);
  let s: BattleState = { ...base, totalNights: 1, gold: 9999, wood: 9999, run: { mode: 'daily', chapter: c.chapter, date: key, boss: c.boss, mods: c.mods } };
  const plan: [number, BuildingId, ('a' | 'b')?][] = [
    [7, 'thorn_fence', 'a'], [4, 'bear_barracks', 'a'], [3, 'owl_tower', 'a'], [0, 'owl_tower', 'b'], [2, 'owl_tower', 'b'], [1, 'berry_garden', 'b'],
  ];
  for (const [plot, id, branch] of plan) {
    const built = buildOnPlot({ ...s, chapterIndex: 5 }, plot, id);
    if (!built.ok) continue;
    s = built.state;
    for (const b of [undefined, branch]) {
      const up = upgradePlot(s, plot, b);
      if (up.ok) s = up.state;
    }
  }
  return { ...s, chapterIndex: base.chapterIndex, gold: 120, wood: 0, lastUndoAction: undefined };
}

export function waveOf(s: BattleState, night = s.nightNumber): Wave {
  if (s.run?.mode === 'endless') return endlessWave(s.run, night);
  if (s.run?.mode === 'daily') return dailyWave(s.run);
  return waveFor(levelByOrdinal(s.levelNumber), night);
}

const canAct = (s: BattleState) => s.phase === 'day' || s.phase === 'dawn';
const fail = (state: BattleState, error: BuildError): Result => ({ ok: false, state, error });
const withPlot = (s: BattleState, plot: number, value: Placed | null) => s.plots.map((p, i) => (i === plot ? value : p));

/** Buff vòng đất: trong cho kinh tế/miếu, ngoài cho phòng thủ. */
export function ringBuff(id: BuildingId, plot: number): number {
  const economic = id === 'berry_garden' || id === 'lumber_mill' || id === 'rune_shrine';
  return economic === isInner(plot) ? RING_BUFF : 0;
}

export function tierOf(p: Pick<Placed, 'id' | 'level' | 'branch'>) {
  const def = buildingDef(p.id);
  if (p.level === 3) {
    const br = def.branches[p.branch === 'b' ? 1 : 0];
    return { cost: br.cost, wood: br.wood, hp: br.hp, stat: br.stat };
  }
  const i = p.level - 1;
  return { cost: def.cost[i]!, wood: def.wood[i]!, hp: def.hp[i]!, stat: def.stat[i]! };
}

/** Chỉ số thực tế của một công trình trên một bãi (chưa tính hợp lực). */
export function plotStats(p: Pick<Placed, 'id' | 'level' | 'branch'>, plot: number) {
  const t = tierOf(p);
  const buff = ringBuff(p.id, plot);
  const key = buildingDef(p.id).statKey;
  return {
    buffed: buff > 0,
    hp: Math.round(t.hp * (key === 'income' ? 1 : 1 + buff)),
    // số lính / giây giữ chân giữ nguyên số nguyên; buff của chúng thể hiện ở máu và sức thủ
    stat: key === 'block' || key === 'hold' ? t.stat : Math.round(t.stat * (1 + buff)),
  };
}

function pay(s: BattleState, cost: number, wood: number): BuildError | null {
  return s.gold < cost ? 'gold' : s.wood < wood ? 'wood' : null;
}

/** Máu khi đặt xuống bãi: Hàng Rào Gai được Vỏ Sồi Thiết Giáp gia cố. */
const placedHp = (s: BattleState, p: Pick<Placed, 'id' | 'level' | 'branch'>, plot: number) =>
  Math.round(plotStats(p, plot).hp * (p.id === 'thorn_fence' ? s.oak.fortify : 1));

export function buildOnPlot(s: BattleState, plot: number, id: BuildingId): Result {
  if (!canAct(s)) return fail(s, 'phase');
  if (plot < 0 || plot >= PLOT_COUNT || !Number.isInteger(plot)) return fail(s, 'plot');
  if (s.plots[plot]) return fail(s, 'occupied');
  if (!isUnlocked(id, s.chapterIndex)) return fail(s, 'locked');
  const def = buildingDef(id);
  const err = pay(s, def.cost[0], def.wood[0]);
  if (err) return fail(s, err);
  const hp = placedHp(s, { id, level: 1 }, plot);
  const placed: Placed = { id, level: 1, hp, maxHp: hp, spentGold: def.cost[0], spentWood: def.wood[0] };
  return {
    ok: true,
    state: {
      ...s,
      gold: s.gold - def.cost[0],
      wood: s.wood - def.wood[0],
      plots: withPlot(s, plot, placed),
      lastUndoAction: { plot, before: null, gold: def.cost[0], wood: def.wood[0] },
    },
  };
}

export function upgradePlot(s: BattleState, plot: number, branch?: 'a' | 'b'): Result {
  if (!canAct(s)) return fail(s, 'phase');
  const old = s.plots[plot];
  if (!old) return fail(s, 'empty');
  if (old.level === 3) return fail(s, 'max');
  if (old.hp <= 0) return fail(s, 'ruined');
  if (old.level === 2 && !branch) return fail(s, 'branch');
  const next = { id: old.id, level: (old.level + 1) as 2 | 3, ...(old.level === 2 ? { branch } : {}) };
  const t = tierOf(next);
  const err = pay(s, t.cost, t.wood);
  if (err) return fail(s, err);
  const hp = placedHp(s, next, plot);
  const placed: Placed = { ...next, hp, maxHp: hp, spentGold: old.spentGold + t.cost, spentWood: old.spentWood + t.wood };
  return {
    ok: true,
    state: {
      ...s,
      gold: s.gold - t.cost,
      wood: s.wood - t.wood,
      plots: withPlot(s, plot, placed),
      lastUndoAction: { plot, before: old, gold: t.cost, wood: t.wood },
    },
  };
}

export function undoLastBuild(s: BattleState): Result {
  const u = s.lastUndoAction;
  if (!canAct(s) || !u) return fail(s, 'phase');
  return { ok: true, state: { ...s, gold: s.gold + u.gold, wood: s.wood + u.wood, plots: withPlot(s, u.plot, u.before), lastUndoAction: undefined } };
}

export const demolishRefund = (p: Placed) => ({ gold: Math.floor(p.spentGold * DEMOLISH_REFUND), wood: Math.floor(p.spentWood * DEMOLISH_REFUND) });

export function demolishPlot(s: BattleState, plot: number): Result {
  if (!canAct(s)) return fail(s, 'phase');
  const old = s.plots[plot];
  if (!old) return fail(s, 'empty');
  const back = demolishRefund(old);
  return { ok: true, state: { ...s, gold: s.gold + back.gold, wood: s.wood + back.wood, plots: withPlot(s, plot, null), lastUndoAction: undefined } };
}

/** Công trình đổ (hp 0) không sản xuất, không hợp lực cho tới khi được sửa. */
export const isStanding = (p: Placed | null | undefined): p is Placed => !!p && p.hp > 0;

/** Giá sửa bằng gỗ theo phần máu mất (tối đa nửa số gỗ đã bỏ); Xưởng Mộc Nhanh giảm 40%. */
export function repairCost(s: BattleState, plot: number): number {
  const p = s.plots[plot];
  if (!p || p.hp >= p.maxHp) return 0;
  const discount = s.plots.some((q) => isStanding(q) && q.id === 'lumber_mill' && q.branch === 'a') ? 0.6 : 1;
  return Math.max(1, Math.ceil(((p.maxHp - p.hp) / p.maxHp) * Math.max(10, p.spentWood) * 0.5 * discount));
}

export function repairPlot(s: BattleState, plot: number): Result {
  if (!canAct(s)) return fail(s, 'phase');
  const p = s.plots[plot];
  if (!p) return fail(s, 'empty');
  if (p.hp >= p.maxHp) return fail(s, 'full_hp');
  const cost = repairCost(s, plot);
  if (s.wood < cost) return fail(s, 'wood');
  return { ok: true, state: { ...s, wood: s.wood - cost, plots: withPlot(s, plot, { ...p, hp: p.maxHp }), lastUndoAction: undefined } };
}

/* ---------- hợp lực ---------- */
export interface SynergyLink {
  id: SynergyId;
  a: number;
  b: number;
}
export interface Synergies {
  links: SynergyLink[];
  alliance: boolean;
  /** cộng thêm cho từng bãi */
  economy: number[];
  defense: number[];
}

export function computeSynergies(plots: BattleState['plots']): Synergies {
  const links: SynergyLink[] = [];
  const economy = Array<number>(PLOT_COUNT).fill(0);
  const defense = Array<number>(PLOT_COUNT).fill(0);
  for (const [a, b] of ADJACENT) {
    const pa = plots[a];
    const pb = plots[b];
    if (!isStanding(pa) || !isStanding(pb)) continue;
    const ta = buildingDef(pa.id).tribe;
    const tb = buildingDef(pb.id).tribe;
    const def = ta === tb ? SYNERGIES.find((x) => x.id === 'kin')! : SYNERGIES.find((x) => x.tribes.length === 2 && x.tribes.includes(ta) && x.tribes.includes(tb))!;
    links.push({ id: def.id, a, b });
    // mỗi bãi chỉ nhận mức cao nhất, không cộng dồn vô hạn
    for (const i of [a, b]) {
      economy[i] = Math.max(economy[i]!, def.economy);
      defense[i] = Math.max(defense[i]!, def.defense);
    }
  }
  const tribes = new Set(plots.flatMap((p) => (isStanding(p) ? [buildingDef(p.id).tribe] : [])));
  const alliance = tribes.size === 4;
  if (alliance) {
    const bonus = SYNERGIES.find((x) => x.id === 'oak_alliance')!;
    plots.forEach((p, i) => {
      if (!isStanding(p)) return;
      economy[i]! += bonus.economy;
      defense[i]! += bonus.defense;
    });
  }
  return { links, alliance, economy, defense };
}

/* ---------- thu hoạch & gọi đêm ---------- */
export function harvestPreview(s: BattleState): HarvestEvent[] {
  const syn = computeSynergies(s.plots);
  const mods = runeMods(s.runes);
  const rich = s.run?.rule === 'rich_soil' ? 1.3 : 1;
  const events: HarvestEvent[] = [
    { plot: -1, resource: 'gold', amount: STIPEND.gold },
    { plot: -1, resource: 'wood', amount: STIPEND.wood },
  ];
  s.plots.forEach((p, i) => {
    const resource = isStanding(p) && buildingDef(p.id).yields;
    if (p && resource) events.push({ plot: i, resource, amount: Math.round(plotStats(p, i).stat * (1 + syn.economy[i]!) * (resource === 'gold' ? mods.gardenYield * rich : mods.woodYield) * s.oak.economy) });
  });
  return events;
}

const sum = (events: HarvestEvent[], r: ResourceId) => events.reduce((n, e) => n + (e.resource === r ? e.amount : 0), 0);

export const savedRatio = (s: BattleState) => Math.min(1, Math.max(0, 1 - s.dayElapsed / s.daySoftDuration));
export const courageRate = (s: BattleState) => MAX_COURAGE * savedRatio(s) * runeMods(s.runes).courage;
export const courageGold = (s: BattleState) => Math.round(sum(harvestPreview(s), 'gold') * courageRate(s));

export function tickDay(s: BattleState, dt: number): BattleState {
  return s.phase === 'day' && s.dayElapsed < s.daySoftDuration ? { ...s, dayElapsed: Math.min(s.daySoftDuration, s.dayElapsed + dt) } : s;
}

export function callNightEarly(s: BattleState): BattleState {
  if (!canAct(s)) return s;
  return { ...s, phase: 'dusk', courageBonusGold: courageGold(s), lastUndoAction: undefined, harvestEvents: [] };
}

export const finishDusk = (s: BattleState): BattleState => (s.phase === 'dusk' ? { ...s, phase: 'night_ready' } : s);

/** "Bố trí lại": quay về ban ngày, thưởng chưa nhận bị hủy. */
export const reopenDay = (s: BattleState): BattleState => (s.phase === 'night_ready' || s.phase === 'dusk' ? { ...s, phase: 'day', courageBonusGold: 0 } : s);

export function runDawnHarvest(s: BattleState): BattleState {
  if (s.phase !== 'night_ready' || s.nightNumber >= s.totalNights) return s;
  const harvestEvents = harvestPreview(s);
  return {
    ...s,
    phase: 'dawn',
    nightNumber: s.nightNumber + 1,
    gold: s.gold + sum(harvestEvents, 'gold') + s.courageBonusGold,
    wood: s.wood + sum(harvestEvents, 'wood'),
    courageBonusGold: 0,
    dayElapsed: 0,
    lastUndoAction: undefined,
    harvestEvents,
  };
}

export const startDay = (s: BattleState): BattleState => (s.phase === 'dawn' ? { ...s, phase: 'day' } : s);

/* ---------- dự báo đợt quái ---------- */
function power(p: Placed, plot: number): number {
  const def = buildingDef(p.id);
  const stat = tierOf(p).stat;
  const hp = tierOf(p).hp;
  const base =
    p.id === 'owl_tower' ? stat * 0.9 :
    p.id === 'thorn_fence' ? hp / 25 + (p.branch === 'b' ? stat * 0.6 : 0) :
    p.id === 'bear_barracks' ? stat * 6 + hp / 60 :
    p.id === 'rabbit_trap' ? stat * 5 :
    p.id === 'rune_shrine' ? stat * 0.8 :
    p.id === 'berry_garden' && p.branch === 'b' ? 6 :
    p.id === 'lumber_mill' && p.branch === 'b' ? 6 : 0;
  return def.statKey === 'income' ? base : base * (1 + ringBuff(p.id, plot));
}

export type Warning = { kind: 'air' } | { kind: 'block'; dir: CaveDir } | { kind: 'boss' } | { kind: 'weak' } | { kind: 'ready'; dir: CaveDir };

export interface WavePreview extends Wave {
  defensePower: number;
  antiAir: number;
  warnings: Warning[];
}

export function getWavePreview(s: BattleState, night = s.nightNumber): WavePreview {
  const wave = waveOf(s, night);
  const syn = computeSynergies(s.plots);
  let defense = 0;
  let antiAir = 0;
  const blockers = new Set<CaveDir>();
  s.plots.forEach((p, i) => {
    if (!isStanding(p)) return;
    const value = power(p, i) * (1 + syn.defense[i]!);
    defense += value;
    if (p.id === 'owl_tower' || (p.id === 'rabbit_trap' && p.branch === 'a')) antiAir += value;
    if (p.id === 'thorn_fence' || p.id === 'bear_barracks' || p.id === 'rabbit_trap') {
      for (const dir of DIRS) if (covers(i, dir)) blockers.add(dir);
    }
  });
  const warnings: Warning[] = [];
  const airThreat = wave.groups.reduce((n, g) => n + (ENEMIES[g.enemy].flying ? g.count * ENEMIES[g.enemy].power : 0), 0);
  if (airThreat > antiAir) warnings.push({ kind: 'air' });
  for (const dir of wave.dirs) {
    if (!blockers.has(dir) && wave.groups.some((g) => g.dir === dir && ENEMIES[g.enemy].charger)) warnings.push({ kind: 'block', dir });
  }
  if (wave.boss && defense < wave.threatPower) warnings.push({ kind: 'boss' });
  else if (defense < wave.threatPower) warnings.push({ kind: 'weak' });
  for (const dir of wave.dirs) if (blockers.has(dir)) warnings.push({ kind: 'ready', dir });
  return { ...wave, defensePower: Math.round(defense), antiAir: Math.round(antiAir), warnings };
}

/* ---------- điểm nối Prompt 3 ---------- */
export interface NightSetup {
  levelNumber: number;
  night: number;
  plots: BattleState['plots'];
  synergies: Synergies;
  wave: Wave;
  heroId: HeroId;
  runes: RuneId[];
  oak: OakMods;
  weather: WeatherId;
  run?: RunSpec;
}

/** Gói dữ liệu cho combat ban đêm. Chỉ hợp lệ khi Hoàng Hôn đã xong. */
export function startNightCombat(s: BattleState, heroId: HeroId = 'xich_vi'): NightSetup | null {
  if (s.phase !== 'night_ready') return null;
  return {
    levelNumber: s.levelNumber,
    night: s.nightNumber,
    plots: s.plots.map((p) => (p ? { ...p } : null)),
    synergies: computeSynergies(s.plots),
    wave: waveOf(s),
    heroId,
    runes: s.runes,
    oak: s.oak,
    weather: CHAPTERS[s.chapterIndex]!.weather,
    ...(s.run ? { run: s.run } : {}),
  };
}

/* ---------- đêm ---------- */
export const beginNight = (s: BattleState): BattleState => (s.phase === 'night_ready' ? { ...s, phase: 'night', lastUndoAction: undefined } : s);

/** Kết quả một đêm đã thắng, do nightSim trả về. */
export interface NightOutcome {
  /** máu còn lại của từng công trình (null nếu bãi trống) */
  plotHp: (number | null)[];
  /** Quả Mọng sau trận (đã cộng chiến lợi phẩm, trừ phần bị trộm / đã dùng vá) */
  gold: number;
  castleRatio: number;
}

export const PRESERVE_BONUS = 30;
export const GLASSHOUSE_BONUS = 20;
export const SAWMILL_HEAL = 0.4;

export function dawnBonus(s: BattleState, outcome: NightOutcome): number {
  const glass = outcome.plotHp.some((hp, i) => s.plots[i]?.id === 'berry_garden' && s.plots[i]?.branch === 'a' && hp !== null && hp >= s.plots[i]!.maxHp);
  return (outcome.castleRatio >= 0.8 ? PRESERVE_BONUS : 0) + (glass ? GLASSHOUSE_BONUS : 0);
}

/** Ghi thiệt hại đêm vào thế trận (chưa sang bình minh). */
export function applyNight(s: BattleState, outcome: NightOutcome): BattleState {
  const sawmill = outcome.plotHp.some((hp, i) => hp !== null && hp > 0 && s.plots[i]?.id === 'lumber_mill' && s.plots[i]?.branch === 'a');
  const plots = s.plots.map((p, i) => {
    if (!p) return p;
    let hp = Math.max(0, Math.min(p.maxHp, Math.round(outcome.plotHp[i] ?? p.hp)));
    if (sawmill && hp > 0) hp = Math.min(p.maxHp, hp + Math.round(p.maxHp * SAWMILL_HEAL));
    return { ...p, hp };
  });
  return { ...s, plots, gold: Math.max(0, Math.round(outcome.gold)) };
}

/** Thắng một đêm chưa phải đêm cuối: ghi thiệt hại, thu hoạch và sang bình minh. */
export function resolveNight(s: BattleState, outcome: NightOutcome): BattleState {
  if (s.phase !== 'night' || s.nightNumber >= s.totalNights) return s;
  const bonus = dawnBonus(s, outcome);
  const next = runDawnHarvest({ ...applyNight(s, outcome), phase: 'night_ready' });
  const offer = offerRunes(runeSeed(s), s.runes, s.oak.rare);
  return { ...next, gold: next.gold + bonus, runeOffer: offer.length ? offer : null };
}

const runeSeed = (s: BattleState) => s.levelNumber * 97 + s.nightNumber;

/** Cổ Ngữ Hiếm: bỏ 3 thẻ đang chờ, rút 3 thẻ mới. */
export function rerollRunes(s: BattleState): BattleState {
  if (!s.runeOffer || s.rerolls <= 0) return s;
  const rerolled = s.rerolled + 1;
  // đêm ở đây đã sang đêm kế: lùi 1 để cùng gốc seed với lượt đầu
  const seed = runeSeed({ ...s, nightNumber: s.nightNumber - 1 }) + rerolled * 7919;
  return { ...s, rerolls: s.rerolls - 1, rerolled, runeOffer: offerRunes(seed, s.runes, s.oak.rare) };
}

export function chooseRune(s: BattleState, id: RuneId): BattleState {
  return s.runeOffer?.includes(id) ? { ...s, runes: [...s.runes, id], runeOffer: null } : s;
}
