# Đóng gói Oakcrown lên CH Play và App Store

Trước mỗi lần đóng gói: `npm run qa:release` phải PASS hết.

## Đọc trước

- **Dùng Capacitor 8, không phải 9.** Máy này có Node 22. Capacitor 9 đòi Node 24, Android Studio 2026.1.4+ và Xcode 27. Bản 8 nhắm Android API 36, đúng yêu cầu Play hiện hành.
- **Cần JDK 21.** Android Studio đang cài đi kèm JDK 25, Gradle 8.14 của Capacitor 8 không chạy được với bản này.
- **Chốt `appId` trước.** `com.zenith.oakcrown` là giá trị tạm. Hỏi dượng package name của công ty, sửa `capacitor.config.ts` **trước** `cap add`. Đã đăng lên store thì không đổi được.
- **Thêm thông tin liên hệ** (email hỗ trợ) vào `public/privacy.html` rồi deploy lại. Cả hai store đều cần liên hệ, hiện trang chưa có.
- Các bước dưới đây **chưa được chạy thử** trong dự án (chưa cài Capacitor). Chúng dựa trên template của Capacitor 8.7.2.

## 1. Cài công cụ (Ubuntu, một lần)

```bash
sudo apt install openjdk-21-jdk
export JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64
export ANDROID_HOME=$HOME/Android/Sdk          # máy này đã có platform 36 và build-tools 36
export PATH=$JAVA_HOME/bin:$ANDROID_HOME/platform-tools:$PATH
```

Thêm ba dòng `export` vào `~/.bashrc` để khỏi gõ lại.

```bash
cd ~/oakcrown-day-night
npm install @capacitor/core@8 @capacitor/android@8 @capacitor/ios@8 \
  @capacitor/screen-orientation@8 @capacitor/haptics@8 @capacitor/status-bar@8 @capacitor/splash-screen@8
npm install -D @capacitor/cli@8
```

`src/platform/native.ts` không `import` các gói này. Cài xong không phải sửa code: cầu nối native tự gắn plugin vào `window.Capacitor.Plugins`.

## 2. Tạo project Android và đồng bộ

```bash
npm run build
npx cap add android          # một lần duy nhất
npx cap sync android         # sau mỗi lần build lại
```

### `VITE_GEO_API_URL` (tùy chọn, khuyên **không đặt**)

Không đặt thì app không gọi mạng lần nào. Ngôn ngữ được chọn theo múi giờ và ngôn ngữ máy (`getDeviceLocaleCode()`), khai báo Data Safety đơn giản nhất. Nếu vẫn muốn Geo-IP:

```bash
VITE_GEO_API_URL=https://oakcrown-day-night.vercel.app/api/geo npm run build && npx cap sync android
```

### Sửa `android/app/src/main/AndroidManifest.xml`

```xml
<application
    android:appCategory="game"          <!-- thêm -->
    ...>
    <activity
        android:name=".MainActivity"
        android:screenOrientation="sensorLandscape"   <!-- thêm -->
        ...>
```

- `sensorLandscape` cho xoay cả hai chiều ngang. `landscape` chỉ cho một chiều.
- `appCategory="game"` là bắt buộc: Android 16 bỏ qua khóa xoay trên tablet và màn gập, trừ app khai là game.

### Icon thích ứng và splash

Mở `npx cap open android`, trong Android Studio:

1. *Settings → Build Tools → Gradle → Gradle JDK*: chọn **21**.
2. Chuột phải `app/res` → *New → Image Asset* → *Launcher Icons (Adaptive and Legacy)*. Foreground: `public/icons/icon-1024.png`, thu về khoảng 66% để không bị cắt tròn. Background: `#14203a`.
3. **Thay splash mặc định** (đang là logo Capacitor): ghi đè mọi `android/app/src/main/res/drawable*/splash.png` bằng ảnh nền `#14203a` có icon ở giữa. Kiểm cả trên Android 12+, nơi hệ thống dùng icon launcher cho splash.

### Số phiên bản

Trong `android/app/build.gradle`: `versionName "0.1.0"` (hoặc `1.0.0`), `versionCode 1`. **Mỗi lần nộp lại phải tăng `versionCode`.**

## 3. Chạy thử trên máy thật

Bật *Tùy chọn nhà phát triển → Gỡ lỗi USB*, cắm điện thoại:

```bash
cd ~/oakcrown-day-night/android
./gradlew assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

Kiểm: khóa ngang, ẩn thanh trạng thái và điều hướng, splash, rung, âm thanh, tai thỏ không che nút.

**Đã biết:** chưa xử lý nút Back của Android, nhiều khả năng bấm Back sẽ thoát app giữa trận (màn đang chơi không được lưu). Muốn chặn thì cần thêm `@capacitor/app@8` và xử lý sự kiện `backButton`.

## 4. Khóa ký và xuất `.aab`

```bash
mkdir -p ~/keys
keytool -genkeypair -v -keystore ~/keys/oakcrown-upload.jks -alias upload \
  -keyalg RSA -keysize 2048 -validity 10000
```

Sao lưu file `.jks` và mật khẩu ở nơi an toàn. **Không commit, không gửi qua chat.**

Tạo `android/key.properties` (đã bị `.gitignore` chặn):

```properties
storeFile=/home/nguyenvuduy/keys/oakcrown-upload.jks
storePassword=...
keyAlias=upload
keyPassword=...
```

Thêm vào `android/app/build.gradle`:

```groovy
def keyProps = new Properties()
def keyFile = rootProject.file("key.properties")
if (keyFile.exists()) keyFile.withInputStream { keyProps.load(it) }

android {
    signingConfigs {
        release {
            if (keyFile.exists()) {
                storeFile file(keyProps["storeFile"])
                storePassword keyProps["storePassword"]
                keyAlias keyProps["keyAlias"]
                keyPassword keyProps["keyPassword"]
            }
        }
    }
    buildTypes {
        release { signingConfig signingConfigs.release }   // gộp vào khối release đã có
    }
}
```

```bash
cd ~/oakcrown-day-night/android
./gradlew bundleRelease
jarsigner -verify app/build/outputs/bundle/release/app-release.aab    # phải báo "jar verified"
```

Gửi dượng: **`android/app/build/outputs/bundle/release/app-release.aab`** (chỉ file này, không gửi khóa).

## 5. Google Play Console (dượng làm)

- Bật **Play App Signing**: Google giữ khóa phát hành, file của mình là khóa upload.
- **Privacy policy:** `https://oakcrown-day-night.vercel.app/privacy.html` (deploy bản mới trước khi nộp).
- **Data safety:** không đặt `VITE_GEO_API_URL` thì khai *không thu thập, không chia sẻ dữ liệu*. Nếu đặt, app gửi một yêu cầu mạng và máy chủ xử lý IP tức thời, không lưu; đối chiếu định nghĩa "ephemeral processing" trong biểu mẫu trước khi khai.
- Khai thêm: không có quảng cáo, không mua trong ứng dụng, bảng xếp hạng độ tuổi (IARC, bạo lực hoạt hình nhẹ). Nếu chọn đối tượng có trẻ em thì phải theo chính sách Families.
- Tài khoản **cá nhân** tạo sau 13/11/2023 phải thử nghiệm kín với **ít nhất 12 người, liên tục 14 ngày** rồi mới được xin phát hành ([Google](https://support.google.com/googleplay/android-developer/answer/14151465)). Tài khoản tổ chức không bị yêu cầu này theo các nguồn thứ cấp; dượng kiểm trong Console.
- Tài sản cửa hàng: xem `store-assets/README.md`.

## 6. iOS / App Store (trên máy Mac)

Cần Xcode 26 trở lên ([Apple](https://developer.apple.com/news/upcoming-requirements/?id=04282026a)), Node 22+, tài khoản Apple Developer. Xem lại trang đó vì Apple nâng mức tối thiểu hằng năm.

```bash
npm ci                       # sau khi đã commit package.json có Capacitor
npm run build
npx cap add ios              # một lần; Capacitor 8 dùng Swift Package Manager, không cần CocoaPods
npx cap sync ios
npx cap open ios
```

Trong Xcode:

1. *Signing & Capabilities*: chọn Team, Bundle Identifier trùng `appId`.
2. `Info.plist`:
   - `UISupportedInterfaceOrientations` (iPhone): chỉ giữ `LandscapeLeft` và `LandscapeRight`.
   - `UISupportedInterfaceOrientations~ipad`: giữ cả 4. Game có bố cục dọc cho iPad; chỉ để ngang mà không khai `UIRequiresFullScreen` thì bị từ chối khi tải lên.
   - Thêm `ITSAppUsesNonExemptEncryption` = `NO` (chỉ dùng HTTPS chuẩn).
3. `App/Assets.xcassets`: AppIcon dùng `public/icons/icon-1024.png` (không có alpha), thay ảnh Splash mặc định.
4. Đặt *Version* và *Build*. Chọn *Any iOS Device* → *Product → Archive* → *Distribute App → App Store Connect*.
5. Chạy TestFlight trên iPhone thật trước khi gửi duyệt.

**App Privacy** trên App Store Connect: *Data Not Collected* (khi không đặt `VITE_GEO_API_URL`).
