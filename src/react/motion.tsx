import {useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject} from 'react';
import {Spring, type GlassOptics} from '../core';
import {cx} from './context';
import {Material} from './glass';

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** 0 until `a`, 1 from `b` on. */
const between = (v: number, a: number, b: number) => clamp((v - a) / (b - a));

interface Piece {spring: Spring; at: [number, number]; timer: number}
/**
 * Lets the pieces of a panel pour out of one point and run back into it. Every piece has a spring of
 * its own, so opening, closing and dragging can interrupt each other at any moment. It writes to
 * `translate`, `scale` and `opacity`, which leaves `transform` to whoever else moves the piece.
 */
export function usePour(root: RefObject<HTMLElement | null>, selector: string, open: boolean, origin: (el: HTMLElement) => [number, number], {pull = 0.5, small = 0.35, step = 16}: {pull?: number; small?: number; step?: number} = {}) {
  const pieces = useRef(new Map<HTMLElement, Piece>());
  const was = useRef(false);
  const at = useRef(origin); at.current = origin;
  const make = (el: HTMLElement): Piece => {
    const p: Piece = {at: [0, 0], timer: 0, spring: new Spring(0, (v) => {
      const rest = v === 1, s = el.style;
      s.translate = rest ? '' : `${p.at[0] * (1 - v) * pull}px ${p.at[1] * (1 - v) * pull}px`;
      s.scale = rest ? '' : String(Math.max(0.01, mix(small, 1, v)));
      // Not quite 0: glass that cannot be seen is not drawn, and would lag behind once it can.
      s.opacity = v >= 0.5 ? '' : String(clamp(v * 2, 0.012));
    }, 0.42, 0.74, 0.002)};
    return p;
  };
  const measure = () => {
    const all = [...(root.current?.querySelectorAll<HTMLElement>(selector) ?? [])];
    if (!all.length) return;
    // Layout positions, so that a piece in flight does not disturb the sum.
    const o = at.current(root.current!);
    for (const el of all) {
      let x = el.offsetWidth / 2, y = el.offsetHeight / 2;
      for (let e: HTMLElement | null = el; e && e !== root.current; e = e.offsetParent as HTMLElement | null) { x += e.offsetLeft; y += e.offsetTop; }
      const p = pieces.current.get(el);
      if (p) p.at = [o[0] - x, o[1] - y];
    }
  };
  const go = (to: number, only?: HTMLElement[]) => {
    measure();
    const list = [...pieces.current].filter(([el]) => !only || only.includes(el)).sort(([, a], [, b]) => Math.hypot(...a.at) - Math.hypot(...b.at));
    list.forEach(([, p], i) => {
      clearTimeout(p.timer);
      p.spring.response = to ? 0.42 : 0.26; p.spring.damping = to ? 0.74 : 1;
      const wait = to && p.spring.value < 0.02 ? i * step : 0;
      if (wait) p.timer = window.setTimeout(() => p.spring.to(to), wait); else p.spring.to(to);
    });
  };
  useLayoutEffect(() => {
    const now = new Set(root.current?.querySelectorAll<HTMLElement>(selector) ?? []), added: HTMLElement[] = [];
    for (const [el, p] of pieces.current) if (!now.has(el)) { p.spring.stop(); clearTimeout(p.timer); pieces.current.delete(el); }
    for (const el of now) if (!pieces.current.has(el)) { const p = make(el); pieces.current.set(el, p); p.spring.jump(0); added.push(el); }
    if (open !== was.current) { was.current = open; go(open ? 1 : 0); } else if (added.length && open) {
      // One that joins an open panel swells where it stands.
      for (const el of added) { const p = pieces.current.get(el)!; p.at = [0, 0]; p.spring.to(1); }
    }
  });
  useEffect(() => () => { for (const p of pieces.current.values()) { p.spring.stop(); clearTimeout(p.timer); } pieces.current.clear(); was.current = false; }, []);
  return {
    /** Puts everything part of the way, for a finger that pulls the panel open. */
    hold: useCallback((v: number) => { measure(); [...pieces.current.values()].sort((a, b) => Math.hypot(...a.at) - Math.hypot(...b.at)).forEach((p, i, l) => { clearTimeout(p.timer); p.spring.jump(clamp(v * 1.35 - (0.35 * i) / l.length)); }); }, []), // eslint-disable-line react-hooks/exhaustive-deps
    settle: (v: 0 | 1) => { was.current = v === 1; go(v); },
    /** Shrinks one piece away before it is taken out. */
    leave: (el: HTMLElement | undefined, done: () => void) => { const p = el && pieces.current.get(el); if (!p) return done(); p.at = [0, 0]; p.spring.response = 0.2; p.spring.damping = 1; p.spring.to(0); setTimeout(done, 170); },
  };
}

/** Squash and spring back, for a glyph that has just changed state. */
export function useBounce<T extends HTMLElement>(value: unknown) {
  const ref = useRef<T>(null), was = useRef(value);
  useEffect(() => {
    if (was.current === value) return;
    was.current = value;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    ref.current?.animate?.([{scale: 0.78}, {scale: 1.12, offset: 0.4}, {scale: 0.97, offset: 0.72}, {scale: 1}], {duration: 460, easing: 'ease-out'});
  }, [value]);
  return ref;
}

export interface Rect {x: number; y: number; w: number; h: number; r: number}
export interface MorphProps {
  open: boolean;
  /** Where it grows out of, and what it looked like there. */
  from: () => Rect; face?: ReactNode;
  /** Where it ends up, given the height its content wants at `width`. */
  to: (height: number) => Rect; /** `max-content` lets the content decide. */ width: number | 'max-content';
  optics?: Partial<GlassOptics>; thick?: boolean; /** Starts out as the glass of a bar. */ swell?: boolean;
  /** 0 at the start, 1 when fully open. A little more in between. */
  onProgress?: (p: number) => void; onClosed?: () => void; /** Escape pressed inside. */ onEscape?: () => void;
  className?: string; style?: CSSProperties; label?: string; children?: ReactNode;
}
/** One piece of glass that grows from a tile into a panel, and shrinks back into it. */
export function Morph({open, from, face, to, width, optics, thick = true, swell, onProgress, onClosed, onEscape, className, style, label, children}: MorphProps) {
  const box = useRef<HTMLDivElement>(null), body = useRef<HTMLDivElement>(null), front = useRef<HTMLDivElement>(null);
  const live = useRef({from, to, onProgress, onClosed, open}); live.current = {from, to, onProgress, onClosed, open};
  const spring = useRef<Spring | null>(null), tall = useRef(0);
  const draw = (p: number) => {
    const el = box.current;
    if (!el || !body.current) return;
    const a = live.current.from(), b = live.current.to(tall.current || body.current.offsetHeight), s = el.style;
    s.left = `${mix(a.x, b.x, p)}px`; s.top = `${mix(a.y, b.y, p)}px`;
    s.width = `${Math.max(24, mix(a.w, b.w, p))}px`; s.height = `${Math.max(24, mix(a.h, b.h, p))}px`;
    s.setProperty('--lg-radius', `${mix(a.r, b.r, clamp(p))}px`);
    s.setProperty('--lg-thick', String(between(p, 0, 0.7)));
    body.current.style.opacity = String(between(p, 0.3, 0.75));
    body.current.style.transform = p >= 0.999 && p <= 1.001 ? '' : `scale(${mix(Math.max(0.5, a.w / b.w), 1, clamp(p, 0, 1.1))})`;
    if (front.current) { front.current.style.opacity = String(1 - between(p, 0, 0.35)); front.current.style.visibility = p > 0.4 ? 'hidden' : ''; front.current.style.width = `${a.w}px`; front.current.style.height = `${a.h}px`; }
    live.current.onProgress?.(p);
  };
  useLayoutEffect(() => {
    const s = spring.current = new Spring(0, (v) => { draw(v); if (!v && !live.current.open) live.current.onClosed?.(); }, 0.44, 0.78, 0.002);
    draw(0);
    // Content that changes height while open takes the glass along.
    const grow = new Spring(body.current!.offsetHeight, (v) => { tall.current = v; if (s.value === 1) draw(1); }, 0.38, 0.85);
    const size = new ResizeObserver(() => { const h = body.current?.offsetHeight; if (!h) return; if (s.value === 1) grow.to(h); else grow.jump(h); });
    size.observe(body.current!);
    return () => { size.disconnect(); s.stop(); grow.stop(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null, el = box.current!;
    if (!el.contains(before)) el.focus({preventScroll: true});
    return () => { 
      if (!el.contains(document.activeElement)) return;
      before?.focus?.({preventScroll: true});
      // The tile may still be hidden. The panel then takes the focus, so that Escape keeps working.
      if (document.activeElement !== before) el.parentElement?.closest<HTMLElement>('[role=dialog]')?.focus({preventScroll: true});
    };
  }, [open]);
  useEffect(() => {
    const s = spring.current!;
    if (!open) { s.response = 0.34; s.damping = 0.92; if (s.value === 0) live.current.onClosed?.(); else s.to(0); return; }
    // The glass has to be there before what it grows out of goes.
    let b = 0; const a = requestAnimationFrame(() => { b = requestAnimationFrame(() => { s.response = 0.44; s.damping = 0.78; s.to(1); }); });
    return () => { cancelAnimationFrame(a); cancelAnimationFrame(b); };
  }, [open]);
  return (
    <div ref={box} className={cx('lg-morph', className)} style={style} role="group" tabIndex={-1} aria-label={label} data-state={open ? 'open' : 'closed'} inert={!open} onKeyDown={(e) => { if (e.key === 'Escape' && onEscape) { e.stopPropagation(); onEscape(); } }}>
      <Material thick={thick} swell={swell} radius="css" optics={optics} />
      <div className="lg-morph-clip">
        <div ref={body} className="lg-morph-body" style={{width}}>{children}</div>
        {face && <div ref={front} className="lg-morph-face" inert aria-hidden>{face}</div>}
      </div>
    </div>
  );
}
/** Keeps something mounted until its closing movement has ended. */
export function useLinger<T>(value: T | null): [T | null, () => void] {
  const [kept, keep] = useState(value);
  if (value && value !== kept) keep(value);
  return [value ?? kept, () => keep(null)];
}
