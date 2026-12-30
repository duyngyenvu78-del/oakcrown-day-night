import { BUILDING_ICONS, BUILDINGS } from '../game/catalog';
import { buildingDef, isInner, isUnlocked, plotStats, ringBuff } from '../game/daySim';
import type { DayController } from '../screens/useDayController';
import { useI18n } from '../i18n';
import { Glyph, Icon } from './Icons';
import { Price, SheetHead, STAT_LABEL } from './sheetParts';

export function BuildSheet({ day }: { day: DayController }) {
  const { t, m } = useI18n();
  const battle = day.battle!;
  const plot = day.selected!;
  const def = buildingDef(day.pick);
  const unlocked = isUnlocked(def.id, battle.chapterIndex);
  const stats = plotStats({ id: def.id, level: 1 }, plot);
  const buffed = ringBuff(def.id, plot) > 0;
  const [name, desc] = m.buildings[def.id];
  const poor = battle.gold < def.cost[0] || battle.wood < def.wood[0];

  return (
    <section className="sheet sheet--day" data-qa="build-sheet">
      <SheetHead title={`${t('plot', { n: plot + 1 })} · ${t(isInner(plot) ? 'innerRing' : 'outerRing')}`} onClose={day.closeSheet} />
      <div className="sheet__body">
        <div className="sheet__tabs" role="group" aria-label={m.day.chooseBuilding}>
          {BUILDINGS.map((b) => {
            const open = isUnlocked(b.id, battle.chapterIndex);
            return (
              <button
                key={b.id}
                className={`btn tab${b.core ? '' : ' tab--special'}`}
                aria-pressed={b.id === day.pick}
                aria-label={m.buildings[b.id][0]}
                disabled={!open}
                onClick={() => day.setPick(b.id)}
                data-qa={`pick-${b.id}`}
              >
                {open ? <Glyph emoji={BUILDING_ICONS[b.id]} /> : <Icon name="lock" />}
                {!open && <small>{t('chapterShort', { n: b.unlockChapter })}</small>}
              </button>
            );
          })}
        </div>
        <div>
          <h2>{name}</h2>
          <p className="sheet__desc">{desc}</p>
        </div>
        <ul className="facts">
          <li>{t('statHp')} <b>{stats.hp}</b></li>
          <li>{t(STAT_LABEL[def.statKey])} <b>{stats.stat}</b></li>
          {buffed && <li className="facts__buff">{isInner(plot) ? m.day.innerBuff : m.day.outerBuff}</li>}
        </ul>
      </div>
      <button className={`btn btn--primary sheet__go${poor ? ' is-poor' : ''}`} disabled={!unlocked} onClick={day.build} data-qa="build">
        {m.day.build}
        <Price gold={def.cost[0]} wood={def.wood[0]} />
      </button>
    </section>
  );
}
