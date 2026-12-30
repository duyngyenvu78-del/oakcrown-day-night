import { runeDef, type RuneId } from '../game/runes';
import { format, useI18n } from '../i18n';
import { Glyph, Icon } from './Icons';

interface Props {
  offer: readonly RuneId[];
  /** số lượt đổi lại 3 thẻ còn trong màn (Cổ Ngữ Hiếm) */
  rerolls: number;
  onPick: (id: RuneId) => void;
  onReroll: () => void;
}

export function RuneChoiceModal({ offer, rerolls, onPick, onReroll }: Props) {
  const { m } = useI18n();
  return (
    <div className="modal">
      <div className="modal__panel runepick" role="dialog" aria-modal="true" aria-label={m.season.ui.runeTitle} data-qa="runes">
        <header className="modal__head">
          <h2><Icon name="moon" />{m.season.ui.runeTitle}</h2>
          {rerolls > 0 && (
            <button className="btn runepick__reroll" onClick={onReroll} data-qa="reroll"><Icon name="refresh" /> {format(m.meta.reroll, { n: rerolls })}</button>
          )}
        </header>
        <div className="modal__body">
          <p className="runepick__hint">{m.season.ui.runeHint}</p>
          {offer.map((id, i) => (
            <button key={id} className={`btn runecard runecard--${runeDef(id).group}`} onClick={() => onPick(id)} data-qa={`rune-${i}`}>
              <span aria-hidden="true"><Glyph emoji={runeDef(id).icon} /></span>
              <span>
                <b>{m.season.runes[id][0]}</b>
                <small>{m.season.runes[id][1]}</small>
                {runeDef(id).rare && <em className="runecard__rare">✦ {m.meta.rare}</em>}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
