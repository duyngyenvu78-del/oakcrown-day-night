import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { LanguageMode } from '../game/types';
import { browserSignals, detectAuto, detectOffline, isLocale, nativeLanguage, RECHECK_DEBOUNCE_MS, urlOverride } from './detector';
import de from './locales/de';
import en from './locales/en';
import es from './locales/es';
import fr from './locales/fr';
import id from './locales/id';
import ja from './locales/ja';
import ko from './locales/ko';
import pt from './locales/pt';
import th from './locales/th';
import vi from './locales/vi';
import zhCN from './locales/zh-CN';
import zhTW from './locales/zh-TW';
import type { Locale, Messages, UiKey } from './types';

export const MESSAGES: Record<Locale, Messages> = { vi, en, ja, ko, 'zh-CN': zhCN, 'zh-TW': zhTW, th, id, fr, de, es, pt };

export type Vars = Record<string, string | number>;
export const format = (s: string, vars?: Vars): string => (vars ? s.replace(/\{(\w+)\}/g, (all, k: string) => String(vars[k] ?? all)) : s);

interface I18n {
  locale: Locale;
  m: Messages;
  t: (key: UiKey, vars?: Vars) => string;
  mode: LanguageMode;
  choose: (locale: Locale) => void;
  chooseAuto: () => void;
  /** ngôn ngữ cũ, khi vừa tự đổi theo khu vực */
  switchedFrom: Locale | null;
  undoSwitch: () => void;
  dismissSwitch: () => void;
}

const Ctx = createContext<I18n | null>(null);

interface Props {
  mode: LanguageMode;
  manualLocale?: string;
  onPreference: (mode: LanguageMode, manualLocale?: Locale) => void;
  children: ReactNode;
}

export function I18nProvider({ mode, manualLocale, onPreference, children }: Props) {
  const [override, setOverride] = useState<Locale | null>(() => urlOverride(location.search, navigator.languages));
  const [auto, setAuto] = useState<Locale>(() => {
    const s = browserSignals();
    return detectOffline(s.timeZone, s.languages);
  });
  const [switchedFrom, setSwitchedFrom] = useState<Locale | null>(null);
  const manual = mode === 'manual' && isLocale(manualLocale) ? manualLocale : null;
  const locale = override ?? manual ?? auto;

  const autoRef = useRef(auto);
  autoRef.current = auto;
  const lastCheck = useRef(0);
  const lastSignal = useRef('');

  const check = useCallback(async (announce: boolean) => {
    const s = browserSignals();
    const signal = `${s.timeZone}|${s.languages.join(',')}`;
    const signalChanged = signal !== lastSignal.current;
    lastSignal.current = signal;
    lastCheck.current = Date.now();
    const result = await detectAuto({ ...s, deviceLanguage: await nativeLanguage() });
    // Geo-IP lỗi khi kiểm lại mà thiết bị không đổi vùng: giữ nguyên.
    if (announce && result.source === 'offline' && !signalChanged) return;
    const previous = autoRef.current;
    if (result.locale === previous) return;
    autoRef.current = result.locale;
    setAuto(result.locale);
    if (announce) setSwitchedFrom(previous);
  }, []);

  useEffect(() => {
    if (override || manual) return;
    void check(false);
    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastCheck.current >= RECHECK_DEBOUNCE_MS) void check(true);
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [override, manual, check]);

  const m = MESSAGES[locale];
  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = m.ui.appTitle;
  }, [locale, m]);

  const value = useMemo<I18n>(
    () => ({
      locale,
      m,
      t: (key, vars) => format(m.ui[key], vars),
      mode,
      choose: (next) => {
        setOverride(null);
        setSwitchedFrom(null);
        onPreference('manual', next);
      },
      chooseAuto: () => {
        setOverride(null);
        onPreference('auto');
      },
      switchedFrom,
      undoSwitch: () => {
        if (switchedFrom) onPreference('manual', switchedFrom);
        setSwitchedFrom(null);
      },
      dismissSwitch: () => setSwitchedFrom(null),
    }),
    [locale, m, mode, onPreference, switchedFrom],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n(): I18n {
  const v = useContext(Ctx);
  if (!v) throw new Error('useI18n ngoài I18nProvider');
  return v;
}
