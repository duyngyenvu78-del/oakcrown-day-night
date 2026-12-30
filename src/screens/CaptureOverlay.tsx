// ?capture=1: khung 9:16 để quay clip. Tự chạy kịch bản 12–15s lặp vòng, không HUD, không ghi save.
//   &scene=dusk|boss|hero|sunrise  &chapter=1..6  &hero=…  &clean=1 (ẩn cả logo)
//   R: quay lại đầu cảnh · Space: tạm dừng
import { useEffect, useMemo, useState } from 'react';
import { ambience, type Mood } from '../audio/ambience';
import { installAudioUnlock, setSoundEnabled, setVolumes } from '../audio/sound';
import { chapterByNumber, CHAPTERS, HERO_IDS, LEVELS_PER_CHAPTER } from '../game/catalog';
import { startNightCombat } from '../game/daySim';
import { demoBattle } from '../game/night/demo';
import type { NightInput, NightState } from '../game/night/nightSim';
import { CAVE_DISTANCE, CAVE_VECTORS } from '../game/layout';
import type { CaveDir, HeroId } from '../game/types';
import { I18nProvider } from '../i18n';
import type { DayVisual } from '../scene/dayLayer';
import { OakcrownScene } from '../scene/OakcrownScene';
import { loadSave } from '../storage';
import { Icon } from '../ui/Icons';
import { NightRunner } from './nightRunner';

type Kind = 'dusk' | 'night' | 'sunrise';
type Segment = [kind: Kind, seconds: number];
export type CaptureScene = 'dusk' | 'boss' | 'hero' | 'sunrise';
export const SCRIPTS: Record<CaptureScene, Segment[]> = {
  dusk: [['dusk', 4.5], ['night', 6.5], ['sunrise', 3]],
  boss: [['dusk', 2], ['night', 9], ['sunrise', 3]],
  hero: [['dusk', 1.5], ['night', 9.5], ['sunrise', 3]],
  sunrise: [['night', 2.5], ['sunrise', 9.5]],
};
/** số giây tua câm để bầy quái đã ra tới giữa lối mòn */
const WARP: Record<CaptureScene, number> = { dusk: 3, boss: 4.5, hero: 3.5, sunrise: 5 };
/** khung máy: toàn cảnh Cây Sồi (hoàng hôn, bình minh) */
const TREE_SHOT = { az: 0.34, el: 0.4, dist: 56, tx: 0, ty: 4.6, tz: 0 };
/** khung máy: cận cửa hang, đứng phía sân nhìn ra, lệch để thân cây không che */
function caveShot(dir: CaveDir) {
  const [dx, dz] = CAVE_VECTORS[dir];
  return { az: Math.atan2(-dx, -dz) + 0.42, el: 0.46, dist: 25, tx: dx * CAVE_DISTANCE * 0.92, ty: 1.4, tz: dz * CAVE_DISTANCE * 0.92 };
}

/** quái nhỏ đi thành bầy; quái to ít hơn và cách xa nhau để không chồng thành một khối */
const small = (kind: string) => kind === 'shadow_wolf' || kind === 'bat';

/** Bầy quái tràn vào: vào sân dồn dập (bình thường rải cả phút), trâu hơn để còn đông khi quay. */
function rush(s: NightState): void {
  let at = 0.2;
  for (const e of s.enemies) {
    if (e === s.boss) {
      e.spawnAt = 0.3;
      continue;
    }
    e.spawnAt = at;
    at += small(e.kind) ? 0.22 : 0.9;
    // rải ngang lối mòn để bầy không chồng thành một khối
    const side = ((e.id % 5) - 2) * 0.75;
    const r = Math.hypot(e.x, e.z) || 1;
    [e.x, e.z] = [e.x - (e.z / r) * side, e.z + (e.x / r) * side];
    e.hp = e.maxHp = Math.round(e.maxHp * 1.8);
  }
}

function readParams() {
  const q = new URLSearchParams(location.search);
  const chapter = Number(q.get('chapter'));
  const scene = q.get('scene');
  return {
    scene: (scene && scene in SCRIPTS ? scene : 'dusk') as CaptureScene,
    chapter: Number.isInteger(chapter) && chapter >= 1 && chapter <= CHAPTERS.length ? chapter : null,
    hero: HERO_IDS.find((id) => id === q.get('hero')) ?? null,
    clean: q.get('clean') === '1',
  };
}

/** Máy điều khiển tướng: áp sát, lướt né sang bên, tung chiêu đúng nhịp; giữ Cây Sồi và tướng đứng vững. */
function autopilot(start: () => number) {
  return (s: NightState, input: NightInput) => {
    const h = s.hero;
    s.castleHp = Math.max(s.castleHp, s.castleMax * 0.65);
    h.hp = Math.max(h.hp, h.maxHp * 0.65);
    let goal = s.boss?.alive ? s.boss : null;
    let best = Infinity;
    let near = 0;
    for (const e of s.enemies) {
      if (!e.alive || !e.revealed || e.kind === 'crow_shade') continue;
      const d = Math.hypot(e.x - h.x, e.z - h.z);
      if (d < 6) near++;
      if (!s.boss?.alive && d < best) [best, goal] = [d, e];
    }
    const gd = goal ? Math.hypot(goal.x - h.x, goal.z - h.z) : 0;
    // đứng giữ quanh sân: không đuổi ra tận cửa hang, Cây Sồi luôn trong khung
    const held = !!goal && Math.hypot(h.x, h.z) > 9 && Math.hypot(goal.x, goal.z) > Math.hypot(h.x, h.z);
    const chase = !!goal && !held && gd > Math.max(1.8, h.def.reach - 0.8);
    const beat = (s.time - start()) % 2.2;
    const dodge = !!goal && gd < 4 && beat > 1 && beat < 1.04;
    input.mx = goal && (chase || dodge) ? (dodge ? -(goal.z - h.z) : goal.x - h.x) / gd : 0;
    input.mz = goal && (chase || dodge) ? (dodge ? goal.x - h.x : goal.z - h.z) / gd : 0;
    input.dash = dodge;
    const t = s.time - start();
    input.roar = t > 1.4 && (near >= 2 || !!s.boss?.alive);
    input.rain = t > 3.2 && near >= 1;
  };
}

export function CaptureOverlay() {
  const [params] = useState(readParams);
  const [save] = useState(loadSave);
  const script = SCRIPTS[params.scene];
  const total = script.reduce((n, [, s]) => n + s, 0);
  const hero: HeroId = params.hero ?? save.selectedHero;
  const chapterNo = params.chapter ?? 1;
  const chapter = chapterByNumber(chapterNo);
  const levelNo = (chapterNo - 1) * LEVELS_PER_CHAPTER + (params.scene === 'boss' ? LEVELS_PER_CHAPTER : 3);
  const battle = useMemo(() => demoBattle(levelNo, params.scene === 'boss' ? chapter.levels[LEVELS_PER_CHAPTER - 1]!.nights : 2), [levelNo]);

  const [clock, setClock] = useState({ loop: 0, t: 0 });
  const [paused, setPaused] = useState(false);
  let left = clock.t;
  let index = 0;
  while (index < script.length - 1 && left >= script[index]![1]) left -= script[index++]![1];
  const [kind, seconds] = script[index]!;
  const seq = clock.loop * 10 + index;
  const progress = Math.min(1, left / seconds);

  // một trận cho mỗi vòng, sang bình minh vẫn là trận đó
  const fightKey = kind === 'dusk' ? -1 : clock.loop;
  const runner = useMemo(() => {
    if (fightKey < 0) return null;
    const setup = startNightCombat(battle, hero);
    if (!setup) return null;
    const groups = setup.wave.groups.map((g) => ({ ...g, count: small(g.enemy) ? Math.min(16, g.count * 2) : Math.min(4, g.count) }));
    const next = new NightRunner({ ...setup, wave: { ...setup.wave, groups } }, battle.gold, 7 + fightKey);
    rush(next.state);
    let from = Infinity;
    next.autopilot = autopilot(() => from);
    next.warp(WARP[params.scene]);
    from = next.state.time;
    Object.assign(next.state.hero, { rage: 100, roarCooldown: 0, rainCooldown: 0 });
    return next;
  }, [fightKey]);

  useEffect(() => {
    if (kind !== 'sunrise' || !runner || runner.state.result !== 'running') return;
    const s = runner.state;
    for (const e of s.enemies) Object.assign(e, { alive: false, hp: 0, spawnAt: -1 });
    s.result = 'won';
    s.events.push({ type: 'won', x: 0, z: 0, n: 0 });
  }, [kind, runner]);

  useEffect(() => {
    if (paused) return;
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      const dt = document.hidden ? 0 : Math.min(0.25, (now - last) / 1000);
      last = now;
      setClock((c) => (c.t + dt >= total ? { loop: c.loop + 1, t: 0 } : { ...c, t: c.t + dt }));
    }, 100);
    return () => clearInterval(timer);
  }, [paused, total]);

  useEffect(() => {
    if (runner) runner.paused = paused;
    ambience.setPaused(paused);
  }, [runner, paused]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyR') setClock((c) => ({ loop: c.loop + 1, t: 0 }));
      else if (e.code === 'Space') {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const mood: Mood = kind === 'dusk' ? 'dusk' : kind === 'sunrise' ? 'dawn' : params.scene === 'boss' ? 'boss' : 'battle';
  useEffect(() => ambience.install(), []);
  useEffect(() => installAudioUnlock(), []);
  useEffect(() => {
    setSoundEnabled(save.settings.sound);
    setVolumes(save.settings.musicVolume, save.settings.sfxVolume);
  }, [save]);
  useEffect(() => ambience.set(mood), [mood]);

  const day = useMemo<DayVisual>(
    () => ({ plots: battle.plots, selected: null, ghost: null, buffed: false, links: [], alerts: {}, night: false, hint: null, harvest: { seq: 0, events: [] }, dusk: true, wild: true }),
    [battle],
  );
  const night = kind !== 'dusk';
  const closeUp = params.scene === 'hero' || params.scene === 'boss';
  // hoàng hôn: toàn cảnh rồi cắt sang cửa hang có mắt sói
  const atCave = kind === 'dusk' && progress >= 0.5;
  const shot = kind === 'sunrise' ? TREE_SHOT : kind === 'dusk' ? (atCave ? caveShot(chapter.caves[0]!) : TREE_SHOT) : undefined;
  // bình minh: nối từ đêm qua t=1 rồi sáng dần thành ngày
  const tod = kind === 'dusk' ? 0.42 + 0.34 * progress : kind === 'night' ? 0.8 : left < 0.9 ? 1 : 0.03 + 0.2 * progress;

  return (
    <I18nProvider mode={save.languageMode} manualLocale={save.manualLocale} onPreference={() => {}}>
      <main className="capture">
        <div className="capture__frame" data-qa="capture" data-phase={kind} data-clock={clock.t.toFixed(1)}>
          <OakcrownScene
            view={night ? 'night' : 'day'}
            night={night ? runner : null}
            day={night ? null : day}
            biome={chapter.biome}
            tod={tod}
            reducedMotion={false}
            activeCaves={chapter.caves}
            selectedPlot={null}
            blueprint="berry_garden"
            hero={hero}
            shards={save.discoveredShards}
            oak={save.oakUpgrades}
            quality="high"
            showFps={false}
            cine={{ seq, zoom: shot ? 1 - 0.1 * (atCave ? progress - 0.5 : progress) : closeUp ? 0.7 : 0.8, drift: shot ? 0.045 : 0, frozen: paused, solid: kind !== 'night', shot }}
            lookDir={null}
            focusEl={null}
            onLayout={() => {}}
            onPlot={() => {}}
          />
          {!params.clean && <div className="capture__badge"><Icon name="oak" /> Oakcrown</div>}
          {/* chớp tối ngắn ở chỗ nối vòng lặp */}
          <div className="capture__cut" data-on={clock.t > total - 0.35 || clock.t < 0.15} />
        </div>
      </main>
    </I18nProvider>
  );
}
