// 5+2 công trình × Lv.1 / Lv.2 / Lv.3 A·B. Gốc mô hình ở đáy (y = 0), phần tĩnh được gộp theo material.
import {
  AdditiveBlending, BoxGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Euler, Group, IcosahedronGeometry, Mesh, MeshLambertMaterial,
  SphereGeometry, TorusGeometry, type BufferGeometry, type Material, type Sprite, type Texture,
} from 'three';
import type { BuildingId } from '../game/types';
import { bake, glowSprite, groundObjectAt } from './kit';

export interface BuildingModel {
  group: Group;
  update(time: number): void;
}

const cache = new Map<string, MeshLambertMaterial>();
function mat(color: string, extra: ConstructorParameters<typeof MeshLambertMaterial>[0] = {}): MeshLambertMaterial {
  const key = color + JSON.stringify(extra);
  let m = cache.get(key);
  if (!m) cache.set(key, (m = new MeshLambertMaterial({ color, ...extra })));
  return m;
}
const glowing = (color: string, power = 0.8) => mat(color, { emissive: color, emissiveIntensity: power });

const WOOD = '#a8713f';
const WOOD_DARK = '#6a4327';
const STONE = '#b4b6aa';
const STONE_DARK = '#83877f';
const LEAF = '#4ea33c';
const GOLD = '#f2bd3a';
const RED = '#d9433a';
const ROOF = '#9a5433';
const CLOTH = '#e8d3a4';
const IRON = '#6f7b8c';

type V = [number, number, number];

/** Gom hình theo material rồi gộp, giảm số lệnh vẽ. */
class Maker {
  private parts = new Map<Material, Mesh[]>();
  constructor(readonly target: Group = new Group()) {}
  put(geo: BufferGeometry, material: Material, pos: V, rot?: V, scale?: V): this {
    const m = new Mesh(geo, material);
    m.position.set(...pos);
    if (rot) m.rotation.copy(new Euler(...rot));
    if (scale) m.scale.set(...scale);
    const list = this.parts.get(material) ?? [];
    list.push(m);
    this.parts.set(material, list);
    return this;
  }
  /** y là đáy của khối */
  box(w: number, h: number, d: number, m: Material, x = 0, y = 0, z = 0, ry = 0) {
    return this.put(new BoxGeometry(w, h, d), m, [x, y + h / 2, z], [0, ry, 0]);
  }
  cyl(rt: number, rb: number, h: number, m: Material, x = 0, y = 0, z = 0, seg = 10) {
    return this.put(new CylinderGeometry(rt, rb, h, seg), m, [x, y + h / 2, z]);
  }
  cone(r: number, h: number, m: Material, x = 0, y = 0, z = 0, seg = 8, ry = 0) {
    return this.put(new ConeGeometry(r, h, seg), m, [x, y + h / 2, z], [0, ry, 0]);
  }
  ball(r: number, m: Material, x = 0, y = 0, z = 0, scale?: V) {
    return this.put(new IcosahedronGeometry(r, 1), m, [x, y, z], undefined, scale);
  }
  /** mái chữ A */
  roof(w: number, h: number, d: number, m: Material, x = 0, y = 0, z = 0) {
    const geo = new CylinderGeometry(1, 1, 1, 3, 1);
    geo.rotateZ(Math.PI / 2);
    geo.rotateX(-Math.PI / 2);
    geo.scale(w, h / 1.5, d / 1.732);
    return this.put(geo, m, [x, y + h / 3, z]);
  }
  build(): Group {
    for (const [material, meshes] of this.parts) {
      const merged = new Mesh(bake(meshes), material);
      merged.castShadow = !material.transparent;
      merged.receiveShadow = true;
      this.target.add(merged);
      meshes.forEach((m) => m.geometry.dispose());
    }
    this.parts.clear();
    return this.target;
  }
}

export function createBuildingModel(id: BuildingId, level: 1 | 2 | 3, branch: 'a' | 'b' | undefined, glowMap: Texture): BuildingModel {
  const root = new Group();
  const k = new Maker(root);
  const animations: ((t: number) => void)[] = [];
  const A = level === 3 && branch !== 'b';
  const B = level === 3 && branch === 'b';
  const L2 = level >= 2;
  const glow = (color: string, size: number, x: number, y: number, z: number, opacity = 0.6): Sprite => {
    const s = glowSprite(glowMap, color, size, opacity);
    s.position.set(x, y, z);
    root.add(s);
    return s;
  };
  /** nhóm chuyển động riêng, không gộp chung với phần tĩnh */
  const moving = (x: number, y: number, z: number, make: (m: Maker) => void, animate: (g: Group, t: number) => void) => {
    const g = new Group();
    g.position.set(x, y, z);
    const sub = new Maker(g);
    make(sub);
    sub.build();
    root.add(g);
    animations.push((t) => animate(g, t));
  };
  const banner = (x: number, z: number, h: number, color: string) => {
    k.cyl(0.05, 0.06, h, mat(WOOD_DARK), x, 0, z, 6);
    k.box(0.5, 0.42, 0.05, mat(color), x + 0.27, h - 0.48, z);
    k.ball(0.09, mat(GOLD), x, h + 0.04, z);
  };

  switch (id) {
    case 'berry_garden': {
      const soil = mat('#7a4a2a');
      const bush = (x: number, z: number, y = 0.34, s = 1) => {
        k.ball(0.23 * s, mat(LEAF), x, y, z);
        for (const [dx, dy, dz] of [[0.15, 0.08, 0.12], [-0.13, 0.14, 0.06], [0.02, 0.2, -0.1]] as V[]) k.ball(0.085 * s, glowing(RED, 0.25), x + dx * s, y + dy * s, z + dz * s);
      };
      if (B) {
        // Luống Dược Thảo: luống đá, lá ngọc, đèn hoa xanh
        k.cyl(1.12, 1.18, 0.22, mat(STONE), 0, 0, 0, 12).cyl(0.95, 0.95, 0.08, soil, 0, 0.22, 0, 12);
        for (let i = 0; i < 9; i++) {
          const a = i * 0.7;
          const r = i === 0 ? 0 : 0.55 + (i % 2) * 0.16;
          for (let j = 0; j < 4; j++) k.put(new ConeGeometry(0.09, 0.62, 5), mat('#3fd39a', { emissive: '#0c5a3c' }), [Math.cos(a) * r, 0.5, Math.sin(a) * r], [Math.sin(j * 1.57) * 0.55, 0, Math.cos(j * 1.57) * 0.55]);
        }
        for (const [x, z] of [[-0.85, 0.55], [0.85, 0.55], [0, -0.95]] as const) {
          k.cyl(0.035, 0.05, 1.15, mat('#2f7a52'), x, 0.2, z, 6);
          k.ball(0.19, glowing('#8fd8ff', 1), x, 1.45, z, [1, 0.8, 1]);
          k.cone(0.24, 0.14, mat('#5aa9ff'), x, 1.54, z, 6);
          const mist = glow('#9fe4ff', 1.5, x, 1.3, z, 0.4);
          animations.push((t) => (mist.material.opacity = 0.3 + Math.sin(t * 1.7 + x * 3) * 0.14));
        }
        break;
      }
      for (const z of [-0.52, 0, 0.52]) {
        k.box(1.55, 0.14, 0.32, soil, 0, 0, z);
        for (const x of [-0.52, 0, 0.52]) bush(x, z, 0.32, A ? 0.85 : L2 ? 1 : 0.9);
      }
      for (const x of [-0.92, 0.92]) for (const z of [-0.8, -0.27, 0.27, 0.8]) k.box(0.1, 0.4, 0.1, mat(WOOD), x, 0, z);
      for (const x of [-0.92, 0.92]) k.box(0.07, 0.08, 1.7, mat(WOOD), x, 0.24, 0);
      k.box(1.84, 0.08, 0.07, mat(WOOD), 0, 0.24, -0.82);
      if (level === 2) {
        for (const x of [-0.86, 0.86]) k.box(0.13, 1.35, 0.13, mat(WOOD_DARK), x, 0, -0.62);
        k.box(1.95, 0.13, 0.16, mat(WOOD_DARK), 0, 1.35, -0.62);
        for (let i = 0; i < 7; i++) k.ball(0.16, mat(LEAF), -0.75 + i * 0.25, 1.43 - (i % 2) * 0.12, -0.62);
        k.cyl(0.27, 0.2, 0.3, mat('#d8a55c'), 0.78, 0, 0.82, 9);
        for (let i = 0; i < 4; i++) k.ball(0.1, glowing(RED, 0.3), 0.7 + (i % 2) * 0.17, 0.33, 0.75 + Math.floor(i / 2) * 0.15);
      }
      if (A) {
        // Vườn Thủy Tinh: nhà kính khung vàng
        const frame = glowing(GOLD, 0.3);
        const glass = mat('#fff0b0', { transparent: true, opacity: 0.3, depthWrite: false, emissive: '#8a6a10', side: DoubleSide });
        for (const x of [-0.95, 0, 0.95]) for (const z of [-0.85, 0.85]) k.box(0.09, 1.05, 0.09, frame, x, 0, z);
        for (const z of [-0.85, 0.85]) k.box(2, 0.09, 0.09, frame, 0, 1.05, z);
        for (const x of [-0.95, 0.95]) k.box(0.09, 0.09, 1.79, frame, x, 1.05, 0);
        k.box(1.9, 1.02, 1.68, glass, 0, 0.04, 0);
        k.roof(2.05, 0.8, 1.9, glass, 0, 1.14, 0);
        k.box(2.1, 0.08, 0.08, frame, 0, 1.92, 0);
        k.ball(0.14, glowing('#fff3a0', 1), 0, 2.1, 0);
        const shine = glow('#ffe27a', 2.6, 0, 1.3, 0, 0.35);
        animations.push((t) => (shine.material.opacity = 0.28 + Math.sin(t * 2.2) * 0.14));
      }
      break;
    }
    case 'lumber_mill': {
      const log = (x: number, y: number, z: number, len = 0.95) => {
        k.put(new CylinderGeometry(0.16, 0.16, len, 9), mat(WOOD), [x, y + 0.16, z], [Math.PI / 2, 0, 0]);
        k.put(new CylinderGeometry(0.11, 0.11, len + 0.02, 9), mat('#e3bd85'), [x, y + 0.16, z], [Math.PI / 2, 0, 0]);
      };
      const stack = (x: number) => {
        log(x - 0.17, 0, 0.25);
        log(x + 0.17, 0, 0.25);
        log(x, 0.27, 0.25);
      };
      const saw = (x: number, y: number, z: number, r: number) =>
        moving(x, y, z, (m) => {
          m.put(new CylinderGeometry(r, r, 0.07, 18), mat('#dbe3ea', { emissive: '#333a40' }), [0, 0, 0], [Math.PI / 2, 0, 0]);
          m.put(new CylinderGeometry(r * 0.25, r * 0.25, 0.12, 10), mat(RED), [0, 0, 0], [Math.PI / 2, 0, 0]);
          for (let i = 0; i < 10; i++) {
            const a = (i / 10) * Math.PI * 2;
            m.put(new ConeGeometry(0.07, 0.18, 4), mat('#dbe3ea', { emissive: '#333a40' }), [Math.cos(a) * r, Math.sin(a) * r, 0], [0, 0, a - 1.1]);
          }
        }, (g, t) => (g.rotation.z = -t * 3.2));
      if (B) {
        // Kho Nhựa Thông: bồn hổ phách phát sáng
        k.box(2.05, 0.16, 1.6, mat(WOOD_DARK));
        for (const [x, z, s] of [[-0.55, -0.2, 1.15], [0.45, -0.35, 0.95], [0.3, 0.5, 0.75]] as const) {
          k.cyl(0.4 * s, 0.34 * s, 1.05 * s, glowing('#ffa51f', 0.7), x, 0.16, z, 12);
          for (const y of [0.2, 0.75]) k.put(new TorusGeometry(0.4 * s, 0.045, 6, 18), mat(IRON), [x, 0.16 + y * s, z], [Math.PI / 2, 0, 0]);
          k.cyl(0.43 * s, 0.43 * s, 0.1, mat(WOOD_DARK), x, 0.16 + 1.05 * s, z, 12);
          glow('#ffb430', 1.5 * s, x, 0.75 * s, z, 0.4);
        }
        k.cone(0.34, 0.85, mat('#2f6b3f'), -0.85, 0.16, 0.6, 7);
        break;
      }
      if (A) {
        // Xưởng Mộc Nhanh: nhà ngói nâu, ống khói
        k.box(1.7, 1.05, 1.15, mat('#c99a62'), -0.15, 0, -0.2);
        k.roof(2, 0.85, 1.5, mat('#7b3f28'), -0.15, 1.05, -0.2);
        for (const x of [-0.95, 0.65]) k.box(0.13, 1.08, 0.13, mat(WOOD_DARK), x, 0, 0.39);
        k.box(0.45, 0.62, 0.06, mat(WOOD_DARK), -0.5, 0, 0.39);
        k.box(0.3, 0.28, 0.06, glowing('#ffd27a'), 0.3, 0.4, 0.39);
        k.box(0.3, 1.2, 0.3, mat(STONE_DARK), 0.45, 1.05, -0.45);
        k.box(0.38, 0.12, 0.38, mat(STONE), 0.45, 2.25, -0.45);
        const puffs = [0, 1, 2].map(() => glow('#f4efe6', 0.7, 0.45, 2.5, -0.45, 0.4));
        animations.push((t) =>
          puffs.forEach((p, i) => {
            const f = (t * 0.45 + i / 3) % 1;
            p.position.set(0.45 + f * 0.35, 2.45 + f * 1.1, -0.45);
            p.scale.setScalar(0.45 + f * 0.8);
            p.material.opacity = 0.45 * (1 - f);
          }),
        );
        stack(-0.45);
        saw(0.75, 0.55, 0.55, 0.34);
        break;
      }
      for (const x of [-0.75, 0.75]) for (const z of [-0.65, 0.2]) k.box(0.12, z < 0 ? 1.25 : 1.05, 0.12, mat(WOOD_DARK), x, 0, z);
      k.put(new BoxGeometry(1.85, 0.11, 1.25), mat(ROOF), [0, 1.22, -0.23], [0.22, 0, 0]);
      k.box(1.1, 0.34, 0.45, mat(WOOD), -0.25, 0, -0.25);
      log(-0.25, 0.34, -0.25, 0.5);
      stack(0.55);
      if (L2) {
        saw(-0.3, 0.62, 0.02, 0.33);
        k.box(0.62, 0.25, 0.45, mat(WOOD), -0.7, 0.22, 0.7);
        for (const x of [-0.9, -0.5]) k.put(new TorusGeometry(0.17, 0.05, 6, 14), mat(WOOD_DARK), [x, 0.22, 0.95], [0, 0, 0]);
        log(-0.7, 0.45, 0.7, 0.5);
      }
      break;
    }
    case 'thorn_fence': {
      const stake = (x: number, z: number, h: number, color = WOOD) => {
        k.cyl(0.09, 0.12, h, mat(color), x, 0, z, 7);
        k.cone(0.11, 0.28, mat('#e3bd85'), x, h, z, 7);
      };
      const curve = (x: number) => 0.35 - x * x * 0.28; // cong ra phía ngoài
      if (A) {
        // Thành Đá Rêu
        for (let i = -2; i <= 2; i++) {
          const x = i * 0.45;
          k.box(0.46, 1.05, 0.62, mat(i % 2 ? STONE : STONE_DARK), x, 0, curve(x), x * 0.4);
          k.box(0.48, 0.13, 0.64, mat('#5f9a45'), x, 1.05, curve(x), x * 0.4);
          if (i % 2 === 0) k.box(0.27, 0.32, 0.5, mat(STONE), x, 1.18, curve(x), x * 0.4);
        }
        for (const x of [-1.05, 1.05]) k.cyl(0.24, 0.3, 1.5, mat(STONE_DARK), x, 0, -0.05, 8).cone(0.3, 0.28, mat('#5f9a45'), x, 1.5, -0.05, 8);
      } else if (B) {
        // Rào Gai Độc
        const venom = glowing('#a94fe0', 0.65);
        const acid = glowing('#63e05a', 0.6);
        for (let i = -4; i <= 4; i++) {
          const x = i * 0.25;
          const tall = i % 2 ? 0.95 : 1.4;
          k.put(new ConeGeometry(0.14, tall, 5), i % 2 ? acid : venom, [x, tall / 2, curve(x)], [0.28, 0, -x * 0.25]);
          k.put(new ConeGeometry(0.08, 0.5, 4), venom, [x + 0.1, 0.5, curve(x) + 0.2], [1.1, 0, x]);
          k.ball(0.17, mat('#4a2560'), x, 0.14, curve(x));
        }
        const fume = glow('#b060ff', 2.4, 0, 0.7, 0.2, 0.3);
        animations.push((t) => (fume.material.opacity = 0.24 + Math.sin(t * 2.5) * 0.1));
      } else {
        const n = L2 ? 9 : 7;
        for (let i = 0; i < n; i++) {
          const x = -0.95 + (i / (n - 1)) * 1.9;
          stake(x, curve(x), L2 ? 1 + (i % 2) * 0.12 : 0.7 + (i % 2) * 0.12);
        }
        for (const y of L2 ? [0.3, 0.7] : [0.38]) {
          k.box(1.9, 0.1, 0.1, mat(WOOD_DARK), 0, y, 0.22);
          for (let i = 0; i < 9; i++) k.put(new ConeGeometry(0.05, 0.22, 4), mat(LEAF), [-0.85 + i * 0.21, y + 0.05, 0.38], [1.3, 0, (i % 3) - 1]);
        }
        for (const x of [-0.6, 0.1, 0.65]) k.put(new TorusGeometry(0.2, 0.045, 5, 12), mat('#3f7a2e'), [x, 0.22, curve(x) + 0.16]);
        if (L2) for (const x of [-1.08, 1.08]) k.cyl(0.19, 0.25, 1.25, mat(STONE), x, 0, -0.08, 7).ball(0.2, mat(STONE_DARK), x, 1.32, -0.08);
      }
      break;
    }
    case 'owl_tower': {
      const owl = (x: number, y: number, z: number, s = 1) => {
        k.ball(0.27 * s, mat('#b9854e'), x, y + 0.27 * s, z, [1, 1.2, 1]);
        k.ball(0.17 * s, mat('#f0dcb4'), x, y + 0.23 * s, z + 0.16 * s);
        for (const d of [-0.11, 0.11]) {
          k.ball(0.085 * s, mat('#ffffff', { emissive: '#666666' }), x + d * s, y + 0.42 * s, z + 0.21 * s);
          k.ball(0.042 * s, mat('#241505'), x + d * s, y + 0.42 * s, z + 0.29 * s);
          k.cone(0.07 * s, 0.17 * s, mat(WOOD_DARK), x + d * 1.5 * s, y + 0.52 * s, z, 4);
        }
        k.cone(0.045 * s, 0.1 * s, mat(GOLD), x, y + 0.3 * s, z + 0.29 * s, 4);
      };
      const platform = L2 ? 2.05 : 1.55;
      if (A) {
        // Đài Đuốc Trinh Sát: hải đăng lửa với chùm sáng quét
        k.cyl(0.55, 0.85, 0.5, mat(STONE_DARK), 0, 0, 0, 10);
        k.cyl(0.38, 0.55, 2.1, mat('#e8dcc0'), 0, 0.5, 0, 10);
        for (const y of [1.0, 1.9]) k.cyl(0.52 - y * 0.05, 0.54 - y * 0.05, 0.22, mat(RED), 0, y, 0, 10);
        k.cyl(0.72, 0.5, 0.2, mat(WOOD), 0, 2.6, 0, 10);
        k.cyl(0.42, 0.25, 0.3, mat(IRON), 0, 2.8, 0, 8);
        k.cone(0.3, 0.75, glowing('#ffa023', 1), 0, 3.08, 0, 8).cone(0.15, 0.45, glowing('#fff2a0', 1), 0, 3.1, 0.12, 6);
        glow('#ffb03a', 2.8, 0, 3.35, 0, 0.75);
        moving(0, 3.25, 0, (m) => {
          const beam = mat('#ffd870', { transparent: true, opacity: 0.22, depthWrite: false, blending: AdditiveBlending, emissive: '#c08a20', side: DoubleSide });
          m.put(new ConeGeometry(0.75, 3.4, 16, 1, true), beam, [1.7, -0.45, 0], [0, 0, Math.PI / 2 + 0.26]);
        }, (g, t) => (g.rotation.y = t * 0.9));
        owl(0, 2.8, 0.55, 0.9);
        break;
      }
      // chân tháp
      for (const [x, z] of [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]] as const) {
        k.put(new CylinderGeometry(0.09, 0.12, platform + 0.06, 7), mat(WOOD), [x * 0.88, platform / 2, z * 0.88], [-z * 0.16, 0, x * 0.16]);
      }
      for (const y of L2 ? [0.6, 1.35] : [0.75]) {
        k.box(1.1, 0.1, 0.1, mat(WOOD_DARK), 0, y, 0.48).box(1.1, 0.1, 0.1, mat(WOOD_DARK), 0, y, -0.48);
        k.box(0.1, 0.1, 1.1, mat(WOOD_DARK), 0.48, y, 0).box(0.1, 0.1, 1.1, mat(WOOD_DARK), -0.48, y, 0);
      }
      k.cyl(0.82, 0.68, 0.18, mat(WOOD), 0, platform, 0, 10);
      for (const [x, z] of [[-0.56, -0.56], [0.56, -0.56], [-0.56, 0.56], [0.56, 0.56]] as const) k.box(0.11, 0.85, 0.11, mat(WOOD_DARK), x, platform + 0.18, z);
      const top = platform + 1.03;
      k.cone(1.02, 0.85, mat(B ? '#3d7ea8' : ROOF), 0, top, 0, 8);
      k.put(new TorusGeometry(0.86, 0.09, 6, 18), mat('#c99a52'), [0, top + 0.04, 0], [Math.PI / 2, 0, 0]);
      owl(0, platform + 0.18, 0.28);
      if (!B) owl(0, top + 0.72, 0, 0.75);
      if (level === 2) {
        for (const x of [-0.85, 0.85]) {
          k.ball(0.14, glowing('#ffb347', 1), x, platform + 0.72, 0.56);
          glow('#ffab40', 1.2, x, platform + 0.72, 0.56, 0.6);
        }
      }
      if (B) {
        // Tháp Gió Liên Thanh: cánh quạt + nỏ kép
        for (const x of [-0.82, 0.82]) {
          k.box(0.16, 0.16, 0.75, mat(WOOD_DARK), x, platform + 0.35, 0.45);
          k.box(0.7, 0.09, 0.09, mat(IRON), x, platform + 0.46, 0.72);
          k.put(new ConeGeometry(0.07, 0.32, 5), mat('#dbe3ea'), [x, platform + 0.43, 1.02], [Math.PI / 2, 0, 0]);
        }
        k.cyl(0.05, 0.05, 0.75, mat(WOOD_DARK), 0, top + 0.75, 0, 6);
        moving(0, top + 1.45, 0.12, (m) => {
          m.ball(0.14, mat(GOLD), 0, 0, 0.05);
          for (let i = 0; i < 4; i++) {
            const a = (i * Math.PI) / 2;
            m.put(new BoxGeometry(0.34, 0.98, 0.05), mat(i % 2 ? '#f4efe0' : '#7fc6e8'), [-Math.sin(a) * 0.6, Math.cos(a) * 0.6, 0], [0, 0, a]);
          }
        }, (g, t) => (g.rotation.z = t * 4));
      }
      break;
    }
    case 'bear_barracks': {
      const bear = (x: number, y: number, z: number) => {
        k.ball(0.17, mat('#8a5a37'), x, y, z);
        for (const d of [-0.12, 0.12]) k.ball(0.065, mat('#8a5a37'), x + d, y + 0.14, z);
        k.ball(0.075, mat('#d9b48a'), x, y - 0.03, z + 0.14);
      };
      const shield = (x: number, y: number, z: number, r: number) => {
        k.put(new CylinderGeometry(r, r, 0.09, 16), mat(RED), [x, y, z], [Math.PI / 2, 0, 0]);
        k.put(new TorusGeometry(r, r * 0.13, 6, 20), mat(GOLD), [x, y, z + 0.05]);
        k.ball(r * 0.28, mat(GOLD), x, y, z + 0.07);
      };
      if (A) {
        // Pháo Đài Thiết Giáp: cổng vòm đá–thép
        for (const x of [-0.82, 0.82]) {
          k.box(0.55, 1.75, 0.8, mat(STONE), x, 0, 0);
          k.box(0.65, 0.22, 0.9, mat(IRON), x, 1.75, 0);
          for (const d of [-0.2, 0.2]) k.box(0.18, 0.28, 0.9, mat(IRON), x + d, 1.97, 0);
          k.box(0.6, 0.14, 0.86, mat(IRON), x, 0.7, 0);
        }
        for (let i = 1; i < 6; i++) {
          const a = (i / 6) * Math.PI;
          k.put(new BoxGeometry(0.34, 0.34, 0.66), mat(i % 2 ? IRON : STONE_DARK), [Math.cos(a) * 0.62, 1.2 + Math.sin(a) * 0.62, 0], [0, 0, a]);
        }
        shield(0, 1.15, 0.2, 0.52);
        bear(0, 2.12, 0);
        banner(-0.82, -0.3, 2.9, RED);
        break;
      }
      if (B) {
        // Chiến Đoàn Búa Sồi: bệ búa lớn + trống trận
        k.cyl(0.95, 1.1, 0.3, mat(STONE_DARK), 0, 0, 0, 8);
        k.put(new CylinderGeometry(0.11, 0.13, 2.1, 8), mat(WOOD_DARK), [-0.12, 1.25, -0.1], [0, 0, 0.32]);
        k.put(new CylinderGeometry(0.42, 0.42, 1.15, 10), mat(WOOD), [-0.45, 2.25, -0.1], [0, 0, Math.PI / 2 + 0.32]);
        for (const d of [-0.5, 0.5]) k.put(new CylinderGeometry(0.46, 0.46, 0.14, 10), mat(IRON), [-0.45 + d * 0.95, 2.25 + d * 0.32, -0.1], [0, 0, Math.PI / 2 + 0.32]);
        for (const x of [0.55, -0.6]) {
          k.cyl(0.36, 0.33, 0.55, mat(RED), x, 0.3, 0.55, 12);
          k.cyl(0.38, 0.38, 0.07, mat(CLOTH), x, 0.85, 0.55, 12);
          k.put(new TorusGeometry(0.36, 0.035, 5, 16), mat(GOLD), [x, 0.4, 0.55], [Math.PI / 2, 0, 0]);
        }
        bear(0.6, 0.5, -0.4);
        banner(0.85, -0.55, 2.4, '#e58a2a');
        break;
      }
      k.cone(0.98, 1.35, mat(CLOTH), -0.15, 0, -0.2, 4, Math.PI / 4);
      k.put(new ConeGeometry(0.34, 0.75, 3), mat(WOOD_DARK), [-0.15, 0.37, 0.46], [-0.24, 0, 0]);
      k.cyl(0.04, 0.04, 0.45, mat(WOOD_DARK), -0.15, 1.3, -0.2, 6).box(0.3, 0.2, 0.04, mat(RED), 0.02, 1.53, -0.2);
      k.box(0.75, 0.09, 0.09, mat(WOOD_DARK), 0.6, 0.6, 0.58);
      for (const x of [0.27, 0.93]) k.box(0.09, 0.66, 0.09, mat(WOOD_DARK), x, 0, 0.58);
      shield(0.42, 0.38, 0.68, 0.22);
      shield(0.85, 0.38, 0.68, 0.22);
      if (L2) {
        for (let i = 0; i < 7; i++) {
          const z = -0.85 + i * 0.27;
          for (const x of [-1.08, 1.08]) k.cyl(0.07, 0.09, 0.55, mat(WOOD), x, 0, z, 6).cone(0.085, 0.18, mat(WOOD), x, 0.55, z, 6);
        }
        banner(0.72, -0.55, 2.1, '#3f6fb0');
        bear(0.99, 1.75, -0.48);
      }
      break;
    }
    case 'rune_shrine': {
      const rune = glowing('#7ff3e0', 0.9);
      k.cyl(1.05, 1.15, 0.2, mat(STONE), 0, 0, 0, 8).cyl(0.75, 0.82, 0.18, mat(STONE_DARK), 0, 0.2, 0, 8);
      if (A) {
        // Chuông Bình Minh
        for (const x of [-0.7, 0.7]) k.box(0.2, 2.1, 0.2, mat(WOOD_DARK), x, 0.38, 0);
        k.box(1.8, 0.18, 0.3, mat(WOOD_DARK), 0, 2.48, 0);
        k.roof(2.1, 0.55, 0.85, mat(RED), 0, 2.66, 0);
        moving(0, 2.48, 0, (m) => {
          m.cyl(0.04, 0.04, 0.3, mat(WOOD_DARK), 0, -0.3, 0, 6);
          m.cyl(0.24, 0.52, 0.85, glowing(GOLD, 0.35), 0, -1.15, 0, 14);
          m.put(new TorusGeometry(0.52, 0.06, 6, 20), mat(GOLD), [0, -1.14, 0], [Math.PI / 2, 0, 0]);
          m.ball(0.12, mat(IRON), 0, -1.18, 0);
        }, (g, t) => (g.rotation.z = Math.sin(t * 2.1) * 0.18));
        glow('#ffd86b', 2.4, 0, 1.6, 0, 0.35);
      } else if (B) {
        // Huy Ấn Liên Minh
        k.cyl(0.18, 0.3, 0.9, mat(STONE), 0, 0.38, 0, 8);
        k.put(new CylinderGeometry(0.75, 0.75, 0.16, 24), mat('#3b5f8a'), [0, 1.95, 0], [Math.PI / 2, 0, 0]);
        k.put(new TorusGeometry(0.75, 0.1, 8, 28), mat(GOLD), [0, 1.95, 0]);
        ['#e4611f', '#e59bb0', '#8a5a37', '#7d8fc4'].forEach((c, i) => {
          const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
          k.ball(0.16, glowing(c, 0.6), Math.cos(a) * 0.4, 1.95 + Math.sin(a) * 0.4, 0.12);
        });
        k.ball(0.14, rune, 0, 1.95, 0.14);
        glow('#9fe0ff', 2.6, 0, 1.95, 0, 0.3);
      } else {
        for (const x of [-0.45, 0.45]) {
          k.box(0.26, L2 ? 1.35 : 0.95, 0.22, mat(STONE), x, 0.38, 0, x * 0.3);
          k.box(0.08, 0.34, 0.06, rune, x, 0.72, 0.12);
        }
        k.ball(0.19, rune, 0, 0.62, 0.25);
        glow('#7ff3e0', 1.4, 0, 0.65, 0.25, 0.5);
        if (L2) for (const [x, z] of [[-0.8, -0.6], [0.8, -0.6], [-0.8, 0.6], [0.8, 0.6]] as const) k.cyl(0.08, 0.11, 0.85, mat(STONE_DARK), x, 0.2, z, 6).ball(0.12, rune, x, 1.12, z);
      }
      break;
    }
    case 'rabbit_trap': {
      if (A) {
        // Lưới Dây Leo
        for (const [x, z] of [[-0.85, -0.75], [0.85, -0.75], [-0.85, 0.75], [0.85, 0.75]] as const) {
          k.cyl(0.09, 0.13, 1.35, mat(WOOD_DARK), x, 0, z, 7).ball(0.19, mat(LEAF), x, 1.4, z);
        }
        const vine = mat('#4c8f34');
        for (let i = 0; i <= 5; i++) {
          const f = -0.85 + i * 0.34;
          k.put(new BoxGeometry(1.75, 0.055, 0.055), vine, [0, 1.12 - Math.sin((i / 5) * Math.PI) * 0.28, f * 0.88]);
          k.put(new BoxGeometry(0.055, 0.055, 1.55), vine, [f, 1.12 - Math.sin((i / 5) * Math.PI) * 0.28, 0]);
        }
        for (let i = 0; i < 7; i++) k.ball(0.11, mat('#7bc24a'), Math.cos(i) * 0.6, 0.9, Math.sin(i * 1.7) * 0.55);
        break;
      }
      if (B) {
        // Hố Mật Ong
        k.put(new TorusGeometry(0.92, 0.17, 8, 22), mat(STONE), [0, 0.17, 0], [Math.PI / 2, 0, 0]);
        k.cyl(0.85, 0.85, 0.17, glowing('#f6a81c', 0.55), 0, 0, 0, 22);
        k.cyl(0.3, 0.38, 0.6, mat('#c4763a'), -0.8, 0, -0.65, 10).cyl(0.34, 0.34, 0.1, mat('#ffcc4a'), -0.8, 0.6, -0.65, 10);
        for (const [x, z] of [[0.25, 0.2], [-0.3, -0.15], [0.1, -0.4]] as const) k.ball(0.14, glowing('#ffd257', 0.6), x, 0.2, z, [1, 0.5, 1]);
        glow('#ffb52a', 2.2, 0, 0.35, 0, 0.3);
        break;
      }
      k.cyl(0.85, 0.9, 0.14, mat(WOOD_DARK), 0, 0, 0, 12);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        k.cyl(0.035, 0.035, 0.85, mat(WOOD), Math.cos(a) * 0.68, 0.14, Math.sin(a) * 0.68, 6);
      }
      k.put(new SphereGeometry(0.72, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2), mat(WOOD, { wireframe: true }), [0, 0.97, 0], undefined, [1, 0.55, 1]);
      k.put(new TorusGeometry(0.7, 0.06, 6, 22), mat(WOOD_DARK), [0, 0.99, 0], [Math.PI / 2, 0, 0]);
      k.cone(0.14, 0.3, mat('#ee7b2e'), 0, 0.14, 0, 7);
      if (L2) {
        for (const x of [-1.02, 1.02]) k.cyl(0.07, 0.09, 1.3, mat(WOOD_DARK), x, 0, 0, 7).ball(0.13, mat(RED), x, 1.34, 0);
        k.box(2.04, 0.05, 0.05, mat('#d9c08a'), 0, 1.24, 0);
      }
      break;
    }
  }

  k.build();
  groundObjectAt(root, 0);
  return { group: root, update: (t) => animations.forEach((f) => f(t)) };
}
