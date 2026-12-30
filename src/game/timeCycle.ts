// Đường cong ánh sáng thuần TypeScript: t ∈ [0,1] (Bình Minh → Trưa → Hoàng Hôn → Đêm → Rạng Đông).
import type { TimePhase } from './types';

export type RGB = [number, number, number];

export interface Atmosphere {
  skyTop: RGB;
  skyHorizon: RGB;
  fog: RGB;
  sunColor: RGB;
  sunIntensity: number;
  /** radian trên đường chân trời */
  sunElevation: number;
  sunAzimuth: number;
  hemiSky: RGB;
  hemiGround: RGB;
  hemiIntensity: number;
  exposure: number;
  torch: number;
  wolfEyes: number;
  /** 0 = ban ngày, 1 = đêm (trăng, sao, đom đóm) */
  night: number;
}

export const PHASE_T = { dawn: 0, morning: 0.24, day: 0.28, dusk: 0.6, night: 0.82 } as const;

type Key = Omit<Atmosphere, 'torch' | 'wolfEyes'> & { t: number };

const hex = (h: string): RGB => {
  const n = parseInt(h.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

const k = (
  t: number, top: string, horizon: string, fog: string, sun: string, sunIntensity: number, elevation: number, azimuth: number,
  hemiSky: string, hemiGround: string, hemiIntensity: number, exposure: number, night: number,
): Key => ({
  t, skyTop: hex(top), skyHorizon: hex(horizon), fog: hex(fog), sunColor: hex(sun), sunIntensity,
  sunElevation: elevation, sunAzimuth: azimuth, hemiSky: hex(hemiSky), hemiGround: hex(hemiGround), hemiIntensity, exposure, night,
});

const KEYS: Key[] = [
  k(0.0, '#6f9fd8', '#ffd3a0', '#e9c7a8', '#ffc98a', 2.0, 0.42, -1.1, '#cfe2ff', '#6b5a3a', 1.0, 1.02, 0.15),
  // bình minh trong trẻo (mặc định ở Sảnh): nắng vàng xiên từ trước-trái, bóng xanh trời
  k(0.24, '#4f97e4', '#ffe4b4', '#d6dcc4', '#ffd48e', 3.05, 0.62, -0.75, '#b8d6ff', '#93683a', 0.95, 1.05, 0),
  k(0.28, '#4f9fe6', '#cdeeff', '#c3ddd8', '#fff3d6', 2.7, 1.05, 0.5, '#dcefff', '#6f7a44', 1.15, 1.0, 0),
  k(0.58, '#574a8f', '#ff9a52', '#c9825f', '#ff8a3a', 2.2, 0.34, 1.15, '#ffc7a0', '#4f3a3a', 0.85, 1.05, 0.25),
  k(0.8, '#090c34', '#483a7c', '#2a2560', '#93aaff', 1.25, 0.85, -0.6, '#6670d6', '#2a1a34', 0.75, 1.14, 1),
  k(1.0, '#3d5a9e', '#f7b7a0', '#b79aa8', '#ffc4a0', 1.5, 0.3, -1.3, '#b9c8f5', '#4d4250', 0.9, 1.05, 0.35),
];

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : Number.isFinite(v) ? v : 0);
const smooth = (a: number, b: number, v: number) => {
  const x = clamp01((v - a) / (b - a));
  return x * x * (3 - 2 * x);
};
const mix = (a: number, b: number, f: number) => a + (b - a) * f;
const mixRGB = (a: RGB, b: RGB, f: number): RGB => [mix(a[0], b[0], f), mix(a[1], b[1], f), mix(a[2], b[2], f)];

export function torchIntensity(t: number): number {
  const x = clamp01(t);
  // âm ỉ ban ngày, bừng sáng đúng mốc 0.50, dịu lại khi rạng đông
  return mix(mix(0.12, 1, smooth(0.4, 0.5, x)), 0.55, smooth(0.9, 1, x));
}

export function wolfEyeVisibility(t: number): number {
  const x = clamp01(t);
  return x < 0.62 ? 0 : smooth(0.62, 0.72, x) * (1 - smooth(0.9, 0.98, x));
}

export function phaseOf(t: number): TimePhase {
  const x = clamp01(t);
  if (x < 0.14) return 'dawn';
  if (x < 0.46) return 'day';
  if (x < 0.7) return 'dusk';
  return x < 0.93 ? 'night' : 'dawn';
}

export function sampleAtmosphere(t: number): Atmosphere {
  const x = clamp01(t);
  let i = 0;
  while (i < KEYS.length - 2 && x > KEYS[i + 1]!.t) i++;
  const a = KEYS[i]!;
  const b = KEYS[i + 1]!;
  const f = smooth(a.t, b.t, x);
  return {
    skyTop: mixRGB(a.skyTop, b.skyTop, f),
    skyHorizon: mixRGB(a.skyHorizon, b.skyHorizon, f),
    fog: mixRGB(a.fog, b.fog, f),
    sunColor: mixRGB(a.sunColor, b.sunColor, f),
    sunIntensity: mix(a.sunIntensity, b.sunIntensity, f),
    sunElevation: mix(a.sunElevation, b.sunElevation, f),
    sunAzimuth: mix(a.sunAzimuth, b.sunAzimuth, f),
    hemiSky: mixRGB(a.hemiSky, b.hemiSky, f),
    hemiGround: mixRGB(a.hemiGround, b.hemiGround, f),
    hemiIntensity: mix(a.hemiIntensity, b.hemiIntensity, f),
    exposure: mix(a.exposure, b.exposure, f),
    night: mix(a.night, b.night, f),
    torch: torchIntensity(x),
    wolfEyes: wolfEyeVisibility(x),
  };
}
