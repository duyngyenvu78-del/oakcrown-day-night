// Rung phản hồi theo giao diện @capacitor/haptics. Web: navigator.vibrate (Android Chrome); Safari iOS im lặng.
export type HapticKind = 'light' | 'medium' | 'heavy' | 'success' | 'warning';

const PATTERNS: Record<HapticKind, number | number[]> = {
  light: 12,
  medium: 28,
  heavy: 80,
  success: [18, 60, 32],
  warning: [45, 70, 45],
};
let enabled = true;
export const setHapticsEnabled = (on: boolean) => void (enabled = on);

/** Prompt 6 gắn plugin native tại đây (impact / notification của @capacitor/haptics). */
export interface HapticsDriver {
  play(kind: HapticKind): void;
}
const webDriver: HapticsDriver = {
  play(kind) {
    // Chrome báo lỗi console nếu rung trước khi người dùng chạm lần nào
    if (typeof navigator === 'undefined' || navigator.userActivation?.hasBeenActive === false) return;
    navigator.vibrate?.(PATTERNS[kind]);
  },
};
let driver: HapticsDriver = webDriver;
export const setHapticsDriver = (next: HapticsDriver) => void (driver = next);

const play = (kind: HapticKind) => {
  if (enabled) driver.play(kind);
};
export const haptics = {
  light: () => play('light'),
  medium: () => play('medium'),
  heavy: () => play('heavy'),
  success: () => play('success'),
  warning: () => play('warning'),
};
