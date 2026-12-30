import type { ReactNode } from 'react';

/** 3 cột với hai cột bên bằng nhau: tiêu đề luôn đúng tâm. */
export function TopBar({ left, title, kicker, right }: { left: ReactNode; title: ReactNode; kicker: ReactNode; right: ReactNode }) {
  return (
    <header className="topbar">
      <div className="topbar__side">{left}</div>
      <div className="topbar__title">
        <small>{kicker}</small>
        <strong>{title}</strong>
      </div>
      <div className="topbar__side topbar__side--end">{right}</div>
    </header>
  );
}
