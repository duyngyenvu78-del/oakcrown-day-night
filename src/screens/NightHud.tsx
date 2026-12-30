// HUD chiến đấu: thanh trên, joystick động, cụm kỹ năng, mũi tên rìa màn, popup.
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { ModalId } from '../App';
import { BIOME_IDS, BOSSES, LEVELS } from '../game/catalog';
import type { BattleState } from '../game/daySim';
import { DASH_COOLDOWN, isBoss, nightProgress, remainingEnemies, REPAIR, skillReady } from '../game/night/nightSim';
import type { BossId } from '../game/types';
import { format, useI18n } from '../i18n';
import { RuneChips } from '../ui/RuneChips';
import type { NightAction } from './nightRunner';
import type { NightController } from './useNightController';
import { Glyph, Icon } from '../ui/Icons';
import { Stars } from '../ui/Stars';

const KEYS: Record<string, NightAction> = { Space: 'dash', Digit1: 'roar', KeyQ: 'roar', Digit2: 'rain', KeyE: 'rain', KeyR: 'repair', KeyJ: 'attack', Digit3: 'trap', KeyT: 'trap' };
const MOVE = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
const STICK_RADIUS = 52;

interface Props {
  night: NightController;
  battle: BattleState;
  onModal: (id: ModalId) => void;
  onLobby: () => void;
  onNextLevel: (levelNumber: number) => void;
}

export function NightHud({ night, battle, onModal, onLobby, onNextLevel }: Props) {
  const { t, m } = useI18n();
  const runner = night.runner!;
  const s = runner.state;
  const h = s.hero;
  const [stick, setStick] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null);
  const pointer = useRef<number | null>(null);
  const { popup, pause, resume } = night;

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (popup?.kind === 'pause') resume();
        else if (!popup) pause();
        return;
      }
      const action = KEYS[e.code];
      if (action) {
        e.preventDefault();
        if (!e.repeat) runner.press(action);
      } else if (MOVE.has(e.code)) {
        e.preventDefault();
        runner.setKey(e.code, true);
      }
    };
    const up = (e: KeyboardEvent) => runner.setKey(e.code, false);
    const blur = () => runner.releaseAll();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, [runner, popup, pause, resume]);

  useEffect(() => {
    pointer.current = null;
    setStick(null);
  }, [runner, popup]);

  const stickDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (pointer.current !== null) return;
    pointer.current = e.pointerId;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setStick({ x: e.clientX, y: e.clientY, dx: 0, dy: 0 });
  };
  const stickMove = (e: ReactPointerEvent) => {
    if (e.pointerId !== pointer.current || !stick) return;
    let dx = e.clientX - stick.x;
    let dy = e.clientY - stick.y;
    const len = Math.hypot(dx, dy);
    if (len > STICK_RADIUS) {
      dx *= STICK_RADIUS / len;
      dy *= STICK_RADIUS / len;
    }
    runner.setStick(dx / STICK_RADIUS, dy / STICK_RADIUS);
    setStick({ ...stick, dx, dy });
  };
  const stickUp = (e: ReactPointerEvent) => {
    if (e.pointerId !== pointer.current) return;
    pointer.current = null;
    runner.setStick(0, 0);
    setStick(null);
  };

  const castle = Math.max(0, s.castleHp / s.castleMax);
  const ui = m.season.ui;
  const hero = h.def;
  const heroText = m.heroes[hero.id];
  const short = m.season.short[hero.id];
  const bossName = (id: BossId) => m.chapters[BIOME_IDS[BOSSES.findIndex((b) => b.id === id)]!][2];
  const boss = s.boss?.alive ? s.boss : null;
  const mode = battle.run?.mode ?? 'campaign';
  const title =
    mode === 'endless'
      ? format(ui.nightN, { n: battle.nightNumber })
      : mode === 'daily'
        ? ui.daily
        : m.day.stageNight.replace('{n}', String(battle.levelNumber)).replace('{a}', String(battle.nightNumber)).replace('{b}', String(battle.totalNights));
  const chapterBoss = battle.run?.boss ?? BOSSES[battle.chapterIndex]!.id;

  const skill = (action: NightAction, icon: React.ReactNode, label: string, ready: boolean, cooling: number, full = label) => (
    <button
      className={`btn skill skill--${action}${ready ? ' skill--ready' : ''}`}
      style={{ '--cd': `${Math.round(Math.min(1, Math.max(0, cooling)) * 100)}%` } as React.CSSProperties}
      onPointerDown={(e) => {
        e.preventDefault();
        runner.press(action);
      }}
      aria-label={full}
      data-qa={action}
    >
      {icon}
      <small>{label}</small>
    </button>
  );

  return (
    <div className="nighthud">
      <div className="stickzone" onPointerDown={stickDown} onPointerMove={stickMove} onPointerUp={stickUp} onPointerCancel={stickUp} data-qa="stick" />
      {stick && (
        <div className="stick" style={{ left: stick.x, top: stick.y }} aria-hidden="true">
          <i style={{ transform: `translate(${stick.dx}px, ${stick.dy}px)` }} />
        </div>
      )}

      <header className="nightbar">
        <div className="nightbar__left">
          <button className="btn btn--icon" onClick={pause} aria-label={m.night.pause} data-qa="pause"><Icon name="pause" /></button>
          <div className={`hpbar${castle < 0.3 ? ' hpbar--low' : ''}`} role="meter" aria-label={m.night.castle} aria-valuenow={Math.round(castle * 100)}>
            <span><Icon name="oak" /> {Math.ceil(s.castleHp)}</span>
            <i><em style={{ width: `${castle * 100}%` }} /></i>
          </div>
        </div>
        <div className="topbar__title nightbar__title">
          <strong>{title}</strong>
          {boss ? (
            <div className="bossbar" role="meter" aria-label={bossName(boss.kind as BossId)} aria-valuenow={Math.round((boss.hp / boss.maxHp) * 100)}>
              <small><Icon name="crown" /> {bossName(boss.kind as BossId)}</small>
              <i><em style={{ width: `${(boss.hp / boss.maxHp) * 100}%` }} /></i>
            </div>
          ) : (
            <i className="wavebar" aria-hidden="true"><em style={{ width: `${nightProgress(s) * 100}%` }} /></i>
          )}
        </div>
        <div className="nightbar__right">
          <span className="chip" aria-label={`${m.day.berries}: ${s.gold}`}><Icon name="berry" />{s.gold}</span>
          {s.timeLimit > 0 && <span className="chip chip--timer" aria-label={format(ui.timeLeft, { n: Math.ceil(s.timeLimit - s.time) })}><Icon name="clock" />{Math.max(0, Math.ceil(s.timeLimit - s.time))}</span>}
          <span className="chip" aria-label={`${m.night.enemiesLeft}: ${remainingEnemies(s)}`}><Icon name="wolf" />{remainingEnemies(s)}</span>
        </div>
      </header>

      {runner.toast && <p key={runner.toast.seq} className="warnToast" role="status"><Icon name="warn" /> {format(m.night[runner.toast.key], { name: runner.toast.boss && isBoss(runner.toast.boss) ? bossName(runner.toast.boss) : '' })}</p>}
      {h.down > 0 && <p className="recover"><Icon name="clock" /> {format(m.night.recovering, { name: heroText[0], n: Math.ceil(h.down) })}</p>}
      {runner.marks.map((mark, i) => (
        <div key={i} className="edge" style={{ left: mark.x, top: mark.y }} aria-hidden="true">
          <i style={{ transform: `rotate(${mark.angle}rad) translateX(24px)` }}>➤</i>
          <span><Glyph emoji={mark.icon} /></span>
        </div>
      ))}

      <div className={`nighthud__pad${hero.id === 'mien_lac' ? ' nighthud__pad--trap' : ''}`}>
        {skill('rain', <Glyph emoji={hero.skills[1].icon} />, short[1], skillReady(s, 'rain'), h.rainCooldown / hero.skills[1].cooldown, heroText[6])}
        {skill('roar', <Glyph emoji={hero.skills[0].icon} />, short[0], skillReady(s, 'roar'), h.roarCooldown / hero.skills[0].cooldown, heroText[4])}
        {hero.id === 'mien_lac' && skill('trap', <Icon name="trap" />, ui.trap, h.traps > 0, h.traps > 0 ? 0 : 1)}
        {skill('repair', <Icon name="hammer" />, m.night.patch, s.repairCooldown <= 0 && s.gold >= REPAIR.cost, s.repairCooldown / REPAIR.cooldown)}
        {skill('dash', <Icon name="dash" />, m.night.dash, h.dashCooldown <= 0, h.dashCooldown / DASH_COOLDOWN)}
        {skill('attack', <Icon name="swords" />, m.night.attack, false, 0)}
        <div className="rage" role="meter" aria-label={t('rage')} aria-valuenow={Math.round(h.rage)}>
          <i><em style={{ width: `${h.rage}%` }} /></i>
          <small>{t('rage')} {Math.floor(h.rage)}%</small>
        </div>
      </div>

      {popup && (
        <div className="modal nightpop">
          <div className="modal__panel story" role="dialog" aria-modal="true" data-qa={`popup-${popup.kind}`}>
            <header className="modal__head">
              <h2>
                {popup.kind === 'pause' ? m.night.pause : popup.kind === 'victory' ? m.night.victory : popup.kind === 'daily' ? ui.dailyWin : mode === 'daily' ? ui.dailyLose : m.night.defeat}
              </h2>
              {popup.kind === 'pause' && <button className="btn btn--icon" onClick={() => onModal('settings')} aria-label={t('settings')}><Icon name="gear" /></button>}
            </header>
            <div className="modal__body">
              {popup.kind === 'victory' && (
                <>
                  <Stars n={popup.stars} className="stars" />
                  <p className="nightpop__line">{m.night.castleLeft.replace('{p}', String(popup.castle))}</p>
                  <p className="nightpop__line"><Icon name="crown" /> {t('crowns')} +{popup.reward.crowns} · <Icon name="spark" /> {t('seeds')} +{popup.reward.seeds}</p>
                  <ul className="unlocks">
                    {popup.unlocked.shards.map((id) => <li key={id}><Icon name="gem" /> {format(ui.shardLit, { name: m.shards[id][0] })}</li>)}
                    {popup.unlocked.heroes.map((id) => <li key={id}><Icon name="spark" /> {format(ui.heroJoined, { name: m.heroes[id][0] })}</li>)}
                    {popup.unlocked.modes && <li><Icon name="infinity" /> {ui.modesOpened}</li>}
                  </ul>
                  {popup.levelNumber < LEVELS.length && (
                    <button className="btn btn--primary" onClick={() => onNextLevel(popup.levelNumber + 1)} data-qa="next-level">{m.night.nextLevel}</button>
                  )}
                </>
              )}
              {popup.kind === 'daily' && (
                <>
                  <p className="nightpop__line nightpop__line--big">{format(ui.score, { n: popup.score })}</p>
                  <p className="nightpop__line">{m.night.castleLeft.replace('{p}', String(popup.castle))}</p>
                  <p className="nightpop__line">{popup.reward.crowns ? <><Icon name="crown" /> +{popup.reward.crowns} · <Icon name="spark" /> +{popup.reward.seeds}</> : ui.claimed}</p>
                </>
              )}
              {popup.kind === 'defeat' && (
                <>
                  <p className="nightpop__line nightpop__line--big">
                    {mode === 'endless'
                      ? format(ui.reached, { n: popup.nights })
                      : popup.boss !== null
                        ? m.night.bossMiss.replace('{name}', bossName(chapterBoss)).replace('{p}', String(popup.boss))
                        : m.night.nearMiss.replace('{n}', String(popup.enemies))}
                  </p>
                  <button className="btn btn--primary" onClick={night.retry} data-qa="retry">{m.night.retry}</button>
                </>
              )}
              {popup.kind === 'pause' && (
                <>
                  <RuneChips runes={battle.runes} />
                  <button className="btn btn--primary" onClick={resume} data-qa="resume">{m.night.resume}</button>
                  <button className="btn nightpop__btn" onClick={night.retry} data-qa="retry">{m.night.retry}</button>
                </>
              )}
              {popup.kind !== 'victory' && popup.kind !== 'daily' && mode !== 'daily' && (
                <button className="btn nightpop__btn" onClick={night.rearrange} data-qa="rearrange">{m.night.rearrangeDay}</button>
              )}
              <button className="btn nightpop__btn" onClick={onLobby} data-qa="to-lobby">{m.night.backLobby}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
