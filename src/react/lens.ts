import {useRef, useState, type PointerEvent, type RefObject} from 'react';
import {Spring} from '../core';
import {useIsoLayoutEffect} from './context';

/**
 * Selection that turns into a lens while held, shared by tab bars and segmented
 * controls. `empty` means nothing in this track is selected. Items inside the track carry `data-lens-item`; `.lg-lens` (above) and
 * `.lg-pill` (below the labels) are both driven along x.
 */
export function useLensTrack(track: RefObject<HTMLElement | null>, index: number, onSelect: (i: number) => void, deps: unknown, empty = false) {
  const [held, setHeld] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const spring = useRef<Spring | null>(null);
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
  const place = (centre: number, velocity: number) => {
    const s = Math.min(0.07, Math.abs(velocity) / 9000);
    track.current?.querySelectorAll<HTMLElement>(':scope > .lg-lens, :scope > .lg-pill').forEach((el) => {
      el.style.setProperty('--lg-x', `${centre - el.offsetWidth / 2}px`);
      el.style.setProperty('--lg-stretch', String(1 + s));
      el.style.setProperty('--lg-squash', String(1 - s * 1.3));
    });
  };
  const centreOf = (i: number) => { const el = items()[i]; return el ? el.offsetLeft + el.offsetWidth / 2 : 0; };

  useIsoLayoutEffect(() => {
    const t = track.current!;
    spring.current = new Spring(centreOf(index), place, 0.38, 0.78);
    const measure = () => {
      const el = items()[index] ?? items()[0];
      if (el) t.style.setProperty('--lg-item-w', `${el.offsetWidth}px`);
      if (!drag.current) spring.current!.jump(centreOf(index));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(t);
    return () => { ro.disconnect(); spring.current!.stop(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deps]);
  useIsoLayoutEffect(() => {
    const el = items()[index];
    if (el) track.current!.style.setProperty('--lg-item-w', `${el.offsetWidth}px`);
    if (!drag.current) spring.current?.to(centreOf(index));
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
