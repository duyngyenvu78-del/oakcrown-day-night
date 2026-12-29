// Vòng đời một đêm: bắt đầu, thắng/thua, thử lại, bố trí lại, lưu tiến trình.
import { useCallback, useEffect, useRef, useState } from 'react';
import { sfx } from '../audio/sound';
import { beginNight, reopenDay, startNightCombat, type BattleState } from '../game/daySim';
import { nightOutcome, nightStars, remainingEnemies } from '../game/night/nightSim';
import type { SaveData } from '../game/types';
import { applyVictory, type Reward } from '../storage';
import { NightRunner } from './nightRunner';
import type { DayController } from './useDayController';

export type NightPopup =
  | { kind: 'pause' }
  | { kind: 'victory'; stars: number; reward: Reward; levelNumber: number; castle: number }
  | { kind: 'defeat'; enemies: number; boss: number | null }
  | null;

interface Options {
  active: boolean;
  day: DayController;
  save: SaveData;
  update: (patch: (s: SaveData) => SaveData) => void;
}

export function useNightController({ active, day, save, update }: Options) {
  const [runner, setRunner] = useState<NightRunner | null>(null);
  const [popup, setPopup] = useState<NightPopup>(null);
  const [, setTick] = useState(0);
  const snapshot = useRef<BattleState | null>(null);
  const attempt = useRef(0);
  const latest = useRef({ day, save });
  latest.current = { day, save };

  const start = useCallback(
    (battle: BattleState) => {
      const setup = startNightCombat(battle);
      if (!setup) return;
      snapshot.current = battle;
      const next = new NightRunner(setup, battle.gold, () => latest.current.save.settings.haptics, ++attempt.current);
      next.onHud = () => setTick((n) => n + 1);
      next.onEnd = (result) => {
        const s = next.state;
        next.releaseAll();
        if (result === 'lost') {
          const boss = s.boss?.alive ? Math.max(1, Math.round((s.boss.hp / s.boss.maxHp) * 100)) : null;
          setPopup({ kind: 'defeat', enemies: remainingEnemies(s), boss });
          return;
        }
        const outcome = nightOutcome(s);
        if (battle.nightNumber < battle.totalNights) {
          setRunner(null);
          latest.current.day.resolve(beginNight(battle), outcome);
          return;
        }
        const stars = nightStars(s);
        const { reward } = applyVictory(latest.current.save, battle.levelNumber, stars);
        update((old) => applyVictory(old, battle.levelNumber, stars).save);
        setPopup({ kind: 'victory', stars, reward, levelNumber: battle.levelNumber, castle: Math.round(outcome.castleRatio * 100) });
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
