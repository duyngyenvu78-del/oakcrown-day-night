// Trang Bị: bóng Vua Cáo + 6 ô bên trái, túi đồ và thao tác bên phải.
import { useState } from 'react';
import { sfx } from '../audio/sound';
import {
  anyFusable, canFuse, canUpgrade, computeHeroPower, equip, FUSE_COUNT, fuseAllEligible, fuseGear, itemPower, parseKey, RARITIES, rarityRank,
  SLOTS, TEMPLATES, unequip, upgradeCost, upgradeGear, type ItemKey, type Slot,
} from '../game/gear';
import type { SaveData } from '../game/types';
import { format, useI18n } from '../i18n';
import { AnimatedNumber } from './AnimatedNumber';
import { Icon } from './Icons';
import { ItemTile, SLOT_ICON, Wallet } from './Loot';
import { Modal } from './Modal';

function FoxShadow() {
  return (
    <svg className="paperdoll__fox" viewBox="0 0 100 130" aria-hidden="true">
      <path d="M62 112c26 4 36-18 28-38-2 14-10 20-24 18Z" />
      <path d="M36 62 24 112h52L64 62Z" />
      <path d="M22 22l16 12h24l16-12-4 30-24 20-24-20Z" />
      <path d="M36 118h10v10H34ZM54 118h10l2 10H54Z" />
      <path className="paperdoll__crown" d="M38 24l-2-16 8 8 6-12 6 12 8-8-2 16Z" />
    </svg>
  );
}

const sorted = (save: SaveData, slot: Slot): ItemKey[] =>
  (Object.keys(save.gear.bag) as ItemKey[])
    .filter((k) => parseKey(k).slot === slot)
    .sort((a, b) => rarityRank(parseKey(b).rarity) - rarityRank(parseKey(a).rarity) || a.localeCompare(b));

export function GearModal({ save, update, onClose }: { save: SaveData; update: (patch: (s: SaveData) => SaveData) => void; onClose: () => void }) {
  const { m } = useI18n();
  const k = m.kingdom;
  // mở vào ô đang có bộ ghép được, để người mới thấy ngay Ghép 3→1
  const [slot, setSlot] = useState<Slot>(() => SLOTS.find((s) => sorted(save, s).some((key) => canFuse(save.gear, key))) ?? 'weapon');
  const [picked, setPicked] = useState<ItemKey | null>(null);
  const [made, setMade] = useState(0);
  const items = sorted(save, slot);
  const worn = save.gear.equipped[slot];
  const key = picked && items.includes(picked) ? picked : (worn ?? items[0] ?? null);
  const level = save.gear.levels[slot];
  const cost = upgradeCost(level);
  const info = key ? parseKey(key) : null;
  const choose = (s: Slot) => {
    setSlot(s);
    setPicked(null);
    setMade(0);
  };

  return (
    <Modal
      title={k.gear}
      icon="cloak"
      onClose={onClose}
      className="kmodal gear"
      extra={
        <div className="kmodal__wallet">
          <Wallet currency="gold" value={save.gold} />
          <Wallet currency="upgradeDust" value={save.upgradeDust} />
        </div>
      }
    >
      <div className="gear__hero">
        <div className="paperdoll">
          <FoxShadow />
          {SLOTS.map((s) => {
            const on = save.gear.equipped[s];
            const name = on ? `${m.slots[s]}: ${m.items[parseKey(on).tpl]}` : `${m.slots[s]}: ${k.emptySlot}`;
            return (
              <button key={s} className={`slot slot--${s} ${on ? `r-${parseKey(on).rarity}` : 'slot--empty'}`} aria-pressed={s === slot} aria-label={name} onClick={() => choose(s)} data-qa={`slot-${s}`}>
                <Icon name={SLOT_ICON[s]} />
                <small>{format(k.slotLevel, { n: save.gear.levels[s] })}</small>
              </button>
            );
          })}
        </div>
        <p className="gear__power" data-qa="gear-power">
          <Icon name="power" />
          <span>{k.power}</span>
          <b><AnimatedNumber value={computeHeroPower(save)} /></b>
        </p>
        <button
          className="btn btn--primary gear__quick"
          disabled={!anyFusable(save.gear)}
          onClick={() => {
            sfx.upgrade();
            const n = fuseAllEligible(save).made.length;
            update((s) => fuseAllEligible(s).save);
            setMade(n);
            setPicked(null);
          }}
          data-qa="fuse-all"
        >
          {k.fuseAll}
        </button>
      </div>
      <div className="gear__bag">
        <div className="gear__list" role="group" aria-label={m.slots[slot]}>
          {items.map((it) => (
            <button key={it} className="gear__item" aria-pressed={it === key} aria-label={`${m.items[parseKey(it).tpl]}, ${m.rarities[parseKey(it).rarity]}`} onClick={() => setPicked(it)} data-qa={`item-${it}`}>
              <ItemTile item={it} count={save.gear.bag[it]}>
                {worn === it && <i><Icon name="check" /></i>}
              </ItemTile>
            </button>
          ))}
        </div>
        <div className="gear__detail">
          {made > 0 && <p className="gear__made" role="status"><Icon name="spark" />{format(k.fused, { n: made })}</p>}
          {key && info ? (
            <>
              <h3>{m.items[info.tpl]}</h3>
              <p className="gear__meta">
                <span className={`rtag r-${info.rarity}`}>{m.rarities[info.rarity]}</span>
                <span>{m.slots[slot]} · {format(k.slotLevel, { n: level })}</span>
                <span><Icon name="power" />+{itemPower(key, level)}</span>
              </p>
              <ul className="innates" aria-label={k.innates}>
                {TEMPLATES[info.tpl].innates.map((id, i) => (
                  <li key={id} data-on={rarityRank(info.rarity) >= i + 2}>
                    <span className={`dot r-${RARITIES[i + 2]}`} title={m.rarities[RARITIES[i + 2]!]} />
                    {m.innates[id]}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="gear__none">{k.bagEmpty}</p>
          )}
        </div>
        <div className="gear__actions">
          <button
            className="btn"
            disabled={!key}
            onClick={() => {
              sfx.woodClick();
              update((s) => (key === s.gear.equipped[slot] ? unequip(s, slot) : equip(s, key!)));
            }}
            data-qa="equip"
          >
            {key && key === worn ? k.unequip : k.equip}
          </button>
          <button
            className="btn"
            disabled={!canUpgrade(save, slot)}
            onClick={() => {
              sfx.upgrade();
              update((s) => upgradeGear(s, slot));
            }}
            data-qa="upgrade-slot"
          >
            <span>{cost ? k.upgradeSlot : k.maxed}</span>
            {cost && (
              <small>
                <Icon name="coin" />{cost.gold} <Icon name="dust" />{cost.upgradeDust}
              </small>
            )}
          </button>
          <button
            className="btn"
            disabled={!key || !canFuse(save.gear, key)}
            onClick={() => {
              const r = key ? fuseGear(save, key) : null;
              if (!r) return;
              sfx.upgrade();
              update((s) => fuseGear(s, key!)?.save ?? s);
              setPicked(r.made);
              setMade(1);
            }}
            data-qa="fuse"
          >
            <span>{k.fuse}</span>
            {key && info?.rarity !== 'red' && <small>{save.gear.bag[key]}/{FUSE_COUNT}</small>}
          </button>
        </div>
      </div>
    </Modal>
  );
}
