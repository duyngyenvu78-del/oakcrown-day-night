import { BUILDING_ICONS } from '../game/catalog';
import { buildingDef, demolishRefund, plotStats, repairCost } from '../game/daySim';
import type { DayController } from '../screens/useDayController';
import { useI18n } from '../i18n';
import { Glyph, Icon } from './Icons';
import { Price, SheetHead, STAT_LABEL } from './sheetParts';

const ROLE = { income: 'sprout', damage: 'swords', block: 'shield', aura: 'spark', hold: 'link' } as const;

export function UpgradeSheet({ day }: { day: DayController }) {
  const { t, m } = useI18n();
  const battle = day.battle!;
  const plot = day.selected!;
  const placed = battle.plots[plot]!;
  const def = buildingDef(placed.id);
  const [name, desc, aName, aDesc, bName, bDesc] = m.buildings[placed.id];
  const now = plotStats(placed, plot);
  const stat = t(STAT_LABEL[def.statKey]);
  const back = demolishRefund(placed);
  const hurt = placed.hp < placed.maxHp;
  const ruined = placed.hp <= 0;
  const mend = repairCost(battle, plot);
  const title = placed.level === 3 ? (placed.branch === 'b' ? bName : aName) : name;
  const price = (gold: number, wood: number) => <Price gold={gold} wood={wood} />;
  const poor = (gold: number, wood: number) => (battle.gold < gold || battle.wood < wood ? ' is-poor' : '');
  const arrow = (label: string, a: number, b: number) => (
    <li>
      {label} <b>{a}</b>
      {b !== a && <> → <b className="up">{b} {b > a ? '↑' : '↓'}</b></>}
    </li>
  );

  return (
    <section className="sheet sheet--day" data-qa="upgrade-sheet">
      <SheetHead title={<><Glyph emoji={BUILDING_ICONS[placed.id]} /> {title} · {t(placed.level === 1 ? 'lv1' : placed.level === 2 ? 'lv2' : 'lv3')}</>} onClose={day.closeSheet} />
      <div className="sheet__body">
        {hurt && (
          <div className="hpline">
            <span>{ruined ? <><Icon name="warn" /> {m.night.ruined}</> : `${t('statHp')} ${placed.hp}/${placed.maxHp}`}</span>
            <i><em style={{ width: `${(placed.hp / placed.maxHp) * 100}%` }} /></i>
            <button className={`btn branch__go${battle.wood < mend ? ' is-poor' : ''}`} onClick={day.repair} data-qa="repair">
              <Icon name="hammer" /> {m.night.repair} · <Icon name="wood" /> {mend}
            </button>
          </div>
        )}
        {!ruined && placed.level === 1 && (
          <>
            <p className="sheet__desc">{desc}</p>
            <ul className="facts facts--compare">
              {arrow(t('statHp'), now.hp, plotStats({ id: placed.id, level: 2 }, plot).hp)}
              {arrow(stat, now.stat, plotStats({ id: placed.id, level: 2 }, plot).stat)}
            </ul>
          </>
        )}
        {!ruined && placed.level === 2 && (
          <>
            <h3 className="sheet__evo">{m.day.evolve}</h3>
            <div className="branches">
              {def.branches.map((br) => {
                const next = plotStats({ id: placed.id, level: 3, branch: br.slot }, plot);
                return (
                  <article className={`branch branch--${br.slot}`} key={br.slot}>
                    <small><Icon name={ROLE[def.statKey]} /> {t(br.slot === 'a' ? 'branchA' : 'branchB')}</small>
                    <h4>{br.slot === 'a' ? aName : bName}</h4>
                    <p>{br.slot === 'a' ? aDesc : bDesc}</p>
                    <button className={`btn branch__go${poor(br.cost, br.wood)}`} onClick={() => day.upgrade(br.slot)} data-qa={`branch-${br.slot}`}>
                      {price(br.cost, br.wood)}
                    </button>
                    <ul className="facts">
                      {arrow(t('statHp'), now.hp, next.hp)}
                      {arrow(stat, now.stat, next.stat)}
                    </ul>
                  </article>
                );
              })}
            </div>
          </>
        )}
        {!ruined && placed.level === 3 && (
          <>
            <p className="sheet__desc">{placed.branch === 'b' ? bDesc : aDesc}</p>
            <ul className="facts">
              <li>{t('statHp')} <b>{now.hp}</b></li>
              <li>{stat} <b>{now.stat}</b></li>
              <li className="facts__buff">{m.day.maxed}</li>
            </ul>
          </>
        )}
      </div>
      <div className="sheet__actions">
        {!ruined && placed.level === 1 && (
          <button className={`btn btn--primary sheet__go${poor(def.cost[1], def.wood[1])}`} onClick={() => day.upgrade()} data-qa="upgrade">
            {m.day.upgrade}
            {price(def.cost[1], def.wood[1])}
          </button>
        )}
        <button className="btn sheet__demolish" onClick={day.demolish} data-qa="demolish">
          {m.day.demolish}
          {price(back.gold, back.wood)}
        </button>
      </div>
    </section>
  );
}
