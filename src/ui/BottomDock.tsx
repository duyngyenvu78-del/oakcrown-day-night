import type { ModalId } from '../App';
import { useI18n } from '../i18n';

export function BottomDock({ level, onPlay, onModal }: { level: number; onPlay: () => void; onModal: (id: ModalId) => void }) {
  const { t } = useI18n();
  return (
    <nav className="dock">
      <button className="btn dock__item" onClick={() => onModal('codex')} data-qa="codex">
        <span aria-hidden="true">📜</span>
        <small>{t('codex')}</small>
      </button>
      <button className="btn btn--primary dock__play" onClick={onPlay} data-qa="play">{t('enterLevel', { n: level })}</button>
      <button className="btn dock__item" onClick={() => onModal('hero')} data-qa="hero">
        <span aria-hidden="true">🦊</span>
        <small>{t('heroes')}</small>
      </button>
    </nav>
  );
}
