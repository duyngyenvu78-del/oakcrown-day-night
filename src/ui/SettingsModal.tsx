import type { ModalId } from '../App';
import type { SaveData } from '../game/types';
import { useI18n } from '../i18n';
import { NATIVE_NAMES } from '../i18n/types';
import { Modal } from './Modal';

interface Props {
  settings: SaveData['settings'];
  onChange: (s: SaveData['settings']) => void;
  onModal: (id: ModalId) => void;
  onClose: () => void;
}

export function SettingsModal({ settings, onChange, onModal, onClose }: Props) {
  const { t, locale } = useI18n();
  return (
    <Modal title={t('settings')} onClose={onClose}>
      <div className="rows">
        {(['sound', 'haptics', 'reducedMotion'] as const).map((key) => (
          <button key={key} className="btn row" role="switch" aria-checked={settings[key]} onClick={() => onChange({ ...settings, [key]: !settings[key] })}>
            <span>{t(key)}</span>
            <b>{t(settings[key] ? 'on' : 'off')}</b>
          </button>
        ))}
        <button className="btn row" onClick={() => onModal('language')}><span>🌐 {t('language')}</span><b>{NATIVE_NAMES[locale]}</b></button>
        <button className="btn row" onClick={() => onModal('guide')}><span>❔ {t('guide')}</span><b>›</b></button>
        <button className="btn row" onClick={() => onModal('privacy')}><span>🔒 {t('privacyLink')}</span><b>›</b></button>
      </div>
    </Modal>
  );
}
