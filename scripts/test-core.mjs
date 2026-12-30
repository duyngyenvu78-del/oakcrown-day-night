// Kiểm lõi: i18n, Geo-IP 4 tầng, catalog, timeCycle, storage, api/geo.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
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
  for (const q of ['?lang=de', '?country=JP', '?chapter=2', '?tod=0.82', '?preview=1', '?capture=1', '?oak=1', '?qa=1', '?capture=1&scene=boss&chapter=5&clean=1']) {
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
  // mốc treo máy là giờ hiện tại nên bỏ ra khi so
  const same = (x) => assert.deepEqual({ ...x, afk: null }, { ...s, afk: null });
  same(storage.loadSave(memory('{hỏng')));
  same(storage.loadSave(null));
  const m = storage.migrate({ crowns: -5, unlockedLevel: 999, selectedHero: 'x', settings: { sound: false, haptics: 'y' }, lives: 4 });
  assert.deepEqual([m.version, m.crowns, m.unlockedLevel, m.selectedHero, m.settings.sound, m.settings.haptics, m.lives], [storage.SAVE_VERSION, 0, 30, 'xich_vi', false, true, 4]);
  assert.equal(storage.writeSave(s, '', memory('{"version":99}')), false, 'không đè save bản mới hơn');
  const broken = { getItem: () => { throw new Error('chặn'); }, setItem: () => {} };
  same(storage.loadSave(broken));
  assert.equal(storage.writeSave(s, '', broken), false);
});

await test('catalog: 6×5 = 30 màn, 6 Boss, 1→4 hướng hang', () => {
  assert.equal(catalog.CHAPTERS.length, 6);
  assert.ok(catalog.CHAPTERS.every((c) => c.levels.length === 5 && c.levels[4].boss === c.boss.id));
  assert.equal(catalog.LEVELS.length, 30);
  assert.equal(new Set(catalog.LEVELS.map((l) => l.id)).size, 30);
  assert.equal(new Set(catalog.BOSSES.map((b) => b.id)).size, 6);
  assert.equal(catalog.CHAPTERS[0].levels[0].caves.length, 1);
  assert.equal(catalog.CHAPTERS[0].levels[4].caves.length, 2);
  assert.equal(catalog.CHAPTERS[5].caves.length, 4);
  catalog.LEVELS.forEach((l, i) => assert.equal(catalog.levelOrdinal(l), i + 1));
});
await test('catalog: 4 tướng, 7 công trình (5+2) đủ nhánh Lv.3 A/B, 5 mảnh, 3 slide', () => {
  assert.deepEqual(catalog.HEROES.map((h) => [h.id, h.unlockLevel]), [['xich_vi', 0], ['tram_son', 10], ['mien_lac', 15], ['ngan_da', 25]]);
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

const sim = await load('/src/game/daySim.ts');
const ok = (r) => {
  assert.ok(r.ok, `bị từ chối: ${r.error}`);
  return r.state;
};
const rich = (level = 1, night = 1) => ({ ...sim.createBattle(level, night), gold: 9999, wood: 9999 });
const IDS = catalog.BUILDINGS.map((b) => b.id);

await test('daySim: khởi đầu đủ xây ≥ 2 công trình ở cả 30 màn (Màn 1 đủ 3)', () => {
  for (let no = 1; no <= 30; no++) {
    let s = sim.createBattle(no);
    assert.equal(s.plots.length, 8);
    s = ok(sim.buildOnPlot(s, 0, 'berry_garden'));
    s = ok(sim.buildOnPlot(s, 7, 'owl_tower'));
  }
  let s = sim.createBattle(1);
  for (const [plot, id] of [[0, 'berry_garden'], [7, 'owl_tower'], [4, 'thorn_fence']]) s = ok(sim.buildOnPlot(s, plot, id));
  assert.ok(sim.createBattle(1).totalNights >= 3);
});
await test('daySim: chặn ô đã có, ngoài phạm vi, thiếu tiền/gỗ, chưa mở khóa, sai pha', () => {
  const s = ok(sim.buildOnPlot(sim.createBattle(1), 0, 'berry_garden'));
  assert.equal(sim.buildOnPlot(s, 0, 'owl_tower').error, 'occupied');
  assert.equal(sim.buildOnPlot(s, 8, 'owl_tower').error, 'plot');
  assert.equal(sim.buildOnPlot({ ...s, gold: 1 }, 1, 'owl_tower').error, 'gold');
  assert.equal(sim.buildOnPlot({ ...s, wood: 1 }, 1, 'owl_tower').error, 'wood');
  assert.equal(sim.buildOnPlot(rich(1), 1, 'rabbit_trap').error, 'locked');
  assert.equal(sim.buildOnPlot(rich(6), 1, 'rune_shrine').error, 'locked');
  assert.ok(sim.buildOnPlot(rich(6), 1, 'rabbit_trap').ok);
  assert.ok(sim.buildOnPlot(rich(11), 1, 'rune_shrine').ok);
  assert.equal(sim.buildOnPlot(sim.callNightEarly(s), 1, 'owl_tower').error, 'phase');
});
await test('daySim: Lv.1→2→3A/3B cho đủ 7 công trình; cộng dồn chi phí; không quá cấp', () => {
  for (const id of IDS) {
    for (const branch of ['a', 'b']) {
      let s = ok(sim.buildOnPlot(rich(11), 0, id));
      s = ok(sim.upgradePlot(s, 0));
      assert.equal(sim.upgradePlot(s, 0).error, 'branch');
      s = ok(sim.upgradePlot(s, 0, branch));
      const p = s.plots[0];
      assert.deepEqual([p.level, p.branch], [3, branch]);
      assert.equal(9999 - s.gold, p.spentGold);
      assert.equal(9999 - s.wood, p.spentWood);
      assert.equal(sim.upgradePlot(s, 0, branch).error, 'max');
    }
  }
});
await test('daySim: hoàn tác 1 bước trả 100%, tháo dỡ trả 75%, gọi đêm xóa hoàn tác', () => {
  const start = sim.createBattle(1);
  let s = ok(sim.buildOnPlot(start, 0, 'owl_tower'));
  let u = ok(sim.undoLastBuild(s));
  assert.deepEqual([u.gold, u.wood, u.plots[0]], [start.gold, start.wood, null]);
  assert.equal(sim.undoLastBuild(u).ok, false, 'chỉ 1 bước');
  s = ok(sim.upgradePlot({ ...s, gold: 500, wood: 500 }, 0));
  u = ok(sim.undoLastBuild(s));
  assert.deepEqual([u.gold, u.wood, u.plots[0].level], [500, 500, 1]);
  const d = ok(sim.demolishPlot(s, 0));
  assert.equal(d.gold - s.gold, Math.floor((50 + 55) * 0.75));
  assert.equal(d.wood - s.wood, Math.floor((20 + 25) * 0.75));
  assert.equal(d.lastUndoAction, undefined);
  assert.equal(sim.callNightEarly(s).lastUndoAction, undefined);
});
await test('daySim: +15% đúng vòng trong (kinh tế) và vòng ngoài (phòng thủ)', () => {
  assert.equal(sim.plotStats({ id: 'berry_garden', level: 1 }, 0).stat, Math.round(22 * 1.15));
  assert.equal(sim.plotStats({ id: 'berry_garden', level: 1 }, 4).stat, 22);
  assert.equal(sim.plotStats({ id: 'lumber_mill', level: 1 }, 3).stat, Math.round(16 * 1.15));
  assert.equal(sim.plotStats({ id: 'thorn_fence', level: 1 }, 4).hp, Math.round(320 * 1.15));
  assert.equal(sim.plotStats({ id: 'thorn_fence', level: 1 }, 0).hp, 320);
  assert.equal(sim.plotStats({ id: 'owl_tower', level: 1 }, 7).stat, Math.round(18 * 1.15));
  for (const id of ['thorn_fence', 'bear_barracks', 'rabbit_trap', 'owl_tower']) assert.equal(sim.ringBuff(id, 5), 0.15, id);
  for (const id of ['berry_garden', 'lumber_mill', 'rune_shrine']) assert.equal(sim.ringBuff(id, 1), 0.15, id);
});
await test('daySim: thưởng Dũng Khí giảm dần 25% → 0%, chỉ nhận lúc bình minh, bố trí lại thì hủy', () => {
  const s = sim.createBattle(1);
  assert.equal(sim.courageRate(s), 0.25);
  let prev = 1;
  for (let e = 0; e <= s.daySoftDuration + 30; e += 10) {
    const r = sim.courageRate({ ...s, dayElapsed: e });
    assert.ok(r <= prev && r >= 0 && r <= 0.25);
    prev = r;
  }
  assert.equal(sim.courageRate({ ...s, dayElapsed: 999 }), 0);
  assert.equal(sim.tickDay({ ...s, dayElapsed: s.daySoftDuration }, 5).dayElapsed, s.daySoftDuration);
  const night = sim.callNightEarly(s);
  assert.deepEqual([night.phase, night.gold, night.courageBonusGold], ['dusk', s.gold, 10]);
  const back = sim.reopenDay(sim.finishDusk(night));
  assert.deepEqual([back.phase, back.gold, back.courageBonusGold], ['day', s.gold, 0]);
});
await test('daySim: thu hoạch bình minh cộng đúng sản lượng và vòng lặp Đêm 1→2→3', () => {
  let s = ok(sim.buildOnPlot(rich(1), 0, 'berry_garden'));
  s = ok(sim.buildOnPlot(s, 6, 'lumber_mill'));
  const ready = sim.finishDusk(sim.callNightEarly({ ...s, dayElapsed: 9999 }));
  assert.equal(sim.runDawnHarvest(s), s, 'chưa đêm thì không thu');
  const dawn = sim.runDawnHarvest(ready);
  assert.equal(dawn.nightNumber, 2);
  assert.equal(dawn.phase, 'dawn');
  assert.equal(dawn.gold - ready.gold, sim.STIPEND.gold + 25);
  assert.equal(dawn.wood - ready.wood, sim.STIPEND.wood + 16);
  assert.equal(dawn.harvestEvents.filter((e) => e.plot >= 0).length, 2);
  let t = sim.startDay(dawn);
  t = sim.runDawnHarvest(sim.finishDusk(sim.callNightEarly(t)));
  assert.equal(t.nightNumber, 3);
  const last = sim.finishDusk(sim.callNightEarly(sim.startDay(t)));
  assert.equal(sim.runDawnHarvest(last), last, 'đêm cuối không qua bình minh');
});
await test('daySim: hợp lực theo cặp bãi kề nhau, Liên Minh đủ 4 tộc', () => {
  const put = (list) => list.reduce((s, [plot, id]) => ok(sim.buildOnPlot(s, plot, id)), rich(11));
  const ids = (s) => sim.computeSynergies(s.plots).links.map((l) => l.id);
  assert.deepEqual(ids(put([[0, 'owl_tower'], [4, 'bear_barracks']])), ['hawk_eye']);
  assert.deepEqual(ids(put([[0, 'berry_garden'], [4, 'lumber_mill']])), ['quick_supply']);
  assert.deepEqual(ids(put([[0, 'berry_garden'], [1, 'thorn_fence']])), ['stronghold']);
  assert.deepEqual(ids(put([[0, 'owl_tower'], [1, 'owl_tower']])), ['kin']);
  assert.deepEqual(ids(put([[4, 'owl_tower'], [6, 'bear_barracks']])), [], 'xa nhau thì không');
  const all = put([[0, 'berry_garden'], [1, 'lumber_mill'], [2, 'thorn_fence'], [3, 'owl_tower']]);
  const syn = sim.computeSynergies(all.plots);
  assert.ok(syn.alliance);
  assert.equal(syn.links.length, 4);
  assert.ok(syn.economy[0] > 0.2);
});
await test('daySim: dự báo đợt quái khớp catalog, cảnh báo Dơi / chắn hướng / Boss', () => {
  for (const level of catalog.LEVELS) {
    for (let night = 1; night <= level.nights; night++) {
      const w = sim.waveFor(level, night);
      assert.ok(w.dirs.every((d) => level.caves.includes(d)));
      assert.ok(w.groups.every((g) => level.enemies.includes(g.enemy) && w.dirs.includes(g.dir) && g.count > 0));
      assert.ok(w.dirs.every((d) => w.groups.some((g) => g.dir === d)), 'mọi cửa mở có quái');
      assert.equal(Boolean(w.boss), Boolean(level.boss) && night === level.nights);
      assert.ok(w.threatPower > 0);
    }
    assert.ok(sim.waveFor(level, level.nights).threatPower > sim.waveFor(level, 1).threatPower);
  }
  const kinds = (s) => sim.getWavePreview(s).warnings.map((w) => w.kind);
  assert.ok(kinds(sim.createBattle(1)).includes('weak'));
  assert.ok(kinds(rich(1, 2)).includes('air'));
  assert.ok(kinds(rich(1, 3)).includes('block'));
  assert.ok(kinds(rich(5, catalog.LEVELS[4].nights)).includes('boss'));
  let s = ok(sim.buildOnPlot(rich(1), 7, 'owl_tower'));
  s = ok(sim.buildOnPlot(s, 4, 'thorn_fence'));
  s = ok(sim.buildOnPlot(s, 3, 'owl_tower'));
  const p = sim.getWavePreview(s);
  assert.ok(p.defensePower >= p.threatPower, `${p.defensePower} < ${p.threatPower}`);
  assert.ok(sim.getWavePreview(s).defensePower > 0);
});
await test('daySim: sửa chữa & startNightCombat cho Prompt 3', () => {
  let s = ok(sim.buildOnPlot(rich(1), 4, 'thorn_fence'));
  assert.equal(sim.repairPlot(s, 4).error, 'full_hp');
  s = { ...s, plots: s.plots.map((p, i) => (i === 4 ? { ...p, hp: 10 } : p)) };
  const r = ok(sim.repairPlot(s, 4));
  assert.equal(r.plots[4].hp, r.plots[4].maxHp);
  assert.ok(r.wood < s.wood);
  assert.equal(sim.startNightCombat(s), null);
  const setup = sim.startNightCombat(sim.finishDusk(sim.callNightEarly(s)));
  assert.equal(setup.night, 1);
  assert.equal(setup.plots[4].id, 'thorn_fence');
  assert.ok(setup.wave.groups.length);
});
await test('storage: trường mới của Prompt 2, save Prompt 1 vẫn đọc được, ?day/?night chỉ đọc', () => {
  const old = storage.migrate({ version: 1, crowns: 50, seeds: 1, unlockedLevel: 4 });
  assert.deepEqual([old.crowns, old.unlockedLevel, old.seenStoryIds, old.dayTutorialDone], [50, 4, [], undefined]);
  const s = storage.migrate({ seenStoryChapters: [1, 1, 'x', 9, 2], dayTutorialDone: true });
  assert.deepEqual([s.seenStoryIds, s.dayTutorialDone], [['c1_in', 'c2_in'], true]);
  for (const q of ['?day=1', '?day=1&chapter=3', '?night=3']) assert.equal(storage.writeSave(s, q, memory()), false, q);
});

const night = await load('/src/game/night/nightSim.ts');
const { SpatialGrid } = await load('/src/game/night/grid.ts');
const { demoBattle } = await load('/src/game/night/demo.ts');
const ready = (b) => sim.finishDusk(sim.callNightEarly(b));
const fight = (b, seed = 1) => night.createNight(sim.startNightCombat(ready(b)), b.gold, seed);
const withPlots = (list, level = 1, n = 1) =>
  list.reduce((s, [plot, id, tier = 1, branch]) => {
    s = ok(sim.buildOnPlot(s, plot, id));
    for (let lv = 2; lv <= tier; lv++) s = ok(sim.upgradePlot(s, plot, lv === 3 ? branch : undefined));
    return s;
  }, rich(level, n));
const run = (s, seconds, input = night.idleInput(), each) => {
  const events = [];
  for (let t = 0; t < seconds && s.result === 'running'; t += night.STEP) {
    each?.(s, input);
    night.stepNightCombat(s, night.STEP, input);
    events.push(...s.events.splice(0));
  }
  return events;
};
/** thả riêng một quái để kiểm hành vi */
const only = (s, kind, x, z, dir = 'north') => {
  const proto = s.enemies[0];
  const stats = night.ENEMY_STATS[kind];
  s.enemies = [{ ...proto, id: 0, kind, x, z, dir, hp: stats.hp, maxHp: stats.hp, alive: true, spawnAt: -1, flank: false, revealed: kind !== 'smoke_marten', special: 0, state: 'walk' }];
  s.hero.x = 12;
  s.hero.z = 9;
  return s.enemies[0];
};

await test('nightSim: Spatial Grid trả đúng lân cận, dùng lại được', () => {
  const g = new SpatialGrid(3, 24);
  const pts = Array.from({ length: 200 }, (_, i) => [((i * 37) % 41) - 20, ((i * 23) % 39) - 19]);
  for (let round = 0; round < 2; round++) {
    g.clear();
    pts.forEach(([x, z], i) => g.insert(i, x, z));
    const found = new Set();
    g.query(2, -3, 5, (id) => found.add(id));
    pts.forEach(([x, z], i) => Math.hypot(x - 2, z + 3) <= 5 && assert.ok(found.has(i), `sót ${i}`));
    assert.ok(found.size < pts.length);
  }
});
await test('nightSim: di chuyển, trượt quanh thân cây, giữ trong đấu trường, kẹp dt', () => {
  const s = fight(rich(1));
  const input = { ...night.idleInput(), mz: -1 };
  run(s, 3, input);
  assert.ok(Math.hypot(s.hero.x, s.hero.z) >= night.TRUNK_RADIUS + night.HERO_RADIUS - 1e-6, 'xuyên thân cây');
  s.hero.x = 0.5;
  run(s, 2, input);
  assert.ok(s.hero.z < 0, 'phải trượt vòng qua được thân cây, không kẹt');
  run(s, 8, { ...night.idleInput(), mx: 1 });
  assert.ok(Math.hypot(s.hero.x, s.hero.z) <= night.ARENA_RADIUS + 1e-6);
  const t = s.time;
  night.stepNightCombat(s, 5, night.idleInput());
  assert.ok(s.time - t <= night.MAX_DT + 1e-9);
});
await test('nightSim: dash bất tử ~0.25s, hồi 2.2s', () => {
  const s = fight(rich(1));
  run(s, 0.02, { ...night.idleInput(), dash: true, mx: 1 });
  assert.ok(s.hero.dashTime > 0 && s.hero.dashTime <= night.DASH_TIME);
  assert.ok(s.hero.dashCooldown > 2);
  const e = only(s, 'boar', s.hero.x, s.hero.z - 3);
  e.state = 'charge';
  e.timer = 1;
  e.tx = s.hero.x;
  e.tz = s.hero.z + 3;
  e.x = s.hero.x;
  e.z = s.hero.z - 0.5;
  const hp = s.hero.hp;
  s.hero.dashTime = 0.25;
  s.hero.dashX = s.hero.dashZ = 0;
  run(s, 0.1);
  assert.equal(s.hero.hp, hp);
});
await test('nightSim: Dơi bay vượt Hàng Rào Gai, Sói bị rào giữ lại', () => {
  for (const [kind, passes] of [['bat', true], ['shadow_wolf', false]]) {
    const s = fight(withPlots([[7, 'thorn_fence', 3, 'a']]));
    only(s, kind, 0, -14);
    const before = s.castleHp;
    run(s, 14);
    assert.equal(s.castleHp < before, passes, `${kind} castle ${s.castleHp}`);
    if (!passes) assert.ok(s.structures[0].hp < s.structures[0].maxHp);
    else assert.equal(s.structures[0].hp, s.structures[0].maxHp);
  }
});
await test('nightSim: Heo Rừng gồng húc bị Tiếng Gầm Choáng ngắt', () => {
  const s = fight(rich(1));
  const e = only(s, 'boar', 0, -10);
  run(s, 0.1);
  assert.equal(e.state, 'windup');
  s.hero.x = 0;
  s.hero.z = -6;
  const castle = s.castleHp;
  assert.ok(night.castRoar(s));
  assert.equal(e.state, 'walk');
  assert.ok(e.stun > 2);
  run(s, 2);
  assert.equal(s.castleHp, castle);
  assert.ok(s.hero.roarCooldown > 0);
});
await test('nightSim: Pháo Đài Thiết Giáp chặn đứng đà húc', () => {
  const s = fight(withPlots([[7, 'bear_barracks', 3, 'a']]));
  const e = only(s, 'boar', 0, -13);
  const g = s.guards[0];
  e.state = 'charge';
  e.timer = 1.8;
  e.tx = g.x;
  e.tz = 0;
  e.x = g.x;
  e.z = g.z - 2;
  run(s, 0.4);
  assert.equal(e.state, 'walk');
  assert.ok(e.stun > 0);
  assert.equal(s.castleHp, s.castleMax);
});
await test('nightSim: Chồn Khói tàng hình, bị Đài Đuốc rọi lộ, hạ thì rơi lại đủ vàng', () => {
  const dark = fight(rich(6));
  const hidden = only(dark, 'smoke_marten', 0, -11);
  hidden.state = 'walk';
  run(dark, 0.05);
  assert.equal(hidden.revealed, false);
  const s = fight(withPlots([[7, 'owl_tower', 3, 'a']], 6));
  const e = only(s, 'smoke_marten', 0, -11);
  run(s, 0.05);
  assert.equal(e.revealed, true);
  const t = fight(withPlots([[0, 'berry_garden']], 6));
  const thief = only(t, 'smoke_marten', 5.2, 4.4, 'east');
  t.gold = 100;
  run(t, 0.1);
  assert.equal(thief.state, 'flee');
  assert.equal(t.gold, 75);
  night.castRain(t, 0, 0);
  thief.revealed = true;
  thief.hp = 1;
  t.rains[0].x = thief.x;
  t.rains[0].z = thief.z;
  run(t, 0.4);
  assert.equal(thief.alive, false);
  assert.ok(t.gold >= 100, `vàng ${t.gold}`);
});
await test('nightSim: Rào Gai Độc phản sát thương, Luống Dược Thảo hồi máu, Vũng Nhựa làm chậm', () => {
  const s = fight(withPlots([[7, 'thorn_fence', 3, 'b']]));
  const e = only(s, 'shadow_wolf', 2.6, -8.6);
  e.hp = 500;
  run(s, 4);
  assert.ok(e.hp < 480, `hp ${e.hp}`);
  const h = fight(withPlots([[0, 'berry_garden', 3, 'b']]));
  only(h, 'shadow_wolf', 0, -15);
  h.hero.x = 3;
  h.hero.z = 6;
  h.hero.hp = 100;
  run(h, 3, night.idleInput(), (state) => (state.enemies[0].root = 1));
  assert.ok(h.hero.hp > 130, `hp ${h.hero.hp}`);
  const r = fight(withPlots([[3, 'lumber_mill', 3, 'b']]));
  const pool = r.structures[0];
  const w = only(r, 'shadow_wolf', pool.zoneX, pool.zoneZ);
  run(r, 0.5);
  assert.ok(w.hp < w.maxHp);
});
await test('nightSim: tướng gục thì hồi sức 8s, không thua khi Cây Sồi còn máu', () => {
  const s = fight(rich(1));
  const e = only(s, 'shadow_wolf', 0, -15);
  s.hero.hp = 1;
  e.x = s.hero.x;
  e.z = s.hero.z + 1;
  run(s, 1.5, night.idleInput(), () => (e.hp = e.maxHp));
  assert.ok(s.hero.down > 6 && s.hero.down <= night.DOWN_TIME);
  assert.equal(s.result, 'running');
  e.root = 99;
  e.x = 0;
  e.z = -15;
  run(s, 8.5, night.idleInput(), () => (e.root = 1));
  assert.equal(s.hero.down, 0);
  assert.equal(s.hero.hp, s.hero.maxHp);
});
await test('nightSim: Vá nhanh tốn Quả Mọng, hồi Cây Sồi, có hồi chiêu', () => {
  const s = fight(rich(1));
  s.gold = 40;
  s.castleHp = 100;
  assert.ok(night.quickRepair(s));
  assert.ok(s.castleHp > 100 && s.gold === 25);
  assert.equal(night.quickRepair(s), false);
});
await test('nightSim: Màn 1 đội hình cơ bản thắng thật (tướng đứng yên), không phòng thủ thì thua', () => {
  const basic = [[7, 'thorn_fence'], [3, 'owl_tower'], [0, 'berry_garden']].reduce((s, [p, id]) => ok(sim.buildOnPlot(s, p, id)), sim.createBattle(1));
  for (let seed = 1; seed <= 5; seed++) {
    const win = fight(basic, seed);
    run(win, 200);
    assert.equal(win.result, 'won', `seed ${seed}`);
    assert.ok(win.castleHp > 0);
    const lose = fight(sim.createBattle(1), seed);
    run(lose, 200);
    assert.equal(lose.result, 'lost', `seed ${seed}`);
    assert.ok(night.remainingEnemies(lose) > 0);
  }
});
await test('nightSim: Boss Nanh Sắt Màn 5 xuất hiện đêm cuối, gầm khi gồng thì hở điểm yếu', () => {
  const b = demoBattle(5, catalog.LEVELS[4].nights);
  const s = fight(b);
  assert.equal(s.boss.kind, 'iron_fang');
  const boss = only(s, 'iron_fang', 0, -10);
  s.boss = boss;
  run(s, 0.1);
  assert.ok(boss.state === 'windup' || boss.state === 'stomp');
  s.hero.x = 0;
  s.hero.z = -6;
  night.castRoar(s);
  assert.ok(boss.exposed > 0);
  assert.equal(boss.state, 'walk');
  const bot = fight(b);
  run(bot, 200, night.idleInput(), (state, input) => {
    const h = state.hero;
    let best = null;
    let d = Infinity;
    for (const e of state.enemies) if (e.alive && e.revealed && Math.hypot(e.x - h.x, e.z - h.z) < d) [best, d] = [e, Math.hypot(e.x - h.x, e.z - h.z)];
    input.mx = best && d > 1.6 ? (best.x - h.x) / d : 0;
    input.mz = best && d > 1.6 ? (best.z - h.z) / d : 0;
    input.roar = best?.state === 'windup' && d < 5.5;
    input.rain = state.enemies.filter((e) => e.alive).length >= 4;
  });
  assert.equal(bot.result, 'won');
});
await test('nightSim: đợt quái scale đủ 30 màn, mọi đêm đều kết thúc', () => {
  for (let no = 1; no <= 30; no++) {
    const level = catalog.LEVELS[no - 1];
    const s = fight(demoBattle(no, level.nights));
    assert.ok(s.enemies.length > 0 && s.enemies.every((e) => e.maxHp > 0));
    run(s, 300);
    assert.notEqual(s.result, 'running', `màn ${no} kẹt`);
  }
});
await test('đêm → bình minh: thưởng bảo toàn, công trình đổ không sản xuất, sửa rẻ', () => {
  const b = sim.beginNight(ready(withPlots([[0, 'berry_garden'], [6, 'lumber_mill']])));
  assert.equal(b.phase, 'night');
  const hp = [0, null, null, null, null, null, b.plots[6].maxHp, null];
  const next = sim.resolveNight(b, { plotHp: hp, gold: 50, castleRatio: 0.9 });
  assert.equal(next.phase, 'dawn');
  assert.equal(next.nightNumber, 2);
  assert.equal(next.gold, 50 + sim.STIPEND.gold + sim.PRESERVE_BONUS + b.courageBonusGold);
  assert.equal(next.plots[0].hp, 0);
  const day = sim.startDay(next);
  assert.equal(sim.upgradePlot(day, 0).error, 'ruined');
  assert.ok(sim.repairCost(day, 0) <= 10);
  assert.ok(ok(sim.repairPlot(day, 0)).plots[0].hp > 0);
});
await test('thắng màn: lưu sao, Vương Miện, Hạt Sáng, mở màn kế; chơi lại chỉ nhận phần tăng thêm', () => {
  const first = storage.applyVictory(storage.defaultSave(), 1, 2);
  assert.deepEqual([first.save.unlockedLevel, first.save.levelStars['1'], first.save.seeds, first.save.crowns], [2, 2, 5, 120 + 42 + 40]);
  const again = storage.applyVictory(first.save, 1, 1);
  assert.deepEqual([again.reward.crowns, again.reward.seeds, again.save.levelStars['1']], [0, 0, 2]);
  const better = storage.applyVictory(first.save, 1, 3);
  assert.deepEqual([better.reward.crowns, better.reward.seeds], [20, 1]);
  assert.equal(storage.applyVictory({ ...storage.defaultSave(), unlockedLevel: 30 }, 30, 3).save.unlockedLevel, 30);
  assert.deepEqual(storage.migrate({ levelStars: { 1: 3, 99: 2, a: 1 } }).levelStars, { 1: 3 });
  for (const q of ['?night=1', '?level=5']) assert.equal(storage.writeSave(first.save, q, memory()), false, q);
});
await test('thử lại đêm: giữ nguyên bố trí, trận mới từ cùng thế trận', () => {
  const snapshot = ready(withPlots([[7, 'thorn_fence'], [3, 'owl_tower']]));
  const a = night.createNight(sim.startNightCombat(snapshot), snapshot.gold, 1);
  a.structures.forEach((t) => (t.hp = 0));
  a.castleHp = 0;
  const b = night.createNight(sim.startNightCombat(snapshot), snapshot.gold, 2);
  assert.deepEqual(b.structures.map((t) => [t.plot, t.id, t.hp]), snapshot.plots.flatMap((p, i) => (p ? [[i, p.id, p.maxHp]] : [])));
  assert.equal(b.castleHp, b.castleMax);
  assert.equal(sim.reopenDay(snapshot).phase, 'day');
});

/* ---------- Prompt 4 ---------- */
const heroes = await load('/src/game/heroes.ts');
const levels = await load('/src/game/levels.ts');
const bosses = await load('/src/game/bosses.ts');
const runes = await load('/src/game/runes.ts');
const modes = await load('/src/game/modes.ts');
const story = await load('/src/game/story.ts');
const botModule = await load('/scripts/bot.mjs');
const { playLevel } = botModule;

const as = (hero, b = rich(1), seed = 1) => night.createNight(sim.startNightCombat(ready(b), hero), b.gold, seed);
const press = (s, key) => run(s, 0.02, { ...night.idleInput(), [key]: true });

await test('levels: 30 màn đủ dữ liệu, kinh tế đầu màn khả thi, 1→4 hướng, loài mới đúng chương', () => {
  assert.equal(levels.LEVELS.length, 30);
  for (const l of levels.LEVELS) {
    assert.ok(l.caves.length >= 1 && l.enemies.length >= 3 && l.nights >= 3, l.id);
    for (const v of [l.startGold, l.startWood, l.nights]) assert.ok(Number.isFinite(v) && v > 0, l.id);
    let s = sim.createBattle(levels.levelOrdinal(l));
    for (const [plot, id] of [[0, 'berry_garden'], [7, 'owl_tower'], [6, 'thorn_fence']]) s = ok(sim.buildOnPlot(s, plot, id));
  }
  assert.equal(levels.LEVELS[29].caves.length, 4);
  assert.ok(levels.LEVELS.every((l, i) => !i || l.startGold >= levels.LEVELS[i - 1].startGold), 'kinh tế không tụt');
  const firstChapter = (id) => levels.CHAPTERS.find((c) => c.levels[0].enemies.includes(id)).number;
  assert.deepEqual([firstChapter('smoke_marten'), firstChapter('ash_stag')], [2, 4]);
  assert.ok(sim.waveFor(levels.LEVELS[5], 1).groups.some((g) => g.enemy === 'smoke_marten'), 'Chồn ra ngay đêm đầu Ch.2');
});
await test('levels: người chơi đúng ngân sách thắng được đầu mỗi chương và mọi Boss Ch.1–4', () => {
  for (const no of [1, 5, 6, 10, 11, 15, 16, 20, 21, 26]) {
    const r = playLevel(sim, night, no);
    assert.ok(r.won, `màn ${no} thua ở đêm ${r.night}`);
  }
});
await test('levels: thời tiết — mưa làm chậm, gió thu hẹp đuốc, tuyết làm tháp ngoài bắn chậm, nhật thực có Sói Tro', () => {
  const dry = fight(rich(1));
  const wet = fight(rich(6));
  for (const s of [dry, wet]) {
    only(s, 'shadow_wolf', 0, -15);
    run(s, 1, { ...night.idleInput(), mx: 1 });
  }
  assert.ok(wet.hero.x < dry.hero.x, 'mưa phải chậm hơn');
  const autumn = fight(rich(11));
  const marten = only(autumn, 'smoke_marten', 0, -4.2);
  marten.root = 99;
  autumn.hero.x = 12;
  run(autumn, 0.05);
  assert.equal(marten.revealed, true);
  run(autumn, 16, night.idleInput(), (s) => {
    s.enemies[0].root = 9;
    s.enemies[0].x = 0;
    s.enemies[0].z = -4.2;
  });
  assert.ok(autumn.gust > 0, 'có đợt gió');
  const snow = fight(withPlots([[7, 'owl_tower']], 21));
  only(snow, 'boar', 0, -11).root = 99;
  snow.enemies[0].hp = snow.enemies[0].maxHp = 1e6;
  run(snow, 1.2, night.idleInput(), (s) => (s.enemies[0].root = 1));
  assert.ok(snow.structures[0].cooldown > 0.5, `tháp ngoài vùng đuốc: ${snow.structures[0].cooldown}`);
  assert.equal(fight(rich(26)).guards.filter((g) => g.ally).length, 2);
});

await test('heroes: đủ 4 tướng, chỉ số riêng, khóa theo màn đã qua', () => {
  assert.equal(heroes.HEROES.length, 4);
  assert.equal(heroes.heroDef('tram_son').hp, heroes.heroDef('xich_vi').hp * 2);
  assert.ok(heroes.heroDef('mien_lac').speed > heroes.heroDef('xich_vi').speed);
  assert.ok(!heroes.heroUnlocked('tram_son', 10) && heroes.heroUnlocked('tram_son', 11));
  assert.ok(!heroes.heroUnlocked('mien_lac', 15) && heroes.heroUnlocked('mien_lac', 16));
  assert.ok(!heroes.heroUnlocked('ngan_da', 25) && heroes.heroUnlocked('ngan_da', 26));
  for (const h of heroes.HEROES) assert.equal(as(h.id).hero.maxHp, h.hp);
});
await test('heroes: Xích Vĩ gầm ngắt chiêu; Ngân Dạ bay qua rào, bắn xa và soi điểm yếu', () => {
  const s = as('xich_vi');
  const boar = only(s, 'boar', 0, -10);
  boar.state = 'windup';
  boar.timer = 1;
  s.hero.x = 0;
  s.hero.z = -7;
  assert.ok(night.castRoar(s));
  assert.equal(boar.state, 'walk');
  const block = withPlots([[7, 'thorn_fence', 3, 'a']]);
  const fox = as('xich_vi', block);
  const owl = as('ngan_da', block);
  const fence = owl.structures[0];
  for (const n of [fox, owl]) {
    only(n, 'shadow_wolf', 0, 15).root = 99;
    n.hero.x = fence.x;
    n.hero.z = fence.z;
    night.collideHero(n);
  }
  assert.ok(Math.hypot(fox.hero.x - fence.x, fox.hero.z - fence.z) > 1);
  assert.ok(Math.hypot(owl.hero.x - fence.x, owl.hero.z - fence.z) < 1e-6, 'Cú phải bay qua rào');
  const far = as('ngan_da');
  const wolf = only(far, 'shadow_wolf', 0, -9);
  wolf.hp = wolf.maxHp = 999;
  far.hero.x = 0;
  far.hero.z = -4;
  run(far, 0.5, night.idleInput(), () => (wolf.root = 1));
  assert.ok(wolf.hp < 999 && wolf.exposed > 0, 'bắn xa và soi điểm yếu');
});
await test('heroes: Trầm Sơn chặn đứng Heo Rừng, Địa Chấn choáng và hồi lính, Thành Lũy giảm đòn', () => {
  const s = as('tram_son', withPlots([[7, 'bear_barracks']]));
  const boar = only(s, 'boar', 0, -12);
  Object.assign(boar, { state: 'charge', timer: 1.8, tx: 0, tz: 0 });
  s.guards.forEach((g) => (g.x = 14));
  s.hero.x = 0;
  s.hero.z = -10;
  run(s, 0.3);
  assert.equal(boar.state, 'walk');
  assert.ok(boar.stun > 1);
  assert.equal(s.castleHp, s.castleMax);
  s.guards[0].hp = 5;
  boar.x = 0;
  boar.z = -9;
  assert.ok(night.castRoar(s));
  assert.ok(s.guards[0].hp > 5 && s.hero.armor > 0);
  assert.ok(night.castRain(s) && s.bastion > 0);
});
await test('heroes: Miên Lạc rớt thêm Quả Mọng, đặt 1 bẫy giữa đêm, quả nổ và vá công trình', () => {
  const loot = (hero) => {
    const s = as(hero);
    const e = only(s, 'shadow_wolf', 0, -9);
    e.hp = 1;
    s.hero.x = 0;
    s.hero.z = -8;
    run(s, 0.1);
    return s.loot;
  };
  assert.equal(loot('mien_lac'), loot('xich_vi') + 1);
  const s = as('mien_lac');
  const wolf = only(s, 'shadow_wolf', 0, -9);
  wolf.hp = wolf.maxHp = 500;
  s.hero.x = 0;
  s.hero.z = -8;
  press(s, 'trap');
  assert.ok(wolf.root > 2 && s.hero.traps === 0);
  assert.equal(night.placeTrap(s), false);
  const gold = s.gold;
  assert.ok(night.castRoar(s));
  run(s, 1.2, night.idleInput(), () => (wolf.root = 1));
  assert.ok(s.gold > gold, 'quả nổ rớt vàng');
  const h = as('mien_lac', withPlots([[7, 'thorn_fence']]));
  h.structures[0].hp = 50;
  assert.ok(night.castRain(h));
  assert.ok(h.structures[0].hp > 50);
});

/** thả Boss của chương vào sân trong một trận dựng từ màn Boss */
const bossFight = (chapter, list = [], hero = 'xich_vi') => {
  const s = as(hero, withPlots(list, chapter * 5, catalog.LEVELS[chapter * 5 - 1].nights));
  const b = s.boss;
  Object.assign(b, { alive: true, spawnAt: -1, x: 0, z: -11, dir: 'north', special: 0 });
  s.enemies = [{ ...b, id: 0 }];
  s.boss = s.enemies[0];
  s.hero.x = 12;
  s.hero.z = 9;
  return [s, s.boss];
};
await test('bosses: đủ 6 Boss khác nhau, đúng chương, có AI riêng', () => {
  const kinds = [1, 2, 3, 4, 5, 6].map((c) => bossFight(c)[1].kind);
  assert.deepEqual(kinds, ['iron_fang', 'night_dancer', 'smoke_monkey', 'frost_stag', 'black_crow', 'eclipse_beast']);
  assert.equal(new Set(Object.values(bosses.BOSS_STATS).map((b) => b.hp)).size, 6);
});
await test('bosses: Vũ Đêm gọi dơi con rồi thả sương giảm tầm rọi, mưa tên xua sương', () => {
  const [s, b] = bossFight(2, [[3, 'owl_tower']]);
  run(s, 0.1);
  assert.equal(s.enemies.filter((e) => e.kind === 'bat' && e.alive).length, bosses.DANCER.bats);
  const range = night.towerRange(s, s.structures[0]);
  b.special = 0;
  run(s, 0.1);
  assert.ok(s.mist > 4);
  assert.ok(night.towerRange(s, s.structures[0]) < range);
  s.hero.rainCooldown = 0;
  night.castRain(s);
  assert.equal(s.mist, 0);
});
await test('bosses: Hầu Khói cướp vàng rồi nhảy sang cửa đối diện; ngắt chiêu thì rơi lại vàng', () => {
  const setup = () => {
    const [s, b] = bossFight(3, [[0, 'berry_garden']]);
    const g = s.structures[0];
    Object.assign(b, { x: g.x + 1.6, z: g.z, dir: 'east' });
    s.gold = 100;
    run(s, 0.1);
    return [s, b];
  };
  const [s, b] = setup();
  assert.deepEqual([b.state, s.gold, b.stolen], ['blink', 60, 40]);
  run(s, bosses.MONKEY.leap + 0.1);
  assert.deepEqual([b.dir, b.state, b.stolen], ['west', 'walk', 40]);
  const [t, c] = setup();
  t.hero.x = c.x + 1;
  t.hero.z = c.z;
  night.castRoar(t);
  assert.deepEqual([c.state, t.gold, c.stolen], ['walk', 100, 0]);
});
await test('bosses: Lộc Băng đóng băng 2 tháp 4s nếu không lao tới ngắt', () => {
  const towers = [[0, 'owl_tower'], [3, 'owl_tower']];
  const [s, b] = bossFight(4, towers);
  run(s, 0.1);
  assert.equal(b.state, 'freeze');
  run(s, bosses.STAG.windup + 0.1);
  assert.equal(s.structures.filter((t) => t.frozen > 3.5).length, 2);
  const [t, c] = bossFight(4, towers);
  run(t, 0.1);
  t.hero.x = c.x - 2;
  t.hero.z = c.z;
  run(t, 0.3, { ...night.idleInput(), dash: true, mx: 1 });
  assert.equal(c.state, 'walk');
  run(t, 2.5);
  assert.ok(t.structures.every((x) => x.frozen === 0));
});
await test('bosses: Hắc Nha đổi làn, tạo 2 phân thân, đánh trúng thân thật thì phá kén', () => {
  const [s, b] = bossFight(5);
  run(s, 0.1);
  assert.notEqual(b.dir, 'north');
  const shades = s.enemies.filter((e) => e.kind === 'crow_shade' && e.alive);
  assert.equal(shades.length, 2);
  assert.ok(b.cocoon > 0 && shades.every((e) => e.cocoon === 0));
  s.hero.x = b.x * 0.9;
  s.hero.z = b.z * 0.9;
  run(s, 14, night.idleInput(), (state) => {
    b.root = 1;
    b.special = 9;
    state.hero.down = 0;
    state.hero.hp = state.hero.maxHp;
    state.hero.x = b.x + 1.8;
    state.hero.z = b.z;
  });
  assert.equal(b.cocoon, 0);
  assert.ok(s.enemies.every((e) => e.kind !== 'crow_shade' || !e.alive));
});
await test('bosses: Dạ Thực 3 giai đoạn — gọi quái, khóa góc sân, thu lõi; gục thì 5 tia sáng và thắng', () => {
  const [s, b] = bossFight(6, [[0, 'owl_tower']]);
  run(s, 0.1);
  assert.equal(s.bossPhase, 1);
  assert.ok(s.enemies.some((e) => e.kind === 'bat' && e.alive));
  b.hp = b.maxHp * 0.5;
  b.special = 0;
  run(s, 0.1);
  b.special = 0;
  run(s, 0.1);
  assert.equal(s.bossPhase, 2);
  assert.ok(s.lock);
  assert.ok(s.enemies.some((e) => e.kind === 'boar' && e.alive));
  run(s, bosses.ECLIPSE.lockWindup + 0.1);
  assert.ok(night.isDisabled(s, s.structures[0]), 'góc bị khóa đúng góc có công trình');
  b.hp = b.maxHp * 0.2;
  run(s, 0.2);
  assert.equal(s.bossPhase, 3);
  run(s, 8, night.idleInput(), (state) => (state.castleHp = state.castleMax));
  assert.ok(Math.hypot(b.x, b.z) < 8, 'lõi thu về trung tâm');
  b.hp = 1;
  s.hero.x = b.x + 2;
  s.hero.z = b.z;
  const events = run(s, 3, night.idleInput(), (state) => (state.hero.down = 0));
  assert.ok(events.some((e) => e.type === 'shards'));
  assert.equal(s.result, 'won');
});
await test('bosses: cả 6 Boss đều hạ được bằng đội hình mẫu', () => {
  for (let c = 1; c <= 6; c++) {
    const s = fight(demoBattle(c * 5, catalog.LEVELS[c * 5 - 1].nights));
    const { bot } = botModule;
    run(s, 300, night.idleInput(), bot);
    assert.equal(s.result, 'won', `Boss chương ${c}`);
  }
});

await test('runes: 12 thẻ 3 nhóm, chọn 1/3 đúng seed, không vượt max', () => {
  assert.equal(runes.RUNES.length, 12);
  assert.equal(new Set(runes.RUNES.map((r) => r.group)).size, 3);
  assert.deepEqual(runes.offerRunes(7, []), runes.offerRunes(7, []));
  assert.equal(new Set(runes.offerRunes(7, [])).size, 3);
  let owned = [];
  for (let i = 0; i < 40; i++) owned = owned.concat(runes.offerRunes(i, owned).slice(0, 1));
  for (const r of runes.RUNES) assert.ok(runes.stacksOf(owned, r.id) <= r.max, r.id);
  assert.deepEqual(runes.offerRunes(1, owned), []);
});
await test('runes: áp thật vào daySim và nightSim, chọn xong giữ tới hết màn', () => {
  const base = ok(sim.buildOnPlot(rich(1), 0, 'berry_garden'));
  const gold = (s) => sim.harvestPreview(s).find((e) => e.plot === 0).amount;
  assert.equal(gold({ ...base, runes: ['twin_berry'] }), Math.round(25 * 1.3));
  assert.ok(sim.courageRate({ ...base, runes: ['courage_pouch'] }) > sim.courageRate(base));
  const dawn = sim.resolveNight(sim.beginNight(ready(base)), { plotHp: [120], gold: 10, castleRatio: 1 });
  assert.equal(dawn.runeOffer.length, 3);
  const picked = sim.chooseRune(dawn, dawn.runeOffer[1]);
  assert.deepEqual([picked.runes, picked.runeOffer], [[dawn.runeOffer[1]], null]);
  assert.equal(sim.chooseRune(dawn, 'khong_co').runes.length, 0);
  const b = { ...withPlots([[7, 'thorn_fence']]), runes: ['oak_shield', 'blaze_dash'] };
  const s = fight(b);
  assert.ok(s.mods.structureDamage < 1 && s.mods.dashCooldown < 1);
  run(s, 0.02, { ...night.idleInput(), dash: true });
  assert.ok(s.hero.dashCooldown < night.DASH_COOLDOWN * 0.8);
});

await test('modes: ISO week và luật tuần xoay tự động', () => {
  assert.deepEqual(modes.isoWeek(new Date(2027, 0, 1)), { year: 2026, week: 53 });
  assert.deepEqual(modes.isoWeek(new Date(2027, 0, 4)), { year: 2027, week: 1 });
  assert.equal(modes.weekRule(new Date(2027, 0, 4)), modes.weekRule(new Date(2027, 0, 10)));
  assert.equal(new Set([0, 1, 2, 3].map((i) => modes.weekRule(new Date(2027, 1, 1 + i * 7)))).size, 4);
});
await test('modes: Đêm Vĩnh Hằng không giới hạn đêm, sóng tăng, Trùm theo chu kỳ', () => {
  const s = sim.createEndless(3, new Date(2027, 0, 4));
  assert.equal(s.totalNights, Infinity);
  assert.ok(sim.waveOf(s, 20).threatPower > sim.waveOf(s, 2).threatPower);
  const every = modes.bossNightEvery(s.run.rule);
  assert.ok(sim.waveOf(s, every).boss && !sim.waveOf(s, every + 1).boss);
  assert.equal(modes.bossNightEvery('blood_moon'), 3);
  const dawn = sim.resolveNight(sim.beginNight(ready({ ...s, nightNumber: 40 })), { plotHp: [], gold: 0, castleRatio: 1 });
  assert.equal(dawn.nightNumber, 41);
});
await test('modes: Săn Boss Trăng Máu seed theo ngày, 90 giây, đội hình dựng sẵn thắng được', () => {
  assert.deepEqual(modes.dailyChallenge('2027-01-02'), modes.dailyChallenge('2027-01-02'));
  const days = Array.from({ length: 40 }, (_, i) => modes.dailyChallenge(modes.dateKey(new Date(2027, 0, 1 + i))));
  assert.equal(new Set(days.map((d) => d.boss)).size, 6);
  assert.ok(days.every((d) => new Set(d.mods).size === 3));
  const { bot } = botModule;
  let won = 0;
  for (let i = 0; i < 8; i++) {
    const b = sim.createDaily(days[i].date);
    assert.ok(b.plots.filter(Boolean).length >= 5);
    const s = fight(b);
    assert.equal(s.timeLimit, modes.DAILY_SECONDS);
    run(s, 100, night.idleInput(), bot);
    assert.notEqual(s.result, 'running');
    assert.ok(s.time <= modes.DAILY_SECONDS + 0.1);
    if (s.result === 'won') won++;
  }
  assert.ok(won >= 6, `${won}/8`);
  const late = fight(sim.createDaily(days[0].date));
  late.time = modes.DAILY_SECONDS;
  run(late, 0.02);
  assert.equal(late.result, 'lost');
});

await test('story: 12 đoạn mở/kết, khung 2–3, chữ đủ khung ở 12 ngôn ngữ, khóa theo tiến độ', async () => {
  assert.equal(story.STORY_IDS.length, 12);
  for (const l of WANT) {
    const m = (await load(`/src/i18n/locales/${l}.ts`)).default;
    for (const id of story.STORY_IDS) {
      const n = story.STORIES[id].length;
      assert.ok(n >= 2 && n <= 3, id);
      if (id !== 'c1_in') assert.equal(m.season.stories[id].length, n, `${l}:${id}`);
    }
    assert.equal(Object.keys(m.season.runes).length, 12);
  }
  assert.ok(story.storyUnlocked('c2_in', 6, []) && !story.storyUnlocked('c2_in', 5, []));
  assert.ok(story.storyUnlocked('c2_out', 11, [1, 2]) && !story.storyUnlocked('c2_out', 10, [1]));
});
await test('storage: migration từ save Prompt 1–3, mở tướng/mảnh/Boss, thưởng ngày một lần, URL mới chỉ đọc', () => {
  const old = storage.migrate({ version: 1, unlockedLevel: 16, levelStars: { 5: 3, 10: 2, 15: 1 }, selectedHero: 'mien_lac', seenStoryChapters: [1] });
  assert.deepEqual(old.unlockedHeroes.sort(), ['mien_lac', 'tram_son', 'xich_vi']);
  assert.deepEqual(old.discoveredShards, ['dawn', 'noon']);
  assert.deepEqual(old.defeatedBosses, ['iron_fang', 'night_dancer', 'smoke_monkey']);
  assert.deepEqual(old.chapterStars, { 1: 3, 2: 2, 3: 1 });
  assert.deepEqual([old.selectedHero, old.seenStoryIds, old.bestEndlessNight, old.dailyBestScore], ['mien_lac', ['c1_in'], 0, 0]);
  assert.equal(storage.migrate({ selectedHero: 'ngan_da' }).selectedHero, 'xich_vi');
  assert.equal(storage.migrate({ unlockedLevel: 30, levelStars: { 30: 2 } }).discoveredShards.length, 5);
  assert.deepEqual(storage.applyVictory(storage.migrate({ unlockedLevel: 10 }), 10, 2).save.unlockedHeroes.sort(), ['tram_son', 'xich_vi']);
  const day = '2027-01-02';
  const first = storage.claimDaily(storage.defaultSave(), day, 500, day);
  assert.equal(first.reward.crowns, modes.DAILY_REWARD.crowns);
  const again = storage.claimDaily(first.save, day, 900, day);
  assert.deepEqual([again.reward.crowns, again.save.dailyBestScore], [0, 900]);
  assert.equal(storage.recordEndless(storage.recordEndless(first.save, 7), 3).bestEndlessNight, 7);
  assert.deepEqual(storage.migrate(JSON.parse(JSON.stringify(again.save))), again.save);
  for (const q of ['?hero=tram_son', '?boss=2', '?mode=endless', '?mode=daily', '?runes=1', '?story=4']) assert.equal(storage.writeSave(first.save, q, memory()), false, q);
});

/* ---------- Prompt 5 ---------- */
const oakTree = await load('/src/game/oakTree.ts');
const quality = await load('/src/game/quality.ts');
const maxed = () => Object.fromEntries(oakTree.OAK_IDS.map((id) => [id, 5]));

await test('shards: thắp đúng theo Ch.1, 2, 4, 5, 6; Ch.3 không có mảnh mới', () => {
  assert.deepEqual(catalog.SHARDS.map((s) => s.chapter), [1, 2, 4, 5, 6]);
  const lit = (chapter) => storage.migrate({ unlockedLevel: Math.min(30, chapter * 5 + 1), ...(chapter === 6 ? { levelStars: { 30: 1 } } : {}) }).discoveredShards.length;
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map(lit), [0, 1, 2, 2, 3, 4, 5]);
  const at = (no) => storage.applyVictory(storage.migrate({ unlockedLevel: no }), no, 2).save.discoveredShards;
  assert.equal(at(15).length, 2, 'qua Màn 15 vẫn 2/5');
  assert.equal(at(20).length, 3);
  // save cũ (mảnh gắn với Ch.3) được sửa lại
  assert.deepEqual(storage.migrate({ version: 2, unlockedLevel: 16, discoveredShards: ['dawn', 'noon', 'dusk'] }).discoveredShards, ['dawn', 'noon']);
});

await test('oakTree: nâng Lv.0→5, trừ đúng tiền, đặt lại hoàn 100%', () => {
  let w = { crowns: 5000, seeds: 200, oakUpgrades: oakTree.noOak() };
  for (const node of oakTree.OAK_NODES) {
    for (let level = 0; level < 5; level++) {
      const before = w[node.currency];
      const cost = oakTree.oakCost(w.oakUpgrades, node.id);
      w = oakTree.buyOak(w, node.id);
      assert.equal(w.oakUpgrades[node.id], level + 1);
      assert.equal(w[node.currency], before - cost);
    }
    assert.equal(oakTree.oakCost(w.oakUpgrades, node.id), null);
    assert.equal(oakTree.buyOak(w, node.id), w, 'quá Lv.5 không trừ tiền');
  }
  assert.deepEqual([w.crowns, w.seeds], [5000 - 3 * 830, 200 - 3 * 26]);
  const back = oakTree.resetOak(w);
  assert.deepEqual([back.crowns, back.seeds, back.oakUpgrades], [5000, 200, oakTree.noOak()]);
  const poor = { crowns: 59, seeds: 1, oakUpgrades: oakTree.noOak() };
  assert.ok(!oakTree.anyOakAffordable(poor) && oakTree.buyOak(poor, 'roots') === poor);
});

await test('oakTree: chỉ số áp thật vào daySim và nightSim', () => {
  const oak = oakTree.oakMods(maxed());
  const build = (o) => {
    let s = { ...sim.createBattle(1, 1, o), gold: 999, wood: 999 };
    for (const [plot, id] of [[0, 'berry_garden'], [1, 'lumber_mill'], [6, 'thorn_fence'], [7, 'owl_tower']]) s = ok(sim.buildOnPlot(s, plot, id));
    return s;
  };
  const base = build();
  const up = build(oak);
  const yieldOf = (s, plot) => sim.harvestPreview(s).find((e) => e.plot === plot).amount;
  for (const plot of [0, 1]) assert.ok(Math.abs(yieldOf(up, plot) - yieldOf(base, plot) * 1.25) <= 1, `sản lượng bãi ${plot}`);
  assert.equal(up.plots[6].maxHp, Math.round(base.plots[6].maxHp * 1.4));
  assert.equal(up.plots[7].maxHp, base.plots[7].maxHp);
  const fightOf = (s) => night.createNight(sim.startNightCombat(sim.finishDusk(sim.callNightEarly(s)), 'xich_vi'), 100, 1);
  const a = fightOf(base);
  const b = fightOf(up);
  assert.equal(b.castleMax, Math.round(a.castleMax * 1.4));
  assert.equal(b.hero.maxHp, Math.round(a.hero.maxHp * 1.3));
  assert.ok(Math.abs(b.hero.def.attack - a.hero.def.attack * 1.3) < 1e-9);
  assert.equal(b.mods.towerDamage, a.mods.towerDamage * 1.25);
  assert.equal(b.towerRate, 1.25);
  assert.equal(b.mods.rage, a.mods.rage * 1.3);
  assert.equal(b.mods.light, a.mods.light * 1.3);
  for (const hero of ['tram_son', 'mien_lac', 'ngan_da']) assert.ok(night.createNight(sim.startNightCombat(sim.finishDusk(sim.callNightEarly(up)), hero), 0, 1).hero.maxHp > heroes.heroDef(hero).hp);
});

await test('oakTree: Cổ Ngữ Hiếm — thẻ hiếm ra nhiều hơn, đổi lại 3 thẻ một lần từ Lv.3', () => {
  const count = (rare) => {
    let n = 0;
    for (let seed = 1; seed <= 600; seed++) n += runes.offerRunes(seed, [], rare).filter((id) => runes.runeDef(id).rare).length;
    return n;
  };
  assert.ok(count(5) > count(0) * 1.3, `${count(0)} → ${count(5)}`);
  assert.equal(sim.createBattle(1, 1, oakTree.oakMods({ ...oakTree.noOak(), lore: 2 })).rerolls, 0);
  const s = { ...sim.createBattle(1, 2, oakTree.oakMods({ ...oakTree.noOak(), lore: 3 })), phase: 'dawn', runeOffer: runes.offerRunes(98, []) };
  const r = sim.rerollRunes(s);
  assert.equal(r.rerolls, 0);
  assert.equal(r.runeOffer.length, 3);
  assert.notDeepEqual(r.runeOffer, s.runeOffer);
  assert.equal(sim.rerollRunes(r), r, 'hết lượt');
});

await test('balance: Màn 25 và 30 — Xích Vĩ với Đại Thụ nâng nhẹ thắng được, không khóa vào một tướng', () => {
  const light = oakTree.oakMods(Object.fromEntries(oakTree.OAK_IDS.map((id) => [id, 1])));
  for (const no of [25, 30]) {
    const wins = [1, 2, 3, 4, 5].filter((seed) => playLevel(sim, night, no, 'xich_vi', seed, light).won).length;
    assert.ok(wins >= 3, `Xích Vĩ màn ${no}: ${wins}/5`);
    for (const hero of ['tram_son', 'mien_lac']) assert.ok(playLevel(sim, night, no, hero).won, `${hero} màn ${no}`);
  }
});

await test('quality: Auto hạ mức khi chậm, trả lại khi mượt; khóa tay thì giữ', () => {
  const g = quality.createGovernor('auto');
  const feed = (fps, seconds, playing = true) => {
    for (let t = 0; t < seconds; t += 1 / fps) g.sample(1 / fps, playing);
  };
  assert.equal(g.tier, 'high');
  feed(30, 20, false);
  assert.equal(g.tier, 'high', 'ngoài trận không đo');
  feed(30, 2.5);
  assert.equal(g.tier, 'high', 'chưa đủ lâu');
  feed(30, 6);
  assert.equal(g.tier, 'medium');
  feed(30, 8);
  assert.equal(g.tier, 'low');
  feed(60, 30);
  assert.equal(g.tier, 'medium', 'chỉ hồi một mức');
  feed(60, 60);
  assert.equal(g.tier, 'medium');
  g.setMode('high');
  feed(20, 30);
  assert.equal(g.tier, 'high');
  const p = quality.PROFILES;
  assert.deepEqual([p.high.dpr, p.medium.dpr, p.low.dpr, p.high.shadow, p.medium.shadow, p.low.shadow], [2, 1.5, 1.25, 2048, 1024, 512]);
  assert.ok(p.low.particles > 0);
});

await test('storage: save Prompt 1–4.5 được nâng cấp an toàn', () => {
  const old = storage.migrate({ version: 2, crowns: 900, seeds: 30, unlockedLevel: 12, settings: { sound: false, haptics: true, reducedMotion: true } });
  assert.equal(old.version, storage.SAVE_VERSION);
  assert.deepEqual(old.oakUpgrades, oakTree.noOak());
  assert.deepEqual(old.settings, { sound: false, haptics: true, reducedMotion: true, musicVolume: 0.7, sfxVolume: 1, quality: 'auto', showFps: false });
  assert.deepEqual([old.crowns, old.seeds], [900, 30]);
  const bad = storage.migrate({ oakUpgrades: { roots: 99, bark: -2, bow: '3', zzz: 4 }, settings: { musicVolume: 7, sfxVolume: 'x', quality: 'ultra' } });
  assert.deepEqual(bad.oakUpgrades, { ...oakTree.noOak(), roots: 5 });
  assert.deepEqual([bad.settings.musicVolume, bad.settings.sfxVolume, bad.settings.quality], [1, 1, 'auto']);
  const kept = storage.migrate(JSON.parse(JSON.stringify({ ...old, oakUpgrades: { ...oakTree.noOak(), flame: 2 } })));
  assert.equal(kept.oakUpgrades.flame, 2);
});

await test('i18n: chỉ en + vi vào bundle đầu, 10 ngôn ngữ còn lại import() động', () => {
  const src = readFileSync(`${root}src/i18n/loader.ts`, 'utf8');
  assert.deepEqual([...src.matchAll(/^import \w+ from '\.\/locales\/([\w-]+)'/gm)].map((m) => m[1]).sort(), ['en', 'vi']);
  assert.deepEqual([...src.matchAll(/import\('\.\/locales\/([\w-]+)'\)/g)].map((m) => m[1]).sort(), WANT.filter((l) => l !== 'en' && l !== 'vi').sort());
  for (const l of WANT) for (const id of oakTree.OAK_IDS) assert.ok(messages[l][`oak.${id}.0`] && messages[l][`oak.${id}.1`], `${l} ${id}`);
});

/* ---------- Oakcrown V2: Trang Bị, Rương, AFK, Tân Thủ, Nhiệm Vụ ---------- */
const gear = await load('/src/game/gear.ts');
const gacha = await load('/src/game/gacha.ts');
const afk = await load('/src/game/afk.ts');
const login = await load('/src/game/loginRewards.ts');
const quests = await load('/src/game/quests.ts');
const rewards = await load('/src/game/rewards.ts');
const fresh = () => storage.defaultSave();
const NOW = new Date(2026, 5, 15, 12); // thứ Hai

await test('gear: 6 ô, 5 bậc, mỗi ô ≥ 2 mẫu, nội tại theo bậc', () => {
  assert.deepEqual([gear.SLOTS.length, gear.RARITIES.length], [6, 5]);
  for (const slot of gear.SLOTS) assert.ok(gear.TEMPLATE_IDS.filter((t) => gear.TEMPLATES[t].slot === slot).length >= 2, slot);
  const at = (rarity) => gear.activeInnates({ ...gear.starterGear(), equipped: { weapon: `oak_bow:${rarity}` } }).length;
  assert.deepEqual(gear.RARITIES.map(at), [0, 0, 1, 2, 3]);
  const s = fresh();
  assert.equal(s.gear.equipped.weapon, 'oak_bow:green');
  assert.equal(s.gear.bag['autumn_cloak:green'], 3);
});
await test('gear: cường hóa gắn vào ô, đổi đồ không mất cấp, tối đa Lv.30', () => {
  let s = gear.upgradeGear(fresh(), 'weapon', NOW);
  assert.equal(s.gear.levels.weapon, 2);
  assert.deepEqual([s.gold, s.upgradeDust], [1200 - 100, 30 - 2]);
  s = rewards.grant(s, { items: ['dawn_blade:purple'] });
  s = gear.equip(s, 'dawn_blade:purple');
  assert.deepEqual([s.gear.equipped.weapon, s.gear.levels.weapon], ['dawn_blade:purple', 2]);
  s = gear.unequip(s, 'weapon');
  assert.ok(!s.gear.equipped.weapon && s.gear.bag['dawn_blade:purple'] === 1, 'tháo ra đồ còn nguyên');
  assert.equal(gear.equip(s, 'sun_lantern:red'), s, 'không mặc đồ chưa có');
  let rich = { ...fresh(), gold: 1e8, upgradeDust: 1e6 };
  for (let i = 0; i < 40; i++) rich = gear.upgradeGear(rich, 'ring', NOW);
  assert.equal(rich.gear.levels.ring, gear.SLOT_MAX);
  const poor = { ...fresh(), gold: 0 };
  assert.equal(gear.upgradeGear(poor, 'weapon', NOW), poor);
});
await test('gear: fuseGear 3→1, đang mặc thì ô trỏ sang món mới, Đỏ không ghép', () => {
  let s = fresh();
  assert.equal(gear.fuseGear(s, 'oak_bow:green', NOW), null, 'chỉ 1 món');
  s = rewards.grant(s, { items: ['oak_bow:green', 'oak_bow:green'] });
  const r = gear.fuseGear(s, 'oak_bow:green', NOW);
  assert.equal(r.made, 'oak_bow:blue');
  assert.equal(r.save.gear.equipped.weapon, 'oak_bow:blue');
  assert.deepEqual(r.save.gear.bag, { 'oak_bow:blue': 1, 'autumn_cloak:green': 3 });
  const red = { ...s, gear: { ...s.gear, bag: { 'oak_bow:red': 9 } } };
  assert.equal(gear.fuseGear(red, 'oak_bow:red', NOW), null);
});
await test('gear: fuseAllEligible ghép dây chuyền, computeHeroPower tăng theo đồ / cấp / Đại Thụ', () => {
  const s = rewards.grant(fresh(), { items: Array(6).fill('autumn_cloak:green') });
  const all = gear.fuseAllEligible(s, NOW);
  assert.equal(all.made.length, 4); // 9 Lục → 3 Lam → 1 Tím
  assert.equal(all.save.gear.bag['autumn_cloak:purple'], 1);
  assert.ok(!all.save.gear.bag['autumn_cloak:green'] && !all.save.gear.bag['autumn_cloak:blue']);
  assert.equal(all.save.quests.progress.w_fuse, 3);
  assert.equal(gear.fuseAllEligible(all.save, NOW).save, all.save);
  const base = gear.computeHeroPower(fresh());
  const worn = gear.equip(all.save, 'autumn_cloak:purple');
  assert.ok(gear.computeHeroPower(worn) > base);
  assert.ok(gear.computeHeroPower(gear.upgradeGear(worn, 'cloak', NOW)) > gear.computeHeroPower(worn));
  assert.ok(gear.computeHeroPower({ ...worn, oakUpgrades: { ...worn.oakUpgrades, roots: 3 } }) > gear.computeHeroPower(worn));
  assert.ok(gear.computeHeroPower({ ...worn, selectedHero: 'tram_son' }) !== gear.computeHeroPower(worn));
});
await test('gacha: tỷ lệ cộng 100%, rơi đúng phân bố, giá ưu tiên chìa', () => {
  for (const id of ['silver', 'gold']) assert.equal(Object.values(gacha.RATES[id]).reduce((a, b) => a + b, 0), 100);
  const rng = rewards.seededRng(7);
  const seen = {};
  for (let i = 0; i < 20000; i++) {
    const { key } = gacha.pullOne('silver', { purple: 0, legendary: 0 }, rng);
    assert.ok(gear.isItemKey(key));
    const r = gear.parseKey(key).rarity;
    seen[r] = (seen[r] ?? 0) + 1;
  }
  assert.ok(Math.abs(seen.green / 20000 - 0.65) < 0.02 && Math.abs(seen.purple / 20000 - 0.05) < 0.01 && !seen.gold && !seen.red);
  const s = fresh();
  assert.deepEqual(gacha.chestPrice(s, 'gold', 1), { currency: 'chestKeys', amount: 1 });
  assert.deepEqual(gacha.chestPrice(s, 'gold', 10), { currency: 'gems', amount: 900 });
  assert.deepEqual(gacha.chestPrice({ ...s, silverKeys: 0 }, 'silver', 1), { currency: 'gold', amount: 300 });
  assert.equal(gacha.openChest(s, 'gold', 10, rng, NOW), null, 'không đủ Đá');
  const ten = gacha.openChest(s, 'silver', 10, rng, NOW);
  assert.equal(ten.items.length, 10);
  assert.equal(ten.save.silverKeys, 0);
  assert.equal(ten.save.quests.progress.w_chest, 5);
  assert.deepEqual(ten.save.pity, { purple: 0, legendary: 0 }, 'Rương Bạc không tính bảo hiểm');
});
await test('gacha: Pity 10 chắc chắn Tím, Pity 50 chắc chắn Vàng/Đỏ, reset đúng', () => {
  const low = () => 0; // luôn lăn ra bậc thấp nhất
  let pity = { purple: 0, legendary: 0 };
  const got = [];
  for (let i = 1; i <= 100; i++) {
    const r = gacha.pullOne('gold', pity, low);
    pity = r.pity;
    got.push(gear.parseKey(r.key).rarity);
  }
  got.forEach((r, i) => {
    const n = i + 1;
    assert.equal(r, n % 50 === 0 ? 'gold' : n % 10 === 0 ? 'purple' : 'blue', `lượt ${n}`);
  });
  const high = () => 0.999;
  assert.equal(gear.parseKey(gacha.pullOne('gold', { purple: 0, legendary: 49 }, high).key).rarity, 'red');
  assert.deepEqual(gacha.pullOne('gold', { purple: 7, legendary: 20 }, high).pity, { purple: 0, legendary: 0 });
  let n = 0;
  const purpleRoll = () => (n++ === 0 ? 0.8 : 0); // 80 → Tím
  assert.deepEqual(gacha.pullOne('gold', { purple: 3, legendary: 20 }, purpleRoll).pity, { purple: 0, legendary: 21 });
});
await test('afk: kẹp 12h, tăng theo chương, xem trước khớp lúc nhận, nhận xong về 0', () => {
  const H = 3600_000;
  const t0 = NOW.getTime();
  const s = { ...fresh(), afk: { lastClaimAt: t0 } };
  assert.equal(afk.afkElapsed(s, t0 + 99 * H), 12 * H);
  assert.equal(afk.afkElapsed(s, t0 - H), 0);
  assert.equal(afk.afkPending(s, t0 + 8 * H).gold, 960);
  assert.deepEqual(afk.afkPending(s, t0 + 13 * H), afk.afkPending(s, t0 + 12 * H));
  assert.ok(afk.afkRates({ ...s, unlockedLevel: 26 }).goldPerHour > afk.afkRates(s).goldPerHour);
  assert.equal(afk.claimAfk(s, t0 + 1000), null);
  const preview = afk.afkPending(s, t0 + 8 * H);
  const r = afk.claimAfk(s, t0 + 8 * H);
  assert.deepEqual(r.loot, preview);
  assert.equal(r.save.gold, s.gold + 960);
  assert.equal(r.save.afk.lastClaimAt, t0 + 8 * H);
  assert.equal(afk.afkPending(r.save, t0 + 8 * H).gold, 0);
  assert.equal(r.save.quests.progress.d_afk, 1);
});
await test('loginRewards: mỗi ngày 1 ô, ngày 2 vũ khí Tím, ngày 7 Miên Lạc hoặc 500 Đá', () => {
  let s = fresh();
  const day = (n) => `2026-06-${String(n).padStart(2, '0')}`;
  s = login.claimLogin(s, day(1)).save;
  assert.deepEqual([s.gold, s.chestKeys], [1700, 8]);
  assert.equal(login.claimLogin(s, day(1)), null);
  s = login.claimLogin(s, day(2)).save;
  assert.equal(s.gear.bag['dawn_blade:purple'], 1);
  assert.equal(login.claimLogin(s, day(1)), null, 'vặn lùi đồng hồ không nhận được');
  for (let n = 3; n <= 6; n++) s = login.claimLogin(s, day(n)).save;
  const seven = login.claimLogin(s, day(9));
  assert.ok(seven.save.unlockedHeroes.includes('mien_lac'));
  assert.ok(storage.syncProgress(seven.save).unlockedHeroes.includes('mien_lac'));
  assert.equal(login.claimLogin(seven.save, day(10)), null);
  const owned = login.claimLogin({ ...s, unlockedHeroes: ['xich_vi', 'mien_lac'] }, day(9));
  assert.deepEqual(owned.loot, { gems: 500 });
  assert.equal(owned.save.gems, s.gems + 500);
});
await test('quests: 5 ngày + 4 tuần, tăng tiến độ, nhận thưởng + passPoints, reset ngày/tuần', () => {
  assert.deepEqual([quests.QUESTS.filter((x) => x.scope === 'daily').length, quests.QUESTS.filter((x) => x.scope === 'weekly').length], [5, 4]);
  let s = { ...fresh(), quests: quests.freshQuests(NOW) };
  assert.equal(quests.claimQuest(s, 'd_battle', NOW), null);
  s = quests.trackQuest(s, 'battle', 1, NOW);
  for (let i = 0; i < 5; i++) s = quests.trackQuest(s, 'win', 1, NOW);
  assert.deepEqual([s.quests.progress.d_battle, s.quests.progress.w_win], [1, 3]);
  const one = quests.claimQuest(s, 'd_battle', NOW);
  assert.deepEqual([one.save.chestKeys, one.save.passPoints], [6, 20]);
  assert.equal(quests.claimQuest(one.save, 'd_battle', NOW), null);
  const week = quests.claimAllQuests(one.save, 'weekly', NOW);
  assert.deepEqual([week.save.chestKeys, week.save.passPoints], [9, 100]);
  const tomorrow = quests.rollQuests(week.save.quests, new Date(2026, 5, 16));
  assert.deepEqual([tomorrow.progress.d_battle, tomorrow.progress.w_win, tomorrow.claimed], [undefined, 3, ['w_win']]);
  const nextWeek = quests.rollQuests(week.save.quests, new Date(2026, 5, 22));
  assert.deepEqual([nextWeek.progress, nextWeek.claimed], [{}, []]);
});
await test('storage v4: save cũ giữ crowns/seeds và nhận quà khởi đầu; dữ liệu bẩn bị lọc', () => {
  const old = storage.migrate({ version: 3, crowns: 777, seeds: 9, unlockedLevel: 12 });
  assert.deepEqual([old.version, old.crowns, old.seeds], [4, 777, 9]);
  assert.deepEqual([old.gold, old.gems, old.chestKeys, old.silverKeys, old.upgradeDust, old.passPoints], [1200, 300, 5, 10, 30, 0]);
  assert.deepEqual(old.gear, gear.starterGear());
  assert.ok(Math.abs(old.afk.lastClaimAt - Date.now()) < 5000);
  const bad = storage.migrate({ gold: -5, gear: { bag: { 'ru:green': 3, 'oak_bow:pink': 2, 'oak_bow:blue': 2.7 }, equipped: { weapon: 'oak_bow:red', ring: 'oak_bow:blue' }, levels: { weapon: 99 } }, pity: { purple: 500 }, login: { claimed: 40 }, quests: { claimed: ['x', 'd_afk'] } });
  assert.deepEqual([bad.gold, bad.gear.bag, bad.gear.equipped, bad.gear.levels.weapon], [0, { 'oak_bow:blue': 2 }, {}, 30]);
  assert.deepEqual([bad.pity.purple, bad.login.claimed, bad.quests.claimed], [9, 7, ['d_afk']]);
  const again = storage.migrate(JSON.parse(JSON.stringify(old)));
  assert.deepEqual(again, old);
});
await test('tham số V2 (?gear, ?chest, ?afk, ?day7, ?quests, ?map) không ghi đè save', () => {
  for (const p of ['gear', 'chest', 'afk', 'day7', 'quests', 'map']) {
    const store = memory('{"crowns":7}');
    assert.equal(storage.writeSave(fresh(), `?${p}=1`, store), false, p);
    assert.equal(store.map.get(storage.SAVE_KEY), '{"crowns":7}');
  }
});

await server.close();
console.log(`\n${passed} PASS, ${failed} FAIL`);
process.exit(failed ? 1 : 0);
