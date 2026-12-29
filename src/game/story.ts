// Biên Niên Sử Bích Lâm: slide truyện tranh mở đầu và kết chương.
export type StoryId = `c${1 | 2 | 3 | 4 | 5 | 6}_${'in' | 'out'}`;
/** mã cảnh minh họa SVG */
export type ArtId =
  | 'oak_sun' | 'shatter' | 'ash_wolves' | 'ironfang_falls' | 'oak_shard'
  | 'rain_valley' | 'bat_mother' | 'blossom_shard' | 'bear_oath'
  | 'burning_wood' | 'crow_spares' | 'monkey_drops' | 'hare_workshop'
  | 'broken_dome' | 'ice_stag' | 'torn_page' | 'bear_confess' | 'owl_read'
  | 'blizzard' | 'owl_joins' | 'sword_down' | 'cocoon_break'
  | 'eclipse' | 'four_tribes' | 'light_rays' | 'second_dawn';

export const STORIES: Record<StoryId, ArtId[]> = {
  c1_in: ['oak_sun', 'shatter', 'ash_wolves'],
  c1_out: ['ironfang_falls', 'oak_shard'],
  c2_in: ['rain_valley', 'bat_mother'],
  c2_out: ['blossom_shard', 'bear_oath'],
  c3_in: ['burning_wood', 'crow_spares'],
  c3_out: ['monkey_drops', 'hare_workshop'],
  c4_in: ['broken_dome', 'ice_stag'],
  c4_out: ['torn_page', 'owl_read', 'bear_confess'],
  c5_in: ['blizzard', 'owl_joins'],
  c5_out: ['sword_down', 'cocoon_break'],
  c6_in: ['eclipse', 'four_tribes'],
  c6_out: ['light_rays', 'second_dawn'],
};
export const STORY_IDS = Object.keys(STORIES) as StoryId[];

/** Đã mở trong Biên Niên Sử: chương đã tới (mở đầu) hoặc đã phá (kết). */
export function storyUnlocked(id: StoryId, unlockedLevel: number, cleared: readonly number[], seen: readonly string[] = []): boolean {
  if (seen.includes(id)) return true;
  const chapter = Number(id[1]);
  return id.endsWith('_in') ? unlockedLevel > (chapter - 1) * 5 : cleared.includes(chapter);
}
