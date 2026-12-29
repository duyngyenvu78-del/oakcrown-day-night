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
  const cobble = canvas(256, (g, rnd, s) => {
    g.fillStyle = '#8f8878';
    g.fillRect(0, 0, s, s);
    const n = 6;
    const cell = s / n;
    for (let row = 0; row < n; row++) {
      for (let col = 0; col < n; col++) {
        const x = col * cell + (row % 2) * cell * 0.5 + cell / 2 + (rnd() - 0.5) * 8;
        const y = row * cell + cell / 2 + (rnd() - 0.5) * 8;
        const r = cell * (0.4 + rnd() * 0.07);
        const tone = 205 + Math.floor(rnd() * 45);
        wrap(s, x, y, r, (px, py) => {
          g.fillStyle = `rgb(${tone},${tone - 5},${tone - 16})`;
          g.beginPath();
          g.ellipse(px, py, r, r * 0.86, 0, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = 'rgba(255,255,255,.28)';
          g.beginPath();
          g.ellipse(px - r * 0.2, py - r * 0.25, r * 0.5, r * 0.32, -0.5, 0, Math.PI * 2);
          g.fill();
        });
      }
    }
    speckle(g, rnd, s, 70, ['rgba(92,128,60,.4)', 'rgba(70,104,52,.35)'], 2, 6);
  }, 23, 5);
  const path = canvas(128, (g, rnd, s) => {
    g.fillStyle = '#e8dac2';
    g.fillRect(0, 0, s, s);
    speckle(g, rnd, s, 260, ['rgba(120,92,60,.28)', 'rgba(255,248,230,.55)', 'rgba(150,120,86,.22)'], 1.5, 6);
  }, 31, 2);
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
