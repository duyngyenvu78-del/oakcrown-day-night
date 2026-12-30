// Chỉ en + vi nằm trong bundle đầu; 10 ngôn ngữ còn lại tải theo nhu cầu (mỗi ngôn ngữ một chunk).
import en from './locales/en';
import vi from './locales/vi';
import type { Locale, Messages } from './types';

type LazyLocale = Exclude<Locale, 'en' | 'vi'>;
const LOADERS: Record<LazyLocale, () => Promise<{ default: Messages }>> = {
  ja: () => import('./locales/ja'),
  ko: () => import('./locales/ko'),
  'zh-CN': () => import('./locales/zh-CN'),
  'zh-TW': () => import('./locales/zh-TW'),
  th: () => import('./locales/th'),
  id: () => import('./locales/id'),
  fr: () => import('./locales/fr'),
  de: () => import('./locales/de'),
  es: () => import('./locales/es'),
  pt: () => import('./locales/pt'),
};

const ready = new Map<Locale, Messages>([['en', en], ['vi', vi]]);
export const cachedMessages = (locale: Locale): Messages | undefined => ready.get(locale);
export const fallbackMessages = en;

/** Tải (một lần) và nhớ lại. Lỗi mạng thì ném ra, lần sau thử lại được. */
export async function loadMessages(locale: Locale): Promise<Messages> {
  const hit = ready.get(locale);
  if (hit) return hit;
  const m = (await LOADERS[locale as LazyLocale]()).default;
  ready.set(locale, m);
  return m;
}
