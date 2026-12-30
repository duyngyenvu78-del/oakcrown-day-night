import type { Synergies } from '../daySim';
import type { BossStats } from '../bosses';
import type { WeatherRule } from '../levels';
import type { GameMode, RunSpec } from '../modes';
import type { Mods } from '../runes';
import type { BossId, BuildingId, CaveDir, EnemyId, HeroDef, WeatherId } from '../types';
import type { SpatialGrid } from './grid';

export type EnemyKind = EnemyId | BossId | 'crow_shade';
export type EnemyState = 'walk' | 'windup' | 'charge' | 'stomp' | 'flee' | 'blink' | 'freeze';

export interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  /** đã vào trận */
  spawnAt: number;
  dir: CaveDir;
  state: EnemyState;
  timer: number;
  cooldown: number;
  special: number;
  stun: number;
  root: number;
  slow: number;
  /** đẩy lùi */
  kx: number;
  kz: number;
  /** đích của cú húc / tâm vòng giậm */
  tx: number;
  tz: number;
  flash: number;
  revealed: boolean;
  flank: boolean;
  /** Quả Mọng đang ôm chạy */
  stolen: number;
  /** boss hở điểm yếu */
  exposed: number;
  dashHit: number;
  /** kén đen của Hắc Nha: còn kén thì giáp dày */
  cocoon: number;
  /** số lần Boss đã tung chiêu */
  casts: number;
}

export interface Structure {
  plot: number;
  id: BuildingId;
  level: 1 | 2 | 3;
  branch?: 'a' | 'b';
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  cooldown: number;
  /** điểm tác dụng trên lối mòn (bẫy, vũng nhựa) */
  zoneX: number;
  zoneZ: number;
  /** hệ số từ hợp lực & huy ấn */
  power: number;
  /** giây còn lại bị đóng băng */
  frozen: number;
}

export interface Guard {
  plot: number;
  x: number;
  z: number;
  yaw: number;
  postX: number;
  postZ: number;
  hp: number;
  maxHp: number;
  dmg: number;
  cooldown: number;
  respawn: number;
  flash: number;
  iron: boolean;
  hammer: boolean;
  /** Sói Tro đồng minh (Chương 6) */
  ally: boolean;
}

export interface Shot {
  alive: boolean;
  hostile: boolean;
  x: number;
  y: number;
  z: number;
  target: number;
  tx: number;
  ty: number;
  tz: number;
  speed: number;
  dmg: number;
  /** mũi tên của tướng (tích Nộ) */
  hero: boolean;
}

export interface Hero {
  def: HeroDef;
  /** giây còn lại được Khiên Địa Chấn giảm sát thương */
  armor: number;
  /** số bẫy khẩn cấp còn trong đêm */
  traps: number;
  x: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  /** giây còn lại đang hồi sức (0 = đang đứng) */
  down: number;
  dashTime: number;
  dashCooldown: number;
  dashX: number;
  dashZ: number;
  attackCooldown: number;
  combo: number;
  comboTimer: number;
  /** tiến trình vung kiếm, giảm dần về 0 */
  swing: number;
  rage: number;
  roarCooldown: number;
  rainCooldown: number;
  moving: boolean;
  flash: number;
  dashSerial: number;
}

export interface Rain {
  x: number;
  z: number;
  time: number;
  ticks: number;
  /** mưa tên của Xích Vĩ hoặc quả nổ của Miên Lạc */
  kind: 'arrow' | 'bomb';
}

export type NightEventType =
  | 'slash' | 'hit' | 'kill' | 'bow' | 'shield' | 'snort' | 'thud' | 'bat' | 'roar' | 'rain' | 'rainTick' | 'drum' | 'dash'
  | 'heroDown' | 'heroUp' | 'steal' | 'refund' | 'trap' | 'repair' | 'interrupt' | 'stomp' | 'bell' | 'collapse' | 'won' | 'lost'
  | 'summon' | 'mist' | 'blink' | 'freeze' | 'phase' | 'gust' | 'quake' | 'bastion' | 'herb' | 'moon' | 'wings' | 'snare' | 'cocoon' | 'shards';
export interface NightEvent {
  type: NightEventType;
  x: number;
  z: number;
  n: number;
}

export interface NightInput {
  /** hướng di chuyển trong thế giới, độ dài ≤ 1 */
  mx: number;
  mz: number;
  attack: boolean;
  dash: boolean;
  roar: boolean;
  rain: boolean;
  repair: boolean;
  trap: boolean;
}
export const idleInput = (): NightInput => ({ mx: 0, mz: 0, attack: false, dash: false, roar: false, rain: false, repair: false, trap: false });

export interface NightState {
  levelNumber: number;
  night: number;
  time: number;
  seed: number;
  enemies: Enemy[];
  structures: Structure[];
  guards: Guard[];
  shots: Shot[];
  rains: Rain[];
  hero: Hero;
  castleHp: number;
  castleMax: number;
  gold: number;
  /** tổng Quả Mọng nhặt được trong đêm */
  loot: number;
  repairCooldown: number;
  hitStop: number;
  synergies: Synergies;
  boss: Enemy | null;
  events: NightEvent[];
  result: 'running' | 'won' | 'lost';
  grid: SpatialGrid;
  mode: GameMode;
  run?: RunSpec;
  weather: WeatherId;
  rule: WeatherRule;
  mods: Mods;
  /** bảng chỉ số quái của trận (đã áp điều chỉnh chế độ) */
  stats: Record<EnemyKind, BossStats>;
  hpScale: number;
  /** Đại Thụ: tốc bắn tháp và sức tướng */
  towerRate: number;
  heroPower: number;
  dmgScale: number;
  dirs: CaveDir[];
  /** 0 = không giới hạn */
  timeLimit: number;
  /** giây còn lại: sương của Vũ Đêm, gió tạt đuốc, Thành Lũy, Cánh Bạc, lộ hình toàn bản đồ */
  mist: number;
  gust: number;
  bastion: number;
  wings: number;
  reveal: number;
  gustClock: number;
  frostTargets: number[];
  lock: { quadrant: number; windup: number; time: number } | null;
  bossPhase: number;
}
