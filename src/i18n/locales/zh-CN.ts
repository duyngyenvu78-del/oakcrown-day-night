import type { Messages } from '../types';

const zhCN: Messages = {
  ui: {
    appTitle: '橡冠王国：昼与夜', brand: '橡冠王国', subtitle: '昼与夜', tagline: '白昼筑城，长夜守火。',
    pillDayNight: '白天建造 · 夜晚防守', pillOffline: '离线可玩', pill3d: '60帧 3D',
    enterKingdom: '进入王国', continueChapter: '继续 · 第{n}章', skipHint: '点击跳过', privacyLink: '数据与隐私', privacyTitle: '数据与隐私',
    privacy1: '无需账号，没有广告，不做追踪。', privacy2: '仅读取匿名国家代码用于选择语言。不保存 IP，不申请 GPS 权限。', privacy3: '进度和设置只保存在你的设备上。', privacyFull: '查看完整说明',
    close: '关闭', back: '返回', sound: '声音', haptics: '震动反馈', reducedMotion: '减少动态效果', on: '开', off: '关',
    language: '语言', languageAuto: '按地区自动', languageAutoHint: '无需定位权限', localeSwitched: '已按新地区切换为{lang}', undo: '撤销',
    guide: '指南', settings: '设置', crowns: '王冠', seeds: '光种', chapter: '第{n}章', chapterShort: '第{n}章', level: '第{n}关',
    enterLevel: '进入第{n}关', codex: '编年史', heroes: '英雄', day: '白天', dusk: '黄昏', night: '夜晚', dawn: '黎明', timeOfDay: '时辰',
    dragHint: '左右拖动环看巨橡', locked: '未解锁', codexShards: '日石碎片', codexPrologue: '序章', codexBosses: '六大强敌', boss: '首领',
    heroJoins: '第{n}章加入', heroChoose: '选为统领', heroChosen: '统领中', weapon: '武器', rage: '怒气', synergyTitle: '四族协力',
    statHp: '生命', statAttack: '攻击', statSpeed: '速度',
    cavesCount: '{n}路洞穴来袭', nights: '{n}夜', plot: '地块{n}', innerRing: '内环', outerRing: '外环', tapPlot: '点击地块查看建筑', buildCost: '花费',
    statIncome: '每日收成', statDamage: '伤害', statBlock: '阻挡力', statAura: '光环', statHold: '困住（秒）',
    coreBuilding: '基础建筑', specialBuilding: '特殊建筑', lv1: '1级', lv2: '2级', lv3: '3级 · 进化', branchA: '分支甲', branchB: '分支乙',
    guide1Title: '白天筑城', guide1: '用王冠在巨橡周围的8块地上建造。', guide2Title: '夜晚守城', guide2: '灰狼从洞穴涌出，火把和英雄是防线。', guide3Title: '分支进化', guide3: '升到3级时，每座建筑二选一。', guide4Title: '战前侦察', guide4: '拖动昼夜滑杆，看清狼群的进攻路线。',
    restoring3d: '正在恢复 3D 场景…', webglMissing: '此设备无法启动 3D 画面（WebGL）。',
  },
  chapters: {
    oak_spring: ['古橡王城', '萤火', '铁牙', '头狼戴着用旧城门锻成的铁颚。', '青苔城门', '熟莓小径', '老橡溪', '古石丘', '铁牙之夜'],
    sakura_valley: ['樱花幽谷', '花雨', '夜舞者', '藏身花雨中的暗影舞者。', '落花渡', '绯红桥', '睡兔花园', '薄翼瀑', '最后一舞'],
    autumn_blaze: ['燃叶秋林', '红叶', '烟猿', '用浓烟遮蔽哨塔的火猿。', '赤叶坡', '旧蜜仓', '烟林', '余烬桥', '猿王之火'],
    observatory_ridge: ['折翼观星台', '山脊薄雾', '霜鹿', '水晶鹿角能冻结一切火把。', '落星阶', '断铜环', '蒙尘镜塔', '枭望山脊', '星下鹿角'],
    frost_peak: ['白霜雪顶', '大雪', '黑喙', '拖着无尽寒冬的鸦王。', '刺骨隘口', '静冰湖', '白羽洞', '冰封绝壁', '雪上黑翼'],
    eclipse_finale: ['最长之夜', '日食', '噬夜兽', '吞日者，灰烬诅咒的源头。', '第一道影', '四门齐开', '无日花园', '四族之誓', '吞日'],
  },
  heroes: {
    xich_vi: ['赤尾', '狐王', '日石碎裂那夜接过橡叶王冠的少年国王。', '日叶剑', '曜光斩', '挥出日光弧刃，击退狼群。', '橡树战旗', '插下战旗，强化周围盟友。'],
    tram_son: ['沉山', '熊隘守', '寡言的隘口守卫，从未后退半步。', '橡根重锤', '震地', '捶地击晕周围敌人。', '石肤', '大幅减伤并吸引敌人。'],
    mien_lac: ['眠珞', '兔陷阱师', '绳坊主人，记得林中每条小路。', '藤蔓弩', '陷阱雨', '在大片区域撒下笼阱。', '四叶愈合', '治疗队伍和附近建筑。'],
    ngan_da: ['银夜', '枭典藏官', '观星台守护者，能从星象读出征兆。', '月光弓', '月华连射', '银箭贯穿整列敌人。', '夜瞳', '照出隐身之敌并使其减速。'],
  },
  tribes: { fox: '狐族', rabbit: '兔族', bear: '熊族', owl: '枭族', ash_wolf: '灰狼' },
  synergies: {
    shield_blade: ['盾与剑', '熊族扛伤，狐族反击更快。'],
    scout_snare: ['天眼地阱', '枭族标记，兔族陷阱困得更久。'],
    honey_wall: ['蜜墙', '陷阱附近的栅栏缓慢修复。'],
    oak_alliance: ['橡林同盟', '四族齐聚：日石大亮，全城增强。'],
  },
  buildings: {
    berry_garden: ['莓果园', '每个黎明产出王冠。', '琉璃暖房', '收成最丰厚。', '药草畦', '收成较少，但能治疗守军。'],
    lumber_mill: ['伐木站', '供应木料与工钱。', '快锯工坊', '产量高，修缮快。', '松脂仓', '夜里让火把烧得更旺。'],
    thorn_fence: ['荆棘栅栏', '在小路上挡住狼群。', '苔石城墙', '极为坚固的石墙。', '毒棘篱', '触碰者中毒。'],
    owl_tower: ['枭弓塔', '枭弓手居高射击。', '侦察烽台', '射程远，照出隐敌。', '疾风连弩塔', '射速极快。'],
    bear_barracks: ['熊盾营', '派熊兵守住路口。', '铁甲堡垒', '重甲兵久战不倒。', '橡锤战团', '兵更多，横扫攻击。'],
    rune_shrine: ['古文祠', '古老光环强化周围建筑。', '黎明钟', '钟声令狼群眩晕。', '同盟印记', '放大部族协力。'],
    rabbit_trap: ['兔笼陷阱', '暂时困住领头之敌。', '藤网', '一次缠住多个敌人。', '蜂蜜坑', '黏蜜让整群减速。'],
  },
  shards: {
    dawn: ['破晓碎片', '藏在巨橡根下，温暖如初阳。'],
    noon: ['正午碎片', '谷中樱花四季环绕着它。'],
    dusk: ['黄昏碎片', '躺在旧蜜仓里，映红整片秋林。'],
    daybreak: ['曙光碎片', '冻在雪顶，等待勇者。'],
    wolf_moon: ['狼月碎片', '灰烬降临前，森林与狼的旧日之约。'],
  },
  slides: {
    sunstone: ['碧林之心', '橡门上的日石让黎明一次次回到森林。'],
    shatter: ['碎石之夜', '黑影吞没太阳，日石崩裂，碎片飞向四方。'],
    ash: ['灰狼苏醒', '浓烟笼罩狼群。年轻的狐王必须在天黑前重建王城。'],
  },
};

export default zhCN;
