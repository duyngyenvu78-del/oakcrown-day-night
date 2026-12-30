import type { ModalId } from '../App';
import { QUALITY_MODES } from '../game/quality';
import type { Settings } from '../game/types';
import { useI18n } from '../i18n';
import { NATIVE_NAMES } from '../i18n/types';
import { Icon } from './Icons';
import { Modal } from './Modal';

interface Props {
  settings: Settings;
  onChange: (s: Settings) => void;
  onModal: (id: ModalId) => void;
  onClose: () => void;
}

export function SettingsModal({ settings, onChange, onModal, onClose }: Props) {
  const { t, m, locale } = useI18n();
  const toggle = (key: 'sound' | 'haptics' | 'reducedMotion' | 'showFps', label: string) => (
    <button className="btn row" role="switch" aria-checked={settings[key]} onClick={() => onChange({ ...settings, [key]: !settings[key] })} data-qa={`set-${key}`}>
      <span>{label}</span>
      <b>{t(settings[key] ? 'on' : 'off')}</b>
    </button>
  );
  const slider = (key: 'musicVolume' | 'sfxVolume', label: string) => (
    <label className="volume">
      <span>{label}</span>
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={Math.round(settings[key] * 100)}
        disabled={!settings.sound}
        onChange={(e) => onChange({ ...settings, [key]: Number(e.target.value) / 100 })}
        data-qa={`set-${key}`}
      />
      <b>{Math.round(settings[key] * 100)}</b>
    </label>
  );
  const names = { auto: m.meta.qAuto, low: m.meta.qLow, medium: m.meta.qMedium, high: m.meta.qHigh };
  return (
    <Modal title={t('settings')} icon="gear" onClose={onClose} className="settings">
      <div className="settings__grid">
        <div className="settings__col">
          {toggle('sound', t('sound'))}
          {slider('musicVolume', m.meta.music)}
          {slider('sfxVolume', m.meta.sfx)}
          {toggle('haptics', t('haptics'))}
          {toggle('reducedMotion', t('reducedMotion'))}
        </div>
        <div className="settings__col">
          <div className="quality" role="radiogroup" aria-label={m.meta.quality}>
            <span>{m.meta.quality}</span>
            {QUALITY_MODES.map((q) => (
              <button key={q} className="btn" role="radio" aria-checked={settings.quality === q} onClick={() => onChange({ ...settings, quality: q })} data-qa={`quality-${q}`}>
                {names[q]}
              </button>
            ))}
          </div>
          {toggle('showFps', m.meta.fps)}
          <button className="btn row" onClick={() => onModal('language')} data-qa="set-language"><span><Icon name="globe" /> {t('language')}</span><b>{NATIVE_NAMES[locale]}</b></button>
          <div className="settings__links">
            <button className="btn row" onClick={() => onModal('guide')}><span><Icon name="help" /> {t('guide')}</span></button>
            <button className="btn row" onClick={() => onModal('privacy')}><span><Icon name="lock" /> {t('privacyLink')}</span></button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
