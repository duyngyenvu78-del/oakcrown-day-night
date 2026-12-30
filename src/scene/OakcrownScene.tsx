// Một canvas WebGL duy nhất cho cả ứng dụng: EntryGate, Lobby và Do thám.
import { useEffect, useRef, useState } from 'react';
import { ACESFilmicToneMapping, PCFShadowMap, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';
import type { OakUpgrades } from '../game/oakTree';
import { createGovernor, type QualityMode } from '../game/quality';
import { sampleAtmosphere } from '../game/timeCycle';
import type { BiomeId, BuildingId, CaveDir, HeroId, ShardId } from '../game/types';
import { useI18n } from '../i18n';
import { BIOMES } from './biomes';
import type { NightRunner } from '../screens/nightRunner';
import { isBoss } from '../game/night/nightSim';
import { createCombat, type OffscreenMark } from './combat';
import { createDayLayer, type DayVisual } from './dayLayer';
import { buildEnvironment } from './environment';
import { buildWorld, CAVE_DIRS, CAVE_DISTANCE, CAVE_VECTORS, COURT_RADIUS, PLOT_POSITIONS } from './meshes';
import { createTextures } from './textures';
import { createSkyFx } from './vfx';

export type SceneView = 'entry' | 'lobby' | 'stage' | 'day' | 'night';

export interface SceneProps {
  view: SceneView;
  biome: BiomeId;
  /** thời khắc đích t ∈ [0,1] */
  tod: number;
  reducedMotion: boolean;
  activeCaves: readonly CaveDir[];
  selectedPlot: number | null;
  blueprint: BuildingId;
  hero: HeroId;
  shards: readonly ShardId[];
  /** vùng màn hình dành cho cảnh (không bị UI che) */
  focusEl: HTMLElement | null;
  onPlot: (index: number) => void;
  day: DayVisual | null;
  /** trận đang đánh; cảnh bước mô phỏng trong vòng lặp của mình */
  night: NightRunner | null;
  /** xoay camera nhìn về một cửa hang (radar) */
  lookDir: { dir: CaveDir; seq: number } | null;
  /** toạ độ màn hình 8 bãi đất, báo mỗi khi camera đứng yên */
  onLayout: (plots: { x: number; y: number }[]) => void;
  oak: OakUpgrades;
  quality: QualityMode;
  showFps: boolean;
  /** bìa: bay máy quay vào cổng Cây Sồi trước màn giới thiệu */
  fly?: boolean;
  /** máy quay của chế độ ?capture=1 */
  cine?: Cine;
}

export interface Cine {
  /** đổi số = cắt cảnh: nhảy thẳng tới khung mới, không lướt */
  seq: number;
  /** >1 lùi xa, <1 sát hơn */
  zoom: number;
  /** radian/giây máy quay trôi quanh cây */
  drift: number;
  frozen: boolean;
  /** tán cây đặc (không làm mờ như khi chơi) */
  solid?: boolean;
  /** khung máy đặt tay, thay cho khung tự vừa khít của `view` */
  shot?: { az: number; el: number; dist: number; tx: number; ty: number; tz: number };
}

export const FLY_SECONDS = 1.0;
const FOV = 36;

interface Pose {
  az: number;
  el: number;
  dist: number;
  tx: number;
  ty: number;
  tz: number;
  ox: number;
  oy: number;
}

const ring = (r: number, y: number, n = 12) => Array.from({ length: n }, (_, i) => new Vector3(Math.cos((i / n) * 6.283) * r, y, Math.sin((i / n) * 6.283) * r));
// bìa: tán cây, cổng và liên minh tướng đứng hàng đầu
const KEY_POINTS = [
  new Vector3(0, 11.6, 0), new Vector3(-4.8, 9, 0), new Vector3(4.8, 9, 0),
  new Vector3(-5.6, 0.3, 6), new Vector3(2.6, 0.3, 7), new Vector3(-2.4, 0.3, 11.4),
];
const TREE_POINTS = [...ring(5.3, 8.6), ...ring(5.3, 7), new Vector3(0, 12.4, 0), ...ring(6.6, 0.3)];
const STAGE_POINTS = [
  ...ring(COURT_RADIUS, 0.3, 16),
  new Vector3(0, 9, 0),
  ...CAVE_DIRS.flatMap((d) => {
    const [x, z] = CAVE_VECTORS[d];
    return [-2.9, 2.9].flatMap((s) => [0, 3].map((y) => new Vector3(x * (CAVE_DISTANCE + 0.3) + z * s, y, z * (CAVE_DISTANCE + 0.3) + x * s)));
  }),
];
// pha ngày: khung sát sân và cửa hang hơn (công trình to hơn), chừa chỗ cho huy hiệu cảnh báo
const DAY_POINTS = [
  ...ring(COURT_RADIUS, 0.3, 16),
  new Vector3(0, 8, 0),
  ...CAVE_DIRS.flatMap((d) => [0, 6.4].map((y) => new Vector3(CAVE_VECTORS[d][0] * (CAVE_DISTANCE + 0.6), y, CAVE_VECTORS[d][1] * (CAVE_DISTANCE + 0.6)))),
];

function createController(host: HTMLElement, canvas: HTMLCanvasElement, fpsEl: () => HTMLElement | null, initial: SceneProps, onLost: (lost: boolean) => void) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = ACESFilmicToneMapping;
  // PCFSoftShadowMap đã bị gỡ ở three mới; PCFShadowMap hiện là bóng mềm.
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.5, 900);
  const tex = createTextures();
  const world = buildWorld(tex);
  scene.add(world.root);
  const dayLayer = createDayLayer(world, tex);
  const combat = createCombat(world, tex);
  // điện thoại: bóng tối đa 1024
  const shadowCap = Math.min(window.innerWidth, window.innerHeight) < 600 ? 1024 : 2048;
  const env = buildEnvironment(scene, tex, shadowCap);
  const sky = createSkyFx(world.root, tex);
  const governor = createGovernor(initial.quality);
  let frames = 0;
  let framesFrom = performance.now();
  let drifted = 0;

  let props = initial;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const still = () => props.reducedMotion || prefersReduced.matches;

  let tod = props.tod;
  let flown = 0;
  let userAz = 0;
  let pose: Pose | null = null;
  let from: Pose | null = null;
  let progress = 1;
  let width = 1;
  let height = 1;
  let safe = { x: 0, y: 0, w: 1, h: 1 };
  let raf = 0;
  let last = performance.now();
  let time = 0;
  let fade = 1;
  let trunkFade = 1;
  let settledFrames = 0;

  const measure = () => {
    const rect = host.getBoundingClientRect();
    width = Math.max(1, Math.round(rect.width));
    height = Math.max(1, Math.round(rect.height));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, governor.profile.dpr));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const f = props.focusEl?.getBoundingClientRect();
    const next = f && f.width > 40 && f.height > 40 ? { x: f.left - rect.left, y: f.top - rect.top, w: f.width, h: f.height } : { x: 0, y: 0, w: width, h: height };
    // vùng nhìn đổi (mở bảng công trình, xoay máy): lướt camera tới khung mới
    if (pose && progress >= 1 && Math.abs(next.h - safe.h) + Math.abs(next.w - safe.w) > 4) {
      from = pose;
      progress = 0;
    }
    safe = next;
    settledFrames = 0;
  };

  const applyQuality = () => {
    const p = governor.profile;
    env.setQuality(Math.min(p.shadow, shadowCap), p.particles);
    world.setDensity(p.particles);
    combat.setDensity(p.particles);
    sky.setDensity(p.particles);
    canvas.dataset.tier = governor.tier;
    measure();
  };

  const isPortrait = () => safe.h > safe.w * 0.9;
  const stageAz = (portrait: boolean) => (portrait ? (props.view === 'day' ? 0.74 : 0.66) : 0.36);
  const onBoard = () => props.view === 'stage' || props.view === 'day';

  const follow = { x: 0, z: 3 };
  const NIGHT_AZ = 0.36;
  /** khung ngang: toàn chiến trường đứng yên, đủ 4 cửa hang, chừa thanh HUD trên */
  const nightBoard = (): Pose => {
    const top = Math.min(64, height * 0.15);
    return fit(NIGHT_AZ, 0.92, 1.5, DAY_POINTS, { x: width * 0.02, y: top, w: width * 0.96, h: height - top - 8 });
  };
  const nightPose = (): Pose => {
    if (width > height) return nightBoard();
    const portrait = height > width;
    const el = portrait ? 1.0 : 0.9;
    const tanHalf = Math.tan((FOV * Math.PI) / 360);
    // đủ thấy ±11 đơn vị theo cạnh ngắn
    const dist = Math.max((portrait ? 9.8 : 13) / (tanHalf * camera.aspect), (portrait ? 13 : 12) / tanHalf);
    return { az: NIGHT_AZ, el, dist: Math.min(dist, 82), tx: follow.x, ty: 0.6, tz: follow.z, ox: 0, oy: portrait ? height * 0.02 : -height * 0.07 };
  };

  const goal = (): Pose => {
    const shot = props.cine?.shot;
    const out = shot ? { ...shot, ox: 0, oy: 0 } : frameView();
    if (!props.cine) return out;
    return { ...out, az: out.az + drifted, dist: out.dist * props.cine.zoom };
  };
  const frameView = (): Pose => {
    if (props.view === 'night') return nightPose();
    const portrait = isPortrait();
    let az: number;
    let el: number;
    let ty: number;
    let points = TREE_POINTS;
    if (props.view === 'entry') {
      const key = fit(0.08 + (still() ? 0 : Math.sin(time * 0.16) * 0.035), 0.17, 4.5, KEY_POINTS, safe);
      if (!flown) return key;
      const gate: Pose = { az: 0, el: 0.09, dist: 7.4, tx: 0, ty: 2.5, tz: 2.6, ox: 0, oy: 0 };
      return blend(key, gate, flown * flown * (3 - 2 * flown));
    } else if (props.view === 'lobby') {
      az = 0.3 + userAz;
      el = 0.38;
      ty = 5;
    } else {
      az = stageAz(portrait) + (props.view === 'day' ? userAz : Math.max(-0.7, Math.min(0.7, userAz)));
      // pha ngày nhìn dốc hơn để thân sồi không che bãi phía sau
      el = props.view === 'day' ? (portrait ? 1.1 : 0.94) : portrait ? 0.98 : 0.8;
      ty = 1.5;
      points = props.view === 'day' ? DAY_POINTS : STAGE_POINTS;
    }
    return fit(az, el, ty, points, safe);
  };

  /** camera vừa khít các điểm vào một vùng màn hình */
  const fit = (az: number, el: number, ty: number, points: Vector3[], area: typeof safe): Pose => {
    const tanHalf = Math.tan((FOV * Math.PI) / 360);
    const tanY = (tanHalf * area.h) / height;
    const tanX = (tanHalf * area.w) / height;
    const dir = new Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    const forward = dir.clone().negate();
    const right = forward.clone().cross(new Vector3(0, 1, 0)).normalize();
    const up = right.clone().cross(forward);
    const target = new Vector3(0, ty, 0);
    const q = new Vector3();
    let dist = 20;
    let minX = 0;
    let maxX = 0;
    let minY = 0;
    let maxY = 0;
    for (let pass = 0; pass < 4; pass++) {
      dist = 8;
      for (const p of points) {
        q.copy(p).sub(target);
        const depth = q.dot(forward);
        dist = Math.max(dist, Math.abs(q.dot(right)) / tanX - depth, Math.abs(q.dot(up)) / tanY - depth);
      }
      minX = minY = Infinity;
      maxX = maxY = -Infinity;
      for (const p of points) {
        q.copy(p).sub(target);
        const depth = dist + q.dot(forward);
        const x = q.dot(right) / depth;
        const y = q.dot(up) / depth;
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
      if (pass < 3) target.addScaledVector(up, ((minY + maxY) / 2) * dist).addScaledVector(right, ((minX + maxX) / 2) * dist);
    }
    const scale = height / 2 / tanHalf;
    return {
      az, el, dist: dist * 1.02, tx: target.x, ty: target.y, tz: target.z,
      ox: width / 2 + ((minX + maxX) / 2) * scale - (area.x + area.w / 2),
      oy: height / 2 - ((minY + maxY) / 2) * scale - (area.y + area.h / 2),
    };
  };

  const blend = (a: Pose, b: Pose, f: number): Pose => {
    const out = { ...b };
    for (const key of Object.keys(out) as (keyof Pose)[]) out[key] = a[key] + (b[key] - a[key]) * f;
    const turn = Math.atan2(Math.sin(b.az - a.az), Math.cos(b.az - a.az));
    out.az = a.az + turn * f;
    return out;
  };

  const v = new Vector3();
  const screenOf = (x: number, y: number, z: number) => {
    v.set(x, y, z).project(camera);
    return { x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height };
  };

  const MARK_ICON = { boar: '🐗', smoke_marten: '🦨' } as const;
  const offscreen = (fight: NightRunner): OffscreenMark[] => {
    const out: OffscreenMark[] = [];
    for (const e of fight.state.enemies) {
      if (!e.alive || !e.revealed || !(e.kind === 'boar' || e.kind === 'smoke_marten' || isBoss(e.kind)) || out.length >= 4) continue;
      const p = screenOf(e.x, 1, e.z);
      if (p.x > 0 && p.x < width && p.y > 60 && p.y < height - 40) continue;
      const x = Math.max(26, Math.min(width - 26, p.x));
      const wide = width > height;
      const y = Math.max(wide ? 70 : 96, Math.min(height - (wide ? (x > width - 240 ? 240 : 40) : 200), p.y));
      out.push({ x, y, angle: Math.atan2(p.y - y, p.x - x), icon: MARK_ICON[e.kind as 'boar' | 'smoke_marten'] ?? '👑' });
    }
    return out;
  };

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const raw = Math.max(0, (now - last) / 1000);
    last = now;
    if (governor.sample(raw, props.view === 'day' || props.view === 'night')) applyQuality();
    frames++;
    if (now - framesFrom >= 500) {
      const el = fpsEl();
      if (el) el.textContent = `${Math.round((frames * 1000) / (now - framesFrom))} FPS`;
      frames = 0;
      framesFrom = now;
    }
    const real = props.cine?.frozen ? 0 : Math.min(0.5, raw);
    const dt = Math.min(0.05, real);
    drifted += dt * (props.cine?.drift ?? 0);
    const motion = !still();
    time += dt;
    flown = props.view === 'entry' && props.fly ? Math.min(1, flown + real / FLY_SECONDS) : props.view === 'entry' ? 0 : flown;

    const fight = props.view === 'night' ? props.night : null;
    let fxDt = 0;
    if (fight) {
      const step = fight.frame(real, NIGHT_AZ);
      fxDt = step.dt;
      for (const e of step.events) combat.event(e, fight.state);
      const hero = fight.state.hero;
      const k = Math.min(1, real * 5);
      follow.x += (hero.x * 0.88 - follow.x) * k;
      follow.z += (hero.z * 0.88 - follow.z) * k;
    }
    // thắng đêm: rạng đông bừng lên trong slow-motion
    const todGoal = fight && fight.state.result === 'won' && !props.cine ? 1 : props.tod;

    // vòng ngày khép kín: từ rạng đông sang bình minh thì không tua ngược qua đêm
    if (tod - todGoal > 0.6) tod = 0;
    tod += (todGoal - tod) * (motion ? Math.min(1, real * (fight ? 2.5 : 6)) : 1);

    const target = goal();
    if (progress < 1 && from) {
      progress = motion ? Math.min(1, progress + real / 0.45) : 1;
      pose = blend(from, target, progress * progress * (3 - 2 * progress));
    } else pose = target;

    const c = Math.cos(pose.el);
    const rumble = combat.shake(real);
    const shake = motion ? dayLayer.shake() + (fight ? rumble : 0) : 0;
    camera.position.set(pose.tx + Math.sin(pose.az) * c * pose.dist, pose.ty + Math.sin(pose.el) * pose.dist, pose.tz + Math.cos(pose.az) * c * pose.dist);
    camera.lookAt(pose.tx + Math.sin(time * 61) * shake, pose.ty + Math.sin(time * 47) * shake, pose.tz);
    camera.setViewOffset(width, height, pose.ox, pose.oy, width, height);
    camera.updateMatrixWorld();

    const atmosphere = sampleAtmosphere(tod);
    const staged = props.view === 'entry' && !props.cine;
    const state = fight?.state;
    renderer.toneMappingExposure = env.update(atmosphere, time, real, pose.dist, motion, state && state.gust > 0 ? 1 : 0, state?.mist ? 1 : state?.weather === 'mist' ? 0.25 : state?.weather === 'snow' ? 0.3 : 0, staged ? 1 : 0);
    const wantFade = props.cine?.solid ? 1 : props.view === 'night' ? 0.2 : props.view === 'day' ? 0.3 : onBoard() ? 0.34 : 1;
    fade += (wantFade - fade) * (motion ? Math.min(1, real * 7) : 1);
    trunkFade += ((props.cine?.solid ? 1 : props.view === 'day' ? 0.42 : props.view === 'night' ? 0.34 : 1) - trunkFade) * (motion ? Math.min(1, real * 7) : 1);
    world.castle.setFade(fade, trunkFade);
    // đợt gió thu tạt lửa: đuốc thu hẹp
    const torch = staged ? 0.8 : atmosphere.torch * (state && state.gust > 0 ? 0.4 : 1);
    // đang đánh thì sói trang trí trong hang/rặng cây nhường chỗ cho quái thật
    world.update(time, real, torch, fight || staged ? 0 : atmosphere.wolfEyes, motion);
    sky.update(atmosphere, tod, motion ? time : 0, camera, onBoard() || props.view === 'night', torch);
    if (fight) {
      dayLayer.setFallen(fight.state.structures.filter((t) => t.hp <= 0).map((t) => t.plot));
      combat.update(fight.state, time, fxDt, camera);
    } else dayLayer.setFallen([]);
    dayLayer.update(time, real, motion);
    renderer.render(scene, camera);
    if (fight) fight.marks = offscreen(fight);

    // trạng thái cho QA tự động
    const settled = progress >= 1 && (!props.fly || flown >= 1) && Math.abs(tod - todGoal) < 0.005;
    settledFrames = settled ? settledFrames + 1 : 0;
    canvas.dataset.settled = String(settledFrames > 2);
    if (settledFrames === 3) {
      const plots = onBoard() ? PLOT_POSITIONS.map(([x, z]) => screenOf(x, 0.45, z)) : [];
      canvas.dataset.plots = JSON.stringify(plots);
      props.onLayout(plots);
    }
  };

  const start = () => {
    cancelAnimationFrame(raf);
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  const stop = () => cancelAnimationFrame(raf);

  /* ---------- tương tác ---------- */
  let drag: { id: number; x: number; y: number; moved: number } | null = null;
  const down = (e: PointerEvent) => {
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 };
    canvas.setPointerCapture?.(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    drag.moved += Math.abs(dx) + Math.abs(e.clientY - drag.y);
    drag.x = e.clientX;
    drag.y = e.clientY;
    if (props.view !== 'entry') {
      if (drag.moved < 10) return;
      userAz -= (dx / width) * 5;
      if (props.view === 'stage') userAz = Math.max(-0.7, Math.min(0.7, userAz));
      settledFrames = 0;
    }
  };
  const up = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const tap = drag.moved < 10;
    drag = null;
    if (!tap || !onBoard()) return;
    const rect = canvas.getBoundingClientRect();
    let best = -1;
    let bestD = 34;
    PLOT_POSITIONS.forEach(([x, z], i) => {
      // công trình cao: chạm vào thân cũng tính là chọn bãi
      for (const y of props.day?.plots[i] ? [0.45, 1.6] : [0.45]) {
        const p = screenOf(x, y, z);
        const d = Math.hypot(p.x - (e.clientX - rect.left), p.y - (e.clientY - rect.top));
        if (d < bestD) {
          best = i;
          bestD = d;
        }
      }
    });
    if (best >= 0) props.onPlot(best);
  };
  const cancel = () => (drag = null);
  const lost = (e: Event) => {
    e.preventDefault();
    stop();
    onLost(true);
  };
  const restored = () => {
    onLost(false);
    measure();
    start();
  };
  const visibility = () => (document.hidden ? stop() : start());
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', cancel);
  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', restored);
  document.addEventListener('visibilitychange', visibility);
  const observer = new ResizeObserver(measure);
  observer.observe(host);
  if (initial.focusEl) observer.observe(initial.focusEl);

  const apply = (next: SceneProps, first: boolean) => {
    const prev = props;
    props = next;
    if (first || prev.biome !== next.biome) {
      world.setBiome(BIOMES[next.biome], first);
      env.setBiome(BIOMES[next.biome], first);
    }
    if (first || prev.activeCaves !== next.activeCaves) world.setActiveCaves(next.activeCaves);
    if (first || prev.hero !== next.hero) world.setHero(next.hero);
    if (first || prev.shards !== next.shards) world.setShards(next.shards);
    if (first || prev.oak !== next.oak) world.setOak(next.oak);
    if (first || (prev.view === 'entry') !== (next.view === 'entry')) world.setStaging(next.view === 'entry');
    if (!first && prev.quality !== next.quality) {
      governor.setMode(next.quality);
      applyQuality();
    }
    if (!first && next.cine && prev.cine?.seq !== next.cine.seq) {
      // cắt cảnh: đặt thẳng thời khắc và khung hình
      tod = next.tod;
      pose = null;
      from = null;
      progress = 1;
      drifted = 0;
      follow.x = 0;
      follow.z = 4;
      combat.reset();
    }
    if (next.view !== 'night' && prev.view === 'night') combat.setActive(false);
    if (next.view === 'night' && prev.night !== next.night) {
      combat.setActive(false);
      combat.reset();
      follow.x = 0;
      follow.z = 4;
    }
    if ((next.view === 'day' || next.view === 'night') && next.day) {
      if (first || prev.day !== next.day) {
        const day = next.day;
        if (prev.view === 'stage') world.setPlot(null, next.blueprint);
        dayLayer.set(day);
        world.setAlerts(day.wild ? null : CAVE_DIRS.filter((d) => day.alerts[d]));
        world.setRunes([day.selected, day.hint].filter((n): n is number => n !== null));
        world.faceFox(day.selected === null ? null : PLOT_POSITIONS[day.selected]!);
      }
    } else {
      if (first || prev.view === 'day' || prev.view === 'night') {
        dayLayer.set(null);
        world.setAlerts(null);
        world.faceFox(null);
        world.setRunes([]);
      }
      if (first || prev.view !== next.view || prev.selectedPlot !== next.selectedPlot || prev.blueprint !== next.blueprint) world.setPlot(next.selectedPlot, next.blueprint);
    }
    if (next.lookDir && next.lookDir.seq !== prev.lookDir?.seq) {
      const [dx, dz] = CAVE_VECTORS[next.lookDir.dir];
      // đứng ở phía đối diện cửa hang, lệch nhẹ để thân cây không che
      userAz = Math.atan2(-dx, -dz) + 0.36 - stageAz(isPortrait());
      if (pose) {
        from = pose;
        progress = 0;
      }
    }
    if (!first && prev.focusEl !== next.focusEl) {
      if (prev.focusEl) observer.unobserve(prev.focusEl);
      if (next.focusEl) observer.observe(next.focusEl);
    }
    if (!first && prev.view !== next.view) {
      userAz = 0;
      if (pose) {
        from = pose;
        progress = 0;
      }
    }
    if (!first && (prev.view !== next.view || prev.focusEl !== next.focusEl)) measure();
    // đồng hồ ban ngày chỉ nhích tod: không tính là cảnh thay đổi
    if (first || (Object.keys(next) as (keyof SceneProps)[]).some((k) => k !== 'tod' && next[k] !== prev[k])) {
      settledFrames = 0;
      canvas.dataset.settled = 'false';
    }
  };

  apply(initial, true);
  applyQuality();
  start();

  return {
    update: (next: SceneProps) => apply(next, false),
    dispose() {
      stop();
      observer.disconnect();
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', cancel);
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restored);
      document.removeEventListener('visibilitychange', visibility);
      scene.traverse((o) => {
        const m = o as { geometry?: { dispose(): void }; material?: { dispose(): void } | { dispose(): void }[]; dispose?: () => void; isInstancedMesh?: boolean };
        m.geometry?.dispose();
        for (const mat of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) mat.dispose();
        if (m.isInstancedMesh) m.dispose?.();
      });
      combat.dispose();
      tex.dispose();
      renderer.dispose();
    },
  };
}

export function OakcrownScene(props: SceneProps) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const fps = useRef<HTMLOutputElement>(null);
  const controller = useRef<ReturnType<typeof createController> | null>(null);
  const [status, setStatus] = useState<'ok' | 'lost' | 'missing'>('ok');
  const latest = useRef(props);
  latest.current = props;
  const { t } = useI18n();

  useEffect(() => {
    try {
      controller.current = createController(host.current!, canvas.current!, () => fps.current, latest.current, (lost) => setStatus(lost ? 'lost' : 'ok'));
    } catch (e) {
      console.warn('WebGL', e);
      setStatus('missing');
    }
    return () => {
      controller.current?.dispose();
      controller.current = null;
    };
  }, []);

  useEffect(
    () => controller.current?.update(props),
    [props.hero, props.shards, props.view, props.biome, props.tod, props.reducedMotion, props.activeCaves, props.selectedPlot, props.blueprint, props.focusEl, props.onPlot, props.day, props.lookDir, props.onLayout, props.night, props.oak, props.quality, props.cine, props.fly],
  );

  return (
    <div ref={host} className="scene">
      <canvas ref={canvas} data-view={props.view} aria-hidden="true" />
      {props.showFps && <output ref={fps} className="fps" data-qa="fps" />}
      {status !== 'ok' && <p className="scene__status">{t(status === 'lost' ? 'restoring3d' : 'webglMissing')}</p>}
    </div>
  );
}
