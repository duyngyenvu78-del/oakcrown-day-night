import { useEffect, useRef, type ReactNode } from 'react';
import { useI18n } from '../i18n';
import { Icon, type IconName } from './Icons';

interface Props {
  title: string;
  icon?: IconName;
  onClose: () => void;
  children: ReactNode;
  className?: string;
  /** nằm cạnh tiêu đề (ví dụ số dư) */
  extra?: ReactNode;
}

export function Modal({ title, icon, onClose, children, className, extra }: Props) {
  const { t } = useI18n();
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCloseRef.current();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return (
    <div className="modal" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal__panel${className ? ` ${className}` : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <header className="modal__head">
          <h2>{icon && <Icon name={icon} />}{title}</h2>
          {extra}
          <button ref={closeRef} className="btn btn--icon" onClick={onClose} aria-label={t('close')} data-qa="close"><Icon name="close" /></button>
        </header>
        <div className="modal__body">{children}</div>
      </div>
    </div>
  );
}
