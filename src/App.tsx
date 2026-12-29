import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { installAudioUnlock, haptic, setSoundEnabled, sfx } from './audio/sound';
import { chapterByNumber, CHAPTERS, levelByOrdinal, LEVELS, LEVELS_PER_CHAPTER, levelOrdinal } from './game/catalog';
import { clamp01, phaseOf, PHASE_T } from './game/timeCycle';
import type { BuildingId, LanguageMode, SaveData } from './game/types';
import { I18nProvider } from './i18n';
import type { Locale } from './i18n/types';
import { createBattle } from './game/daySim';
import { BIOMES } from './scene/biomes';
import { OakcrownScene, type SceneView } from './scene/OakcrownScene';
import { DayPhaseScreen } from './screens/DayPhaseScreen';
import { EntryGate } from './screens/EntryGate';
import { LobbyScreen } from './screens/LobbyScreen';
import { StagePreviewOverlay } from './screens/StagePreviewOverlay';
import { useDayController } from './screens/useDayController';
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
    night: Number(q.get('night')) || 1,
    capture: q.get('capture') === '1',
  };
}

export function App() {
  const [params] = useState(readParams);
  const [save, setSave] = useState<SaveData>(() => loadSave());
  const current = levelByOrdinal(save.unlockedLevel);
  const [view, setView] = useState<SceneView>(params.day ? 'day' : params.preview ? 'stage' : params.chapter ? 'lobby' : 'entry');
  const [levelNo, setLevelNo] = useState(() => {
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
    initial: () => (params.day ? createBattle(levelNo, params.night) : null),
    save,
    update,
  });
  // chỉ cho phiên QA chỉ-đọc (?capture=1): nạp thêm tài nguyên để chụp đủ cấp
  useEffect(() => {
    if (params.capture) (window as unknown as { oakcrownQA?: unknown }).oakcrownQA = { give: day.grant };
  });
  const onPreference = useCallback(
    (languageMode: LanguageMode, manualLocale?: Locale) =>
      update((s) => ({ ...s, languageMode, manualLocale: manualLocale ?? s.manualLocale })),
    [update],
  );

  useEffect(() => installAudioUnlock(), []);
  useEffect(() => setSoundEnabled(save.settings.sound), [save.settings.sound]);
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!(e.target as Element).closest?.('button')) return;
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
  const story = view === 'day' && day.battle?.levelNumber === 1 && !storyClosed && !save.seenStoryChapters?.includes(1);
  storyRef.current = story;
  const close = () => setModal(null);
  const reducedMotion = save.settings.reducedMotion;

  return (
    <I18nProvider mode={save.languageMode} manualLocale={save.manualLocale} onPreference={onPreference}>
      <OakcrownScene
        view={view}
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
      <main className={`ui ui--${view}${reducedMotion ? ' ui--still' : ''}`}>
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
              setLevelNo(no);
              sfx.openBell();
              day.start(no);
              setStoryClosed(false);
              go('day');
            }}
            onModal={setModal}
          />
        )}
        {view === 'day' && day.battle && <DayPhaseScreen focusRef={setFocusEl} day={day} onBack={() => go('lobby')} onModal={setModal} />}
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
