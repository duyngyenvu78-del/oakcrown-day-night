import { useI18n } from '../i18n';
import { LOCALES, NATIVE_NAMES } from '../i18n/types';
import { Icon } from './Icons';
import { Modal } from './Modal';

export function LanguageModal({ onClose }: { onClose: () => void }) {
  const { t, locale, mode, choose, chooseAuto } = useI18n();
  return (
    <Modal title={t('language')} onClose={onClose}>
      <button className="btn row row--auto" aria-pressed={mode === 'auto'} onClick={() => { chooseAuto(); onClose(); }}>
        <span><strong><Icon name="globe" /> {t('languageAuto')}</strong><small>{t('languageAutoHint')}</small></span>
        <b>{mode === 'auto' ? '✓' : ''}</b>
      </button>
      <div className="langs">
        {LOCALES.map((l) => (
          <button key={l} lang={l} className="btn lang" aria-pressed={mode === 'manual' && l === locale} onClick={() => { choose(l); onClose(); }}>
            {NATIVE_NAMES[l]}
          </button>
        ))}
      </div>
    </Modal>
  );
}
