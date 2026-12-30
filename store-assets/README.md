# Tài sản cửa hàng

Thông số store đổi theo thời gian: đối chiếu với Play Console và App Store Connect lúc tải lên.

## Icon và ảnh bìa

| Mục | Kích thước | Nguồn |
|---|---|---|
| Play icon | 512×512 PNG, ≤ 1 MB | `public/icons/icon-512.png` |
| App Store icon | 1024×1024 PNG, không alpha | `public/icons/icon-1024.png` |
| Play feature graphic (bắt buộc) | 1024×500, không alpha | **chưa có**, cần dựng: Cây Sồi, Vua Cáo, tên game |

## Ảnh chụp màn hình

Chụp màn **ngang** của game thật. Trong Chrome: F12 → thanh thiết bị → *Responsive*, nhập kích thước và DPR, rồi menu ⋮ → *Capture screenshot*.

| Store | Ảnh ra | Đặt trong DevTools | Số lượng |
|---|---|---|---|
| CH Play điện thoại | 1920×1080 | 960×540, DPR 2 | 2–8 (nên 6) |
| CH Play bản nhỏ (tùy chọn) | 1280×720 | 1280×720, DPR 1 | |
| CH Play tablet 7″ và 10″ | 1920×1080 | như điện thoại | mỗi loại tối đa 8 |
| App Store iPhone 6.9″ | 2868×1320 | 956×440, DPR 3 | 3–10 |
| App Store iPad 13″ | 2752×2064 | 1376×1032, DPR 2 | 3–10 |

Cảnh nên chụp:

1. Bìa: `/?lang=vi`
2. Sảnh: `/?lang=vi&chapter=1`
3. Ban ngày dựng thành: `/?lang=vi&day=1&qa=1`, trong console gõ `oakcrownQA.give(500,500)` rồi xây vài công trình
4. Ban đêm: `/?lang=vi&night=1&night=3`
5. Trùm: `/?lang=vi&boss=1`
6. Hoa Anh Đào hoặc Tuyết: `/?lang=vi&chapter=2` hoặc `chapter=5`

Bản tiếng Anh: đổi `lang=en`.

## Video / clip dọc 9:16

`/?capture=1&scene=dusk|boss|hero|sunrise&clean=1` tự chạy kịch bản 12–15 giây (`R` quay lại, `Space` dừng). Dùng cho mạng xã hội. Video xem trước trên store của game ngang phải quay **ngang**, không dùng khung này.

## Mô tả — tiếng Việt

**Tên (≤ 30):** `Oakcrown: Day & Night`

**Mô tả ngắn (≤ 80):** `Ban ngày dựng thành, ban đêm cùng Vua Cáo giữ Cây Sồi trước bầy Sói Tro.`

**Phụ đề App Store (≤ 30):** `Xây ban ngày, thủ ban đêm`

**Từ khóa App Store (≤ 100):** `thủ thành,chiến thuật,xây dựng,cáo,rừng,anh hùng,phòng thủ,ngoại tuyến,trùm,cổ tích`

**Mô tả đầy đủ:**

> Một bóng đen nuốt mặt trời, Nhật Thạch vỡ, bầy Sói Tro tràn ra từ hang sâu. Vua Cáo Xích Vĩ phải giữ Cây Sồi qua từng đêm.
>
> BAN NGÀY: dựng vườn dâu, trại gỗ, rào gai, tháp cung và trại gấu trên tám bãi đất. Chọn nhánh tiến hóa, ghép các tộc để tạo hợp lực.
>
> BAN ĐÊM: tự tay điều khiển tướng, chém, lướt, gầm và gọi mưa tên khi quái tràn vào từ bốn cửa hang.
>
> • 30 màn qua 6 vùng đất, từ rừng sồi đến đỉnh tuyết
> • 4 tướng: Cáo, Gấu, Thỏ, Cú
> • 6 Trùm với cách đánh riêng
> • Thẻ Cổ Ngữ, Đại Thụ Phục Hồi, Đêm Vĩnh Hằng và Săn Boss mỗi ngày
> • 12 ngôn ngữ, chơi ngoại tuyến, không quảng cáo, không mua trong ứng dụng

## Description — English

**Title:** `Oakcrown: Day & Night`

**Short (≤ 80):** `Build by day, then defend the Great Oak by night against the Ash Wolves.`

**Subtitle (≤ 30):** `Build by day, defend by night`

**Keywords (≤ 100):** `tower defense,strategy,base building,fox,forest,hero,offline,boss,fantasy,survival`

**Full:**

> A shadow swallows the sun, the Sunstone shatters, and the Ash Wolves pour out of their dens. The young Fox King must keep the Great Oak standing, night after night.
>
> BY DAY: raise berry gardens, lumber mills, thorn fences, owl towers and bear barracks on eight plots. Pick upgrade branches and combine the tribes for synergies.
>
> BY NIGHT: take direct control of your hero. Slash, dash, roar and call down arrows as the pack rushes in from four dens.
>
> • 30 stages across 6 lands, from the old oak forest to the frozen peak
> • 4 heroes: Fox, Bear, Rabbit, Owl
> • 6 bosses, each with its own tricks
> • Rune cards, a restorable Great Oak, Endless Night and a daily boss hunt
> • 12 languages, plays offline, no ads, no in-app purchases

Toàn bộ tên, nhân vật, hình và âm thanh là nội dung gốc của dự án; không nhắc tên game khác trong mô tả hay từ khóa.
