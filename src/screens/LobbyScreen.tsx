import { useState } from 'react';
import type { ModalId } from '../App';
import { CHAPTERS, levelOrdinal } from '../game/catalog';
import { anyOakAffordable } from '../game/oakTree';
import { phaseOf, PHASE_T } from '../game/timeCycle';
import type { LevelDef, SaveData } from '../game/types';
import { useI18n } from '../i18n';
import { BottomDock } from '../ui/BottomDock';
import { Icon } from '../ui/Icons';
import { Stars } from '../ui/Stars';
import { TopBar } from '../ui/TopBar';

const DRAG_SEEN = 'oakcrown.dragHint';

interface Props {
  focusRef: (el: HTMLElement | null) => void;
  save: SaveData;
  level: LevelDef;
  tod: number;
  onTod: (t: number) => void;
  onPlay: (ordinal: number) => void;
  onModal: (id: ModalId) => void;
}

/** bàn tay kéo mờ, chỉ hiện đúng một lần trên mỗi máy */
function DragHint() {
  const [show, setShow] = useState(() => {
    try {
      return !localStorage.getItem(DRAG_SEEN);
    } catch {
      return false;
    }
  });
  if (!show) return null;
  const done = () => {
    try {
      localStorage.setItem(DRAG_SEEN, '1');
    } catch {
      /* chế độ riêng tư: lần sau hiện lại */
    }
    setShow(false);
  };
  return (
    <span className="draghint" onAnimationEnd={done} aria-hidden="true">
      <Icon name="hand" />
    </span>
  );
}

export function LobbyScreen({ focusRef, save, level, tod, onTod, onPlay, onModal }: Props) {
  const { t, m } = useI18n();
  const chapter = CHAPTERS[level.chapter - 1]!;
  const ordinal = levelOrdinal(level);
  // chương chưa mở chỉ để ngắm; nút chính đưa về màn đang chơi
  const playable = ordinal <= save.unlockedLevel ? ordinal : save.unlockedLevel;
  const phase = phaseOf(tod);
  const cycle = () => onTod(phase === 'day' ? PHASE_T.dusk : phase === 'dusk' ? PHASE_T.night : PHASE_T.morning);

  return (
    <div className="lobby">
      <TopBar
        left={
          <>
            <span className="chip" title={t('crowns')} aria-label={`${t('crowns')}: ${save.crowns}`}><Icon name="crown" />{save.crowns}</span>
            <span className="chip" title={t('seeds')} aria-label={`${t('seeds')}: ${save.seeds}`}><Icon name="spark" />{save.seeds}</span>
          </>
        }
        kicker={t('chapterShort', { n: chapter.number })}
        title={m.chapters[chapter.biome][0]}
        right={
          <>
            <button className="btn btn--icon oakbtn" onClick={() => onModal('oak')} aria-label={m.meta.title} title={m.meta.title} data-qa="oak">
              <Icon name="oak" />
              {anyOakAffordable(save) && <i className="oakbtn__dot" data-qa="oak-dot" />}
            </button>
            <button className="btn btn--icon" onClick={cycle} aria-label={`${t('timeOfDay')}: ${t(phase)}`} data-qa="cycle">
              <Icon name={phase === 'night' ? 'moon' : phase === 'day' ? 'sun' : 'sunset'} />
            </button>
            <button className="btn btn--icon" onClick={() => onModal('settings')} aria-label={t('settings')} data-qa="settings">
              <Icon name="gear" />
            </button>
          </>
        }
      />
      <div className="stage-area lobby__view" ref={focusRef}>
        <DragHint />
      </div>
      <button className="btn stagecard" onClick={() => onModal('map')} data-qa="stage-card">
        <Icon name="map" />
        <span>
          <small>{t('selectStage')}</small>
          <strong>{t('chapterShort', { n: chapter.number })} · {t('level', { n: ordinal })}</strong>
          <Stars n={save.levelStars?.[ordinal] ?? 0} />
        </span>
      </button>
      <BottomDock level={playable} onPlay={() => onPlay(playable)} onModal={onModal} />
    </div>
  );
}
