import { useI18n } from '../i18n';
import { Icon } from './Icons';
import { Modal } from './Modal';

export function GuideModal({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const steps = [['hammer', 'guide1Title', 'guide1'], ['moon', 'guide2Title', 'guide2'], ['oak', 'guide3Title', 'guide3'], ['eye', 'guide4Title', 'guide4']] as const;
  return (
    <Modal title={t('guide')} icon="help" onClose={onClose}>
      <ol className="cards">
        {steps.map(([icon, title, body]) => (
          <li key={title} className="card card--row">
            <span className="big" aria-hidden="true"><Icon name={icon} /></span>
            <div><h4>{t(title)}</h4><p>{t(body)}</p></div>
          </li>
        ))}
      </ol>
    </Modal>
  );
}
