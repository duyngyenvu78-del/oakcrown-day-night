import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ambience, type Mood } from './audio/ambience';
import { installAudioUnlock, setSoundEnabled, setVolumes, sfx } from './audio/sound';
import { haptics, setHapticsEnabled } from './haptics';
import { buyOak, oakMods, resetOak } from './game/oakTree';
import { chapterByNumber, CHAPTERS, HERO_IDS, levelByOrdinal, LEVELS, LEVELS_PER_CHAPTER, levelOrdinal } from './game/catalog';
import { createDaily, createEndless } from './game/daySim';
import { dateKey, modeLevelNumber } from './game/modes';
import { offerRunes } from './game/runes';
import type { StoryId } from './game/story';
import { clamp01, phaseOf, PHASE_T } from './game/timeCycle';
import type { BuildingId, HeroId, LanguageMode, SaveData } from './game/types';
import { I18nProvider } from './i18n';
import type { Locale } from './i18n/types';
import { createBattle } from './game/daySim';
import { demoBattle } from './game/night/demo';
import { BIOMES } from './scene/biomes';
import { FLY_SECONDS, OakcrownScene, type SceneView } from './scene/OakcrownScene';
import { CaptureOverlay } from './screens/CaptureOverlay';
import { DayPhaseScreen } from './screens/DayPhaseScreen';
import { EntryGate } from './screens/EntryGate';
import { LobbyScreen } from './screens/LobbyScreen';
import { StagePreviewOverlay } from './screens/StagePreviewOverlay';
import { NightHud } from './screens/NightHud';
import { useDayController } from './screens/useDayController';
import { useNightController } from './screens/useNightController';
import { loadSave, writeSave } from './storage';
import { AfkModal } from './ui/AfkModal';
import { ChestModal } from './ui/ChestModal';
import { CodexModal } from './ui/CodexModal';
import { GearModal } from './ui/GearModal';
import { Login7DayModal } from './ui/Login7DayModal';
import { QuestsModal } from './ui/QuestsModal';
import { GuideModal } from './ui/GuideModal';
import { HeroModal } from './ui/HeroModal';
import { LanguageModal } from './ui/LanguageModal';
import { LocaleToast } from './ui/LocaleToast';
import { StageMapModal } from './ui/StageMapModal';
import { OakTreeModal } from './ui/OakTreeModal';
import { PrivacyModal } from './ui/PrivacyModal';
import { SettingsModal } from './ui/SettingsModal';
import { ModeModal } from './ui/ModeModal';
import { RotateOverlay, useRotateNeeded } from './ui/RotateOverlay';
import { RuneChoiceModal } from './ui/RuneChoiceModal';
import { StorySlideModal } from './ui/StorySlideModal';

export type ModalId = 'map' | 'codex' | 'hero' | 'settings' | 'language' | 'guide' | 'privacy' | 'endless' | 'daily' | 'oak' | 'gear' | 'chest' | 'afk' | 'day7' | 'quests';

/** tham số mở thẳng một hộp thoại ở Sảnh (phiên chỉ đọc) */
const MODAL_PARAMS: readonly ModalId[] = ['oak', 'gear', 'chest', 'afk', 'day7', 'quests', 'map'];

function readParams() {
  const q = new URLSearchParams(location.search);
  const chapter = Number(q.get('chapter'));
  const tod = q.get('tod');
  const inRange = (key: string) => {
    const n = Number(q.get(key));
    return Number.isInteger(n) && n >= 1 && n <= CHAPTERS.length ? n : null;
  };
  const mode = q.get('mode');
  return {
    hero: HERO_IDS.find((id) => id === q.get('hero')) ?? null,
    boss: inRange('boss'),
    story: inRange('story'),
    mode: mode === 'endless' || mode === 'daily' ? mode : null,
    runes: q.get('runes') === '1',
    chapter: Number.isInteger(chapter) && chapter >= 1 && chapter <= CHAPTERS.length ? chapter : null,
    tod: tod !== null && tod !== '' && Number.isFinite(Number(tod)) ? clamp01(Number(tod)) : null,
    preview: q.get('preview') === '1',
    day: q.get('day') === '1',
    // ?night=1 mở thẳng trận đánh; ?night=1&night=3 là đêm 3; cùng ?day=1 thì night chỉ là số đêm
    night: Number(q.getAll('night').at(-1)) || 1,
    combat: q.has('night') && q.get('day') !== '1',
    level: Number(q.get('level')) || null,
    capture: q.get('capture') === '1',
    /** phiên QA chỉ-đọc: mở window.oakcrownQA */
    qa: q.get('qa') === '1',
    open: MODAL_PARAMS.find((id) => q.get(id) === '1') ?? null,
  };
}

export function App() {
  const [params] = useState(readParams);
  return params.capture ? <CaptureOverlay /> : <Game params={params} />;
}

function Game({ params }: { params: ReturnType<typeof readParams> }) {
  const [save, setSave] = useState<SaveData>(() => {
    const loaded = loadSave();
    // ?afk=1 giả lập đã tuần tra 8 giờ (phiên chỉ đọc)
    return params.open === 'afk' ? { ...loaded, afk: { lastClaimAt: Date.now() - 8 * 3600_000 } } : loaded;
  });
  // ghi ngay lần mở đầu để mốc treo máy của người mới không bị đặt lại mỗi lần tải trang
  useEffect(() => void writeSave(save, location.search), []);
  const current = levelByOrdinal(save.unlockedLevel);
  const [view, setView] = useState<SceneView>(
    params.day || params.combat || params.boss || params.runes ? 'day' : params.preview ? 'stage' : params.chapter || params.mode || params.story || params.open ? 'lobby' : 'entry',
  );
  const [levelNo, setLevelNo] = useState(() => {
    if (params.boss) return params.boss * LEVELS_PER_CHAPTER;
    if (params.level) {
      // ?level=5 (trong chương đang chọn)
      const base = params.chapter ? (params.chapter - 1) * LEVELS_PER_CHAPTER : 0;
      return Math.min(LEVELS.length, Math.max(1, base + Math.trunc(params.level)));
    }
    if (!params.chapter || params.chapter === current.chapter) return levelOrdinal(current);
    return (params.chapter - 1) * LEVELS_PER_CHAPTER + 1;
  });
  const [tod, setTod] = useState<number>(params.tod ?? (params.preview ? PHASE_T.day : PHASE_T.morning));
  const [modal, setModal] = useState<ModalId | null>(params.open ?? params.mode);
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
  const [story, setStory] = useState<StoryId[] | null>(() => {
    if (params.story) return [`c${params.story}_in`, `c${params.story}_out`] as StoryId[];
    return params.day && !params.combat && levelNo === 1 && !save.seenStoryIds.includes('c1_in') ? ['c1_in'] : null;
  });
  const storyRef = useRef(false);
  storyRef.current = !!story;
  const hero: HeroId = params.hero ?? save.selectedHero;
  // nhịp giới thiệu ở bìa: bay vào cổng rồi chiếu 3 khung Chương 1
  const [intro, setIntro] = useState<'fly' | 'story' | null>(null);
  const rotate = useRotateNeeded();
  const day = useDayController({
    active: view === 'day',
    paused: modal !== null || storyRef.current || rotate,
    initial: () => {
      if (params.boss) return demoBattle(levelNo, levelByOrdinal(levelNo).nights);
      if (params.combat) return demoBattle(levelNo, params.night);
      if (params.runes) {
        const b = createBattle(levelNo, 2, oakMods(save.oakUpgrades));
        return { ...b, phase: 'dawn', runeOffer: offerRunes(levelNo * 97 + 1, [], b.oak.rare) };
      }
      return params.day ? createBattle(levelNo, params.night, oakMods(save.oakUpgrades)) : null;
    },
    save,
    update,
  });
  const night = useNightController({ active: view === 'day', day, save, update, hero });
  const fighting = view === 'day' && !!night.runner && (day.battle?.phase === 'night' || day.battle?.phase === 'night_ready');
  const nightRef = useRef(night);
  nightRef.current = night;
  // chỉ cho phiên QA chỉ-đọc (?qa=1): nạp thêm tài nguyên để chụp đủ cấp
  useEffect(() => {
    if (params.qa) (window as unknown as { oakcrownQA?: unknown }).oakcrownQA = { give: day.grant, runner: () => nightRef.current.runner };
  });
  const onPreference = useCallback(
    (languageMode: LanguageMode, manualLocale?: Locale) =>
      update((s) => ({ ...s, languageMode, manualLocale: manualLocale ?? s.manualLocale })),
    [update],
  );

  // xoay dọc giữa trận: tạm dừng, xoay lại thì người chơi tự bấm tiếp
  useEffect(() => {
    if (rotate && fighting && !night.popup) night.pause();
  }, [rotate, fighting, night.popup, night.pause]);
  useEffect(() => installAudioUnlock(), []);
  useEffect(() => ambience.install(), []);
  useEffect(() => setSoundEnabled(save.settings.sound), [save.settings.sound]);
  useEffect(() => setVolumes(save.settings.musicVolume, save.settings.sfxVolume), [save.settings.musicVolume, save.settings.sfxVolume]);
  useEffect(() => setHapticsEnabled(save.settings.haptics), [save.settings.haptics]);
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
      haptics.light();
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  const phase = phaseOf(view === 'day' ? day.tod : tod);
  useEffect(() => {
    const b = BIOMES[chapter.biome];
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', phase === 'night' ? b.themeNight : b.themeDay);
  }, [chapter.biome, phase]);

  const fight = fighting ? night.runner!.state : null;
  const mood: Mood = fight
    ? fight.result === 'won' ? 'dawn' : fight.boss?.alive ? 'boss' : 'battle'
    : phase === 'night' ? 'calm' : phase;
  useEffect(() => ambience.set(mood), [mood]);
  const halted = fighting && (night.popup?.kind === 'pause' || modal !== null || rotate);
  useEffect(() => ambience.setPaused(halted), [halted]);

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
  const inMode = view === 'day' && !!day.battle?.run;
  const activeCaves = useMemo(() => (inMode ? chapter.caves : level.caves), [level, chapter, inMode]);

  /** vào màn: chương mới thì kể mở đầu trước */
  const playLevel = (no: number) => {
    night.stop();
    setLevelNo(no);
    day.start(no);
    const next = levelByOrdinal(no);
    const intro = `c${next.chapter}_in` as StoryId;
    setStory(next.index === 1 && !save.seenStoryIds.includes(intro) ? [intro] : null);
  };
  // phá xong Boss chương: kể đoạn kết
  const won = night.popup?.kind === 'victory' ? night.popup.levelNumber : 0;
  useEffect(() => {
    if (!won || won % LEVELS_PER_CHAPTER !== 0) return;
    const outro = `c${won / LEVELS_PER_CHAPTER}_out` as StoryId;
    if (!save.seenStoryIds.includes(outro)) setStory([outro]);
    // chỉ xét khi vừa thắng, không xét lại khi save đổi
  }, [won]);
  const startMode = (mode: 'endless' | 'daily', chapterNo: number) => {
    night.stop();
    setLevelNo(modeLevelNumber(chapterNo));
    const now = new Date();
    // Săn Boss không có pha ngày: đội hình dựng sẵn, vào trận luôn
    const oak = oakMods(save.oakUpgrades);
    day.load(mode === 'endless' ? createEndless(chapterNo, now, oak) : { ...createDaily(dateKey(now), oak), phase: 'night_ready' });
    sfx.openBell();
    go('day');
  };
  const close = () => setModal(null);
  const reducedMotion = save.settings.reducedMotion;
  const enterLobby = () => {
    setIntro(null);
    go('lobby');
  };
  const playIntro = () => {
    sfx.openBell();
    setIntro('fly');
  };
  useEffect(() => {
    if (intro !== 'fly') return;
    const quick = reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = setTimeout(() => {
      setIntro('story');
      setStory(['c1_in']);
    }, quick ? 0 : FLY_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [intro, reducedMotion]);
  const playStage = (no: number) => {
    sfx.openBell();
    playLevel(no);
    go('day');
  };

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
        hero={hero}
        shards={save.discoveredShards}
        oak={save.oakUpgrades}
        quality={save.settings.quality}
        showFps={save.settings.showFps}
        fly={intro !== null}
        focusEl={focusEl}
        onPlot={onPlot}
      />
      <main className={`ui ui--${fighting ? 'night' : view}${reducedMotion ? ' ui--still' : ''}`}>
        {view === 'entry' && (
          <EntryGate
            focusRef={setFocusEl}
            continueChapter={save.unlockedLevel > 1 ? current.chapter : null}
            sound={save.settings.sound}
            leaving={intro !== null}
            onSound={() => update((s) => ({ ...s, settings: { ...s.settings, sound: !s.settings.sound } }))}
            onEnter={() => {
              if (!save.seenStoryIds.includes('c1_in')) return playIntro();
              sfx.openBell();
              go('lobby');
            }}
            onIntro={playIntro}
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
            onPlay={playStage}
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
            onNextLevel={playLevel}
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
      {modal === 'map' && (
        <StageMapModal save={save} level={level} onLevel={setLevelNo} onPlay={playStage} onMode={setModal} onClose={close} />
      )}
      {modal === 'codex' && <CodexModal save={save} onStory={(id) => setStory([id])} onClose={close} />}
      {modal === 'hero' && (
        <HeroModal
          unlocked={save.unlockedHeroes}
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
      {modal === 'oak' && (
        <OakTreeModal
          wallet={save}
          onBuy={(id) => {
            sfx.upgrade();
            update((s) => buyOak(s, id));
          }}
          onReset={() => {
            sfx.undo();
            update(resetOak);
          }}
          onClose={close}
        />
      )}
      {modal === 'gear' && <GearModal save={save} update={update} onClose={close} />}
      {modal === 'chest' && <ChestModal save={save} update={update} still={reducedMotion} onClose={close} />}
      {modal === 'afk' && <AfkModal save={save} update={update} onClose={close} />}
      {modal === 'day7' && <Login7DayModal save={save} update={update} onClose={close} />}
      {modal === 'quests' && <QuestsModal save={save} update={update} onClose={close} />}
      {modal === 'language' && <LanguageModal onClose={close} />}
      {modal === 'guide' && <GuideModal onClose={close} />}
      {modal === 'privacy' && <PrivacyModal onClose={close} />}
      {(modal === 'endless' || modal === 'daily') && (
        <ModeModal mode={modal} save={save} chapter={chapter.number} onStart={(n) => startMode(modal, n)} onClose={close} />
      )}
      {view === 'day' && !fighting && !story && day.battle?.runeOffer && <RuneChoiceModal offer={day.battle.runeOffer} rerolls={day.battle.rerolls} onPick={day.chooseRune} onReroll={day.rerollRunes} />}
      {story && (
        <StorySlideModal
          key={story.join()}
          ids={story}
          intro={intro === 'story'}
          onDone={() => {
            setStory(null);
            if (intro) enterLobby();
            update((s) => ({ ...s, seenStoryIds: [...new Set([...s.seenStoryIds, ...story])] }));
          }}
        />
      )}
      <LocaleToast />
      {rotate && <RotateOverlay />}
    </I18nProvider>
  );
}
