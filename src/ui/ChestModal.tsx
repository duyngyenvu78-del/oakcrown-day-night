// Rương Bạc và Rương Vàng Nhật Thạch: tỷ lệ công khai, thanh bảo hiểm, rung rương rồi nổ tia theo bậc.
import { useEffect, useState } from 'react';
import { sfx } from '../audio/sound';
import { canOpen, chestPrice, openChest, PITY_LEGENDARY, PITY_PURPLE, RATES, type ChestId } from '../game/gacha';
import { parseKey, RARITIES, rarityRank, type ItemKey } from '../game/gear';
import { seededRng } from '../game/rewards';
import type { SaveData } from '../game/types';
import { format, useI18n } from '../i18n';
import { CURRENCY_ICON, ItemTile, Wallet } from './Loot';
import { Icon } from './Icons';
import { Modal } from './Modal';

function ChestArt({ chest }: { chest: ChestId }) {
  return (
    <svg className={`chestart chestart--${chest}`} viewBox="0 0 64 52" aria-hidden="true">
      <path className="chestart__lid" d="M6 22C6 8 16 4 32 4s26 4 26 18Z" />
      <path className="chestart__box" d="M6 24h52v24H6Z" />
      <path className="chestart__trim" d="M4 21h56v6H4ZM12 6h6v42h-6ZM46 6h6v42h-6ZM4 46h56v4H4Z" />
      <path className="chestart__lock" d="M26 20h12v14l-6 5-6-5Z" />
    </svg>
  );
}

interface Opening {
  chest: ChestId;
  items: ItemKey[];
  shaking: boolean;
}

export function ChestModal({ save, update, still, onClose }: { save: SaveData; update: (patch: (s: SaveData) => SaveData) => void; still: boolean; onClose: () => void }) {
  const { m } = useI18n();
  const k = m.kingdom;
  const [opening, setOpening] = useState<Opening | null>(null);
  const shaking = !!opening?.shaking;
  useEffect(() => {
    if (!shaking) return;
    const reveal = () => setOpening((o) => o && { ...o, shaking: false });
    if (still || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return reveal();
    const timer = setTimeout(reveal, 1100);
    return () => clearTimeout(timer);
  }, [shaking, still]);
  useEffect(() => {
    if (opening && !opening.shaking) sfx.upgrade();
  }, [shaking]);

  const open = (chest: ChestId, count: 1 | 10) => {
    const seed = (Math.random() * 2 ** 32) >>> 0;
    const result = openChest(save, chest, count, seededRng(seed));
    if (!result) return;
    sfx.openBell();
    // lưu ngay: đóng giữa hoạt cảnh cũng không mất đồ
    update((s) => openChest(s, chest, count, seededRng(seed))?.save ?? s);
    setOpening({ chest, items: result.items, shaking: true });
  };
  const best = opening ? RARITIES[Math.max(...opening.items.map((i) => rarityRank(parseKey(i).rarity)))]! : 'green';

  return (
    <Modal
      title={k.chest}
      icon="chest"
      onClose={onClose}
      className="kmodal chests"
      extra={
        <div className="kmodal__wallet">
          <Wallet currency="silverKeys" value={save.silverKeys} />
          <Wallet currency="chestKeys" value={save.chestKeys} />
          <Wallet currency="gems" value={save.gems} />
          <Wallet currency="gold" value={save.gold} />
        </div>
      }
    >
      {opening ? (
        <div className={`reveal r-${best}`} data-qa="chest-reveal">
          {opening.shaking ? (
            <div className="reveal__shake"><ChestArt chest={opening.chest} /></div>
          ) : (
            <>
              <i className="reveal__rays" aria-hidden="true" />
              <ul className={`reveal__items${opening.items.length > 1 ? ' reveal__items--ten' : ''}`}>
                {opening.items.map((key, i) => {
                  const { tpl, rarity } = parseKey(key);
                  return (
                    <li key={i} className={`r-${rarity}`} style={{ animationDelay: `${i * 60}ms` }}>
                      <ItemTile item={key} />
                      <small>{m.items[tpl]}</small>
                      <em className={`rtag r-${rarity}`}>{m.rarities[rarity]}</em>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
          <button className="btn btn--primary reveal__go" onClick={() => setOpening(opening.shaking ? { ...opening, shaking: false } : null)} data-qa="chest-continue">
            {opening.shaking ? k.skip : k.done}
          </button>
        </div>
      ) : (
        <div className="chests__grid">
          {(['silver', 'gold'] as const).map((chest) => (
            <section key={chest} className={`card chestcard chestcard--${chest}`}>
              <header>
                <ChestArt chest={chest} />
                <h3>{chest === 'silver' ? k.silverChest : k.goldChest}</h3>
              </header>
              <ul className="rates">
                {RARITIES.filter((r) => RATES[chest][r]).map((r) => (
                  <li key={r} className={`rtag r-${r}`}>{m.rarities[r]} {RATES[chest][r]}%</li>
                ))}
              </ul>
              {chest === 'gold' && (
                <ul className="pity">
                  {([['purple', PITY_PURPLE, k.pityPurple], ['legendary', PITY_LEGENDARY, k.pityLegendary]] as const).map(([id, max, label]) => (
                    <li key={id} data-qa={`pity-${id}`}>
                      <span>{label}</span>
                      <b>{save.pity[id]}/{max}</b>
                      <i className={`pity__bar pity__bar--${id}`}><em style={{ width: `${(save.pity[id] / max) * 100}%` }} /></i>
                    </li>
                  ))}
                </ul>
              )}
              <div className="chestcard__buy">
                {([1, 10] as const).map((count) => {
                  const cost = chestPrice(save, chest, count);
                  return (
                    <button key={count} className="btn" disabled={!canOpen(save, chest, count)} onClick={() => open(chest, count)} data-qa={`open-${chest}-${count}`}>
                      <b>{format(k.open, { n: count })}</b>
                      <small className={`cur cur--${cost.currency}`}><Icon name={CURRENCY_ICON[cost.currency]} />{cost.amount}</small>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </Modal>
  );
}
