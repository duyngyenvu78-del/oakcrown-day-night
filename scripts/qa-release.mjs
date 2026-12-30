// `npm run qa:release` — kiểm toàn bộ trước khi đóng gói Store. Thoát mã 1 nếu có mục FAIL.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { createServer, preview } from 'vite';
import { AUDIT_JS } from './audit.mjs';
import { openChrome, sleep } from './cdp.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const at = (p) => join(root, p);
const read = (p) => readFileSync(at(p), 'utf8');
const walk = (dir) => readdirSync(at(dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]));

const results = [];
const check = async (name, fn) => {
  console.log(`\n=== ${name} ===`);
  const from = Date.now();
  let problems = [];
  let note = '';
  try {
    const out = (await fn()) ?? {};
    problems = out.problems ?? [];
    note = out.note ?? '';
  } catch (e) {
    problems = [e.message];
  }
  for (const p of problems) console.log(`  ✗ ${p}`);
  console.log(problems.length ? `FAIL ${name}` : `PASS ${name}${note ? ` — ${note}` : ''}`);
  results.push({ name, ok: !problems.length, note: problems[0] ?? note, seconds: (Date.now() - from) / 1000 });
};

/** chạy lệnh con; đạt thì in vài dòng cuối, hỏng thì in toàn bộ */
const run = (cmd, args, keep = 3) => () => {
  const r = spawnSync(cmd, args, { cwd: root, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  const out = `${r.stdout ?? ''}${r.stderr ?? ''}`.trim();
  const tail = out.split('\n').slice(-keep);
  console.log(r.status === 0 ? tail.join('\n') : out);
  return r.status === 0 ? { note: tail.at(-1)?.trim().slice(0, 90) } : { problems: [`${cmd} ${args.join(' ')} thoát mã ${r.status}`] };
};

/* ---------- 1. mã nguồn ---------- */
await check('tsc --noEmit', run('npx', ['tsc', '--noEmit']));
await check('npm test', run('npm', ['test'], 2));
await check('npm run build', run('npm', ['run', 'build'], 6));
await check('bot 30 màn (treo/crash)', run('node', ['scripts/bot.mjs'], 2));

/* ---------- 2. gói phát hành ---------- */
await check('dist: sạch và gọn', () => {
  const files = walk('dist');
  const problems = files.filter((f) => /\.(map|ts|tsx|log|tmp|bak|orig)$|\.DS_Store|test|\.env/i.test(f)).map((f) => `tệp không nên có: ${f}`);
  const total = files.reduce((n, f) => n + statSync(at(f)).size, 0);
  const first = [...read('dist/index.html').matchAll(/(?:src|href)="\.\/(assets\/[^"]+)"/g)].map((m) => `dist/${m[1]}`);
  const gz = first.reduce((n, f) => n + gzipSync(readFileSync(at(f))).length, 0);
  if (total > 2.5 * 1024 * 1024) problems.push(`dist ${total} byte > 2,5 MB`);
  if (gz > 420 * 1024) problems.push(`tải đầu ${gz} byte gzip > 420 KB`);
  if (!files.some((f) => /assets\/three-/.test(f))) problems.push('thiếu chunk three');
  const locales = files.filter((f) => /assets\/(ja|ko|zh-CN|zh-TW|th|id|fr|de|es|pt)-/.test(f)).length;
  if (locales !== 10) problems.push(`chunk ngôn ngữ tải lười: ${locales}/10`);
  return { problems, note: `${(total / 1024 / 1024).toFixed(2)} MB (${total} byte) · tải đầu ${Math.round(gz / 1024)} KB gzip` };
});

/* ---------- 3. ngôn ngữ ---------- */
const WANT = ['vi', 'en', 'ja', 'ko', 'zh-CN', 'zh-TW', 'th', 'id', 'fr', 'de', 'es', 'pt'];
await check('12 locale: parity 100%, không ru, không key rỗng', async () => {
  const problems = [];
  const present = readdirSync(at('src/i18n/locales')).map((f) => f.replace('.ts', '')).sort();
  if (present.join() !== [...WANT].sort().join()) problems.push(`tệp locale: ${present.join()}`);
  const server = await createServer({ root, configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true } });
  try {
    const flat = (v, prefix = '', out = {}) => {
      if (typeof v === 'string') out[prefix] = v;
      else for (const [k, x] of Object.entries(v)) flat(x, prefix ? `${prefix}.${k}` : k, out);
      return out;
    };
    const all = {};
    for (const l of WANT) all[l] = flat((await server.ssrLoadModule(`/src/i18n/locales/${l}.ts`)).default);
    const keys = Object.keys(all.en);
    for (const l of WANT) {
      for (const k of keys) if (!all[l][k]?.trim()) problems.push(`${l}: thiếu/rỗng ${k}`);
      for (const k of Object.keys(all[l])) if (!(k in all.en)) problems.push(`${l}: thừa ${k}`);
    }
    return { problems: problems.slice(0, 10), note: `${keys.length} key × ${WANT.length}` };
  } finally {
    await server.close();
  }
});

/* ---------- 4. sạch chuẩn Store ---------- */
/** bỏ chú thích: chỉ xét mã và chữ người chơi có thể thấy */
const code = (p) => read(p).replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, '').replace(/(^|\s)\/\/.*$/gm, '$1');
const TEXT = /\.(ts|tsx|css|html|svg|json|webmanifest)$/;
const shipped = () => [...walk('src'), ...walk('public'), 'index.html'].filter((f) => TEXT.test(f));
const BANNED = [
  ['Sắp ra mắt', /sắp ra mắt/i],
  ['Coming soon', /coming\s*soon/i],
  ['Beta', /\bbeta\b/i],
  ['Demo', /\bdemo\b/i],
  ['Phần 2', /phần 2/i],
  ['geolocation', /geolocation/i],
  ['nút quảng cáo', /watch ad|xem quảng cáo|admob|rewarded/i],
  ['UI Tim', /[❤♥💗💖🤍💔]|name=["']heart|\bheart:/u],
];
await check('từ cấm, GPS, quảng cáo, UI Tim, ru', () => {
  const problems = [];
  for (const file of shipped()) {
    code(file).split('\n').forEach((line, i) => {
      // `night/demo.ts` là tên mô-đun dựng trận mẫu cho URL thử, người chơi không thấy chữ này
      const seen = line.replace(/from '[^']*\/demo'/g, '');
      for (const [label, re] of BANNED) if (re.test(seen)) problems.push(`${label}: ${file}:${i + 1} ${line.trim().slice(0, 60)}`);
      // chữ "tim/mạng" chỉ tính trong lớp giao diện (truyện và save cũ có heart/lives hợp lệ)
      if (/^src\/(ui|screens)\//.test(file) && /\blives\b|\bhearts?\b/i.test(seen)) problems.push(`UI Tim: ${file}:${i + 1} ${line.trim().slice(0, 60)}`);
      // "GPS" chỉ được xuất hiện trong lời cam kết KHÔNG dùng GPS
      if (/\bGPS\b/.test(line) && !/i18n\/locales\/|public\/privacy\.html/.test(file)) problems.push(`GPS: ${file}:${i + 1}`);
    });
  }
  if (existsSync(at('src/i18n/locales/ru.ts'))) problems.push('có locale ru');
  return { problems, note: `${shipped().length} tệp; "GPS" chỉ còn trong lời cam kết riêng tư` };
});

await check('không hardcode tiếng Việt ngoài locales/', () => {
  const VI = /[ăđơưĂĐƠƯạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/;
  const problems = [];
  for (const file of [...walk('src'), 'index.html', 'public/manifest.webmanifest']) {
    if (file.startsWith('src/i18n/locales/') || !TEXT.test(file)) continue;
    code(file).split('\n').forEach((line, i) => {
      // tên tự gọi của ngôn ngữ trong danh sách chọn
      if (VI.test(line.replace("vi: 'Tiếng Việt'", ''))) problems.push(`${file}:${i + 1} ${line.trim().slice(0, 60)}`);
    });
  }
  return { problems: problems.slice(0, 10) };
});

/* ---------- 5. tài sản & cấu hình ---------- */
await check('icon, privacy, manifest, Capacitor, .gitignore, api/geo', async () => {
  const problems = [];
  for (const [file, size] of [['icon-1024', 1024], ['icon-512', 512], ['icon-192', 192], ['apple-touch-icon-180', 180]]) {
    const path = `public/icons/${file}.png`;
    if (!existsSync(at(path))) {
      problems.push(`thiếu ${path}`);
      continue;
    }
    const head = readFileSync(at(path)).subarray(0, 26);
    if (head.readUInt32BE(16) !== size || head.readUInt32BE(20) !== size) problems.push(`${path} sai kích thước`);
    if (head[25] === 4 || head[25] === 6) problems.push(`${path} có kênh alpha (App Store từ chối)`);
  }
  for (const f of ['public/privacy.html', 'public/manifest.webmanifest', 'capacitor.config.ts', 'BUILD_STORE.md', 'store-assets/README.md', 'dist/privacy.html']) if (!existsSync(at(f))) problems.push(`thiếu ${f}`);
  const manifest = JSON.parse(read('public/manifest.webmanifest'));
  if (manifest.orientation !== 'landscape' || manifest.display !== 'fullscreen' || manifest.name !== 'Oakcrown: Day & Night') problems.push('manifest: orientation/display/name');
  const privacy = read('public/privacy.html');
  for (const need of ['lang="vi"', 'lang="en"', 'localStorage', '/api/geo', 'GPS']) if (!privacy.includes(need)) problems.push(`privacy.html thiếu ${need}`);
  const config = (await import('../capacitor.config.ts')).default;
  if (config.webDir !== 'dist' || config.server?.androidScheme !== 'https' || !/^[a-z]+(\.[a-z0-9]+)+$/.test(config.appId)) problems.push('capacitor.config.ts: webDir/androidScheme/appId');
  const ignore = read('.gitignore').split('\n');
  for (const rule of ['android/app/*.jks', '*.keystore', 'key.properties', 'ios/App/Pods/', '.env*', '.vercel/', 'dist/', 'node_modules/']) if (!ignore.includes(rule)) problems.push(`.gitignore thiếu ${rule}`);
  const { default: geo } = await import('../api/geo.ts');
  const headers = {};
  let body = '';
  const res = { statusCode: 0, setHeader: (k, v) => void (headers[k] = v), end: (b) => void (body = b) };
  geo({ headers: { 'x-vercel-ip-country': 'vn', 'x-forwarded-for': '203.0.113.7' } }, res);
  if (res.statusCode !== 200 || body !== '{"country":"VN"}' || headers['Cache-Control'] !== 'no-store' || headers['Set-Cookie']) problems.push(`api/geo: ${res.statusCode} ${body}`);
  return { problems, note: `appId ${config.appId}` };
});

/* ---------- 6. smoke test trình duyệt ---------- */
await check('smoke Chrome: 5 cỡ ngang, xoay dọc, capture, vi/de/ja/th', async () => {
  const problems = [];
  const server = await preview({ root, preview: { port: 4328, strictPort: false, host: '127.0.0.1' }, logLevel: 'silent' });
  const base = `http://127.0.0.1:${server.httpServer.address().port}/`;
  let chrome;
  let screens = 0;
  try {
    const geo = await fetch(`${base}api/geo`);
    if (geo.status !== 200) problems.push(`mock /api/geo trả ${geo.status}`);
    chrome = await openChrome();
    const size = async (width, height) => {
      await chrome.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
      await chrome.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    };
    const waitFor = async (expr, ms = 90000) => {
      const end = Date.now() + ms;
      while (Date.now() < end) {
        if (await chrome.evaluate(`!!(${expr})`).catch(() => false)) return;
        await sleep(150);
      }
      throw new Error(`không thấy: ${expr}`);
    };
    const settle = () => waitFor(`document.querySelector('canvas')?.dataset.settled === 'true'`);
    const open = async (query) => {
      await chrome.send('Page.navigate', { url: base + query });
      await sleep(600);
      await waitFor(`document.querySelector('canvas')`);
    };
    const audit = async (label) => {
      screens++;
      for (const p of await chrome.evaluate(AUDIT_JS)) problems.push(`${label}: ${p}`);
    };
    const click = async (qa) => {
      await chrome.evaluate(`document.querySelector('[data-qa="${qa}"]').click()`);
      await sleep(700);
    };
    const tour = async (w, h, lang) => {
      const tag = `${w}×${h} ${lang}`;
      await size(w, h);
      await open(`?lang=${lang}`);
      await settle();
      await audit(`${tag} bìa`);
      await open(`?lang=${lang}&chapter=1`);
      await settle();
      await audit(`${tag} sảnh`);
      await click('stage-card');
      await audit(`${tag} bản đồ`);
      await open(`?lang=${lang}&day=1&qa=1`);
      await waitFor(`document.querySelector('[data-qa="story-skip"]')`);
      await click('story-skip');
      await settle();
      await audit(`${tag} ngày`);
      await open(`?lang=${lang}&night=1&qa=1`);
      await waitFor(`document.querySelector('.nighthud')`);
      await sleep(1500);
      await audit(`${tag} đêm`);
      console.log(`  đã kiểm ${tag}`);
    };
    for (const [w, h] of [[667, 375], [844, 390], [932, 430], [1024, 768], [1280, 720]]) await tour(w, h, 'vi');
    for (const lang of ['de', 'ja', 'th']) await tour(667, 375, lang);
    // điện thoại dọc: phải hiện lời nhắc xoay
    await size(390, 844);
    await open('?lang=vi');
    await waitFor(`document.querySelector('[data-qa="rotate"]')`, 10000);
    screens++;
    // trang riêng tư: đúng một thứ tiếng theo ?lang=, không 404 (kể cả favicon)
    for (const lang of ['vi', 'en']) {
      await chrome.send('Page.navigate', { url: `${base}privacy.html?lang=${lang}` });
      await sleep(800);
      const shown = await chrome.evaluate(`[...document.querySelectorAll('section')].filter((x) => !x.hidden).map((x) => x.lang).join()`);
      if (shown !== lang) problems.push(`privacy.html?lang=${lang} hiện "${shown}"`);
      screens++;
    }
    // quay video 9:16: không bị chặn, cảnh chạy
    await open('?capture=1&scene=dusk&lang=vi');
    await sleep(4000);
    if (await chrome.evaluate(`!!document.querySelector('[data-qa="rotate"]')`)) problems.push('?capture=1 bị lời nhắc xoay chặn');
    await waitFor(`document.querySelector('.capture__frame canvas')`, 10000);
    screens++;
    problems.push(...chrome.errors.map((e) => `console: ${e.slice(0, 120)}`), ...chrome.badRequests.map((r) => `request: ${r}`));
  } finally {
    await chrome?.close(); // tắt Chrome và xóa hồ sơ tạm; không lưu ảnh nào
    await new Promise((r) => server.httpServer.close(r));
  }
  return { problems: problems.slice(0, 20), note: `${screens} màn hình, 0 console error, 0 request lỗi` };
});

await check('rò rỉ bộ nhớ (nhiều vòng chơi)', run('node', ['scripts/leak.mjs'], 1));

await check('dọn dẹp: không còn Chrome mồ côi / tệp tạm', async () => {
  await sleep(500);
  const problems = [];
  const alive = spawnSync('pgrep', ['-af', 'user-data-dir=/dev/shm/oak-cdp-'], { encoding: 'utf8' }).stdout.trim();
  if (alive) problems.push(`Chrome còn chạy:\n${alive.split('\n').slice(0, 3).join('\n')}`);
  if (existsSync('/dev/shm')) problems.push(...readdirSync('/dev/shm').filter((f) => f.startsWith('oak-cdp-')).map((f) => `còn /dev/shm/${f}`));
  return { problems };
});

console.log(`\n${'='.repeat(72)}\nKẾT QUẢ qa:release (${relative(process.cwd(), root) || '.'})`);
for (const r of results) console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name.padEnd(56)} ${r.seconds.toFixed(0).padStart(4)}s${r.note ? `\n      ${r.note}` : ''}`);
const failed = results.filter((r) => !r.ok).length;
console.log(failed ? `\n${failed} mục FAIL — chưa được đóng gói.` : `\nTất cả ${results.length} mục PASS.`);
process.exit(failed ? 1 : 0);
