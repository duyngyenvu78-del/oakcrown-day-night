import type { ModalId } from '../App';
import { useI18n } from '../i18n';
import { Crest } from '../ui/Crest';
import { Icon } from '../ui/Icons';

declare const __APP_VERSION__: string;

interface Props {
  focusRef: (el: HTMLElement | null) => void;
  continueChapter: number | null;
  sound: boolean;
  /** đang bay vào cổng / chiếu màn giới thiệu: giấu chữ và nút */
  leaving: boolean;
  onSound: () => void;
  onEnter: () => void;
  onIntro: () => void;
  onModal: (id: ModalId) => void;
}

export function EntryGate({ focusRef, continueChapter, sound, leaving, onSound, onEnter, onIntro, onModal }: Props) {
  const { t, locale } = useI18n();
  return (
    <div className={`entry${leaving ? ' entry--leaving' : ''}`} inert={leaving}>
      {/* bìa chia đôi: nắng sớm bên trái, đêm trăng bên phải */}
      <div className="entry__sky" aria-hidden="true">
        <i className="entry__moon" />
      </div>
      <nav className="entry__tools">
        <button className="btn btn--icon btn--sound" onClick={onSound} aria-pressed={sound} aria-label={t('sound')}>
          <Icon name={sound ? 'sound' : 'mute'} />
        </button>
        <button className="btn btn--icon btn--lang" onClick={() => onModal('language')} aria-label={t('language')}>
          <Icon name="globe" />
          <small>{locale.startsWith('zh') ? locale.slice(3) : locale.toUpperCase()}</small>
        </button>
        <button className="btn btn--icon" onClick={() => onModal('guide')} aria-label={t('guide')} data-qa="guide">
          <Icon name="help" />
        </button>
      </nav>
      <div className="stage-area" ref={focusRef} />
      <section className="entry__panel">
        <div className="entry__cover">
          <Crest name={t('brand')} sub={t('subtitle')} />
          <p className="entry__tagline">{t('tagline')}</p>
          <ul className="pills">
            <li><Icon name="sun" />{t('pillDayNight')}</li>
            <li><Icon name="shield" />{t('pillOffline')}</li>
            <li><Icon name="spark" />{t('pill3d')}</li>
          </ul>
          <button className="btn btn--primary btn--sheen" onClick={onEnter} data-qa="enter">
            {continueChapter ? t('continueChapter', { n: continueChapter }) : t('enterKingdom')}
          </button>
          <button className="link entry__intro" onClick={onIntro} data-qa="watch-intro">
            <Icon name="play" />
            {t('watchIntro')}
          </button>
        </div>
        <footer className="entry__foot">
          <span>v{__APP_VERSION__}</span>
          <button className="link" onClick={() => onModal('privacy')}>{t('privacyLink')}</button>
        </footer>
      </section>
    </div>
  );
}
