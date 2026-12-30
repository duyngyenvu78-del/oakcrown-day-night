import { useState } from 'react';
import type { ModalId } from '../App';
import { afkElapsed, AFK_CAP_MS } from '../game/afk';
import { CHAPTERS, levelByOrdinal, levelOrdinal } from '../game/catalog';
import { anyFusable, computeHeroPower } from '../game/gear';
import { canClaimLogin } from '../game/loginRewards';
import { dateKey } from '../game/modes';
import { anyOakAffordable } from '../game/oakTree';
import { anyQuestReady } from '../game/quests';
import { phaseOf, PHASE_T } from '../game/timeCycle';
import type { LevelDef, SaveData } from '../game/types';
import { format, useI18n } from '../i18n';
import { AnimatedNumber } from '../ui/AnimatedNumber';
import { Icon, type IconName } from '../ui/Icons';
import { Wallet } from '../ui/Loot';
import { Stars } from '../ui/Stars';
import { TopBar } from '../ui/TopBar';
import { useNow } from '../ui/useNow';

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

function SideButton({ icon, label, caption, dot, onClick, qa }: { icon: IconName; label: string; caption?: string; dot?: boolean; onClick: () => void; qa: string }) {
  return (
    <button className="btn side__btn" onClick={onClick} aria-label={label} title={label} data-qa={qa}>
      <Icon name={icon} />
      <small>{caption ?? label}</small>
      {dot && <i className="dotmark" data-qa={`${qa}-dot`} />}
    </button>
  );
}

export function LobbyScreen({ focusRef, save, level, tod, onTod, onPlay, onModal }: Props) {
  const { t, m } = useI18n();
  const k = m.kingdom;
  const now = useNow(15_000);
  const chapter = CHAPTERS[level.chapter - 1]!;
  const ordinal = levelOrdinal(level);
  // chương chưa mở chỉ để ngắm; nút chính đưa về màn đang chơi
  const playable = ordinal <= save.unlockedLevel ? ordinal : save.unlockedLevel;
  const target = levelByOrdinal(playable);
  const phase = phaseOf(tod);
  const cycle = () => onTod(phase === 'day' ? PHASE_T.dusk : phase === 'dusk' ? PHASE_T.night : PHASE_T.morning);
  const afkMs = afkElapsed(save, Math.max(now, save.afk.lastClaimAt));
  const afkTime = `${String(Math.floor(afkMs / 3600_000)).padStart(2, '0')}:${String(Math.floor(afkMs / 60_000) % 60).padStart(2, '0')}`;

  return (
    <div className="lobby">
      <TopBar
        left={
          <>
            <Wallet currency="gold" value={save.gold} />
            <Wallet currency="gems" value={save.gems} />
            <Wallet currency="chestKeys" value={save.chestKeys} />
          </>
        }
        kicker={
          <span className="power" title={k.power} aria-label={`${k.power}: ${computeHeroPower(save)}`} data-qa="power">
            <Icon name="power" />
            <AnimatedNumber value={computeHeroPower(save)} />
          </span>
        }
        title={`${t('chapterShort', { n: chapter.number })} · ${m.chapters[chapter.biome][0]}`}
        right={
          <>
            <button className="btn btn--icon" onClick={cycle} aria-label={`${t('timeOfDay')}: ${t(phase)}`} data-qa="cycle">
              <Icon name={phase === 'night' ? 'moon' : phase === 'day' ? 'sun' : 'sunset'} />
            </button>
            <button className="btn btn--icon" onClick={() => onModal('settings')} aria-label={t('settings')} data-qa="settings">
              <Icon name="gear" />
            </button>
          </>
        }
      />
      <nav className="side side--left">
        <SideButton icon="calendar" label={k.day7} dot={canClaimLogin(save, dateKey(new Date(now)))} onClick={() => onModal('day7')} qa="day7" />
        <SideButton icon="quest" label={k.quests} dot={anyQuestReady(save.quests)} onClick={() => onModal('quests')} qa="quests" />
        <SideButton icon="clock" label={k.afk} caption={afkTime} dot={afkMs >= AFK_CAP_MS / 3} onClick={() => onModal('afk')} qa="afk" />
      </nav>
      <div className="stage-area lobby__view" ref={focusRef}>
        <DragHint />
      </div>
      <nav className="side side--right">
        <SideButton icon="cloak" label={k.gear} dot={anyFusable(save.gear)} onClick={() => onModal('gear')} qa="gear" />
        <SideButton icon="chest" label={k.chest} dot={save.silverKeys > 0 || save.chestKeys > 0} onClick={() => onModal('chest')} qa="chest" />
        <SideButton icon="oak" label={m.meta.title} caption={k.oakShort} dot={anyOakAffordable(save)} onClick={() => onModal('oak')} qa="oak" />
      </nav>
      <nav className="dock">
        <div className="dock__side dock__side--start">
          <button className="btn dock__item" onClick={() => onModal('codex')} data-qa="codex">
            <Icon name="scroll" />
            <small>{t('codex')}</small>
          </button>
          <button className="btn stagecard" onClick={() => onModal('map')} data-qa="stage-card">
            <Icon name="map" />
            <span>
              <small>{k.stageChip}</small>
              <strong>{chapter.number}-{level.index}</strong>
              <Stars n={save.levelStars?.[ordinal] ?? 0} />
            </span>
          </button>
        </div>
        <button className="btn btn--primary dock__play" onClick={() => onPlay(playable)} data-qa="play">
          <Icon name="swords" />
          {format(k.fight, { s: `${target.chapter}-${target.index}` })}
        </button>
        <div className="dock__side">
          <button className="btn dock__item" onClick={() => onModal('hero')} data-qa="hero">
            <Icon name="fox" />
            <small>{t('heroes')}</small>
          </button>
        </div>
      </nav>
    </div>
  );
}
