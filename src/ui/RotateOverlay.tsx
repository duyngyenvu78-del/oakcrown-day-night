// Nhắc xoay ngang trên điện thoại dọc. iPad dọc và phiên quay 9:16 (?capture=1) không bị chặn.
import { useState, useSyncExternalStore } from 'react';
import { useI18n } from '../i18n';

const QUERY = '(orientation: portrait) and (max-width: 639.98px)';
const subscribe = (onChange: () => void) => {
  const media = window.matchMedia(QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
};

export function useRotateNeeded(): boolean {
  const [bypass] = useState(() => {
    const q = new URLSearchParams(location.search);
    return q.get('capture') === '1' || q.get('allowPortrait') === '1';
  });
  const narrow = useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches);
  return narrow && !bypass;
}

export function RotateOverlay() {
  const { t } = useI18n();
  return (
    <div className="rotate" role="alertdialog" aria-modal="true" aria-labelledby="rotate-title" data-qa="rotate">
      <div className="rotate__card">
        <svg className="rotate__icon" viewBox="0 0 100 100" aria-hidden="true">
          <g className="rotate__phone">
            <rect x="33" y="20" width="34" height="60" rx="7" />
            <path d="M45 27 H55" />
          </g>
          <path d="M16 36 A37 37 0 0 1 36 15 M36 15 L27 14 M36 15 L33 24" />
          <path d="M84 64 A37 37 0 0 1 64 85 M64 85 L73 86 M64 85 L67 76" />
        </svg>
        <h2 id="rotate-title">{t('rotateTitle')}</h2>
        <p>{t('rotateHint')}</p>
      </div>
    </div>
  );
}
