# Oakcrown: Day & Night — Kiến trúc & hợp đồng cho các Prompt sau

## Lệnh
`npm run dev` · `npm test` (lõi) · `npm run build` · `npm run icons` · `npm run shots` (QA ảnh, `ONLY=regex`, chạy từng nhóm vì cả bộ quá 10 phút; ảnh ở `/dev/shm/oakcrown-land`, xem xong xóa).

## Landscape-first (đã khóa)
Game thiết kế cho **cầm ngang hai tay**. Cỡ chuẩn: 667×375, 844×390, 932×430, 1024×768, 1280×720.
- `public/manifest.webmanifest` `orientation: landscape`; `index.html` có meta `screen-orientation`. Khi gói Capacitor: Android `sensorLandscape`, iOS chỉ `LandscapeLeft/Right`.
- `ui/RotateOverlay.tsx`: chỉ hiện khi dọc **và** rộng < 640px; đang đánh thì tạm dừng. iPad dọc (≥ 768) chơi bình thường. **Giữ hook bỏ qua `?capture=1`** (quay video 9:16 ở Prompt 5) và `?allowPortrait=1`. `privacy.html` là trang tĩnh, không bị chặn.
- `index.css`: phần đầu là bố cục dọc; mọi bố cục ngang nằm ở khối "Landscape-first" cuối tệp.
- Ban ngày/do thám: bảng công trình trượt mép phải (`--side`). Ban đêm: cần ảo 45% bên trái, nút chiêu xếp vòng cung quanh nút Đánh ở góc phải dưới (`--arc`, `--arc2`).
- Camera đêm khi khung ngang đứng yên, thấy đủ 4 cửa hang (`nightBoard`); khung dọc vẫn bám tướng.

## Lớp
| Thư mục | Trách nhiệm | Được phụ thuộc |
|---|---|---|
| `src/game/` | Kiểu, catalog, `timeCycle` — TypeScript thuần, không DOM/Three | không gì |
| `src/storage.ts` | Save có version | `game` |
| `src/i18n/` | 12 locale, dò 4 tầng | `game` (kiểu) |
| `src/scene/` | Three.js: `meshes` (đảo thành), `castle`, `props`, `environment`, `OakcrownScene` (1 canvas) | `game` |
| `src/screens/`, `src/ui/` | React DOM, đè lên canvas | `game`, `i18n` |
| `App.tsx` | Trạng thái: `view`, màn, `tod`, save | tất cả |

## Bất biến
- Một `<canvas>` WebGL duy nhất. DPR ≤ 2. Không tải ảnh ngoài.
- Vật tĩnh đặt bằng `groundObjectAt(obj, y)` (mẫu `InstancedMesh` cũng phải qua helper trước khi gộp). Vật treo phải có dây và cành đỡ.
- Mọi chữ qua i18n. Thêm khóa: sửa `i18n/types.ts` rồi đủ 12 file (tsc báo thiếu).
- Không đổi số lượng light lúc chạy (tránh biên dịch lại shader): chỉ đổi `intensity`.
- `view` cảnh: `entry | lobby | stage | day | night`. UI chừa `.stage-area`; camera tự đóng khung theo vùng đó.
- URL `lang,country,chapter,tod,preview,capture` = phiên chỉ đọc (`writeSave` trả `false`).
- Đổi `SaveData`: tăng `SAVE_VERSION`, bổ sung `migrate`, thêm test.

## Pha Ban Ngày (Prompt 2, đã xong)
| File | Vai trò |
|---|---|
| `game/daySim.ts` | Luật chơi thuần TS: xây, nâng, hoàn tác, tháo, hợp lực, thu hoạch, dự báo quái |
| `screens/useDayController.ts` | Giữ `BattleState`, đồng hồ, âm thanh, dựng `DayVisual` cho cảnh |
| `scene/buildings.ts` | 7 công trình × Lv1/2/3A/3B (`createBuildingModel`) |
| `scene/dayLayer.ts` | Công trình, bóng phác, vòng tầm, đường hợp lực, huy hiệu cửa hang, bụi, hạt thu hoạch, chim |
| `screens/DayPhaseScreen.tsx`, `ui/*Sheet`, `ui/DayPanels` | Giao diện |

Vòng pha: `day → dusk → night_ready → (runDawnHarvest) → dawn → day`. Thưởng Dũng Khí chỉ cộng lúc bình minh nên "Bố trí lại" không lợi dụng được. `BattleState` chưa lưu xuống `localStorage` (thoát màn là chơi lại).

### `BattleState`
`phase, levelNumber, chapterIndex, nightNumber, totalNights, gold (Quả Mọng), wood, dayElapsed, daySoftDuration, plots[8], lastUndoAction?, courageBonusGold, harvestEvents[]`.
`plots[i] = { id, level: 1|2|3, branch?: 'a'|'b', hp, maxHp, spentGold, spentWood } | null`; 0–3 vòng trong, 4–7 vòng ngoài, góc ở `PLOT_ANGLES`.

`?capture=1` (phiên chỉ đọc) mở `window.oakcrownQA.give(gold, wood)` cho script chụp ảnh.

## Pha Ban Đêm (Prompt 3, đã xong)
| File | Vai trò |
|---|---|
| `game/night/nightSim.ts` | Combat thuần TS, bước 1/60 s (kẹp ≤ 0.05), sửa trực tiếp `NightState` |
| `game/night/grid.ts`, `types.ts`, `demo.ts` | Spatial Grid, kiểu, đội hình mẫu cho `?night=1` |
| `screens/nightRunner.ts` | Vòng lặp (do cảnh 3D gọi), input, âm thanh, slow-motion |
| `screens/useNightController.ts` | Bắt đầu / thắng / thua / thử lại / bố trí lại / lưu |
| `screens/NightHud.tsx` | Joystick, phím, kỹ năng, popup |
| `scene/combat.ts` | `InstancedMesh`, cảnh báo, hiệu ứng |

Luồng: `dusk → night_ready → (beginNight) night → resolveNight → dawn` hoặc popup thắng màn (`applyVictory`) / thua.
Thế trận đầu đêm được giữ nguyên trong controller; thử lại và bố trí lại dùng đúng bản đó (thiệt hại đêm thua bị hủy).
`?capture=1`: `window.oakcrownQA.runner().qaStep(giây, hành động?)` để tua và đóng băng.

Cân bằng nằm ở `ENEMY_STATS`, `BOSS_STATS`, `levels.ts`, `heroes.ts`, `BUILDINGS`. `defensePower/threatPower` pha ngày chỉ là ước lượng.

## Mùa 1: nội dung (Prompt 4, đã xong)
| File | Vai trò |
|---|---|
| `game/levels.ts` | Bảng 30 màn (hướng hang, số đêm, tài nguyên), `waveFor`/`buildWave`, `waveScale`, `WEATHER_RULES` |
| `game/heroes.ts` | 4 tướng: chỉ số, chiêu, mở khóa theo màn đã qua, hằng số kỹ năng, `HERO_BOND` |
| `game/bosses.ts` | `BOSS_STATS` và AI riêng 6 Boss (Nanh Sắt dùng cú húc/giậm trong `nightSim`) |
| `game/night/core.ts` | Sự kiện, RNG, `makeEnemy`, `summon` (tái dùng chỗ quái chết) |
| `game/runes.ts` | 12 Thẻ Cổ Ngữ, `offerRunes(seed)`, `runeMods` |
| `game/modes.ts` | ISO week, luật tuần, thử thách ngày, `RunSpec`, đợt quái chế độ dài |
| `game/story.ts` | 12 đoạn truyện (2–3 khung), `ui/StoryArt.tsx` vẽ SVG |
| `scene/heroModels.ts`, `bossModels.ts` | Mô hình 3D |
| `scripts/bot.mjs` | Bot chơi thử (đúng ngân sách) để test và cân bằng |

- Đêm Vĩnh Hằng là **chuỗi đêm không giới hạn** (đêm → bình minh → xây), không phải một đợt quái vô tận.
- Săn Boss: đội hình dựng sẵn, vào thẳng trận, `timeLimit = 90`; hạ Boss là thắng.
- Nút chiêu `roar`/`rain` = chiêu 1/chiêu 2 của tướng đang dùng; `trap` chỉ có ở Miên Lạc.
- 5 Mảnh Nhật Thạch ứng với Chương 1, 2, 3, 5, 6 (Chương 4 không có mảnh).
- Save version 2. URL chỉ đọc thêm: `hero, boss, mode, runes, story`.
- Đổi cân bằng: chạy `npm test` (có test "người chơi đúng ngân sách thắng được").
- `BattleState` chưa lưu xuống `localStorage`: thoát giữa màn hoặc giữa Đêm Vĩnh Hằng là mất lượt (kỷ lục đêm vẫn được lưu).

## Prompt 5 — Trau chuốt (hợp đồng)
| Việc | Điểm nối sẵn có | Ràng buộc |
|---|---|---|
| Ambience Ngày/Đêm, nhạc chương | `audio/sound.ts` (WebAudio tổng hợp); đổi theo `phaseOf(tod)` và `chapter.weather` | Không tệp ngoài; tắt theo `settings.sound`; suspend khi ẩn tab |
| VFX polish | `scene/combat.ts` (`burst`, `ripple`, `beams`), `environment.ts` | Không thêm light lúc chạy; tôn trọng `reducedMotion` |
| Haptics native | `haptic()` là điểm duy nhất; thay bằng `@capacitor/haptics` | Tắt theo `settings.haptics` |
| Đại Thụ Phục Hồi (meta ngoài trận) | Tiêu `save.seeds`; thêm `SaveData.oakNodes`, tăng `SAVE_VERSION` | Buff áp qua `Mods` như Thẻ Cổ Ngữ; không bán lấy tiền thật ở v1.0 |
| Auto-scale FPS | Vòng `frame()` trong `OakcrownScene` (DPR, bóng, số hạt) | Giữ `PCFShadowMap`, một canvas |
| `?capture=1` quay 9:16 | Đã là cờ chỉ đọc + `window.oakcrownQA` | Thêm chế độ ẩn UI |

## Prompt 6 — Capacitor & CH Play
`base: './'`, build ra `dist/`. Đặt `VITE_GEO_API_URL` nếu muốn Geo-IP trong app (nếu không: múi giờ + ngôn ngữ máy). Gắn `@capacitor/device` là `nativeLanguage()` tự dùng. Cần làm: nút Back Android, URL privacy công khai, splash. `monetization/hooks.ts` là no-op cho v1.1.
