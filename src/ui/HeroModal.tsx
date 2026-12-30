import { HERO_COLORS, HEROES, heroUnlocked, SYNERGIES } from '../game/catalog';
import type { HeroId } from '../game/types';
import { format, useI18n } from '../i18n';
import { Glyph, Icon } from './Icons';
import { Modal } from './Modal';

export function HeroModal({ unlockedLevel, selected, onSelect, onClose }: { unlockedLevel: number; selected: HeroId; onSelect: (id: HeroId) => void; onClose: () => void }) {
  const { t, m } = useI18n();
  const ui = m.season.ui;
  return (
    <Modal title={t('heroes')} icon="fox" onClose={onClose}>
      <ul className="cards">
        {HEROES.map((h) => {
          const [name, title, bio, weapon, s1, s1d, s2, s2d] = m.heroes[h.id];
          const open = heroUnlocked(h.id, unlockedLevel);
          const pairs = SYNERGIES.filter((s) => s.tribes.length === 2 && s.tribes.includes(h.tribe));
          return (
            <li key={h.id} className={`card hero${open ? '' : ' hero--locked'}`} data-qa={`hero-${h.id}`}>
              <header>
                <span className="avatar" style={{ background: HERO_COLORS[h.id] }} aria-hidden="true"><Glyph emoji={h.avatar} /></span>
                <div><h4>{name}</h4><small>{title} · {m.tribes[h.tribe]}</small></div>
              </header>
              <p>{bio}</p>
              <dl className="stats">
                <div><dt>{t('statHp')}</dt><dd>{h.hp}</dd></div>
                <div><dt>{t('statAttack')}</dt><dd>{h.attack}</dd></div>
                <div><dt>{t('statSpeed')}</dt><dd>{h.speed}</dd></div>
              </dl>
              <p><Icon name="swords" /> <b>{t('weapon')}:</b> {weapon}</p>
              <p><Icon name="star" /> <b>{ui.passive}:</b> {m.season.passive[h.id]}</p>
              <p><Glyph emoji={h.skills[0].icon} /> <b>{s1}</b> ({t('rage')} {h.skills[0].rage}) — {s1d}</p>
              <p><Glyph emoji={h.skills[1].icon} /> <b>{s2}</b> ({t('rage')} {h.skills[1].rage}) — {s2d}</p>
              <ul className="hero__pairs">
                <li><Icon name="link" /> {format(ui.bond, { tribe: m.tribes[h.tribe] })}</li>
                {pairs.map((p) => (
                  <li key={p.id}>{p.tribes.map((x) => m.tribes[x]).join(' + ')} → <b>{m.synergies[p.id][0]}</b></li>
                ))}
              </ul>
              {open ? (
                <button className="btn btn--wide" aria-pressed={selected === h.id} onClick={() => onSelect(h.id)} data-qa={`pick-hero-${h.id}`}>{t(selected === h.id ? 'heroChosen' : 'heroChoose')}</button>
              ) : (
                <p className="lock"><Icon name="lock" /> {format(ui.unlockAfter, { n: h.unlockLevel })}</p>
              )}
            </li>
          );
        })}
      </ul>
      <h3>{t('synergyTitle')}</h3>
      <ul className="cards">
        {SYNERGIES.map((s) => {
          const [name, text] = m.synergies[s.id];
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
