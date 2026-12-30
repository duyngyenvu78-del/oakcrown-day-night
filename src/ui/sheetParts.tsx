import type { ReactNode } from 'react';
import type { UiKey } from '../i18n/types';
import { useI18n } from '../i18n';
import { Icon } from './Icons';
import type { StatKey } from '../game/types';

export const STAT_LABEL: Record<StatKey, UiKey> = { income: 'statIncome', damage: 'statDamage', block: 'statBlock', aura: 'statAura', hold: 'statHold' };

export function SheetHead({ title, onClose }: { title: ReactNode; onClose: () => void }) {
  const { t } = useI18n();
  return (
    <header className="sheet__head">
      <strong>{title}</strong>
      <button className="btn btn--icon" onClick={onClose} aria-label={t('close')} data-qa="close-sheet"><Icon name="close" /></button>
    </header>
  );
}

/** giá xây/nâng: Quả Mọng và Gỗ */
export const Price = ({ gold, wood }: { gold: number; wood: number }) => (
  <span className="price">
    <Icon name="berry" /> {gold}
    {wood > 0 && <> · <Icon name="wood" /> {wood}</>}
  </span>
);
