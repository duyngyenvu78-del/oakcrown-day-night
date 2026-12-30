// Lối vào Đêm Vĩnh Hằng và Săn Boss Trăng Máu.
import { useEffect, useState } from 'react';
import { BIOME_IDS, chapterByNumber } from '../game/catalog';
import { bossNightEvery, dailyChallenge, DAILY_REWARD, dateKey, msToTomorrow, weekRule } from '../game/modes';
import type { SaveData } from '../game/types';
import { format, useI18n } from '../i18n';
import { Icon } from './Icons';
import { Modal } from './Modal';

interface Props {
  mode: 'endless' | 'daily';
  save: SaveData;
  /** chương đang chọn ở sảnh */
  chapter: number;
  onStart: (chapter: number) => void;
  onClose: () => void;
}

const clock = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, '0')).join(':');
};

export function ModeModal({ mode, save, chapter, onStart, onClose }: Props) {
  const { m } = useI18n();
  const ui = m.season.ui;
  const [now, setNow] = useState(() => new Date());
  const [pick, setPick] = useState(chapter);
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (mode === 'endless') {
    const rule = weekRule(now);
    return (
      <Modal title={ui.endless} icon="infinity" onClose={onClose}>
        <p>{ui.endlessDesc}</p>
        <div className="mode__chapters">
          {BIOME_IDS.map((biome, i) => (
            <button key={biome} className="btn" aria-pressed={pick === i + 1} onClick={() => setPick(i + 1)} data-qa={`endless-${i + 1}`}>
              {m.chapters[biome][0]}
            </button>
          ))}
        </div>
        <section className="card">
          <small>{ui.weekRule}</small>
          <h4>{m.season.rules[rule][0]}</h4>
          <p>{m.season.rules[rule][1]}</p>
          <p><Icon name="crown" /> {m.chapters[BIOME_IDS[pick - 1]!][2]} · {format(ui.nightN, { n: bossNightEvery(rule) })}</p>
        </section>
        <p className="mode__line"><Icon name="crown" /> {format(ui.best, { n: save.bestEndlessNight })}</p>
        <button className="btn btn--primary mode__start" onClick={() => onStart(pick)} data-qa="mode-start">{ui.start}</button>
      </Modal>
    );
  }
  const key = dateKey(now);
  const challenge = dailyChallenge(key);
  const boss = m.chapters[chapterByNumber(challenge.chapter).biome];
  return (
    <Modal title={ui.daily} icon="bloodmoon" onClose={onClose}>
      <p>{ui.dailyDesc}</p>
      <section className="card">
        <small>{key} · {boss[0]}</small>
        <h4><Icon name="crown" /> {boss[2]}</h4>
        <p>{boss[3]}</p>
      </section>
      <section className="card">
        <small>{ui.modifiers}</small>
        <ul className="mode__mods">
          {challenge.mods.map((id) => (
            <li key={id}><b>{m.season.mods[id][0]}</b> — {m.season.mods[id][1]}</li>
          ))}
        </ul>
      </section>
      <p className="mode__line">{save.lastDailyClaimDate === key ? <><Icon name="check" /> {ui.claimed}</> : format(ui.reward, { c: DAILY_REWARD.crowns, s: DAILY_REWARD.seeds })}</p>
      <p className="mode__line"><Icon name="clock" /> {format(ui.nextIn, { t: clock(msToTomorrow(now)) })}</p>
      {save.dailyBestScore > 0 && <p className="mode__line"><Icon name="star" /> {format(ui.score, { n: save.dailyBestScore })}</p>}
      <button className="btn btn--primary mode__start" onClick={() => onStart(challenge.chapter)} data-qa="mode-start">{ui.start}</button>
    </Modal>
  );
}
