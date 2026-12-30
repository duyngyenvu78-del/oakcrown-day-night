// Lớp mỏng giữa game và vỏ Capacitor. Web: mọi hàm là no-op an toàn.
//
// Không `import` gói @capacitor/*: cầu nối native tự gắn các plugin đã cài vào
// `window.Capacitor.Plugins`, nên bản web build được khi chưa cài gì. Plugin nào
// chưa cài thì lời gọi tương ứng bỏ qua.
import { setHapticsDriver, type HapticKind } from '../haptics';

export const PUBLIC_PRIVACY_URL = 'https://oakcrown-day-night.vercel.app/privacy.html';

type Call = (options?: Record<string, unknown>) => Promise<unknown>;
interface Plugins {
  ScreenOrientation?: { lock: Call };
  SplashScreen?: { hide: Call };
  StatusBar?: { hide: Call };
  /** plugin lõi của Capacitor 8: ẩn cả thanh điều hướng Android */
  SystemBars?: { hide: Call };
  Haptics?: { impact: Call; notification: Call };
  Device?: { getLanguageCode: () => Promise<{ value: string }> };
}
interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
  Plugins?: Plugins;
}

const bridge = () => (globalThis as { Capacitor?: CapacitorGlobal }).Capacitor;
export const isNative = (): boolean => bridge()?.isNativePlatform?.() === true;
const plugins = (): Plugins => (isNative() ? (bridge()!.Plugins ?? {}) : {});

/** lỗi plugin (thiếu quyền, máy không hỗ trợ) không bao giờ được làm hỏng game */
async function safe(call: (() => Promise<unknown> | undefined) | undefined): Promise<void> {
  try {
    await call?.();
  } catch (e) {
    console.warn('native', e);
  }
}

export const lockLandscape = () => safe(() => plugins().ScreenOrientation?.lock({ orientation: 'landscape' }));
export const hideSplash = () => safe(() => plugins().SplashScreen?.hide());
export async function configureStatusBar(): Promise<void> {
  await safe(() => plugins().StatusBar?.hide());
  await safe(() => plugins().SystemBars?.hide());
}

const IMPACT: Partial<Record<HapticKind, string>> = { light: 'LIGHT', medium: 'MEDIUM', heavy: 'HEAVY' };
export const triggerHaptic = (kind: HapticKind) =>
  safe(() => {
    const haptics = plugins().Haptics;
    if (!haptics) return undefined;
    const style = IMPACT[kind];
    return style ? haptics.impact({ style }) : haptics.notification({ type: kind.toUpperCase() });
  });

/** mã ngôn ngữ thiết bị khi chạy native; web trả null (đã có navigator.languages) */
export async function getDeviceLocaleCode(): Promise<string | null> {
  if (!isNative()) return null;
  try {
    return (await plugins().Device?.getLanguageCode())?.value ?? navigator.language ?? null;
  } catch {
    return navigator.language ?? null;
  }
}

/** trong app, đường dẫn tương đối sẽ kẹt trong WebView: mở bản công khai bằng trình duyệt máy */
export const privacyUrl = (lang: string): string => `${isNative() ? PUBLIC_PRIVACY_URL : './privacy.html'}?lang=${encodeURIComponent(lang)}`;

export function initNative(): void {
  if (!isNative()) return;
  if (plugins().Haptics) setHapticsDriver({ play: (kind) => void triggerHaptic(kind) });
  void lockLandscape();
  void configureStatusBar();
  // chờ khung hình đầu vẽ xong rồi mới tắt splash
  requestAnimationFrame(() => requestAnimationFrame(() => void hideSplash()));
  // quay lại app: Android có thể hiện lại thanh hệ thống
  document.addEventListener('visibilitychange', () => !document.hidden && void configureStatusBar());
}
