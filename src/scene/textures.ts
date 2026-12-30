// Texture thủ tục, vẽ một lần vào bộ nhớ (không tải ảnh). Sáng/trung tính để material tô màu theo biome.
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';
import { mulberry32 } from './random';

export interface Textures {
  bark: CanvasTexture;
  cobble: CanvasTexture;
  path: CanvasTexture;
  grass: CanvasTexture;
  glow: CanvasTexture;
  shadow: CanvasTexture;
  dispose(): void;
}

function canvas(size: number, draw: (g: CanvasRenderingContext2D, rnd: () => number, size: number) => void, seed: number, repeat = 1) {
  const el = document.createElement('canvas');
  el.width = el.height = size;
  const g = el.getContext('2d')!;
  draw(g, mulberry32(seed), size);
  const tex = new CanvasTexture(el);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = 4;
  return tex;
}

/** vẽ lặp qua mép để texture liền mạch */
function wrap(size: number, x: number, y: number, r: number, paint: (x: number, y: number) => void) {
  for (const dx of [-size, 0, size]) {
    for (const dy of [-size, 0, size]) {
      if (x + dx + r > 0 && x + dx - r < size && y + dy + r > 0 && y + dy - r < size) paint(x + dx, y + dy);
    }
  }
}

function speckle(g: CanvasRenderingContext2D, rnd: () => number, size: number, n: number, colors: string[], rMin: number, rMax: number) {
  for (let i = 0; i < n; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const r = rMin + rnd() * (rMax - rMin);
    g.fillStyle = colors[Math.floor(rnd() * colors.length)]!;
    wrap(size, x, y, r, (px, py) => {
      g.beginPath();
      g.ellipse(px, py, r, r * 0.72, rnd() * 3, 0, Math.PI * 2);
      g.fill();
    });
  }
}

const radial = (inner: string, outer: string) => (g: CanvasRenderingContext2D, _r: () => number, s: number) => {
  const grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  grd.addColorStop(0, inner);
  grd.addColorStop(0.35, inner.replace(/[\d.]+\)$/, '0.55)'));
  grd.addColorStop(1, outer);
  g.fillStyle = grd;
  g.fillRect(0, 0, s, s);
};

/**
 * Đá phiến bất quy tắc (ô Voronoi lặp liền mạch): mạch vữa mảnh, mỗi phiến một sắc đá ấm,
 * mép trên-trái hứng sáng, mép dưới-phải đổ bóng, rêu mọc loang trong khe.
 */
function flagstones(g: CanvasRenderingContext2D, rnd: () => number, size: number) {
  const n = 5;
  const cell = size / n;
  const seeds = Array.from({ length: n * n }, (_, i) => ({
    x: ((i % n) + 0.08 + rnd() * 0.84) * cell,
    y: (Math.floor(i / n) + 0.08 + rnd() * 0.84) * cell,
    tone: 188 + rnd() * 58,
    warm: rnd(),
  }));
  // lưới nhiễu lặp cho rêu và hạt đá
  const lattice = Array.from({ length: 24 * 24 }, rnd);
  const smooth = (x: number, y: number) => {
    const fx = (x / size) * 24;
    const fy = (y / size) * 24;
    const x0 = Math.floor(fx) % 24;
    const y0 = Math.floor(fy) % 24;
    const x1 = (x0 + 1) % 24;
    const y1 = (y0 + 1) % 24;
    const u = fx % 1;
    const v = fy % 1;
    const top = lattice[y0 * 24 + x0]! * (1 - u) + lattice[y0 * 24 + x1]! * u;
    const low = lattice[y1 * 24 + x0]! * (1 - u) + lattice[y1 * 24 + x1]! * u;
    return top * (1 - v) + low * v;
  };
  const image = g.createImageData(size, size);
  const data = image.data;
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      // méo nhẹ toạ độ để cạnh phiến không thẳng tắp
      const x = px + (smooth(px, py) - 0.5) * 14;
      const y = py + (smooth((px + 191) % size, (py + 67) % size) - 0.5) * 14;
      const gx = Math.floor(x / cell);
      const gy = Math.floor(y / cell);
      let d1 = Infinity;
      let d2 = Infinity;
      let ax = 0;
      let ay = 0;
      let bx = 0;
      let by = 0;
      let stone = seeds[0]!;
      for (let j = gy - 2; j <= gy + 2; j++) {
        for (let i = gx - 2; i <= gx + 2; i++) {
          const s = seeds[(((j % n) + n) % n) * n + (((i % n) + n) % n)]!;
          const sx = s.x + Math.floor(i / n) * size;
          const sy = s.y + Math.floor(j / n) * size;
          const d = (x - sx) ** 2 + (y - sy) ** 2;
          if (d < d1) {
            d2 = d1;
            bx = ax;
            by = ay;
            d1 = d;
            ax = sx;
            ay = sy;
            stone = s;
          } else if (d < d2) {
            d2 = d;
            bx = sx;
            by = sy;
          }
        }
      }
      // khoảng cách tới đường phân giác = nửa bề rộng mạch
      const edge = (d2 - d1) / (2 * Math.hypot(bx - ax, by - ay) || 1);
      const grain = (rnd() - 0.5) * 12 + (smooth((px * 3) % size, (py * 3) % size) - 0.5) * 22;
      let r = stone.tone + grain + stone.warm * 8;
      let gr = stone.tone + grain - 4;
      let b = stone.tone + grain - 14 - stone.warm * 10;
      if (edge < 9) {
        // vát mép: hướng pháp tuyến mép so với nguồn sáng trên-trái
        const facing = ((bx - ax) + (by - ay)) / (Math.hypot(bx - ax, by - ay) || 1);
        const bevel = (1 - edge / 9) * (facing < 0 ? 24 : -30);
        r += bevel;
        gr += bevel;
        b += bevel;
      }
      const moss = smooth((px * 2 + 140) % size, (py * 2 + 300) % size);
      if (edge < 2.4) {
        r = 112 + grain;
        gr = 102 + grain;
        b = 84 + grain;
      }
      const reach = moss > 0.56 ? 2.4 + (moss - 0.56) * 30 : 0;
      if (edge < reach) {
        const k = Math.min(1, (1 - edge / reach) * 1.6);
        r += (104 + grain - r) * k;
        gr += (138 + grain - gr) * k;
        b += (66 + grain - b) * k;
      }
      const o = (py * size + px) * 4;
      data[o] = r;
      data[o + 1] = gr;
      data[o + 2] = b;
      data[o + 3] = 255;
    }
  }
  g.putImageData(image, 0, 0);
}

export function createTextures(): Textures {
  const bark = canvas(256, (g, rnd, s) => {
    g.fillStyle = '#cdb89c';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 150; i++) {
      const x = rnd() * s;
      const y = rnd() * s;
      const len = 30 + rnd() * 90;
      g.strokeStyle = rnd() > 0.45 ? 'rgba(92,62,40,.55)' : 'rgba(255,240,214,.45)';
      g.lineWidth = 2 + rnd() * 5;
      g.lineCap = 'round';
      wrap(s, x, y, len, (px, py) => {
        g.beginPath();
        g.moveTo(px, py);
        g.bezierCurveTo(px + 9, py + len * 0.3, px - 9, py + len * 0.65, px + 3, py + len);
        g.stroke();
      });
    }
  }, 11, 2);
  const cobble = canvas(512, flagstones, 23, 3);
  const path = canvas(256, (g, rnd, s) => {
    g.fillStyle = '#e6d6ba';
    g.fillRect(0, 0, s, s);
    // đất nện: mảng loang lớn, rồi sỏi nhỏ có bóng
    speckle(g, rnd, s, 70, ['rgba(150,112,74,.16)', 'rgba(255,244,214,.28)', 'rgba(128,96,66,.12)'], 14, 34);
    speckle(g, rnd, s, 420, ['rgba(120,92,60,.3)', 'rgba(255,248,230,.5)', 'rgba(150,120,86,.24)'], 1, 4);
    for (let i = 0; i < 44; i++) {
      const x = rnd() * s;
      const y = rnd() * s;
      const r = 2.5 + rnd() * 4;
      wrap(s, x, y, r + 2, (px, py) => {
        g.fillStyle = 'rgba(92,70,48,.4)';
        g.beginPath();
        g.ellipse(px + 1.5, py + 2, r, r * 0.7, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#e9e0cc';
        g.beginPath();
        g.ellipse(px, py, r, r * 0.7, 0, 0, Math.PI * 2);
        g.fill();
      });
    }
  }, 31, 1);
  const grass = canvas(256, (g, rnd, s) => {
    g.fillStyle = '#e4e8dc';
    g.fillRect(0, 0, s, s);
    speckle(g, rnd, s, 240, ['rgba(150,170,130,.22)', 'rgba(255,255,240,.35)'], 5, 17);
    g.lineCap = 'round';
    for (let i = 0; i < 750; i++) {
      const x = rnd() * s;
      const y = rnd() * s;
      g.strokeStyle = rnd() > 0.5 ? 'rgba(105,135,85,.45)' : 'rgba(255,255,235,.6)';
      g.lineWidth = 1.6;
      wrap(s, x, y, 8, (px, py) => {
        g.beginPath();
        g.moveTo(px, py);
        g.lineTo(px + 2, py - 7);
        g.stroke();
      });
    }
    for (let i = 0; i < 26; i++) {
      const x = rnd() * s;
      const y = rnd() * s;
      g.fillStyle = rnd() > 0.5 ? '#ffffff' : '#fff3b0';
      wrap(s, x, y, 5, (px, py) => {
        for (let p = 0; p < 5; p++) {
          g.beginPath();
          g.arc(px + Math.cos(p * 1.256) * 2.6, py + Math.sin(p * 1.256) * 2.6, 1.8, 0, Math.PI * 2);
          g.fill();
        }
      });
    }
  }, 47, 34);
  const glow = canvas(64, radial('rgba(255,255,255,1)', 'rgba(255,255,255,0)'), 1);
  const shadow = canvas(64, radial('rgba(0,0,0,0.6)', 'rgba(0,0,0,0)'), 1);
  const all = [bark, cobble, path, grass, glow, shadow];
  return { bark, cobble, path, grass, glow, shadow, dispose: () => all.forEach((t) => t.dispose()) };
}
