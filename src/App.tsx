import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { installAudioUnlock, haptic, setSoundEnabled, sfx } from './audio/sound';
import { chapterByNumber, CHAPTERS, levelByOrdinal, LEVELS, LEVELS_PER_CHAPTER, levelOrdinal } from './game/catalog';
import { clamp01, phaseOf, PHASE_T } from './game/timeCycle';
import type { BuildingId, LanguageMode, SaveData } from './game/types';
import { I18nProvider } from './i18n';
import type { Locale } from './i18n/types';
import { createBattle } from './game/daySim';
import { demoBattle } from './game/night/demo';
import { BIOMES } from './scene/biomes';
import { OakcrownScene, type SceneView } from './scene/OakcrownScene';
import { DayPhaseScreen } from './screens/DayPhaseScreen';
import { EntryGate } from './screens/EntryGate';
import { LobbyScreen } from './screens/LobbyScreen';
import { StagePreviewOverlay } from './screens/StagePreviewOverlay';
import { NightHud } from './screens/NightHud';
import { useDayController } from './screens/useDayController';
import { useNightController } from './screens/useNightController';
import { loadSave, writeSave } from './storage';
import { CodexModal } from './ui/CodexModal';
import { GuideModal } from './ui/GuideModal';
import { HeroModal } from './ui/HeroModal';
import { LanguageModal } from './ui/LanguageModal';
import { LocaleToast } from './ui/LocaleToast';
import { PrivacyModal } from './ui/PrivacyModal';
import { SettingsModal } from './ui/SettingsModal';
import { StoryIntroModal } from './ui/StoryIntroModal';

export type ModalId = 'codex' | 'hero' | 'settings' | 'language' | 'guide' | 'privacy';

function readParams() {
  const q = new URLSearchParams(location.search);
  const chapter = Number(q.get('chapter'));
  const tod = q.get('tod');
  return {
    chapter: Number.isInteger(chapter) && chapter >= 1 && chapter <= CHAPTERS.length ? chapter : null,
    tod: tod !== null && tod !== '' && Number.isFinite(Number(tod)) ? clamp01(Number(tod)) : null,
    preview: q.get('preview') === '1',
    day: q.get('day') === '1',
    // ?night=1 mở thẳng trận đánh; ?night=1&night=3 là đêm 3; cùng ?day=1 thì night chỉ là số đêm
    night: Number(q.getAll('night').at(-1)) || 1,
    combat: q.has('night') && q.get('day') !== '1',
    level: Number(q.get('level')) || null,
    capture: q.get('capture') === '1',
  };
}

export function App() {
  const [params] = useState(readParams);
  const [save, setSave] = useState<SaveData>(() => loadSave());
  const current = levelByOrdinal(save.unlockedLevel);
  const [view, setView] = useState<SceneView>(params.day || params.combat ? 'day' : params.preview ? 'stage' : params.chapter ? 'lobby' : 'entry');
  const [levelNo, setLevelNo] = useState(() => {
    if (params.level) {
      // ?level=5 (trong chương đang chọn)
      const base = params.chapter ? (params.chapter - 1) * LEVELS_PER_CHAPTER : 0;
      return Math.min(LEVELS.length, Math.max(1, base + Math.trunc(params.level)));
    }
    if (!params.chapter || params.chapter === current.chapter) return levelOrdinal(current);
    return (params.chapter - 1) * LEVELS_PER_CHAPTER + 1;
  });
  const [tod, setTod] = useState<number>(params.tod ?? (params.preview ? PHASE_T.day : PHASE_T.night));
  const [modal, setModal] = useState<ModalId | null>(null);
  const [plot, setPlot] = useState<number | null>(null);
  const [building, setBuilding] = useState<BuildingId>('berry_garden');
  const [focusEl, setFocusEl] = useState<HTMLElement | null>(null);

  const level = levelByOrdinal(Math.min(levelNo, LEVELS.length));
  const chapter = chapterByNumber(level.chapter);

  const update = useCallback((patch: (s: SaveData) => SaveData) => {
    setSave((s) => {
      const next = patch(s);
      writeSave(next, location.search);
      return next;
    });
  }, []);
  const [storyClosed, setStoryClosed] = useState(false);
  const storyRef = useRef(false);
  const day = useDayController({
    active: view === 'day',
    paused: modal !== null || storyRef.current,
    initial: () => (params.combat ? demoBattle(levelNo, params.night) : params.day ? createBattle(levelNo, params.night) : null),
    save,
    update,
  });
  const night = useNightController({ active: view === 'day', day, save, update });
  const fighting = view === 'day' && !!night.runner && (day.battle?.phase === 'night' || day.battle?.phase === 'night_ready');
  const nightRef = useRef(night);
  nightRef.current = night;
  // chỉ cho phiên QA chỉ-đọc (?capture=1): nạp thêm tài nguyên để chụp đủ cấp
  useEffect(() => {
    if (params.capture) (window as unknown as { oakcrownQA?: unknown }).oakcrownQA = { give: day.grant, runner: () => nightRef.current.runner };
  });
  const onPreference = useCallback(
    (languageMode: LanguageMode, manualLocale?: Locale) =>
      update((s) => ({ ...s, languageMode, manualLocale: manualLocale ?? s.manualLocale })),
    [update],
  );

  useEffect(() => installAudioUnlock(), []);
  useEffect(() => setSoundEnabled(save.settings.sound), [save.settings.sound]);
  // mở hộp thoại giữa trận thì tạm dừng
  useEffect(() => {
    if (modal && night.runner) night.runner.paused = true;
    else if (night.runner && !night.popup) night.runner.paused = false;
  }, [modal, night.runner, night.popup]);
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = e.target as Element;
      // nút kỹ năng trong trận đã có âm riêng
      if (!el.closest?.('button') || el.closest('.nighthud__pad')) return;
      sfx.woodClick();
      haptic(save.settings.haptics);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [save.settings.haptics]);

  const phase = phaseOf(view === 'day' ? day.tod : tod);
  useEffect(() => {
    const b = BIOMES[chapter.biome];
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', phase === 'night' ? b.themeNight : b.themeDay);
  }, [chapter.biome, phase]);

  const changeTod = useCallback((next: number) => {
    setTod((prev) => {
      const a = phaseOf(prev);
      const b = phaseOf(next);
      if (a !== b && b === 'night') sfx.nightWind();
      if (a !== b && (b === 'day' || b === 'dawn')) sfx.morningBirds();
      return next;
    });
  }, []);

  const go = useCallback((next: SceneView) => {
    sfx.swoosh();
    setPlot(null);
    setModal(null);
    setView(next);
  }, []);

  const dayRef = useRef(day);
  dayRef.current = day;
  const viewRef = useRef(view);
  viewRef.current = view;
  const onPlot = useCallback((i: number) => {
    if (viewRef.current === 'day') return dayRef.current.select(i);
    sfx.plotBell();
    setPlot(i);
  }, []);

  const sceneTod = view === 'day' ? day.tod : tod;
  const activeCaves = useMemo(() => level.caves, [level]);
  const story = view === 'day' && !params.combat && day.battle?.levelNumber === 1 && !storyClosed && !save.seenStoryChapters?.includes(1);
  storyRef.current = story;
  const close = () => setModal(null);
  const reducedMotion = save.settings.reducedMotion;

  return (
    <I18nProvider mode={save.languageMode} manualLocale={save.manualLocale} onPreference={onPreference}>
      <OakcrownScene
        view={fighting ? 'night' : view}
        night={fighting ? night.runner : null}
        biome={chapter.biome}
        tod={sceneTod}
        day={view === 'day' ? day.visual : null}
        lookDir={view === 'day' ? day.look : null}
        onLayout={day.setLayout}
        reducedMotion={reducedMotion}
        activeCaves={activeCaves}
        selectedPlot={view === 'stage' ? plot : null}
        blueprint={building}
        focusEl={focusEl}
        onPlot={onPlot}
      />
      <main className={`ui ui--${fighting ? 'night' : view}${reducedMotion ? ' ui--still' : ''}`}>
        {view === 'entry' && (
          <EntryGate
            focusRef={setFocusEl}
            continueChapter={save.unlockedLevel > 1 ? current.chapter : null}
            sound={save.settings.sound}
            onSound={() => update((s) => ({ ...s, settings: { ...s.settings, sound: !s.settings.sound } }))}
            onEnter={() => {
              sfx.openBell();
              go('lobby');
            }}
            onModal={setModal}
          />
        )}
        {view === 'lobby' && (
          <LobbyScreen
            focusRef={setFocusEl}
            save={save}
            level={level}
            tod={tod}
            onTod={changeTod}
            onLevel={setLevelNo}
            onPlay={(no) => {
              night.stop();
              setLevelNo(no);
              sfx.openBell();
              day.start(no);
              setStoryClosed(false);
              go('day');
            }}
            onModal={setModal}
          />
        )}
        {view === 'day' && day.battle && !fighting && day.battle.phase !== 'night_ready' && (
          <DayPhaseScreen focusRef={setFocusEl} day={day} onBack={() => go('lobby')} onModal={setModal} />
        )}
        {fighting && (
          <NightHud
            night={night}
            battle={day.battle!}
            onModal={setModal}
            onLobby={() => {
              night.stop();
              go('lobby');
            }}
            onNextLevel={(no) => {
              night.stop();
              setLevelNo(no);
              day.start(no);
              setStoryClosed(false);
            }}
          />
        )}
        {view === 'stage' && (
          <StagePreviewOverlay
            focusRef={setFocusEl}
            level={level}
            tod={tod}
            onTod={changeTod}
            plot={plot}
            building={building}
            onBuilding={setBuilding}
            onClosePlot={() => setPlot(null)}
            onBack={() => go('lobby')}
          />
        )}
      </main>
      {modal === 'codex' && <CodexModal unlockedChapter={current.chapter} onClose={close} />}
      {modal === 'hero' && (
        <HeroModal
          unlockedChapter={current.chapter}
          selected={save.selectedHero}
          onSelect={(selectedHero) => update((s) => ({ ...s, selectedHero }))}
          onClose={close}
        />
      )}
      {modal === 'settings' && (
        <SettingsModal
          settings={save.settings}
          onChange={(settings) => update((s) => ({ ...s, settings }))}
          onModal={setModal}
          onClose={close}
        />
      )}
      {modal === 'language' && <LanguageModal onClose={close} />}
      {modal === 'guide' && <GuideModal onClose={close} />}
      {modal === 'privacy' && <PrivacyModal onClose={close} />}
      {story && (
        <StoryIntroModal
          onDone={() => {
            setStoryClosed(true);
            update((s) => ({ ...s, seenStoryChapters: [...new Set([...(s.seenStoryChapters ?? []), 1])] }));
          }}
        />
      )}
      <LocaleToast />
    </I18nProvider>
  );
}
