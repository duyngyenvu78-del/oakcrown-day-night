import type { Messages } from '../types';

const vi: Messages = {
  ui: {
    appTitle: 'Vương Quốc Rừng Sồi: Ngày & Đêm', brand: 'Vương Quốc Rừng Sồi', subtitle: 'Ngày & Đêm', tagline: 'Dựng thành dưới nắng, giữ lửa qua đêm.',
    pillDayNight: 'Ngày xây · Đêm thủ', pillOffline: 'Offline', pill3d: '60fps 3D',
    enterKingdom: 'Vào Vương Quốc', continueChapter: 'Tiếp tục · Ch.{n}', skipHint: 'Chạm để bỏ qua', privacyLink: 'Dữ liệu & Quyền riêng tư', privacyTitle: 'Dữ liệu & Quyền riêng tư',
    privacy1: 'Không tài khoản, không quảng cáo, không theo dõi.', privacy2: 'Để chọn ngôn ngữ, game chỉ đọc mã quốc gia ẩn danh. Không lưu IP, không xin quyền GPS.', privacy3: 'Tiến trình và cài đặt chỉ nằm trên thiết bị của bạn.', privacyFull: 'Xem bản đầy đủ',
    close: 'Đóng', back: 'Về thành', sound: 'Âm thanh', haptics: 'Rung phản hồi', reducedMotion: 'Giảm chuyển động', on: 'Bật', off: 'Tắt',
    language: 'Ngôn ngữ', languageAuto: 'Tự động theo vị trí', languageAutoHint: 'Không cần quyền định vị', localeSwitched: 'Đã đổi sang {lang} theo khu vực mới', undo: 'Hoàn tác',
    guide: 'Hướng dẫn', settings: 'Cài đặt', crowns: 'Vương Miện', seeds: 'Hạt Sáng', chapter: 'Chương {n}', chapterShort: 'Ch.{n}', level: 'Màn {n}',
    enterLevel: 'Vào Màn {n}', codex: 'Biên Niên Sử', heroes: 'Tướng', day: 'Ngày', dusk: 'Hoàng Hôn', night: 'Đêm', dawn: 'Rạng Đông', timeOfDay: 'Thời khắc',
    dragHint: 'Kéo ngang để xoay ngắm Cây Sồi', locked: 'Chưa mở', codexShards: 'Mảnh Nhật Thạch', codexPrologue: 'Mở đầu', codexBosses: 'Sáu Đại Địch', boss: 'Trùm',
    heroJoins: 'Gia nhập ở Chương {n}', heroChoose: 'Chọn thủ lĩnh', heroChosen: 'Đang dẫn quân', weapon: 'Vũ khí', rage: 'Nộ', synergyTitle: 'Hợp Lực Tứ Tộc',
    statHp: 'Máu', statAttack: 'Công', statSpeed: 'Tốc độ',
    cavesCount: '{n} hướng hang tấn công', nights: '{n} đêm', plot: 'Bãi đất {n}', innerRing: 'Vòng trong', outerRing: 'Vòng ngoài', tapPlot: 'Chạm một bãi đất để khảo sát công trình', buildCost: 'Giá',
    statIncome: 'Thu hoạch / ngày', statDamage: 'Sát thương', statBlock: 'Sức cản', statAura: 'Hào quang', statHold: 'Giữ chân (giây)',
    coreBuilding: 'Công trình gốc', specialBuilding: 'Công trình đặc biệt', lv1: 'Cấp 1', lv2: 'Cấp 2', lv3: 'Cấp 3 · Tiến hóa', branchA: 'Nhánh A', branchB: 'Nhánh B',
    guide1Title: 'Ban ngày dựng thành', guide1: 'Dùng Vương Miện xây công trình trên 8 bãi đất quanh Cây Sồi.', guide2Title: 'Ban đêm giữ thành', guide2: 'Sói Tro tràn ra từ các cửa hang. Đuốc và tướng là tuyến phòng thủ.', guide3Title: 'Rẽ nhánh tiến hóa', guide3: 'Đến Cấp 3, mỗi công trình chọn một trong hai hướng.', guide4Title: 'Do thám trước trận', guide4: 'Kéo thanh Ngày – Đêm để xem trước đường sói tiến vào.',
    restoring3d: 'Đang khôi phục cảnh 3D…', webglMissing: 'Thiết bị không mở được đồ họa 3D (WebGL).',
  },
  chapters: {
    oak_spring: ['Rừng Sồi Thành Cổ', 'Đom đóm', 'Nanh Sắt', 'Sói đầu đàn mang hàm sắt rèn từ cổng thành cũ.', 'Cổng Rêu', 'Lối Dâu Chín', 'Suối Sồi Già', 'Đồi Đá Cổ', 'Đêm Nanh Sắt'],
    sakura_valley: ['Thung Lũng Hoa Anh Đào', 'Mưa hoa', 'Vũ Đêm', 'Vũ công bóng tối ẩn mình giữa cơn mưa hoa.', 'Bến Hoa Rơi', 'Cầu Hồng', 'Vườn Thỏ Ngủ', 'Thác Cánh Mỏng', 'Điệu Vũ Cuối'],
    autumn_blaze: ['Rừng Thu Cháy Lá', 'Lá đỏ cuốn gió', 'Hầu Khói', 'Khỉ lửa phủ khói khiến tháp canh mất dấu.', 'Triền Lá Đỏ', 'Kho Mật Cũ', 'Rừng Khói', 'Cầu Than Hồng', 'Lửa Hầu Vương'],
    observatory_ridge: ['Thiên Văn Đài Gãy Cánh', 'Sương đỉnh núi', 'Lộc Băng', 'Hươu sừng pha lê đóng băng mọi ánh đuốc.', 'Bậc Sao Rơi', 'Vòng Đồng Gãy', 'Tháp Kính Mờ', 'Sườn Cú Canh', 'Sừng Dưới Sao'],
    frost_peak: ['Băng Đỉnh Tuyết Trắng', 'Tuyết dày', 'Hắc Nha', 'Quạ đen chúa mang theo mùa đông không dứt.', 'Đèo Gió Buốt', 'Hồ Băng Lặng', 'Hang Lông Trắng', 'Vách Đá Buốt', 'Cánh Đen Trên Tuyết'],
    eclipse_finale: ['Đêm Dài Nhất', 'Nhật thực', 'Dạ Thực', 'Kẻ nuốt mặt trời, nguồn cơn của lời nguyền tro.', 'Bóng Đầu Tiên', 'Bốn Cửa Cùng Mở', 'Vườn Không Nắng', 'Lời Thề Tứ Tộc', 'Nuốt Mặt Trời'],
  },
  heroes: {
    xich_vi: ['Xích Vĩ', 'Vua Cáo', 'Vị vua trẻ nhận vương miện lá sồi ngay đêm Nhật Thạch vỡ.', 'Kiếm Nhật Diệp', 'Trảm Dương Quang', 'Chém một vòng cung nắng, hất lùi bầy sói.', 'Cờ Sồi', 'Cắm cờ, tăng sức đánh cho đồng minh quanh mình.'],
    tram_son: ['Trầm Sơn', 'Gấu Trấn Ải', 'Người giữ đèo ít lời, chưa từng lùi nửa bước.', 'Búa Gốc Sồi', 'Địa Chấn', 'Nện đất làm choáng kẻ địch quanh mình.', 'Da Đá', 'Giảm mạnh sát thương nhận vào và khiêu khích.'],
    mien_lac: ['Miên Lạc', 'Thỏ Đặt Bẫy', 'Cô chủ xưởng dây, nhớ từng lối mòn trong rừng.', 'Nỏ Dây Leo', 'Mưa Bẫy', 'Rải bẫy lồng xuống một vùng rộng.', 'Cỏ Bốn Lá', 'Hồi máu cho đội và công trình gần đó.'],
    ngan_da: ['Ngân Dạ', 'Cú Thủ Thư', 'Người giữ Thiên Văn Đài, đọc được điềm báo trong sao.', 'Cung Ánh Trăng', 'Loạt Trăng', 'Bắn chùm tên bạc xuyên hàng địch.', 'Mắt Đêm', 'Soi lộ kẻ ẩn mình và làm chậm chúng.'],
  },
  tribes: { fox: 'Tộc Cáo', rabbit: 'Tộc Thỏ', bear: 'Tộc Gấu', owl: 'Tộc Cú', ash_wolf: 'Sói Tro' },
  synergies: {
    shield_blade: ['Khiên và Kiếm', 'Gấu đỡ đòn, Cáo phản công nhanh hơn.'],
    scout_snare: ['Mắt Trên Bẫy Dưới', 'Cú đánh dấu, bẫy Thỏ giữ lâu hơn.'],
    honey_wall: ['Tường Mật', 'Hàng rào gần bẫy được hồi phục dần.'],
    oak_alliance: ['Liên Minh Rừng Sồi', 'Đủ bốn tộc: Nhật Thạch bừng sáng, cả thành mạnh lên.'],
  },
  buildings: {
    berry_garden: ['Vườn Dâu', 'Thu Vương Miện mỗi bình minh.', 'Vườn Thủy Tinh', 'Nhà kính cho vụ mùa dồi dào nhất.', 'Luống Dược Thảo', 'Thu ít hơn nhưng hồi máu cho quân giữ thành.'],
    lumber_mill: ['Trạm Gỗ', 'Cấp gỗ và tiền công cho thành.', 'Xưởng Mộc Nhanh', 'Sản lượng cao, sửa công trình nhanh.', 'Kho Nhựa Thông', 'Đêm đến tiếp nhựa làm đuốc cháy mạnh.'],
    thorn_fence: ['Hàng Rào Gai', 'Chặn bước sói trên lối vào.', 'Thành Đá Rêu', 'Tường đá rất bền.', 'Rào Gai Độc', 'Kẻ chạm vào trúng độc.'],
    owl_tower: ['Tháp Cung Cú', 'Cú bắn tên từ trên cao.', 'Đài Đuốc Trinh Sát', 'Tầm xa, soi lộ kẻ ẩn mình.', 'Tháp Gió Liên Thanh', 'Bắn liên tiếp cực nhanh.'],
    bear_barracks: ['Trại Khiên Gấu', 'Gọi lính gấu ra giữ lối.', 'Pháo Đài Thiết Giáp', 'Lính giáp dày, trụ rất lâu.', 'Chiến Đoàn Búa Sồi', 'Đông quân hơn, đánh lan.'],
    rune_shrine: ['Miếu Cổ Ngữ', 'Hào quang cổ tăng sức công trình quanh đó.', 'Chuông Bình Minh', 'Chuông ngân làm sói choáng váng.', 'Huy Ấn Liên Minh', 'Khuếch đại hợp lực các tộc.'],
    rabbit_trap: ['Bẫy Lồng Thỏ', 'Nhốt tạm kẻ đi đầu.', 'Lưới Dây Leo', 'Trói được nhiều kẻ cùng lúc.', 'Hố Mật Ong', 'Làm chậm cả đàn trong vũng mật.'],
  },
  shards: {
    dawn: ['Mảnh Bình Minh', 'Giấu trong rễ Cây Sồi, vẫn ấm như nắng đầu ngày.'],
    noon: ['Mảnh Chính Ngọ', 'Hoa anh đào ở thung lũng nở quanh nó suốt bốn mùa.'],
    dusk: ['Mảnh Hoàng Hôn', 'Nằm trong kho mật cũ, nhuộm đỏ cả cánh rừng thu.'],
    daybreak: ['Mảnh Rạng Đông', 'Đóng băng trên đỉnh tuyết, chờ người đủ can đảm.'],
    wolf_moon: ['Mảnh Ánh Trăng Sói', 'Lời hứa cũ giữa rừng và loài sói, trước khi có tro.'],
  },
  slides: {
    sunstone: ['Trái tim Bích Lâm', 'Nhật Thạch trên cổng Cây Sồi giữ cho rừng luôn có bình minh.'],
    shatter: ['Đêm vỡ đá', 'Một bóng đen nuốt mặt trời. Đá vỡ, các mảnh văng khắp bốn phương.'],
    ash: ['Sói Tro thức giấc', 'Khói phủ lên bầy sói. Vua Cáo trẻ phải dựng lại thành trước khi trời tối.'],
  },
};

export default vi;
