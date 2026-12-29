import { CHAPTERS, OPENING_SLIDES, SHARDS } from '../game/catalog';
import { useI18n } from '../i18n';
import { Modal } from './Modal';

const ART = { sunstone: '🌞', shatter: '💥', ash: '🐺' } as const;

export function CodexModal({ unlockedChapter, onClose }: { unlockedChapter: number; onClose: () => void }) {
  const { t, m } = useI18n();
  return (
    <Modal title={t('codex')} onClose={onClose}>
      <h3>{t('codexPrologue')}</h3>
      <ol className="slides">
        {OPENING_SLIDES.map((s) => (
          <li key={s.id} className={`slide slide--${s.art}`}>
            <span aria-hidden="true">{ART[s.art]}</span>
            <div><h4>{m.slides[s.id as keyof typeof m.slides][0]}</h4><p>{m.slides[s.id as keyof typeof m.slides][1]}</p></div>
          </li>
        ))}
      </ol>
      <h3>{t('codexShards')}</h3>
      <ul className="cards">
        {SHARDS.map((s) => (
          <li key={s.id} className="card card--row">
            <i className="shard" style={{ background: s.color }} aria-hidden="true" />
            <div><h4>{m.shards[s.id][0]}</h4><p>{m.shards[s.id][1]}</p></div>
          </li>
        ))}
      </ul>
      <h3>{t('codexBosses')}</h3>
      <ul className="cards">
        {CHAPTERS.map((c) => (
          <li key={c.boss.id} className="card">
            <small>{t('chapter', { n: c.number })} · {m.chapters[c.biome][0]}{c.number > unlockedChapter ? ' 🔒' : ''}</small>
            <h4>🐺 {m.chapters[c.biome][2]}</h4>
            <p>{m.chapters[c.biome][3]}</p>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
