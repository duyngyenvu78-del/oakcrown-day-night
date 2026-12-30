// Cấu hình đóng gói (Capacitor 8). Xem BUILD_STORE.md.
// Dòng import chỉ là kiểu: bị bỏ khi chạy; trình soạn thảo hết báo đỏ sau khi cài @capacitor/cli.
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  // ĐỔI lại đúng package name / bundle ID công ty cung cấp nếu khác.
  // Đã đăng lên store rồi thì không đổi được nữa. Đổi ở đây TRƯỚC khi chạy `cap add`.
  appId: 'com.zenith.oakcrown',
  appName: 'Oakcrown: Day & Night',
  webDir: 'dist',
  backgroundColor: '#14203a',
  server: { androidScheme: 'https' },
  plugins: {
    SplashScreen: {
      // game tự tắt sớm khi vẽ xong; 3 giây là giới hạn an toàn để không bao giờ kẹt
      launchShowDuration: 3000,
      launchAutoHide: true,
      backgroundColor: '#14203a',
      showSpinner: false,
      androidScaleType: 'CENTER_CROP',
    },
    StatusBar: { style: 'DARK', backgroundColor: '#14203a', overlaysWebView: true },
    SystemBars: { hidden: true, insetsHandling: 'css' },
  },
};

export default config;
