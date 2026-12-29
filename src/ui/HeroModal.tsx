import { HERO_COLORS, HEROES, SYNERGIES } from '../game/catalog';
import type { HeroId } from '../game/types';
import { useI18n } from '../i18n';
import { Modal } from './Modal';

const AVATAR: Record<HeroId, string> = { xich_vi: '🦊', tram_son: '🐻', mien_lac: '🐰', ngan_da: '🦉' };

export function HeroModal({ unlockedChapter, selected, onSelect, onClose }: { unlockedChapter: number; selected: HeroId; onSelect: (id: HeroId) => void; onClose: () => void }) {
  const { t, m } = useI18n();
  return (
    <Modal title={t('heroes')} onClose={onClose}>
      <ul className="cards">
        {HEROES.map((h) => {
          const [name, title, bio, weapon, s1, s1d, s2, s2d] = m.heroes[h.id];
          const open = h.unlockChapter <= unlockedChapter;
          return (
            <li key={h.id} className="card hero">
              <header>
                <span className="avatar" style={{ background: HERO_COLORS[h.id] }} aria-hidden="true">{AVATAR[h.id]}</span>
                <div><h4>{name}</h4><small>{title} · {m.tribes[h.tribe]}</small></div>
              </header>
              <p>{bio}</p>
              <dl className="stats">
                <div><dt>{t('statHp')}</dt><dd>{h.hp}</dd></div>
                <div><dt>{t('statAttack')}</dt><dd>{h.attack}</dd></div>
                <div><dt>{t('statSpeed')}</dt><dd>{h.speed}</dd></div>
              </dl>
              <p>⚔️ <b>{t('weapon')}:</b> {weapon}</p>
              <p>🔥 <b>{s1}</b> ({t('rage')} {h.skills[0].rage}) — {s1d}</p>
              <p>🔥 <b>{s2}</b> ({t('rage')} {h.skills[1].rage}) — {s2d}</p>
              {open ? (
                <button className="btn btn--wide" aria-pressed={selected === h.id} onClick={() => onSelect(h.id)}>{t(selected === h.id ? 'heroChosen' : 'heroChoose')}</button>
              ) : (
                <p className="lock">🔒 {t('heroJoins', { n: h.unlockChapter })}</p>
              )}
            </li>
          );
        })}
      </ul>
      <h3>{t('synergyTitle')}</h3>
      <ul className="cards">
        {SYNERGIES.map((s) => {
          const [name, text] = m.synergies[s.id as keyof typeof m.synergies];
          return (
            <li key={s.id} className="card">
              <h4>{name}</h4>
              <small>{s.tribes.map((x) => m.tribes[x]).join(' + ')}</small>
              <p>{text}</p>
            </li>
          );
        })}
      </ul>
    </Modal>
  );
}
