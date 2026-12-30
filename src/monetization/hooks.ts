// Điểm nối cho v1.1. v1.0 không có UI, không quảng cáo, không mua trong ứng dụng.
/** Chỗ cắm cho Đợt 3: phần thưởng tự nguyện. Hiện chưa có nút nào gọi tới. */
export type BonusPlacement = 'open_free_silver_chest' | 'afk_quick_2h';

export interface MonetizationHooks {
  /** trả `true` khi người chơi được nhận thưởng */
  requestBonus(placement: BonusPlacement): Promise<boolean>;
  onLevelFinished(levelId: string, won: boolean): Promise<void>;
  onSessionStart(): Promise<void>;
}

export const monetization: MonetizationHooks = {
  async onLevelFinished() {},
  async onSessionStart() {},
  async requestBonus() {
    return false;
  },
};
