// Nhiệm vụ Ngày / Tuần, kèm Điểm Vé Mùa.
import { useState } from 'react';
import { sfx } from '../audio/sound';
import { claimAllQuests, claimQuest, questReady, QUESTS, rollQuests, type QuestScope } from '../game/quests';
import type { SaveData } from '../game/types';
import { useI18n } from '../i18n';
import { Icon } from './Icons';
import { LootList, Wallet } from './Loot';
import { Modal } from './Modal';

export function QuestsModal({ save, update, onClose }: { save: SaveData; update: (patch: (s: SaveData) => SaveData) => void; onClose: () => void }) {
  const { m } = useI18n();
  const k = m.kingdom;
  const [tab, setTab] = useState<QuestScope>('daily');
  const state = rollQuests(save.quests);
  const list = QUESTS.filter((q) => q.scope === tab);
  return (
    <Modal title={k.quests} icon="quest" onClose={onClose} className="kmodal quests" extra={<div className="kmodal__wallet"><Wallet currency="passPoints" value={save.passPoints} /></div>}>
      <div className="quests__tabs" role="group" aria-label={k.quests}>
        {(['daily', 'weekly'] as const).map((id) => (
          <button key={id} className="btn" aria-pressed={tab === id} onClick={() => setTab(id)} data-qa={`tab-${id}`}>
            {k[id]}
            {QUESTS.some((q) => q.scope === id && questReady(state, q)) && <i className="dotmark" />}
          </button>
        ))}
        <button
          className="btn btn--primary"
          disabled={!list.some((q) => questReady(state, q))}
          onClick={() => {
            sfx.upgrade();
            update((s) => claimAllQuests(s, tab)?.save ?? s);
          }}
          data-qa="quest-claim-all"
        >
          {k.claimAll}
        </button>
      </div>
      <ul className="quests__grid">
        {list.map((q) => {
          const n = state.progress[q.id] ?? 0;
          const done = state.claimed.includes(q.id);
          return (
            <li key={q.id} className={`card quest${done ? ' quest--done' : ''}`} data-qa={`quest-${q.id}`}>
              <div>
                <h4>{m.quests[q.id]}</h4>
                <p className="quest__progress">
                  <i><em style={{ width: `${(n / q.goal) * 100}%` }} /></i>
                  <b>{n}/{q.goal}</b>
                </p>
                <LootList loot={q.reward} />
              </div>
              {done ? (
                <span className="quest__done" title={k.claimed} aria-label={k.claimed}><Icon name="check" /></span>
              ) : (
                <button
                  className="btn"
                  disabled={!questReady(state, q)}
                  onClick={() => {
                    sfx.upgrade();
                    update((s) => claimQuest(s, q.id)?.save ?? s);
                  }}
                  data-qa={`claim-${q.id}`}
                >
                  {k.claim}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </Modal>
  );
}
