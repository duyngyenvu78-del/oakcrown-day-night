// Lâu Đài Cây Sồi Thái Dương.
import {
  BoxGeometry, CatmullRomCurve3, MeshBasicMaterial, ConeGeometry, CylinderGeometry, ExtrudeGeometry, Group, IcosahedronGeometry, LatheGeometry, Mesh,
  MeshLambertMaterial, MeshStandardMaterial, OctahedronGeometry, PointLight, Shape, Sprite, TubeGeometry, Vector2, Vector3, type BufferGeometry,
} from 'three';
import { SHARDS } from '../game/catalog';
import type { ShardId } from '../game/types';
import { oakTotal, type OakUpgrades } from '../game/oakTree';
import { createOakBloom } from './oakBloom';
import { facetClump } from './foliage';
import { aoDecal, bake, basic, glowSprite, groundObjectAt, lambert, mesh, type Tinter } from './kit';
import { mulberry32 } from './random';
import type { Textures } from './textures';

export interface Castle {
  group: Group;
  lights: PointLight[];
  glows: Sprite[];
  flames: Mesh[];
  crystal: MeshStandardMaterial;
  /** thắp các Mảnh Nhật Thạch đã thu hồi */
  setShards(ids: readonly ShardId[]): void;
  /** Đại Thụ Phục Hồi: rễ vàng, hoa, đèn lồng, đom đóm */
  setOak(up: OakUpgrades): void;
  setDensity(k: number): void;
  update(time: number): void;
  /** Làm mờ tán lá khi do thám để không che bãi đất. */
  setFade(opacity: number, trunk?: number): void;
}

function tube(points: Vector3[], r0: number, r1: number): BufferGeometry {
  const curve = new CatmullRomCurve3(points);
  const segments = 20;
  const radial = 10;
  const geo = new TubeGeometry(curve, segments, 1, radial, false);
  const pos = geo.attributes.position!;
  const center = new Vector3();
  const v = new Vector3();
  for (let i = 0; i <= segments; i++) {
    curve.getPointAt(i / segments, center);
    const r = r0 + (r1 - r0) * (i / segments);
    for (let j = 0; j <= radial; j++) {
      const k = i * (radial + 1) + j;
      v.fromBufferAttribute(pos, k).sub(center).multiplyScalar(r).add(center);
      pos.setXYZ(k, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

export function createCastle(tex: Textures, tint: Tinter, groundY: number): Castle {
  const group = new Group();
  const body = new Group(); // thân + rễ, được đặt chạm nền
  const rnd = mulberry32(5);

  const bark = new MeshStandardMaterial({ color: '#8a5c3a', map: tex.bark, roughness: 0.95, transparent: true });
  const profile = [[0, 0.05], [2.75, 0.05], [2.25, 0.55], [1.8, 1.5], [1.55, 2.9], [1.65, 4.4], [1.95, 5.5], [1.35, 6.4], [0.4, 7.2]];
  const trunkGeo = new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), 56);
  const pos = trunkGeo.attributes.position!;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const a = Math.atan2(z, x) + y * 0.2;
    const r = Math.hypot(x, z) * (1 + 0.085 * Math.sin(a * 7 - y * 2.2) + 0.04 * Math.sin(a * 13 + y * 3));
    pos.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r);
  }
  trunkGeo.computeVertexNormals();
  body.add(mesh(trunkGeo, bark));

  // rễ bạnh bám xuống sân (vật liệu riêng để sáng vàng khi nâng Đại Thụ)
  const rootMat = bark.clone();
  const veinMat = new MeshBasicMaterial({ color: '#ffd24a', toneMapped: false, transparent: true, opacity: 0 });
  const veins: Mesh[] = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.35;
    // chừa lối vào cổng ở phía +z
    if (Math.abs(a - Math.PI / 2) < 0.42) continue;
    const reach = 3.4 + rnd() * 0.6;
    const at = (r: number, y: number, twist = 0) => new Vector3(Math.cos(a + twist) * r, y, Math.sin(a + twist) * r);
    body.add(mesh(tube([at(1.2, 2.0), at(2.2, 0.85, 0.06), at(3.0, 0.3, -0.04), at(reach, 0.14, 0.08)], 0.62, 0.13), rootMat));
    // mạch vàng chạy dọc sống rễ (đường dài, không phải chấm tròn)
    const vein = mesh(tube([at(1.5, 2.45), at(2.2, 1.34, 0.06), at(3.0, 0.6, -0.04), at(reach, 0.29, 0.08)], 0.085, 0.035), veinMat, 0, 0, 0, false);
    veins.push(vein);
    body.add(vein);
    body.add(mesh(new IcosahedronGeometry(0.2, 1), rootMat, Math.cos(a + 0.08) * reach, 0.18, Math.sin(a + 0.08) * reach));
  }
  groundObjectAt(body, groundY);
  group.add(body);

  // dây leo bám rễ và quấn lên lưng thân (không chạy mặt trước để khỏi che cửa sổ)
  const vineMat = new MeshLambertMaterial({ color: '#4f7d33', transparent: true });
  const leafletMat = tint.lambert((b) => b.leaves[1], { transparent: true, flatShading: true });
  const vines: Mesh[] = [];
  const leaflets: Mesh[] = [];
  const leaflet = new IcosahedronGeometry(0.13, 0);
  const vine = (points: Vector3[]) => {
    vines.push(mesh(tube(points, 0.075, 0.03), vineMat));
    const curve = new CatmullRomCurve3(points);
    for (let k = 1; k < 16; k++) {
      const p = curve.getPointAt(k / 16);
      const l = mesh(leaflet, leafletMat, p.x + (rnd() - 0.5) * 0.18, p.y + 0.06, p.z + (rnd() - 0.5) * 0.18);
      l.scale.set(1.15, 0.45, 0.8);
      l.rotation.set(rnd(), rnd() * 6, rnd());
      leaflets.push(l);
    }
  };
  const onTrunk = (a: number, r: number, y: number) => new Vector3(Math.cos(a) * r, groundY + y, Math.sin(a) * r);
  for (const [a, turn] of [[0.95, 0.5], [2.35, -0.5]] as const) {
    vine([onTrunk(a - 0.3, 3.5, 0.3), onTrunk(a, 2.6, 0.9), onTrunk(a + turn * 0.3, 1.95, 1.5), onTrunk(a + turn * 0.7, 1.72, 2.5), onTrunk(a + turn * 0.35, 1.7, 3.3)]);
  }
  for (const a of [3.6, 5.3]) vine([onTrunk(a, 2.7, 0.5), onTrunk(a + 0.45, 1.9, 1.8), onTrunk(a + 0.9, 1.78, 3.4), onTrunk(a + 1.4, 1.82, 4.6), onTrunk(a + 1.7, 2.0, 5.5)]);
  for (const [parts, mat] of [[vines, vineMat], [leaflets, leafletMat]] as const) group.add(mesh(bake(parts), mat));
  vines.forEach((v) => v.geometry.dispose());
  leaflet.dispose();

  // bóng tiếp xúc dưới gốc cây
  const treeShade = aoDecal(tex.shadow, 5.2, 5.2, 0.85);
  treeShade.position.y = groundY + 0.015;
  group.add(treeShade);

  // cành
  const crown = new Group();
  const branchMat = new MeshLambertMaterial({ color: '#7a4f31', map: tex.bark, transparent: true });
  const branch = (to: [number, number, number], r = 0.45, parent: Group = crown, mat: MeshLambertMaterial = branchMat) => {
    const [x, y, z] = to;
    parent.add(mesh(tube([new Vector3(x * 0.15, 4.3, z * 0.15), new Vector3(x * 0.55, (4.6 + y) / 2 + 0.3, z * 0.55), new Vector3(x, y, z)], r, 0.12), mat));
  };
  ([[3.6, 7.2, 0.6], [-3.6, 7.4, 0.3], [0.5, 8.2, -3.4], [1.4, 8.6, 2.2], [-2.2, 8.0, -2.2], [-1.6, 9.0, 1.8]] as [number, number, number][]).forEach((b) => branch(b));

  // tán lá low-poly vát cạnh: 3 tông theo hướng nắng, mỗi tông gộp thành một mesh
  const leafMats = [0, 1, 2].map((i) => tint.standard((b) => b.leaves[i]!, { transparent: true, vertexColors: true, flatShading: true, roughness: 0.84 }));
  const blobs: [number, number, number, number][] = [
    [0, 9.9, 0, 2.5], [2.6, 8.7, 0.8, 2.0], [-2.7, 8.8, 0.5, 2.1], [0.4, 8.6, -2.7, 2.1], [0.9, 8.7, 2.3, 1.75], [-1.7, 9.6, -1.6, 1.8], [1.8, 9.9, -1.3, 1.7],
    [-1.3, 10.4, 1.0, 1.6], [1.3, 10.9, 0.5, 1.45], [-0.3, 11.3, -0.5, 1.35], [3.8, 7.5, -0.6, 1.4], [-3.9, 7.6, -0.5, 1.45], [2.7, 7.6, -2.3, 1.5],
    [-2.6, 7.7, -2.2, 1.55], [-2.2, 7.8, 2.0, 1.35], [2.6, 7.7, 2.1, 1.3], [-0.4, 8.0, -3.8, 1.35], [0, 7.7, 1.9, 1.15],
  ];
  const tones: Mesh[][] = [[], [], []];
  const clump = (tone: number, r: number, seed: number, detail: number, x: number, y: number, z: number) => {
    const m = mesh(facetClump(r, seed, detail, detail > 1 ? 0.13 : 0.22), leafMats[tone]!, x, y, z);
    m.rotation.set(rnd() * 0.5, rnd() * 6.28, rnd() * 0.5);
    tones[tone]!.push(m);
  };
  blobs.forEach(([x, y, z, r], n) => {
    const light = (y - 9) * 0.6 + x * 0.22 + z * 0.12;
    const tone = light > 0.55 ? 0 : light > -0.65 ? 1 : 2;
    clump(tone, r * 0.94, n, 2, x, y, z);
    // chùm nhỏ viền ngoài phá đường bao tròn; chùm trên cao đón nắng, chùm dưới ngả tối
    for (let k = 0; k < 9; k++) {
      const a = rnd() * Math.PI * 2;
      const e = rnd() * 2 - 0.65;
      clump(e > 0.6 ? Math.max(0, tone - 1) : e < -0.25 ? Math.min(2, tone + 1) : tone, r * (0.27 + rnd() * 0.17), n * 11 + k, 1,
        x + Math.cos(a) * Math.cos(e) * r * 0.88, y + Math.sin(e) * r * 0.85, z + Math.sin(a) * Math.cos(e) * r * 0.88);
    }
  });
  tones.forEach((parts, tone) => {
    crown.add(mesh(bake(parts), leafMats[tone]!));
    parts.forEach((p) => p.geometry.dispose());
  });
  group.add(crown);

  // cổng vòm đá sồi
  const gate = new Group();
  const stone = tint.lambert((b) => b.cobble);
  const wood = lambert('#5a3620', { map: tex.bark });
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 4; i++) gate.add(mesh(new BoxGeometry(0.52, 0.46, 0.7), stone, sx * 1.02, 0.23 + i * 0.48, 0));
  }
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * Math.PI;
    const s = mesh(new BoxGeometry(0.48, 0.42, 0.72), stone, Math.cos(a) * 1.02, 1.92 + Math.sin(a) * 1.02, 0);
    s.rotation.z = a - Math.PI / 2;
    gate.add(s);
  }
  const door = new Shape();
  door.moveTo(-0.8, 0);
  door.lineTo(-0.8, 1.9);
  door.absarc(0, 1.9, 0.8, Math.PI, 0, true);
  door.lineTo(0.8, 0);
  door.closePath();
  gate.add(mesh(new ExtrudeGeometry(door, { depth: 0.25, bevelEnabled: false }), wood, 0, 0, -0.2));
  for (const x of [-0.4, 0, 0.4]) gate.add(mesh(new BoxGeometry(0.05, 2.3, 0.04), lambert('#2f1b10'), x, 1.15, 0.07));
  const gold = new MeshStandardMaterial({ color: '#e9b63a', metalness: 0.45, roughness: 0.4, emissive: '#5a3a00' });
  const emblem = mesh(new CylinderGeometry(0.55, 0.55, 0.16, 24), gold, 0, 3.35, 0.35);
  emblem.rotation.x = Math.PI / 2;
  gate.add(emblem);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const ray = mesh(new ConeGeometry(0.11, 0.34, 4), gold, Math.cos(a) * 0.68, 3.35 + Math.sin(a) * 0.68, 0.35);
    ray.rotation.z = a - Math.PI / 2;
    gate.add(ray);
  }
  const crystal = new MeshStandardMaterial({ color: '#ffd45a', emissive: '#ff9d1c', emissiveIntensity: 1.4, roughness: 0.25 });
  gate.add(mesh(new OctahedronGeometry(0.32), crystal, 0, 3.35, 0.52, false));
  gate.position.z = 2.55;
  groundObjectAt(gate, groundY);
  group.add(gate);
  const sunGlow = glowSprite(tex.glow, '#ffc04a', 2.2, 0.55);
  sunGlow.position.set(0, groundY + 3.35, 3.25);
  group.add(sunGlow);

  // 5 Mảnh Nhật Thạch khảm vào cổng vòm (2 trụ, 2 vai vòm, giữa đỉnh cánh cửa — thấp hơn huy hiệu mặt trời); mảnh chưa thu hồi là hốc đá tối
  const socket = lambert('#3a2616');
  const shardAt: [number, number][] = [[-1.02, 0.95], [-0.82, 2.56], [0, 2.22], [0.82, 2.56], [1.02, 0.95]];
  const face = gate.position.z + 0.37;
  const shards = SHARDS.map((def, i) => {
    const [x, y] = shardAt[i]!;
    // mảnh giữa gắn thẳng lên mặt cửa gỗ, không lơ lửng
    const z = x === 0 ? gate.position.z + 0.1 : face;
    const hollow = mesh(new CylinderGeometry(0.27, 0.29, 0.08, 6), socket, x, groundY + y, z, false);
    hollow.rotation.x = Math.PI / 2;
    const gem = mesh(new OctahedronGeometry(0.19), new MeshBasicMaterial({ color: def.color, toneMapped: false, fog: false }), x, groundY + y, z + 0.09, false);
    gem.scale.set(0.9, 1.35, 0.6);
    const halo = glowSprite(tex.glow, def.color, 0.8, 0.28);
    halo.position.set(x, groundY + y, z + 0.25);
    gem.visible = halo.visible = false;
    group.add(hollow, gem, halo);
    return { id: def.id, gem, halo };
  });

  // bậc đá trước cổng vòm: ba bậc, mỗi bậc ghép từ các phiến lệch nhau
  const slabTone = tint.lambert((b) => b.rock);
  [[3.4, 3.9, 0.08], [2.9, 3.52, 0.16], [2.4, 3.14, 0.24]].forEach(([w, z, h], i) => {
    const n = 4 - (i > 1 ? 1 : 0);
    for (let k = 0; k < n; k++) {
      const slab = mesh(new BoxGeometry(w! / n - 0.05, h!, 0.46), k % 2 ? stone : slabTone, -w! / 2 + (k + 0.5) * (w! / n), groundY + h! / 2, z! + (rnd() - 0.5) * 0.05);
      slab.rotation.y = (rnd() - 0.5) * 0.06;
      group.add(slab);
    }
  });

  // hai trụ đuốc gỗ bọc đai đồng hai bên lối lên
  const glows: Sprite[] = [sunGlow];
  const flames: Mesh[] = [];
  const braziers: Group[] = [];
  const iron = new MeshStandardMaterial({ color: '#4a4038', metalness: 0.55, roughness: 0.5 });
  const flameOuter = basic('#ff9a2c');
  const flameInner = basic('#fff0a8');
  for (const sx of [-1.95, 1.95]) {
    const post = new Group();
    post.add(mesh(new CylinderGeometry(0.2, 0.24, 0.18, 6), slabTone, 0, 0.09, 0));
    post.add(mesh(new CylinderGeometry(0.07, 0.11, 1.5, 6), wood, 0, 0.9, 0));
    for (const y of [0.35, 1.05, 1.55]) post.add(mesh(new CylinderGeometry(0.12, 0.12, 0.07, 8), gold, 0, y, 0));
    post.add(mesh(new CylinderGeometry(0.24, 0.12, 0.22, 6), iron, 0, 1.73, 0));
    const fire = new Group();
    fire.add(mesh(new ConeGeometry(0.17, 0.5, 6), flameOuter, 0, 0.25, 0, false), mesh(new ConeGeometry(0.085, 0.3, 5), flameInner, 0, 0.16, 0.08, false));
    fire.position.y = 1.82;
    braziers.push(fire);
    const g = glowSprite(tex.glow, '#ff9a30', 2.2, 0.6);
    g.position.y = 2.05;
    glows.push(g);
    const shade = aoDecal(tex.shadow, 0.5, 0.5, 0.9);
    shade.position.y = 0.02;
    post.add(fire, g, shade);
    post.position.set(sx, groundY, 3.55);
    group.add(post);
  }

  const cap = lambert('#4a2d18');

  // cửa sổ vòm gỗ tối, khung chữ thập, đèn hổ phách sâu bên trong.
  // So le độ cao và cách nhau hơn 90° để không bao giờ thành một cặp "mắt".
  const arch = (w: number, h: number, hole?: number) => {
    const path = (shape: Shape, hw: number, hh: number) => {
      shape.moveTo(-hw, -hh);
      shape.lineTo(hw, -hh);
      shape.lineTo(hw, hh - hw);
      shape.absarc(0, hh - hw, hw, 0, Math.PI, false);
      shape.lineTo(-hw, -hh);
      return shape;
    };
    const shape = path(new Shape(), w / 2, h / 2);
    if (hole) shape.holes.push(path(new Shape(), w / 2 - hole, h / 2 - hole));
    return shape;
  };
  const frameGeo = new ExtrudeGeometry(arch(0.62, 0.92, 0.1), { depth: 0.2, bevelEnabled: false });
  const backGeo = new ExtrudeGeometry(arch(0.52, 0.82), { depth: 0.5, bevelEnabled: false });
  const dark = basic('#24140c');
  const amber = basic('#b96a22');
  const flameGlow = basic('#ffc46a');
  for (const [a, y, r] of [[0.75, 4.35, 1.82], [2.55, 2.95, 1.7], [-0.95, 3.7, 1.74], [-2.55, 4.75, 1.9]] as const) {
    const w = new Group();
    w.add(mesh(backGeo, dark, 0, 0, -0.48, false));
    w.add(mesh(new ExtrudeGeometry(arch(0.3, 0.46), { depth: 0.01, bevelEnabled: false }), amber, 0, -0.06, 0.03, false));
    w.add(mesh(new CylinderGeometry(0.07, 0.07, 0.02, 10).rotateX(Math.PI / 2), flameGlow, 0, -0.14, 0.045, false));
    w.add(mesh(frameGeo, wood, 0, 0, -0.02));
    w.add(mesh(new BoxGeometry(0.05, 0.82, 0.05), wood, 0, 0, 0.13, false));
    w.add(mesh(new BoxGeometry(0.52, 0.05, 0.05), wood, 0, 0.02, 0.13, false));
    w.add(mesh(new BoxGeometry(0.78, 0.09, 0.3), wood, 0, -0.5, 0.12));
    const roof = mesh(new ConeGeometry(0.5, 0.3, 4).rotateY(Math.PI / 4), cap, 0, 0.64, 0.05);
    roof.scale.z = 0.55;
    w.add(roof);
    w.position.set(Math.cos(a) * r, groundY + y, Math.sin(a) * r);
    w.rotation.y = Math.PI / 2 - a;
    group.add(w);
  }

  // 4 lồng đèn treo dưới cành
  const limbMat = new MeshLambertMaterial({ color: '#7a4f31', map: tex.bark, transparent: true });
  const chain = lambert('#2e2118');
  const lanterns: Group[] = [];
  const lanternMat = tint.lambert((b) => b.lantern, { emissive: '#ff9a20', emissiveIntensity: 0.75 });
  for (const [x, z] of [[3.5, 2.2], [-3.5, 2.2], [3.4, -2.4], [-3.4, -2.4]] as const) {
    branch([x, 5.6, z], 0.3, group, limbMat);
    const lantern = new Group();
    lantern.add(mesh(new CylinderGeometry(0.025, 0.025, 1.6, 5), chain, 0, 0.95, 0, false));
    lantern.add(mesh(new ConeGeometry(0.34, 0.22, 6), cap, 0, 0.3, 0));
    const lamp = mesh(new CylinderGeometry(0.24, 0.2, 0.42, 6), lanternMat, 0, 0, 0, false);
    lantern.add(lamp, mesh(new CylinderGeometry(0.22, 0.22, 0.07, 6), cap, 0, -0.25, 0));
    lantern.position.set(x, groundY + 3.85, z);
    const g = glowSprite(tex.glow, '#ffab40', 2, 0.8);
    lantern.add(g);
    glows.push(g);
    flames.push(lamp);
    lanterns.push(lantern);
    group.add(lantern);
  }

  const lights = [[0, 2.6, 4.4], [3.9, 3.6, 2.4], [-3.9, 3.6, 2.4]].map(([x, y, z]) => {
    const l = new PointLight('#ffa03c', 0, 13, 1.6);
    l.position.set(x!, groundY + y!, z!);
    group.add(l);
    return l;
  });

  // lượt ghi độ sâu trước: khi mờ, chỉ lớp lá ngoài cùng được trộn màu (không chồng thành đám khói)
  const depthOnly = new MeshBasicMaterial({ colorWrite: false, transparent: true });
  const prepass: Mesh[] = [];
  for (const leaf of [...crown.children] as Mesh[]) {
    const shadowless = new Mesh(leaf.geometry, depthOnly);
    shadowless.position.copy(leaf.position);
    shadowless.renderOrder = 10;
    shadowless.visible = false;
    leaf.renderOrder = 11;
    prepass.push(shadowless);
  }
  crown.add(...prepass);

  const tips: [number, number, number][] = [[3.9, 7.3, 1.2], [-3.9, 7.5, 0.9], [1.6, 8.4, 3.2], [-1.9, 8.6, 2.9], [3.0, 7.6, -2.6], [-3.0, 7.6, -2.6]];
  const bloom = createOakBloom(tex, blobs, tips, groundY);
  crown.add(bloom.flowers);
  group.add(bloom.group);
  bloom.set(0);
  for (const v of veins) v.visible = false;

  return {
    group, lights, glows, flames, crystal,
    setShards(ids) {
      for (const s of shards) s.gem.visible = s.halo.visible = ids.includes(s.id);
    },
    setOak(up) {
      const root = Math.min(10, up.roots + up.bark);
      const total = oakTotal(up);
      const lit = total > 0 ? 0.35 + 0.65 * (root / 10) : 0;
      for (const v of veins) v.visible = lit > 0;
      veinMat.opacity = lit;
      rootMat.emissive.set('#a86a00');
      rootMat.emissiveIntensity = lit * 0.55;
      bloom.set(total);
    },
    setDensity: (k) => bloom.setDensity(k),
    update(time) {
      bloom.update(time);
      // đèn lồng đong đưa quanh điểm treo (đầu trên của dây)
      lanterns.forEach((l, i) => {
        const a = Math.sin(time * 1.3 + i * 1.7) * 0.07;
        l.rotation.z = a;
        l.position.x = Math.sign(i % 2 ? -1 : 1) * Math.abs(i < 2 ? 3.5 : 3.4) + Math.sin(a) * 1.75;
        l.position.y = groundY + 3.85 + (1 - Math.cos(a)) * 1.75;
      });
      braziers.forEach((f, i) => f.scale.set(1, 1 + Math.sin(time * 11 + i * 2) * 0.14 + Math.sin(time * 23 + i * 5) * 0.08, 1));
    },
    setFade(opacity, trunk = 1) {
      // giữ depthWrite: chỉ lớp ngoài cùng hiện mờ, không chồng thành đám khói
      for (const m of [...leafMats, branchMat]) m.opacity = opacity;
      bark.opacity = rootMat.opacity = vineMat.opacity = leafletMat.opacity = trunk;
      bloom.flowerMat.opacity = Math.min(1, opacity * 1.4);
      limbMat.opacity = trunk < 1 ? trunk * 0.7 : 1;
      const faded = opacity < 0.97;
      for (const o of crown.children) o.castShadow = opacity > 0.6;
      for (const o of prepass) {
        o.visible = faded;
        o.castShadow = false;
      }
    },
  };
}
