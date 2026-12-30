// Không khí quanh đảo: tia nắng xiên buổi sáng, quầng lửa đuốc ban đêm, bóng mây lướt, phấn hoa theo gió. Pool cố định.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Points, PointsMaterial, RingGeometry,
  type Object3D, type PerspectiveCamera,
} from 'three';
import type { Atmosphere } from '../game/timeCycle';
import { COURT_TOP } from '../game/layout';
import { mulberry32 } from './random';
import type { Textures } from './textures';

const POLLEN = 90;

function canvasMap(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  return new CanvasTexture(c);
}

const smooth = (a: number, b: number, v: number) => {
  const x = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
/** tia nắng: rõ lúc sáng, tắt dần về hoàng hôn, trở lại khi rạng đông */
export const rayStrength = (tod: number) => (tod < 0.7 ? 1 - smooth(0.36, 0.6, tod) : smooth(0.93, 1, tod));

export function createSkyFx(parent: Object3D, tex: Textures) {
  const root = new Group();
  parent.add(root);
  const rnd = mulberry32(7);

  const rayMap = canvasMap(64, 256, (g) => {
    const across = g.createLinearGradient(0, 0, 64, 0);
    across.addColorStop(0, 'rgba(255,255,255,0)');
    across.addColorStop(0.5, 'rgba(255,255,255,1)');
    across.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = across;
    g.fillRect(0, 0, 64, 256);
    g.globalCompositeOperation = 'destination-in';
    const down = g.createLinearGradient(0, 0, 0, 256);
    down.addColorStop(0, 'rgba(0,0,0,0)');
    down.addColorStop(0.3, 'rgba(0,0,0,1)');
    down.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = down;
    g.fillRect(0, 0, 64, 256);
  });
  const rayMat = new MeshBasicMaterial({ map: rayMap, color: '#ffe3a0', transparent: true, opacity: 0, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, fog: false });
  const rays = new Group();
  [[-9, 3.2], [-3.5, 1.8], [3, 2.6], [9.5, 1.6]].forEach(([x, w]) => {
    const ray = new Mesh(new PlaneGeometry(w!, 30), rayMat);
    ray.position.set(x!, 11, -5);
    ray.rotation.z = -0.5;
    rays.add(ray);
  });
  root.add(rays);

  const glowMap = canvasMap(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,0)');
    r.addColorStop(0.6, 'rgba(255,255,255,0.75)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  });
  const haloMat = new MeshBasicMaterial({ map: glowMap, color: '#ff8a2a', transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2 });
  const halo = new Mesh(new RingGeometry(0.1, 8.5, 48).rotateX(-Math.PI / 2), haloMat);
  halo.position.y = COURT_TOP + 0.07;
  root.add(halo);

  const cloudMap = canvasMap(128, 128, (g) => {
    for (const [x, y, r] of [[52, 62, 40], [82, 58, 34], [66, 80, 30]] as const) {
      const f = g.createRadialGradient(x, y, 0, x, y, r);
      f.addColorStop(0, 'rgba(0,0,0,0.75)');
      f.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = f;
      g.fillRect(0, 0, 128, 128);
    }
  });
  const cloudMat = new MeshBasicMaterial({ map: cloudMap, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
  const cloudGeo = new PlaneGeometry(13, 13).rotateX(-Math.PI / 2);
  const clouds = [[-14, -6], [2, 7], [16, -1]].map(([x, z]) => {
    const c = new Mesh(cloudGeo, cloudMat);
    c.position.set(x!, COURT_TOP + 0.09, z!);
    root.add(c);
    return { c, x: x! };
  });

  const seeds = new Float32Array(POLLEN * 4);
  for (let i = 0; i < POLLEN; i++) seeds.set([rnd() * 34 - 17, 0.5 + rnd() * 3.2, rnd() * 34 - 17, rnd() * 100], i * 4);
  const positions = new Float32Array(POLLEN * 3);
  const pollenGeo = new BufferGeometry().setAttribute('position', new BufferAttribute(positions, 3));
  const pollenMat = new PointsMaterial({ map: tex.glow, color: '#fff0b0', size: 0.22, transparent: true, depthWrite: false });
  const pollen = new Points(pollenGeo, pollenMat);
  pollen.frustumCulled = false;
  root.add(pollen);
  let density = 1;

  return {
    setDensity(k: number) {
      density = k;
    },
    /** board: đang xây / đánh, hiệu ứng nhẹ hơn để không che dấu hiệu gameplay */
    update(a: Atmosphere, tod: number, time: number, camera: PerspectiveCamera, board: boolean, torch: number) {
      rayMat.opacity = (board ? 0.07 : 0.16) * rayStrength(tod);
      rays.visible = rayMat.opacity > 0.004;
      rays.rotation.y = Math.atan2(camera.position.x, camera.position.z);
      const flicker = 1 + Math.sin(time * 9) * 0.1 + Math.sin(time * 23.7) * 0.07;
      haloMat.opacity = Math.max(0, a.night - 0.3) * (board ? 0.2 : 0.3) * torch * flicker;
      halo.visible = haloMat.opacity > 0.004;
      halo.scale.setScalar(0.96 + (flicker - 1) * 0.3);
      const sunny = Math.max(0, 1 - a.night * 2);
      cloudMat.opacity = 0.3 * sunny;
      for (const k of clouds) k.c.position.x = ((((k.x + time * 0.7 + 22) % 44) + 44) % 44) - 22;
      pollenMat.opacity = 0.75 * Math.max(0.15, 1 - a.night);
      const n = Math.round(POLLEN * density);
      pollenGeo.setDrawRange(0, n);
      for (let i = 0; i < n; i++) {
        const s = seeds[i * 4 + 3]!;
        positions[i * 3] = ((((seeds[i * 4]! + time * (0.5 + (s % 1) * 0.6) + 17) % 34) + 34) % 34) - 17;
        positions[i * 3 + 1] = seeds[i * 4 + 1]! + Math.sin(time * 0.8 + s) * 0.4;
        positions[i * 3 + 2] = seeds[i * 4 + 2]! + Math.sin(time * 0.35 + s * 2) * 0.8;
      }
      pollenGeo.attributes.position!.needsUpdate = true;
    },
  };
}
