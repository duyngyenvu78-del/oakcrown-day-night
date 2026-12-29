import type { BiomeId, WeatherId } from '../game/types';

export interface Biome {
  id: BiomeId;
  weather: WeatherId;
  /** tán cây sồi: nắng, giữa, bóng */
  leaves: [string, string, string];
  grass: string;
  grassPatch: string;
  pine: [string, string];
  broadleaf: [string, string];
  bush: string;
  flower: string;
  rock: string;
  cobble: string;
  path: string;
  lantern: string;
  crystal: string;
  /** phủ màu khí quyển lên trời và sương */
  tint: string;
  tintAmount: number;
  particle: { color: string; size: number; count: number; fall: number; sway: number; dayOpacity: number };
  themeDay: string;
  themeNight: string;
}

export const BIOMES: Record<BiomeId, Biome> = {
  oak_spring: {
    id: 'oak_spring', weather: 'fireflies', leaves: ['#8fcf4a', '#5fa838', '#3d7f33'], grass: '#78ad45', grassPatch: '#5f9440',
    pine: ['#3f7d46', '#2f6440'], broadleaf: ['#74b842', '#4f9438'], bush: '#58973a', flower: '#ffe27a', rock: '#9a9b8c', cobble: '#c3b9a0', path: '#b89262',
    lantern: '#ffb347', crystal: '#ffc93c', tint: '#8fd0a0', tintAmount: 0.06,
    particle: { color: '#ffe680', size: 0.34, count: 130, fall: 0, sway: 1, dayOpacity: 0.25 }, themeDay: '#4f7f3a', themeNight: '#16203c',
  },
  sakura_valley: {
    id: 'sakura_valley', weather: 'petals', leaves: ['#ffd0e0', '#f79dbd', '#d9698f'], grass: '#8fb566', grassPatch: '#a9b373',
    pine: ['#4d8a5e', '#38714e'], broadleaf: ['#ffb7d0', '#e884a8'], bush: '#7fa852', flower: '#ffc2da', rock: '#a89ba0', cobble: '#d3c2b8', path: '#c99f80',
    lantern: '#ff9e7a', crystal: '#ffd86b', tint: '#ffb3cc', tintAmount: 0.22,
    particle: { color: '#ffc6da', size: 0.32, count: 260, fall: 0.9, sway: 1.4, dayOpacity: 0.95 }, themeDay: '#b05f7d', themeNight: '#2a1c40',
  },
  autumn_blaze: {
    id: 'autumn_blaze', weather: 'leaves', leaves: ['#ffb43a', '#ee6f26', '#b83a22'], grass: '#b59a42', grassPatch: '#a7742f',
    pine: ['#5d7038', '#47592f'], broadleaf: ['#f0892a', '#c4481f'], bush: '#b0602a', flower: '#ffb03a', rock: '#96877a', cobble: '#c6ac8c', path: '#a8764a',
    lantern: '#ff8a2a', crystal: '#ff9a3c', tint: '#ff9a4d', tintAmount: 0.2,
    particle: { color: '#ff8a2a', size: 0.4, count: 200, fall: 1.2, sway: 1.8, dayOpacity: 0.95 }, themeDay: '#9a4a1e', themeNight: '#2a1a2e',
  },
  observatory_ridge: {
    id: 'observatory_ridge', weather: 'mist', leaves: ['#8fc0a8', '#5b9488', '#376a70'], grass: '#7d9a78', grassPatch: '#8b8f82',
    pine: ['#3d6a68', '#2c5258'], broadleaf: ['#6f9f8a', '#4d7a74'], bush: '#5d8468', flower: '#cfe0ff', rock: '#8d93a6', cobble: '#aeb4c2', path: '#9c8a74',
    lantern: '#9fd8ff', crystal: '#9fe0ff', tint: '#8fa8d8', tintAmount: 0.25,
    particle: { color: '#dbe8ff', size: 1.5, count: 90, fall: 0.05, sway: 2.2, dayOpacity: 0.22 }, themeDay: '#56708c', themeNight: '#141c34',
  },
  frost_peak: {
    id: 'frost_peak', weather: 'snow', leaves: ['#ffffff', '#cfe8f7', '#8fbcd8'], grass: '#dbe8ee', grassPatch: '#bcd2de',
    pine: ['#8fb8bd', '#5f8f9c'], broadleaf: ['#e8f4fb', '#a9cce0'], bush: '#b8d3dc', flower: '#ffffff', rock: '#aab6c4', cobble: '#cfd9e2', path: '#b9b2ae',
    lantern: '#ffc061', crystal: '#a8ecff', tint: '#cfe6ff', tintAmount: 0.3,
    particle: { color: '#ffffff', size: 0.26, count: 420, fall: 1.6, sway: 0.8, dayOpacity: 1 }, themeDay: '#8aa9c2', themeNight: '#152240',
  },
  eclipse_finale: {
    id: 'eclipse_finale', weather: 'eclipse', leaves: ['#ffcf5e', '#9a5fd0', '#53307f'], grass: '#776c96', grassPatch: '#5a507e',
    pine: ['#46396a', '#332850'], broadleaf: ['#7a54a8', '#513878'], bush: '#5a4680', flower: '#ffd36b', rock: '#777090', cobble: '#948aa8', path: '#86707a',
    lantern: '#ffcb45', crystal: '#ffd24a', tint: '#7f46b4', tintAmount: 0.32,
    particle: { color: '#ffb84a', size: 0.3, count: 220, fall: -0.7, sway: 1.1, dayOpacity: 0.8 }, themeDay: '#5b3380', themeNight: '#170c2c',
  },
};
