// Trầm Sơn, Miên Lạc, Ngân Dạ. Xích Vĩ nằm ở props.ts; mỗi tướng một hình bóng riêng.
import {
  BoxGeometry, CircleGeometry, ConeGeometry, CylinderGeometry, DodecahedronGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial,
  PlaneGeometry, SphereGeometry, TorusGeometry,
} from 'three';
import type { HeroId } from '../game/types';
import { basic, groundObjectAt, lambert, mesh } from './kit';
import { createFox } from './props';
import type { Textures } from './textures';

export interface HeroModel {
  group: Group;
  update(time: number): void;
}

const ball = (r: number) => new SphereGeometry(r, 18, 12);

function builder() {
  const figure = new Group();
  const add = (m: Mesh, sx = 1, sy = 1, sz = 1) => {
    m.scale.set(sx, sy, sz);
    figure.add(m);
    return m;
  };
  return { figure, add };
}

function eyes(add: ReturnType<typeof builder>['add'], x: number, y: number, z: number, r: number, color = '#241308') {
  const mat = lambert(color);
  for (const s of [-x, x]) {
    add(mesh(ball(r), mat, s, y, z), 0.9, 1.2, 0.7);
    add(mesh(ball(r * 0.34), basic('#ffffff'), s + r * 0.3, y + r * 0.45, z + r * 0.75, false));
  }
}

/** đặt chân chạm đất rồi thêm bóng tròn; `hover` nâng thân lên nhưng bóng vẫn nằm trên mặt đất */
function finish(figure: Group, tex: Textures, radius: number, hover: number, update: (time: number) => void): HeroModel {
  groundObjectAt(figure, 0);
  const rest = figure.position.y;
  const group = new Group();
  const blob = new Mesh(new CircleGeometry(radius, 24), new MeshBasicMaterial({ map: tex.shadow, transparent: true, depthWrite: false, opacity: hover ? 0.7 : 1 }));
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.012;
  group.add(blob, figure);
  return {
    group,
    update(time) {
      figure.position.y = rest + (hover ? hover + Math.sin(time * 3.1) * 0.14 : 0);
      figure.scale.y = 1 + Math.sin(time * 2) * 0.012;
      update(time);
    },
  };
}

/** Gấu Xám Trầm Sơn: thân to, khiên sồi và búa gốc cây. */
function createBear(tex: Textures): HeroModel {
  const { figure, add } = builder();
  const fur = lambert('#8d8a93', { emissive: '#1c1a20' });
  const belly = lambert('#cfc6ba', { emissive: '#2a2620' });
  const dark = lambert("#3a3540");
  const plate = lambert('#8a5a37', { emissive: '#24140a' });
  const iron = lambert('#c3ccd9', { emissive: '#2c3440' });
  for (const x of [-0.34, 0.34]) add(mesh(ball(0.24), dark, x, 0.18, 0.08), 1, 0.85, 1.25);
  add(mesh(ball(0.66), fur, 0, 0.88, 0), 1.08, 1.05, 0.92);
  add(mesh(ball(0.42), belly, 0, 0.78, 0.32), 1, 1.1, 0.8);
  add(mesh(ball(0.48), fur, 0, 1.76, 0.08), 1.08, 0.95, 0.95);
  add(mesh(ball(0.23), belly, 0, 1.64, 0.48), 1.1, 0.85, 0.9);
  add(mesh(ball(0.085), dark, 0, 1.7, 0.69));
  eyes(add, 0.19, 1.87, 0.47, 0.062);
  for (const x of [-0.36, 0.36]) {
    add(mesh(ball(0.17), fur, x, 2.16, 0.02));
    add(mesh(ball(0.09), belly, x, 2.16, 0.13));
  }
  for (const x of [-0.72, 0.72]) add(mesh(ball(0.26), fur, x, 0.98, 0.18), 0.95, 1.2, 0.95);
  // giáp vai đá
  for (const x of [-0.56, 0.56]) add(mesh(new DodecahedronGeometry(0.3, 0), lambert('#9a9b8c'), x, 1.4, 0), 1.1, 0.75, 1);
  // khiên gốc sồi
  const shield = add(mesh(new CylinderGeometry(0.56, 0.56, 0.12, 18), plate, -0.74, 0.95, 0.5));
  shield.rotation.x = Math.PI / 2;
  const rim = add(mesh(new TorusGeometry(0.56, 0.07, 6, 22), iron, -0.74, 0.95, 0.57));
  rim.rotation.z = 0;
  add(mesh(ball(0.14), lambert('#ffcf3f', { emissive: '#6a4300' }), -0.74, 0.95, 0.6));
  // búa
  const shaft = add(mesh(new CylinderGeometry(0.07, 0.07, 1.6, 7), lambert('#5b3a20'), 0.82, 1.1, 0.22));
  shaft.rotation.z = -0.22;
  const head = add(mesh(new CylinderGeometry(0.28, 0.28, 0.72, 10), plate, 1, 1.86, 0.22));
  head.rotation.z = Math.PI / 2 - 0.22;
  for (const x of [0.68, 1.32]) add(mesh(new TorusGeometry(0.28, 0.05, 6, 16), iron, x, 1.93 - (x - 0.68) * 0.22, 0.22)).rotation.set(0, Math.PI / 2, -0.22);
  return finish(figure, tex, 1.15, 0, () => {});
}

/** Thỏ Ngọc Miên Lạc: tai dài màu ngọc, giỏ quả và nỏ dây leo. */
function createRabbit(tex: Textures): HeroModel {
  const { figure, add } = builder();
  const fur = lambert('#fbf3e8', { emissive: '#3a3028' });
  const pink = lambert('#f2a0b6', { emissive: '#3a1420' });
  const jade = lambert('#3fb489', { emissive: '#0c3022', side: DoubleSide });
  const wood = lambert('#8a5a30');
  for (const x of [-0.19, 0.19]) add(mesh(ball(0.15), fur, x, 0.12, 0.14), 1, 0.75, 1.7);
  add(mesh(ball(0.36), fur, 0, 0.52, 0), 1, 1.15, 0.9);
  const vest = add(mesh(new CylinderGeometry(0.28, 0.4, 0.42, 14, 1, true), jade, 0, 0.56, 0));
  vest.renderOrder = 1;
  add(mesh(ball(0.4), fur, 0, 1.16, 0.04), 1.05, 0.96, 0.98);
  for (const x of [-0.19, 0.19]) add(mesh(ball(0.16), fur, x, 1.04, 0.3), 1, 0.75, 0.75);
  add(mesh(ball(0.05), pink, 0, 1.12, 0.45));
  eyes(add, 0.16, 1.25, 0.37, 0.062, '#5a1c34');
  for (const s of [-1, 1]) {
    const ear = add(mesh(ball(0.13), fur, s * 0.2, 1.86, -0.04), 0.85, 3.4, 0.55);
    ear.rotation.z = -s * 0.2;
    const inner = add(mesh(ball(0.08), pink, s * 0.205, 1.86, 0.03), 0.8, 4, 0.4);
    inner.rotation.z = -s * 0.2;
  }
  add(mesh(ball(0.2), fur, 0, 0.45, -0.38));
  // kẹp tóc ngọc
  add(mesh(new DodecahedronGeometry(0.1, 0), jade, 0.24, 1.5, 0.28));
  // giỏ quả trên lưng
  add(mesh(new CylinderGeometry(0.24, 0.18, 0.34, 10), wood, 0, 0.74, -0.42));
  for (const [x, z] of [[-0.1, -0.42], [0.1, -0.38], [0, -0.52]] as const) add(mesh(ball(0.1), lambert('#d8375a', { emissive: '#3a0812' }), x, 0.95, z));
  // nỏ dây leo
  add(mesh(new BoxGeometry(0.1, 0.1, 0.62), wood, 0.45, 0.66, 0.28));
  const bow = add(mesh(new TorusGeometry(0.27, 0.035, 6, 16, Math.PI), jade, 0.45, 0.66, 0.5));
  bow.rotation.x = Math.PI / 2;
  for (const x of [-0.36, 0.42]) add(mesh(ball(0.1), fur, x, 0.62, 0.16));
  return finish(figure, tex, 0.65, 0, () => {});
}

/** Cú Bạc Ngân Dạ: bay lướt, cánh đập, cung trăng khuyết. */
function createOwl(tex: Textures): HeroModel {
  const { figure, add } = builder();
  const silver = lambert('#b9c6e4', { emissive: '#26304a' });
  const white = lambert('#f4f7ff', { emissive: '#333a50' });
  const night = lambert('#4d5c94', { emissive: '#121838', side: DoubleSide });
  const gold = lambert('#ffcf5a', { emissive: '#6a4300' });
  add(mesh(ball(0.42), silver, 0, 0.6, 0), 1, 1.2, 0.9);
  add(mesh(ball(0.3), white, 0, 0.52, 0.2), 0.95, 1.2, 0.75);
  add(mesh(ball(0.42), silver, 0, 1.28, 0.02), 1.1, 0.95, 0.95);
  for (const x of [-0.17, 0.17]) add(mesh(ball(0.2), white, x, 1.28, 0.26), 1, 1, 0.6);
  eyes(add, 0.17, 1.3, 0.4, 0.085, '#c8860a');
  const beak = add(mesh(new ConeGeometry(0.08, 0.2, 8), gold, 0, 1.14, 0.46));
  beak.rotation.x = Math.PI * 0.75;
  for (const s of [-1, 1]) {
    const tuft = add(mesh(new ConeGeometry(0.13, 0.38, 4), night, s * 0.3, 1.68, 0));
    tuft.rotation.z = -s * 0.55;
  }
  for (const x of [-0.13, 0.13]) add(mesh(new ConeGeometry(0.07, 0.2, 5), gold, x, 0.06, 0.04)).rotation.x = Math.PI;
  const tail = add(mesh(new ConeGeometry(0.24, 0.55, 5), night, 0, 0.36, -0.42), 1, 1, 0.4);
  tail.rotation.x = -2.3;
  // cánh: mỗi bên ba lông xếp tầng, quay quanh vai
  const wings = [-1, 1].map((s) => {
    const wing = new Group();
    wing.position.set(s * 0.32, 0.86, -0.08);
    [[0.42, 0, 0.62], [0.74, -0.14, 0.52], [1.02, -0.3, 0.38]].forEach(([x, y, len], i) => {
      const feather = mesh(ball(0.2), i === 2 ? silver : night, s * x!, y!, -i * 0.04);
      feather.scale.set(len! * 3.4, 0.75 - i * 0.1, 0.22);
      feather.rotation.z = -s * (0.12 + i * 0.16);
      wing.add(feather);
    });
    figure.add(wing);
    return wing;
  });
  // cung Ánh Trăng
  const bow = add(mesh(new TorusGeometry(0.42, 0.045, 6, 24, Math.PI * 1.15), lambert('#cfe6ff', { emissive: '#5a86c0' }), 0, 0.7, 0.52));
  bow.rotation.z = -Math.PI * 0.575;
  const crescent = mesh(new PlaneGeometry(0.02, 0.8), basic('#e8f4ff', { side: DoubleSide }), 0, 0.7, 0.45, false);
  crescent.rotation.z = Math.PI / 2;
  add(crescent);
  return finish(figure, tex, 0.8, 1.15, (time) => {
    wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * Math.sin(time * 7) * 0.34));
  });
}

export const createHero = (id: HeroId, tex: Textures): HeroModel =>
  id === 'tram_son' ? createBear(tex) : id === 'mien_lac' ? createRabbit(tex) : id === 'ngan_da' ? createOwl(tex) : createFox(tex);
