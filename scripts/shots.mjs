// Chụp QA các màn hình và kiểm bố cục. Ảnh ghi vào /dev/shm/oakcrown-p1 (xem xong thì xóa).
//   node scripts/shots.mjs            (ONLY=regex để lọc)
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { preview } from 'vite';
import { openChrome, sleep } from './cdp.mjs';

const OUT = process.env.SHOTS_DIR ?? '/dev/shm/oakcrown-p3';
const only = process.env.ONLY ? new RegExp(process.env.ONLY) : null;
mkdirSync(OUT, { recursive: true });

const server = await preview({ root: fileURLToPath(new URL('..', import.meta.url)), preview: { port: 4329, strictPort: false, host: '127.0.0.1' }, logLevel: 'silent' });
const base = `http://127.0.0.1:${server.httpServer.address().port}/`;
const chrome = await openChrome();
const problems = [];

const resize = async (w, h) => {
  await chrome.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: true });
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
const settle = async () => {
  await sleep(500);
  await waitFor(`document.querySelector('canvas')?.dataset.settled === 'true'`);
  await sleep(250);
};
const open = async (query) => {
  await chrome.send('Page.navigate', { url: base + query });
  await sleep(300);
  await settle();
};
const tap = async (x, y) => {
  for (const type of ['mousePressed', 'mouseReleased']) await chrome.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
};
const click = async (qa) => {
  const p = await chrome.evaluate(`(()=>{const el=document.querySelector('[data-qa="${qa}"]');if(!el)return null;const b=el.getBoundingClientRect();
    const x=b.x+b.width/2,y=b.y+b.height/2;return {x,y,ok:el.contains(document.elementFromPoint(x,y))}})()`);
  if (!p?.ok) throw new Error(`nút ${qa} không bấm được`);
  await tap(p.x, p.y);
  await settle();
};
const tapPlot = async (i) => {
  const plots = JSON.parse(await chrome.evaluate(`document.querySelector('canvas').dataset.plots`));
  await tap(plots[i].x, plots[i].y);
  await waitFor(`document.querySelector('.sheet')`, 30000);
  await settle();
};
const audit = async (name) => {
  const found = await chrome.evaluate(`(()=>{
    const out=[]; const W=innerWidth,H=innerHeight;
    const scrolls=(el)=>el.closest('.modal__body,.sheet__body,.picker');
    const root=document.querySelector('.modal')??document.querySelector('#root');
    for(const el of root.querySelectorAll('button')){
      const r=el.getBoundingClientRect(); if(!r.width) continue;
      const label=(el.dataset.qa||el.getAttribute('aria-label')||el.textContent).slice(0,24);
      if(r.width<43.5||r.height<43.5) out.push('nhỏ '+label+' '+Math.round(r.width)+'x'+Math.round(r.height));
      if(!scrolls(el)&&(r.left<-1||r.top<-1||r.right>W+1||r.bottom>H+1)) out.push('tràn màn '+label);
      if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+2) out.push('cắt chữ '+label);
    }
    for(const el of root.querySelectorAll('.topbar__title,.logo,.entry__bottom,.picker,.timebar,.toast,.daybar__res,.daybar__tools,.actionbar,.nightbar,.nighthud__pad')){
      if(el.scrollWidth>el.clientWidth+1) out.push('tràn ngang '+el.className);
      if(!el.classList.contains('picker')&&el.scrollHeight>el.clientHeight+3) out.push('tràn dọc '+el.className);
    }
    const t=document.querySelector('.topbar__title');
    if(t){const r=t.getBoundingClientRect(); if(Math.abs(r.x+r.width/2-W/2)>2) out.push('TopBar lệch tâm');}
    const min=W>=700&&H>=700?52:48;
    for(const el of document.querySelectorAll('.sheet--day button,.actionbar button')){const r=el.getBoundingClientRect();
      if(r.width&&(r.height<min-.5||r.width<43.5)) out.push('nút ngày nhỏ '+(el.dataset.qa||'')+' '+Math.round(r.width)+'x'+Math.round(r.height));}
    const act=document.querySelector('.actionbar__night'); if(act&&act.getBoundingClientRect().height<55.5) out.push('nút Mời Đêm < 56px');
    // nút chọn nhánh phải thấy trọn mà không cần cuộn
    for(const el of document.querySelectorAll('.branch__go')){const r=el.getBoundingClientRect(),b=el.closest('.sheet__body').getBoundingClientRect();
      if(r.bottom>b.bottom+1) out.push('nút nhánh bị khuất '+el.dataset.qa+' '+Math.round(r.bottom-b.bottom)+'px');}
    for(const el of document.querySelectorAll('.skill')){const r=el.getBoundingClientRect(); const need=W>=700&&H>=700?60:52;
      if(r.width<need-.5||r.height<need-.5) out.push('nút kỹ năng nhỏ '+el.dataset.qa+' '+Math.round(r.width));}
    for(const el of document.querySelectorAll('.nightpop .modal__body')) if(el.scrollHeight>el.clientHeight+2) out.push('popup phải cuộn');
    const s=document.querySelector('.stage-area')?.getBoundingClientRect();
    if(s&&s.height<90) out.push('vùng cảnh quá thấp '+Math.round(s.height));
    const pk=document.querySelector('.picker');
    if(pk&&pk.scrollHeight>pk.clientHeight+2) out.push('panel phải cuộn '+pk.scrollHeight+'>'+pk.clientHeight);
    return out;})()`);
  for (const f of found) problems.push(`${name}: ${f}`);
};
const shot = async (name) => {
  await audit(name);
  const r = await chrome.send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(`${OUT}/${name}.png`, Buffer.from(r.data, 'base64'));
  console.log('shot', name);
};

const qa = async (body) => {
  await chrome.evaluate(`(()=>{const r=window.oakcrownQA.runner(); ${body}})()`);
  await sleep(700);
};
const openNight = async (query, lang = 'vi') => {
  await open(`?${query}&capture=1&lang=${lang}`);
  await waitFor(`window.oakcrownQA?.runner()`, 30000);
  await qa(`r.paused=true`);
};
const advance = async (seconds, { hero } = {}) => {
  await qa(`const s=r.state; ${hero ? `s.hero.x=${hero[0]}; s.hero.z=${hero[1]};` : ''} r.qaStep(${seconds})`);
  await sleep(1500);
  await qa(`r.qaStep(0.02)`);
  await sleep(1200);
};
const s0 = 's.boss.x+0.5';
const s1 = 's.boss.z+3';
/** tua từng 0.1s tới khi điều kiện đúng; keep = giữ Cây Sồi và tướng sống để xem tiếp */
const until = async (cond, { hero, keep, chase } = {}) => {
  const ok = await chrome.evaluate(`(()=>{const r=window.oakcrownQA.runner(); const s=r.state;
    for(let i=0;i<900;i++){
      ${keep ? 's.castleHp=s.castleMax; s.hero.hp=s.hero.maxHp;' : ''}
      ${chase ? 'if(s.boss&&s.boss.alive){s.hero.x=s.boss.x+0.5; s.hero.z=s.boss.z+3; s.boss.hp=s.boss.maxHp;}' : hero ? `s.hero.x=${hero[0]}; s.hero.z=${hero[1]};` : ''}
      if(${cond}) return true;
      r.qaStep(0.1);
    }
    return false;})()`);
  if (!ok) throw new Error(`không đạt: ${cond}`);
  await sleep(1500);
};
const scenarios = {
  async 'phone-flow'() {
    await resize(390, 844);
    await open('?lang=vi&tod=0.6');
    await shot('390-entry-dusk');
    await open('?lang=vi');
    await shot('390-entry-night');
    await click('enter');
    await shot('390-lobby-night');
    await click('cycle');
    await shot('390-lobby-ch1');
    for (const c of [2, 3, 5, 6]) {
      await click(`chapter-${c}`);
      await shot(`390-lobby-ch${c}`);
    }
    await click('codex');
    await shot('390-codex');
    await click('close');
    await click('hero');
    await shot('390-hero');
    await click('close');
    await click('settings');
    await shot('390-settings');
  },
  async 'stage'() {
    await resize(390, 844);
    await open('?lang=vi&preview=1&tod=0.28');
    await shot('390-stage-day');
    await tapPlot(4);
    await shot('390-stage-sheet');
    await click('close-sheet');
    await open('?lang=vi&preview=1&chapter=6&tod=0.6');
    await shot('390-stage-dusk');
    await open('?lang=vi&preview=1&tod=0.82');
    await shot('390-stage-night');
  },
  async 'sizes'() {
    for (const [w, h] of [[390, 844], [375, 667], [844, 390], [768, 1024], [1024, 768]]) {
      await resize(w, h);
      await openNight('night=1&night=3');
      await advance(11.5, { hero: [0.6, -6.5] });
      await shot(`${w}-combat`);
    }
  },
  async 'combat'() {
    await resize(390, 844);
    await openNight('night=1&night=3');
    await advance(7, { hero: [0.6, -6.5] });
    await until(`s.enemies.some(e=>e.alive&&e.kind==='boar'&&e.state==='windup')`, { hero: [3, -5] });
    await shot('390-boar-windup');
    await qa(`r.state.hero.rage=100; r.qaStep(0.05,'roar')`);
    await shot('390-roar');
    await qa(`r.state.hero.rage=100; r.state.hero.rainCooldown=0; r.qaStep(0.5,'rain')`);
    await shot('390-rain');
    await qa(`r.state.hero.attackCooldown=0; r.qaStep(0.03,'attack')`);
    await shot('390-slash');
    await qa(`r.paused=false`);
    await click('pause');
    await shot('390-pause');
    await click('resume');
  },
  async 'boss'() {
    await resize(390, 844);
    await openNight('night=1&level=5&night=4');
    await until(`s.boss&&s.boss.alive&&s.boss.state==='windup'&&Math.hypot(s.boss.x,s.boss.z)<13`, { hero: [4, -6], keep: true });
    await shot('390-boss-windup');
    await until(`s.boss&&s.boss.alive&&s.boss.state==='stomp'`, { hero: [s0, s1], keep: true, chase: true });
    await shot('390-boss-stomp');
  },
  async 'marten-stag'() {
    await resize(390, 844);
    await openNight('night=1&chapter=2');
    await qa(`for(const t of r.state.structures) if(t.id==='owl_tower') t.hp=0`);
    await until(`s.enemies.some(e=>e.alive&&e.kind==='smoke_marten'&&e.revealed&&Math.hypot(e.x,e.z)<10.5)`, { hero: [3, -12.5], keep: true });
    await shot('390-marten');
    await openNight('night=1&chapter=3');
    await until(`s.shots.some(x=>x.alive&&x.hostile)`, { hero: [3, -6], keep: true });
    await shot('390-stag');
  },
  async 'flow'() {
    await resize(390, 844);
    await open('?day=1&capture=1&lang=vi');
    await click('story-skip');
    for (const [plot, id] of [[7, 'thorn_fence'], [3, 'owl_tower'], [0, 'berry_garden']]) {
      await tapPlot(plot);
      await click(`pick-${id}`);
      await click('build');
    }
    await click('call-night');
    await chrome.evaluate(`document.querySelector('[data-qa="skip-dusk"]')?.click()`);
    await waitFor(`document.querySelector('.nighthud')`, 30000);
    // phím và joystick thật
    const before = await chrome.evaluate(`window.oakcrownQA.runner().state.hero.x`);
    await chrome.send('Input.dispatchKeyEvent', { type: 'keyDown', code: 'KeyD', key: 'd' });
    await sleep(2500);
    await chrome.send('Input.dispatchKeyEvent', { type: 'keyUp', code: 'KeyD', key: 'd' });
    const after = await chrome.evaluate(`window.oakcrownQA.runner().state.hero.x`);
    if (!(after > before + 0.3)) throw new Error(`phím D không di chuyển: ${before} -> ${after}`);
    await chrome.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 90, y: 640 }] });
    await chrome.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 90, y: 585 }] });
    await sleep(1500);
    await shot('390-flow-joystick');
    const z = await chrome.evaluate(`window.oakcrownQA.runner().state.hero.z`);
    await chrome.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    if (!(z < 5.6)) throw new Error(`joystick không di chuyển: z=${z}`);
    await chrome.evaluate(`(()=>{const s=window.oakcrownQA.runner().state; for(const e of s.enemies){e.alive=false;e.hp=0;e.spawnAt=-1}})()`);
    await waitFor(`document.querySelector('.daybar') && document.querySelector('.banner')`, 40000);
    await shot('390-flow-dawn');
  },
  async 'repair'() {
    await resize(375, 667);
    await openNight('night=1&level=5&night=1');
    const [ruined, hurt] = await chrome.evaluate(`window.oakcrownQA.runner().state.structures.slice(0,2).map(t=>t.plot)`);
    await qa(`const s=r.state; const [a,b]=s.structures; a.hp=0; b.hp=b.maxHp*0.4; for(const e of s.enemies){e.alive=false;e.hp=0;e.spawnAt=-1}; r.paused=false`);
    await waitFor(`document.querySelector('.actionbar')`, 40000);
    await settle();
    await tapPlot(ruined);
    await shot('375-ruined');
    await click('close-sheet');
    await tapPlot(hurt);
    await shot('375-hurt');
    await click('repair');
    await click('close-sheet');
    await click('radar');
    await shot('375-radar-defense');
  },
  async 'endings'() {
    for (const l of ['vi', 'de', 'ja', 'th']) {
      await resize(375, 667);
      await openNight('night=1&level=5&night=4', l);
      await until(`s.boss&&s.boss.alive`, { hero: [3, -5], keep: true });
      await shot(`375-${l}-combat`);
      await qa(`r.paused=false`);
      await click('pause');
      await shot(`375-${l}-pause`);
      await click('resume');
      await qa(`r.state.castleHp=0; r.state.result='lost'; r.paused=false`);
      await waitFor(`document.querySelector('[data-qa="popup-defeat"]')`, 30000);
      await settle();
      await shot(`375-${l}-defeat`);
      await click('retry');
      await waitFor(`!document.querySelector('[data-qa="popup-defeat"]') && window.oakcrownQA.runner().state.result==='running'`, 20000);
      await qa(`for(const e of r.state.enemies){e.alive=false;e.hp=0;e.spawnAt=-1}; r.paused=false`);
      await waitFor(`document.querySelector('[data-qa="popup-victory"]')`, 40000);
      await settle();
      await shot(`375-${l}-victory`);
    }
  },
  async 'locale-toast'() {
    await resize(390, 844);
    await chrome.send('Emulation.setTimezoneOverride', { timezoneId: 'Asia/Ho_Chi_Minh' });
    await open('');
    await waitFor(`document.documentElement.lang === 'vi'`, 5000);
    await chrome.send('Emulation.setTimezoneOverride', { timezoneId: 'Asia/Tokyo' });
    // tua 16 phút rồi báo app vừa được mở lại
    await chrome.evaluate(`(()=>{const now=Date.now.bind(Date);Date.now=()=>now()+16*60e3;document.dispatchEvent(new Event('visibilitychange'))})()`);
    await waitFor(`document.querySelector('.toast') && document.documentElement.lang === 'ja'`, 15000);
    await shot('390-toast');
    await chrome.evaluate(`document.querySelector('.toast button').click()`);
    await waitFor(`!document.querySelector('.toast') && document.documentElement.lang === 'vi'`, 10000);
    const saved = await chrome.evaluate(`JSON.parse(localStorage.getItem('oakcrown.save'))`);
    if (saved.languageMode !== 'manual' || saved.manualLocale !== 'vi') throw new Error('Hoàn tác không khóa ngôn ngữ cũ');
    await chrome.evaluate(`localStorage.clear()`);
  },

  async 'showcase'() {
    // [bãi, công trình, cấp, nhánh]
    const sets = {
      A: [[0, 'berry_garden', 3, 'a'], [1, 'berry_garden', 3, 'b'], [4, 'owl_tower', 3, 'a'], [5, 'owl_tower', 3, 'b'], [2, 'owl_tower', 1], [3, 'owl_tower', 2], [6, 'berry_garden', 1], [7, 'berry_garden', 2]],
      B: [[0, 'lumber_mill', 3, 'a'], [1, 'lumber_mill', 3, 'b'], [4, 'thorn_fence', 3, 'a'], [5, 'thorn_fence', 3, 'b'], [2, 'lumber_mill', 1], [3, 'lumber_mill', 2], [6, 'thorn_fence', 1], [7, 'thorn_fence', 2]],
      C: [[0, 'rune_shrine', 3, 'a'], [1, 'rune_shrine', 3, 'b'], [4, 'bear_barracks', 3, 'a'], [5, 'bear_barracks', 3, 'b'], [2, 'bear_barracks', 1], [3, 'rabbit_trap', 1], [6, 'rabbit_trap', 3, 'a'], [7, 'rabbit_trap', 3, 'b']],
    };
    await resize(1024, 768);
    for (const [name, list] of Object.entries(sets)) {
      await open('?day=1&chapter=3&capture=1&lang=vi');
      await chrome.evaluate('window.oakcrownQA.give(3000, 3000)');
      for (const [plot, id, level, branch] of list) {
        await tapPlot(plot);
        await click(`pick-${id}`);
        await click('build');
        if (level === 1) continue;
        await tapPlot(plot);
        await click('upgrade');
        if (level === 3) await click(`branch-${branch}`);
        await click('close-sheet');
      }
      await shot(`show-${name}`);
    }
    await tapPlot(3);
    await shot('1024-upgrade-max');
    await click('close-sheet');
    await click('synergy');
    await shot('1024-synergy');
    await resize(390, 844);
    await settle();
    await shot('390-showcase-synergy-panel');
  },
  async 'loop'() {
    await resize(390, 844);
    await open('?day=1&chapter=3&night=2&capture=1&lang=vi');
    await chrome.evaluate('window.oakcrownQA.give(400, 300)');
    for (const [plot, id] of [[0, 'berry_garden'], [1, 'lumber_mill'], [4, 'bear_barracks'], [7, 'owl_tower']]) {
      await tapPlot(plot);
      await click(`pick-${id}`);
      await click('build');
    }
    await tapPlot(7);
    await shot('390-upgrade-lv1');
    await click('upgrade');
    await shot('390-upgrade-branches');
    await click('demolish');
    await click('undo').catch(() => {});
    await tapPlot(2);
    await click('pick-rune_shrine');
    await shot('390-build-shrine');
    await click('close-sheet');
    await click('radar');
    await shot('390-radar');
    await click('close-sheet');
    await click('call-night');
    await sleep(5500);
    await shot('390-loop-dusk');
    await chrome.evaluate(`document.querySelector('[data-qa="skip-dusk"]')?.click()`);
    await waitFor(`document.querySelector('.nighthud')`, 30000);
    await chrome.evaluate(`(()=>{const s=window.oakcrownQA.runner().state; for(const e of s.enemies){e.alive=false;e.hp=0;e.spawnAt=-1}})()`);
    await waitFor(`document.querySelector('.actionbar')`, 40000);
    await settle();
    await shot('390-day3');
  },
  async 'preview'() {
    await resize(390, 844);
    await open('?lang=vi&preview=1');
    await tapPlot(4);
    await shot('390-preview-sheet');
  },
  async 'i18n'() {
    await resize(375, 667);
    for (const l of ['vi', 'de', 'ja', 'th']) {
      await open(`?day=1&lang=${l}`);
      await shot(`375-${l}-story`);
      await click('story-skip');
      await shot(`375-${l}-day`);
      await tapPlot(0);
      await shot(`375-${l}-build`);
      await click('build');
      await tapPlot(0);
      await shot(`375-${l}-upgrade`);
      await click('upgrade');
      await shot(`375-${l}-branches`);
      await click('close-sheet');
      await click('radar');
      await shot(`375-${l}-radar`);
      await click('close-sheet');

    }
  },
};

try {
  for (const [name, run] of Object.entries(scenarios)) {
    if (only && !only.test(name)) continue;
    try {
      await run();
    } catch (e) {
      problems.push(`${name}: ${e.message}`);
      await shot(`fail-${name}`).catch(() => {});
    }
  }
} finally {
  await chrome.close();
  server.httpServer.close();
}
problems.push(...chrome.errors.map((e) => `console: ${e}`), ...chrome.badRequests.map((e) => `request: ${e}`));
console.log(chrome.warnings.length ? `\nwarnings:\n${[...new Set(chrome.warnings)].slice(0, 8).join('\n')}` : '\n0 console warning');
console.log(problems.length ? `\nVẤN ĐỀ (${problems.length}):\n${problems.join('\n')}` : '\n0 vấn đề: bố cục, console, request');
process.exit(0);
