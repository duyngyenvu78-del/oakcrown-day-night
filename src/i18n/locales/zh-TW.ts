import type { Messages } from '../types';

const zhTW: Messages = {
  ui: {
    appTitle: '橡冠王國：晝與夜', brand: '橡冠王國', subtitle: '晝與夜', tagline: '白晝築城，長夜守火。',
    pillDayNight: '白天建造 · 夜晚防守', pillOffline: '離線可玩', pill3d: '60幀 3D',
    enterKingdom: '進入王國', continueChapter: '繼續 · 第{n}章', skipHint: '點擊略過', privacyLink: '資料與隱私', privacyTitle: '資料與隱私',
    privacy1: '無需帳號，沒有廣告，不做追蹤。', privacy2: '僅讀取匿名國家代碼以選擇語言。不儲存 IP，不要求 GPS 權限。', privacy3: '進度與設定只儲存在你的裝置上。', privacyFull: '查看完整說明',
    close: '關閉', back: '返回', sound: '聲音', haptics: '震動回饋', reducedMotion: '減少動態效果', on: '開', off: '關',
    language: '語言', languageAuto: '依地區自動', languageAutoHint: '無需定位權限', localeSwitched: '已依新地區切換為{lang}', undo: '復原',
    guide: '指南', settings: '設定', crowns: '王冠', seeds: '光種', chapter: '第{n}章', chapterShort: '第{n}章', level: '第{n}關',
    enterLevel: '進入第{n}關', codex: '編年史', heroes: '英雄', day: '白天', dusk: '黃昏', night: '夜晚', dawn: '黎明', timeOfDay: '時辰',
    dragHint: '左右拖曳環看巨橡', locked: '未解鎖', codexShards: '日石碎片', codexPrologue: '序章', codexBosses: '六大強敵', boss: '首領',
    heroJoins: '第{n}章加入', heroChoose: '選為統領', heroChosen: '統領中', weapon: '武器', rage: '怒氣', synergyTitle: '四族協力',
    statHp: '生命', statAttack: '攻擊', statSpeed: '速度',
    cavesCount: '{n}路洞穴來襲', nights: '{n}夜', plot: '地塊{n}', innerRing: '內環', outerRing: '外環', tapPlot: '點擊地塊查看建築', buildCost: '花費',
    statIncome: '每日收成', statDamage: '傷害', statBlock: '阻擋力', statAura: '光環', statHold: '困住（秒）',
    coreBuilding: '基礎建築', specialBuilding: '特殊建築', lv1: '1級', lv2: '2級', lv3: '3級 · 進化', branchA: '分支甲', branchB: '分支乙',
    guide1Title: '白天築城', guide1: '用王冠在巨橡周圍的8塊地上建造。', guide2Title: '夜晚守城', guide2: '灰狼從洞穴湧出，火把與英雄是防線。', guide3Title: '分支進化', guide3: '升到3級時，每座建築二選一。', guide4Title: '戰前偵察', guide4: '拖曳晝夜滑桿，看清狼群的進攻路線。',
    restoring3d: '正在復原 3D 場景…', webglMissing: '此裝置無法啟動 3D 畫面（WebGL）。',
  },
  chapters: {
    oak_spring: ['古橡王城', '螢火', '鐵牙', '頭狼戴著用舊城門鍛成的鐵顎。', '青苔城門', '熟莓小徑', '老橡溪', '古石丘', '鐵牙之夜'],
    sakura_valley: ['櫻花幽谷', '花雨', '夜舞者', '藏身花雨中的暗影舞者。', '落花渡', '緋紅橋', '睡兔花園', '薄翼瀑', '最後一舞'],
    autumn_blaze: ['燃葉秋林', '紅葉', '煙猿', '用濃煙遮蔽哨塔的火猿。', '赤葉坡', '舊蜜倉', '煙林', '餘燼橋', '猿王之火'],
    observatory_ridge: ['折翼觀星臺', '山脊薄霧', '霜鹿', '水晶鹿角能凍結一切火把。', '落星階', '斷銅環', '蒙塵鏡塔', '梟望山脊', '星下鹿角'],
    frost_peak: ['白霜雪頂', '大雪', '黑喙', '拖著無盡寒冬的鴉王。', '刺骨隘口', '靜冰湖', '白羽洞', '冰封絕壁', '雪上黑翼'],
    eclipse_finale: ['最長之夜', '日食', '噬夜獸', '吞日者，灰燼詛咒的源頭。', '第一道影', '四門齊開', '無日花園', '四族之誓', '吞日'],
  },
  heroes: {
    xich_vi: ['赤尾', '狐王', '日石碎裂那夜接過橡葉王冠的少年國王。', '日葉劍', '曜光斬', '揮出日光弧刃，擊退狼群。', '橡樹戰旗', '插下戰旗，強化周圍盟友。'],
    tram_son: ['沉山', '熊隘守', '寡言的隘口守衛，從未後退半步。', '橡根重鎚', '震地', '搥地擊暈周圍敵人。', '石膚', '大幅減傷並吸引敵人。'],
    mien_lac: ['眠珞', '兔陷阱師', '繩坊主人，記得林中每條小路。', '藤蔓弩', '陷阱雨', '在大片區域撒下籠阱。', '四葉癒合', '治療隊伍與附近建築。'],
    ngan_da: ['銀夜', '梟典藏官', '觀星臺守護者，能從星象讀出徵兆。', '月光弓', '月華連射', '銀箭貫穿整列敵人。', '夜瞳', '照出隱身之敵並使其減速。'],
  },
  tribes: { fox: '狐族', rabbit: '兔族', bear: '熊族', owl: '梟族', ash_wolf: '灰狼' },
  synergies: {
    shield_blade: ['盾與劍', '熊族扛傷，狐族反擊更快。'],
    scout_snare: ['天眼地阱', '梟族標記，兔族陷阱困得更久。'],
    honey_wall: ['蜜牆', '陷阱附近的柵欄緩慢修復。'],
    oak_alliance: ['橡林同盟', '四族齊聚：日石大亮，全城增強。'],
  },
  buildings: {
    berry_garden: ['莓果園', '每個黎明產出王冠。', '琉璃暖房', '收成最豐厚。', '藥草畦', '收成較少，但能治療守軍。'],
    lumber_mill: ['伐木站', '供應木料與工錢。', '快鋸工坊', '產量高，修繕快。', '松脂倉', '夜裡讓火把燒得更旺。'],
    thorn_fence: ['荊棘柵欄', '在小路上擋住狼群。', '苔石城牆', '極為堅固的石牆。', '毒棘籬', '觸碰者中毒。'],
    owl_tower: ['梟弓塔', '梟弓手居高射擊。', '偵察烽臺', '射程遠，照出隱敵。', '疾風連弩塔', '射速極快。'],
    bear_barracks: ['熊盾營', '派熊兵守住路口。', '鐵甲堡壘', '重甲兵久戰不倒。', '橡鎚戰團', '兵更多，橫掃攻擊。'],
    rune_shrine: ['古文祠', '古老光環強化周圍建築。', '黎明鐘', '鐘聲令狼群眩暈。', '同盟印記', '放大部族協力。'],
    rabbit_trap: ['兔籠陷阱', '暫時困住領頭之敵。', '藤網', '一次纏住多個敵人。', '蜂蜜坑', '黏蜜讓整群減速。'],
  },
  shards: {
    dawn: ['破曉碎片', '藏在巨橡根下，溫暖如初陽。'],
    noon: ['正午碎片', '谷中櫻花四季環繞著它。'],
    dusk: ['黃昏碎片', '躺在舊蜜倉裡，映紅整片秋林。'],
    daybreak: ['曙光碎片', '凍在雪頂，等待勇者。'],
    wolf_moon: ['狼月碎片', '灰燼降臨前，森林與狼的舊日之約。'],
  },
  slides: {
    sunstone: ['碧林之心', '橡門上的日石讓黎明一次次回到森林。'],
    shatter: ['碎石之夜', '黑影吞沒太陽，日石崩裂，碎片飛向四方。'],
    ash: ['灰狼甦醒', '濃煙籠罩狼群。年輕的狐王必須在天黑前重建王城。'],
  },
};

export default zhTW;
