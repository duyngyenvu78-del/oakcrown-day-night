import type { ModalId } from '../App';
import { useI18n } from '../i18n';
import { Icon } from './Icons';

export function BottomDock({ level, onPlay, onModal }: { level: number; onPlay: () => void; onModal: (id: ModalId) => void }) {
  const { t } = useI18n();
  return (
    <nav className="dock">
      <button className="btn dock__item" onClick={() => onModal('codex')} data-qa="codex">
        <Icon name="scroll" />
        <small>{t('codex')}</small>
      </button>
      <button className="btn btn--primary dock__play" onClick={onPlay} data-qa="play"><Icon name="swords" />{t('playStage', { n: level })}</button>
      <button className="btn dock__item" onClick={() => onModal('hero')} data-qa="hero">
        <Icon name="fox" />
        <small>{t('heroes')}</small>
      </button>
    </nav>
  );
}
