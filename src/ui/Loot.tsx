// Mảnh giao diện dùng chung cho ví, phần thưởng và ô vật phẩm.
import { parseKey, type ItemKey, type Slot, type TemplateId } from '../game/gear';
import { CURRENCIES, type Currency, type Loot } from '../game/rewards';
import { useI18n } from '../i18n';
import { Icon, type IconName } from './Icons';

export const CURRENCY_ICON: Record<Currency, IconName> = { gold: 'coin', gems: 'gem', chestKeys: 'key', silverKeys: 'key', upgradeDust: 'dust', passPoints: 'ticket' };
export const SLOT_ICON: Record<Slot, IconName> = { weapon: 'sword', crown: 'crown', cloak: 'cloak', ring: 'ring', boots: 'boots', relic: 'lantern' };
export const ITEM_ICON: Record<TemplateId, IconName> = {
  oak_bow: 'bow', dawn_blade: 'sword', leaf_helm: 'helm', sunstone_crown: 'crown', autumn_cloak: 'cloak', frost_cloak: 'cloak',
  amber_ring: 'ring', root_ring: 'ring', wolf_boots: 'boots', moss_boots: 'boots', sun_lantern: 'lantern', oak_horn: 'horn',
};

/** 12345 → 12.3K để ví luôn nằm một dòng */
export const short = (n: number) => (n < 10000 ? String(n) : `${Math.floor(n / 100) / 10}K`);

export function Wallet({ currency, value }: { currency: Currency; value: number }) {
  const { m } = useI18n();
  const name = m.kingdom[currency === 'upgradeDust' ? 'dust' : currency];
  return (
    <span className={`chip cur cur--${currency}`} title={name} aria-label={`${name}: ${value}`} data-qa={`wallet-${currency}`}>
      <Icon name={CURRENCY_ICON[currency]} />
      {short(value)}
    </span>
  );
}

export function ItemTile({ item, count, children }: { item: ItemKey; count?: number; children?: React.ReactNode }) {
  const { tpl, rarity } = parseKey(item);
  return (
    <span className={`tile r-${rarity}`}>
      <Icon name={ITEM_ICON[tpl]} />
      {count !== undefined && count > 1 && <b>×{count}</b>}
      {children}
    </span>
  );
}

export function LootList({ loot }: { loot: Loot }) {
  const { m } = useI18n();
  return (
    <ul className="loot">
      {CURRENCIES.map((c) => {
        const n = loot[c];
        const name = m.kingdom[c === 'upgradeDust' ? 'dust' : c];
        return n ? (
          <li key={c} className={`cur cur--${c}`} title={name} aria-label={`${name}: ${n}`}>
            <Icon name={CURRENCY_ICON[c]} />
            {short(n)}
          </li>
        ) : null;
      })}
      {loot.items?.map((key, i) => {
        const { tpl, rarity } = parseKey(key);
        const name = `${m.items[tpl]} (${m.rarities[rarity]})`;
        return (
          <li key={i} title={name} aria-label={name}>
            <ItemTile item={key} />
          </li>
        );
      })}
      {loot.hero && (
        <li className="loot__hero">
          <Icon name="rabbit" />
          {m.heroes[loot.hero][0]}
        </li>
      )}
    </ul>
  );
}
