// Trời, sương, mặt trời/trăng, sao và hạt thời tiết.
import {
  AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Color, DirectionalLight, Fog, HemisphereLight, LineBasicMaterial, LineSegments, Mesh, NormalBlending, Points,
  PointsMaterial, Scene, ShaderMaterial, SphereGeometry, SRGBColorSpace, Vector3,
} from 'three';
import type { Atmosphere, RGB } from '../game/timeCycle';
import type { Biome } from './biomes';
import { glowSprite } from './kit';
import { mulberry32 } from './random';
import type { Textures } from './textures';

const MAX_PARTICLES = 420;

export interface Environment {
  setBiome(b: Biome, instant: boolean): void;
  /** mức đồ họa: độ phân giải bóng và tỉ lệ hạt */
  setQuality(shadowSize: number, particles: number): void;
  /** wind: gió tạt ngang (đợt gió thu); haze: sương đặc kéo gần camera (0..1) */
  /** moon: đèn trăng xanh chiếu từ phải (bìa chia đôi Ngày ↔ Đêm) */
  update(a: Atmosphere, time: number, dt: number, cameraDistance: number, motion: boolean, wind?: number, haze?: number, moon?: number): number;
}

export function buildEnvironment(scene: Scene, tex: Textures, shadowSize: number): Environment {
  const skyUniforms = { top: { value: new Vector3() }, horizon: { value: new Vector3() } };
  const sky = new Mesh(
    new SphereGeometry(400, 24, 16),
    new ShaderMaterial({
      uniforms: skyUniforms,
      side: BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 horizon; varying float h; void main(){ gl_FragColor = vec4(mix(horizon, top, smoothstep(0.0, 0.45, h)), 1.0); }',
    }),
  );
  sky.renderOrder = -1;
  scene.add(sky);
  scene.fog = new Fog('#ffffff', 60, 200);

  const hemi = new HemisphereLight('#ffffff', '#444444', 1);
  const sun = new DirectionalLight('#ffffff', 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  const cam = sun.shadow.camera;
  cam.left = cam.bottom = -25;
  cam.right = cam.top = 25;
  cam.near = 5;
  cam.far = 130;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.04;
  sun.shadow.radius = 3;
  // luôn có trong cảnh, chỉ đổi cường độ: tránh biên dịch lại shader
  const moonLight = new DirectionalLight('#5f7dff', 0);
  moonLight.position.set(40, 22, -6);
  scene.add(hemi, sun, moonLight);

  const orb = glowSprite(tex.glow, '#ffffff', 34, 1);
  orb.material.fog = false;
  scene.add(orb);

  const rnd = mulberry32(99);
  const starPos = new Float32Array(500 * 3);
  for (let i = 0; i < 500; i++) {
    const a = rnd() * Math.PI * 2;
    const e = 0.02 + rnd() * 1.4;
    starPos.set([Math.cos(a) * Math.cos(e) * 380, Math.sin(e) * 380, Math.sin(a) * Math.cos(e) * 380], i * 3);
  }
  const starGeo = new BufferGeometry().setAttribute('position', new BufferAttribute(starPos, 3));
  const starMat = new PointsMaterial({ map: tex.glow, size: 4, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: AdditiveBlending });
  scene.add(new Points(starGeo, starMat));

  const base = new Float32Array(MAX_PARTICLES * 4);
  for (let i = 0; i < MAX_PARTICLES; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 2 + Math.sqrt(rnd()) * 22;
    base.set([Math.cos(a) * r, rnd(), Math.sin(a) * r, rnd() * 100], i * 4);
  }
  const partPos = new Float32Array(MAX_PARTICLES * 3);
  const partGeo = new BufferGeometry().setAttribute('position', new BufferAttribute(partPos, 3));
  const partMat = new PointsMaterial({ map: tex.glow, size: 0.3, transparent: true, depthWrite: false });
  const particles = new Points(partGeo, partMat);
  particles.frustumCulled = false;
  scene.add(particles);

  // mưa xiên: đoạn thẳng ngắn, chỉ bật ở chương mưa
  const DROPS = 220;
  const rainPos = new Float32Array(DROPS * 6);
  const rainGeo = new BufferGeometry().setAttribute('position', new BufferAttribute(rainPos, 3));
  const rain = new LineSegments(rainGeo, new LineBasicMaterial({ color: '#cfe4ff', transparent: true, opacity: 0.5, depthWrite: false }));
  rain.frustumCulled = false;
  rain.visible = false;
  scene.add(rain);
  let gustDrift = 0;
  let hazeNow = 0;

  let biome: Biome | null = null;
  let density = 1;
  const applyDensity = () => {
    if (biome) partGeo.setDrawRange(0, Math.round(Math.min(MAX_PARTICLES, biome.particle.count) * density));
    rainGeo.setDrawRange(0, Math.round(DROPS * density) * 2);
  };
  const tint = new Color('#ffffff');
  const tintTarget = new Color('#ffffff');
  let tintAmount = 0;
  let tintAmountTarget = 0;
  const tmp = new Color();
  const setRGB = (c: Color, v: RGB) => c.setRGB(v[0], v[1], v[2], SRGBColorSpace);
  const tinted = (v: RGB, amount: number): [number, number, number] => {
    const t = tmp.copy(tint).convertLinearToSRGB();
    return [v[0] + (t.r - v[0]) * amount, v[1] + (t.g - v[1]) * amount, v[2] + (t.b - v[2]) * amount];
  };

  return {
    setQuality(size, particleScale) {
      density = particleScale;
      applyDensity();
      if (sun.shadow.mapSize.x === size) return;
      sun.shadow.mapSize.set(size, size);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    },
    setBiome(b, instant) {
      biome = b;
      tintTarget.set(b.tint);
      tintAmountTarget = b.tintAmount;
      if (instant) {
        tint.copy(tintTarget);
        tintAmount = tintAmountTarget;
      }
      partMat.color.set(b.particle.color);
      partMat.size = b.particle.size * 1.25;
      applyDensity();
      partMat.blending = b.weather === 'fireflies' || b.weather === 'eclipse' ? AdditiveBlending : NormalBlending;
      partMat.needsUpdate = true;
      rain.visible = b.weather === 'petals';
    },
    update(a, time, dt, distance, motion, wind = 0, haze = 0, moon = 0) {
      moonLight.intensity = moon * 2.6;
      const f = Math.min(1, dt * 6);
      tint.lerp(tintTarget, f);
      tintAmount += (tintAmountTarget - tintAmount) * f;
      const horizon = tinted(a.skyHorizon, tintAmount);
      skyUniforms.top.value.set(...tinted(a.skyTop, tintAmount * 0.8));
      skyUniforms.horizon.value.set(...horizon);
      const fog = scene.fog as Fog;
      setRGB(fog.color, tinted(a.fog, tintAmount));
      hazeNow += (haze - hazeNow) * Math.min(1, dt * 3);
      fog.near = distance + 14 - hazeNow * 26;
      fog.far = distance + 125 - hazeNow * 85;

      setRGB(hemi.color, tinted(a.hemiSky, tintAmount * 0.6));
      setRGB(hemi.groundColor, a.hemiGround);
      hemi.intensity = a.hemiIntensity * 1.35;
      setRGB(sun.color, tinted(a.sunColor, tintAmount * 0.35));
      sun.intensity = a.sunIntensity;
      const ce = Math.cos(a.sunElevation);
      sun.position.set(Math.sin(a.sunAzimuth) * ce, Math.sin(a.sunElevation), Math.cos(a.sunAzimuth) * ce).multiplyScalar(60);
      // đĩa mặt trời/trăng đặt thấp phía chân trời xa để thấy được từ camera
      orb.position.set(-Math.sin(a.sunAzimuth) * 170, 18 + a.sunElevation * 60, -250);
      setRGB(orb.material.color, a.sunColor);
      orb.scale.setScalar(a.night > 0.5 ? 24 : 46);
      starMat.opacity = Math.max(0, a.night - 0.3) * 1.2;

      if (biome) {
        const p = biome.particle;
        const t = motion ? time : 0;
        const n = Math.min(MAX_PARTICLES, p.count);
        const glowy = biome.weather === 'fireflies';
        const height = glowy ? 4 : biome.weather === 'mist' ? 5 : 15;
        partMat.opacity = p.dayOpacity + (1 - p.dayOpacity) * Math.max(a.night, moon);
        if (biome.weather === 'mist') partMat.opacity *= 0.3;
        gustDrift += dt * wind * 9;
        for (let i = 0; i < n; i++) {
          const x = base[i * 4]!;
          const h = base[i * 4 + 1]!;
          const z = base[i * 4 + 2]!;
          const s = base[i * 4 + 3]!;
          const fall = (((h * height - t * p.fall * (0.6 + (s % 1) * 0.8)) % height) + height) % height;
          const blown = gustDrift ? ((((x + gustDrift + 24) % 48) + 48) % 48) - 24 : x;
          partPos[i * 3] = blown + Math.sin(t * 0.7 + s) * p.sway;
          partPos[i * 3 + 1] = 0.5 + fall + (glowy ? Math.sin(t * 1.4 + s * 3) * 0.35 : 0);
          partPos[i * 3 + 2] = z + Math.cos(t * 0.53 + s * 2) * p.sway;
        }
        partGeo.attributes.position!.needsUpdate = true;
        if (rain.visible) {
          for (let i = 0; i < DROPS; i++) {
            const h = (((base[i * 4 + 1]! * 16 - t * (13 + (base[i * 4 + 3]! % 4))) % 16) + 16) % 16;
            const x = base[i * 4]! + h * 0.22;
            const z = base[i * 4 + 2]!;
            rainPos.set([x, h, z, x + 0.14, h + 0.65, z], i * 6);
          }
          rainGeo.attributes.position!.needsUpdate = true;
        }
      }
      return a.exposure;
    },
  };
}
