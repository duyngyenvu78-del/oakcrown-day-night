import { phaseOf, PHASE_T } from '../game/timeCycle';
import { useI18n } from '../i18n';
import { Icon } from './Icons';

export const PHASES = [
  { id: 'day', icon: 'sun' },
  { id: 'dusk', icon: 'sunset' },
  { id: 'night', icon: 'moon' },
] as const;

export function PhaseButtons({ tod, onTod }: { tod: number; onTod: (t: number) => void }) {
  const { t } = useI18n();
  const phase = phaseOf(tod);
  return (
    <div className="phases" role="group" aria-label={t('timeOfDay')}>
      {PHASES.map((p) => (
        <button key={p.id} className="btn phases__btn" aria-pressed={phase === p.id} onClick={() => onTod(PHASE_T[p.id])} data-qa={`phase-${p.id}`}>
          <Icon name={p.icon} />
          <small>{t(p.id)}</small>
        </button>
      ))}
    </div>
  );
}
