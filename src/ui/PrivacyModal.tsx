import { useI18n } from '../i18n';
import { privacyUrl } from '../platform/native';
import { Modal } from './Modal';

export function PrivacyModal({ onClose }: { onClose: () => void }) {
  const { t, locale } = useI18n();
  return (
    <Modal title={t('privacyTitle')} onClose={onClose}>
      <p>{t('privacy1')}</p>
      <p>{t('privacy2')}</p>
      <p>{t('privacy3')}</p>
      <p><a className="link" href={privacyUrl(locale)} target="_blank" rel="noreferrer">{t('privacyFull')}</a></p>
    </Modal>
  );
}
