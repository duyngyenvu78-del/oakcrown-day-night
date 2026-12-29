import { ENEMIES, SYNERGIES } from '../game/catalog';
import { DIRS, type Warning } from '../game/daySim';
import type { CaveDir } from '../game/types';
import type { DayController } from '../screens/useDayController';
import { useI18n } from '../i18n';
import { SheetHead } from './sheetParts';

export function RadarPanel({ day }: { day: DayController }) {
  const { m } = useI18n();
  const wave = day.wave!;
  return (
    <section className="sheet sheet--day" data-qa="radar-panel">
      <SheetHead title={m.day.radar} onClose={day.closeSheet} />
      <div className="sheet__body">
        {DIRS.map((dir) => {
          const groups = wave.groups.filter((g) => g.dir === dir);
          const boss = wave.boss?.dir === dir;
          const open = groups.length > 0 || boss;
          return (
            <button key={dir} className={`btn dirRow${open ? ' dirRow--alert' : ''}`} disabled={!open} onClick={() => day.lookAt(dir)} data-qa={`dir-${dir}`}>
              <b>{m.day[dir]}</b>
              <span>
                {open
                  ? [...groups.map((g) => `${ENEMIES[g.enemy].icon} ${m.enemies[g.enemy]} ×${g.count}`), ...(boss ? [`👑 ${bossName(m, wave.boss!.id)}`] : [])].join('  ·  ')
                  : m.day.safe}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

const BOSS_BIOME = {
  iron_fang: 'oak_spring', night_dancer: 'sakura_valley', smoke_monkey: 'autumn_blaze',
  frost_stag: 'observatory_ridge', black_crow: 'frost_peak', eclipse_beast: 'eclipse_finale',
} as const;
type Messages = ReturnType<typeof useI18n>['m'];
const bossName = (m: Messages, id: keyof typeof BOSS_BIOME) => m.chapters[BOSS_BIOME[id]][2];

export function SynergyPanel({ day }: { day: DayController }) {
  const { t, m } = useI18n();
  const { links, alliance } = day.synergies!;
  const active = SYNERGIES.filter((s) => (s.id === 'oak_alliance' ? alliance : links.some((l) => l.id === s.id)));
  return (
    <section className="sheet sheet--day" data-qa="synergy-panel">
      <SheetHead title={t('synergyTitle')} onClose={day.closeSheet} />
      <div className="sheet__body">
        {active.length === 0 && <p>{m.day.synergyNone}</p>}
        {active.map((s) => (
          <article key={s.id} className="branch branch--a">
            <h4>{m.synergies[s.id][0]}</h4>
            <p>{m.synergies[s.id][1]}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export function warningText(w: Warning, m: Messages): string {
  const fill = (s: string, dir: CaveDir) => s.replace('{dir}', m.day[dir]);
  switch (w.kind) {
    case 'air':
      return m.day.warnAir;
    case 'block':
      return fill(m.day.warnBlock, w.dir);
    case 'boss':
      return m.day.warnBoss;
    case 'weak':
      return m.day.warnWeak;
    case 'ready':
      return fill(m.day.ready, w.dir);
  }
}

export function NightReadyCard({ day, onReplay }: { day: DayController; onReplay: () => void }) {
  const { m } = useI18n();
  const battle = day.battle!;
  const wave = day.wave!;
  const max = Math.max(wave.threatPower, wave.defensePower, 1);
  const last = battle.nightNumber >= battle.totalNights;
  const bar = (label: string, value: number, kind: string) => (
    <div className={`meter meter--${kind}`}>
      <span>{label}</span>
      <i><em style={{ width: `${(value / max) * 100}%` }} /></i>
      <b>{value}</b>
    </div>
  );
  const bad = wave.warnings.filter((w) => w.kind !== 'ready');
  // "đủ lực" chỉ nói khi tổng phòng thủ cũng đủ
  const shown = wave.defensePower >= wave.threatPower ? wave.warnings : bad;
  return (
    <section className="sheet sheet--day night" data-qa="night-card">
      <header className="sheet__head">
        <strong>🌙 {m.day.nightReady.replace('{n}', String(battle.nightNumber))}</strong>
        {last && <small>{m.day.lastNight}</small>}
      </header>
      <div className="sheet__body">
        {bar(m.day.defense, wave.defensePower, 'def')}
        {bar(m.day.threat, wave.threatPower, 'threat')}
        <ul className="warnings">
          {shown.map((w, i) => (
            <li key={i} className={w.kind === 'ready' ? 'ok' : ''}>
              {w.kind === 'ready' ? '✅' : '⚠️'} {warningText(w, m)}
            </li>
          ))}
        </ul>
        {!last && battle.courageBonusGold > 0 && <p className="facts__buff">{m.day.courageGain.replace('{n}', `🍓 ${battle.courageBonusGold}`)}</p>}
      </div>
      <div className="sheet__actions">
        <button className="btn sheet__demolish" onClick={day.reopen} data-qa="rearrange">{m.day.rearrange}</button>
        <button className="btn btn--primary sheet__go" onClick={last ? onReplay : day.nextDawn} data-qa="next-dawn">
          {last ? m.day.replay : m.day.nextDawn}
        </button>
      </div>
    </section>
  );
}
