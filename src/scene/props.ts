// Vua Cáo Xích Vĩ và 7 mô hình công trình (bóng phác blueprint).
import {
  BoxGeometry, CircleGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Group, IcosahedronGeometry, Mesh, MeshBasicMaterial,
  PlaneGeometry, SphereGeometry, TorusGeometry,
} from 'three';
import type { BuildingId } from '../game/types';
import { basic, groundObjectAt, lambert, mesh } from './kit';
import type { Textures } from './textures';

export interface Fox {
  group: Group;
  update(time: number): void;
}

export function createFox(tex: Textures): Fox {
  const figure = new Group();
  const orange = lambert('#f0701f', { emissive: '#3a1400' });
  const white = lambert('#fff5e6', { emissive: '#33291f' });
  const dark = lambert('#2b1409');
  const gold = lambert('#ffcf3f', { emissive: '#6a4300' });
  const cloth = lambert('#2f7a52', { side: DoubleSide });
  const ball = (r: number) => new SphereGeometry(r, 20, 14);
  const add = (m: Mesh, sx = 1, sy = 1, sz = 1) => {
    m.scale.set(sx, sy, sz);
    figure.add(m);
    return m;
  };

  for (const x of [-0.2, 0.2]) add(mesh(ball(0.16), dark, x, 0.13, 0.08), 1, 0.8, 1.3);
  add(mesh(ball(0.42), orange, 0, 0.58, 0), 1, 1.1, 0.9);
  add(mesh(ball(0.3), white, 0, 0.55, 0.17), 0.95, 1.15, 0.8);
  add(mesh(ball(0.5), orange, 0, 1.28, 0.02), 1.08, 0.94, 0.98);
  for (const x of [-0.24, 0.24]) add(mesh(ball(0.22), white, x, 1.14, 0.3), 1, 0.75, 0.75);
  const muzzle = add(mesh(new ConeGeometry(0.19, 0.3, 16), white, 0, 1.16, 0.55));
  muzzle.rotation.x = Math.PI / 2;
  add(mesh(ball(0.065), dark, 0, 1.17, 0.72));
  for (const x of [-0.2, 0.2]) {
    add(mesh(ball(0.068), dark, x, 1.33, 0.46), 0.9, 1.25, 0.7);
    add(mesh(ball(0.022), basic('#ffffff'), x + 0.02, 1.36, 0.52, false));
  }
  for (const x of [-1, 1]) {
    const ear = add(mesh(new ConeGeometry(0.2, 0.5, 4), orange, x * 0.36, 1.82, 0));
    ear.rotation.z = -x * 0.32;
    const tip = add(mesh(new ConeGeometry(0.085, 0.21, 4), dark, x * 0.425, 2.03, 0));
    tip.rotation.z = -x * 0.32;
    const inner = add(mesh(new ConeGeometry(0.09, 0.27, 4), white, x * 0.34, 1.77, 0.1));
    inner.rotation.z = -x * 0.32;
  }
  // vương miện lá sồi
  const band = add(mesh(new TorusGeometry(0.22, 0.045, 8, 24), gold, 0, 1.77, 0.03));
  band.rotation.x = Math.PI / 2;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + Math.PI / 2;
    const leaf = add(mesh(new IcosahedronGeometry(0.1, 0), gold, Math.cos(a) * 0.22, 1.9, 0.03 + Math.sin(a) * 0.22), 0.75, i ? 1.4 : 1.9, 0.4);
    leaf.rotation.y = -a + Math.PI / 2;
  }
  // kiếm
  add(mesh(new BoxGeometry(0.09, 0.8, 0.04), lambert('#dfe8ee', { emissive: '#33383c' }), 0.55, 0.78, 0.18));
  add(mesh(new BoxGeometry(0.28, 0.07, 0.09), gold, 0.55, 0.38, 0.18));
  add(mesh(ball(0.12), orange, 0.45, 0.45, 0.14));
  add(mesh(ball(0.12), orange, -0.42, 0.55, 0.1));

  // áo choàng phấp phới
  const capeGeo = new PlaneGeometry(0.85, 0.95, 6, 8);
  const rest = Float32Array.from(capeGeo.attributes.position!.array);
  const cape = add(mesh(capeGeo, cloth, 0, 0.62, -0.42));
  cape.rotation.x = 0.28;
  // đuôi xù chóp trắng
  const tail = new Group();
  const radii = [0.17, 0.23, 0.28, 0.3, 0.28, 0.22, 0.14];
  radii.forEach((r, i) => tail.add(mesh(ball(r), i >= 5 ? white : orange, i * 0.11, i * i * 0.022, -i * 0.03)));
  tail.position.set(0.22, 0.34, -0.5);
  figure.add(tail);

  groundObjectAt(figure, 0);
  const group = new Group();
  const blob = new Mesh(new CircleGeometry(0.75, 24), new MeshBasicMaterial({ map: tex.shadow, transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.012;
  group.add(blob, figure);

  return {
    group,
    update(time) {
      tail.rotation.y = Math.sin(time * 2.4) * 0.3;
      tail.rotation.z = Math.sin(time * 1.7) * 0.08;
      figure.scale.y = 1 + Math.sin(time * 2.1) * 0.012;
      const p = capeGeo.attributes.position!;
      for (let i = 0; i < p.count; i++) {
        const y = rest[i * 3 + 1]!;
        const w = (0.48 - y) / 0.95;
        p.setZ(i, Math.sin(time * 3.2 + y * 6 + rest[i * 3]! * 3) * 0.09 * w - w * 0.12);
      }
      p.needsUpdate = true;
    },
  };
}

export function createBuilding(id: BuildingId): Group {
  const g = new Group();
  const wood = lambert('#9a6a3c');
  const dark = lambert('#5d3c22');
  const stone = lambert('#a7a89c');
  const leaf = lambert('#4f9a3f');
  const red = lambert('#d8433a');
  const gold = lambert('#f0bc3c');
  const box = (w: number, h: number, d: number, m = wood, x = 0, y = 0, z = 0) => g.add(mesh(new BoxGeometry(w, h, d), m, x, y + h / 2, z));
  const cyl = (rt: number, rb: number, h: number, m = wood, x = 0, y = 0, z = 0, seg = 10) => g.add(mesh(new CylinderGeometry(rt, rb, h, seg), m, x, y + h / 2, z));
  const cone = (r: number, h: number, m = red, x = 0, y = 0, z = 0, seg = 8) => g.add(mesh(new ConeGeometry(r, h, seg), m, x, y + h / 2, z));
  const ball = (r: number, m = leaf, x = 0, y = 0, z = 0) => g.add(mesh(new IcosahedronGeometry(r, 1), m, x, y, z));

  switch (id) {
    case 'berry_garden':
      for (const z of [-0.55, 0, 0.55]) {
        box(1.6, 0.16, 0.34, dark, 0, 0, z);
        for (const x of [-0.55, 0, 0.55]) {
          ball(0.23, leaf, x, 0.34, z);
          ball(0.08, red, x + 0.13, 0.44, z + 0.1);
          ball(0.07, red, x - 0.1, 0.5, z);
        }
      }
      break;
    case 'lumber_mill':
      box(1.1, 0.8, 0.9, wood, -0.25);
      cone(0.95, 0.6, red, -0.25, 0.8, 0, 4);
      for (const [x, y] of [[0.6, 0], [0.95, 0], [0.78, 0.26]] as const) {
        const log = mesh(new CylinderGeometry(0.17, 0.17, 1.1, 8), dark, x, y + 0.17, 0.1);
        log.rotation.x = Math.PI / 2;
        g.add(log);
      }
      break;
    case 'thorn_fence':
      for (const x of [-0.8, -0.27, 0.27, 0.8]) {
        cyl(0.09, 0.12, 1, wood, x);
        cone(0.12, 0.3, dark, x, 1);
      }
      for (const y of [0.3, 0.7]) box(1.8, 0.12, 0.12, dark, 0, y);
      for (let i = 0; i < 12; i++) cone(0.07, 0.26, leaf, -0.8 + i * 0.145, 0.34 + (i % 3) * 0.2, 0.12, 4);
      break;
    case 'owl_tower':
      cyl(0.42, 0.6, 1.5, stone);
      cyl(0.72, 0.62, 0.18, wood, 0, 1.5);
      for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]] as const) box(0.1, 0.55, 0.1, dark, x * 0.85, 1.68, z * 0.85);
      cone(0.82, 0.7, red, 0, 2.23);
      ball(0.24, wood, 0, 1.92, 0);
      ball(0.07, gold, -0.09, 1.98, 0.2);
      ball(0.07, gold, 0.09, 1.98, 0.2);
      break;
    case 'bear_barracks':
      box(1.4, 0.8, 1.1, wood);
      cone(1.15, 0.75, dark, 0, 0.8, 0, 4);
      box(0.45, 0.55, 0.08, dark, 0, 0, 0.56);
      cyl(0.32, 0.32, 0.1, stone, 0.62, 0.3, 0.62);
      ball(0.12, gold, 0.62, 0.35, 0.72);
      cyl(0.04, 0.04, 1.7, dark, -0.85, 0, 0.5);
      box(0.45, 0.35, 0.04, red, -0.62, 1.3, 0.5);
      break;
    case 'rune_shrine':
      cyl(0.95, 1.05, 0.2, stone, 0, 0, 0, 8);
      for (const x of [-0.6, 0.6]) box(0.22, 1.4, 0.22, stone, x, 0.2);
      box(1.65, 0.2, 0.35, dark, 0, 1.6);
      cyl(0.03, 0.03, 0.3, dark, 0, 1.3);
      cyl(0.18, 0.36, 0.5, gold, 0, 0.82);
      ball(0.1, gold, 0, 0.78, 0);
      break;
    case 'rabbit_trap':
      cyl(0.85, 0.85, 0.12, dark);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        cyl(0.035, 0.035, 0.85, wood, Math.cos(a) * 0.72, 0.12, Math.sin(a) * 0.72, 6);
      }
      cyl(0.82, 0.82, 0.1, wood, 0, 0.97);
      ball(0.14, gold, 0, 1.16, 0);
      break;
  }
  return groundObjectAt(g, 0);
}

export function ghostMaterial(): MeshBasicMaterial {
  return basic('#8fe8ff', { transparent: true, opacity: 0.5, depthWrite: false });
}
