import {useEffect, useRef} from 'react';
import {Spring} from '../../src/core/spring';

const n = (v: number) => +v.toFixed(2);
/** A bar with a panel standing on it, drawn as one outline. Where they meet, the corner is filled in with a curve. `h` 0 leaves the bar alone. */
export function barPath(W: number, H: number, top: number, r: number, x0: number, x1: number, h: number, pr: number, f: number): string {
  const B = top + H, y = top - h, e = Math.max(0, h);
  if (e < 0.5) return `M0 ${n(top + r)}A${r} ${r} 0 0 1 ${r} ${n(top)}H${n(W - r)}A${r} ${r} 0 0 1 ${W} ${n(top + r)}V${n(B - r)}A${r} ${r} 0 0 1 ${n(W - r)} ${n(B)}H${r}A${r} ${r} 0 0 1 0 ${n(B - r)}Z`;
  // Near an end of the bar its own corner and the filled one share what room there is, down to nothing.
  const side = (d: number) => { const k = Math.min(1, Math.max(0, d) / (r + f)); return [k * r, Math.min(k * f, e / 2)]; };
  const [lr, lf] = side(x0), [rr, rf] = side(W - x1), p = Math.min(pr, (x1 - x0) / 2, e - Math.max(lf, rf)), a = Math.max(0, x0), b = Math.min(W, x1);
  return `M0 ${n(top + lr)}A${n(lr)} ${n(lr)} 0 0 1 ${n(lr)} ${n(top)}H${n(a - lf)}A${n(lf)} ${n(lf)} 0 0 0 ${n(a)} ${n(top - lf)}V${n(y + p)}A${n(p)} ${n(p)} 0 0 1 ${n(a + p)} ${n(y)}H${n(b - p)}A${n(p)} ${n(p)} 0 0 1 ${n(b)} ${n(y + p)}V${n(top - rf)}A${n(rf)} ${n(rf)} 0 0 0 ${n(b + rf)} ${n(top)}H${n(W - rr)}A${n(rr)} ${n(rr)} 0 0 1 ${W} ${n(top + rr)}V${n(B - r)}A${r} ${r} 0 0 1 ${n(W - r)} ${n(B)}H${r}A${r} ${r} 0 0 1 0 ${n(B - r)}Z`;
}
/** The island: `q` rounds its top corners when positive, and flares them out into the edge of the screen when negative. */
export function islandPath(cx: number, w: number, y: number, h: number, q: number, r: number): string {
  const l = cx - w / 2, t = cx + w / 2, b = y + h, a = Math.min(r, h / 2, w / 2), c = Math.min(Math.abs(q), h / 2);
  const head = q >= 0 ? `M${n(l)} ${n(y + c)}A${n(c)} ${n(c)} 0 0 1 ${n(l + c)} ${n(y)}H${n(t - c)}A${n(c)} ${n(c)} 0 0 1 ${n(t)} ${n(y + c)}` : `M${n(l)} ${n(y + c)}A${n(c)} ${n(c)} 0 0 0 ${n(l - c)} ${n(y)}H${n(t + c)}A${n(c)} ${n(c)} 0 0 0 ${n(t)} ${n(y + c)}`;
  return `${head}V${n(b - a)}A${n(a)} ${n(a)} 0 0 1 ${n(t - a)} ${n(b)}H${n(l + a)}A${n(a)} ${n(a)} 0 0 1 ${n(l)} ${n(b - a)}Z`;
}
/** Several numbers that spring together and are drawn once a frame. */
export function useSprings<K extends string>(first: Record<K, number>, draw: (v: Record<K, number>) => void, response = 0.3, damping = 0.86) {
  const now = useRef(draw); now.current = draw;
  const all = useRef<Record<K, Spring> | null>(null), due = useRef(0);
  if (!all.current) {
    all.current = {} as Record<K, Spring>;
    const paint = () => { due.current = 0; const v = {} as Record<K, number>; for (const k in all.current!) v[k] = all.current![k].value; now.current(v); };
    for (const k in first) all.current[k] = new Spring(first[k], () => { due.current ||= requestAnimationFrame(paint); }, response, damping, 0.1);
  }
  useEffect(() => () => { for (const k in all.current!) all.current![k].stop(); cancelAnimationFrame(due.current); due.current = 0; }, []);
  return {
    to: (v: Partial<Record<K, number>>) => { for (const k in v) all.current![k].to(v[k]!); },
    jump: (v: Partial<Record<K, number>>) => { for (const k in v) all.current![k].jump(v[k]!); },
    read: () => { const v = {} as Record<K, number>; for (const k in all.current!) v[k] = all.current![k].value; return v; },
  };
}
