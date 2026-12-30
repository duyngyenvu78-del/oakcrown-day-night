// Chụp QA các màn hình và kiểm bố cục. Ảnh ghi vào /dev/shm/oakcrown-land (xem xong thì xóa).
//   node scripts/shots.mjs            (ONLY=regex để lọc)
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { preview } from 'vite';
import { openChrome, sleep } from './cdp.mjs';

const OUT = process.env.SHOTS_DIR ?? '/dev/shm/oakcrown-land';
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
const open = async (query, { rotate = false } = {}) => {
  const bypass = rotate ? '' : `${query.includes('?') ? '&' : '?'}allowPortrait=1`;
  await chrome.send('Page.navigate', { url: base + query + bypass });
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
    const scrolls=(el)=>el.closest('.modal__body,.sheet__body');
    const root=document.querySelector('.modal')??document.querySelector('#root');
    for(const el of root.querySelectorAll('button')){
      const r=el.getBoundingClientRect(); if(!r.width) continue;
      const label=(el.dataset.qa||el.getAttribute('aria-label')||el.textContent).slice(0,24);
      if(r.width<43.5||r.height<43.5) out.push('nhỏ '+label+' '+Math.round(r.width)+'x'+Math.round(r.height));
      if(!scrolls(el)&&(r.left<-1||r.top<-1||r.right>W+1||r.bottom>H+1)) out.push('tràn màn '+label);
      if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+2) out.push('cắt chữ '+label);
    }
    for(const el of root.querySelectorAll('.topbar__title,.logo,.entry__panel,.stagecard,.stagemap__foot,.timebar,.toast,.daybar__res,.daybar__tools,.actionbar,.nightbar')){
      if(el.scrollWidth>el.clientWidth+1) out.push('tràn ngang '+el.className);
      if(!el.classList.contains('logo')&&el.scrollHeight>el.clientHeight+3) out.push('tràn dọc '+el.className);
    }
    const boxes=[...document.querySelectorAll('.skill,[data-qa="pause"],.rage')].map(e=>[e.dataset.qa||'rage',e.getBoundingClientRect()]);
    for(let i=0;i<boxes.length;i++) for(let j=i+1;j<boxes.length;j++){const [a,r]=boxes[i],[b,q]=boxes[j];
      if(r.left<q.right-1&&q.left<r.right-1&&r.top<q.bottom-1&&q.top<r.bottom-1) out.push('chồng nút '+a+'/'+b);}
    if(W>H&&H<=500&&!document.querySelector('.modal')) for(const el of document.querySelectorAll('.topbar,.daybar')){
      const h=el.getBoundingClientRect().height; if(h>(el.closest('.lobby')?44.5:48.5)) out.push('TopBar cao '+Math.round(h));}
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
    const mb=document.querySelector('.stagemap .modal__body');
    if(mb&&H>=375&&mb.scrollHeight>mb.clientHeight+2) out.push('bản đồ phải cuộn '+mb.scrollHeight+'>'+mb.clientHeight);
    // Sảnh: phần giao diện đè lên cảnh 3D không quá 22% màn hình
    if(document.querySelector('.lobby')&&!document.querySelector('.modal')&&W>H){
      let used=0; for(const el of document.querySelectorAll('.lobby .chip,.lobby .topbar__title,.lobby button')){const r=el.getBoundingClientRect(); used+=r.width*r.height;}
      if(used/(W*H)>0.22) out.push('UI sảnh chiếm '+Math.round(used/(W*H)*100)+'%');
      else console.log('UI sảnh', W+'x'+H, Math.round(used/(W*H)*100)+'%');}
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
  await open(`?${query}&qa=1&lang=${lang}`);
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
/** save đã phá trọn Mùa 1 (chỉ trong hồ sơ Chrome tạm của QA) */
const fullSave = { version: 3, unlockedLevel: 30, levelStars: Object.fromEntries(Array.from({ length: 30 }, (_, i) => [i + 1, 3])), seenStoryIds: [], bestEndlessNight: 12, settings: { sound: false, haptics: false, reducedMotion: false } };
const seed = async (save) => {
  await open('?lang=vi');
  await chrome.evaluate(save ? `localStorage.setItem('oakcrown.save', ${JSON.stringify(JSON.stringify(save))})` : `localStorage.removeItem('oakcrown.save')`);
};
const scrollModal = async (top) => {
  await chrome.evaluate(`document.querySelector('.modal__body').scrollTop=${top}`);
  await sleep(400);
};
const night = async (query, seconds, lang = 'vi', hero) => {
  await openNight(query, lang);
  await advance(seconds, hero ? { hero } : {});
};
const keepAlive = 's.castleHp=s.castleMax; s.hero.hp=s.hero.maxHp;';

const SIZES = [[667, 375], [844, 390], [932, 430], [1024, 768], [1280, 720]];

/** đủ màn hình chính ở một cỡ ngang */
const tour = async (w, h, lang = 'vi') => {
  const n = (x) => `${w}-${lang}-${x}`;
  await resize(w, h);
  await seed(null);
  await open(`?lang=${lang}&tod=0.6`);
  await shot(n('entry-dusk'));
  await open(`?lang=${lang}`);
  await shot(n('entry'));
  await seed(fullSave);
  await open(`?lang=${lang}&chapter=5`);
  await shot(n('lobby'));
  await click('stage-card');
  await shot(n('map'));
  await click('close');
  await click('oak');
  await shot(n('oak'));
  await click('close');
  await click('hero');
  await shot(n('hero'));
  await click('close');
  await click('codex');
  await shot(n('codex'));
  await click('close');
  await seed(null);
  await open(`?day=1&qa=1&lang=${lang}`);
  await shot(n('story'));
  await click('story-skip');
  await shot(n('day'));
  await chrome.evaluate('window.oakcrownQA.give(500, 500)');
  await tapPlot(7);
  await shot(n('build'));
  await click('build');
  await tapPlot(7);
  await shot(n('upgrade'));
  await click('upgrade');
  await shot(n('branches'));
  if (!(await chrome.evaluate(`!!document.querySelector('[data-qa="branch-a"]')`))) throw new Error('chưa mở được hai nhánh A/B');
  await click('close-sheet');
  await open(`?lang=${lang}&runes=1`);
  await shot(n('runes'));
  for (const b of [5, 6]) {
    await openNight(`boss=${b}`, lang);
    await until('s.boss&&s.boss.alive', { keep: true });
    await qa(`for(let i=0;i<30;i++){${keepAlive.replace(/s\./g, 'r.state.')} r.qaStep(0.1)}`);
    await sleep(1600);
    await shot(n(`boss${b}`));
  }
};


/** ghi save thử (phải ở cùng origin) */
const key = async (code, text) => {
  for (const type of ['keyDown', 'keyUp']) await chrome.send('Input.dispatchKeyEvent', { type, code, key: text });
};
/** hộp thoại phải vừa chiều cao, không cần cuộn */
const fits = async (name) => {
  const over = await chrome.evaluate(`(()=>{const b=document.querySelector('.modal__body');return b.scrollHeight-b.clientHeight})()`);
  if (over > 2) problems.push(`${name}: hộp thoại phải cuộn ${over}px`);
};
/** bìa → giới thiệu → sảnh (người mới), rồi sảnh đã có tiến trình, bản đồ, ngày, đêm */
const overhaul = async (w, h, lang) => {
  const n = (x) => `p55-${w}-${lang}-${x}`;
  await resize(w, h);
  // người mới thật (URL không có ?lang để save được ghi): ngôn ngữ đặt sẵn trong save
  await seed({ version: 3, languageMode: 'manual', manualLocale: lang, settings: { sound: false } });
  await open('');
  await shot(n('entry'));
  await click('enter');
  await waitFor(`document.querySelector('[data-qa="story-skip"]')`, 30000);
  await shot(n('intro'));
  for (let i = 0; i < 3; i++) await click('story-next');
  await waitFor(`document.querySelector('.lobby')`, 10000);
  await settle();
  await shot(n('lobby-new'));
  await click('stage-card');
  await shot(n('map-new'));
  await open('');
  await click('enter');
  if (await chrome.evaluate(`!!document.querySelector('[data-qa="story"]')`)) throw new Error('lần hai vẫn chiếu giới thiệu');
  await open(`?lang=${lang}`);
  await click('watch-intro');
  await waitFor(`document.querySelector('[data-qa="story-skip"]')`, 30000);
  await click('story-skip');
  await waitFor(`document.querySelector('.lobby')`, 10000);
  await seed(fullSave);
  await open(`?lang=${lang}&chapter=1`);
  await shot(n('lobby'));
  await click('stage-card');
  await click('chapter-5');
  await shot(n('map'));
  await seed(null);
  await open(`?day=1&qa=1&lang=${lang}`);
  await click('story-skip');
  await chrome.evaluate('window.oakcrownQA.give(500, 500)');
  await shot(n('day'));
  await tapPlot(1);
  await shot(n('build'));
  await click('build');
  await openNight('night=1&level=5&night=2', lang);
  await advance(7, { hero: [0.6, -6.5] });
  await shot(n('night'));
};
const scenarios = {
  ...Object.fromEntries(SIZES.map(([w, h]) => [`p55-${w}`, () => overhaul(w, h, 'vi')])),
  async 'p55-i18n'() {
    for (const l of ['de', 'ja', 'th']) await overhaul(667, 375, l);
  },
  async 'p55-capture'() {
    await resize(390, 844);
    await chrome.send('Page.navigate', { url: `${base}?capture=1&scene=dusk&lang=vi` });
    await sleep(3500);
    await shot('p55-capture-dusk');
    await sleep(5000);
    await shot('p55-capture-night');
  },
  async 'p55-biomes'() {
    await resize(844, 390);
    await seed(fullSave);
    for (const c of [2, 3, 4, 5, 6]) {
      await open(`?lang=vi&chapter=${c}`);
      await shot(`p55-biome-${c}`);
    }
    await open('?lang=vi&chapter=1&tod=0.82');
    await shot('p55-lobby-night');
    await seed(null);
  },
  async 'land-667'() {
    await tour(667, 375);
  },
  async 'land-844'() {
    await tour(844, 390);
  },
  async 'land-932'() {
    await tour(932, 430);
  },
  async 'land-1024'() {
    await tour(1024, 768);
  },
  async 'land-1280'() {
    await tour(1280, 720);
  },
  async 'land-rotate'() {
    await resize(390, 844);
    await open('?lang=vi', { rotate: true });
    await waitFor(`document.querySelector('.rotate')`, 5000);
    await shot('390-rotate');
    await resize(844, 390);
    await waitFor(`!document.querySelector('.rotate')`, 5000);
    await resize(768, 1024);
    await waitFor(`!document.querySelector('.rotate')`, 5000);
    await settle();
    await shot('768-ipad-portrait');
    await resize(390, 844);
    await open('?lang=vi');
    if (await chrome.evaluate(`!!document.querySelector('.rotate')`)) throw new Error('allowPortrait=1 vẫn bị chặn');
    await shot('390-allow-portrait');
    // xoay dọc giữa trận thì tạm dừng
    await resize(844, 390);
    await open('?night=1&lang=vi', { rotate: true });
    await waitFor(`document.querySelector('.nighthud')`, 30000);
    await resize(390, 844);
    await waitFor(`document.querySelector('.rotate') && document.querySelector('[data-qa="popup-pause"]')`, 10000);
    await resize(844, 390);
    await waitFor(`!document.querySelector('.rotate') && document.querySelector('[data-qa="popup-pause"]')`, 10000);
  },
  async 'land-i18n'() {
    await resize(375, 667);
    for (const l of ['de', 'ja', 'th']) {
      await open(`?lang=${l}`, { rotate: true });
      await shot(`390-rotate-${l}`);
    }
    await resize(667, 375);
    for (const l of ['de', 'ja', 'th']) await tour(667, 375, l);
  },
  async 'land-popups'() {
    for (const l of ['vi', 'de', 'ja', 'th']) {
      await resize(667, 375);
      await seed(fullSave);
      await open(`?lang=${l}`);
      for (const id of ['guide', 'language']) {
        await chrome.evaluate(`document.querySelector('.entry__tools ${id === 'guide' ? 'button:last-child' : '.btn--lang'}').click()`);
        await sleep(400);
        await shot(`667-${l}-${id}`);
        await click('close');
      }
      await open(`?lang=${l}&chapter=2`);
      await click('stage-card');
      await shot(`667-${l}-map`);
      await click('close');
      await click('settings');
      await shot(`667-${l}-settings`);
      await click('close');
      for (const mode of ['endless', 'daily']) {
        await open(`?lang=${l}&mode=${mode}`);
        await shot(`667-${l}-${mode}`);
      }
      await openNight('night=1&level=5&night=4&hero=mien_lac', l);
      await until(`s.boss&&s.boss.alive`, { hero: [3, -5], keep: true });
      await qa(`r.paused=false`);
      await click('pause');
      await shot(`667-${l}-pause`);
      await click('resume');
      await qa(`r.state.castleHp=0; r.state.result='lost'; r.paused=false`);
      await waitFor(`document.querySelector('[data-qa="popup-defeat"]')`, 30000);
      await settle();
      await shot(`667-${l}-defeat`);
      await click('retry');
      await waitFor(`!document.querySelector('[data-qa="popup-defeat"]') && window.oakcrownQA.runner().state.result==='running'`, 20000);
      await qa(`for(const e of r.state.enemies){e.alive=false;e.hp=0;e.spawnAt=-1}; r.paused=false`);
      await waitFor(`document.querySelector('[data-qa="popup-victory"]')`, 40000);
      await settle();
      await shot(`667-${l}-victory`);
      if (await chrome.evaluate(`!!document.querySelector('[data-qa="story-skip"]')`)) {
        await click('story-skip');
        await shot(`667-${l}-victory-card`);
      }
    }
    await seed(null);
  },
  async 'p4-lobby'() {
    await resize(390, 844);
    await seed(fullSave);
    await open('?lang=vi&chapter=1&tod=0.3');
    await shot('lobby-shards-day');
    await open('?lang=vi&chapter=6&tod=0.82');
    await shot('lobby-shards-night');
    await click('hero');
    await shot('hero-1');
    await scrollModal(700);
    await shot('hero-2');
    await scrollModal(1500);
    await shot('hero-3');
    await click('close');
    await click('codex');
    await shot('codex-lore');
    await scrollModal(1100);
    await shot('codex-shards');
    await scrollModal(1900);
    await shot('codex-bestiary');
    await seed(null);
    await open('?lang=vi&chapter=1');
    await shot('lobby-new-player');
  },
  async 'p4-story'() {
    await resize(390, 844);
    for (const c of [1, 2, 3, 4, 5, 6]) {
      await open(`?lang=vi&story=${c}`);
      for (let i = 0; i < 6; i++) {
        await shot(`story-c${c}-${i}`);
        const label = await chrome.evaluate(`document.querySelectorAll('.story__dots')[0].textContent`);
        const left = label.split(' ').length - 1 - label.split(' ').indexOf('●');
        if (!left) break;
        await click('story-next');
      }
    }
  },
  async 'p4-runes'() {
    for (const [w, h] of [[390, 844], [844, 390]]) {
      await resize(w, h);
      await open('?runes=1&lang=vi');
      await shot(`runes-${w}`);
      await click('rune-0');
      await sleep(2800);
      await shot(`runes-picked-${w}`);
    }
  },
  async 'p4-heroes'() {
    await resize(390, 844);
    for (const h of ['tram_son', 'mien_lac', 'ngan_da']) {
      await night(`night=1&level=4&hero=${h}`, 7);
      await shot(`hero-night-${h}`);
      await qa(`const s=r.state; s.hero.rage=100; s.hero.roarCooldown=0; r.qaStep(0.5,'roar')`);
      await shot(`hero-skill-${h}`);
    }
    await resize(844, 390);
    await night('night=1&level=4&hero=mien_lac', 6);
    await qa(`r.qaStep(0.3,'trap')`);
    await shot('hero-land-mien');
  },
  async 'p4-bosses'() {
    for (const [w, h] of [[390, 844], [1024, 768]]) {
      await resize(w, h);
      for (const b of [2, 3, 4, 5, 6]) {
        await openNight(`boss=${b}`);
        await until('s.boss&&s.boss.alive', { keep: true });
        // đưa Boss ra giữa sân để thấy trọn mô hình
        await qa(`const s=r.state; for(let i=0;i<20;i++){${keepAlive} r.qaStep(0.1)} const b=s.boss; b.x=Math.sign(b.x)*(Math.abs(b.x)>2?9:0); b.z=Math.abs(b.z)>2?Math.sign(b.z)*9:0; b.state='walk'; b.stun=0; b.special=0.05; s.hero.down=0; s.hero.x=b.x*0.6+2.2; s.hero.z=b.z*0.6; for(let i=0;i<4;i++){${keepAlive} r.qaStep(0.1)}`);
        await sleep(1600);
        await shot(`boss${b}-${w}`);
        if (b === 4) {
          await qa(`const s=r.state; s.boss.special=0; s.boss.state='walk'; s.boss.stun=0; r.qaStep(0.3)`);
          await shot(`boss4-windup-${w}`);
          await qa(`${keepAlive.replace(/s\./g, 'r.state.')} r.qaStep(2.1)`);
          await shot(`boss4-frozen-${w}`);
        }
        if (b === 6) {
          await qa(`const s=r.state; s.boss.hp=s.boss.maxHp*0.5; s.boss.special=0; r.qaStep(0.1); s.boss.special=0; for(let i=0;i<22;i++){${keepAlive} r.qaStep(0.1)}`);
          await shot(`boss6-lock-${w}`);
          await qa(`const s=r.state; s.boss.hp=0.5; s.castleHp=s.castleMax; const e=s.boss; s.hero.x=e.x+1.2; s.hero.z=e.z; s.hero.down=0; for(let i=0;i<8&&s.result==='running';i++){r.qaStep(0.1,'attack')}`);
          for (let i = 0; i < 6; i++) await qa(`r.qaStep(0.1)`);
          await shot(`boss6-light-${w}`);
        }
      }
    }
  },
  async 'p4-modes'() {
    await seed(fullSave);
    for (const [w, h] of [[375, 667], [390, 844], [844, 390], [768, 1024], [1024, 768]]) {
      await resize(w, h);
      for (const mode of ['endless', 'daily']) {
        await open(`?lang=vi&mode=${mode}`);
        await shot(`${mode}-${w}x${h}`);
        await click('mode-start');
        if (mode === 'daily') await waitFor(`document.querySelector('.nighthud')`, 30000);
        await sleep(mode === 'daily' ? 2500 : 600);
        await settle();
        await shot(`${mode}-play-${w}x${h}`);
      }
      await open('?lang=vi&chapter=2');
      await click('stage-card');
      await shot(`map-${w}x${h}`);
    }
    await seed(null);
  },
  async 'p4-i18n'() {
    await resize(375, 667);
    await seed(fullSave);
    for (const l of ['vi', 'de', 'ja', 'th']) {
      await open(`?lang=${l}&chapter=5`);
      await shot(`i18n-${l}-lobby`);
      await click('hero');
      await shot(`i18n-${l}-hero`);
      await click('close');
      await click('codex');
      await shot(`i18n-${l}-codex`);
      await click('close');
      await open(`?lang=${l}&story=4`);
      await shot(`i18n-${l}-story`);
      await open(`?lang=${l}&runes=1`);
      await shot(`i18n-${l}-runes`);
      for (const mode of ['endless', 'daily']) {
        await open(`?lang=${l}&mode=${mode}`);
        await shot(`i18n-${l}-${mode}`);
      }
      await night('night=1&level=4&hero=ngan_da', 5, l);
      await shot(`i18n-${l}-night`);
      await click('pause');
      await shot(`i18n-${l}-pause`);
    }
    await seed(null);
  },
  async 'phone-flow'() {
    await resize(390, 844);
    await open('?lang=vi&tod=0.6');
    await shot('390-entry-dusk');
    await open('?lang=vi');
    await shot('390-entry-night');
    await click('enter');
    await waitFor(`document.querySelector('[data-qa="story-skip"]')`, 20000);
    await shot('390-intro');
    await click('story-skip');
    await shot('390-lobby');
    for (const c of [2, 3, 5, 6]) {
      await click('stage-card');
      await click(`chapter-${c}`);
      await click('close');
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
    await openNight('night=1&chapter=4');
    await until(`s.shots.some(x=>x.alive&&x.hostile)`, { hero: [3, -6], keep: true });
    await shot('390-stag');
  },
  async 'flow'() {
    await resize(844, 390);
    await seed(null);
    await open('?day=1&qa=1&lang=vi');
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
    await chrome.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 150, y: 280 }] });
    await chrome.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 150, y: 225 }] });
    await sleep(1500);
    await shot('844-flow-joystick');
    const z = await chrome.evaluate(`window.oakcrownQA.runner().state.hero.z`);
    await chrome.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    if (!(z < 5.6)) throw new Error(`joystick không di chuyển: z=${z}`);
    await chrome.evaluate(`(()=>{const s=window.oakcrownQA.runner().state; for(const e of s.enemies){e.alive=false;e.hp=0;e.spawnAt=-1}})()`);
    await waitFor(`document.querySelector('.daybar') && document.querySelector('.banner')`, 40000);
    await shot('844-flow-dawn');
  },
  async 'repair'() {
    await resize(375, 667);
    await openNight('night=1&level=5&night=1');
    const [ruined, hurt] = await chrome.evaluate(`window.oakcrownQA.runner().state.structures.slice(0,2).map(t=>t.plot)`);
    await qa(`const s=r.state; const [a,b]=s.structures; a.hp=0; b.hp=b.maxHp*0.4; for(const e of s.enemies){e.alive=false;e.hp=0;e.spawnAt=-1}; r.paused=false`);
    // đêm thắng mở bảng chọn Thẻ Cổ Ngữ trước khi về pha ngày
    await waitFor(`document.querySelector('[data-qa="runes"]')`, 40000);
    await click('rune-0');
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
      await open('?day=1&chapter=3&qa=1&lang=vi');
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
    await open('?day=1&chapter=3&night=2&qa=1&lang=vi');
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
  /* ---------- Prompt 5 ---------- */
  async 'p5-oak'() {
    for (const [w, h] of SIZES) {
      await resize(w, h);
      await seed({ crowns: 2400, seeds: 60 });
      await open('?oak=1&lang=vi');
      await fits(`oak-${w}`);
      await shot(`oak-${w}x${h}`);
    }
    await resize(1280, 720);
    await seed({ crowns: 2400, seeds: 60 });
    await open('?oak=1&lang=vi&tod=0.28');
    await click('close');
    await shot('tree-day-lv0');
    await click('oak');
    for (const id of ['roots', 'bark', 'bow', 'flame', 'blood', 'lore']) await click(`oak-buy-${id}`);
    await click('close');
    await shot('tree-day-lv1');
    await click('oak');
    for (let i = 0; i < 2; i++) for (const id of ['roots', 'bark', 'bow', 'flame', 'blood', 'lore']) await click(`oak-buy-${id}`);
    await shot('oak-lv3');
    await click('close');
    await shot('tree-day-lv3');
    await click('cycle').catch(() => {});
    await resize(844, 390);
    await settle();
    await shot('tree-844-lv3');
    await click('cycle');
    await click('cycle');
    await settle();
    await shot('tree-844-lv3-night');
    await click('oak');
    await click('oak-reset');
    const money = await chrome.evaluate(`document.querySelector('[data-qa="oak-crowns"]').textContent + document.querySelector('[data-qa="oak-seeds"]').textContent`);
    if (!money.includes('2400') || !money.includes('60')) problems.push('đặt lại không hoàn đủ: ' + money);
  },
  async 'p5-settings'() {
    for (const [w, h] of SIZES) {
      await resize(w, h);
      await seed({});
      await open('?chapter=1&tod=0.28&lang=' + (w === 844 ? 'de' : 'vi'));
      await click('settings');
      await fits(`settings-${w}`);
      await shot(`settings-${w}x${h}`);
    }
    await click('set-showFps');
    await click('quality-low');
    await click('close');
    await sleep(1200);
    await shot('fps-low');
    const state = await chrome.evaluate(`document.querySelector('[data-qa="fps"]')?.textContent + ' tier=' + document.querySelector('canvas').dataset.tier`);
    console.log(state);
    if (!/FPS tier=low/.test(state)) problems.push('FPS / chất lượng: ' + state);
  },
  async 'p5-lang'() {
    for (const [query, lang] of [['country=JP', 'ja'], ['lang=de', 'de'], ['country=TH', 'th']]) {
      for (const [w, h] of [[667, 375], [844, 390]]) {
        await resize(w, h);
        await seed({ unlockedLevel: 16, seenStoryIds: ['c1_in'] });
        await open(`?${query}`);
        await waitFor(`document.documentElement.lang === '${lang}'`, 20000);
        const chunks = await chrome.evaluate(`performance.getEntriesByType('resource').map(e=>e.name.split('/').pop()).filter(n=>/^(ja|ko|zh-CN|zh-TW|th|id|fr|de|es|pt)-/.test(n)).join()`);
        if (!chunks.startsWith(lang + '-') || chunks.includes(',')) problems.push(`${query}: tải chunk ${chunks}`);
        else console.log(query, chunks);
        await shot(`lang-${lang}-${w}-entry`);
        await click('enter');
        await shot(`lang-${lang}-${w}-lobby`);
        await click('oak');
        await fits(`oak-${lang}-${w}`);
        await shot(`lang-${lang}-${w}-oak`);
        await click('close');
        await click('settings');
        await fits(`settings-${lang}-${w}`);
        await shot(`lang-${lang}-${w}-settings`);
        await click('close');
      }
    }
  },
  async 'p5-rotate'() {
    await resize(390, 844);
    await open('?lang=vi', { rotate: true });
    if (!(await chrome.evaluate(`!!document.querySelector('[data-qa="rotate"]')`))) problems.push('mất RotateOverlay');
    await shot('rotate-390');
  },
  async 'p5-capture'() {
    await resize(390, 844);
    await seed({ unlockedLevel: 26 });
    const go = async (query) => {
      await chrome.send('Page.navigate', { url: base + query });
      await sleep(600);
      await waitFor(`document.querySelector('[data-qa="capture"]')`);
    };
    const at = async (phase, clock, name) => {
      await waitFor(`(()=>{const c=document.querySelector('[data-qa="capture"]');return c.dataset.phase==='${phase}'&&+c.dataset.clock>=${clock}})()`);
      // Space: đóng băng khung để chụp
      await key('Space', ' ');
      await sleep(1500);
      const bad = await chrome.evaluate(`(()=>{const b=document.querySelector('[data-qa="capture"]').getBoundingClientRect();
        const extra=document.querySelectorAll('.topbar,.dock,.nighthud,.daybar,[data-qa="rotate"]').length;
        return (Math.abs(b.width/b.height-9/16)>0.005?'tỉ lệ '+b.width+'x'+b.height:'')+(extra?' còn HUD '+extra:'')})()`);
      if (bad) problems.push(`${name}: ${bad}`);
      await shot(name);
      await key('Space', ' ');
    };
    await go('?capture=1&scene=dusk&lang=vi');
    await at('dusk', 1.4, 'cap-dusk');
    await at('dusk', 3.8, 'cap-dusk-cave');
    await at('night', 7.5, 'cap-dusk-night');
    await at('sunrise', 12.5, 'cap-dusk-sunrise');
    await go('?capture=1&scene=boss&chapter=5&lang=vi');
    await at('night', 5, 'cap-boss');
    await at('sunrise', 13, 'cap-boss-sunrise');
    await go('?capture=1&scene=sunrise&clean=1&lang=vi');
    await at('sunrise', 6, 'cap-sunrise-clean');
    if (await chrome.evaluate(`!!document.querySelector('.capture__badge')`)) problems.push('clean=1 còn logo');
  },
  async 'p5-shards'() {
    await resize(1024, 768);
    for (const [name, progress] of [['ch3', { unlockedLevel: 16 }], ['ch4', { unlockedLevel: 21 }], ['ch6', { unlockedLevel: 30, levelStars: { 30: 3 } }]]) {
      await seed(progress);
      await open('?lang=vi&tod=0.28&chapter=1');
      await shot(`shards-${name}`);
    }
    await seed({ unlockedLevel: 16 });
    await resize(667, 375);
    await open('?lang=vi&tod=0.28&chapter=3');
    await click('codex');
    await chrome.evaluate(`document.querySelector('[data-qa="torn"]').scrollIntoView({block:'center'})`);
    await sleep(400);
    await shot('codex-torn');
  },
  async 'p5-rune'() {
    await resize(667, 375);
    await seed({ oakUpgrades: { lore: 3 } });
    await open('?runes=1&lang=vi');
    await shot('rune-reroll');
    await click('reroll');
    await shot('rune-rerolled');
  },
  async 'p5-night'() {
    await resize(844, 390);
    await seed({});
    await openNight('night=1&level=25');
    await advance(9);
    await qa(`const s=r.state; s.hero.rage=100; r.qaStep(0.05,'roar')`);
    await sleep(900);
    await shot('night-roar');
    await open('?day=1&level=3&lang=vi');
    await click('story-skip').catch(() => {});
    await shot('day-fx');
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
