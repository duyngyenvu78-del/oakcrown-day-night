// Chuỗi ưu tiên: (1) thủ công → (2) Geo-IP ẩn danh → (3) múi giờ + ngôn ngữ máy → (4) kiểm lại khi quay lại app.
import { COUNTRY_LOCALE, MULTILINGUAL, TIMEZONE_COUNTRY } from './geoMap';
import { LOCALES, type Locale } from './types';

export const GEO_TIMEOUT_MS = 1500;
export const RECHECK_DEBOUNCE_MS = 15 * 60 * 1000;

export const isLocale = (v: unknown): v is Locale => (LOCALES as readonly unknown[]).includes(v);

export function localeFromTag(tag: string | undefined | null): Locale | null {
  if (!tag) return null;
  const [lang = '', ...rest] = tag.replace(/_/g, '-').split('-');
  const l = lang.toLowerCase();
  if (l === 'zh') return rest.some((p) => /^(tw|hk|mo|hant)$/i.test(p)) && !rest.some((p) => /^hans$/i.test(p)) ? 'zh-TW' : 'zh-CN';
  if (l === 'in') return 'id';
  return isLocale(l) ? l : null;
}

const firstSupported = (languages: readonly string[], allowed?: readonly Locale[]): Locale | null => {
  for (const tag of languages) {
    const loc = localeFromTag(tag);
    if (loc && (!allowed || allowed.includes(loc))) return loc;
  }
  return null;
};

export function countryToLocale(country: string, languages: readonly string[] = []): Locale {
  const cc = country.toUpperCase();
  const multi = MULTILINGUAL[cc];
  if (multi) return firstSupported(languages, multi.options) ?? multi.fallback;
  return COUNTRY_LOCALE[cc] ?? 'en';
}

export function detectOffline(timeZone: string | undefined, languages: readonly string[], deviceLanguage?: string | null): Locale {
  const cc = timeZone ? TIMEZONE_COUNTRY[timeZone] : undefined;
  if (cc) return countryToLocale(cc, languages);
  return firstSupported(deviceLanguage ? [deviceLanguage, ...languages] : languages) ?? 'en';
}

export function urlOverride(search: string, languages: readonly string[] = []): Locale | null {
  const params = new URLSearchParams(search);
  const lang = localeFromTag(params.get('lang'));
  if (lang) return lang;
  const country = params.get('country');
  return country && /^[a-z]{2}$/i.test(country) ? countryToLocale(country, languages) : null;
}

export interface GeoEnv {
  protocol: string;
  native: boolean;
  online: boolean;
  apiUrl?: string;
}

/** null = không gọi mạng, đi thẳng tầng offline. */
export function geoEndpoint({ protocol, native, online, apiUrl }: GeoEnv): string | null {
  if (!online) return null;
  if (apiUrl) return apiUrl;
  return !native && (protocol === 'http:' || protocol === 'https:') ? '/api/geo' : null;
}

export async function fetchCountry(url: string, fetchImpl: typeof fetch = fetch, timeout = GEO_TIMEOUT_MS): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetchImpl(url, { signal: controller.signal, cache: 'no-store', credentials: 'omit' });
    if (!res.ok) return null;
    const body = (await res.json()) as { country?: unknown };
    return typeof body.country === 'string' && /^[A-Z]{2}$/i.test(body.country) ? body.country.toUpperCase() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export interface DetectInput {
  geoUrl: string | null;
  timeZone?: string;
  languages: readonly string[];
  deviceLanguage?: string | null;
  fetchImpl?: typeof fetch;
}

export async function detectAuto(input: DetectInput): Promise<{ locale: Locale; source: 'geo' | 'offline' }> {
  if (input.geoUrl) {
    const country = await fetchCountry(input.geoUrl, input.fetchImpl);
    if (country) return { locale: countryToLocale(country, input.languages), source: 'geo' };
  }
  return { locale: detectOffline(input.timeZone, input.languages, input.deviceLanguage), source: 'offline' };
}

interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
  Plugins?: { Device?: { getLanguageCode(): Promise<{ value: string }> } };
}
const capacitor = () => (globalThis as { Capacitor?: CapacitorGlobal }).Capacitor;

export function browserSignals() {
  let timeZone: string | undefined;
  try {
    timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    timeZone = undefined;
  }
  const languages = navigator.languages?.length ? [...navigator.languages] : [navigator.language];
  const geoUrl = geoEndpoint({
    protocol: location.protocol,
    native: capacitor()?.isNativePlatform?.() ?? false,
    online: navigator.onLine !== false,
    apiUrl: import.meta.env?.VITE_GEO_API_URL as string | undefined,
  });
  return { timeZone, languages, geoUrl };
}

/** Hook cho @capacitor/device khi đóng gói (Prompt 6). */
export async function nativeLanguage(): Promise<string | null> {
  try {
    return (await capacitor()?.Plugins?.Device?.getLanguageCode())?.value ?? null;
  } catch {
    return null;
  }
}
