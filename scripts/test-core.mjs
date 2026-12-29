// Kiểm lõi: i18n, Geo-IP 4 tầng, catalog, timeCycle, storage, api/geo.
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const server = await createServer({ root, configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true } });
const load = (p) => server.ssrLoadModule(p);

let passed = 0;
let failed = 0;
const test = async (name, fn) => {
  try {
    await fn();
    passed++;
    console.log(`PASS  ${name}`);
  } catch (e) {
    failed++;
    console.log(`FAIL  ${name}\n      ${e.message.split('\n').slice(0, 6).join('\n      ')}`);
  }
};

const { LOCALES, NATIVE_NAMES } = await load('/src/i18n/types.ts');
const d = await load('/src/i18n/detector.ts');
const catalog = await load('/src/game/catalog.ts');
const cycle = await load('/src/game/timeCycle.ts');
const storage = await load('/src/storage.ts');
const WANT = ['vi', 'en', 'ja', 'ko', 'zh-CN', 'zh-TW', 'th', 'id', 'fr', 'de', 'es', 'pt'];

const flatten = (v, prefix = '', out = {}) => {
  if (typeof v === 'string') out[prefix] = v;
  else for (const [k, x] of Object.entries(v)) flatten(x, prefix ? `${prefix}.${k}` : k, out);
  return out;
};
const messages = {};
for (const l of WANT) messages[l] = flatten((await load(`/src/i18n/locales/${l}.ts`)).default);

await test('đúng 12 file locale, không có ru', () => {
  assert.deepEqual(readdirSync(`${root}src/i18n/locales`).sort(), WANT.map((l) => `${l}.ts`).sort());
  assert.deepEqual([...LOCALES].sort(), [...WANT].sort());
  assert.ok(!LOCALES.includes('ru') && !('ru' in NATIVE_NAMES));
});
await test(`parity 100% key (${Object.keys(messages.en).length} key × 12), không key rỗng, khớp biến`, () => {
  const vars = (s) => (s.match(/\{\w+\}/g) ?? []).sort().join();
  const keys = Object.keys(messages.en).sort();
  for (const l of WANT) {
    assert.deepEqual(Object.keys(messages[l]).sort(), keys, `lệch key ở ${l}`);
    for (const k of keys) {
      assert.ok(messages[l][k].trim(), `rỗng ${l}:${k}`);
      assert.equal(vars(messages[l][k]), vars(messages.en[k]), `biến ${l}:${k}`);
    }
  }
});
await test('không có nhãn demo/beta/sắp ra mắt/phần 2', () => {
  const bad = /sắp ra mắt|coming soon|\bdemo\b|\bbeta\b|phần 2|part 2|近日|即将|即將|출시 예정/i;
  for (const l of WANT) for (const [k, v] of Object.entries(messages[l])) assert.ok(!bad.test(v), `${l}:${k} = ${v}`);
});

await test('tầng 2: bảng quốc gia → ngôn ngữ', () => {
  const table = { VN: 'vi', JP: 'ja', KR: 'ko', CN: 'zh-CN', TW: 'zh-TW', HK: 'zh-TW', MO: 'zh-TW', TH: 'th', ID: 'id', FR: 'fr', MC: 'fr', DE: 'de', AT: 'de', ES: 'es', MX: 'es', AR: 'es', CO: 'es', CL: 'es', PE: 'es', PT: 'pt', BR: 'pt', US: 'en', RU: 'en' };
  for (const [cc, loc] of Object.entries(table)) assert.equal(d.countryToLocale(cc), loc, cc);
  assert.equal(d.countryToLocale('CH', ['fr-CH']), 'fr');
  assert.equal(d.countryToLocale('CH', ['it-CH']), 'de');
  assert.equal(d.countryToLocale('BE', ['nl-BE']), 'fr');
  assert.equal(d.countryToLocale('BE', ['de-BE']), 'de');
  assert.equal(d.countryToLocale('SG', ['zh-SG']), 'zh-CN');
  assert.equal(d.countryToLocale('SG', ['ta-SG']), 'en');
});
await test('tầng 2: gọi API, timeout, lỗi mạng, môi trường Capacitor/file', async () => {
  const reply = (body, ok = true) => async () => ({ ok, json: async () => body });
  assert.equal(await d.fetchCountry('/x', reply({ country: 'jp' })), 'JP');
  assert.equal(await d.fetchCountry('/x', reply({ country: null })), null);
  assert.equal(await d.fetchCountry('/x', reply({}, false)), null);
  assert.equal(await d.fetchCountry('/x', async () => { throw new Error('offline'); }), null);
  const hang = (_u, { signal }) => new Promise((_r, rej) => signal.addEventListener('abort', () => rej(new Error('abort'))));
  const t0 = Date.now();
  assert.equal(await d.fetchCountry('/x', hang), null);
  assert.ok(Date.now() - t0 >= 1400 && Date.now() - t0 < 2500, 'timeout 1500ms');
  const env = { protocol: 'https:', native: false, online: true };
  assert.equal(d.geoEndpoint(env), '/api/geo');
  assert.equal(d.geoEndpoint({ ...env, protocol: 'file:' }), null);
  assert.equal(d.geoEndpoint({ ...env, protocol: 'capacitor:' }), null);
  assert.equal(d.geoEndpoint({ ...env, native: true }), null);
  assert.equal(d.geoEndpoint({ ...env, protocol: 'capacitor:', apiUrl: 'https://x/api/geo' }), 'https://x/api/geo');
  assert.equal(d.geoEndpoint({ ...env, online: false }), null);
});
await test('tầng 3: múi giờ + navigator.languages, dự phòng en', async () => {
  assert.equal(d.detectOffline('Asia/Ho_Chi_Minh', ['en-US']), 'vi');
  assert.equal(d.detectOffline('Asia/Tokyo', []), 'ja');
  assert.equal(d.detectOffline('America/Sao_Paulo', []), 'pt');
  assert.equal(d.detectOffline('Europe/Zurich', ['fr-CH']), 'fr');
  assert.equal(d.detectOffline('America/New_York', ['ko-KR']), 'ko');
  assert.equal(d.detectOffline('America/New_York', ['ru-RU']), 'en');
  assert.equal(d.detectOffline(undefined, [], 'th'), 'th');
  assert.equal(d.localeFromTag('zh-Hant'), 'zh-TW');
  assert.equal(d.localeFromTag('zh-Hans-HK'), 'zh-CN');
  assert.equal(d.localeFromTag('in-ID'), 'id');
  const r = await d.detectAuto({ geoUrl: '/x', timeZone: 'Asia/Seoul', languages: [], fetchImpl: async () => ({ ok: true, json: async () => ({ country: null }) }) });
  assert.deepEqual(r, { locale: 'ko', source: 'offline' });
});
await test('tầng 1 & 4: thủ công được giữ, debounce 15 phút', () => {
  assert.equal(d.RECHECK_DEBOUNCE_MS, 900000);
  const s = storage.migrate({ languageMode: 'manual', manualLocale: 'de' });
  assert.equal(s.languageMode, 'manual');
  assert.equal(s.manualLocale, 'de');
  assert.equal(storage.migrate({ languageMode: 'manual' }).languageMode, 'auto');
});

const memory = (init) => {
  const map = new Map(init ? [[storage.SAVE_KEY, init]] : []);
  return { map, getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v) };
};
await test('tham số URL xem thử không ghi đè localStorage', () => {
  assert.equal(d.urlOverride('?country=JP'), 'ja');
  assert.equal(d.urlOverride('?country=TH'), 'th');
  assert.equal(d.urlOverride('?lang=de'), 'de');
  assert.equal(d.urlOverride('?lang=ru'), null);
  for (const q of ['?lang=de', '?country=JP', '?chapter=2', '?tod=0.82', '?preview=1', '?capture=1']) {
    const store = memory('{"crowns":7}');
    assert.equal(storage.writeSave(storage.defaultSave(), q, store), false, q);
    assert.equal(store.map.get(storage.SAVE_KEY), '{"crowns":7}', q);
  }
  const store = memory();
  assert.equal(storage.writeSave(storage.defaultSave(), '', store), true);
});
await test('storage: mặc định người mới, migration an toàn', () => {
  const s = storage.defaultSave();
  assert.deepEqual([s.crowns, s.seeds, s.unlockedLevel, s.selectedHero, s.languageMode], [120, 3, 1, 'xich_vi', 'auto']);
  assert.ok(!('lives' in s));
  assert.deepEqual(storage.loadSave(memory('{hỏng')), s);
  assert.deepEqual(storage.loadSave(null), s);
  const m = storage.migrate({ crowns: -5, unlockedLevel: 999, selectedHero: 'x', settings: { sound: false, haptics: 'y' }, lives: 4 });
  assert.deepEqual([m.version, m.crowns, m.unlockedLevel, m.selectedHero, m.settings.sound, m.settings.haptics, m.lives], [1, 0, 30, 'xich_vi', false, true, 4]);
  assert.equal(storage.writeSave(s, '', memory('{"version":99}')), false, 'không đè save bản mới hơn');
  const broken = { getItem: () => { throw new Error('chặn'); }, setItem: () => {} };
  assert.deepEqual(storage.loadSave(broken), s);
  assert.equal(storage.writeSave(s, '', broken), false);
});

await test('catalog: 6×5 = 30 màn, 6 Boss, 1→4 hướng hang', () => {
  assert.equal(catalog.CHAPTERS.length, 6);
  assert.ok(catalog.CHAPTERS.every((c) => c.levels.length === 5 && c.levels[4].boss === c.boss.id));
  assert.equal(catalog.LEVELS.length, 30);
  assert.equal(new Set(catalog.LEVELS.map((l) => l.id)).size, 30);
  assert.equal(new Set(catalog.BOSSES.map((b) => b.id)).size, 6);
  assert.equal(catalog.CHAPTERS[0].caves.length, 1);
  assert.equal(catalog.CHAPTERS[5].caves.length, 4);
  catalog.LEVELS.forEach((l, i) => assert.equal(catalog.levelOrdinal(l), i + 1));
});
await test('catalog: 4 tướng, 7 công trình (5+2) đủ nhánh Lv.3 A/B, 5 mảnh, 3 slide', () => {
  assert.deepEqual(catalog.HEROES.map((h) => [h.id, h.unlockChapter]), [['xich_vi', 1], ['tram_son', 2], ['mien_lac', 3], ['ngan_da', 5]]);
  assert.ok(catalog.HEROES.every((h) => h.skills.length === 2));
  assert.equal(catalog.BUILDINGS.length, 7);
  assert.equal(catalog.BUILDINGS.filter((b) => b.core).length, 5);
  assert.ok(catalog.BUILDINGS.every((b) => b.branches.map((x) => x.slot).join() === 'a,b'));
  assert.equal(new Set(catalog.BUILDINGS.flatMap((b) => b.branches.map((x) => x.id))).size, 14);
  assert.equal(catalog.SHARDS.length, 5);
  assert.equal(catalog.OPENING_SLIDES.length, 3);
});

await test('timeCycle: liên tục trên 0..1, đuốc và mắt sói đúng ngưỡng', () => {
  let prev = cycle.sampleAtmosphere(0);
  for (let i = 1; i <= 1000; i++) {
    const a = cycle.sampleAtmosphere(i / 1000);
    for (const [k, v] of Object.entries(a)) {
      const before = [prev[k]].flat();
      [v].flat().forEach((x, j) => {
        assert.ok(Number.isFinite(x), `${k} không hữu hạn`);
        assert.ok(Math.abs(x - before[j]) < 0.06, `nhảy ${k} tại t=${i / 1000}`);
      });
    }
    prev = a;
  }
  assert.ok(cycle.torchIntensity(0.28) < 0.2);
  assert.equal(cycle.torchIntensity(0.5), 1);
  assert.equal(cycle.torchIntensity(0.82), 1);
  assert.equal(cycle.wolfEyeVisibility(0.6), 0);
  assert.equal(cycle.wolfEyeVisibility(0.619), 0);
  assert.ok(cycle.wolfEyeVisibility(0.68) > 0.3);
  assert.equal(cycle.wolfEyeVisibility(0.82), 1);
  assert.equal(cycle.wolfEyeVisibility(1), 0);
  assert.deepEqual([0, 0.28, 0.58, 0.8, 1].map(cycle.phaseOf), ['dawn', 'day', 'dusk', 'night', 'dawn']);
  assert.deepEqual(cycle.sampleAtmosphere(-3), cycle.sampleAtmosphere(0));
});

await test('api/geo: đọc header hạ tầng, no-store, không lộ gì khác', async () => {
  const { default: handler } = await load('/api/geo.ts');
  const call = (headers) => {
    const out = { headers: {} };
    handler({ headers }, { setHeader: (k, v) => (out.headers[k] = v), end: (b) => (out.body = JSON.parse(b)) });
    return out;
  };
  assert.deepEqual(call({ 'x-vercel-ip-country': 'VN', 'x-forwarded-for': '1.2.3.4' }).body, { country: 'VN' });
  assert.deepEqual(call({ 'cf-ipcountry': 'jp' }).body, { country: 'JP' });
  assert.deepEqual(call({ 'cf-ipcountry': 'XX' }).body, { country: null });
  const out = call({});
  assert.deepEqual(out.body, { country: null });
  assert.equal(out.headers['Cache-Control'], 'no-store');
  assert.ok(!('Set-Cookie' in out.headers));
});

await server.close();
console.log(`\n${passed} PASS, ${failed} FAIL`);
process.exit(failed ? 1 : 0);
