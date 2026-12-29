// 4 Tướng playable: chỉ số, chiêu nộ, nội tại, điều kiện mở khóa. Thuần dữ liệu.
import type { HeroDef, HeroId } from './types';

export const HEROES: readonly HeroDef[] = [
  {
    id: 'xich_vi', tribe: 'fox', unlockLevel: 0, hp: 420, attack: 36, speed: 5.4, avatar: '🦊',
    reach: 2.1, rate: 0.38, flies: false, blocksCharge: false,
    skills: [{ id: 'stun_roar', icon: '🦊', rage: 40, cooldown: 14 }, { id: 'arrow_rain', icon: '🏹', rage: 60, cooldown: 20 }],
  },
  {
    id: 'tram_son', tribe: 'bear', unlockLevel: 10, hp: 840, attack: 46, speed: 3.9, avatar: '🐻',
    reach: 2.4, rate: 0.55, flies: false, blocksCharge: true,
    skills: [{ id: 'quake_shield', icon: '💥', rage: 50, cooldown: 16 }, { id: 'bastion', icon: '🏰', rage: 70, cooldown: 24 }],
  },
  {
    id: 'mien_lac', tribe: 'rabbit', unlockLevel: 15, hp: 340, attack: 30, speed: 6.4, avatar: '🐰',
    reach: 2.1, rate: 0.34, flies: false, blocksCharge: false,
    skills: [{ id: 'berry_bombs', icon: '🍒', rage: 45, cooldown: 17 }, { id: 'herb_scent', icon: '🌿', rage: 60, cooldown: 22 }],
  },
  {
    id: 'ngan_da', tribe: 'owl', unlockLevel: 25, hp: 360, attack: 40, speed: 5, avatar: '🦉',
    reach: 6.5, rate: 0.6, flies: true, blocksCharge: false,
    skills: [{ id: 'moon_judgement', icon: '🌕', rage: 55, cooldown: 18 }, { id: 'silver_wings', icon: '🪽', rage: 70, cooldown: 24 }],
  },
];
export const HERO_IDS: readonly HeroId[] = HEROES.map((h) => h.id);
export const HERO_COLORS: Record<HeroId, string> = { xich_vi: '#e4611f', tram_son: '#8a5a37', mien_lac: '#e59bb0', ngan_da: '#7d8fc4' };
export const heroDef = (id: HeroId): HeroDef => HEROES.find((h) => h.id === id) ?? HEROES[0]!;
/** `unlockedLevel` là màn đang được phép chơi: phải qua màn `unlockLevel` mới có tướng. */
export const heroUnlocked = (id: HeroId, unlockedLevel: number): boolean => unlockedLevel > heroDef(id).unlockLevel;

/** Công trình cùng tộc với tướng ra trận mạnh thêm. */
export const HERO_BOND = 0.1;
export const QUAKE = { radius: 5.2, stun: 1.8, bossStun: 1.2, dmg: 34, guardHeal: 0.4, armorTime: 5 } as const;
export const BASTION = { time: 6, reduce: 0.35 } as const;
export const BOMBS = { radius: 3.8, ticks: 4, duration: 0.9, dmg: 24, gold: 1 } as const;
export const HERB = { structure: 0.3, castle: 0.07 } as const;
export const MOON = { radius: 9, expose: 5, airStun: 2.6, reveal: 7 } as const;
export const WINGS = { time: 7, cooldown: 0.5 } as const;
export const EMERGENCY_TRAP = { radius: 2.6, hold: 3, targets: 6 } as const;
