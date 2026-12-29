// Vua Cáo Xích Vĩ.
import {
  BoxGeometry, CircleGeometry, ConeGeometry, DoubleSide, Group, IcosahedronGeometry, Mesh, MeshBasicMaterial,
  PlaneGeometry, SphereGeometry, TorusGeometry,
} from 'three';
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
