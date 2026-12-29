import type { UiKey } from '../i18n/types';
import { useI18n } from '../i18n';
import type { StatKey } from '../game/types';

export const STAT_LABEL: Record<StatKey, UiKey> = { income: 'statIncome', damage: 'statDamage', block: 'statBlock', aura: 'statAura', hold: 'statHold' };

export function SheetHead({ title, onClose }: { title: string; onClose: () => void }) {
  const { t } = useI18n();
  return (
    <header className="sheet__head">
      <strong>{title}</strong>
      <button className="btn btn--icon" onClick={onClose} aria-label={t('close')} data-qa="close-sheet">✕</button>
    </header>
  );
}
