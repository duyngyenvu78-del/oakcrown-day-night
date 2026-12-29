import { useEffect } from 'react';
import { useI18n } from '../i18n';
import { NATIVE_NAMES } from '../i18n/types';

export function LocaleToast() {
  const { t, locale, switchedFrom, undoSwitch, dismissSwitch } = useI18n();
  useEffect(() => {
    if (!switchedFrom) return;
    const timer = setTimeout(dismissSwitch, 8000);
    return () => clearTimeout(timer);
  }, [switchedFrom]);
  if (!switchedFrom) return null;
  return (
    <div className="toast" role="status">
      <span>{t('localeSwitched', { lang: NATIVE_NAMES[locale] })}</span>
      <button className="btn" onClick={undoSwitch}>{t('undo')}</button>
    </div>
  );
}
