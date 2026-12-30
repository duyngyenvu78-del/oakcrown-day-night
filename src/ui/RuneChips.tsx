import { runeDef, stacksOf, type RuneId } from '../game/runes';
import { useI18n } from '../i18n';
import { Glyph } from './Icons';

/** Các Thẻ Cổ Ngữ đã lấy: icon nhỏ, kèm số lần cộng dồn. */
export function RuneChips({ runes }: { runes: readonly RuneId[] }) {
  const { m } = useI18n();
  if (!runes.length) return null;
  return (
    <ul className="runechips" aria-label={m.season.ui.runesTaken}>
      {[...new Set(runes)].map((id) => {
        const n = stacksOf(runes, id);
        return (
          <li key={id} title={`${m.season.runes[id][0]}: ${m.season.runes[id][1]}`} aria-label={m.season.runes[id][0]}>
            <span aria-hidden="true"><Glyph emoji={runeDef(id).icon} /></span>
            {n > 1 && <b>×{n}</b>}
          </li>
        );
      })}
    </ul>
  );
}
