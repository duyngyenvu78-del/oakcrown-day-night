import { useI18n } from '../i18n';
import { Modal } from './Modal';

export function PrivacyModal({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  return (
    <Modal title={t('privacyTitle')} onClose={onClose}>
      <p>{t('privacy1')}</p>
      <p>{t('privacy2')}</p>
      <p>{t('privacy3')}</p>
      <p><a className="link" href="./privacy.html" target="_blank" rel="noreferrer">{t('privacyFull')}</a></p>
    </Modal>
  );
}
