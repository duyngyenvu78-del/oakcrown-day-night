// Cầu nối giữa daySim (thuần) với React, âm thanh và cảnh 3D.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { sfx } from '../audio/sound';
import { haptics } from '../haptics';
import { oakMods } from '../game/oakTree';
import { ENEMIES } from '../game/catalog';
import * as sim from '../game/daySim';
import type { BuildingId, CaveDir, RuneId, SaveData } from '../game/types';
import type { DayVisual } from '../scene/dayLayer';

const DUSK_SECONDS = 7;
const DAWN_SECONDS = 2.4;
export type Panel = 'radar' | 'synergy' | null;

interface Options {
  active: boolean;
  paused: boolean;
  initial: () => sim.BattleState | null;
  save: SaveData;
  update: (patch: (s: SaveData) => SaveData) => void;
}

export function useDayController({ active, paused, initial, save, update }: Options) {
  const [battle, setBattle] = useState<sim.BattleState | null>(initial);
  const [selected, setSelected] = useState<number | null>(null);
  const [pick, setPick] = useState<BuildingId>('berry_garden');
  const [panel, setPanel] = useState<Panel>(null);
  const [dusk, setDusk] = useState(0);
  const [shortage, setShortage] = useState<{ what: 'gold' | 'wood'; seq: number } | null>(null);
  const [harvest, setHarvest] = useState<DayVisual['harvest']>({ seq: 0, events: [] });
  const [bonus, setBonus] = useState(0);
  const [look, setLook] = useState<{ dir: CaveDir; seq: number } | null>(null);
  const [layout, setLayout] = useState<{ x: number; y: number }[]>([]);
  const battleRef = useRef(battle);
  battleRef.current = battle;

  const oakRef = useRef(save.oakUpgrades);
  oakRef.current = save.oakUpgrades;
  const clearUi = () => {
    setSelected(null);
    setPanel(null);
  };

  const apply = (result: sim.Result, sound: () => void): boolean => {
    if (result.ok) {
      setBattle(result.state);
      sound();
      haptics.light();
      return true;
    }
    if (result.error === 'gold' || result.error === 'wood') setShortage((s) => ({ what: result.error as 'gold' | 'wood', seq: (s?.seq ?? 0) + 1 }));
    sfx.error();
    haptics.warning();
    return false;
  };

  const start = useCallback((levelNumber: number) => {
    setBattle(sim.createBattle(levelNumber, 1, oakMods(oakRef.current)));
    setSelected(null);
    setPanel(null);
    setDusk(0);
    setShortage(null);
    setHarvest((h) => ({ seq: h.seq, events: [] }));
  }, []);

  const phase = battle?.phase;
  const choosing = !!battle?.runeOffer;

  // đồng hồ mềm của ban ngày (chỉ ảnh hưởng thưởng Dũng Khí)
  useEffect(() => {
    if (!active || paused || phase !== 'day') return;
    const timer = setInterval(() => {
      if (!document.hidden) setBattle((b) => b && sim.tickDay(b, 0.25));
    }, 250);
    return () => clearInterval(timer);
  }, [active, paused, phase]);

  useEffect(() => {
    if (!active || phase !== 'dusk') return;
    const from = performance.now();
    const timer = setInterval(() => {
      const f = Math.min(1, (performance.now() - from) / 1000 / DUSK_SECONDS);
      setDusk(f);
      if (f >= 1) setBattle((b) => b && sim.finishDusk(b));
    }, 100);
    return () => clearInterval(timer);
  }, [active, phase]);

  useEffect(() => {
    if (!active || phase !== 'dawn' || choosing) return;
    const timer = setTimeout(() => setBattle((b) => b && sim.startDay(b)), DAWN_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [active, phase, choosing]);

  const wave = useMemo(
    () => (battle ? sim.getWavePreview(battle) : null),
    // chỉ tính lại khi thế trận đổi, không theo từng nhịp đồng hồ
    [battle?.plots, battle?.nightNumber, battle?.levelNumber, battle?.run],
  );
  const synergies = useMemo(() => (battle ? sim.computeSynergies(battle.plots) : null), [battle?.plots]);

  const alerts = useMemo(() => {
    const out: DayVisual['alerts'] = {};
    if (!wave) return out;
    if (wave.boss) out[wave.boss.dir] = ['👑'];
    for (const g of wave.groups) {
      const icons = (out[g.dir] ??= []);
      const icon = ENEMIES[g.enemy].icon;
      if (!icons.includes(icon) && icons.length < 4) icons.push(icon);
    }
    return out;
  }, [wave]);

  /* ---------- hướng dẫn 3 bước ở Màn 1 ---------- */
  let step: 1 | 2 | 3 | null = null;
  if (battle && !save.dayTutorialDone && battle.levelNumber === 1 && battle.nightNumber === 1 && battle.phase === 'day') {
    const hasGarden = battle.plots.some((p, i) => i < 4 && p?.id === 'berry_garden');
    const hasGuard = battle.plots.some((p, i) => i >= 4 && (p?.id === 'owl_tower' || p?.id === 'thorn_fence'));
    step = !hasGarden ? 1 : !hasGuard ? 2 : 3;
  }
  const hintPlot = step === 1 ? 0 : step === 2 ? 7 : null;
  const finishTutorial = () => update((s) => ({ ...s, dayTutorialDone: true }));

  const placed = selected === null ? null : (battle?.plots[selected] ?? null);
  const target = placed?.id ?? (selected === null ? null : pick);
  const visual = useMemo<DayVisual | null>(
    () =>
      battle && {
        plots: battle.plots,
        selected,
        ghost: selected !== null && !battle.plots[selected] && sim.isUnlocked(pick, battle.chapterIndex) ? pick : null,
        buffed: selected !== null && target !== null && sim.ringBuff(target, selected) > 0,
        links: synergies?.links ?? [],
        alerts,
        night: phase === 'night',
        hint: hintPlot,
        harvest,
        dusk: phase === 'dusk' || phase === 'night_ready',
      },
    [battle?.plots, selected, pick, synergies, alerts, hintPlot, harvest, phase],
  );

  const tod = !battle
    ? 0.3
    : battle.phase === 'dawn'
      ? 1
      : battle.phase === 'day'
        ? 0.24 + 0.18 * (battle.dayElapsed / battle.daySoftDuration)
        : battle.phase === 'dusk'
          ? 0.44 + 0.25 * dusk
          : 0.73;

  return {
    battle,
    wave,
    synergies,
    visual,
    tod,
    selected,
    pick,
    panel,
    step,
    shortage,
    look,
    layout,
    setLayout,
    start,
    /** vào một thế trận dựng sẵn (chế độ dài) */
    load(next: sim.BattleState) {
      setBattle(next);
      setSelected(null);
      setPanel(null);
      setDusk(0);
      setHarvest((h) => ({ seq: h.seq, events: [] }));
    },
    chooseRune(id: RuneId) {
      sfx.upgrade();
      setBattle((b) => b && sim.chooseRune(b, id));
    },
    rerollRunes() {
      sfx.swoosh();
      setBattle((b) => b && sim.rerollRunes(b));
    },
    finishTutorial,
    replace(next: sim.BattleState) {
      setBattle(next);
      setSelected(null);
      setPanel(null);
    },
    resolve(night: sim.BattleState, outcome: sim.NightOutcome) {
      const next = sim.resolveNight(night, outcome);
      setBattle(next);
      setHarvest((h) => ({ seq: h.seq + 1, events: next.harvestEvents }));
      setBonus(sim.dawnBonus(night, outcome));
      sfx.coins();
      sfx.morningBirds();
    },
    bonus,
    repair() {
      if (battle && selected !== null) apply(sim.repairPlot(battle, selected), sfx.stake);
    },
    grant(gold: number, wood: number) {
      setBattle((b) => b && { ...b, gold: b.gold + gold, wood: b.wood + wood });
    },
    select(plot: number) {
      const b = battleRef.current;
      if (!b || (b.phase !== 'day' && b.phase !== 'dawn')) return;
      sfx.plotBell();
      setPanel(null);
      setSelected(plot);
      if (!b.plots[plot]) setPick(plot < 4 ? 'berry_garden' : 'owl_tower');
    },
    setPick,
    closeSheet: clearUi,
    openPanel(next: Panel) {
      setSelected(null);
      setPanel((p) => (p === next ? null : next));
    },
    lookAt(dir: CaveDir) {
      sfx.swoosh();
      setLook((l) => ({ dir, seq: (l?.seq ?? 0) + 1 }));
    },
    build() {
      if (battle && selected !== null && apply(sim.buildOnPlot(battle, selected, pick), sfx.stake)) setSelected(null);
    },
    upgrade(branch?: 'a' | 'b') {
      if (battle && selected !== null) apply(sim.upgradePlot(battle, selected, branch), sfx.upgrade);
    },
    demolish() {
      if (battle && selected !== null && apply(sim.demolishPlot(battle, selected), sfx.undo)) setSelected(null);
    },
    undo() {
      if (battle && apply(sim.undoLastBuild(battle), sfx.undo)) clearUi();
    },
    callNight() {
      if (!battle) return;
      clearUi();
      setDusk(0);
      sfx.horn();
      haptics.heavy();
      setBattle(sim.callNightEarly(battle));
      if (step !== null) finishTutorial();
    },
    skipDusk() {
      setDusk(1);
      setBattle((b) => b && sim.finishDusk(b));
    },
    reopen() {
      setBattle((b) => b && sim.reopenDay(b));
    },
  };
}

export type DayController = ReturnType<typeof useDayController>;
