// Đồ họa Pha Ban Đêm: InstancedMesh cho quái/đạn/thanh máu, pool cho hiệu ứng. Không cấp phát mỗi frame.
import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, ConeGeometry, CylinderGeometry, DodecahedronGeometry, DoubleSide,
  Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, OctahedronGeometry, PlaneGeometry, PointLight, Points,
  PointsMaterial, Quaternion, RingGeometry, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, TorusGeometry, Vector3, type Camera, type Material,
} from 'three';
import { COURT_TOP, groundHeight } from '../game/layout';
import { STAG } from '../game/bosses';
import { BOMBS, EMERGENCY_TRAP, MOON, QUAKE } from '../game/heroes';
import { BOSS_WINDUP, CHARGE_WINDUP, isBoss, isDisabled, ROAR, RAIN, STOMP, type Enemy, type NightEvent, type NightState } from '../game/night/nightSim';
import type { BossId } from '../game/types';
import { createBossModel, crowKing, type BossModel } from './bossModels';
import { bake, groundObjectAt } from './kit';
import type { World } from './meshes';
import type { Textures } from './textures';

type V = [number, number, number];
/** mảnh có màu riêng, gộp thành 1 geometry dùng vertex color */
function part(geo: BufferGeometry, color: string, pos: V, rot?: V, scale?: V): Mesh {
  const c = new Color(color);
  const g = geo.index ? geo.toNonIndexed() : geo;
  const n = g.attributes.position!.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) arr.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new BufferAttribute(arr, 3));
  const m = new Mesh(g);
  m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  if (scale) m.scale.set(...scale);
  return m;
}
/** dựng mẫu, đặt đáy chạm đất rồi gộp */
function model(parts: Mesh[], ground = true): BufferGeometry {
  const proto = new Group();
  parts.forEach((p) => proto.add(p));
  if (ground) groundObjectAt(proto, 0);
  return bake(parts);
}
const ball = (r: number, detail = 1) => new IcosahedronGeometry(r, detail);
const legs = (x: number, z: number, h: number, r: number, color: string) =>
  [-x, x].flatMap((px) => [-z, z].map((pz) => part(new CylinderGeometry(r, r, h, 5), color, [px, h / 2, pz])));

function wolfGeo(): BufferGeometry {
  const fur = '#6c6590';
  const dark = '#3b3558';
  return model([
    ...legs(0.2, 0.36, 0.42, 0.09, dark),
    part(ball(0.34), fur, [0, 0.58, -0.08], undefined, [0.85, 0.85, 1.7]),
    part(ball(0.27), fur, [0, 0.82, 0.46]),
    part(new ConeGeometry(0.14, 0.36, 6), dark, [0, 0.74, 0.76], [Math.PI / 2, 0, 0]),
    part(new ConeGeometry(0.1, 0.32, 4), dark, [-0.17, 1.12, 0.4]),
    part(new ConeGeometry(0.1, 0.32, 4), dark, [0.17, 1.12, 0.4]),
    part(new ConeGeometry(0.14, 0.62, 6), dark, [0, 0.8, -0.75], [-1.1, 0, 0]),
  ]);
}
function boarGeo(): BufferGeometry {
  const hide = '#8a5a45';
  const stone = '#b7b2a6';
  return model([
    ...legs(0.32, 0.38, 0.42, 0.13, '#4a2f26'),
    part(ball(0.6), hide, [0, 0.78, -0.1], undefined, [0.95, 0.95, 1.25]),
    part(ball(0.5), stone, [0, 1.15, 0.12], undefined, [1.15, 0.65, 0.85]),
    part(ball(0.38), hide, [0, 0.68, 0.68]),
    part(new CylinderGeometry(0.18, 0.2, 0.22, 10), '#d99a86', [0, 0.6, 1.04], [Math.PI / 2, 0, 0]),
    part(new ConeGeometry(0.075, 0.42, 5), '#fff3d8', [-0.27, 0.62, 0.98], [0.9, 0, 0.5]),
    part(new ConeGeometry(0.075, 0.42, 5), '#fff3d8', [0.27, 0.62, 0.98], [0.9, 0, -0.5]),
    part(new ConeGeometry(0.12, 0.28, 4), '#4a2f26', [-0.27, 1.1, 0.6]),
    part(new ConeGeometry(0.12, 0.28, 4), '#4a2f26', [0.27, 1.1, 0.6]),
  ]);
}
function martenGeo(): BufferGeometry {
  return model([
    ...legs(0.15, 0.28, 0.22, 0.07, '#2c3a3a'),
    part(ball(0.24), '#7fa6a0', [0, 0.4, 0], undefined, [0.85, 0.85, 2]),
    part(ball(0.21), '#a8cbc2', [0, 0.57, 0.52]),
    part(ball(0.11), '#20282a', [0, 0.56, 0.68], undefined, [1.6, 0.6, 0.7]),
    part(new ConeGeometry(0.08, 0.17, 4), '#4d6a68', [-0.13, 0.8, 0.47]),
    part(new ConeGeometry(0.08, 0.17, 4), '#4d6a68', [0.13, 0.8, 0.47]),
    part(ball(0.2), '#d6e4dd', [0, 0.58, -0.62], undefined, [0.9, 0.9, 2]),
  ]);
}
function stagGeo(): BufferGeometry {
  const coat = '#9a8f95';
  const antler = '#eadfc4';
  const parts = [
    ...legs(0.2, 0.34, 0.82, 0.07, '#4b424c'),
    part(ball(0.4), coat, [0, 1.05, -0.05], undefined, [0.85, 0.9, 1.45]),
    part(new CylinderGeometry(0.13, 0.19, 0.6, 7), coat, [0, 1.45, 0.45], [0.55, 0, 0]),
    part(ball(0.21), coat, [0, 1.75, 0.66], undefined, [0.9, 0.9, 1.3]),
  ];
  for (const s of [-1, 1]) {
    parts.push(
      part(new CylinderGeometry(0.035, 0.055, 0.85, 5), antler, [s * 0.3, 2.22, 0.55], [0, 0, -s * 0.7]),
      part(new CylinderGeometry(0.025, 0.035, 0.45, 5), antler, [s * 0.34, 2.52, 0.55], [0, 0, s * 0.15]),
      part(new CylinderGeometry(0.025, 0.035, 0.4, 5), antler, [s * 0.66, 2.55, 0.55], [0, 0, -s * 0.1]),
    );
  }
  return model(parts);
}
function batBodyGeo(): BufferGeometry {
  return model(
    [
      part(ball(0.27), '#8d5fb0', [0, 0, 0], undefined, [1, 1, 1.2]),
      part(new ConeGeometry(0.09, 0.27, 4), '#4c2f66', [-0.14, 0.29, 0.1]),
      part(new ConeGeometry(0.09, 0.27, 4), '#4c2f66', [0.14, 0.29, 0.1]),
    ],
    false,
  );
}
function batWingsGeo(): BufferGeometry {
  const g = new BufferGeometry();
  const p: number[] = [];
  for (const s of [-1, 1]) {
    p.push(s * 0.15, 0, 0.12, s * 1.05, 0.3, 0.05, s * 0.55, 0.05, -0.28);
    p.push(s * 1.05, 0.3, 0.05, s * 0.85, 0.02, -0.42, s * 0.55, 0.05, -0.28);
    p.push(s * 0.15, 0, 0.12, s * 0.55, 0.05, -0.28, s * 0.15, 0, -0.18);
  }
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
  g.computeVertexNormals();
  return g;
}
function guardGeo(kind: 'wood' | 'iron' | 'hammer'): BufferGeometry {
  const fur = '#a9713f';
  const plate = kind === 'iron' ? '#aab6c6' : kind === 'hammer' ? '#c4542f' : '#c99553';
  const parts = [
    ...legs(0.2, 0.08, 0.3, 0.13, '#6d4426'),
    part(ball(0.44, 2), fur, [0, 0.66, 0]),
    part(ball(0.31, 2), fur, [0, 1.2, 0.05]),
    part(ball(0.11), fur, [-0.24, 1.45, 0]),
    part(ball(0.11), fur, [0.24, 1.45, 0]),
    part(ball(0.13), '#e6c49a', [0, 1.12, 0.33]),
    part(ball(0.045), '#1d1208', [-0.11, 1.27, 0.33]),
    part(ball(0.045), '#1d1208', [0.11, 1.27, 0.33]),
    part(new CylinderGeometry(0.42, 0.42, 0.09, 14), plate, [0, 0.66, 0.52], [Math.PI / 2, 0, 0]),
    part(new TorusGeometry(0.42, 0.055, 5, 18), '#f0c24a', [0, 0.66, 0.57]),
    part(ball(0.1), '#f0c24a', [0, 0.66, 0.6]),
  ];
  if (kind === 'iron') parts.push(part(new SphereGeometry(0.34, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#8593a8', [0, 1.27, 0.04]));
  if (kind === 'hammer') {
    parts.push(
      part(new CylinderGeometry(0.05, 0.05, 1.3, 6), '#5b3a20', [0.55, 0.95, 0.1], [0.35, 0, -0.2]),
      part(new CylinderGeometry(0.2, 0.2, 0.55, 8), '#8d6a45', [0.68, 1.58, 0.32], [0, 0, Math.PI / 2]),
    );
  }
  return model(parts);
}

export interface OffscreenMark {
  x: number;
  y: number;
  angle: number;
  icon: string;
}

export function createCombat(world: World, tex: Textures) {
  const root = new Group();
  world.root.add(root);
  root.visible = false;

  const lit = (extra: ConstructorParameters<typeof MeshLambertMaterial>[0] = {}) =>
    new MeshLambertMaterial({ vertexColors: true, emissive: '#1d1826', ...extra });
  const flat = (color: string, opacity: number, extra: ConstructorParameters<typeof MeshBasicMaterial>[0] = {}) =>
    new MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, ...extra });

  const inst = (geo: BufferGeometry, material: Material, max: number, shadow = false) => {
    const m = new InstancedMesh(geo, material, max);
    const white = new Color(1, 1, 1);
    for (let i = 0; i < max; i++) m.setColorAt(i, white);
    m.count = 0;
    m.frustumCulled = false;
    m.castShadow = shadow;
    root.add(m);
    return m;
  };
  const MAX = 64;
  const wolves = inst(wolfGeo(), lit(), MAX, true);
  const boars = inst(boarGeo(), lit(), 24, true);
  const martens = inst(martenGeo(), lit(), 16, true);
  const ghosts = inst(martenGeo(), lit({ transparent: true, opacity: 0.26, depthWrite: false }), 16);
  const stags = inst(stagGeo(), lit(), 16, true);
  const bats = inst(batBodyGeo(), lit(), MAX);
  const wings = inst(batWingsGeo(), new MeshLambertMaterial({ color: '#6b4590', emissive: '#2a1440', side: DoubleSide }), MAX);
  const guardMeshes = { wood: inst(guardGeo('wood'), lit(), 16, true), iron: inst(guardGeo('iron'), lit(), 16, true), hammer: inst(guardGeo('hammer'), lit(), 16, true) };

  const disc = new CircleGeometry(1, 20).rotateX(-Math.PI / 2);
  const shadows = inst(disc, flat('#05030a', 0.42), 96);
  const hostileRings = inst(new RingGeometry(0.82, 1, 20).rotateX(-Math.PI / 2), flat('#ff4332', 0.6), 96);
  const eyes = inst(new SphereGeometry(0.075, 6, 5), new MeshBasicMaterial({ color: '#ff3a22', toneMapped: false, fog: false }), 192);
  const stars = inst(new OctahedronGeometry(0.16), new MeshBasicMaterial({ color: '#ffe95c', toneMapped: false }), 96);
  const bar = new PlaneGeometry(1, 1);
  const barBg = inst(bar, new MeshBasicMaterial({ color: '#1a0f14', depthTest: false, transparent: true, opacity: 0.8, toneMapped: false }), 96);
  const barFill = inst(bar, new MeshBasicMaterial({ depthTest: false, transparent: true, toneMapped: false }), 96);
  barBg.renderOrder = 6;
  barFill.renderOrder = 7;

  const arrows = inst(model([
    part(new CylinderGeometry(0.035, 0.035, 0.85, 5), '#e8cf9a', [0, 0, 0], [Math.PI / 2, 0, 0]),
    part(new ConeGeometry(0.11, 0.26, 5), '#ffffff', [0, 0, 0.52], [Math.PI / 2, 0, 0]),
    part(new BoxGeometry(0.22, 0.02, 0.18), '#e4611f', [0, 0, -0.42]),
  ], false), new MeshBasicMaterial({ vertexColors: true, toneMapped: false }), 128);
  const orbs = inst(ball(0.3, 2), new MeshBasicMaterial({ color: '#b06bff', toneMapped: false }), 24);
  const orbHalo = inst(ball(0.55, 1), new MeshBasicMaterial({ color: '#7a2fd0', transparent: true, opacity: 0.45, blending: AdditiveBlending, depthWrite: false }), 24);

  /* ---------- Boss Nanh Sắt ---------- */
  const bossMat = lit();
  const boss = new Group();
  const bossBody = new Mesh(boarGeo(), bossMat);
  bossBody.castShadow = true;
  bossBody.scale.setScalar(2.15);
  boss.add(bossBody);
  const armor = new MeshLambertMaterial({ color: '#8f8c96', emissive: '#211c28' });
  const iron = new MeshLambertMaterial({ color: '#c3ccd9', emissive: '#303848' });
  for (const [x, y, z, s] of [[-0.85, 2.3, 0.1, 0.55], [0.85, 2.3, 0.1, 0.55], [0, 2.75, -0.3, 0.65], [0, 2.4, -1.05, 0.5]] as const) {
    const rock = new Mesh(new DodecahedronGeometry(s, 0), armor);
    rock.position.set(x, y, z);
    boss.add(rock);
  }
  for (const s of [-1, 1]) {
    const tusk = new Mesh(new ConeGeometry(0.2, 1.1, 6), iron);
    tusk.position.set(s * 0.62, 1.35, 2.15);
    tusk.rotation.set(0.9, 0, -s * 0.5);
    boss.add(tusk);
    const eye = new Mesh(new SphereGeometry(0.14, 8, 6), new MeshBasicMaterial({ color: '#ffb020', toneMapped: false }));
    eye.position.set(s * 0.42, 1.85, 1.95);
    boss.add(eye);
  }
  boss.visible = false;
  root.add(boss);

  /* ---------- 5 Boss còn lại, phân thân, đồng minh ---------- */
  const bossModels = new Map<BossId, BossModel>();
  const bossModel = (id: Exclude<BossId, 'iron_fang'>) => {
    let model = bossModels.get(id);
    if (!model) {
      model = createBossModel(id);
      root.add(model.group);
      bossModels.set(id, model);
    }
    return model;
  };
  const shades = [crowKing(true), crowKing(true)];
  shades.forEach((s) => root.add(s.group));
  const allies = inst(wolfGeo(), lit({ emissive: '#3a6a8a' }), 4, true);
  // khói kén đen bám theo thân thật của Hắc Nha
  const cocoons = inst(ball(0.42, 1), new MeshBasicMaterial({ color: '#12081c', transparent: true, opacity: 0.72, depthWrite: false }), 24);
  const iceBlocks = inst(new OctahedronGeometry(1, 0), new MeshLambertMaterial({ color: '#bfefff', emissive: '#2a7aa0', transparent: true, opacity: 0.55, depthWrite: false }), 8);
  const freezeRings = inst(new RingGeometry(1.25, 1.55, 32).rotateX(-Math.PI / 2), flat('#8ff0ff', 0.95), 8);
  const trapRing = inst(new RingGeometry(EMERGENCY_TRAP.radius - 0.35, EMERGENCY_TRAP.radius, 12).rotateX(-Math.PI / 2), flat('#8dff9a', 0.95), 2);
  const bombs = inst(ball(0.26, 1), new MeshBasicMaterial({ color: '#ff5a78', toneMapped: false }), 64);
  const quadrant = (q: number) => new CircleGeometry(16.5, 32, -((q + 1) * Math.PI) / 2, Math.PI / 2).rotateX(-Math.PI / 2);
  const lockMat = flat('#6a18c0', 0.4);
  const locks = [0, 1, 2, 3].map((q) => {
    const m = new Mesh(quadrant(q), lockMat);
    m.position.y = COURT_TOP + 0.06;
    m.visible = false;
    m.renderOrder = 2;
    root.add(m);
    return m;
  });
  // 5 tia sáng Nhật Thạch khi Dạ Thực tan
  const beams = ['#ffcf5a', '#fff08a', '#ff8a3d', '#ffa8c4', '#a9c4ff'].map((c) => {
    const m = new Mesh(new CylinderGeometry(0.75, 0.3, 1, 12, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5), flat(c, 0.88, { depthTest: false }));
    m.visible = false;
    root.add(m);
    return m;
  });
  const flare = new Sprite(new SpriteMaterial({ map: tex.glow, color: '#fff4c8', transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending }));
  flare.visible = false;
  root.add(flare);
  let beamAge = 9;
  const beamTarget = new Vector3();
  // sóng kỹ năng (khiên, trăng, dược thảo…) dùng chung một vòng loang
  const waveMat = flat('#ffffff', 0, { blending: AdditiveBlending });
  const waveRing = new Mesh(new RingGeometry(0.72, 1, 64).rotateX(-Math.PI / 2), waveMat);
  waveRing.visible = false;
  root.add(waveRing);
  let wave = { age: 9, radius: 1 };
  const ripple = (x: number, z: number, color: string, radius: number) => {
    wave = { age: 0, radius };
    waveMat.color.set(color);
    waveRing.position.set(x, COURT_TOP + 0.12, z);
  };

  /* ---------- cảnh báo mặt đất ---------- */
  const strip = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5);
  const lanes = inst(strip, flat('#ff1408', 0.5), 12);
  const laneFill = inst(strip, flat('#ff5030', 0.72), 12);
  const laneEdges = inst(strip, flat('#ffd23f', 0.95), 24);
  lanes.renderOrder = 3;
  laneFill.renderOrder = 4;
  laneEdges.renderOrder = 5;
  const circles = inst(disc, flat('#ff2b1c', 0.26), 4);
  const circleRims = inst(new RingGeometry(0.93, 1, 48).rotateX(-Math.PI / 2), flat('#ff4a2a', 0.95), 4);
  const circleFill = inst(disc, flat('#ff6a3a', 0.45), 4);

  /* ---------- chiêu & vùng ---------- */
  const roarMat = flat('#ffd54a', 0.9, { blending: AdditiveBlending });
  const roar = new Mesh(new RingGeometry(0.78, 1, 64).rotateX(-Math.PI / 2), roarMat);
  const roarWall = new Mesh(new CylinderGeometry(1, 1, 1, 48, 1, true), flat('#ffc21a', 0.3, { blending: AdditiveBlending }));
  let roarAge = 9;
  const rainRing = inst(new RingGeometry(0.92, 1, 48).rotateX(-Math.PI / 2), flat('#ffd54a', 0.9), 4);
  const rainArrows = inst(model([
    part(new CylinderGeometry(0.04, 0.04, 1, 5), '#f3dfae', [0, 0.5, 0]),
    part(new ConeGeometry(0.1, 0.26, 5), '#ffffff', [0, 0, 0], [Math.PI, 0, 0]),
    part(new BoxGeometry(0.2, 0.24, 0.02), '#e4611f', [0, 0.95, 0]),
  ], false), new MeshBasicMaterial({ vertexColors: true, toneMapped: false }), 128);
  const slashMat = flat('#ffb02a', 0, { blending: AdditiveBlending });
  const slash = new Mesh(new RingGeometry(0.85, 2.15, 32, 1, -Math.PI / 2 - 1.35, 2.7).rotateX(-Math.PI / 2), slashMat);
  root.add(roar, roarWall, slash);
  const zones = new Group();
  root.add(zones);
  let zoneOwner: NightState | null = null;

  /* ---------- hero ---------- */
  const lantern = new PointLight('#ffcf7a', 0, 9, 1.4);
  world.root.add(lantern); // thêm sẵn để số đèn không đổi khi vào trận
  const trail = [0, 1, 2, 3].map(() => {
    const s = new Sprite(new SpriteMaterial({ map: tex.glow, color: '#ffa62a', transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending }));
    s.scale.setScalar(2);
    root.add(s);
    return s;
  });
  let trailIndex = 0;
  const marker = new Mesh(new RingGeometry(0.72, 0.9, 32).rotateX(-Math.PI / 2), flat('#8ff7ff', 0.85));
  root.add(marker);

  /* ---------- số sát thương & hạt nổ (pool) ---------- */
  const numberMaps = new Map<string, CanvasTexture>();
  const numberMap = (text: string, color: string) => {
    const key = text + color;
    let map = numberMaps.get(key);
    if (map) return map;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 64;
    const g = c.getContext('2d')!;
    g.font = 'bold 42px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 8;
    g.strokeStyle = '#25120a';
    g.strokeText(text, 64, 34);
    g.fillStyle = color;
    g.fillText(text, 64, 34);
    map = new CanvasTexture(c);
    map.colorSpace = SRGBColorSpace;
    if (numberMaps.size < 160) numberMaps.set(key, map);
    return map;
  };
  const numbers = Array.from({ length: 18 }, () => {
    const s = new Sprite(new SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false }));
    s.visible = false;
    s.renderOrder = 8;
    root.add(s);
    return { s, age: 9 };
  });
  let numberNext = 0;
  const floatText = (text: string, color: string, x: number, y: number, z: number, size = 1) => {
    const n = numbers[numberNext++ % numbers.length]!;
    n.s.material.map = numberMap(text, color);
    n.s.material.needsUpdate = true;
    n.s.position.set(x, y, z);
    n.s.scale.set(1.9 * size, 0.95 * size, 1);
    n.s.visible = true;
    n.age = 0;
  };

  const PARTS = 240;
  const pPos = new Float32Array(PARTS * 3).fill(-50);
  const pCol = new Float32Array(PARTS * 3);
  const pVel = new Float32Array(PARTS * 3);
  const pLife = new Float32Array(PARTS);
  const pGeo = new BufferGeometry().setAttribute('position', new BufferAttribute(pPos, 3)).setAttribute('color', new BufferAttribute(pCol, 3));
  const points = new Points(pGeo, new PointsMaterial({ map: tex.glow, size: 0.75, vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending }));
  points.frustumCulled = false;
  root.add(points);
  let pNext = 0;
  const tmpColor = new Color();
  const burst = (x: number, y: number, z: number, color: string, n: number, speed = 4) => {
    tmpColor.set(color);
    for (let k = 0, m = Math.ceil(n * density); k < m; k++) {
      const i = pNext++ % PARTS;
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      pPos.set([x, y, z], i * 3);
      pVel.set([Math.cos(a) * v, Math.random() * speed, Math.sin(a) * v], i * 3);
      pCol.set([tmpColor.r, tmpColor.g, tmpColor.b], i * 3);
      pLife[i] = 0.3 + Math.random() * 0.4;
    }
  };

  /* ---------- va chạm nặng: chớp trắng + vòng bụi đất; pháo hoa lá sáng ---------- */
  const impacts = Array.from({ length: 6 }, () => {
    const spark = new Sprite(new SpriteMaterial({ map: tex.glow, color: '#ffffff', transparent: true, depthWrite: false, blending: AdditiveBlending }));
    const dust = new Mesh(new RingGeometry(0.55, 1, 28).rotateX(-Math.PI / 2), flat('#d8b98c', 0));
    spark.visible = dust.visible = false;
    root.add(spark, dust);
    return { spark, dust, age: 9, size: 1 };
  });
  let impactNext = 0;
  const impact = (x: number, z: number, size: number) => {
    const i = impacts[impactNext++ % impacts.length]!;
    const y = groundHeight(x, z);
    i.age = 0;
    i.size = size;
    i.spark.position.set(x, y + 1, z);
    i.dust.position.set(x, y + 0.12, z);
  };
  const stepImpacts = (dt: number) => {
    for (const i of impacts) {
      i.age += dt;
      i.spark.visible = i.age < 0.14;
      i.spark.scale.setScalar(2.6 * i.size);
      i.spark.material.opacity = 1 - i.age / 0.14;
      i.dust.visible = i.age < 0.5;
      i.dust.scale.setScalar(i.size * (0.6 + i.age * 4));
      (i.dust.material as MeshBasicMaterial).opacity = 0.6 * Math.max(0, 1 - i.age / 0.5);
    }
  };
  /** vệt lá / tàn lửa tỏa theo vòng quanh chiêu */
  const trailRing = (x: number, z: number, radius: number, colors: readonly string[]) => {
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      const px = x + Math.cos(a) * radius * 0.6;
      const pz = z + Math.sin(a) * radius * 0.6;
      burst(px, groundHeight(px, pz) + 0.6, pz, colors[k % colors.length]!, 4, 3);
    }
  };
  let fireworks: { wait: number; x: number; y: number; z: number; color: string }[] = [];
  const celebrate = () => {
    fireworks = Array.from({ length: 9 }, (_, i) => ({
      wait: i * 0.07, x: (Math.random() - 0.5) * 14, y: 6 + Math.random() * 6, z: (Math.random() - 0.3) * 8, color: ['#ffe27a', '#9dff8a', '#ffb0c4', '#a9d4ff'][i % 4]!,
    }));
  };
  const stepFireworks = (dt: number) => {
    for (const f of fireworks) {
      f.wait -= dt;
      if (f.wait <= 0) burst(f.x, f.y, f.z, f.color, 26, 5);
    }
    fireworks = fireworks.filter((f) => f.wait > 0);
  };
  let density = 1;

  /* ---------- ghi instance ---------- */
  const dummy = new Object3D();
  const color = new Color();
  const forward = new Vector3(0, 0, 1);
  const dirV = new Vector3();
  const quat = new Quaternion();
  const matrix = new Matrix4();
  const put = (m: InstancedMesh, x: number, y: number, z: number, yaw = 0, sx = 1, sy = sx, sz = sx, tint = 1) => {
    if (m.count >= m.instanceMatrix.count) return;
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    m.setMatrixAt(m.count, dummy.matrix);
    m.setColorAt(m.count, color.setRGB(tint, tint, tint));
    m.count++;
  };
  const healthBar = (camera: Camera, x: number, y: number, z: number, ratio: number, width: number, tone: string) => {
    if (barBg.count >= 96) return;
    dummy.position.set(x, y, z);
    dummy.quaternion.copy(camera.quaternion);
    dummy.scale.set(width + 0.08, 0.2, 1);
    dummy.updateMatrix();
    barBg.setMatrixAt(barBg.count++, dummy.matrix);
    const fill = Math.max(0.02, Math.min(1, ratio));
    dirV.set(1, 0, 0).applyQuaternion(camera.quaternion);
    dummy.position.addScaledVector(dirV, (-(1 - fill) * width) / 2);
    dummy.scale.set(width * fill, 0.13, 1);
    dummy.updateMatrix();
    barFill.setMatrixAt(barFill.count, dummy.matrix);
    barFill.setColorAt(barFill.count++, color.set(tone));
  };

  const all = [wolves, boars, martens, ghosts, stags, bats, wings, guardMeshes.wood, guardMeshes.iron, guardMeshes.hammer, shadows, hostileRings, eyes, stars,
    barBg, barFill, arrows, orbs, orbHalo, lanes, laneFill, laneEdges, circles, circleRims, circleFill, rainRing, rainArrows,
    allies, cocoons, iceBlocks, freezeRings, trapRing, bombs];
  let snare = { age: 99, x: 0, z: 0 };
  const EYE: Partial<Record<Enemy['kind'], [y: number, z: number, gap: number]>> = {
    shadow_wolf: [0.89, 0.69, 0.11], bat: [0.04, 0.3, 0.1], boar: [0.86, 1.0, 0.18], smoke_marten: [0.62, 0.72, 0.09], ash_stag: [1.8, 0.92, 0.1],
  };
  const BAT_HEIGHT = 3.1;
  let shake = 0;

  function buildZones(state: NightState) {
    for (const child of [...zones.children]) {
      (child as Mesh).geometry.dispose();
      ((child as Mesh).material as Material).dispose();
      zones.remove(child);
    }
    const add = (geo: BufferGeometry, material: Material, x: number, z: number, y = 0.05) => {
      const m = new Mesh(geo, material);
      m.position.set(x, groundHeight(x, z) + y, z);
      zones.add(m);
    };
    for (const t of state.structures) {
      if (t.hp <= 0) continue;
      const top = t.level === 3;
      if (t.id === 'rabbit_trap') {
        if (top && t.branch === 'b') {
          add(new CircleGeometry(3.2, 40).rotateX(-Math.PI / 2), flat('#f5a81c', 0.45), t.zoneX, t.zoneZ);
          add(new RingGeometry(2.9, 3.2, 40).rotateX(-Math.PI / 2), flat('#ffd257', 0.8), t.zoneX, t.zoneZ, 0.06);
        } else if (top) {
          add(new CircleGeometry(2.6, 10).rotateX(-Math.PI / 2), flat('#7ee04a', 0.8, { wireframe: true }), t.zoneX, t.zoneZ, 0.08);
          add(new RingGeometry(2.45, 2.65, 10).rotateX(-Math.PI / 2), flat('#4c8f34', 0.95), t.zoneX, t.zoneZ, 0.07);
        } else add(new RingGeometry(0.9, 1.2, 10).rotateX(-Math.PI / 2), flat('#c99a52', 0.95), t.zoneX, t.zoneZ);
      } else if (t.id === 'lumber_mill' && top && t.branch === 'b') {
        add(new CircleGeometry(2.3, 24).rotateX(-Math.PI / 2), flat('#8a3d08', 0.75), t.zoneX, t.zoneZ);
        add(new CircleGeometry(1.4, 16).rotateX(-Math.PI / 2), flat('#ff9a1f', 0.55, { blending: AdditiveBlending }), t.zoneX, t.zoneZ, 0.07);
      } else if (t.id === 'berry_garden' && top && t.branch === 'b') {
        add(new CircleGeometry(5.5, 48).rotateX(-Math.PI / 2), flat('#5fe0c0', 0.1), t.x, t.z);
        add(new RingGeometry(5.3, 5.5, 48).rotateX(-Math.PI / 2), flat('#8ff7da', 0.45), t.x, t.z, 0.06);
      }
    }
  }

  return {
    setActive(on: boolean) {
      root.visible = on;
      if (on) return;
      lantern.intensity = 0;
      zoneOwner = null;
      shake = 0;
      world.releaseFox();
    },
    event(e: NightEvent, state: NightState) {
      const y = groundHeight(e.x, e.z);
      switch (e.type) {
        case 'hit':
          if (e.n >= 18) floatText(String(e.n), '#fff2d0', e.x + (Math.random() - 0.5) * 0.6, y + 2.1, e.z, e.n >= 40 ? 1.1 : 0.7);
          burst(e.x, y + 0.9, e.z, '#ffcf6a', 3, 2.5);
          break;
        case 'kill':
          burst(e.x, y + 0.7, e.z, '#8a6ad0', 12);
          floatText(`+${e.n}`, '#ff8d7a', e.x, y + 2.6, e.z, 0.9);
          break;
        case 'roar':
          trailRing(e.x, e.z, ROAR.radius, ['#ffb02a', '#9dd65a', '#ff7a2a']);
          roarAge = 0;
          roar.position.set(e.x, COURT_TOP + 0.1, e.z);
          roarWall.position.copy(roar.position);
          shake = Math.max(shake, 0.25);
          break;
        case 'rainTick':
          burst(e.x, y + 0.2, e.z, '#ffe08a', 10, 3);
          break;
        case 'thud':
          impact(e.x, e.z, 1.4);
          burst(e.x, y + 0.4, e.z, '#d9b98a', 16);
          shake = Math.max(shake, 0.2);
          break;
        case 'stomp':
          burst(e.x, y + 0.3, e.z, '#e2a070', 60, 8);
          shake = Math.max(shake, 0.5);
          break;
        case 'drum':
          shake = Math.max(shake, Math.min(0.3, 0.06 + e.n * 0.003));
          burst(0, 1.6, 3, '#ff7a4a', 2, 3);
          break;
        case 'interrupt':
          floatText('✦', '#ffe95c', e.x, y + 3, e.z, 1.6);
          break;
        case 'steal':
          floatText(`-${e.n}`, '#ff6a5a', e.x, y + 2.4, e.z, 1.3);
          break;
        case 'refund':
          floatText(`+${e.n}`, '#7dff8a', e.x, y + 2.8, e.z, 1.4);
          break;
        case 'trap':
          burst(e.x, y + 0.3, e.z, '#b8ff7a', 18);
          break;
        case 'repair':
          burst(e.x, 1.6, e.z || 3, '#8dffb0', 30, 3);
          break;
        case 'bell':
          burst(0, 2.5, 0, '#ffe27a', 50, 9);
          break;
        case 'collapse':
          burst(e.x, y + 0.8, e.z, '#c9a06a', 40, 6);
          shake = Math.max(shake, 0.3);
          break;
        case 'quake':
          impact(e.x, e.z, 1.8);
          trailRing(e.x, e.z, QUAKE.radius, ['#d9b98a', '#ffb45a']);
          ripple(e.x, e.z, '#ffb45a', QUAKE.radius);
          burst(e.x, y + 0.3, e.z, '#d9b98a', 60, 9);
          shake = Math.max(shake, 0.45);
          break;
        case 'bastion':
          ripple(0, 0, '#ffe27a', 9);
          burst(0, 2.5, 3, '#ffe27a', 30, 5);
          break;
        case 'moon':
          trailRing(e.x, e.z, MOON.radius, ['#dff0ff', '#a9d4ff']);
          ripple(e.x, e.z, '#a9d4ff', MOON.radius);
          burst(e.x, y + 2, e.z, '#dff0ff', 50, 8);
          break;
        case 'wings':
          ripple(0, 0, '#dff0ff', 10);
          break;
        case 'herb':
          ripple(e.x, e.z, '#8dffb0', 8);
          burst(e.x, y + 1, e.z, '#8dffb0', 30, 4);
          break;
        case 'snare':
          snare = { age: 0, x: e.x, z: e.z };
          burst(e.x, y + 0.3, e.z, '#b8ff7a', 24);
          break;
        case 'summon':
          burst(e.x, y + 1.4, e.z, '#b06bff', 30, 5);
          break;
        case 'mist':
          ripple(e.x, e.z, '#c9b8ff', 8);
          break;
        case 'blink':
          burst(e.x, y + 1, e.z, '#9a8fb0', 40, 5);
          break;
        case 'freeze':
          burst(e.x, y + 2, e.z, '#bfefff', 30, 6);
          shake = Math.max(shake, 0.2);
          break;
        case 'phase':
          ripple(e.x, e.z, '#ff6ad0', 10);
          shake = Math.max(shake, 0.4);
          break;
        case 'cocoon':
          burst(e.x, y + 1.4, e.z, '#ff6a5a', 60, 8);
          floatText('✦', '#ffffff', e.x, y + 3.6, e.z, 2);
          shake = Math.max(shake, 0.3);
          break;
        case 'shards':
          beamAge = 0;
          beamTarget.set(e.x, 2.7, e.z);
          shake = Math.max(shake, 0.6);
          break;
        case 'shield':
          // Heo Rừng húc vào Gấu Khiên
          if (state.enemies.some((o) => o.alive && o.kind === 'boar' && Math.hypot(o.x - e.x, o.z - e.z) < 2.2)) impact(e.x, e.z, 0.8);
          break;
        case 'rain':
          trailRing(e.x, e.z, RAIN.radius, ['#ff8a2a', '#ffd54a']);
          break;
        case 'won':
          celebrate();
          break;
        case 'heroUp':
          burst(e.x, y + 1, e.z, '#ffe08a', 30);
          break;
        default:
          break;
      }
      void state;
    },
    update(state: NightState, time: number, dt: number, camera: Camera) {
      root.visible = true;
      if (zoneOwner !== state) {
        zoneOwner = state;
        buildZones(state);
      }
      for (const m of all) m.count = 0;
      boss.visible = false;
      for (const m of bossModels.values()) m.group.visible = false;
      shades.forEach((s) => (s.group.visible = false));
      let shadeIndex = 0;

      for (const e of state.enemies) {
        if (!e.alive) continue;
        const gy = groundHeight(e.x, e.z);
        const flash = e.flash > 0 ? 3.2 : 1;
        const moving = e.stun <= 0 && e.root <= 0 && e.state !== 'windup';
        const bob = moving ? Math.abs(Math.sin(time * 9 + e.id * 1.7)) : 0;
        const special = e.kind === 'crow_shade' ? shades[shadeIndex++ % shades.length]! : isBoss(e.kind) && e.kind !== 'iron_fang' ? bossModel(e.kind) : null;
        const radius = special ? special.radius : e.kind === 'iron_fang' ? 2.4 : e.kind === 'boar' ? 1 : e.kind === 'ash_stag' ? 0.85 : 0.62;
        if (e.kind !== 'smoke_marten' || e.revealed) {
          put(shadows, e.x, gy + 0.03, e.z, 0, radius * (e.kind === 'bat' ? 0.9 : 1));
          put(hostileRings, e.x, gy + 0.05, e.z, 0, radius * 1.12);
        }
        let y = gy + bob * 0.18;
        if (e.kind === 'bat') {
          const low = Math.hypot(e.x, e.z) < 5.2 ? 1.4 : BAT_HEIGHT;
          y = gy + low + Math.sin(time * 5 + e.id) * 0.25;
          put(bats, e.x, y, e.z, e.yaw, 1.2, 1.2, 1.2, flash);
          put(wings, e.x, y, e.z, e.yaw, 1.25, Math.sin(time * 18 + e.id) * 2.4, 1.25);
        } else if (special) {
          const busy = e.state !== 'walk';
          special.group.visible = true;
          special.group.position.set(e.x, gy, e.z);
          special.group.rotation.y = e.yaw;
          special.material.emissive.set(e.flash > 0 ? '#b0a0a0' : e.exposed > 0 ? '#7a3010' : e.kind === 'eclipse_beast' ? '#2a0c4a' : '#161020');
          special.update(time + e.id, busy);
          if (e.cocoon > 0) {
            for (let i = 0; i < 9; i++) {
              const back = i * 0.38;
              const a = time * 3 + i * 1.7;
              put(cocoons, e.x - Math.sin(e.yaw) * back + Math.cos(a) * 1.1, gy + 1.2 + Math.sin(a * 1.3) * 0.5, e.z - Math.cos(e.yaw) * back + Math.sin(a) * 1.1, a, 1 - i * 0.07);
            }
          }
          if (e.state === 'blink') {
            put(circleRims, e.x, gy + 0.08, e.z, 0, 2.4);
            put(circleFill, e.x, gy + 0.07, e.z, 0, 2.4 * Math.max(0, 1 - e.timer / 1.6));
          }
        } else if (e.kind === 'iron_fang') {
          boss.visible = true;
          boss.position.set(e.x, y, e.z);
          boss.rotation.set(e.state === 'windup' || e.state === 'stomp' ? -0.14 + Math.sin(time * 40) * 0.03 : 0, e.yaw, 0);
          bossMat.emissive.set(e.flash > 0 ? '#b0a0a0' : e.exposed > 0 ? '#7a3010' : '#1d1826');
        } else {
          const mesh = e.kind === 'shadow_wolf' ? wolves : e.kind === 'boar' ? boars : e.kind === 'ash_stag' ? stags : e.revealed ? martens : ghosts;
          const lean = e.state === 'windup' ? Math.sin(time * 38) * 0.07 : 0;
          put(mesh, e.x + lean, y, e.z, e.yaw, 1.3, 1.3, e.state === 'charge' ? 1.55 : 1.3, flash);
        }
        const eye = EYE[e.kind];
        if (eye && (e.kind !== 'smoke_marten' || e.revealed)) {
          const k = e.kind === 'bat' ? 1.2 : 1.3;
          const sin = Math.sin(e.yaw);
          const cos = Math.cos(e.yaw);
          for (const s of [-eye[2], eye[2]]) put(eyes, e.x + (sin * eye[1] + cos * s) * k, y + eye[0] * k, e.z + (cos * eye[1] - sin * s) * k);
        }
        if (e.stun > 0 || e.exposed > 0.3) {
          const h = special ? special.height : e.kind === 'iron_fang' ? 4.3 : e.kind === 'ash_stag' ? 3 : e.kind === 'bat' ? BAT_HEIGHT + 1 : 1.9;
          for (let i = 0; i < 3; i++) {
            const a = time * 5 + (i * Math.PI * 2) / 3;
            put(stars, e.x + Math.cos(a) * 0.55, gy + h, e.z + Math.sin(a) * 0.55, a);
          }
        }
        if (e.hp < e.maxHp && !isBoss(e.kind) && e.kind !== 'crow_shade' && (e.kind !== 'smoke_marten' || e.revealed))
          healthBar(camera, e.x, y + (e.kind === 'bat' ? 0.85 : e.kind === 'ash_stag' ? 3 : 1.75), e.z, e.hp / e.maxHp, e.kind === 'boar' ? 1.5 : 1, '#ff5a44');
        if (e.state === 'windup' || e.state === 'charge') {
          const len = Math.hypot(e.tx - e.x, e.tz - e.z);
          const yaw = Math.atan2(e.tx - e.x, e.tz - e.z);
          const width = e.kind === 'iron_fang' ? 3.2 : 1.5;
          put(lanes, e.x, COURT_TOP + 0.05, e.z, yaw, width, 1, len);
          const total = e.kind === 'iron_fang' ? BOSS_WINDUP : CHARGE_WINDUP;
          const f = e.state === 'windup' ? 1 - e.timer / total : 1;
          put(laneFill, e.x, COURT_TOP + 0.07, e.z, yaw, width * 0.8, 1, len * f);
          for (const side of [-width / 2, width / 2]) put(laneEdges, e.x + Math.cos(yaw) * side, COURT_TOP + 0.09, e.z - Math.sin(yaw) * side, yaw, 0.16, 1, len);
        }
        if (e.state === 'stomp') {
          put(circles, e.tx, COURT_TOP + 0.05, e.tz, 0, STOMP.radius);
          put(circleRims, e.tx, COURT_TOP + 0.08, e.tz, 0, STOMP.radius);
          put(circleFill, e.tx, COURT_TOP + 0.07, e.tz, 0, STOMP.radius * (1 - e.timer / STOMP.windup));
          // đá rơi xuống đúng vòng cảnh báo
          for (let i = 0; i < 4; i++) put(stars, e.tx + Math.cos(i * 1.8) * 2, 1 + e.timer * 5 + i * 0.4, e.tz + Math.sin(i * 1.8) * 2, time, 3);
        }
      }

      for (const g of state.guards) {
        if (g.hp <= 0) continue;
        if (g.ally) {
          const ay = groundHeight(g.x, g.z);
          put(shadows, g.x, ay + 0.03, g.z, 0, 0.7);
          put(allies, g.x, ay + (g.cooldown > 0.75 ? 0.14 : 0), g.z, g.yaw, 1.4, 1.4, 1.4, g.flash > 0 ? 2.6 : 1.8);
          if (g.hp < g.maxHp) healthBar(camera, g.x, ay + 2, g.z, g.hp / g.maxHp, 0.9, '#7fd8ff');
          continue;
        }
        const mesh = g.iron ? guardMeshes.iron : g.hammer ? guardMeshes.hammer : guardMeshes.wood;
        const gy = groundHeight(g.x, g.z);
        put(shadows, g.x, gy + 0.03, g.z, 0, 0.6);
        put(mesh, g.x, gy + (g.cooldown > 0.75 ? 0.14 : 0), g.z, g.yaw, 1.05, 1.05, 1.05, g.flash > 0 ? 2.6 : 1);
        if (g.hp < g.maxHp) healthBar(camera, g.x, gy + 2, g.z, g.hp / g.maxHp, 0.9, '#6fe06a');
      }
      for (const t of state.structures) {
        if (t.hp > 0 && t.hp < t.maxHp && t.id !== 'rabbit_trap') healthBar(camera, t.x, COURT_TOP + (t.id === 'owl_tower' ? 4.8 : 2.6), t.z, t.hp / t.maxHp, 1.6, '#ffd24a');
      }

      for (const s of state.shots) {
        if (!s.alive) continue;
        if (s.hostile) {
          put(orbs, s.x, s.y, s.z);
          put(orbHalo, s.x, s.y, s.z, 0, 1 + Math.sin(time * 20) * 0.15);
          continue;
        }
        if (arrows.count >= 128) continue;
        dirV.set(s.tx - s.x, s.ty - s.y, s.tz - s.z).normalize();
        quat.setFromUnitVectors(forward, dirV);
        matrix.compose(dummy.position.set(s.x, s.y, s.z), quat, dummy.scale.set(1.2, 1.2, 1.2));
        arrows.setMatrixAt(arrows.count++, matrix);
      }
      // tháp bị đóng băng hoặc khóa, và cảnh báo trước khi đóng băng
      for (const t of state.structures) {
        if (t.hp <= 0) continue;
        if (isDisabled(state, t)) put(iceBlocks, t.x, COURT_TOP + 1.7, t.z, 0.4, 1.35, 2.2, 1.35, t.frozen > 0 ? 1 : 0.35);
        if (state.frostTargets.includes(t.plot)) put(freezeRings, t.x, COURT_TOP + 0.1, t.z, time, 1 + Math.sin(time * 14) * 0.08);
      }
      if (state.boss?.alive && state.boss.state === 'freeze') {
        put(circleRims, state.boss.x, COURT_TOP + 0.09, state.boss.z, 0, 3);
        put(circleFill, state.boss.x, COURT_TOP + 0.07, state.boss.z, 0, 3 * (1 - state.boss.timer / STAG.windup));
      }
      locks.forEach((m, q) => (m.visible = state.lock?.quadrant === q));
      if (state.lock) lockMat.opacity = state.lock.windup > 0 ? 0.16 + Math.abs(Math.sin(time * 16)) * 0.24 : 0.52;
      snare.age += dt;
      if (snare.age < 3) put(trapRing, snare.x, groundHeight(snare.x, snare.z) + 0.1, snare.z, snare.age);

      for (const r of state.rains) {
        const gy = groundHeight(r.x, r.z);
        const bomb = r.kind === 'bomb';
        const spread = (bomb ? BOMBS.radius : RAIN.radius) * state.mods.skillRadius;
        put(rainRing, r.x, gy + 0.08, r.z, 0, spread);
        for (let i = 0; i < (bomb ? 14 : 28); i++) {
          const a = i * 2.39996;
          const d = Math.sqrt((i + 0.5) / (bomb ? 14 : 28)) * spread * 0.95;
          const phase = r.time * 2.6 - (i % 7) * 0.11;
          if (phase < 0) continue;
          const fall = Math.min(1, phase % 1.35);
          put(bomb ? bombs : rainArrows, r.x + Math.cos(a) * d, gy + 0.1 + (1 - fall) * 9, r.z + Math.sin(a) * d, a, 1.15);
        }
      }

      roarAge += dt;
      roar.visible = roarWall.visible = roarAge < 0.55;
      if (roar.visible) {
        const f = Math.min(1, roarAge / 0.4);
        roar.scale.setScalar(Math.max(0.1, ROAR.radius * f));
        roarWall.scale.set(ROAR.radius * f, 1.6 * (1 - roarAge / 0.55), ROAR.radius * f);
        roarMat.opacity = 0.95 * (1 - roarAge / 0.55);
      }

      stepImpacts(dt);
      stepFireworks(dt);
      wave.age += dt;
      waveRing.visible = wave.age < 0.7;
      if (waveRing.visible) {
        waveRing.scale.setScalar(Math.max(0.1, wave.radius * Math.min(1, wave.age / 0.45)));
        waveMat.opacity = 0.9 * (1 - wave.age / 0.7);
      }
      beamAge += dt;
      const lit5 = beamAge < 3;
      flare.visible = lit5;
      beams.forEach((m, i) => {
        m.visible = lit5;
        if (!lit5) return;
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        // tia xuất phát quanh Cây Sồi, hội tụ vào lõi
        m.position.set(beamTarget.x + Math.cos(a) * 8.5, 6.5, beamTarget.z + Math.sin(a) * 8.5);
        const len = m.position.distanceTo(beamTarget) * Math.min(1, beamAge / 0.35);
        m.lookAt(beamTarget);
        const thick = 1 + Math.sin(time * 18 + i) * 0.18;
        m.scale.set(thick, thick, Math.max(0.1, len));
      });
      if (lit5) {
        flare.position.copy(beamTarget);
        flare.scale.setScalar(3 + Math.min(1, beamAge) * 4);
        flare.material.opacity = Math.min(1, 3 - beamAge);
      }

      // tướng
      const h = state.hero;
      const hy = groundHeight(h.x, h.z);
      world.driveFox(h.x, hy + 0.03, h.z, h.yaw, h.down > 0 ? Math.PI / 2 : h.moving ? Math.sin(time * 14) * 0.08 : 0, h.moving && h.down <= 0 ? 0.2 : 0);
      marker.visible = h.down <= 0;
      marker.position.set(h.x, hy + 0.06, h.z);
      lantern.position.set(h.x, hy + 3, h.z);
      lantern.intensity = 14;
      if (h.hp < h.maxHp && h.down <= 0) healthBar(camera, h.x, hy + 2.9, h.z, h.hp / h.maxHp, 1.6, '#66f07a');
      if (h.down > 0) floatingZ(h.x, hy, h.z, time);
      slashMat.opacity = Math.max(0, h.swing / 0.22) * 0.95;
      slash.visible = slashMat.opacity > 0.01;
      slash.position.set(h.x, hy + 0.75, h.z);
      slash.rotation.y = h.yaw + Math.PI + (h.combo === 2 ? -0.5 : h.combo === 1 ? 0.5 : 0) * (h.swing / 0.22);
      slash.scale.setScalar(h.combo === 3 ? 1.3 : 1);
      if (h.dashTime > 0) {
        const s = trail[trailIndex++ % trail.length]!;
        s.position.set(h.x, hy + 0.9, h.z);
        s.material.opacity = 0.85;
      }
      for (const s of trail) s.material.opacity = Math.max(0, s.material.opacity - dt * 3);

      for (const n of numbers) {
        if (!n.s.visible) continue;
        n.age += dt;
        n.s.position.y += dt * 1.6;
        n.s.material.opacity = 1 - Math.max(0, n.age - 0.4) * 3;
        if (n.age > 0.72) n.s.visible = false;
      }
      for (let i = 0; i < PARTS; i++) {
        if (pLife[i]! <= 0) continue;
        pLife[i]! -= dt;
        pVel[i * 3 + 1]! -= 9 * dt;
        for (let a = 0; a < 3; a++) pPos[i * 3 + a]! += pVel[i * 3 + a]! * dt;
        if (pLife[i]! <= 0) pPos[i * 3 + 1] = -50;
      }
      pGeo.attributes.position!.needsUpdate = pGeo.attributes.color!.needsUpdate = true;
      for (const m of all) {
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
      }
    },
    /** độ rung camera, tắt dần */
    shake(dt: number): number {
      shake = Math.max(0, shake - dt * 1.4);
      return shake;
    },
    /** xóa hiệu ứng còn đọng khi sang trận khác */
    reset() {
      beamAge = 9;
      snare.age = 99;
      wave.age = 9;
      fireworks = [];
      for (const i of impacts) i.age = 9;
    },
    setDensity(k: number) {
      density = k;
    },
    dispose() {
      numberMaps.forEach((m) => m.dispose());
    },
  };

  function floatingZ(x: number, y: number, z: number, time: number) {
    for (let i = 0; i < 3; i++) {
      const f = (time * 0.6 + i / 3) % 1;
      put(stars, x + f * 0.8, y + 1.2 + f * 1.6, z, time, 0.7 + f * 0.5);
    }
  }
}
