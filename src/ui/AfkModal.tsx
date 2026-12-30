// Quà Tuần Tra treo máy: đồng hồ tích lũy, sản lượng theo chương, quà đang chờ.
import { useState } from 'react';
import { sfx } from '../audio/sound';
import { AFK_CAP_MS, afkChapter, afkElapsed, afkPending, afkRates, canClaimAfk, claimAfk } from '../game/afk';
import type { Loot } from '../game/rewards';
import type { SaveData } from '../game/types';
import { format, useI18n } from '../i18n';
import { Icon } from './Icons';
import { LootList } from './Loot';
import { Modal } from './Modal';
import { useNow } from './useNow';

export const clock = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, '0')).join(':');
};

export function AfkModal({ save, update, onClose }: { save: SaveData; update: (patch: (s: SaveData) => SaveData) => void; onClose: () => void }) {
  const { m } = useI18n();
  const k = m.kingdom;
  const tick = useNow();
  const now = Math.max(tick, save.afk.lastClaimAt);
  const [got, setGot] = useState<Loot | null>(null);
  const ms = afkElapsed(save, now);
  const rate = afkRates(save);
  return (
    <Modal title={k.afk} icon="clock" onClose={onClose} className="kmodal afk">
      <div className="afk__grid">
        <section className="card">
          <p className="afk__clock" data-qa="afk-clock">{clock(ms)}<small> / {clock(AFK_CAP_MS)}</small></p>
          <i className="afk__bar"><em style={{ width: `${(ms / AFK_CAP_MS) * 100}%` }} /></i>
          <h3>{format(k.rateTitle, { n: afkChapter(save) })}</h3>
          <ul className="afk__rates">
            <li className="cur cur--gold"><Icon name="coin" />{rate.goldPerHour}<small>{k.perHour}</small></li>
            <li className="cur cur--upgradeDust"><Icon name="dust" />{rate.dustPerHour}<small>{k.perHour}</small></li>
            <li className="cur cur--gems"><Icon name="gem" />{rate.gemsPer2h}<small>{k.per2h}</small></li>
          </ul>
        </section>
        <section className="card afk__loot">
          <h3>{got ? k.received : k.waiting}</h3>
          <LootList loot={got ?? afkPending(save, now)} />
          <button
            className="btn btn--primary"
            disabled={!canClaimAfk(save, now)}
            onClick={() => {
              const at = Date.now();
              const r = claimAfk(save, at);
              if (!r) return;
              sfx.upgrade();
              update((s) => claimAfk(s, at)?.save ?? s);
              setGot(r.loot);
            }}
            data-qa="afk-claim"
          >
            {k.claimGift}
          </button>
        </section>
      </div>
    </Modal>
  );
}
