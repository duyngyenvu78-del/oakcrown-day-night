import { Icon } from './Icons';

export function Stars({ n, className }: { n: number; className?: string }) {
  return (
    <span className={`starrow${className ? ` ${className}` : ''}`} role="img" aria-label={`${n}/3`}>
      {[1, 2, 3].map((i) => (
        <Icon key={i} name="star" className={i <= n ? 'on' : 'off'} />
      ))}
    </span>
  );
}
