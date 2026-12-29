# Oakcrown: Day & Night — Kiến trúc & hợp đồng cho các Prompt sau

## Lệnh
`npm run dev` · `npm test` (lõi) · `npm run build` · `npm run icons` · `npm run shots` (QA ảnh, `ONLY=regex`; ảnh ở `/dev/shm/oakcrown-p1`, xem xong xóa).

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
- `view` cảnh: `entry | lobby | stage`. UI chừa `.stage-area`; camera tự đóng khung theo vùng đó.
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

Cân bằng nằm ở `ENEMY_STATS`, `waveScale`, `ROAR/RAIN/REPAIR`, `BUILDINGS`. `defensePower/threatPower` pha ngày chỉ là ước lượng.

## Prompt 4 — Nội dung
- **6 chương × 30 màn:** đợt quái sinh từ `waveFor(level, night)`; chỉnh `LevelDef` trong `catalog.ts`. `ENEMY_STATS` + `PACK_GAP` cho loài mới.
- **5 Boss còn lại** (`night_dancer, smoke_monkey, frost_stag, black_crow, eclipse_beast`): hiện đều dùng tạm khung `iron_fang` (máu nhân theo `BOSSES`). Thêm `EnemyKind`, nhánh AI trong `updateEnemy`, mô hình trong `combat.ts`. `interrupt()` là điểm ngắt chiêu chung.
- **3 Tướng** *Trầm Sơn / Miên Lạc / Ngân Dạ*: `createNight` đang dùng cứng `HEROES[0]`; cho nhận `heroId` (từ `save.selectedHero`), tách `swing/castRoar/castRain` thành bảng kỹ năng theo tướng, `createFox` → `createHero(id)`.
- **Thẻ Cổ Ngữ Ánh Trăng:** hệ số chọn giữa các đêm, truyền vào `createNight` qua `NightSetup`.
- **Đêm Vĩnh Hằng:** sinh `Wave` vô hạn (bỏ điều kiện thắng khi hết hàng đợi). **Săn Boss Trăng Máu:** seed theo ngày qua `createNight(…, seed)`.
- Chưa lưu `BattleState` giữa các phiên: nên thêm trước khi có chế độ dài.

## Prompt 5 — Trau chuốt
`audio/sound.ts` (thêm nhạc nền/SFX trận), `haptic()`, hạt/VFX trong `environment.ts`, Meta Cây Sồi dùng `save.seeds`. `?capture=1` hiện mới chỉ là cờ chỉ đọc; chế độ quay (ẩn UI) làm ở đây.

## Prompt 6 — Capacitor & CH Play
`base: './'`, build ra `dist/`. Đặt `VITE_GEO_API_URL` nếu muốn Geo-IP trong app (nếu không: múi giờ + ngôn ngữ máy). Gắn `@capacitor/device` là `nativeLanguage()` tự dùng. Cần làm: nút Back Android, URL privacy công khai, splash. `monetization/hooks.ts` là no-op cho v1.1.
