import { canBuyOak, OAK_MAX, OAK_NODES, oakCost, oakTotal, type OakId, type OakWallet } from '../game/oakTree';
import { format, useI18n } from '../i18n';
import { Glyph, Icon } from './Icons';
import { Modal } from './Modal';

const COIN = { crowns: 'crown', seeds: 'spark' } as const;

export function OakTreeModal({ wallet, onBuy, onReset, onClose }: { wallet: OakWallet; onBuy: (id: OakId) => void; onReset: () => void; onClose: () => void }) {
  const { t, m } = useI18n();
  return (
    <Modal
      title={m.meta.title}
      icon="oak"
      onClose={onClose}
      className="oak"
      extra={
        <div className="oak__wallet">
          <span className="chip" aria-label={`${t('crowns')}: ${wallet.crowns}`} data-qa="oak-crowns"><Icon name="crown" />{wallet.crowns}</span>
          <span className="chip" aria-label={`${t('seeds')}: ${wallet.seeds}`} data-qa="oak-seeds"><Icon name="spark" />{wallet.seeds}</span>
        </div>
      }
    >
      <ul className="oak__grid">
        {OAK_NODES.map((n) => {
          const level = wallet.oakUpgrades[n.id];
          const cost = oakCost(wallet.oakUpgrades, n.id);
          const [name, desc] = m.oak[n.id];
          return (
            <li key={n.id} className="card oakcard" data-qa={`oak-${n.id}`}>
              <span className="oakcard__icon" aria-hidden="true"><Glyph emoji={n.icon} /></span>
              <div className="oakcard__text">
                <h4>{name}</h4>
                <p>{desc}</p>
                <span className="pips" role="img" aria-label={format(m.meta.lv, { n: level, max: OAK_MAX })}>
                  {Array.from({ length: OAK_MAX }, (_, i) => <i key={i} data-on={i < level} />)}
                </span>
              </div>
              <button className="btn oakcard__buy" disabled={!canBuyOak(wallet, n.id)} onClick={() => onBuy(n.id)} data-qa={`oak-buy-${n.id}`}>
                {cost === null ? (
                  <b>{m.meta.maxed}</b>
                ) : (
                  <>
                    <b>{m.meta.upgrade}</b>
                    <small><Icon name={COIN[n.currency]} /> {cost}</small>
                  </>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="oak__foot">
        <p>{m.meta.intro}</p>
        <button className="btn" disabled={!oakTotal(wallet.oakUpgrades)} onClick={onReset} data-qa="oak-reset"><Icon name="undo" /> {m.meta.reset}</button>
      </div>
    </Modal>
  );
}
