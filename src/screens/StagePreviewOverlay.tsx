import { CHAPTERS, levelOrdinal } from '../game/catalog';
import type { BuildingId, LevelDef, WeatherId } from '../game/types';
import { useI18n } from '../i18n';
import { Icon, type IconName } from '../ui/Icons';
import { PhaseButtons } from '../ui/PhaseButtons';
import { PlotBlueprintSheet } from '../ui/PlotBlueprintSheet';
import { TopBar } from '../ui/TopBar';

const WEATHER_ICON: Record<WeatherId, IconName> = { fireflies: 'spark', petals: 'petal', leaves: 'leaf', mist: 'mist', snow: 'snow', eclipse: 'eclipse' };

interface Props {
  focusRef: (el: HTMLElement | null) => void;
  level: LevelDef;
  tod: number;
  onTod: (t: number) => void;
  plot: number | null;
  building: BuildingId;
  onBuilding: (b: BuildingId) => void;
  onClosePlot: () => void;
  onBack: () => void;
}

export function StagePreviewOverlay({ focusRef, level, tod, onTod, plot, building, onBuilding, onClosePlot, onBack }: Props) {
  const { t, m } = useI18n();
  const chapter = CHAPTERS[level.chapter - 1]!;
  const text = m.chapters[chapter.biome];
  return (
    <div className={`stage${plot !== null ? ' stage--sheet' : ''}`}>
      <TopBar
        left={<button className="btn btn--icon" onClick={onBack} aria-label={t('back')} data-qa="back"><Icon name="back" /></button>}
        kicker={`${t('level', { n: levelOrdinal(level) })} · ${t('cavesCount', { n: level.caves.length })}`}
        title={text[4 + level.index - 1]!}
        right={<span className="chip chip--weather" title={text[1]} aria-label={text[1]} role="img"><Icon name={WEATHER_ICON[chapter.weather]} /></span>}
      />
      <div className="stage-area stage__view" ref={focusRef}>
        {plot === null && <p className="hint">{t('tapPlot')}</p>}
      </div>
      {plot !== null && <PlotBlueprintSheet plot={plot} building={building} onBuilding={onBuilding} onClose={onClosePlot} />}
      <div className="timebar">
        <input
          type="range"
          min={0}
          max={1}
          step={0.005}
          value={tod}
          onChange={(e) => onTod(Number(e.target.value))}
          aria-label={t('timeOfDay')}
        />
        <PhaseButtons tod={tod} onTod={onTod} />
      </div>
    </div>
  );
}
