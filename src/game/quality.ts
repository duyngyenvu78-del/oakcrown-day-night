// Bộ điều tiết chất lượng: 3 mức đồ họa, chế độ Auto đo trượt thời gian khung hình. Thuần TS.
export type QualityTier = 'low' | 'medium' | 'high';
export type QualityMode = 'auto' | QualityTier;
export const QUALITY_MODES: readonly QualityMode[] = ['auto', 'low', 'medium', 'high'];

export interface QualityProfile {
  /** trần devicePixelRatio */
  dpr: number;
  shadow: number;
  /** tỉ lệ hạt trang trí (thời tiết, mưa, đom đóm, phấn hoa, tàn lửa) */
  particles: number;
}
export const PROFILES: Record<QualityTier, QualityProfile> = {
  high: { dpr: 2, shadow: 2048, particles: 1 },
  medium: { dpr: 1.5, shadow: 1024, particles: 0.65 },
  low: { dpr: 1.25, shadow: 512, particles: 0.35 },
};
const ORDER: readonly QualityTier[] = ['low', 'medium', 'high'];

export const WARMUP = 3;
const SLOW = 1 / 42;
const FAST = 1 / 56;
const SLOW_HOLD = 2;
const FAST_HOLD = 12;

/**
 * Auto: sau ~3s trong trận, EMA thời gian khung hình chậm hơn ~42fps liên tục thì hạ một mức;
 * mượt lâu thì trả lại, nhưng chỉ một lần để không nhấp nhổm qua lại.
 */
export function createGovernor(mode: QualityMode = 'auto') {
  let tier: QualityTier = mode === 'auto' ? 'high' : mode;
  let ema = 1 / 60;
  let warm = 0;
  let slow = 0;
  let fast = 0;
  let recoveries = 1;
  const rest = () => {
    warm = slow = fast = 0;
    ema = 1 / 60;
  };
  const step = (by: -1 | 1) => {
    tier = ORDER[ORDER.indexOf(tier) + by]!;
    rest();
  };
  return {
    get tier() {
      return tier;
    },
    get profile() {
      return PROFILES[tier];
    },
    setMode(next: QualityMode) {
      if (next === mode) return;
      mode = next;
      tier = next === 'auto' ? 'high' : next;
      recoveries = 1;
      rest();
    },
    /** @returns true khi mức vừa đổi */
    sample(dt: number, playing: boolean): boolean {
      // ngoài trận, hoặc khung đứt quãng (chuyển tab): không tính
      if (mode !== 'auto' || !playing || !(dt > 0) || dt > 0.5) {
        slow = fast = 0;
        return false;
      }
      if (warm < WARMUP) {
        warm += dt;
        return false;
      }
      ema += (Math.min(dt, 0.1) - ema) * 0.08;
      slow = ema > SLOW ? slow + dt : 0;
      fast = ema < FAST ? fast + dt : 0;
      if (slow >= SLOW_HOLD && tier !== 'low') step(-1);
      else if (fast >= FAST_HOLD && tier !== 'high' && recoveries > 0) {
        recoveries--;
        step(1);
      } else return false;
      return true;
    },
  };
}
export type Governor = ReturnType<typeof createGovernor>;
