import { useState } from 'react';
import { BIOME_IDS, OPENING_SLIDES } from '../game/catalog';
import { STORIES, type StoryId } from '../game/story';
import { useI18n } from '../i18n';
import { StoryArt } from './StoryArt';

/** Truyện tranh ngắn: mỗi khung một tranh và một câu. */
/** intro: màn giới thiệu từ bìa, nút Bỏ qua nằm ở góc màn hình */
export function StorySlideModal({ ids, intro, onDone }: { ids: readonly StoryId[]; intro?: boolean; onDone: () => void }) {
  const { m } = useI18n();
  const [index, setIndex] = useState(0);
  const frames = ids.flatMap((id) => {
    const chapter = Number(id[1]);
    const name = m.chapters[BIOME_IDS[chapter - 1]!][0];
    const part = m.season.ui[id.endsWith('_in') ? 'storyIn' : 'storyOut'];
    return STORIES[id].map((art, i) => {
      // mở đầu Chương 1 dùng lại 3 khung mở màn đã có tiêu đề riêng
      const opening = id === 'c1_in' ? m.slides[OPENING_SLIDES[i]!.id as keyof typeof m.slides] : null;
      return { art, title: opening?.[0] ?? name, kicker: `${m.ui.chapter.replace('{n}', String(chapter))} · ${part}`, text: opening?.[1] ?? m.season.stories[id as Exclude<StoryId, 'c1_in'>][i]! };
    });
  });
  const frame = frames[Math.min(index, frames.length - 1)]!;
  const last = index >= frames.length - 1;
  return (
    <div className={`modal modal--story${intro ? ' modal--intro' : ''}`}>
      <button className="btn story__skip" onClick={onDone} data-qa="story-skip">{m.day.skip}</button>
      <div className="modal__panel story" role="dialog" aria-modal="true" aria-label={frame.title} data-qa="story">
        <div className="story__frame">
          <StoryArt key={frame.art} art={frame.art} />
        </div>
        <div className="modal__body">
          <small className="story__kicker">{frame.kicker}</small>
          <h3>{frame.title}</h3>
          <p className="story__text">{frame.text}</p>
          <p className="story__dots" aria-hidden="true">{frames.map((_, i) => (i === index ? '●' : '○')).join(' ')}</p>
          <button className="btn btn--primary" onClick={() => (last ? onDone() : setIndex(index + 1))} data-qa="story-next">
            {last ? (ids[ids.length - 1]!.endsWith('_out') ? m.ui.close : m.day.start) : m.day.next}
          </button>
        </div>
      </div>
    </div>
  );
}
