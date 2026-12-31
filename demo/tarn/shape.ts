import {useEffect, useLayoutEffect, useRef} from 'react';
import {Spring} from '../../src/core/spring';

/** Several numbers that spring together and are drawn once a frame. */
export function useSprings<K extends string>(first: Record<K, number>, draw: (v: Record<K, number>) => void, response = 0.3, damping = 0.86) {
  const now = useRef(draw); now.current = draw;
  const all = useRef<Record<K, Spring> | null>(null), due = useRef(0);
  if (!all.current) {
    all.current = {} as Record<K, Spring>;
    const paint = () => { due.current = 0; const v = {} as Record<K, number>; for (const k in all.current!) v[k] = all.current![k].value; now.current(v); };
    for (const k in first) all.current[k] = new Spring(first[k], () => { due.current ||= requestAnimationFrame(paint); }, response, damping, 0.1);
  }
  useLayoutEffect(() => { const v = {} as Record<K, number>; for (const k in all.current!) v[k] = all.current![k].value; now.current(v); }, []);
  useEffect(() => () => { for (const k in all.current!) all.current![k].stop(); cancelAnimationFrame(due.current); due.current = 0; }, []);
  return {
    to: (v: Partial<Record<K, number>>) => { for (const k in v) all.current![k].to(v[k]!); },
    jump: (v: Partial<Record<K, number>>) => { for (const k in v) all.current![k].jump(v[k]!); },
    /** Sets how fast each one moves, in units a second, as after a throw. */
    push: (v: Partial<Record<K, number>>) => { for (const k in v) all.current![k].velocity = v[k]!; },
    read: () => { const v = {} as Record<K, number>; for (const k in all.current!) v[k] = all.current![k].value; return v; },
  };
}
