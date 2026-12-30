import { ENEMIES, SYNERGIES } from '../game/catalog';
import { DIRS, type Warning } from '../game/daySim';
import type { CaveDir } from '../game/types';
import type { DayController } from '../screens/useDayController';
import { useI18n } from '../i18n';
import { Glyph, Icon } from './Icons';
import { SheetHead } from './sheetParts';

export function RadarPanel({ day }: { day: DayController }) {
  const { m } = useI18n();
  const wave = day.wave!;
  return (
    <section className="sheet sheet--day" data-qa="radar-panel">
      <SheetHead title={m.day.radar} onClose={day.closeSheet} />
      <div className="sheet__body">
        <DefenseReport day={day} />
        {DIRS.map((dir) => {
          const groups = wave.groups.filter((g) => g.dir === dir);
          const boss = wave.boss?.dir === dir;
          const open = groups.length > 0 || boss;
          return (
            <button key={dir} className={`btn dirRow${open ? ' dirRow--alert' : ''}`} disabled={!open} onClick={() => day.lookAt(dir)} data-qa={`dir-${dir}`}>
              <b>{m.day[dir]}</b>
              <span>
                {open ? (
                  <>
                    {groups.map((g, i) => (
                      <span key={g.enemy} className="dirRow__foe">
                        {i > 0 && '  ·  '}
                        <Glyph emoji={ENEMIES[g.enemy].icon} /> {m.enemies[g.enemy]} ×{g.count}
                      </span>
                    ))}
                    {boss && (
                      <span className="dirRow__foe">
                        {groups.length > 0 && '  ·  '}
                        <Icon name="crown" /> {bossName(m, wave.boss!.id)}
                      </span>
                    )}
                  </>
                ) : (
                  m.day.safe
                )}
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

/** Phòng thủ so với mối đe dọa đêm nay, kèm cảnh báo cụ thể. */
function DefenseReport({ day }: { day: DayController }) {
  const { m } = useI18n();
  const wave = day.wave!;
  const max = Math.max(wave.threatPower, wave.defensePower, 1);
  const bar = (label: string, value: number, kind: string) => (
    <div className={`meter meter--${kind}`}>
      <span>{label}</span>
      <i><em style={{ width: `${(value / max) * 100}%` }} /></i>
      <b>{Math.round(value)}</b>
    </div>
  );
  // "đủ lực" chỉ nói khi tổng phòng thủ cũng đủ
  const shown = wave.defensePower >= wave.threatPower ? wave.warnings : wave.warnings.filter((w) => w.kind !== 'ready');
  return (
    <>
      {bar(m.day.defense, wave.defensePower, 'def')}
      {bar(m.day.threat, wave.threatPower, 'threat')}
      <ul className="warnings">
        {shown.map((w, i) => (
          <li key={i} className={w.kind === 'ready' ? 'ok' : ''}>
            <Icon name={w.kind === 'ready' ? 'check' : 'warn'} /> {warningText(w, m)}
          </li>
        ))}
      </ul>
    </>
  );
}
