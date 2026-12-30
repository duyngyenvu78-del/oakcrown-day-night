import {
  AdditiveBlending, Box3, BufferGeometry, Color, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, Sprite, SpriteMaterial, type Material, type Texture,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Biome } from './biomes';

const box = new Box3();

/** Đặt đáy hộp bao của vật đúng cao độ y — không vật nào lơ lửng. */
export function groundObjectAt<T extends Object3D>(obj: T, y: number): T {
  obj.updateWorldMatrix(true, true);
  box.setFromObject(obj);
  if (!box.isEmpty()) obj.position.y += y - box.min.y;
  obj.updateWorldMatrix(false, true);
  return obj;
}

/** Màu đổi mượt theo chương. */
export class Tinter {
  private items: { color: Color; pick: (b: Biome) => string; target: Color }[] = [];
  add(color: Color, pick: (b: Biome) => string): void {
    this.items.push({ color, pick, target: new Color() });
  }
  lambert(pick: (b: Biome) => string, extra: ConstructorParameters<typeof MeshLambertMaterial>[0] = {}): MeshLambertMaterial {
    const m = new MeshLambertMaterial(extra);
    this.add(m.color, pick);
    return m;
  }
  apply(b: Biome, instant: boolean): void {
    for (const it of this.items) {
      it.target.set(it.pick(b));
      if (instant) it.color.copy(it.target);
    }
  }
  standard(pick: (b: Biome) => string, extra: ConstructorParameters<typeof MeshStandardMaterial>[0] = {}): MeshStandardMaterial {
    const m = new MeshStandardMaterial(extra);
    this.add(m.color, pick);
    return m;
  }
  update(dt: number): void {
    const f = Math.min(1, dt * 7);
    for (const it of this.items) it.color.lerp(it.target, f);
  }
}

export function mesh(geo: BufferGeometry, mat: Material, x = 0, y = 0, z = 0, shadow = true): Mesh {
  const m = new Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = shadow;
  return m;
}

/** bóng tiếp xúc mềm sát đất (AO decal) */
export function aoDecal(map: Texture, rx: number, rz: number, opacity = 0.8): Mesh {
  const m = new Mesh(
    new PlaneGeometry(rx * 2, rz * 2).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ map, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  );
  m.renderOrder = 1;
  return m;
}

export function glowSprite(map: Texture, color: string, size: number, opacity = 1): Sprite {
  const s = new Sprite(new SpriteMaterial({ map, color, transparent: true, opacity, depthWrite: false, blending: AdditiveBlending }));
  s.scale.setScalar(size);
  return s;
}

export const basic = (color: string, extra: ConstructorParameters<typeof MeshBasicMaterial>[0] = {}) => new MeshBasicMaterial({ color, ...extra });
export const lambert = (color: string, extra: ConstructorParameters<typeof MeshLambertMaterial>[0] = {}) => new MeshLambertMaterial({ color, ...extra });

/** Gộp mọi mesh của một mẫu thành 1 geometry (dùng cho InstancedMesh). */
export function bake(meshes: Mesh[]): BufferGeometry {
  const parts = meshes.map((m) => {
    m.updateWorldMatrix(true, false);
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    g.applyMatrix4(m.matrixWorld);
    return g;
  });
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged!;
}
