// Nhiệm vụ Ngày (YYYY-MM-DD) và Tuần (ISO week). Điểm Vé Mùa tích lại cho Đợt 3. Thuần TS.
import { dateKey, isoWeek } from './modes';
import { grant, type Loot } from './rewards';
import type { SaveData } from './types';

export type QuestEvent = 'afk' | 'chest' | 'upgrade' | 'fuse' | 'battle' | 'win';
export type QuestScope = 'daily' | 'weekly';
export const QUEST_IDS = ['d_afk', 'd_chest', 'd_upgrade', 'd_fuse', 'd_battle', 'w_chest', 'w_fuse', 'w_upgrade', 'w_win'] as const;
export type QuestId = (typeof QUEST_IDS)[number];

export interface QuestDef {
  id: QuestId;
  scope: QuestScope;
  event: QuestEvent;
  goal: number;
  reward: Loot;
}
const q = (id: QuestId, scope: QuestScope, event: QuestEvent, goal: number, reward: Loot): QuestDef => ({ id, scope, event, goal, reward });
export const QUESTS: readonly QuestDef[] = [
  q('d_afk', 'daily', 'afk', 1, { gold: 200, passPoints: 10 }),
  q('d_chest', 'daily', 'chest', 1, { gems: 20, passPoints: 10 }),
  q('d_upgrade', 'daily', 'upgrade', 1, { silverKeys: 1, passPoints: 10 }),
  q('d_fuse', 'daily', 'fuse', 1, { gold: 300, passPoints: 10 }),
  q('d_battle', 'daily', 'battle', 1, { chestKeys: 1, passPoints: 20 }),
  q('w_chest', 'weekly', 'chest', 5, { gems: 100, passPoints: 50 }),
  q('w_fuse', 'weekly', 'fuse', 3, { silverKeys: 5, passPoints: 50 }),
  q('w_upgrade', 'weekly', 'upgrade', 5, { gold: 1500, passPoints: 50 }),
  q('w_win', 'weekly', 'win', 3, { chestKeys: 3, passPoints: 80 }),
];

export interface QuestState {
  day: string;
  week: string;
  progress: Partial<Record<QuestId, number>>;
  claimed: QuestId[];
}

export const weekKey = (date: Date) => {
  const { year, week } = isoWeek(date);
  return `${year}-W${String(week).padStart(2, '0')}`;
};
export const freshQuests = (now = new Date()): QuestState => ({ day: dateKey(now), week: weekKey(now), progress: {}, claimed: [] });

export function cleanQuests(raw: unknown): QuestState {
  const src = (raw && typeof raw === 'object' ? raw : {}) as { day?: unknown; week?: unknown; progress?: unknown; claimed?: unknown };
  const out = freshQuests();
  if (typeof src.day === 'string') out.day = src.day;
  if (typeof src.week === 'string') out.week = src.week;
  const progress = (src.progress && typeof src.progress === 'object' ? src.progress : {}) as Record<string, unknown>;
  for (const def of QUESTS) {
    const v = progress[def.id];
    if (typeof v === 'number' && Number.isFinite(v) && v > 0) out.progress[def.id] = Math.min(def.goal, Math.trunc(v));
  }
  if (Array.isArray(src.claimed)) out.claimed = QUEST_IDS.filter((id) => (src.claimed as unknown[]).includes(id));
  return out;
}

/** Sang ngày / tuần mới thì xóa tiến độ của đúng phạm vi đó. */
export function rollQuests(state: QuestState, now = new Date()): QuestState {
  const day = dateKey(now);
  const week = weekKey(now);
  if (day === state.day && week === state.week) return state;
  const stale = new Set(QUESTS.filter((d) => (d.scope === 'daily' ? day !== state.day : week !== state.week)).map((d) => d.id));
  const progress = { ...state.progress };
  for (const id of stale) delete progress[id];
  return { day, week, progress, claimed: state.claimed.filter((id) => !stale.has(id)) };
}

export function trackQuest(save: SaveData, event: QuestEvent, n = 1, now = new Date()): SaveData {
  const state = rollQuests(save.quests, now);
  const progress = { ...state.progress };
  for (const def of QUESTS) if (def.event === event) progress[def.id] = Math.min(def.goal, (progress[def.id] ?? 0) + n);
  return { ...save, quests: { ...state, progress } };
}

export const questReady = (state: QuestState, def: QuestDef) => !state.claimed.includes(def.id) && (state.progress[def.id] ?? 0) >= def.goal;
export const anyQuestReady = (state: QuestState, now = new Date()) => {
  const s = rollQuests(state, now);
  return QUESTS.some((d) => questReady(s, d));
};

export function claimQuest(save: SaveData, id: QuestId, now = new Date()): { save: SaveData; loot: Loot } | null {
  const state = rollQuests(save.quests, now);
  const def = QUESTS.find((d) => d.id === id)!;
  if (!questReady(state, def)) return null;
  return { loot: def.reward, save: { ...grant(save, def.reward), quests: { ...state, claimed: [...state.claimed, id] } } };
}

export function claimAllQuests(save: SaveData, scope: QuestScope, now = new Date()): { save: SaveData; loot: Loot } | null {
  let out = save;
  const total: Loot = {};
  let any = false;
  for (const def of QUESTS) {
    if (def.scope !== scope) continue;
    const r = claimQuest(out, def.id, now);
    if (!r) continue;
    any = true;
    out = r.save;
    for (const [k, v] of Object.entries(r.loot)) {
      const key = k as 'gold';
      total[key] = (total[key] ?? 0) + (v as number);
    }
  }
  return any ? { save: out, loot: total } : null;
}
