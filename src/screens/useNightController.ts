// Vòng đời một đêm: bắt đầu, thắng/thua, thử lại, bố trí lại, lưu tiến trình.
import { useCallback, useEffect, useRef, useState } from 'react';
import { sfx } from '../audio/sound';
import { beginNight, reopenDay, startNightCombat, type BattleState } from '../game/daySim';
import { nightOutcome, nightStars, remainingEnemies } from '../game/night/nightSim';
import { trackQuest } from '../game/quests';
import type { HeroId, SaveData } from '../game/types';
import { DAILY_SECONDS, modesUnlocked } from '../game/modes';
import { applyVictory, claimDaily, recordEndless, type Reward } from '../storage';
import { NightRunner } from './nightRunner';
import type { DayController } from './useDayController';

/** Thứ vừa mở khóa nhờ trận này. */
export interface Unlocks {
  heroes: HeroId[];
  shards: SaveData['discoveredShards'];
  modes: boolean;
}

export type NightPopup =
  | { kind: 'pause' }
  | { kind: 'victory'; stars: number; reward: Reward; levelNumber: number; castle: number; unlocked: Unlocks }
  | { kind: 'defeat'; enemies: number; boss: number | null; nights: number }
  | { kind: 'daily'; score: number; reward: Reward; castle: number }
  | null;

interface Options {
  active: boolean;
  day: DayController;
  save: SaveData;
  update: (patch: (s: SaveData) => SaveData) => void;
  hero: HeroId;
}

export function useNightController({ active, day, save, update, hero }: Options) {
  const [runner, setRunner] = useState<NightRunner | null>(null);
  const [popup, setPopup] = useState<NightPopup>(null);
  const [, setTick] = useState(0);
  const snapshot = useRef<BattleState | null>(null);
  const attempt = useRef(0);
  const latest = useRef({ day, save, hero });
  latest.current = { day, save, hero };

  const start = useCallback(
    (battle: BattleState) => {
      const setup = startNightCombat(battle, latest.current.hero);
      if (!setup) return;
      snapshot.current = battle;
      const next = new NightRunner(setup, battle.gold, ++attempt.current);
      next.onHud = () => setTick((n) => n + 1);
      next.onEnd = (result) => {
        const s = next.state;
        next.releaseAll();
        const mode = battle.run?.mode ?? 'campaign';
        update((old) => trackQuest(old, 'battle'));
        if (result === 'lost') {
          const boss = s.boss?.alive ? Math.max(1, Math.round((s.boss.hp / s.boss.maxHp) * 100)) : null;
          setPopup({ kind: 'defeat', enemies: remainingEnemies(s), boss, nights: battle.nightNumber - 1 });
          return;
        }
        const outcome = nightOutcome(s);
        const castle = Math.round(outcome.castleRatio * 100);
        if (mode === 'daily') {
          const date = battle.run!.date!;
          const score = Math.max(0, Math.round((DAILY_SECONDS - s.time) * 10)) + castle;
          const { reward } = claimDaily(latest.current.save, date, score);
          update((old) => trackQuest(claimDaily(old, date, score).save, 'win'));
          setPopup({ kind: 'daily', score, reward, castle });
          return;
        }
        if (mode === 'endless') update((old) => recordEndless(old, battle.nightNumber));
        if (battle.nightNumber < battle.totalNights) {
          setRunner(null);
          latest.current.day.resolve(beginNight(battle), outcome);
          return;
        }
        const stars = nightStars(s);
        const before = latest.current.save;
        const { reward, save: after } = applyVictory(before, battle.levelNumber, stars);
        update((old) => trackQuest(applyVictory(old, battle.levelNumber, stars).save, 'win'));
        const unlocked: Unlocks = {
          heroes: after.unlockedHeroes.filter((id) => !before.unlockedHeroes.includes(id)),
          shards: after.discoveredShards.filter((id) => !before.discoveredShards.includes(id)),
          modes: modesUnlocked(after.unlockedLevel) && !modesUnlocked(before.unlockedLevel),
        };
        setPopup({ kind: 'victory', stars, reward, levelNumber: battle.levelNumber, castle, unlocked });
      };
      setPopup(null);
      setRunner(next);
      latest.current.day.replace(beginNight(battle));
      sfx.nightWind();
    },
    [update],
  );

  const battle = day.battle;
  useEffect(() => {
    if (active && battle?.phase === 'night_ready') start(battle);
  }, [active, battle, start]);

  const stop = useCallback(() => {
    setRunner(null);
    setPopup(null);
  }, []);

  const pause = useCallback(() => {
    if (!runner || runner.state.result !== 'running') return;
    runner.paused = true;
    runner.releaseAll();
    setPopup({ kind: 'pause' });
  }, [runner]);
  const resume = useCallback(() => {
    if (runner) runner.paused = false;
    setPopup(null);
  }, [runner]);

  // ẩn tab thì tạm dừng; mở hộp thoại khác thì dừng bước mô phỏng
  useEffect(() => {
    const hide = () => document.hidden && pause();
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, [pause]);

  return {
    runner,
    popup,
    pause,
    resume,
    stop,
    retry() {
      if (snapshot.current) start(snapshot.current);
    },
    rearrange() {
      const s = snapshot.current;
      stop();
      if (s) latest.current.day.replace(reopenDay(s));
    },
  };
}

export type NightController = ReturnType<typeof useNightController>;
