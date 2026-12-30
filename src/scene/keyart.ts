// Sân khấu `entry_keyart`: Vua Cáo cận cảnh, ba tướng đồng minh đứng sau, thảm hoa dưới chân.
import { Color, Group, IcosahedronGeometry, InstancedMesh, MeshLambertMaterial, Object3D, PointLight } from 'three';
import { COURT_TOP } from '../game/layout';
import type { HeroId } from '../game/types';
import { createHero } from './heroModels';
import { aoDecal, groundObjectAt } from './kit';
import { mulberry32 } from './random';
import type { Textures } from './textures';

/** tướng, vị trí (x, z), cỡ, hướng nhìn */
const CAST: readonly [HeroId, number, number, number, number][] = [
  ['xich_vi', -2.3, 10.2, 1.75, 0.16],
  ['tram_son', -5.1, 7.2, 1.3, 0.4],
  ['mien_lac', 0.9, 7.6, 1.3, -0.2],
  ['ngan_da', 2.5, 5.8, 1.25, -0.3],
];
const PETALS = ['#ffe27a', '#fff6e2', '#ff9fb4', '#ffb347'];

export function createKeyart(tex: Textures) {
  const group = new Group();
  const heroes = CAST.map(([id, x, z, scale, yaw]) => {
    const hero = createHero(id, tex);
    hero.group.scale.setScalar(scale);
    hero.group.rotation.y = yaw;
    hero.group.position.set(x, COURT_TOP + 0.02, z);
    const shade = aoDecal(tex.shadow, scale * 0.85, scale * 0.7, 0.75);
    shade.position.set(x, COURT_TOP + 0.016, z);
    group.add(shade, hero.group);
    return hero;
  });

  // cụm hoa quanh chân, chừa giữa lối
  const rnd = mulberry32(41);
  const count = 150;
  const flowers = new InstancedMesh(new IcosahedronGeometry(0.11, 0), new MeshLambertMaterial({ flatShading: true, emissive: '#2a2414' }), count);
  const dummy = new Object3D();
  const color = new Color();
  const beds: [number, number][] = [[-7, 9.5], [-5.4, 11.3], [1.4, 10.4], [3.6, 8.4], [-6.8, 5.8], [3, 5.2], [-0.2, 12.2], [5, 10.6]];
  for (let i = 0; i < count; i++) {
    const [bx, bz] = beds[i % beds.length]!;
    dummy.position.set(bx + (rnd() - 0.5) * 1.6, COURT_TOP + 0.12 + rnd() * 0.1, bz + (rnd() - 0.5) * 1.2);
    dummy.scale.setScalar(0.6 + rnd() * 0.7);
    dummy.updateMatrix();
    flowers.setMatrixAt(i, dummy.matrix);
    flowers.setColorAt(i, color.set(PETALS[Math.floor(rnd() * PETALS.length)]!));
  }
  flowers.computeBoundingSphere();
  groundObjectAt(flowers, COURT_TOP);
  group.add(flowers);
  group.visible = false;

  // đèn viền ấm cho nhân vật chính; luôn nằm trong cảnh, chỉ đổi cường độ
  const light = new PointLight('#ffc887', 0, 14, 1.4);
  light.position.set(-4.6, 4.4, 12.4);

  return { group, light, update: (time: number) => heroes.forEach((h, i) => h.update(time + i * 0.7)) };
}
