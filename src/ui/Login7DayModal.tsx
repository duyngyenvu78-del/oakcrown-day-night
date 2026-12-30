// Tân Thủ 7 Ngày: bảy ô nằm ngang, nổi bật ngày 2 (vũ khí Tím), ngày 5 (10 chìa) và ngày 7 (Miên Lạc).
import { sfx } from '../audio/sound';
import { canClaimLogin, claimLogin, LOGIN_REWARDS, loginReward } from '../game/loginRewards';
import { dateKey } from '../game/modes';
import type { SaveData } from '../game/types';
import { format, useI18n } from '../i18n';
import { Icon } from './Icons';
import { LootList } from './Loot';
import { parseKey } from '../game/gear';
import { Modal } from './Modal';

const STAR_DAYS = [1, 4, 6];

export function Login7DayModal({ save, update, onClose }: { save: SaveData; update: (patch: (s: SaveData) => SaveData) => void; onClose: () => void }) {
  const { m } = useI18n();
  const k = m.kingdom;
  const today = dateKey(new Date());
  const ready = canClaimLogin(save, today);
  const { claimed } = save.login;
  return (
    <Modal title={k.day7} icon="calendar" onClose={onClose} className="kmodal week">
      <ol className="week__grid">
        {LOGIN_REWARDS.map((reward, i) => {
          const done = i < claimed;
          const current = ready && i === claimed;
          return (
            <li key={i} className={`card day7${done ? ' day7--done' : ''}${current ? ' day7--today' : ''}${STAR_DAYS.includes(i) ? ' day7--star' : ''}`} data-qa={`day-${i + 1}`}>
              <b>{format(k.dayN, { n: i + 1 })}</b>
              <LootList loot={done ? reward : loginReward(save, i)} />
              {reward.items?.map((key) => (
                <em key={key} className={`day7__item r-${parseKey(key).rarity}`}>{m.items[parseKey(key).tpl]}</em>
              ))}
              {done && <small><Icon name="check" />{k.claimed}</small>}
            </li>
          );
        })}
      </ol>
      <button
        className="btn btn--primary"
        disabled={!ready}
        onClick={() => {
          sfx.upgrade();
          update((s) => claimLogin(s, today)?.save ?? s);
        }}
        data-qa="day7-claim"
      >
        {ready ? k.claim : claimed >= LOGIN_REWARDS.length ? k.allClaimed : k.comeTomorrow}
      </button>
    </Modal>
  );
}
