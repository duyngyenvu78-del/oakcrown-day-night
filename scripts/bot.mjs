// Bot chơi thử dùng chung cho test và cân bằng: đuổi quái, tung chiêu khi cần, né vùng nguy hiểm.
export function bot(state, input) {
  const h = state.hero;
  let best = null;
  let d = Infinity;
  const casting = state.enemies.find((e) => e.alive && ['windup', 'stomp', 'blink', 'freeze'].includes(e.state) && e === state.boss);
  for (const e of state.enemies) {
    if (!e.alive || !e.revealed || e.kind === 'crow_shade') continue;
    const x = Math.hypot(e.x - h.x, e.z - h.z);
    if (x < d) [best, d] = [e, x];
  }
  const goal = casting ?? best;
  const gd = goal ? Math.hypot(goal.x - h.x, goal.z - h.z) : 0;
  const reach = Math.max(1.6, h.def.reach - 0.8);
  input.mx = goal && gd > reach ? (goal.x - h.x) / gd : 0;
  input.mz = goal && gd > reach ? (goal.z - h.z) / gd : 0;
  const near = state.enemies.filter((e) => e.alive && Math.hypot(e.x - h.x, e.z - h.z) < 6).length;
  input.roar = near >= 3 || (!!casting && gd < 5.5);
  input.rain = state.enemies.filter((e) => e.alive).length >= 4 || !!state.boss?.alive;
  input.dash = (casting?.state === 'freeze' && gd < 4) || false;
  input.trap = near >= 3;
  input.repair = state.castleHp < state.castleMax * 0.7;
}

/** Người chơi tằn tiện: chỉ dùng đúng tài nguyên của màn, xây theo một kế hoạch cố định. */
export function thriftyDay(sim, s) {
  const front = sim.waveOf(s).dirs;
  const side = front.includes('east') ? [4, 3] : front.includes('west') ? [6, 2] : [7, 3];
  const plan = [
    ['build', 0, 'berry_garden'], ['build', 7, 'owl_tower'], ['build', 6, 'thorn_fence'], ['build', 1, 'lumber_mill'], ['build', side[0], 'thorn_fence'], ['build', side[1], 'owl_tower'],
    ['up', 7], ['up', 0], ['build', 2, 'owl_tower'], ['up', side[1]], ['build', 5, 'bear_barracks'], ['up', 6], ['up', 1], ['up', 7, 'b'], ['up', side[0]], ['up', 2],
    ['build', 4, 'thorn_fence'], ['up', side[1], 'a'], ['up', 5], ['up', 0, 'b'], ['up', 2, 'b'], ['up', 6, 'b'], ['up', 4],
  ];
  for (let i = 0; i < 8; i++) if (s.plots[i]) s = sim.repairPlot(s, i).state;
  for (const [kind, plot, arg] of plan) {
    if (kind === 'build') {
      if (!s.plots[plot]) s = sim.buildOnPlot(s, plot, arg).state;
    } else if (s.plots[plot] && s.plots[plot].level < (arg ? 3 : 2) && (!arg || s.plots[plot].level === 2)) s = sim.upgradePlot(s, plot, arg).state;
  }
  return s;
}

/** Đánh trọn một màn (mọi đêm) với ngân sách thật. */
export function playLevel(sim, night, levelNumber, hero = 'xich_vi', seed = 1, oak) {
  let b = sim.createBattle(levelNumber, 1, oak);
  for (;;) {
    b = thriftyDay(sim, b);
    if (b.runeOffer) b = sim.chooseRune(b, b.runeOffer[0]);
    const ready = sim.finishDusk(sim.callNightEarly(b));
    const s = night.createNight(sim.startNightCombat(ready, hero), ready.gold, seed);
    const input = night.idleInput();
    for (let t = 0; t < 400 && s.result === 'running'; t += night.STEP) {
      bot(s, input);
      night.stepNightCombat(s, night.STEP, input);
      s.events.length = 0;
    }
    if (s.result !== 'won' || b.nightNumber >= b.totalNights) return { won: s.result === 'won', night: b.nightNumber, state: s };
    b = sim.startDay(sim.resolveNight(sim.beginNight(ready), night.nightOutcome(s)));
  }
}

/* ---------- `node scripts/bot.mjs`: đánh đủ 30 màn, in bảng cân bằng ----------
 * Thoát mã 1 chỉ khi có lỗi kỹ thuật (crash, trận không kết thúc). Thua là số liệu cân bằng, không phải lỗi. */
async function report() {
  const { createServer } = await import('vite');
  const root = new URL('..', import.meta.url).pathname;
  const server = await createServer({ root, configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true } });
  let broken = 0;
  try {
    const sim = await server.ssrLoadModule('/src/game/daySim.ts');
    const night = await server.ssrLoadModule('/src/game/night/nightSim.ts');
    const tree = await server.ssrLoadModule('/src/game/oakTree.ts');
    const { heroUnlocked } = await server.ssrLoadModule('/src/game/heroes.ts');
    const oakAt = (lv) => tree.oakMods(Object.fromEntries(tree.OAK_IDS.map((id) => [id, lv])));
    const SEEDS = [1, 2, 3];
    const run = (no, hero, oak) =>
      SEEDS.filter((seed) => {
        try {
          const r = playLevel(sim, night, no, hero, seed, oak);
          if (r.state.result === 'running') {
            broken++;
            console.log(`TREO  màn ${no} ${hero} seed ${seed}: quá 400 giây chưa ngã ngũ`);
          }
          return r.won;
        } catch (e) {
          broken++;
          console.log(`CRASH màn ${no} ${hero} seed ${seed}: ${e.stack?.split('\n').slice(0, 3).join(' | ')}`);
          return false;
        }
      }).length;
    console.log('Màn | Đại Thụ 0 | Lv.1 | Lv.3 | tướng tốt nhất khác (Lv.1)   — số trận thắng / 3 seed');
    const hard = [];
    for (let no = 1; no <= 30; no++) {
      const wins = [0, 1, 3].map((lv) => run(no, 'xich_vi', lv ? oakAt(lv) : undefined));
      const others = ['tram_son', 'mien_lac', 'ngan_da'].filter((h) => heroUnlocked(h, no)).map((h) => [h, run(no, h, oakAt(1))]);
      const best = others.sort((a, b) => b[1] - a[1])[0];
      const top = Math.max(wins[2], best?.[1] ?? 0);
      if (top < 2) hard.push(no);
      console.log(`${String(no).padStart(3)} | ${wins[0]}/3       | ${wins[1]}/3  | ${wins[2]}/3  | ${best ? `${best[0]} ${best[1]}/3` : '—'}`);
    }
    console.log(hard.length ? `Bot khó thắng (kể cả Đại Thụ Lv.3): màn ${hard.join(', ')} — cần người thật kiểm cảm giác.` : 'Bot thắng được cả 30 màn ở ít nhất một cấu hình.');
    console.log(`Lỗi kỹ thuật (treo/crash): ${broken}`);
  } finally {
    await server.close();
  }
  process.exit(broken ? 1 : 0);
}

if (process.argv[1]?.endsWith('bot.mjs')) await report();
