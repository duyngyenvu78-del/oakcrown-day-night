// Đội hình mẫu hợp lý cho URL test ?night=1 (phiên chỉ đọc).
import { levelByOrdinal } from '../catalog';
import { buildOnPlot, createBattle, isUnlocked, upgradePlot, waveFor, type BattleState } from '../daySim';
import type { BuildingId } from '../types';

export function demoBattle(levelNumber: number, night: number): BattleState {
  const level = levelByOrdinal(levelNumber);
  let s: BattleState = { ...createBattle(levelNumber, night), gold: 9999, wood: 9999 };
  const front = waveFor(level, s.nightNumber).dirs;
  // bãi ngoài hướng về các cửa có quái
  const outer = front.includes('north') ? [7, 6] : [4, 5];
  const late = level.chapter > 2;
  const plan: [number, BuildingId, 1 | 2 | 3, ('a' | 'b')?][] = [
    [outer[0]!, 'thorn_fence', s.nightNumber > 1 || level.chapter > 1 ? 2 : 1],
    [3, 'owl_tower', level.index > 2 || level.chapter > 1 ? 2 : 1],
    [outer[1]!, 'owl_tower', level.chapter > 1 ? 3 : 1, 'a'],
    [0, 'berry_garden', level.chapter > 1 ? 3 : 1, 'b'],
    [2, 'bear_barracks', level.index > 2 || level.chapter > 1 ? 2 : 1],
    [4, late ? 'bear_barracks' : level.chapter > 1 ? 'rabbit_trap' : 'lumber_mill', level.chapter > 1 ? 3 : 1, 'a'],
  ];
  if (level.index > 2 || level.chapter > 1) plan.push([1, 'owl_tower', 3, 'b'], [5, 'thorn_fence', 3, 'a']);
  // chương sau: phủ nốt các hướng còn trống
  if (late) plan.push([6, 'owl_tower', 3, 'b'], [7, 'thorn_fence', 3, 'a']);
  for (const [plot, id, tier, branch] of plan) {
    if (!isUnlocked(id, s.chapterIndex)) continue;
    const built = buildOnPlot(s, plot, id);
    if (!built.ok) continue;
    s = built.state;
    for (let lv = 2; lv <= tier; lv++) {
      const up = upgradePlot(s, plot, lv === 3 ? branch : undefined);
      if (up.ok) s = up.state;
    }
  }
  // chương sau: mọi công trình đã tiến hóa
  if (late) {
    for (let plot = 0; plot < s.plots.length; plot++) {
      const up = upgradePlot(s, plot, s.plots[plot]?.level === 2 ? 'a' : undefined);
      if (up.ok) s = up.state;
    }
  }
  return { ...s, gold: 120, wood: 60, lastUndoAction: undefined, phase: 'night_ready' };
}
