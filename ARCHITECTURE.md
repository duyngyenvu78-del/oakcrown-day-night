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

## Prompt 3 — Pha Đêm: chiến đấu
Điểm nối: `startNightCombat(state: BattleState): NightSetup | null` (chỉ khác `null` khi `phase === 'night_ready'`), trả `{ levelNumber, night, plots (bản sao), synergies, wave }`.
- Thêm `'night'` vào `Phase`, chèn giữa `night_ready` và `runDawnHarvest`. Nút "Sang Bình Minh" trong `NightReadyCard` hiện đóng vai trận đánh; thay thẻ này bằng combat.
- Sau trận: ghi `hp` còn lại vào `plots`, gọi `runDawnHarvest`; sửa bằng `repairPlot` (đã có, chưa có nút).
- `game/combat/` thuần, bước cố định 1/60 s; `SpatialGrid` ô 2 đơn vị, bán kính 18.
- Quái (`ENEMIES[id]`: `power, flying, charger`) sinh tại `CAVE_VECTORS[dir] * CAVE_DISTANCE` theo `wave.groups` và `wave.boss`. `computeSynergies().defense[i]` là hệ số cộng cho bãi `i`.
- `defensePower/threatPower` hiện là ước lượng để hiển thị, chưa phải cân bằng combat.
- Vua Cáo: `createFox` đã tách nhóm, `World.faceFox` đang dùng cho pha ngày.

## Prompt 4 — Nội dung
30 `LevelDef`, 6 `BossDef`, 4 `HeroDef` (`skills[].rage`), `SYNERGIES` đã có id và số nền — cân bằng tại `catalog.ts`. Thẻ Cổ Ngữ, Endless, Săn Boss ngày: module mới trong `game/`, seed theo ngày bằng `mulberry32`.

## Prompt 5 — Trau chuốt
`audio/sound.ts` (thêm nhạc nền/SFX trận), `haptic()`, hạt/VFX trong `environment.ts`, Meta Cây Sồi dùng `save.seeds`. `?capture=1` hiện mới chỉ là cờ chỉ đọc; chế độ quay (ẩn UI) làm ở đây.

## Prompt 6 — Capacitor & CH Play
`base: './'`, build ra `dist/`. Đặt `VITE_GEO_API_URL` nếu muốn Geo-IP trong app (nếu không: múi giờ + ngôn ngữ máy). Gắn `@capacitor/device` là `nativeLanguage()` tự dùng. Cần làm: nút Back Android, URL privacy công khai, splash. `monetization/hooks.ts` là no-op cho v1.1.
