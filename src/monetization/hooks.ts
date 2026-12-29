// Điểm nối cho v1.1. v1.0 không có UI, không quảng cáo, không mua trong ứng dụng.
export interface MonetizationHooks {
  onLevelFinished(levelId: string, won: boolean): Promise<void>;
  onSessionStart(): Promise<void>;
}

export const monetization: MonetizationHooks = {
  async onLevelFinished() {},
  async onSessionStart() {},
};
