# Oakcrown: Day & Night — Kiến trúc & hợp đồng cho các Prompt sau

## Lệnh
`npm run dev` · `npm test` (lõi) · `npm run build` · `npm run icons` · `npm run shots` (QA ảnh, `ONLY=regex`, chạy từng nhóm vì cả bộ quá 10 phút; ảnh ở `/dev/shm/oakcrown-land`, xem xong xóa).

## Landscape-first (đã khóa)
Game thiết kế cho **cầm ngang hai tay**. Cỡ chuẩn: 667×375, 844×390, 932×430, 1024×768, 1280×720.
- `public/manifest.webmanifest` `orientation: landscape`; `index.html` có meta `screen-orientation`. Khi gói Capacitor: Android `sensorLandscape`, iOS chỉ `LandscapeLeft/Right`.
- `ui/RotateOverlay.tsx`: chỉ hiện khi dọc **và** rộng < 640px; đang đánh thì tạm dừng. iPad dọc (≥ 768) chơi bình thường. Bỏ qua khi `?capture=1` (quay video 9:16) hoặc `?allowPortrait=1`. `privacy.html` là trang tĩnh, không bị chặn.
- `index.css`: phần đầu là bố cục dọc; mọi bố cục ngang nằm ở khối "Landscape-first" cuối tệp.
- Ban ngày/do thám: bảng công trình trượt mép phải (`--side`). Ban đêm: cần ảo 45% bên trái, nút chiêu xếp vòng cung quanh nút Đánh ở góc phải dưới (`--arc`, `--arc2`).
- Camera đêm khi khung ngang đứng yên, thấy đủ 4 cửa hang (`nightBoard`); khung dọc vẫn bám tướng.

## Lớp
| Thư mục | Trách nhiệm | Được phụ thuộc |
|---|---|---|
| `src/game/` | Kiểu, catalog, `timeCycle` — TypeScript thuần, không DOM/Three | không gì |
| `src/storage.ts` | Save có version | `game` |
| `src/i18n/` | 12 locale (10 tải lười), dò 4 tầng | `game` (kiểu) |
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

`?qa=1` (phiên chỉ đọc) mở `window.oakcrownQA.give(gold, wood)` cho script chụp ảnh.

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
`?qa=1`: `window.oakcrownQA.runner().qaStep(giây, hành động?)` để tua và đóng băng.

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
- 5 Mảnh Nhật Thạch ứng với Chương 1, 2, 4, 5, 6 (Chương 3 không có mảnh).
- Save version 2. URL chỉ đọc thêm: `hero, boss, mode, runes, story`.
- Đổi cân bằng: chạy `npm test` (có test "người chơi đúng ngân sách thắng được").
- `BattleState` chưa lưu xuống `localStorage`: thoát giữa màn hoặc giữa Đêm Vĩnh Hằng là mất lượt (kỷ lục đêm vẫn được lưu).

## Prompt 5 — Trau chuốt (đã xong)
| File | Vai trò |
|---|---|
| `game/oakTree.ts`, `ui/OakTreeModal.tsx` | Đại Thụ Phục Hồi: 6 nhánh Lv.0–5, hoàn 100%. `oakMods()` chốt vào `BattleState.oak` lúc vào màn → `NightSetup.oak` |
| `scene/oakBloom.ts`, `castle.setOak` | Rễ vàng, hoa, đèn lồng đầu cành, đom đóm (không gắn chấm tròn lên thân) |
| `game/quality.ts` | 3 mức đồ họa và bộ đo EMA (Auto). Nằm ở `game/` vì `storage` dùng kiểu |
| `i18n/loader.ts` | Chỉ `en`, `vi` trong bundle đầu; 10 locale còn lại `import()` |
| `audio/ambience.ts`, `audio/sound.ts` | 6 cảnh âm nền tổng hợp; hai bus Nhạc / Hiệu ứng |
| `haptics.ts` | `light/medium/heavy/success/warning`; Prompt 6 gọi `setHapticsDriver` |
| `scene/vfx.ts`, `scene/combat.ts` | Tia nắng, quầng đuốc, bóng mây, phấn hoa; chớp va chạm, vệt chiêu, pháo hoa |
| `screens/CaptureOverlay.tsx` | `?capture=1` 9:16; `&scene=dusk\|boss\|hero\|sunrise`, `&chapter`, `&hero`, `&clean=1`; R / Space |

- **Mảnh Nhật Thạch** thắp ở Chương 1, 2, 4, 5, 6 (Chương 3 chỉ có bia đá bị xé trong Biên Niên Sử). `discoveredShards` suy ra hoàn toàn từ chương đã phá.
- Save **version 3**: `oakUpgrades`, `settings.{musicVolume, sfxVolume, quality, showFps}`.
- Hook QA đổi từ `?capture=1` sang **`?qa=1`** (`window.oakcrownQA`). URL chỉ đọc thêm: `oak, qa, scene, clean`.
- Cân bằng: máu Dạ Thực 3300 → 3000. Màn 30, Xích Vĩ: không nâng 2/5 seed, Đại Thụ Lv.1 4/5, Lv.2 5/5.

## Prompt 5.5 — Đại tu mỹ thuật và UI (đã xong)
| File | Vai trò |
|---|---|
| `scene/foliage.ts` | Tán low-poly vát cạnh (`facetClump`, `facetCone`), màu theo mặt. Vật liệu dùng nó phải bật `vertexColors` |
| `scene/textures.ts` | Đá phiến Voronoi cho sân (512², lặp liền mạch), đất lối mòn |
| `scene/keyart.ts` | Bìa: 4 tướng và hoa. `world.setStaging(true)` khi `view === 'entry'` (ẩn bãi đất, cửa hang, quái) |
| `ui/Icons.tsx` | Bộ icon SVG 24×24 (path). `Glyph` đổi emoji trong dữ liệu game sang icon; `drawIcon` cho canvas 3D |
| `ui/Crest.tsx`, `screens/EntryGate.tsx` | Huy hiệu và bìa; lớp `entry__sky` chia Ngày ↔ Đêm |
| `ui/StageMapModal.tsx` | 6 chương, đường mòn 5 màn, 2 chế độ dài. Sảnh chỉ còn thẻ `stage-card` mở bản đồ |

- Giới thiệu: bấm Vào Vương Quốc khi `seenStoryIds` chưa có `c1_in` → bay 1,2 s vào cổng (`fly`) → truyện `c1_in` → Sảnh. `watch-intro` xem lại.
- Sảnh mặc định `PHASE_T.morning` (0.24).
- Đèn của bìa và đèn trăng luôn nằm trong cảnh, chỉ đổi `intensity`.
- Chữ/biểu tượng mới dùng `Icon`, không dùng emoji.

## Prompt 6 — QA cuối và đóng gói (đã xong phần trong repo)
| File | Vai trò |
|---|---|
| `scripts/qa-release.mjs` (`npm run qa:release`) | tsc, test, build, bot 30 màn, dist, locale, từ cấm, chữ Việt hardcode, tài sản, smoke Chrome, rò rỉ, dọn dẹp |
| `scripts/leak.mjs` (`npm run qa:leak`) | đếm listener, timer, rAF, AudioContext, tài nguyên WebGL qua nhiều vòng chơi |
| `scripts/audit.mjs` | kiểm bố cục dùng chung với `shots.mjs` |
| `node scripts/bot.mjs` | bảng cân bằng 30 màn |
| `src/platform/native.ts` | vỏ Capacitor qua `window.Capacitor.Plugins` (không import gói; web là no-op) |
| `capacitor.config.ts`, `BUILD_STORE.md`, `store-assets/README.md` | đóng gói và tài sản store (Capacitor **8**) |

Còn lại, cần người làm:
- [ ] Chốt `appId`; thêm email liên hệ vào `public/privacy.html`; deploy lại.
- [ ] Cài Capacitor, JDK 21, `cap add android`; sửa Manifest (`sensorLandscape`, `appCategory="game"`), icon, splash (xem `BUILD_STORE.md`).
- [ ] QA máy thật Android và iOS: FPS, âm thanh, rung, tai thỏ, 30 màn.
- [ ] Nút Back Android (cần `@capacitor/app`).
- [ ] Feature graphic 1024×500 và ảnh chụp cửa hàng.

`monetization/hooks.ts` là no-op cho v1.1.

## Oakcrown V2 — Đợt 1: meta giữ chân (đã xong)
| File | Vai trò |
|---|---|
| `game/gear.ts` | 6 ô, 5 bậc, `ItemKey = "mẫu:bậc"` xếp chồng trong `bag`; **cấp gắn vào Ô** (đổi đồ không mất cấp); ghép 3→1; `computeHeroPower`; `activeInnates` |
| `game/gacha.ts` | Rương Bạc / Vàng, `RATES`, bảo hiểm 10 (Tím) và 50 (Vàng 90% / Đỏ 10%), nhận `rng` |
| `game/afk.ts` | Tích tối đa 12 h; hạt ngẫu nhiên = mốc nhận trước nên xem trước khớp lúc nhận |
| `game/loginRewards.ts`, `game/quests.ts`, `game/rewards.ts` | 7 ngày; 5 nhiệm vụ ngày + 4 tuần + Điểm Vé Mùa; `grant(save, loot)` |
| `ui/{Gear,Chest,Afk,Login7Day,Quests}Modal.tsx`, `ui/Loot.tsx` | Giao diện hai cột cho 667×375 |

- Save **version 4**: `gold, gems, chestKeys, silverKeys, upgradeDust, passPoints, gear, pity, afk, login, quests`. `crowns`/`seeds` vẫn là tiền của Đại Thụ. App ghi save một lần lúc mở để giữ mốc treo máy.
- URL chỉ đọc thêm: `gear, chest, afk, day7, quests, map` (`=1` mở thẳng hộp thoại; `afk=1` giả lập 8 h).
- Tiến độ nhiệm vụ được cộng **bên trong** hàm hành động (`upgradeGear`, `fuseGear`, `openChest`, `claimAfk`); trận đấu cộng `battle`/`win` ở `useNightController`.
- Chưa tác động vào combat: Lực Chiến và các nội tại `start_troop, gate_x2, merge_fire, rage_haste, castle_hp` (đã hiển thị trên đồ Tím trở lên). Đang chạy thật: `afk_gold`, `afk_dust`, `power_up`.

### Hợp đồng cho Đợt 2 (combat)
- **Bản đồ nhiều làn theo chương:** khai báo số làn và đường đi trong `game/levels.ts` (mỗi `ChapterDef`), `nightSim` đọc từ đó; không đặt số làn trong scene.
- **Triệu hồi & Merge 2-in-1 trong trận:** hai quân cùng loại cùng cấp → một quân cấp kế; thuần TS trong `game/night/`, độc lập với ghép 3→1 của Trang Bị.
- **Vua Cáo dẫn đoàn quân qua Cổng Nhân** `+Lính` / `x2 Đạn`: số quân đầu = gốc + số `start_troop`; mỗi `gate_x2` cộng 12% tỷ lệ xuất hiện cổng x2.
- **Tiến hóa chiêu Đỏ:** chiêu tướng đổi dạng khi vũ khí bậc `red`.
- Đầu trận chốt `activeInnates(save.gear)` và `computeHeroPower(save)` vào `NightSetup` (như `oak`): `merge_fire` (đạn nổ lửa khi ghép), `rage_haste`, `castle_hp` (+10%).

### Hợp đồng cho Đợt 3 (kiếm tiền)
- Gói Nạp Đầu, VIP (bỏ quảng cáo, x2 tốc độ), Oakcrown Pass (tiêu `passPoints`).
- Năm điểm thưởng tự nguyện đi qua `monetization.requestBonus(placement)`; đã có `open_free_silver_chest`, `afk_quick_2h`; thêm ba điểm: hồi sinh sau thua, x2 thưởng thắng màn, đổi lại thẻ Cổ Ngữ. Chỉ hiện nút khi SDK báo sẵn sàng; `npm run qa:release` đang cấm chữ quảng cáo trong mã, phải nới lúc đó.
