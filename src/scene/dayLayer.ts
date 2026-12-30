// Lớp hiển thị Pha Ban Ngày, gắn lên đảo thành sẵn có.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, DoubleSide, Group, InstancedMesh, Mesh, MeshBasicMaterial,
  Object3D, Points, PointsMaterial, QuadraticBezierCurve3, RingGeometry, Sprite, SpriteMaterial, SRGBColorSpace, TubeGeometry, Vector3,
} from 'three';
import type { HarvestEvent, Placed, SynergyLink } from '../game/daySim';
import { RANGE } from '../game/layout';
import type { BuildingId, CaveDir } from '../game/types';
import { createBuildingModel, type BuildingModel } from './buildings';
import { aoDecal } from './kit';
import { drawIcon, iconFor, type IconName } from '../ui/Icons';
import { glowSprite } from './kit';
import { CAVE_DIRS, CAVE_DISTANCE, CAVE_VECTORS, COURT_TOP, PLOT_POSITIONS, type World } from './meshes';
import type { Textures } from './textures';

export interface DayVisual {
  plots: readonly (Placed | null)[];
  selected: number | null;
  /** bóng phác trên bãi đang chọn (khi còn trống) */
  ghost: BuildingId | null;
  /** công trình phù hợp vòng đất của bãi đang chọn */
  buffed: boolean;
  links: readonly SynergyLink[];
  /** cửa hang có cảnh báo -> biểu tượng quái */
  alerts: Partial<Record<CaveDir, string[]>>;
  /** đang đánh đêm: ẩn huy hiệu cảnh báo và đường hợp lực */
  night: boolean;
  /** bãi được hướng dẫn chỉ vào */
  hint: number | null;
  harvest: { seq: number; events: readonly HarvestEvent[] };
  dusk: boolean;
  /** cảnh quay: không có huy hiệu cảnh báo, để mắt sói đỏ lộ ngoài cửa hang */
  wild?: boolean;
}

const PLOT_TOP = COURT_TOP + 0.12;
const BOUNCE = 0.28;
/** phóng công trình cho dễ nhận dáng ở góc nhìn chiến thuật xa */
const SCALE = 1.45;

function textSprite(draw: (g: CanvasRenderingContext2D) => void, w: number, h: number): Sprite {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  return new Sprite(new SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
}

/** hạt thu hoạch bay lên: icon trên đĩa gỗ viền đồng để đọc được trên mọi nền */
const tokenSprite = (name: IconName, color: string) =>
  textSprite((g) => {
    g.fillStyle = '#3a2413';
    g.strokeStyle = '#e8bd63';
    g.lineWidth = 4;
    g.beginPath();
    g.arc(32, 32, 28, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    drawIcon(g, name, 32, 32, 40, color);
  }, 64, 64);

/** huy hiệu cảnh báo hình giọt chỉ xuống cửa hang */
const badge = (icons: string[]) =>
  textSprite((g) => {
    g.fillStyle = '#b3261e';
    g.strokeStyle = '#ffd36b';
    g.lineWidth = 7;
    g.beginPath();
    g.roundRect(8, 8, 240, 92, 40);
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(106, 100);
    g.lineTo(128, 124);
    g.lineTo(150, 100);
    g.fill();
    const step = 224 / Math.max(3, icons.length);
    icons.forEach((icon, i) => drawIcon(g, iconFor(icon), 128 + (i - (icons.length - 1) / 2) * step, 55, 58, '#fff0cc'));
  }, 256, 128);

function drop(sprite: Sprite) {
  sprite.material.map?.dispose();
  sprite.material.dispose();
  sprite.removeFromParent();
}
function dropTree(o: Object3D) {
  o.traverse((c) => {
    if (c instanceof Mesh) c.geometry.dispose();
    if (c instanceof Sprite) c.material.dispose();
  });
  o.removeFromParent();
}

export function createDayLayer(world: World, tex: Textures) {
  const root = new Group();
  world.root.add(root);

  interface Slot { key: string; model: BuildingModel | null; bounce: number }
  const slots: Slot[] = PLOT_POSITIONS.map(() => ({ key: '', model: null, bounce: 1 }));
  const ghostMat = new MeshBasicMaterial({ color: '#8fe8ff', transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false });
  let ghost: { key: string; model: BuildingModel } | null = null;
  const yawFor = (i: number, id: BuildingId) => {
    const [x, z] = PLOT_POSITIONS[i]!;
    // hàng rào, trại, bẫy quay mặt ra ngoài; công trình khác hướng về phía người xem
    return id === 'thorn_fence' || id === 'bear_barracks' || id === 'rabbit_trap' ? Math.atan2(x, z) : 0.45;
  };

  /* ---------- vòng tầm & buff ---------- */
  const flat = (mat: MeshBasicMaterial, inner: number, outer: number) => {
    const m = new Mesh(new RingGeometry(inner, outer, 64).rotateX(-Math.PI / 2), mat);
    m.renderOrder = 2;
    return m;
  };
  const decal = (color: string, opacity: number) =>
    new MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const range = new Group();
  const rangeLine = flat(decal('#aef4ff', 0.95), 0.965, 1);
  const rangeFill = new Mesh(new CircleGeometry(0.965, 64).rotateX(-Math.PI / 2), decal('#7fe4ff', 0.13));
  range.add(rangeFill, rangeLine);
  range.visible = false;
  const buffRing = flat(decal('#ffd23f', 0.95), 1.5, 1.72);
  const buffTag = textSprite((g) => {
    g.fillStyle = '#ffd23f';
    g.beginPath();
    g.roundRect(4, 4, 120, 56, 26);
    g.fill();
    g.fillStyle = '#4a2a05';
    g.font = 'bold 36px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('+15%', 64, 34);
  }, 128, 64);
  buffTag.scale.set(2.2, 1.1, 1);
  buffRing.visible = buffTag.visible = false;
  root.add(range, buffRing, buffTag);

  /* ---------- đường hợp lực ---------- */
  let linkKey = '';
  let arcs: { curve: QuadraticBezierCurve3; dots: Sprite[] }[] = [];
  const linkGroup = new Group();
  root.add(linkGroup);
  const arcMat = new MeshBasicMaterial({ color: '#ffd76a', transparent: true, opacity: 0.75, depthWrite: false, blending: AdditiveBlending, toneMapped: false });
  const setLinks = (links: readonly SynergyLink[]) => {
    const key = links.map((l) => `${l.a}-${l.b}-${l.id}`).join();
    if (key === linkKey) return;
    linkKey = key;
    for (const child of [...linkGroup.children]) {
      if (child instanceof Sprite) child.material.dispose();
      else (child as Mesh).geometry.dispose();
      linkGroup.remove(child);
    }
    arcs = links.map((l) => {
      const at = (i: number) => new Vector3(PLOT_POSITIONS[i]![0], PLOT_TOP + 0.3, PLOT_POSITIONS[i]![1]);
      const a = at(l.a);
      const b = at(l.b);
      const mid = a.clone().lerp(b, 0.5);
      mid.y += 3;
      const curve = new QuadraticBezierCurve3(a, mid, b);
      linkGroup.add(new Mesh(new TubeGeometry(curve, 24, 0.09, 6), arcMat));
      const dots = [0, 1, 2].map(() => {
        const s = glowSprite(tex.glow, '#fff1b0', 0.85, 0.95);
        linkGroup.add(s);
        return s;
      });
      return { curve, dots };
    });
  };

  /* ---------- cảnh báo cửa hang ---------- */
  const markers = new Map<CaveDir, { key: string; sprite: Sprite }>();
  const setAlerts = (alerts: DayVisual['alerts']) => {
    for (const dir of CAVE_DIRS) {
      const icons = alerts[dir];
      const key = icons?.join('') ?? '';
      const old = markers.get(dir);
      if (old?.key === key) continue;
      if (old) {
        drop(old.sprite);
        markers.delete(dir);
      }
      if (!icons) continue;
      const sprite = badge(icons);
      sprite.scale.set(6.4, 3.2, 1);
      sprite.position.set(CAVE_VECTORS[dir][0] * CAVE_DISTANCE, 5.4, CAVE_VECTORS[dir][1] * CAVE_DISTANCE);
      sprite.renderOrder = 5;
      root.add(sprite);
      markers.set(dir, { key, sprite });
    }
  };

  /* ---------- bụi (pool tái sử dụng) ---------- */
  const DUST = 96;
  const dustPos = new Float32Array(DUST * 3).fill(-50);
  const dustVel = new Float32Array(DUST * 3);
  const dustLife = new Float32Array(DUST);
  const dustGeo = new BufferGeometry().setAttribute('position', new BufferAttribute(dustPos, 3));
  const dust = new Points(dustGeo, new PointsMaterial({ map: tex.glow, color: '#f3d9a4', size: 0.9, transparent: true, depthWrite: false }));
  dust.frustumCulled = false;
  root.add(dust);
  let dustNext = 0;
  const burst = (plot: number) => {
    const [x, z] = PLOT_POSITIONS[plot]!;
    for (let n = 0; n < 28; n++) {
      const i = dustNext++ % DUST;
      const a = Math.random() * Math.PI * 2;
      const s = 1.2 + Math.random() * 2.2;
      dustPos.set([x + Math.cos(a) * 0.8, PLOT_TOP + 0.2, z + Math.sin(a) * 0.8], i * 3);
      dustVel.set([Math.cos(a) * s, 1 + Math.random() * 2.5, Math.sin(a) * s], i * 3);
      dustLife[i] = 0.45 + Math.random() * 0.35;
    }
  };

  /* ---------- hạt thu hoạch ---------- */
  const flyers: { sprite: Sprite; from: Vector3; t: number }[] = [];
  const HOME = new Vector3(0, COURT_TOP + 3.4, 3.2);
  let harvestSeq = 0;

  /* ---------- đàn chim hoàng hôn ---------- */
  const birdGeo = new BufferGeometry().setAttribute(
    'position',
    new BufferAttribute(new Float32Array([0, 0, 0.18, -0.6, 0.25, -0.05, 0, 0, -0.1, 0, 0, 0.18, 0, 0, -0.1, 0.6, 0.25, -0.05]), 3),
  );
  const birds = new InstancedMesh(birdGeo, new MeshBasicMaterial({ color: '#2b1c2e', side: DoubleSide }), 28);
  birds.visible = false;
  birds.frustumCulled = false;
  root.add(birds);
  const dummy = new Object3D();
  let duskAge = -1;

  let visual: DayVisual | null = null;
  const ruined = PLOT_POSITIONS.map(() => false);
  let fallen: readonly number[] = [];

  // bóng tiếp xúc dưới công trình
  const shades = PLOT_POSITIONS.map((_, i) => {
    const shade = aoDecal(tex.shadow, 1.6, 1.6, 0.85);
    shade.position.y = 0.014;
    shade.visible = false;
    world.plots[i]!.mount.add(shade);
    return shade;
  });

  const setSlot = (i: number, placed: Placed | null, animate: boolean) => {
    const slot = slots[i]!;
    const key = placed ? `${placed.id}/${placed.level}/${placed.branch ?? ''}` : '';
    ruined[i] = !!placed && placed.hp <= 0;
    if (slot.key === key) return;
    slot.key = key;
    if (slot.model) dropTree(slot.model.group);
    slot.model = null;
    shades[i]!.visible = !!placed;
    if (placed) {
      const model = createBuildingModel(placed.id, placed.level, placed.branch, tex.glow);
      model.group.rotation.y = yawFor(i, placed.id);
      world.plots[i]!.mount.add(model.group);
      slot.model = model;
      slot.bounce = animate ? 0 : 1;
    }
    world.plots[i]!.stakes.visible = !placed;
    if (animate) burst(i);
  };

  return {
    set(next: DayVisual | null) {
      const first = !visual;
      visual = next;
      root.visible = !!next;
      PLOT_POSITIONS.forEach((_, i) => setSlot(i, next?.plots[i] ?? null, !!next && !first));
      setLinks(next && !next.night ? next.links : []);
      setAlerts(next && !next.night ? next.alerts : {});
      duskAge = next?.dusk ? Math.max(0, duskAge) : -1;

      const selected = next?.selected ?? null;
      const placed = selected === null ? null : (next!.plots[selected] ?? null);
      const wantGhost = selected !== null && !placed ? next!.ghost : null;
      const ghostKey = wantGhost ? `${selected}/${wantGhost}` : '';
      if ((ghost?.key ?? '') !== ghostKey) {
        if (ghost) dropTree(ghost.model.group);
        ghost = null;
        if (wantGhost) {
          const model = createBuildingModel(wantGhost, 1, undefined, tex.glow);
          model.group.traverse((o) => {
            if (o instanceof Mesh) {
              o.material = ghostMat;
              o.castShadow = o.receiveShadow = false;
            } else if (o instanceof Sprite) o.visible = false;
          });
          model.group.rotation.y = yawFor(selected!, wantGhost);
          model.group.scale.setScalar(SCALE);
          world.plots[selected!]!.mount.add(model.group);
          ghost = { key: ghostKey, model };
        }
      }
      const id = placed?.id ?? wantGhost;
      range.visible = selected !== null && !!id;
      buffRing.visible = buffTag.visible = range.visible && next!.buffed;
      if (range.visible) {
        const [x, z] = PLOT_POSITIONS[selected!]!;
        range.position.set(x, COURT_TOP + 0.04, z);
        range.scale.set(RANGE[id!], 1, RANGE[id!]);
        buffRing.position.set(x, COURT_TOP + 0.06, z);
        buffTag.position.set(x, COURT_TOP + 5.4, z);
      }

      if (next && next.harvest.seq !== harvestSeq) {
        harvestSeq = next.harvest.seq;
        next.harvest.events.forEach((e, n) => {
          if (e.plot < 0) return;
          const [x, z] = PLOT_POSITIONS[e.plot]!;
          for (let k = 0; k < 4; k++) {
            const sprite = tokenSprite(e.resource === 'gold' ? 'berry' : 'wood', e.resource === 'gold' ? '#ff6b7d' : '#e8b06a');
            sprite.scale.setScalar(1.3);
            sprite.visible = false;
            root.add(sprite);
            flyers.push({ sprite, from: new Vector3(x + (Math.random() - 0.5), PLOT_TOP + 1.2, z + (Math.random() - 0.5)), t: -(k * 0.16 + n * 0.05) });
          }
        });
      }
    },
    update(time: number, dt: number, motion: boolean) {
      const t = motion ? time : 0;
      slots.forEach((s, i) => {
        if (!s.model) return;
        s.model.update(t + i);
        if (s.bounce < 1) s.bounce = motion ? Math.min(1, s.bounce + dt / BOUNCE) : 1;
        const f = s.bounce;
        // nén rồi giãn đàn hồi, gốc đặt ở đáy nên luôn chạm đất
        const sy = f >= 1 ? 1 : f < 0.45 ? 0.5 + (f / 0.45) * 0.72 : f < 0.75 ? 1.22 - ((f - 0.45) / 0.3) * 0.3 : 0.92 + ((f - 0.75) / 0.25) * 0.08;
        const sxz = 1 + (1 - sy) * 0.45;
        const down = ruined[i] || fallen.includes(i);
        // công trình đổ: còn lại nền móng xiêu vẹo
        s.model.group.scale.set(sxz * SCALE, sy * SCALE * (down ? 0.28 : 1), sxz * SCALE);
        s.model.group.rotation.z = down ? 0.12 : 0;
      });
      ghostMat.opacity = 0.48 + Math.sin(t * 4) * 0.12;
      ghost?.model.update(t);
      arcs.forEach((arc, i) => arc.dots.forEach((d, k) => d.position.copy(arc.curve.getPoint((t * 0.45 + k / 3 + i * 0.13) % 1))));
      arcMat.opacity = 0.62 + Math.sin(t * 3) * 0.18;
      markers.forEach((m) => (m.sprite.position.y = 5.4 + Math.sin(t * 3) * 0.22));

      for (let i = 0; i < DUST; i++) {
        if (dustLife[i]! <= 0) continue;
        dustLife[i]! -= dt;
        dustVel[i * 3 + 1]! -= 7 * dt;
        for (let a = 0; a < 3; a++) dustPos[i * 3 + a]! += dustVel[i * 3 + a]! * dt;
        if (dustLife[i]! <= 0) dustPos[i * 3 + 1] = -50;
      }
      dustGeo.attributes.position!.needsUpdate = true;

      for (let i = flyers.length - 1; i >= 0; i--) {
        const f = flyers[i]!;
        f.t += dt / 1.2;
        if (f.t >= 1) {
          drop(f.sprite);
          flyers.splice(i, 1);
          continue;
        }
        f.sprite.visible = f.t > 0;
        if (f.t > 0) {
          f.sprite.position.lerpVectors(f.from, HOME, f.t);
          f.sprite.position.y += Math.sin(f.t * Math.PI) * 4;
        }
      }

      birds.visible = duskAge >= 0 && motion;
      if (duskAge >= 0) duskAge += dt;
      if (birds.visible) {
        for (let i = 0; i < birds.count; i++) {
          const a = i * 2.4 + duskAge * (0.8 + (i % 5) * 0.09);
          const r = 3 + (i % 7) * 0.7 + Math.min(6, duskAge * 0.8);
          dummy.position.set(Math.cos(a) * r, 8.5 + (i % 6) * 0.65 + Math.min(4, duskAge * 0.55), Math.sin(a) * r);
          dummy.rotation.set(0, -a, 0);
          dummy.scale.set(1.15, Math.sin(duskAge * 11 + i) * 1.4, 1.15);
          dummy.updateMatrix();
          birds.setMatrixAt(i, dummy.matrix);
        }
        birds.instanceMatrix.needsUpdate = true;
      }
    },
    /** công trình vừa đổ trong trận (chưa ghi vào thế trận) */
    setFallen(plots: readonly number[]) {
      fallen = plots;
    },
    /** độ rung camera theo tiếng tù và */
    shake: () => (duskAge >= 0 && duskAge < 0.9 ? (1 - duskAge / 0.9) * 0.22 : 0),
  };
}
