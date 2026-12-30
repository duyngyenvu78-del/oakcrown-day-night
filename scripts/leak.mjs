// Đo rò rỉ: Sảnh → Ngày → Đêm (tạm dừng, thử lại, thua, thắng đủ 3 đêm) → Sảnh, lặp nhiều vòng trong MỘT phiên trang.
// EntryGate chỉ xuất hiện khi mở app (không có đường quay lại), nên đi qua đúng một lần ở đầu.
//   node scripts/leak.mjs   (cần dist/; CYCLES=n)
import { fileURLToPath } from 'node:url';
import { preview } from 'vite';
import { openChrome, sleep } from './cdp.mjs';

const CYCLES = Number(process.env.CYCLES ?? 4);

/** chạy trước mọi script của trang: đếm thứ còn đang sống */
const PROBE = `(()=>{
  const P = window.__probe = { listeners: new Map(), intervals: new Set(), timeouts: new Set(), audio: 0, frames: new Map(), gl: {} };
  const add = EventTarget.prototype.addEventListener, remove = EventTarget.prototype.removeEventListener;
  const tracked = (t) => t === window || t === document || t instanceof HTMLCanvasElement || (window.MediaQueryList && t instanceof MediaQueryList);
  const capture = (o) => (typeof o === 'boolean' ? o : !!o?.capture);
  EventTarget.prototype.addEventListener = function (type, fn, o) {
    if (fn && tracked(this) && !o?.once) {
      const key = type + (capture(o) ? '*' : '');
      if (!P.listeners.has(key)) P.listeners.set(key, []);
      const list = P.listeners.get(key);
      if (!list.some((e) => e[0] === this && e[1] === fn)) list.push([this, fn]);
    }
    return add.call(this, type, fn, o);
  };
  EventTarget.prototype.removeEventListener = function (type, fn, o) {
    const list = P.listeners.get(type + (capture(o) ? '*' : ''));
    const i = list?.findIndex((e) => e[0] === this && e[1] === fn) ?? -1;
    if (i >= 0) list.splice(i, 1);
    return remove.call(this, type, fn, o);
  };
  const si = window.setInterval, ci = window.clearInterval, st = window.setTimeout, ct = window.clearTimeout;
  window.setInterval = (...a) => { const id = si(...a); P.intervals.add(id); return id; };
  window.clearInterval = (id) => { P.intervals.delete(id); ci(id); };
  window.setTimeout = (fn, ms, ...a) => {
    if (typeof fn !== 'function') return st(fn, ms, ...a);
    const id = st(() => { P.timeouts.delete(id); fn(...a); }, ms);
    P.timeouts.add(id);
    return id;
  };
  window.clearTimeout = (id) => { P.timeouts.delete(id); ct(id); };
  // số callback cùng một khung hình = số vòng lặp đang chạy song song
  const raf = window.requestAnimationFrame;
  window.requestAnimationFrame = (fn) => raf((now) => {
    P.frames.set(now, (P.frames.get(now) ?? 0) + 1);
    if (P.frames.size > 8) P.frames.delete(P.frames.keys().next().value);
    fn(now);
  });
  const Ctx = window.AudioContext;
  window.AudioContext = class extends Ctx { constructor(...a) { super(...a); P.audio++; } };
  for (const Gl of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) {
    if (!Gl) continue;
    for (const kind of ['Buffer', 'Texture', 'Program', 'VertexArray', 'Framebuffer', 'Renderbuffer']) {
      const make = Gl.prototype['create' + kind], drop = Gl.prototype['delete' + kind];
      if (!make) continue;
      const live = (P.gl[kind] ??= new Set());
      Gl.prototype['create' + kind] = function () { const x = make.call(this); live.add(x); return x; };
      Gl.prototype['delete' + kind] = function (x) { live.delete(x); return drop.call(this, x); };
    }
  }
})()`;

const SNAPSHOT = `(()=>{const P=window.__probe; const out={};
  for (const [k, v] of P.listeners) if (v.length) out['listener ' + k] = v.length;
  out.interval = P.intervals.size; out.timeout = P.timeouts.size; out.audioContext = P.audio;
  out['vòng rAF'] = Math.max(0, ...P.frames.values());
  for (const [k, v] of Object.entries(P.gl)) out['gl ' + k] = v.size;
  return out;})()`;

const server = await preview({ root: fileURLToPath(new URL('..', import.meta.url)), preview: { port: 4330, strictPort: false, host: '127.0.0.1' }, logLevel: 'silent' });
const base = `http://127.0.0.1:${server.httpServer.address().port}/`;
let chrome;
let failed = false;
try {
  chrome = await openChrome();
  await chrome.send('Emulation.setDeviceMetricsOverride', { width: 667, height: 375, deviceScaleFactor: 1, mobile: true });
  await chrome.send('Page.addScriptToEvaluateOnNewDocument', { source: PROBE });

  const has = (qa) => chrome.evaluate(`!!document.querySelector('[data-qa="${qa}"]')`);
  const waitFor = async (expr, ms = 90000) => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      if (await chrome.evaluate(`!!(${expr})`).catch(() => false)) return;
      await sleep(150);
    }
    throw new Error(`không thấy: ${expr}`);
  };
  /** bấm thật (tính là thao tác người dùng, mở khóa âm thanh) */
  const click = async (qa) => {
    await waitFor(`document.querySelector('[data-qa="${qa}"]')`);
    await sleep(350);
    const p = await chrome.evaluate(`(()=>{const b=document.querySelector('[data-qa="${qa}"]').getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2}})()`);
    for (const type of ['mousePressed', 'mouseReleased']) await chrome.send('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: 'left', clickCount: 1 });
    await sleep(350);
  };
  const runner = (body) => chrome.evaluate(`(()=>{const r=window.oakcrownQA.runner(); ${body}})()`);
  const toNight = async () => {
    await click('call-night');
    await click('skip-dusk');
    await waitFor(`document.querySelector('.nighthud') && window.oakcrownQA.runner()?.state.result === 'running'`);
    await sleep(800);
  };

  await chrome.send('Page.navigate', { url: `${base}?qa=1&lang=vi` });
  await click('enter');
  await click('story-skip');
  await waitFor(`document.querySelector('.lobby')`);

  const snaps = [];
  for (let cycle = 1; cycle <= CYCLES; cycle++) {
    await click('play');
    if (await has('story-skip')) await click('story-skip');
    // đêm 1: tạm dừng, thử lại, thua, thử lại
    await toNight();
    await click('pause');
    await click('retry');
    await waitFor(`window.oakcrownQA.runner()?.state.result === 'running'`);
    await runner(`r.state.castleHp=0; r.state.result='lost'; r.paused=false`);
    await click('retry');
    await waitFor(`!document.querySelector('[data-qa="popup-defeat"]') && window.oakcrownQA.runner()?.state.result === 'running'`);
    // thắng cả màn
    for (let night = 1; night <= 6; night++) {
      await runner(`for(const e of r.state.enemies){e.alive=false;e.hp=0;e.spawnAt=-1}; r.paused=false`);
      await waitFor(`document.querySelector('[data-qa="popup-victory"],[data-qa="rune-0"],[data-qa="call-night"]')`);
      if (await has('popup-victory')) break;
      if (await has('rune-0')) await click('rune-0');
      await toNight();
    }
    await waitFor(`document.querySelector('[data-qa="popup-victory"]')`);
    if (await has('story-skip')) await click('story-skip');
    await click('to-lobby');
    await waitFor(`document.querySelector('.lobby')`);
    await sleep(5000); // timer ngắn (crossfade, popup) chạy xong
    const snap = await chrome.evaluate(SNAPSHOT);
    snaps.push(snap);
    console.log(`vòng ${cycle}: ${Object.entries(snap).map(([k, v]) => `${k}=${v}`).join(' · ')}`);
  }

  // vòng 1 làm nóng cache; từ vòng 2 trở đi không được tăng đều
  const from = snaps[Math.min(1, snaps.length - 1)];
  const last = snaps.at(-1);
  const grew = [];
  for (const [key, value] of Object.entries(last)) {
    // timeout ngắn đang chờ là bình thường; buffer/VAO dao động theo hạt và chữ số sát thương
    const slack = key === 'timeout' ? 3 : /^gl (Buffer|VertexArray|Texture)$/.test(key) ? 6 : 0;
    if (value - (from[key] ?? 0) > slack) grew.push(`${key}: ${from[key] ?? 0} → ${value}`);
  }
  if (last.audioContext > 1) grew.push(`AudioContext: ${last.audioContext} (phải là 1)`);
  if (last['vòng rAF'] > 1) grew.push(`vòng rAF song song: ${last['vòng rAF']}`);
  if (chrome.errors.length) grew.push(`console: ${chrome.errors.slice(0, 3).join(' | ')}`);
  if (chrome.badRequests.length) grew.push(`request: ${chrome.badRequests.slice(0, 3).join(' | ')}`);
  failed = grew.length > 0;
  console.log(failed ? `RÒ RỈ / LỖI:\n  ${grew.join('\n  ')}` : `Không rò rỉ sau ${CYCLES} vòng.`);
} catch (e) {
  failed = true;
  console.log(`LỖI kịch bản: ${e.message}`);
  if (chrome?.errors.length) console.log(chrome.errors.slice(0, 5).join('\n'));
} finally {
  await chrome?.close();
  await new Promise((r) => server.httpServer.close(r));
}
process.exit(failed ? 1 : 0);
