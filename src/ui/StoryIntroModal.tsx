import { useState } from 'react';
import { OPENING_SLIDES } from '../game/catalog';
import { useI18n } from '../i18n';

const ART = { sunstone: ['🌳', '🌞'], shatter: ['🌘', '💥'], ash: ['🐺', '🦊'] } as const;

export function StoryIntroModal({ onDone }: { onDone: () => void }) {
  const { m } = useI18n();
  const [index, setIndex] = useState(0);
  const slide = OPENING_SLIDES[index]!;
  const [title, text] = m.slides[slide.art];
  const last = index === OPENING_SLIDES.length - 1;
  return (
    <div className="modal">
      <div className="modal__panel story" role="dialog" aria-modal="true" aria-label={title}>
        <div className={`story__art story__art--${slide.art}`} aria-hidden="true">
          <span>{ART[slide.art][0]}</span>
          <span>{ART[slide.art][1]}</span>
        </div>
        <div className="modal__body">
          <h3>{title}</h3>
          <p>{text}</p>
          <p className="story__dots" aria-hidden="true">{OPENING_SLIDES.map((_, i) => (i === index ? '●' : '○')).join(' ')}</p>
          <div className="sheet__actions">
            <button className="btn sheet__demolish" onClick={onDone} data-qa="story-skip">{m.day.skip}</button>
            <button className="btn btn--primary sheet__go" onClick={() => (last ? onDone() : setIndex(index + 1))} data-qa="story-next">
              {last ? m.day.start : m.day.next}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
