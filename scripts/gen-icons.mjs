// public/icon.svg -> public/icons/*.png (rasterize bằng Chrome cài sẵn, không thêm gói).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { openChrome } from './cdp.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const svg = readFileSync(`${root}public/icon.svg`, 'utf8');
mkdirSync(`${root}public/icons`, { recursive: true });
const targets = [['icon-1024', 1024], ['icon-512', 512], ['icon-192', 192], ['apple-touch-icon-180', 180]];

const chrome = await openChrome({ webgl: false });
try {
  for (const [name, size] of targets) {
    await chrome.send('Emulation.setDeviceMetricsOverride', { width: size, height: size, deviceScaleFactor: 1, mobile: false });
    const html = `<style>html,body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`;
    await chrome.send('Page.navigate', { url: `data:text/html;base64,${Buffer.from(html).toString('base64')}` });
    await new Promise((r) => setTimeout(r, 400));
    const shot = await chrome.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(`${root}public/icons/${name}.png`, Buffer.from(shot.data, 'base64'));
    console.log(`icons/${name}.png ${size}x${size}`);
  }
} finally {
  await chrome.close();
}
