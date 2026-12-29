import type { Synergies } from '../daySim';
import type { BuildingId, CaveDir, EnemyId } from '../types';
import type { SpatialGrid } from './grid';

export type EnemyKind = EnemyId | 'iron_fang';
export type EnemyState = 'walk' | 'windup' | 'charge' | 'stomp' | 'flee';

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
}

export interface Hero {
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
}

export type NightEventType =
  | 'slash' | 'hit' | 'kill' | 'bow' | 'shield' | 'snort' | 'thud' | 'bat' | 'roar' | 'rain' | 'rainTick' | 'drum' | 'dash'
  | 'heroDown' | 'heroUp' | 'steal' | 'refund' | 'trap' | 'repair' | 'interrupt' | 'stomp' | 'bell' | 'collapse' | 'won' | 'lost';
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
}
export const idleInput = (): NightInput => ({ mx: 0, mz: 0, attack: false, dash: false, roar: false, rain: false, repair: false });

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
}
