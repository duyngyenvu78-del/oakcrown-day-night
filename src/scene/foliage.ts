// Tán lá low-poly vát cạnh: khối đa diện biến dạng theo seed, mỗi mặt một sắc sáng/trung/tối.
// Geometry không chỉ số nên pháp tuyến là pháp tuyến mặt (cạnh sắc); màu nằm ở thuộc tính `color`.
import { BufferAttribute, ConeGeometry, IcosahedronGeometry, Vector3, type BufferGeometry } from 'three';
import { mulberry32 } from './random';

/** nhiễu theo toạ độ đỉnh: đỉnh trùng nhau dịch như nhau nên khối không nứt */
const noise = (x: number, y: number, z: number, seed: number) => {
  const n = Math.sin(Math.round(x * 97) * 12.9898 + Math.round(y * 89) * 78.233 + Math.round(z * 83) * 37.719 + seed * 4.1) * 43758.5453;
  return n - Math.floor(n);
};

function facet(geo: BufferGeometry, seed: number): BufferGeometry {
  geo.deleteAttribute('uv');
  geo.computeVertexNormals();
  const normal = geo.attributes.normal!;
  const rnd = mulberry32(seed * 31 + 7);
  const color = new Float32Array(normal.count * 3);
  for (let i = 0; i < normal.count; i += 3) {
    const up = normal.getY(i);
    // ba tầng rõ: đỉnh đón nắng, sườn, bụng tối
    const tier = up > 0.45 ? 1.2 : up > -0.2 ? 0.96 : 0.68;
    const k = tier + (rnd() - 0.5) * 0.16;
    for (let j = i; j < i + 3; j++) color.set([k, k, k * (up > 0.45 ? 0.9 : 1)], j * 3);
  }
  geo.setAttribute('color', new BufferAttribute(color, 3));
  return geo;
}

export function facetClump(r: number, seed: number, detail = 1, rough = 0.2): BufferGeometry {
  const geo = new IcosahedronGeometry(r, detail);
  const p = geo.attributes.position!;
  const v = new Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    v.multiplyScalar(1 + (noise(v.x / r, v.y / r, v.z / r, seed) - 0.5) * rough * 2);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  return facet(geo, seed);
}

/** tầng lá thông: vành răng cưa so le */
export function facetCone(r: number, h: number, seed: number, sides = 9): BufferGeometry {
  const indexed = new ConeGeometry(r, h, sides);
  const geo = indexed.toNonIndexed();
  indexed.dispose();
  const p = geo.attributes.position!;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const radius = Math.hypot(x, z);
    if (y > -h / 2 + 1e-3 || radius < 1e-3) continue;
    const step = Math.round((Math.atan2(x, z) / (Math.PI * 2)) * sides);
    const k = ((step % 2) + 2) % 2 ? 0.82 : 1.1;
    p.setXYZ(i, x * k, y + (noise(x, 0, z, seed) - 0.5) * h * 0.22, z * k);
  }
  return facet(geo, seed);
}
