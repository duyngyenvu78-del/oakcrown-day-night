import type { ModalId } from '../App';
import { CHAPTERS, levelOrdinal } from '../game/catalog';
import { phaseOf, PHASE_T } from '../game/timeCycle';
import { modesUnlocked, ENDLESS_UNLOCK_LEVEL } from '../game/modes';
import { anyOakAffordable } from '../game/oakTree';
import type { LevelDef, SaveData } from '../game/types';
import { format, useI18n } from '../i18n';
import { BIOMES } from '../scene/biomes';
import { BottomDock } from '../ui/BottomDock';
import { PhaseButtons } from '../ui/PhaseButtons';
import { TopBar } from '../ui/TopBar';

interface Props {
  focusRef: (el: HTMLElement | null) => void;
  save: SaveData;
  level: LevelDef;
  tod: number;
  onTod: (t: number) => void;
  onLevel: (ordinal: number) => void;
  onPlay: (ordinal: number) => void;
  onModal: (id: ModalId) => void;
}

export function LobbyScreen({ focusRef, save, level, tod, onTod, onLevel, onPlay, onModal }: Props) {
  const { t, m } = useI18n();
  const chapter = CHAPTERS[level.chapter - 1]!;
  const text = m.chapters[chapter.biome];
  const ordinal = levelOrdinal(level);
  // chương chưa mở chỉ để ngắm; nút chính đưa về màn đang chơi
  const playable = ordinal <= save.unlockedLevel ? ordinal : save.unlockedLevel;
  const phase = phaseOf(tod);
  const icon = phase === 'day' ? '☀️' : phase === 'night' ? '🌙' : '🌅';
  const modes = modesUnlocked(save.unlockedLevel);
  const cycle = () => onTod(phase === 'day' ? PHASE_T.dusk : phase === 'dusk' ? PHASE_T.night : PHASE_T.day);

  return (
    <div className="lobby">
      <TopBar
        left={
          <>
            <span className="chip" title={t('crowns')} aria-label={`${t('crowns')}: ${save.crowns}`}>👑 {save.crowns}</span>
            <span className="chip" title={t('seeds')} aria-label={`${t('seeds')}: ${save.seeds}`}>✨ {save.seeds}</span>
          </>
        }
        kicker={t('chapter', { n: chapter.number })}
        title={text[0]}
        right={
          <>
            <button className="btn btn--icon topbar__cycle" onClick={cycle} aria-label={`${t('timeOfDay')}: ${t(phase)}`} data-qa="cycle">{icon}</button>
            <button className="btn btn--icon oakbtn" onClick={() => onModal('oak')} aria-label={m.meta.title} title={m.meta.title} data-qa="oak">
              🌳{anyOakAffordable(save) && <i className="oakbtn__dot" data-qa="oak-dot" />}
            </button>
            <button className="btn btn--icon" onClick={() => onModal('settings')} aria-label={t('settings')} data-qa="settings">⚙️</button>
          </>
        }
      />
      <div className="stage-area lobby__view" ref={focusRef}>
        <p className="hint">{t('dragHint')}</p>
      </div>
      <aside className="picker">
        <p className="picker__name">
          <strong>{m.chapters[chapter.biome][4 + level.index - 1]}</strong>
          <span>{text[1]}</span>
        </p>
        <div className="picker__chapters">
          {CHAPTERS.map((c) => (
            <button
              key={c.number}
              className="btn chapter"
              aria-pressed={c.number === chapter.number}
              aria-label={`${t('chapter', { n: c.number })}: ${m.chapters[c.biome][0]}`}
              onClick={() => onLevel((c.number - 1) * c.levels.length + 1)}
              data-qa={`chapter-${c.number}`}
              style={{ '--leaf': BIOMES[c.biome].leaves[1] } as React.CSSProperties}
            >
              <b>{c.number}</b>
              <small>{m.chapters[c.biome][0]}</small>
            </button>
          ))}
        </div>
        <div className="picker__levels">
          {chapter.levels.map((l) => {
            const no = levelOrdinal(l);
            const locked = no > save.unlockedLevel;
            return (
              <button
                key={l.id}
                className="btn level"
                aria-pressed={no === ordinal}
                disabled={locked}
                aria-label={`${t('level', { n: no })}: ${text[4 + l.index - 1]}${locked ? ` (${t('locked')})` : ''}`}
                onClick={() => onLevel(no)}
              >
                <b>{no}</b>
                <span aria-hidden="true">{locked ? '🔒' : l.boss ? '🐺' : '⚔️'}</span>
              </button>
            );
          })}
        </div>
        <div className="picker__modes">
          {(['endless', 'daily'] as const).map((id) => (
            <button
              key={id}
              className={`btn modebtn${modes ? '' : ' modebtn--locked'}`}
              disabled={!modes}
              onClick={() => onModal(id)}
              aria-label={modes ? m.season.ui[id] : `${m.season.ui[id]} (${format(m.season.ui.unlockAfter, { n: ENDLESS_UNLOCK_LEVEL })})`}
              data-qa={`mode-${id}`}
            >
              <span aria-hidden="true">{modes ? (id === 'endless' ? '♾️' : '🌕') : '🔒'}</span>
              {m.season.ui[id]}
            </button>
          ))}
        </div>
        <div className="picker__phases">
          <PhaseButtons tod={tod} onTod={onTod} />
        </div>
      </aside>
      <BottomDock level={playable} onPlay={() => onPlay(playable)} onModal={onModal} />
    </div>
  );
}
