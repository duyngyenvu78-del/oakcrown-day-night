// Đại Thụ Phục Hồi trên Cây Sồi: hoa nhỏ quanh tán, đèn lồng nhỏ treo đầu cành, đom đóm. Không gắn gì lên thân.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, InstancedMesh, MeshBasicMaterial, Object3D, Points,
  PointsMaterial,
} from 'three';
import { glowSprite, lambert, mesh } from './kit';
import { mulberry32 } from './random';
import type { Textures } from './textures';

const FLOWERS = 180;
const FIREFLIES = 120;
type V4 = readonly [x: number, y: number, z: number, r: number];

export function createOakBloom(tex: Textures, blobs: readonly V4[], tips: readonly (readonly [number, number, number])[], groundY: number) {
  const rnd = mulberry32(41);
  const group = new Group();

  // hoa: rải trên mặt ngoài các cụm lá, thứ tự ngẫu nhiên nên cấp thấp cũng phủ đều
  const petal = new IcosahedronGeometry(0.15, 0);
  petal.scale(1, 0.55, 1);
  const flowerMat = new MeshBasicMaterial({ toneMapped: false, transparent: true });
  const flowers = new InstancedMesh(petal, flowerMat, FLOWERS);
  flowers.renderOrder = 12;
  flowers.frustumCulled = false;
  const dummy = new Object3D();
  const tone = new Color();
  for (let i = 0; i < FLOWERS; i++) {
    const [x, y, z, r] = blobs[Math.floor(rnd() * blobs.length)]!;
    const a = rnd() * Math.PI * 2;
    const e = rnd() * 1.7 - 0.55;
    dummy.position.set(x + Math.cos(a) * Math.cos(e) * r * 1.06, y + Math.sin(e) * r * 1.06, z + Math.sin(a) * Math.cos(e) * r * 1.06);
    dummy.rotation.set(rnd(), rnd() * 6, rnd());
    dummy.scale.setScalar(0.8 + rnd() * 0.6);
    dummy.updateMatrix();
    flowers.setMatrixAt(i, dummy.matrix);
    flowers.setColorAt(i, tone.set(['#fff8e8', '#ffd84a', '#ffb0c4'][i % 3]!));
  }
  flowers.count = 0;

  // đèn lồng nhỏ: dây buộc ở đầu cành
  const chain = lambert('#2e2118');
  const cap = lambert('#4a2d18');
  const glass = new MeshBasicMaterial({ color: '#ffc65a', toneMapped: false });
  const lanterns = tips.map(([x, y, z]) => {
    const lantern = new Group();
    lantern.add(mesh(new CylinderGeometry(0.02, 0.02, 1.5, 4), chain, 0, -0.75, 0, false));
    lantern.add(mesh(new ConeGeometry(0.22, 0.15, 6), cap, 0, -1.48, 0, false));
    lantern.add(mesh(new CylinderGeometry(0.15, 0.12, 0.26, 6), glass, 0, -1.68, 0, false));
    const glow = glowSprite(tex.glow, '#ffb84a', 1.3, 0.7);
    glow.position.y = -1.68;
    lantern.add(glow);
    lantern.position.set(x, groundY + y, z);
    lantern.visible = false;
    group.add(lantern);
    return lantern;
  });

  const seeds = new Float32Array(FIREFLIES * 4);
  for (let i = 0; i < FIREFLIES; i++) seeds.set([rnd() * Math.PI * 2, 3.6 + rnd() * 3.2, 3.5 + rnd() * 8, rnd() * 100], i * 4);
  const positions = new Float32Array(FIREFLIES * 3);
  const geo = new BufferGeometry().setAttribute('position', new BufferAttribute(positions, 3));
  const fireflies = new Points(geo, new PointsMaterial({ map: tex.glow, color: '#ffe77a', size: 0.42, transparent: true, depthWrite: false, blending: AdditiveBlending }));
  fireflies.frustumCulled = false;
  group.add(fireflies);

  let flies = 0;
  let density = 1;
  return {
    group,
    flowers,
    flowerMat,
    /** total: tổng cấp đã nâng (0..30) */
    set(total: number) {
      flowers.count = Math.min(FLOWERS, total * 9);
      flowers.visible = total > 0;
      lanterns.forEach((l, i) => (l.visible = i < Math.ceil(total / 4)));
      flies = Math.min(FIREFLIES, total * 7);
      fireflies.visible = total > 0;
    },
    setDensity(k: number) {
      density = k;
    },
    update(time: number) {
      if (!fireflies.visible) return;
      const n = Math.round(flies * density);
      geo.setDrawRange(0, n);
      for (let i = 0; i < n; i++) {
        const a = seeds[i * 4]! + time * 0.12 * (i % 2 ? 1 : -1);
        const s = seeds[i * 4 + 3]!;
        const r = seeds[i * 4 + 1]! + Math.sin(time * 0.6 + s) * 0.5;
        positions[i * 3] = Math.cos(a) * r;
        positions[i * 3 + 1] = groundY + seeds[i * 4 + 2]! + Math.sin(time * 1.1 + s * 3) * 0.45;
        positions[i * 3 + 2] = Math.sin(a) * r;
      }
      geo.attributes.position!.needsUpdate = true;
    },
  };
}
