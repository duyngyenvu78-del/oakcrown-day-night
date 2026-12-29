import { useEffect, useRef, useState } from 'react';

/** Số nhảy mượt tới giá trị mới. */
export function AnimatedNumber({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = from.current;
    const t0 = performance.now();
    let raf = requestAnimationFrame(function step(now) {
      const f = Math.min(1, Math.max(0, (now - t0) / 350));
      from.current = Math.round(start + (value - start) * f);
      setShown(from.current);
      if (f < 1) raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{shown}</>;
}
