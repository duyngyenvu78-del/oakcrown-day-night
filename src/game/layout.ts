// Bố cục đảo thành, dùng chung cho luật chơi (thuần TS) và cảnh 3D.
import type { BuildingId, CaveDir } from './types';

export const COURT_TOP = 0.3;
export const COURT_RADIUS = 11.6;
export const CAVE_DISTANCE = 16.4;
export const CAVE_VECTORS: Record<CaveDir, readonly [number, number]> = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] };
/** Góc (độ, atan2(z, x)) của 8 bãi đất: 0–3 vòng trong, 4–7 vòng ngoài. */
export const PLOT_ANGLES = [45, 135, 225, 315, 22.5, 112.5, 202.5, 292.5] as const;
export const PLOT_POSITIONS: readonly (readonly [number, number])[] = PLOT_ANGLES.map((deg, i) => {
  const r = i < 4 ? 5.7 : 9.1;
  return [Math.cos((deg * Math.PI) / 180) * r, Math.sin((deg * Math.PI) / 180) * r] as const;
});

/** Tầm hiệu lực của công trình Lv.1 (vòng hiển thị khi xây). */
export const RANGE: Record<BuildingId, number> = {
  berry_garden: 1.7, lumber_mill: 1.7, thorn_fence: 2.3, owl_tower: 7.4, bear_barracks: 3.6, rune_shrine: 5, rabbit_trap: 2.4,
};

/** Độ cao mặt đất dưới chân đơn vị: trên sân đá hoặc trên nền rừng. */
export function groundHeight(x: number, z: number): number {
  const a = Math.abs(x);
  const b = Math.abs(z);
  const apothem = COURT_RADIUS * 0.9239;
  return a <= apothem && b <= apothem && (a + b) * Math.SQRT1_2 <= apothem ? COURT_TOP : 0;
}
