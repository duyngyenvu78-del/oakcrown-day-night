// Đảo thành: địa hình rừng, sân bát giác, 8 bãi đất, 4 lối mòn, 4 cửa hang, rừng và mắt sói.
import {
  AdditiveBlending, BoxGeometry, BufferAttribute, CanvasTexture, CircleGeometry, Color, ConeGeometry, CylinderGeometry, DodecahedronGeometry, DoubleSide,
  Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, PlaneGeometry, PointLight, Quaternion, RingGeometry,
  Shape, ShapeGeometry, SphereGeometry, SRGBColorSpace, Sprite, Vector3, type BufferGeometry, type Material,
} from 'three';
import { CAVE_DISTANCE, CAVE_VECTORS, COURT_RADIUS, COURT_TOP, PLOT_POSITIONS } from '../game/layout';
import type { BuildingId, CaveDir } from '../game/types';
import type { Biome } from './biomes';
import type { OakUpgrades } from '../game/oakTree';
import { createCastle, type Castle } from './castle';
import { facetClump, facetCone } from './foliage';
import { createKeyart } from './keyart';
import { bake, basic, glowSprite, groundObjectAt, lambert, mesh, Tinter } from './kit';
import { createBuildingModel } from './buildings';
import type { HeroId, ShardId } from '../game/types';
import { createHero } from './heroModels';
import { mulberry32 } from './random';
import type { Textures } from './textures';

export { groundObjectAt } from './kit';

export { CAVE_DISTANCE, CAVE_VECTORS, COURT_RADIUS, COURT_TOP, PLOT_POSITIONS } from '../game/layout';
export const PLOT_RADIUS = 1.25;
export const CAVE_DIRS: readonly CaveDir[] = ['north', 'east', 'south', 'west'];

const polar = (r: number, deg: number): [number, number] => [Math.cos((deg * Math.PI) / 180) * r, Math.sin((deg * Math.PI) / 180) * r];

export function terrainHeight(x: number, z: number): number {
  const r = Math.hypot(x, z);
  if (r <= 21) return 0;
  const ramp = Math.min(1, (r - 21) / 18);
  const far = Math.min(1, Math.max(0, (r - 38) / 70));
  const n = Math.sin(x * 0.09 + 1) * Math.cos(z * 0.11) * 1.5 + Math.sin((x + z) * 0.047) * 1.7 + 1.7;
  return ramp * ramp * (n * 0.8 + far * 8);
}

export interface World {
  root: Group;
  castle: Castle;
  caveLights: PointLight[];
  setBiome(b: Biome, instant: boolean): void;
  setActiveCaves(dirs: readonly CaveDir[]): void;
  setPlot(index: number | null, building: BuildingId): void;
  plots: { stakes: Group; mount: Group }[];
  setRunes(indices: readonly number[]): void;
  /** null: chế độ ngắm (mọi cửa đều có mắt sói); mảng: chỉ cửa bị cảnh báo mới sáng */
  setAlerts(dirs: readonly CaveDir[] | null): void;
  setHero(id: HeroId): void;
  /** Mảnh Nhật Thạch đã thu hồi, thắp sáng trên Cây Sồi */
  setShards(ids: readonly ShardId[]): void;
  setOak(up: OakUpgrades): void;
  setDensity(k: number): void;
  faceFox(target: readonly [number, number] | null): void;
  /** `entry_keyart`: sân khấu bìa (ẩn bãi đất, cửa hang, quái; 4 tướng đứng hàng đầu) */
  setStaging(keyart: boolean): void;
  /** combat điều khiển Vua Cáo; releaseFox trả về trước cổng */
  driveFox(x: number, y: number, z: number, yaw: number, roll: number, pitch: number): void;
  releaseFox(): void;
  /** torch 0..1, eyes 0..1 */
  update(time: number, dt: number, torch: number, eyes: number, motion: boolean): void;
}

function flagTexture(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#3a1608';
  // đầu sói: biểu tượng cảnh báo
  g.beginPath();
  [[10, 10], [24, 22], [40, 22], [54, 10], [52, 36], [32, 56], [12, 36]].forEach(([x, y], i) => (i ? g.lineTo(x!, y!) : g.moveTo(x!, y!)));
  g.fill();
  g.fillStyle = '#fff';
  for (const x of [23, 41]) g.fillRect(x - 4, 30, 8, 5);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

function instanced(geo: BufferGeometry, mat: Material, matrices: Matrix4[], colors?: Color[], shadow = true): InstancedMesh {
  const m = new InstancedMesh(geo, mat, matrices.length);
  matrices.forEach((mx, i) => m.setMatrixAt(i, mx));
  colors?.forEach((c, i) => m.setColorAt(i, c));
  m.castShadow = shadow;
  m.receiveShadow = shadow;
  m.computeBoundingSphere();
  return m;
}

const compose = (x: number, y: number, z: number, s: number, yaw = 0, sy = s) =>
  new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw), new Vector3(s, sy, s));

export function buildWorld(tex: Textures): World {
  const root = new Group();
  const tint = new Tinter();
  const rnd = mulberry32(20261229);

  /* ---------- địa hình ---------- */
  const terrain = new PlaneGeometry(460, 460, 150, 150);
  terrain.rotateX(-Math.PI / 2);
  const pos = terrain.attributes.position!;
  const shade = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, terrainHeight(x, z));
    const v = 0.92 + rnd() * 0.12;
    shade.set([v, v, v], i * 3);
  }
  terrain.setAttribute('color', new BufferAttribute(shade, 3));
  terrain.computeVertexNormals();
  const ground = mesh(terrain, tint.lambert((b) => b.grass, { map: tex.grass, vertexColors: true }));
  ground.castShadow = false;
  root.add(ground);
  // mảng cỏ đậm lệch tông, áp sát mặt đất
  const patchMat = tint.lambert((b) => b.grassPatch, { transparent: true, depthWrite: false, opacity: 0.35 });
  const patches: Matrix4[] = [];
  const disc = new CircleGeometry(1, 14).rotateX(-Math.PI / 2);
  for (let i = 0; i < 90; i++) {
    const [x, z] = polar(12 + rnd() * 8.5, rnd() * 360);
    if (Math.min(Math.abs(x), Math.abs(z)) < 3) continue;
    patches.push(compose(x, 0.012 + rnd() * 0.006, z, 0.6 + rnd() * 1.3, rnd() * 6, 1));
  }
  root.add(instanced(disc, patchMat, patches, undefined, false));

  /* ---------- sân bát giác ---------- */
  const cobble = tint.lambert((b) => b.cobble, { map: tex.cobble });
  const court = mesh(new CylinderGeometry(COURT_RADIUS, COURT_RADIUS + 0.35, COURT_TOP, 8), cobble);
  court.rotation.y = Math.PI / 8;
  groundObjectAt(court, 0);
  root.add(court);
  const rimMat = tint.lambert((b) => b.rock);
  const ringStones: Matrix4[] = [];
  for (let i = 0; i < 46; i++) {
    const deg = (i / 46) * 360 + rnd() * 4;
    // chừa lối lên bậc thềm trước cổng
    if (Math.abs(deg - 90) < 27) continue;
    const [x, z] = polar(4.35 + (rnd() - 0.5) * 0.18, deg);
    ringStones.push(compose(x, COURT_TOP, z, 0.8 + rnd() * 0.5, rnd() * 6, 0.45 + rnd() * 0.3));
  }
  root.add(instanced(new DodecahedronGeometry(0.22, 0), rimMat, ringStones));

  /* ---------- tường thành thấp, chừa 4 cổng ---------- */
  const blocks: Matrix4[] = [];
  const merlons: Matrix4[] = [];
  const pillars: Matrix4[] = [];
  const corners = Array.from({ length: 8 }, (_, i) => polar(COURT_RADIUS - 0.45, 22.5 + i * 45));
  corners.forEach(([ax, az], i) => {
    const [bx, bz] = corners[(i + 1) % 8]!;
    const len = Math.hypot(bx - ax, bz - az);
    const yaw = -Math.atan2(bz - az, bx - ax);
    const n = Math.round(len / 0.95);
    for (let k = 0; k < n; k++) {
      const f = (k + 0.5) / n;
      const x = ax + (bx - ax) * f;
      const z = az + (bz - az) * f;
      if (Math.abs(x) < 1.9 || Math.abs(z) < 1.9) continue;
      blocks.push(compose(x, COURT_TOP, z, 1, yaw));
      if (k % 2 === 0) merlons.push(compose(x, COURT_TOP + 0.5, z, 1, yaw));
    }
    pillars.push(compose(ax, COURT_TOP, az, 1, yaw));
  });
  const based = (g: BufferGeometry) => {
    g.computeBoundingBox();
    return g.translate(0, -g.boundingBox!.min.y, 0);
  };
  root.add(
    instanced(based(new BoxGeometry(0.92, 0.5, 0.55)), rimMat, blocks),
    instanced(based(new BoxGeometry(0.45, 0.28, 0.55)), rimMat, merlons),
    instanced(based(new CylinderGeometry(0.42, 0.52, 1.15, 8)), rimMat, pillars),
    instanced(based(new ConeGeometry(0.55, 0.55, 8)).translate(0, 1.15, 0), lambert('#8a4b30'), pillars),
  );

  /* ---------- 4 lối mòn ---------- */
  const pathMat = tint.lambert((b) => b.path, { map: tex.path });
  const vergeMat = tint.lambert((b) => b.path, { map: tex.path, transparent: true, opacity: 0.55, depthWrite: false });
  const pebbles: Matrix4[] = [];
  const verges: Matrix4[] = [];
  const tufts: Matrix4[] = [];
  /** ô texture giữ cỡ thật, không kéo giãn theo chiều dài dải đất */
  const worldUv = (m: Mesh) => {
    const p = m.geometry.attributes.position!;
    const uv = m.geometry.attributes.uv!;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + m.position.x) / 3.4, (p.getZ(i) + m.position.z) / 3.4);
    return m;
  };
  for (const dir of CAVE_DIRS) {
    const [dx, dz] = CAVE_VECTORS[dir];
    const from = COURT_RADIUS * 0.9;
    const len = CAVE_DISTANCE - from;
    const strip = worldUv(mesh(new BoxGeometry(dx ? len : 2.7, 0.06, dz ? len : 2.7), pathMat, dx * (from + len / 2), 0, dz * (from + len / 2)));
    groundObjectAt(strip, 0);
    const inner = worldUv(mesh(new BoxGeometry(dx ? 7 : 2.1, 0.03, dz ? 7 : 2.1), pathMat, dx * 7, 0, dz * 7));
    groundObjectAt(inner, COURT_TOP);
    root.add(strip, inner);
    for (let d = from + 0.3; d < CAVE_DISTANCE - 1; d += 0.55) {
      for (const side of [-1.55, 1.55]) {
        const s = 0.7 + rnd() * 0.7;
        pebbles.push(compose(dx * d + (dz ? side : 0), 0, dz * d + (dx ? side : 0), s, rnd() * 6));
        const soft = side * (0.86 + rnd() * 0.1);
        verges.push(compose(dx * d + (dz ? soft : 0), 0.015 + rnd() * 0.004, dz * d + (dx ? soft : 0), 0.32 + rnd() * 0.3, rnd() * 6, 1));
        if (rnd() < 0.6) {
          const out = side * (1.15 + rnd() * 0.3);
          tufts.push(compose(dx * d + (dz ? out : 0), 0, dz * d + (dx ? out : 0), 0.7 + rnd() * 0.8, rnd() * 6));
        }
      }
    }
    // mép đất và cỏ len vào đoạn lối trong sân
    for (let d = 4.6; d < 10.4; d += 0.6) {
      for (const side of [-1.1, 1.1]) {
        verges.push(compose(dx * d + (dz ? side : 0), COURT_TOP + 0.04 + rnd() * 0.004, dz * d + (dx ? side : 0), 0.2 + rnd() * 0.22, rnd() * 6, 1));
        if (rnd() < 0.3) tufts.push(compose(dx * d + (dz ? side * 1.2 : 0), COURT_TOP, dz * d + (dx ? side * 1.2 : 0), 0.45 + rnd() * 0.35, rnd() * 6));
      }
    }
  }
  root.add(instanced(based(new DodecahedronGeometry(0.17, 0)), rimMat, pebbles));
  root.add(instanced(new CircleGeometry(1, 7).rotateX(-Math.PI / 2), vergeMat, verges, undefined, false));
  const blades = [[0, 0, 0], [0.11, 0.05, -0.5], [-0.1, 0.04, 0.5], [0.02, -0.11, 0.2]].map(([x, z, tilt]) => {
    const m = new Mesh(new ConeGeometry(0.05, 0.34, 3).translate(0, 0.17, 0));
    m.position.set(x!, 0, z!);
    m.rotation.set(z! * 2, 0, tilt!);
    return m;
  });
  const tuftGeo = bake(blades);
  blades.forEach((b) => b.geometry.dispose());
  root.add(instanced(tuftGeo, tint.lambert((b) => b.grassPatch, { flatShading: true }), tufts, undefined, false));

  /* ---------- 8 bãi đất ---------- */
  const soil = tint.lambert((b) => b.path, { map: tex.path });
  const post = lambert('#7a4c28');
  const runeColor = '#7ff3ff';
  interface Plot { group: Group; rune: Group; ghost: Group; stakes: Group; mount: Group }
  const plots: Plot[] = PLOT_POSITIONS.map(([x, z]) => {
    const group = new Group();
    group.position.set(x, COURT_TOP, z);
    group.add(mesh(new CylinderGeometry(PLOT_RADIUS, PLOT_RADIUS + 0.06, 0.12, 28), soil, 0, 0.06, 0));
    const stones: Matrix4[] = [];
    for (let i = 0; i < 18; i++) {
      const [sx, sz] = polar(PLOT_RADIUS + 0.06, i * 20);
      stones.push(compose(sx, 0, sz, 0.85 + rnd() * 0.4, rnd() * 6));
    }
    group.add(instanced(based(new DodecahedronGeometry(0.15, 0)), rimMat, stones));
    const stakes = new Group();
    for (const a of [45, 135, 225, 315]) {
      const [px, pz] = polar(PLOT_RADIUS * 0.72, a);
      const stake = mesh(new CylinderGeometry(0.07, 0.08, 0.32, 6), post, px, 0.12 + 0.16, pz);
      stakes.add(stake, mesh(new ConeGeometry(0.09, 0.14, 6), lambert('#e9b63a'), px, 0.51, pz));
    }
    group.add(stakes);
    const mount = new Group();
    mount.position.y = 0.12;
    group.add(mount);
    const rune = new Group();
    const runeMat = basic(runeColor, { transparent: true, opacity: 0.85, depthWrite: false, blending: AdditiveBlending, side: DoubleSide });
    for (const [a, b] of [[0.98, 1.1], [1.36, 1.46]] as const) rune.add(mesh(new RingGeometry(a, b, 40).rotateX(-Math.PI / 2), runeMat, 0, 0, 0, false));
    for (let i = 0; i < 8; i++) {
      const [rx, rz] = polar(1.23, i * 45);
      const glyph = mesh(new PlaneGeometry(0.14, 0.22).rotateX(-Math.PI / 2), runeMat, rx, 0, rz, false);
      glyph.rotation.y = (-i * Math.PI) / 4;
      rune.add(glyph);
    }
    const halo = glowSprite(tex.glow, runeColor, 3.4, 0.35);
    halo.position.y = 0.35;
    rune.add(halo);
    rune.position.y = 0.19;
    rune.visible = false;
    const ghost = new Group();
    ghost.position.y = 0.12;
    group.add(rune, ghost);
    root.add(group);
    return { group, rune, ghost, stakes, mount };
  });
  const ghostMat = basic('#8fe8ff', { transparent: true, opacity: 0.5, depthWrite: false });
  const ghosts = new Map<BuildingId, Group>();
  let ghostScale = 1;

  // mẫu dựng rồi đặt chạm đất, sau đó gộp geometry
  const prototype = (build: () => Mesh[][]): Mesh[][] => {
    const proto = new Group();
    const parts = build();
    parts.flat().forEach((m) => proto.add(m));
    groundObjectAt(proto, 0);
    return parts;
  };
  const m0 = new MeshBasicMaterial();
  const trunkMat = lambert('#7a5030');
  const at = (g: BufferGeometry, x: number, y: number, z: number) => mesh(g, m0, x, y, z);

  // bóng sói tro: dùng chung cho miệng hang và rặng cây
  const wolfParts = prototype(() => [[
    at(new SphereGeometry(0.55, 10, 8).scale(1, 0.85, 1.3), 0, 0.55, -0.25),
    at(new SphereGeometry(0.38, 10, 8), 0, 1.0, 0.38),
    at(new ConeGeometry(0.13, 0.38, 4), -0.22, 1.42, 0.32),
    at(new ConeGeometry(0.13, 0.38, 4), 0.22, 1.42, 0.32),
    at(new CylinderGeometry(0.13, 0.13, 0.5, 6), -0.28, 0.25, 0.2),
    at(new CylinderGeometry(0.13, 0.13, 0.5, 6), 0.28, 0.25, 0.2),
  ]])[0]!;
  const lurkerGeo = bake(wolfParts);
  const lurkerMat = basic('#151222', { transparent: true, opacity: 0 });

  /* ---------- cửa hang ---------- */
  const rockMat = tint.lambert((b) => b.rock);
  const darkRock = tint.lambert((b) => `#${new Color(b.rock).multiplyScalar(0.7).getHexString()}`);
  const voidMat = basic('#0b0710');
  const eyeMat = basic('#ff3b24', { transparent: true, toneMapped: false, fog: false });
  const flag = flagTexture();
  const flameMat = basic('#ffb038');
  const coreMat = basic('#fff0a8');
  const caveLights: PointLight[] = [];
  const caves: Group[] = [];
  const flames: Mesh[] = [];
  const flameGlows: Sprite[] = [];
  const banners = new Map<CaveDir, { mat: MeshLambertMaterial; geo: PlaneGeometry; active: boolean }>();
  const caveEyes: Group[] = [];
  const outerFlames: Mesh[] = [];
  const coolFlame = basic('#4f8fe0');
  const coolCore = basic('#bfe0ff');
  let alerts: readonly CaveDir[] | null = null;
  let foxYaw = -0.15;
  const hoodGeo = new DodecahedronGeometry(1, 1);
  for (const dir of CAVE_DIRS) {
    const [dx, dz] = CAVE_VECTORS[dir];
    const cave = new Group();
    cave.position.set(dx * CAVE_DISTANCE, 0, dz * CAVE_DISTANCE);
    cave.rotation.y = Math.atan2(-dx, -dz);
    const boulder = (x: number, y: number, z: number, s: number, m: Material = rockMat) => {
      const r = mesh(hoodGeo, m, x, y, z);
      r.scale.setScalar(s);
      r.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
      cave.add(r);
    };
    for (const sx of [-1, 1]) {
      boulder(sx * 2.35, 0.7, -0.7, 1.15, darkRock);
      boulder(sx * 1.6, 2.1, -1.2, 1.25);
      boulder(sx * 3.1, 0.35, -1.4, 0.95);
    }
    boulder(0, 2.6, -1.6, 1.6, darkRock);
    boulder(0, 0.9, -2.6, 2);
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * Math.PI;
      boulder(Math.cos(a) * 1.72, 0.2 + Math.sin(a) * 1.82, 0.15, 0.46, i % 2 ? rockMat : darkRock);
    }
    const mouth = new Shape();
    mouth.moveTo(-1.5, 0);
    mouth.absarc(0, 0.35, 1.5, Math.PI, 0, true);
    mouth.lineTo(1.5, 0);
    mouth.closePath();
    cave.add(mesh(new ShapeGeometry(mouth, 20), voidMat, 0, 0.01, 0.05, false));
    const eyes = new Group();
    for (const [ex, ey] of [[-0.55, 0.85], [0.6, 0.55], [0.05, 1.3]] as const) {
      for (const s of [-0.13, 0.13]) eyes.add(mesh(new SphereGeometry(0.065, 8, 6), eyeMat, ex + s, ey, 0.12, false));
      const g = glowSprite(tex.glow, '#ff2a1f', 0.85, 0.7);
      g.position.set(ex, ey, 0.2);
      eyes.add(g);
    }
    // hai con sói ló ra trước miệng hang, thấy được cả khi nhìn từ phía sau
    for (const [lx, lz] of [[-0.75, 1.9], [0.85, 2.6]] as const) {
      const lurker = new Group();
      lurker.add(mesh(lurkerGeo, lurkerMat, 0, 0, 0, false));
      for (const s of [-0.16, 0.16]) lurker.add(mesh(new SphereGeometry(0.13, 8, 6), eyeMat, s * 1.15, 1.16, 0.72, false));
      const g = glowSprite(tex.glow, '#ff2a1f', 1.9, 0.8);
      g.material.toneMapped = g.material.fog = false;
      lurker.scale.setScalar(1.25);
      g.position.set(0, 1.3, 0.45);
      lurker.add(g);
      lurker.position.set(lx, 0, lz);
      eyes.add(lurker);
    }
    cave.add(eyes);
    caveEyes.push(eyes);
    // hai trụ đuốc canh
    for (const sx of [-2.45, 2.45]) {
      const torch = new Group();
      torch.add(mesh(new CylinderGeometry(0.13, 0.18, 1.9, 8), post, 0, 0.95, 0), mesh(new CylinderGeometry(0.32, 0.17, 0.28, 8), lambert('#3d3430'), 0, 2, 0));
      const flame = new Group();
      const outer = mesh(new ConeGeometry(0.27, 0.72, 8), flameMat, 0, 0.36, 0, false);
      flame.add(outer, mesh(new ConeGeometry(0.13, 0.42, 6), coreMat, 0, 0.22, 0.14, false));
      outerFlames.push(outer);
      flame.position.y = 2.1;
      torch.add(flame);
      const g = glowSprite(tex.glow, '#ff8a2a', 3, 0.7);
      g.position.y = 2.45;
      torch.add(g);
      torch.position.set(sx, 0, 1.25);
      cave.add(torch);
      flames.push(flame as unknown as Mesh);
      flameGlows.push(g);
    }
    // cờ cảnh báo
    const pole = mesh(new CylinderGeometry(0.07, 0.09, 3.4, 6), post, -3.45, 1.7, 0.9);
    const geo = new PlaneGeometry(1.1, 1.25, 8, 4).translate(0.55, 0, 0);
    const mat = new MeshLambertMaterial({ map: flag, color: '#ffb02e', side: DoubleSide, emissive: '#3a1800' });
    cave.add(pole, mesh(geo, mat, -3.4, 2.7, 0.9));
    banners.set(dir, { mat, geo, active: false });
    const light = new PointLight('#ff8c30', 0, 11, 1.5);
    light.position.set(0, 2.6, 2);
    cave.add(light);
    caveLights.push(light);
    caves.push(cave);
    root.add(cave);
  }

  /* ---------- rừng (InstancedMesh, PRNG có seed) ---------- */
  const clear = (x: number, z: number, pad: number) => {
    if (Math.min(Math.abs(x), Math.abs(z)) < 2.6 + pad && Math.max(Math.abs(x), Math.abs(z)) < CAVE_DISTANCE + 2) return false;
    return CAVE_DIRS.every((d) => Math.hypot(x - CAVE_VECTORS[d][0] * (CAVE_DISTANCE + 1), z - CAVE_VECTORS[d][1] * (CAVE_DISTANCE + 1)) > 4.4 + pad);
  };
  const scatter = (count: number, min: number, max: number, pad: number, bias = 1.6) => {
    const out: { x: number; y: number; z: number; s: number; yaw: number; c: Color }[] = [];
    for (let guard = 0; out.length < count && guard < count * 12; guard++) {
      const [x, z] = polar(min + Math.pow(rnd(), bias) * (max - min), rnd() * 360);
      if (!clear(x, z, pad)) continue;
      const y = Math.min(terrainHeight(x, z), terrainHeight(x + 0.8, z), terrainHeight(x - 0.8, z), terrainHeight(x, z + 0.8), terrainHeight(x, z - 0.8));
      const v = 0.82 + rnd() * 0.32;
      out.push({ x, y, z, s: 0.75 + rnd() * 0.65, yaw: rnd() * 6.28, c: new Color(v, v, v * (0.92 + rnd() * 0.12)) });
    }
    return out;
  };
  const addSpecies = (spots: ReturnType<typeof scatter>, parts: { meshes: Mesh[]; mat: Material; tinted: boolean }[], grow = 0) => {
    const matrices = spots.map((p) => compose(p.x, p.y, p.z, p.s * (1 + grow * Math.min(1, Math.max(0, (Math.hypot(p.x, p.z) - 24) / 40))), p.yaw));
    for (const part of parts) {
      root.add(instanced(bake(part.meshes), part.mat, matrices, part.tinted ? spots.map((s) => s.c) : undefined));
    }
  };
  const leafy = { vertexColors: true, flatShading: true };
  const [pineTrunk, pineLow, pineTop] = prototype(() => [
    [at(new CylinderGeometry(0.2, 0.28, 0.9, 6), 0, 0.45, 0)],
    [at(facetCone(1.25, 1.6, 1), 0, 1.5, 0), at(facetCone(1.0, 1.4, 2), 0, 2.3, 0)],
    [at(facetCone(0.72, 1.3, 3), 0, 3.1, 0), at(facetCone(0.42, 0.8, 4, 7), 0, 3.7, 0)],
  ]) as [Mesh[], Mesh[], Mesh[]];
  addSpecies(scatter(520, 20.5, 125, 0.8), [
    { meshes: pineTrunk, mat: trunkMat, tinted: false },
    { meshes: pineLow, mat: tint.lambert((b) => b.pine[1], leafy), tinted: true },
    { meshes: pineTop, mat: tint.lambert((b) => b.pine[0], leafy), tinted: true },
  ], 0.5);

  const [oakTrunk, oakShade, oakSun] = prototype(() => [
    [at(new CylinderGeometry(0.22, 0.34, 1.6, 7), 0, 0.8, 0)],
    [at(facetClump(1.1, 5), 0, 2.2, 0), at(facetClump(0.75, 6), -0.8, 1.85, 0.2), at(facetClump(0.55, 7), 0.2, 1.75, -0.75)],
    [at(facetClump(0.82, 8), 0.45, 2.85, 0.25), at(facetClump(0.62, 9), 0.85, 2.05, -0.3), at(facetClump(0.5, 10), -0.45, 2.95, -0.1)],
  ]) as [Mesh[], Mesh[], Mesh[]];
  addSpecies(scatter(300, 20, 110, 0.8), [
    { meshes: oakTrunk, mat: trunkMat, tinted: false },
    { meshes: oakShade, mat: tint.lambert((b) => b.broadleaf[1], leafy), tinted: true },
    { meshes: oakSun, mat: tint.lambert((b) => b.broadleaf[0], leafy), tinted: true },
  ], 0.4);

  // bóng tiếp xúc mềm dưới gốc cây và bụi gần sân
  const shadeGeo = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const shadeMat = basic('#ffffff', { map: tex.shadow, transparent: true, depthWrite: false, opacity: 0.75, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  root.add(instanced(shadeGeo, shadeMat, scatter(170, 17, 34, 0.8, 1).map((p) => compose(p.x, p.y + 0.03, p.z, 2.4 * p.s, p.yaw, 1)), undefined, false));
  const [rocks] = prototype(() => [[at(new DodecahedronGeometry(0.55, 0), 0, 0.35, 0), at(new DodecahedronGeometry(0.32, 0), 0.55, 0.18, 0.2)]]) as [Mesh[]];
  addSpecies(scatter(150, 13, 60, 0.2), [{ meshes: rocks, mat: rockMat, tinted: true }]);
  const [bushes] = prototype(() => [[at(facetClump(0.55, 11), 0, 0.38, 0), at(facetClump(0.4, 12), 0.45, 0.26, 0.1), at(facetClump(0.36, 13), -0.42, 0.22, -0.1)]]) as [Mesh[]];
  addSpecies(scatter(260, 13, 55, 0.2), [{ meshes: bushes, mat: tint.lambert((b) => b.bush, leafy), tinted: true }]);
  const [blooms] = prototype(() => [
    [[0, 0], [0.3, 0.2], [-0.25, 0.25], [0.1, -0.32], [-0.3, -0.15]].map(([x, z]) => at(new IcosahedronGeometry(0.09, 0), x!, 0.14, z!)),
  ]) as [Mesh[]];
  addSpecies(scatter(420, 12.6, 34, -0.6, 1), [{ meshes: blooms, mat: tint.lambert((b) => b.flower, { emissive: '#222018' }), tinted: false }]);

  /* ---------- sói tro núp trong rặng cây ---------- */
  const wolfSpots = scatter(34, 16.5, 24, 0.5, 1);
  const facing = wolfSpots.map((p) => Math.atan2(-p.x, -p.z));
  const wolves = instanced(lurkerGeo, lurkerMat, wolfSpots.map((p, i) => compose(p.x, p.y, p.z, 0.9, facing[i])), undefined, false);
  const eyeGeo = new SphereGeometry(0.1, 6, 5);
  const wolfEyes = new InstancedMesh(eyeGeo, eyeMat, wolfSpots.length * 2);
  const halos = new InstancedMesh(new SphereGeometry(0.26, 6, 5), basic('#ff3020', { transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, toneMapped: false }), wolfSpots.length * 2);
  const eyeBase = wolfSpots.flatMap((p, i) =>
    [-0.15, 0.15].map((side) => {
      const yaw = facing[i]!;
      const fx = Math.sin(yaw);
      const fz = Math.cos(yaw);
      return new Vector3(p.x + (fx * 0.72 + fz * side) * 0.9, p.y + 0.98, p.z + (fz * 0.72 - fx * side) * 0.9);
    }),
  );
  wolves.visible = wolfEyes.visible = halos.visible = false;
  root.add(wolves, wolfEyes, halos);
  const dummy = new Object3D();

  /* ---------- lâu đài & Vua Cáo ---------- */
  const castle = createCastle(tex, tint, COURT_TOP);
  root.add(castle.group);
  let heroId: HeroId = 'xich_vi';
  let fox = createHero(heroId, tex);
  const home = () => fox.group.position.set(2.6, COURT_TOP + 0.03, 4.6);
  home();
  fox.group.scale.setScalar(1.12);
  fox.group.rotation.y = -0.15;
  root.add(fox.group);
  let foxDriven = false;

  /* ---------- sân khấu bìa ---------- */
  const keyart = createKeyart(tex);
  root.add(keyart.group, keyart.light);
  let staged = false;

  const alarmed = (i: number) => !alerts || alerts.includes(CAVE_DIRS[i]!);

  return {
    root,
    castle,
    caveLights,
    plots,
    setRunes(indices) {
      plots.forEach((p, i) => (p.rune.visible = indices.includes(i)));
    },
    setAlerts(dirs) {
      alerts = dirs;
      CAVE_DIRS.forEach((dir, i) => {
        const warm = alarmed(i);
        const banner = banners.get(dir)!;
        banner.mat.color.set(!dirs ? (banner.active ? '#ff4b32' : '#ffb02e') : warm ? '#ff4b32' : '#5c86c9');
        banner.mat.emissive.set(warm ? '#3a1800' : '#0a1430');
        caveLights[i]!.color.set(warm ? '#ff8c30' : '#4a7fd8');
        // mỗi cửa có 2 trụ đuốc
        for (const k of [i * 2, i * 2 + 1]) {
          outerFlames[k]!.material = warm ? flameMat : coolFlame;
          (outerFlames[k]!.parent!.children[1] as Mesh).material = warm ? coreMat : coolCore;
          flameGlows[k]!.material.color.set(warm ? '#ff8a2a' : '#4a86e0');
        }
      });
    },
    setHero(id) {
      if (id === heroId) return;
      heroId = id;
      const old = fox.group;
      fox = createHero(id, tex);
      fox.group.position.copy(old.position);
      fox.group.rotation.copy(old.rotation);
      fox.group.scale.copy(old.scale);
      fox.group.visible = !staged;
      root.remove(old);
      old.traverse((o) => {
        const m = o as { geometry?: { dispose(): void }; material?: { dispose(): void } };
        m.geometry?.dispose();
        m.material?.dispose();
      });
      root.add(fox.group);
    },
    setStaging(on) {
      staged = on;
      for (const p of plots) p.group.visible = !on;
      // giữ đèn trong cảnh (không đổi số light), chỉ ẩn hình khối cửa hang
      for (const cave of caves) for (const part of cave.children) if (!(part as PointLight).isPointLight) part.visible = !on;
      fox.group.visible = !on;
      keyart.group.visible = on;
      keyart.light.intensity = on ? 22 : 0;
    },
    setShards(ids) {
      castle.setShards(ids);
    },
    setOak: (up) => castle.setOak(up),
    setDensity: (k) => castle.setDensity(k),
    driveFox(x, y, z, yaw, roll, pitch) {
      foxDriven = true;
      fox.group.position.set(x, y, z);
      fox.group.rotation.set(pitch, yaw, roll, 'YXZ');
      fox.group.scale.setScalar(1.3);
    },
    releaseFox() {
      if (!foxDriven) return;
      foxDriven = false;
      home();
      fox.group.rotation.set(0, foxYaw, 0);
      fox.group.scale.setScalar(1.12);
    },
    faceFox(target) {
      foxYaw = target ? Math.atan2(target[0] - fox.group.position.x, target[1] - fox.group.position.z) : -0.15;
    },
    setBiome(b, instant) {
      tint.apply(b, instant);
    },
    setActiveCaves(dirs) {
      for (const [dir, banner] of banners) {
        banner.active = dirs.includes(dir);
        if (!alerts) banner.mat.color.set(banner.active ? '#ff4b32' : '#ffb02e');
      }
    },
    setPlot(index, building) {
      plots.forEach((plot, i) => {
        const on = i === index;
        plot.rune.visible = on;
        plot.ghost.clear();
        if (!on) return;
        let ghost = ghosts.get(building);
        if (!ghost) {
          ghost = createBuildingModel(building, 1, undefined, tex.glow).group;
          ghost.traverse((o) => {
            if (o instanceof Mesh) {
              o.material = ghostMat;
              o.castShadow = o.receiveShadow = false;
            } else if ((o as Sprite).isSprite) o.visible = false;
          });
          ghosts.set(building, ghost);
        }
        plot.ghost.add(ghost);
        ghostScale = 0.4;
      });
    },
    update(time, dt, torch, eyes, motion) {
      tint.update(dt);
      const t = motion ? time : 0;
      if (staged) keyart.update(t);
      castle.update(t);
      fox.update(t);
      const turn = Math.atan2(Math.sin(foxYaw - fox.group.rotation.y), Math.cos(foxYaw - fox.group.rotation.y));
      if (!foxDriven) fox.group.rotation.y += turn * (motion ? Math.min(1, dt * 8) : 1);
      ghostScale = motion ? Math.min(1, ghostScale + dt * 4) : 1;
      ghostMat.opacity = 0.46 + Math.sin(t * 3) * 0.1;
      for (const p of plots) {
        if (!p.rune.visible) continue;
        p.rune.rotation.y = t * 0.6;
        p.ghost.scale.setScalar(ghostScale);
      }
      const flicker = (i: number) => 1 + Math.sin(t * 11 + i * 2.3) * 0.11 + Math.sin(t * 23 + i * 5.1) * 0.07;
      flames.forEach((f, i) => {
        const k = 0.45 + torch * 0.65;
        f.scale.set(k, k * flicker(i), k);
      });
      flameGlows.forEach((g, i) => (g.material.opacity = 0.12 + torch * 0.6 * flicker(i)));
      caveLights.forEach((l, i) => (l.intensity = staged ? 0 : torch * 26 * flicker(i * 3)));
      castle.lights.forEach((l, i) => (l.intensity = 1 + torch * (i ? 9 : 12) * (0.94 + flicker(i + 9) * 0.06)));
      castle.glows.forEach((g, i) => (g.material.opacity = 0.14 + torch * 0.5 * flicker(i)));
      castle.crystal.emissiveIntensity = 1.1 + Math.sin(t * 2) * 0.35 + torch * 0.6;
      for (const b of banners.values()) {
        const p = b.geo.attributes.position!;
        for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(t * 4 + p.getX(i) * 4) * 0.12 * p.getX(i));
        p.needsUpdate = true;
      }
      eyeMat.opacity = Math.max(0.0, eyes);
      caveEyes.forEach((g, i) => {
        g.visible = eyes > 0.01 && alarmed(i);
        g.scale.y = motion && Math.sin(t * 1.7 + i * 2) > 0.96 ? 0.96 : 1;
        g.traverse((c) => {
          if ((c as Sprite).isSprite) (c as Sprite).material.opacity = eyes * 0.75;
        });
      });
      wolves.visible = wolfEyes.visible = halos.visible = eyes > 0.01 && !alerts;
      if (!wolves.visible) return;
      lurkerMat.opacity = Math.min(0.92, eyes);
      (halos.material as MeshBasicMaterial).opacity = eyes * 0.3;
      eyeBase.forEach((p, i) => {
        const pair = i >> 1;
        const blink = motion && Math.sin(t * 1.3 + pair * 1.9) > 0.93 ? 0.12 : 1;
        dummy.position.copy(p);
        dummy.scale.set(1, blink, 1);
        dummy.updateMatrix();
        wolfEyes.setMatrixAt(i, dummy.matrix);
        halos.setMatrixAt(i, dummy.matrix);
      });
      wolfEyes.instanceMatrix.needsUpdate = halos.instanceMatrix.needsUpdate = true;
      wolfEyes.frustumCulled = halos.frustumCulled = false;
    },
  };
}
