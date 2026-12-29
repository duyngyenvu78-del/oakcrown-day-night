import { useI18n } from '../i18n';
import { Modal } from './Modal';

export function GuideModal({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const steps = [['🏗️', 'guide1Title', 'guide1'], ['🌙', 'guide2Title', 'guide2'], ['🌳', 'guide3Title', 'guide3'], ['🔭', 'guide4Title', 'guide4']] as const;
  return (
    <Modal title={t('guide')} onClose={onClose}>
      <ol className="cards">
        {steps.map(([icon, title, body]) => (
          <li key={title} className="card card--row">
            <span className="big" aria-hidden="true">{icon}</span>
            <div><h4>{t(title)}</h4><p>{t(body)}</p></div>
          </li>
        ))}
      </ol>
    </Modal>
  );
}
