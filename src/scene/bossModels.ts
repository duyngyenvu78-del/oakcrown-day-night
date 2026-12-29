// Mô hình 5 Đại Địch của Chương 2–6 (Nanh Sắt nằm trong combat.ts). Đơn vị: nhìn về +z, chân ở y = 0.
import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, ConeGeometry, CylinderGeometry, DodecahedronGeometry, DoubleSide, Group,
  IcosahedronGeometry, Mesh, MeshBasicMaterial, MeshLambertMaterial, OctahedronGeometry, SphereGeometry, TorusGeometry,
} from 'three';
import type { BossId } from '../game/types';
import { groundObjectAt, mesh } from './kit';

export interface BossModel {
  group: Group;
  /** đỉnh đầu, để đặt sao choáng */
  height: number;
  /** bán kính bóng và vòng địch */
  radius: number;
  material: MeshLambertMaterial;
  update(time: number, busy: boolean): void;
}

const ball = (r: number, detail = 2) => new IcosahedronGeometry(r, detail);
const glow = (color: string) => new MeshBasicMaterial({ color, toneMapped: false, fog: false });

function rig(color: string, emissive: string) {
  const group = new Group();
  const body = new Group();
  group.add(body);
  const material = new MeshLambertMaterial({ color, emissive });
  const add = (m: Mesh, parent: Group = body) => {
    m.castShadow = true;
    parent.add(m);
    return m;
  };
  const part = (geo: BufferGeometry, mat: MeshLambertMaterial | MeshBasicMaterial, x: number, y: number, z: number, scale: [number, number, number] = [1, 1, 1], rot: [number, number, number] = [0, 0, 0], parent: Group = body) => {
    const m = add(mesh(geo, mat, x, y, z, false), parent);
    m.scale.set(...scale);
    m.rotation.set(...rot);
    return m;
  };
  return { group, body, material, part };
}

function wingGeo(span: number, drop: number): BufferGeometry {
  const p: number[] = [];
  const tips: [number, number, number][] = [[0.15, 0.25, 0.2], [0.6, 0.55, 0.05], [1, 0.35, -0.1], [0.8, -drop, -0.35], [0.55, -drop * 0.35, -0.3], [0.32, -drop, -0.3], [0.1, -0.15, -0.1]];
  for (let i = 1; i < tips.length - 1; i++) p.push(tips[0]![0], tips[0]![1], tips[0]![2], tips[i]![0] * span, tips[i]![1], tips[i]![2], tips[i + 1]![0] * span, tips[i + 1]![1], tips[i + 1]![2]);
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
  g.computeVertexNormals();
  return g;
}

/** Vũ Đêm: Dơi Mẹ, cánh rộng, khăn sương. */
function nightDancer(): BossModel {
  const { group, body, material, part } = rig('#8d5fb0', '#2a1440');
  const dark = new MeshLambertMaterial({ color: '#4c2f66', emissive: '#1a0c2a', side: DoubleSide });
  part(ball(0.75), material, 0, 0, 0, [1, 1.15, 0.95]);
  part(ball(0.52), material, 0, 0.85, 0.2);
  for (const s of [-1, 1]) {
    part(new ConeGeometry(0.2, 0.85, 4), dark, s * 0.36, 1.55, 0.15, [1, 1, 1], [0, 0, -s * 0.3]);
    part(new SphereGeometry(0.11, 8, 6), glow('#ff5ad0'), s * 0.21, 0.92, 0.66);
    part(new ConeGeometry(0.05, 0.22, 5), glow('#ffffff'), s * 0.13, 0.6, 0.64, [1, 1, 1], [Math.PI, 0, 0]);
  }
  const veil = new MeshBasicMaterial({ color: '#c9b8ff', transparent: true, opacity: 0.22, depthWrite: false, side: DoubleSide, blending: AdditiveBlending });
  part(new ConeGeometry(1.15, 1.5, 14, 1, true), veil, 0, -0.6, 0);
  const wings = [-1, 1].map((s) => {
    const w = part(wingGeo(2.7, 0.85), dark, s * 0.55, 0.25, -0.1, [s, 1, 1]);
    return w;
  });
  body.position.y = 2.6;
  group.scale.setScalar(1.3);
  return {
    group, material, height: 5.6, radius: 1.9,
    update(time, busy) {
      wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * Math.sin(time * (busy ? 14 : 6)) * 0.45));
      body.position.y = 2.6 + Math.sin(time * 2.2) * 0.35;
    },
  };
}

/** Hầu Khói: thủ lĩnh đạo tặc mặt nạ, tay dài, bao vàng. */
function smokeMonkey(): BossModel {
  const { group, body, material, part } = rig('#7d5a48', '#1f120c');
  const face = new MeshLambertMaterial({ color: '#e8c19a', emissive: '#2a1c10' });
  const cloth = new MeshLambertMaterial({ color: '#a8321e', emissive: '#2a0a04' });
  const sack = new MeshLambertMaterial({ color: '#c99a4a', emissive: '#3a2606' });
  for (const s of [-1, 1]) {
    part(ball(0.25, 1), material, s * 0.32, 0.22, 0.1, [1, 0.8, 1.4]);
    part(new CylinderGeometry(0.14, 0.11, 1.35, 7), material, s * 0.72, 0.85, 0.3, [1, 1, 1], [-0.45, 0, s * 0.3]);
    part(ball(0.2, 1), face, s * 0.9, 0.24, 0.6);
    part(ball(0.27, 1), face, s * 0.6, 2.05, 0.1);
    part(new SphereGeometry(0.12, 8, 6), glow('#ffe04a'), s * 0.19, 2.12, 0.66);
  }
  part(ball(0.56), material, 0, 0.95, 0, [1, 1.1, 0.9]);
  part(ball(0.45), material, 0, 1.85, 0.15);
  part(ball(0.4), face, 0, 1.98, 0.38, [1.1, 1.05, 0.8], [-0.5, 0, 0]);
  part(ball(0.2), face, 0, 1.76, 0.7, [1.3, 0.8, 0.9]);
  part(new TorusGeometry(0.34, 0.08, 7, 18), cloth, 0, 2.25, 0.02, [1, 1, 1], [Math.PI / 2 - 0.45, 0, 0]);
  part(ball(0.4, 1), sack, -0.3, 1.3, -0.55, [1, 1.15, 1]);
  part(new SphereGeometry(0.1, 8, 6), glow('#ffd23f'), -0.3, 1.78, -0.55);
  const tail = part(new TorusGeometry(0.62, 0.11, 7, 20, Math.PI * 1.4), material, 0, 0.95, -0.95, [1, 1, 1], [0, Math.PI / 2, -0.3]);
  const smoke = [0, 1, 2, 3].map((i) => part(ball(0.34, 1), new MeshBasicMaterial({ color: '#8b8494', transparent: true, opacity: 0.35, depthWrite: false }), Math.cos(i * 1.6) * 0.8, 0.5, Math.sin(i * 1.6) * 0.8));
  groundObjectAt(body, 0);
  const rest = body.position.y;
  group.scale.setScalar(1.5);
  return {
    group, material, height: 4, radius: 1.6,
    update(time, busy) {
      body.position.y = rest + Math.abs(Math.sin(time * 7)) * (busy ? 0.35 : 0.12);
      tail.rotation.x = Math.sin(time * 3) * 0.2;
      smoke.forEach((s, i) => {
        const f = (time * 0.7 + i / 4) % 1;
        s.position.y = 0.3 + f * 1.8;
        s.scale.setScalar((busy ? 1.6 : 1) * (0.5 + f));
      });
    },
  };
}

/** Lộc Băng: hươu cổ thụ bị tha hóa, gạc pha lê băng. */
function frostStag(): BossModel {
  const { group, body, material, part } = rig('#6e7f9c', '#16233a');
  const ice = new MeshLambertMaterial({ color: '#c8f4ff', emissive: '#2a7a98' });
  const hoof = new MeshLambertMaterial({ color: '#2c3550' });
  const moss = new MeshLambertMaterial({ color: '#4f6f78', emissive: '#0c2026' });
  for (const x of [-0.45, 0.45]) for (const z of [-0.65, 0.6]) {
    part(new CylinderGeometry(0.16, 0.12, 1.55, 7), material, x, 0.8, z);
    part(new CylinderGeometry(0.16, 0.19, 0.24, 7), hoof, x, 0.12, z);
  }
  part(ball(0.8), material, 0, 1.85, -0.1, [0.9, 0.95, 1.4]);
  part(ball(0.55, 1), moss, 0, 2.4, -0.4, [1.1, 0.5, 1.3]);
  part(new CylinderGeometry(0.28, 0.4, 1.15, 9), material, 0, 2.55, 0.85, [1, 1, 1], [0.55, 0, 0]);
  part(ball(0.42), material, 0, 3.1, 1.22, [0.9, 0.9, 1.35]);
  for (const s of [-1, 1]) {
    part(new SphereGeometry(0.1, 8, 6), glow('#8ff0ff'), s * 0.26, 3.2, 1.66);
    const antler = (x: number, y: number, len: number, lean: number) => part(new ConeGeometry(0.11, len, 5), ice, s * x, y, 1.05, [1, 1, 1], [0, 0, -s * lean]);
    antler(0.5, 3.75, 1.35, 0.6);
    antler(0.92, 4.35, 1.2, 0.35);
    antler(0.55, 4.45, 0.8, -0.15);
    antler(1.25, 4.15, 0.85, 1.05);
    part(new OctahedronGeometry(0.2), ice, s * 0.5, 2.55, -0.2, [1, 2.2, 1], [0.2, 0, -s * 0.3]);
  }
  groundObjectAt(body, 0);
  const rest = body.position.y;
  group.scale.setScalar(1.2);
  return {
    group, material, height: 6, radius: 2.1,
    update(time, busy) {
      body.position.y = rest + Math.sin(time * 2) * 0.04;
      body.rotation.x = busy ? -0.1 + Math.sin(time * 36) * 0.02 : 0;
      ice.emissiveIntensity = busy ? 2.6 : 1;
    },
  };
}

/** Sói Vua Lạc Ảnh. `shade` = phân thân: mờ, mắt xám, không có kén. */
export function crowKing(shade = false): BossModel {
  const { group, body, material, part } = rig(shade ? '#3d3a55' : '#24202e', shade ? '#181530' : '#0e0a18');
  if (shade) {
    material.transparent = true;
    material.opacity = 0.55;
    material.depthWrite = false;
  }
  const feather = shade ? material : new MeshLambertMaterial({ color: '#15121c', emissive: '#1c0a14', side: DoubleSide });
  const eye = glow(shade ? '#9aa6c8' : '#ff1e14');
  for (const x of [-0.36, 0.36]) for (const z of [-0.6, 0.6]) part(new CylinderGeometry(0.17, 0.12, 0.85, 7), material, x, 0.42, z);
  part(ball(0.66), material, 0, 1.15, -0.1, [0.85, 0.85, 1.55]);
  part(ball(0.52), material, 0, 1.6, 0.85);
  part(new ConeGeometry(0.27, 0.65, 7), material, 0, 1.45, 1.42, [1, 1, 1], [Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) {
    part(new ConeGeometry(0.18, 0.62, 4), feather, s * 0.32, 2.2, 0.72, [1, 1, 1], [-0.2, 0, -s * 0.2]);
    part(new SphereGeometry(shade ? 0.08 : 0.13, 8, 6), eye, s * 0.24, 1.72, 1.3);
  }
  // áo lông quạ và vương miện gãy
  for (let i = 0; i < 11; i++) {
    const a = (i / 10) * Math.PI - Math.PI / 2;
    part(new ConeGeometry(0.17, 1.15, 4), feather, Math.sin(a) * 0.62, 1.75, 0.3 - Math.cos(a) * 0.45, [1, 1, 0.35], [-1.15, 0, -a * 0.6]);
  }
  if (!shade) for (let i = -1; i <= 1; i++) part(new ConeGeometry(0.09, 0.42 - Math.abs(i) * 0.1, 4), new MeshLambertMaterial({ color: '#c3ccd9', emissive: '#3a2040' }), i * 0.2, 2.2, 0.95);
  part(new ConeGeometry(0.3, 1.35, 7), feather, 0, 1.35, -1.45, [1, 1, 1], [-1.15, 0, 0]);
  group.scale.setScalar(1.45);
  return {
    group, material, height: 4.2, radius: 1.9,
    update(time, busy) {
      body.position.y = Math.abs(Math.sin(time * (busy ? 10 : 5))) * 0.12;
    },
  };
}

/** Dạ Thực: lõi hư không và vành tinh cầu xoay. */
function eclipseBeast(): BossModel {
  const { group, body, material, part } = rig('#1a0f2e', '#2a0c4a');
  part(ball(1.15, 1), material, 0, 0, 0);
  part(ball(1.34, 2), new MeshBasicMaterial({ color: '#8a3adf', transparent: true, opacity: 0.22, depthWrite: false, blending: AdditiveBlending }), 0, 0, 0);
  part(new SphereGeometry(0.34, 14, 10), glow('#ffd27a'), 0, 0.1, 1.08, [1.3, 0.75, 0.5]);
  part(new SphereGeometry(0.14, 10, 8), glow('#2a0408'), 0, 0.1, 1.27, [0.45, 1.3, 0.5]);
  const rock = new MeshLambertMaterial({ color: '#4a3a70', emissive: '#22104a' });
  const rings = [0, 1].map((r) => {
    const ring = new Group();
    body.add(ring);
    part(new TorusGeometry(1.9 + r * 0.45, 0.06, 6, 48), glow(r ? '#ff6a3a' : '#b06bff'), 0, 0, 0, [1, 1, 1], [Math.PI / 2, 0, 0], ring);
    for (let i = 0; i < 4 + r; i++) {
      const a = (i / (4 + r)) * Math.PI * 2;
      part(new DodecahedronGeometry(0.28 - r * 0.06, 0), rock, Math.cos(a) * (1.9 + r * 0.45), 0, Math.sin(a) * (1.9 + r * 0.45), [1, 1, 1], [a, a, 0], ring);
    }
    return ring;
  });
  const spikes = Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2;
    return part(new ConeGeometry(0.22, 0.9, 4), rock, Math.cos(a) * 1.4, Math.sin(a) * 1.4, -0.3, [1, 1, 1], [0, 0, a - Math.PI / 2]);
  });
  part(new BoxGeometry(0.02, 0.02, 0.02), rock, 0, 0, 0);
  body.position.y = 2.7;
  group.scale.setScalar(1.15);
  return {
    group, material, height: 6, radius: 2.5,
    update(time, busy) {
      body.position.y = 2.7 + Math.sin(time * 1.6) * 0.25;
      rings[0]!.rotation.set(0.35, time * (busy ? 2.6 : 0.9), 0.2);
      rings[1]!.rotation.set(-0.45, -time * (busy ? 1.9 : 0.6), -0.3);
      spikes.forEach((s, i) => s.scale.setScalar(1 + Math.sin(time * 3 + i) * 0.18));
    },
  };
}

export function createBossModel(id: Exclude<BossId, 'iron_fang'>): BossModel {
  return id === 'night_dancer' ? nightDancer() : id === 'smoke_monkey' ? smokeMonkey() : id === 'frost_stag' ? frostStag() : id === 'black_crow' ? crowKing() : eclipseBeast();
}
