// Bản đồ chọn màn: 6 chương theo tông biome, đường mòn 5 màn, hai chế độ dài hạn.
import { CHAPTERS, levelOrdinal } from '../game/catalog';
import { ENDLESS_UNLOCK_LEVEL, modesUnlocked } from '../game/modes';
import type { LevelDef, SaveData } from '../game/types';
import { format, useI18n } from '../i18n';
import { BIOMES } from '../scene/biomes';
import { Icon } from './Icons';
import { Modal } from './Modal';
import { Stars } from './Stars';

/** vị trí 5 trạm trên đường mòn, tính theo % khung */
const NODES: readonly [number, number][] = [[9, 52], [29, 30], [50, 50], [71, 28], [91, 44]];
const TRAIL = 'M9 52C16 52 20 30 29 30S42 50 50 50S62 28 71 28S83 44 91 44';

/** tranh nhỏ mỗi chương: trời, đồi và tán cây mang màu biome */
function BiomeArt({ chapter }: { chapter: number }) {
  const b = BIOMES[CHAPTERS[chapter]!.biome];
  return (
    <svg viewBox="0 0 64 36" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="64" height="36" fill={b.themeDay} />
      <circle cx="50" cy="10" r="6" fill={b.crystal} opacity="0.9" />
      <path d="M0 27C14 17 26 31 40 24S56 22 64 26V36H0Z" fill={b.grass} />
      <path d="M17 33V20h4v13Z" fill="#5a3a22" />
      <path d="M13 13l5-1 4 3 1 5-3 4-6 1-5-3v-5Z" fill={b.leaves[2]} />
      <path d="M23 11l5 1 4 4v5l-4 3-6-1-3-4 1-5Z" fill={b.leaves[1]} />
      <path d="M16 4l6-2 6 3 2 6-3 5-7 2-6-3-2-6Z" fill={b.leaves[1]} />
      <path d="M16 4l6-2 6 3-3 4-7 1-4-2Z" fill={b.leaves[0]} />
      <path d="M47 34l6-13 6 13Z" fill={b.pine[0]} />
    </svg>
  );
}

interface Props {
  save: SaveData;
  level: LevelDef;
  onLevel: (ordinal: number) => void;
  onPlay: (ordinal: number) => void;
  onMode: (mode: 'endless' | 'daily') => void;
  onClose: () => void;
}

export function StageMapModal({ save, level, onLevel, onPlay, onMode, onClose }: Props) {
  const { t, m } = useI18n();
  const chapter = CHAPTERS[level.chapter - 1]!;
  const text = m.chapters[chapter.biome];
  const ordinal = levelOrdinal(level);
  const open = ordinal <= save.unlockedLevel;
  const modes = modesUnlocked(save.unlockedLevel);
  return (
    <Modal title={t('selectStage')} icon="map" onClose={onClose} className="stagemap">
      <div className="stagemap__tabs" role="group" aria-label={t('selectStage')}>
        {CHAPTERS.map((c, i) => (
          <button
            key={c.number}
            className="biometab"
            aria-pressed={c.number === chapter.number}
            aria-label={`${t('chapter', { n: c.number })}: ${m.chapters[c.biome][0]}`}
            onClick={() => onLevel((c.number - 1) * c.levels.length + 1)}
            data-qa={`chapter-${c.number}`}
          >
            <BiomeArt chapter={i} />
            <b>{c.number}</b>
          </button>
        ))}
      </div>
      <div className="trail" style={{ '--leaf': BIOMES[chapter.biome].leaves[1] } as React.CSSProperties}>
        <p className="trail__name">
          <strong>{text[0]}</strong>
          <span>{text[1]}</span>
        </p>
        <svg className="trail__path" viewBox="0 0 100 80" preserveAspectRatio="none" aria-hidden="true">
          <path d={TRAIL} />
        </svg>
        {chapter.levels.map((l, i) => {
          const no = levelOrdinal(l);
          const locked = no > save.unlockedLevel;
          return (
            <button
              key={l.id}
              className={`node${l.boss ? ' node--boss' : ''}`}
              style={{ left: `${NODES[i]![0]}%`, top: `${(NODES[i]![1] / 80) * 100}%` }}
              aria-pressed={no === ordinal}
              disabled={locked}
              aria-label={`${t('level', { n: no })}: ${text[4 + l.index - 1]}${locked ? ` (${t('locked')})` : ''}`}
              onClick={() => onLevel(no)}
              data-qa={`level-${no}`}
            >
              <span className="node__disc">
                {locked ? <Icon name="lock" /> : <b>{no}</b>}
                {l.boss && <i className="node__boss" title={t('boss')}><Icon name="crown" /></i>}
              </span>
              <Stars n={save.levelStars?.[no] ?? 0} />
            </button>
          );
        })}
      </div>
      <div className="stagemap__foot">
        <button className="btn btn--primary stagemap__play" onClick={() => onPlay(ordinal)} disabled={!open} data-qa="map-play">
          {t('playStage', { n: ordinal })}
          <small>{text[4 + level.index - 1]}</small>
        </button>
        {(['endless', 'daily'] as const).map((id) => (
          <button key={id} className="btn modecard" disabled={!modes} onClick={() => onMode(id)} data-qa={`mode-${id}`}>
            <Icon name={id === 'endless' ? 'infinity' : 'bloodmoon'} />
            <span>
              <b>{m.season.ui[id]}</b>
              {!modes && <small><Icon name="lock" />{format(m.season.ui.unlockAfter, { n: ENDLESS_UNLOCK_LEVEL })}</small>}
            </span>
          </button>
        ))}
      </div>
    </Modal>
  );
}
