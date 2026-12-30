import { BIOME_IDS, CHAPTERS, ENEMIES, LEVELS_PER_CHAPTER, SHARDS } from '../game/catalog';
import { storyUnlocked, type StoryId } from '../game/story';
import type { EnemyId, SaveData } from '../game/types';
import { format, useI18n } from '../i18n';
import { clearedChapters } from '../storage';
import { Glyph, Icon } from './Icons';
import { Modal } from './Modal';

/** chương đầu tiên có loài đó */
const firstSeen = (id: EnemyId) => CHAPTERS.find((c) => c.levels[0]!.enemies.includes(id))!.number;

export function CodexModal({ save, onStory, onClose }: { save: SaveData; onStory: (id: StoryId) => void; onClose: () => void }) {
  const { t, m } = useI18n();
  const ui = m.season.ui;
  const cleared = clearedChapters(save);
  const reached = (chapter: number) => save.unlockedLevel > (chapter - 1) * LEVELS_PER_CHAPTER;
  return (
    <Modal title={t('codex')} icon="scroll" onClose={onClose}>
      <h3><Icon name="book" /> {ui.stories}</h3>
      <ul className="lore">
        {CHAPTERS.map((c) => (
          <li key={c.number} className="card">
            <small>{t('chapter', { n: c.number })}</small>
            <h4>{m.chapters[c.biome][0]}</h4>
            <div className="lore__actions">
              {(['in', 'out'] as const).map((part) => {
                const id = `c${c.number}_${part}` as StoryId;
                const open = storyUnlocked(id, save.unlockedLevel, cleared, save.seenStoryIds);
                return (
                  <button key={part} className="btn" disabled={!open} onClick={() => onStory(id)} data-qa={`story-${id}`}>
                    <Icon name={open ? 'play' : 'lock'} /> {ui[part === 'in' ? 'storyIn' : 'storyOut']}
                  </button>
                );
              })}
            </div>
          </li>
        ))}
      </ul>
      {/* Chương 3 không thắp mảnh: chỉ có tấm bia đá bị xé với ký hiệu sói */}
      {cleared.includes(3) && (
        <div className="card card--row torn" data-qa="torn">
          <span className="torn__sigil" aria-hidden="true"><Icon name="leaf" /><Icon name="wolf" className="torn__wolf" /><Icon name="leaf" /></span>
          <div>
            <h4>{m.meta.torn}</h4>
            <p>{m.meta.tornText}</p>
          </div>
        </div>
      )}
      <h3><Icon name="gem" /> {t('codexShards')} {save.discoveredShards.length}/{SHARDS.length}</h3>
      <ul className="cards">
        {SHARDS.map((s) => {
          const found = save.discoveredShards.includes(s.id);
          return (
            <li key={s.id} className="card card--row">
              <i className="shard" style={{ background: found ? s.color : '#8a7a66' }} aria-hidden="true" />
              <div>
                <h4>{m.shards[s.id][0]}</h4>
                <p>{found ? m.shards[s.id][1] : <><Icon name="lock" /> {format(ui.unlockAfter, { n: s.chapter * LEVELS_PER_CHAPTER })}</>}</p>
              </div>
            </li>
          );
        })}
      </ul>
      <h3><Icon name="paw" /> {ui.bestiary} · {t('codexBosses')}</h3>
      <ul className="cards">
        {CHAPTERS.map((c, i) => {
          const met = reached(c.number);
          return (
            <li key={c.boss.id} className="card">
              <small>{t('chapter', { n: c.number })} · {m.chapters[BIOME_IDS[i]!][0]}{save.defeatedBosses.includes(c.boss.id) && <> <Icon name="check" /></>}</small>
              <h4><Icon name="crown" /> {m.chapters[c.biome][2]}</h4>
              <p>{met ? m.chapters[c.biome][3] : <><Icon name="lock" /> {ui.unmet}</>}</p>
            </li>
          );
        })}
      </ul>
      <ul className="cards">
        {(Object.keys(ENEMIES) as EnemyId[]).map((id) => (
          <li key={id} className="card card--row">
            <span className="big" aria-hidden="true"><Glyph emoji={ENEMIES[id].icon} /></span>
            <div>
              <h4>{m.enemies[id]}</h4>
              <p>{reached(firstSeen(id)) ? m.season.enemyDesc[id] : <><Icon name="lock" /> {ui.unmet}</>}</p>
            </div>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
