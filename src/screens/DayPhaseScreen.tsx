import type { ModalId } from '../App';
import { BIOME_IDS, CHAPTERS, levelByOrdinal } from '../game/catalog';
import { courageRate, DIRS } from '../game/daySim';
import { format, useI18n } from '../i18n';
import { RuneChips } from '../ui/RuneChips';
import { Icon } from '../ui/Icons';
import { AnimatedNumber } from '../ui/AnimatedNumber';
import { BuildSheet } from '../ui/BuildSheet';
import { RadarPanel, SynergyPanel } from '../ui/DayPanels';
import { UpgradeSheet } from '../ui/UpgradeSheet';
import type { DayController } from './useDayController';

interface Props {
  focusRef: (el: HTMLElement | null) => void;
  day: DayController;
  onBack: () => void;
  onModal: (id: ModalId) => void;
}

export function DayPhaseScreen({ focusRef, day, onBack, onModal }: Props) {
  const { t, m } = useI18n();
  const battle = day.battle!;
  const wave = day.wave!;
  const building = battle.phase === 'day' || battle.phase === 'dawn';
  const links = day.synergies!.links.length + (day.synergies!.alliance ? 1 : 0);
  const alerted = DIRS.filter((d) => wave.boss?.dir === d || wave.groups.some((g) => g.dir === d));
  const nextDir = alerted[((day.look ? alerted.indexOf(day.look.dir) : -1) + 1) % alerted.length];
  const icon = building ? 'sun' : 'sunset';
  const endless = battle.run?.mode === 'endless';
  const title = endless
    ? format(m.season.ui.nightN, { n: battle.nightNumber })
    : m.day.stageNight.replace('{n}', String(battle.levelNumber)).replace('{a}', String(battle.nightNumber)).replace('{b}', String(battle.totalNights));
  const level = levelByOrdinal(battle.levelNumber);
  const weather = CHAPTERS[battle.chapterIndex]!.weather;
  const subtitle = endless ? m.season.ui.endless : m.chapters[BIOME_IDS[level.chapter - 1]!][4 + level.index - 1];
  const sheet =
    !building ? null
    : day.panel === 'radar' ? <RadarPanel day={day} />
    : day.panel === 'synergy' ? <SynergyPanel day={day} />
    : day.selected === null ? null
    : battle.plots[day.selected] ? <UpgradeSheet day={day} />
    : <BuildSheet day={day} />;
  const arrow = day.step !== null && day.step < 3 && !sheet ? day.layout[day.step === 1 ? 0 : 7] : undefined;
  const flash = (what: 'gold' | 'wood') => (day.shortage?.what === what ? { key: day.shortage.seq, className: 'chip chip--short' } : { key: 0, className: 'chip' });
  const gold = flash('gold');
  const wood = flash('wood');

  return (
    <div className={`day${sheet ? ' day--sheet' : ''}`}>
      <header className="daybar">
        <button className="btn btn--icon daybar__back" onClick={onBack} aria-label={t('back')} data-qa="back"><Icon name="back" /></button>
        <div className="topbar__title daybar__title">
          <strong>{title} <Icon name={icon} /></strong>
          <small>{subtitle}</small>
        </div>
        <button className="btn btn--icon daybar__gear" onClick={() => onModal('settings')} aria-label={t('settings')} data-qa="settings"><Icon name="gear" /></button>
        <div className="daybar__res">
          <span key={gold.key} className={gold.className} aria-label={`${m.day.berries}: ${battle.gold}`} title={m.day.berries} data-qa="gold"><Icon name="berry" /><AnimatedNumber value={battle.gold} /></span>
          <span key={wood.key + 1000} className={wood.className} aria-label={`${m.day.wood}: ${battle.wood}`} title={m.day.wood} data-qa="wood"><Icon name="wood" /><AnimatedNumber value={battle.wood} /></span>
        </div>
        <div className="daybar__tools">
          <button className={`btn synbadge${links ? ' synbadge--on' : ''}`} onClick={() => day.openPanel('synergy')} disabled={!building} aria-label={`${m.day.synergy}: ${links}`} data-qa="synergy">
            <Icon name="link" /> {links}
          </button>
          <button className="btn btn--icon" onClick={day.undo} disabled={!building || !battle.lastUndoAction} aria-label={t('undo')} data-qa="undo"><Icon name="undo" /></button>
        </div>
      </header>

      <div className="stage-area day__view" ref={focusRef}>
        {battle.phase === 'dawn' && (
          <p className="banner">
            <Icon name="sunset" /> {m.day.dawnHarvest}
            {day.bonus > 0 && <small>{m.night.preserved.split('{n}')[0]}<Icon name="berry" /> {day.bonus}{m.night.preserved.split('{n}')[1]}</small>}
          </p>
        )}
        {battle.phase === 'dusk' && <p className="hint">{t('skipHint')}</p>}
        {building && !sheet && day.step === null && <p className="weather">{m.season.weather[weather]}</p>}
        <div className="day__runes">
          <RuneChips runes={battle.runes} />
        </div>
      </div>

      {sheet}

      {building && !sheet && (
        <div className="actionbar">
          <button
            className="btn actionbar__radar"
            onClick={() => {
              if (nextDir) day.lookAt(nextDir);
              day.openPanel('radar');
            }}
            aria-label={m.day.radar}
            data-qa="radar"
          >
            <Icon name="radar" /><small>{alerted.length}</small>
          </button>
          <button className={`btn btn--primary actionbar__night${day.step === 3 ? ' pulse' : ''}`} onClick={day.callNight} data-qa="call-night">
            <span><Icon name="moon" /> {m.day.callNight}</span>
            <em aria-label={m.day.courage}>{m.day.courage} +{Math.round(courageRate(battle) * 100)}%</em>
          </button>
        </div>
      )}

      {battle.phase === 'dusk' && <button className="skiplayer" onClick={day.skipDusk} aria-label={t('skipHint')} data-qa="skip-dusk" />}

      {arrow && (
        <div className="coach" style={{ left: arrow.x, top: arrow.y }}>
          <i aria-hidden="true">▼</i>
          <span>{day.step === 1 ? m.day.hintGarden : m.day.hintDefense}</span>
        </div>
      )}
      {day.step !== null && !sheet && building && (
        <button className="btn coach__skip" onClick={day.finishTutorial} data-qa="coach-skip">{m.day.skip}</button>
      )}
    </div>
  );
}

