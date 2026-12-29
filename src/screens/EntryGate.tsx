import type { ModalId } from '../App';
import { useI18n } from '../i18n';

declare const __APP_VERSION__: string;

interface Props {
  focusRef: (el: HTMLElement | null) => void;
  continueChapter: number | null;
  sound: boolean;
  onSound: () => void;
  onEnter: () => void;
  onModal: (id: ModalId) => void;
}

export function EntryGate({ focusRef, continueChapter, sound, onSound, onEnter, onModal }: Props) {
  const { t, locale } = useI18n();
  return (
    <div className="entry">
      <nav className="entry__tools">
        <button className="btn btn--icon btn--sound" onClick={onSound} aria-pressed={sound} aria-label={t('sound')}>{sound ? '🔊' : '🔇'}</button>
        <button className="btn btn--icon btn--lang" onClick={() => onModal('language')} aria-label={t('language')}>
          🌐<small>{locale.startsWith('zh') ? locale.slice(3) : locale.toUpperCase()}</small>
        </button>
        <button className="btn btn--icon" onClick={() => onModal('guide')} aria-label={t('guide')}>?</button>
      </nav>
      <header className="logo">
        <svg className="logo__crown" viewBox="0 0 120 46" aria-hidden="true">
          <path d="M10 40 L6 14 L30 25 L38 6 L52 22 L60 2 L68 22 L82 6 L90 25 L114 14 L110 40 Z" />
          <circle cx="60" cy="30" r="6" />
        </svg>
        <h1 className="logo__name">{t('brand')}</h1>
        <p className="logo__sub">{t('subtitle')}</p>
      </header>
      <div className="stage-area" ref={focusRef} />
      <section className="entry__bottom">
        <p className="entry__tagline">{t('tagline')}</p>
        <ul className="pills">
          <li>{t('pillDayNight')}</li>
          <li>{t('pillOffline')}</li>
          <li>{t('pill3d')}</li>
        </ul>
        <button className="btn btn--primary" onClick={onEnter} data-qa="enter">
          {continueChapter ? t('continueChapter', { n: continueChapter }) : t('enterKingdom')}
        </button>
        <footer className="entry__foot">
          <span>v{__APP_VERSION__}</span>
          <button className="link" onClick={() => onModal('privacy')}>{t('privacyLink')}</button>
        </footer>
      </section>
    </div>
  );
}
