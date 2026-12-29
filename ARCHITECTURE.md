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

## Prompt 2 — Pha Ngày: xây dựng & rẽ nhánh
- Logic mới ở `game/build.ts` (thuần): `BuildState = { plots: (Placed|null)[8]; crowns; day }`, `Placed = { id: BuildingId; level: 1|2|3; branch?: 'a'|'b'; hp }`.
- Số liệu lấy từ `BUILDINGS` (`cost`, `hp`, `stat`, `branches`). Chỉ số ô đất = chỉ số `PLOT_POSITIONS` (0–3 vòng trong, 4–7 vòng ngoài).
- Cảnh: thêm `World.setBuilding(plot, placed)` dùng `createBuilding(id)` (hiện chỉ là bóng phác; thêm biến thể Lv.2/3 A/B).
- UI: thêm nút Xây/Nâng cấp trong `PlotBlueprintSheet`.

## Prompt 3 — Pha Đêm: chiến đấu
- `game/combat/` thuần, bước cố định 1/60 s; `SpatialGrid` (ô 2 đơn vị, phủ bán kính 18) cho truy vấn va chạm/tầm đánh.
- Quái (`EnemyId`) sinh tại `CAVE_VECTORS[dir] * CAVE_DISTANCE` theo `LevelDef.caves`, đi theo lối mòn vào cổng. Vẽ bằng `InstancedMesh`.
- Vua Cáo: `createFox` đã tách nhóm; thêm điều khiển chạm và camera bám. `tod` do pha trận điều khiển.

## Prompt 4 — Nội dung
30 `LevelDef`, 6 `BossDef`, 4 `HeroDef` (`skills[].rage`), `SYNERGIES` đã có id và số nền — cân bằng tại `catalog.ts`. Thẻ Cổ Ngữ, Endless, Săn Boss ngày: module mới trong `game/`, seed theo ngày bằng `mulberry32`.

## Prompt 5 — Trau chuốt
`audio/sound.ts` (thêm nhạc nền/SFX trận), `haptic()`, hạt/VFX trong `environment.ts`, Meta Cây Sồi dùng `save.seeds`. `?capture=1` hiện mới chỉ là cờ chỉ đọc; chế độ quay (ẩn UI) làm ở đây.

## Prompt 6 — Capacitor & CH Play
`base: './'`, build ra `dist/`. Đặt `VITE_GEO_API_URL` nếu muốn Geo-IP trong app (nếu không: múi giờ + ngôn ngữ máy). Gắn `@capacitor/device` là `nativeLanguage()` tự dùng. Cần làm: nút Back Android, URL privacy công khai, splash. `monetization/hooks.ts` là no-op cho v1.1.
