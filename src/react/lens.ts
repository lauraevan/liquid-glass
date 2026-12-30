import {useRef, useState, type PointerEvent, type RefObject} from 'react';
import {Spring} from '../core';
import {useIsoLayoutEffect} from './context';

/**
 * Selection that turns into a lens while held, shared by tab bars and segmented
 * controls. `empty` means nothing in this track is selected. Items inside the track carry `data-lens-item`. The track gets the shape as
 * custom properties, which place `.lg-pill` (below the labels), `.lg-tint` (labels in the accent colour, cut to the shape) and `.lg-lens` (on top).
 */
export function useLensTrack(track: RefObject<HTMLElement | null>, index: number, onSelect: (i: number) => void, deps: unknown, empty = false) {
  const [held, setHeld] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const spring = useRef<Spring | null>(null);
  const lift = useRef<Spring | null>(null);
  const landAfter = useRef(0);
  const size = useRef({item: 0, height: 0, width: 0, gx: 0, gy: 0, inset: 0, centres: [] as number[]});
  const drag = useRef<{id: number; at: number} | null>(null);
  const swallow = useRef(false);

  const items = () => [...(track.current?.querySelectorAll<HTMLElement>('[data-lens-item]') ?? [])];
  const nearest = (x: number) => {
    let best = 0, d = Infinity;
    items().forEach((el, i) => {
      const e = Math.abs(el.offsetLeft + el.offsetWidth / 2 - x);
      if (e < d && !(el as HTMLButtonElement).disabled) { d = e; best = i; }
    });
    return best;
  };
  /** Everything is drawn from two numbers, where the selection is and how far it has lifted off, so the mark, the lens and the coloured labels are always one shape. */
  const draw = () => {
    const t = track.current, x = spring.current, up = lift.current;
    if (!t || !x || !up) return;
    // Lands once it has arrived, not when the finger leaves.
    if (up.target && !drag.current && performance.now() > landAfter.current && Math.abs(x.value - x.target) < 5) up.to(0);
    const l = up.value, s = Math.min(0.1, Math.abs(x.velocity) / 9500) * Math.min(1, Math.max(0, l)), {item, height, gx, gy, width} = size.current;
    const w = (item + 2 * gx * l) * (1 + s * 0.6), h = (height + 2 * gy * l) * (1 - s), left = x.value - w / 2, top = (height - h) / 2;
    const set = (k: string, v: string) => t.style.setProperty(k, v);
    set('--lg-x', `${left}px`); set('--lg-y', `${top}px`); set('--lg-w', `${w}px`); set('--lg-h', `${h}px`); set('--lg-track-w', `${width}px`);
    // The bar lights up around the lens.
    t.parentElement?.style.setProperty('--lg-px', `${x.value + size.current.inset}px`);
    set('--lg-show', String(Math.min(1, Math.max(0, l * 3))));
    const lifted = up.target > 0 || l > 0.01;
    if (lifted !== t.hasAttribute('data-lifted')) t.toggleAttribute('data-lifted', lifted);
    // Measured beforehand: reading layout here would force it again on every frame.
    items().forEach((el, i) => { const lit = Math.abs(size.current.centres[i] - x.value) < w / 2 - 26; if (lit !== el.hasAttribute('data-lit')) el.toggleAttribute('data-lit', lit); });
  };
  const raise = () => { landAfter.current = performance.now() + 140; lift.current!.to(1); };
  const centreOf = (i: number) => { const el = items()[i]; return el ? el.offsetLeft + el.offsetWidth / 2 : 0; };

  useIsoLayoutEffect(() => {
    const t = track.current!;
    spring.current = new Spring(centreOf(index), draw, 0.27, 0.86);
    lift.current = new Spring(0, draw, 0.21, 0.72, 0.003);
    const measure = () => {
      const el = items()[index] ?? items()[0];
      const css = getComputedStyle(t), px = (k: string) => parseFloat(css.getPropertyValue(k)) || 0;
      if (el) size.current = {item: el.offsetWidth, height: el.offsetHeight, width: t.offsetWidth, gx: Math.max(px('--lg-grow-x') * .7, px('--lg-grow-x') - Math.max(0, el.offsetWidth - 77) * .3), inset: t.offsetLeft, gy: px('--lg-grow-y'), centres: items().map((e) => e.offsetLeft + e.offsetWidth / 2)};
      if (!drag.current) spring.current!.jump(centreOf(index));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(t);
    return () => { ro.disconnect(); spring.current!.stop(); lift.current!.stop(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deps]);
  useIsoLayoutEffect(() => {
    const el = items()[index];
    if (!el || drag.current || !spring.current) return;
    size.current.item = el.offsetWidth;
    if (Math.abs(spring.current.target - centreOf(index)) > 1) raise();
    spring.current.to(centreOf(index));
  }, [index]);

  const local = (e: PointerEvent) => {
    const t = track.current!, r = t.getBoundingClientRect(), k = r.width / t.offsetWidth || 1;
    const els = items(), first = els[0], last = els[els.length - 1];
    const x = (e.clientX - r.left) / k;
    return Math.max(first.offsetLeft + first.offsetWidth / 2, Math.min(last.offsetLeft + last.offsetWidth / 2, x));
  };
  const finish = (e: PointerEvent, commit: boolean) => {
    if (drag.current?.id !== e.pointerId) return;
    const i = drag.current.at;
    drag.current = null;
    setHeld(false); setHover(null);
    swallow.current = true;
    setTimeout(() => { swallow.current = false; }, 0);
    spring.current!.to(centreOf(commit ? i : index));
    lift.current!.to(1);
    if (commit && (i !== index || empty)) onSelect(i);
  };
  return {
    held,
    /** The item to show as selected right now, including while dragging. */
    active: hover ?? index,
    handlers: {
      onPointerDown(e: PointerEvent<HTMLElement>) {
        if (e.button || !(e.target as Element).closest('[data-lens-item]:not(:disabled)')) return;
        const at = nearest(local(e));
        drag.current = {id: e.pointerId, at};
        e.currentTarget.setPointerCapture(e.pointerId);
        setHeld(true); setHover(at);
        raise();
        spring.current!.to(centreOf(at));
      },
      onPointerMove(e: PointerEvent<HTMLElement>) {
        if (drag.current?.id !== e.pointerId || !e.movementX) return;
        const x = local(e), at = nearest(x);
        spring.current!.to(x);
        if (at !== drag.current.at) { drag.current.at = at; setHover(at); }
      },
      onPointerUp: (e: PointerEvent<HTMLElement>) => finish(e, true),
      onPointerCancel: (e: PointerEvent<HTMLElement>) => finish(e, false),
      onKeyDown(e: React.KeyboardEvent<HTMLElement>) {
        const step = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[e.key];
        if (!step) return;
        e.preventDefault();
        const els = items();
        let i = index;
        do i = (i + step + els.length) % els.length; while ((els[i] as HTMLButtonElement).disabled && i !== index);
        onSelect(i); els[i].focus();
      },
    },
    /** Click handler for items: covers keyboards and assistive tech, which send no pointer events. */
    click: (i: number) => () => { if (!swallow.current && (i !== index || empty)) onSelect(i); },
  };
}
