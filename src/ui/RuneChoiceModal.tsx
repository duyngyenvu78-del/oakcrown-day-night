import { runeDef, type RuneId } from '../game/runes';
import { useI18n } from '../i18n';

export function RuneChoiceModal({ offer, onPick }: { offer: readonly RuneId[]; onPick: (id: RuneId) => void }) {
  const { m } = useI18n();
  return (
    <div className="modal">
      <div className="modal__panel runepick" role="dialog" aria-modal="true" aria-label={m.season.ui.runeTitle} data-qa="runes">
        <header className="modal__head">
          <h2>🌙 {m.season.ui.runeTitle}</h2>
        </header>
        <div className="modal__body">
          <p className="runepick__hint">{m.season.ui.runeHint}</p>
          {offer.map((id, i) => (
            <button key={id} className={`btn runecard runecard--${runeDef(id).group}`} onClick={() => onPick(id)} data-qa={`rune-${i}`}>
              <span aria-hidden="true">{runeDef(id).icon}</span>
              <span>
                <b>{m.season.runes[id][0]}</b>
                <small>{m.season.runes[id][1]}</small>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
