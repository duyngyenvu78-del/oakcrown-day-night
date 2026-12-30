import { BUILDING_ICONS, BUILDINGS } from '../game/catalog';
import { Glyph, Icon } from './Icons';
import type { BuildingId } from '../game/types';
import { useI18n } from '../i18n';
import type { UiKey } from '../i18n/types';

const STAT_KEY: Record<string, UiKey> = { income: 'statIncome', damage: 'statDamage', block: 'statBlock', aura: 'statAura', hold: 'statHold' };

export function PlotBlueprintSheet({ plot, building, onBuilding, onClose }: { plot: number; building: BuildingId; onBuilding: (b: BuildingId) => void; onClose: () => void }) {
  const { t, m } = useI18n();
  const def = BUILDINGS.find((b) => b.id === building)!;
  const [name, desc, aName, aDesc, bName, bDesc] = m.buildings[building];
  const stat = t(STAT_KEY[def.statKey]!);
  const stats = (cost: number, wood: number, hp: number, value: number) => (
    <dl className="stats">
      <div><dt>{t('buildCost')}</dt><dd><Icon name="berry" /> {cost}{wood > 0 && <> <Icon name="wood" /> {wood}</>}</dd></div>
      <div><dt>{t('statHp')}</dt><dd>{hp}</dd></div>
      <div><dt>{stat}</dt><dd>{value}</dd></div>
    </dl>
  );
  return (
    <section className="sheet" aria-label={t('plot', { n: plot + 1 })}>
      <header className="sheet__head">
        <strong>{t('plot', { n: plot + 1 })} · {t(plot < 4 ? 'innerRing' : 'outerRing')}</strong>
        <button className="btn btn--icon" onClick={onClose} aria-label={t('close')} data-qa="close-sheet"><Icon name="close" /></button>
      </header>
      <div className="sheet__tabs" role="group">
        {BUILDINGS.map((b) => (
          <button key={b.id} className={`btn tab${b.core ? '' : ' tab--special'}`} aria-pressed={b.id === building} aria-label={m.buildings[b.id][0]} onClick={() => onBuilding(b.id)}>
            <Glyph emoji={BUILDING_ICONS[b.id]} />
          </button>
        ))}
      </div>
      <div className="sheet__body">
        <h2>{name} <small>{t(def.core ? 'coreBuilding' : 'specialBuilding')}</small></h2>
        <p>{desc}</p>
        {([0, 1] as const).map((i) => (
          <div className="tier" key={i}>
            <h3>{t(i ? 'lv2' : 'lv1')}</h3>
            {stats(def.cost[i], def.wood[i], def.hp[i], def.stat[i])}
          </div>
        ))}
        <h3 className="sheet__evo">{t('lv3')}</h3>
        <div className="branches">
          {def.branches.map((br) => (
            <article className={`branch branch--${br.slot}`} key={br.id}>
              <small>{t(br.slot === 'a' ? 'branchA' : 'branchB')}</small>
              <h4>{br.slot === 'a' ? aName : bName}</h4>
              <p>{br.slot === 'a' ? aDesc : bDesc}</p>
              {stats(br.cost, br.wood, br.hp, br.stat)}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
