import {createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ElementType, type HTMLAttributes, type PointerEvent, type ReactNode, type Ref} from 'react';
import {attachGlass, CLEAR_OPTICS, CLEAR_PANEL, LENS_OPTICS, opticsAt, PILL_OPTICS, refreshGlass, TRACK_LENS_OPTICS, type GlassHandle, type GlassOptics, type GlassShape} from '../core';
import {cx, useGlass, useIsoLayoutEffect} from './context';

export type GlassVariant = 'regular' | 'clear' | 'tinted' | 'lens' | 'track-lens' | 'pill' | 'identity';

export interface MaterialProps {
  variant?: GlassVariant;
  /** `css` follows the custom property `--lg-radius`, for glass that changes shape as it moves. */
  radius?: number | 'capsule' | 'css';
  /** How far the corners reach along the sides, in radii. 1.1 by default. */
  smoothing?: number;
  /** Colours the glass, as prominent buttons do. Any CSS colour. */
  tint?: string;
  optics?: Partial<GlassOptics>;
  /** Heavier diffusion, for surfaces that carry a lot of content. */
  thick?: boolean;
  /** With `thick`: starts as thin as a bar and thickens as `--lg-thick` goes from 0 to 1. */
  swell?: boolean;
  /** No rim light, edge or shadow, for bars that meet the window edge. */
  flat?: boolean;
  /** Black at the top that clears downwards, as on Siri's glass. See `GlassOptions`. */
  shade?: [start: number, through: number];
  className?: string;
  style?: CSSProperties;
}

export function resolveOptics(variant: GlassVariant, level: number, extra?: Partial<GlassOptics>, kind?: 'bar' | 'panel' | 'menu'): GlassOptics {
  const base = variant === 'lens' ? LENS_OPTICS : variant === 'track-lens' ? TRACK_LENS_OPTICS : variant === 'pill' ? PILL_OPTICS : variant === 'clear' ? (kind === 'panel' ? CLEAR_PANEL : CLEAR_OPTICS) : opticsAt(variant === 'tinted' ? 1 : level, kind);
  return extra ? {...base, ...extra} : base;
}

/** The bare glass layer. Fills its nearest positioned ancestor; put content next to it, not inside. */
export function Material({variant = 'regular', radius = 'capsule', smoothing, tint, optics, thick, swell, flat, shade, className, style}: MaterialProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const handle = useRef<GlassHandle | null>(null);
  const {level} = useGlass();
  const resolved = resolveOptics(variant, level, optics, thick && !swell ? 'menu' : 'bar');
  const grown = swell ? resolveOptics(variant, level, optics, 'menu') : thick || flat || optics || tint || variant.endsWith('lens') || variant === 'pill' ? undefined : resolveOptics(variant, level, undefined, 'panel');
  const options = {radius, smoothing, optics: resolved, grown, flat: flat || variant === 'pill', raised: thick, shade};
  const key = JSON.stringify(options);
  useIsoLayoutEffect(() => {
    handle.current = attachGlass(ref.current!, options);
    return () => { handle.current?.destroy(); handle.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useIsoLayoutEffect(() => {
    handle.current?.update(options);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return <span ref={ref} aria-hidden className={cx('lg-material', className)} data-variant={variant} data-tinted={tint ? '' : undefined}
    style={{...style, ...(tint && {'--lg-glass-tint': tint})} as CSSProperties} />;
}

/** Press feedback for interactive glass: it swells, glows under the finger and leans towards a drag. */
export function useGlassPress(enabled: boolean) {
  const start = useRef<{x: number; y: number} | null>(null);
  if (!enabled) return {};
  const end = (e: PointerEvent<HTMLElement>) => {
    start.current = null;
    const el = e.currentTarget;
    delete el.dataset.pressed;
    el.style.removeProperty('--lg-dx'); el.style.removeProperty('--lg-dy');
    el.style.removeProperty('--lg-sx'); el.style.removeProperty('--lg-sy');
  };
  return {
    onPointerDown(e: PointerEvent<HTMLElement>) {
      if (e.button) return;
      const el = e.currentTarget, r = el.getBoundingClientRect();
      start.current = {x: e.clientX, y: e.clientY};
      el.dataset.pressed = '';
      el.style.setProperty('--lg-px', `${e.clientX - r.left}px`);
      el.style.setProperty('--lg-py', `${e.clientY - r.top}px`);
    },
    onPointerMove(e: PointerEvent<HTMLElement>) {
      if (!start.current) return;
      const el = e.currentTarget, r = el.getBoundingClientRect();
      const soft = (v: number) => Math.sign(v) * 10 * (1 - Math.exp(-Math.abs(v) / 60));
      const dx = soft(e.clientX - start.current.x), dy = soft(e.clientY - start.current.y);
      el.style.setProperty('--lg-dx', `${dx}px`);
      el.style.setProperty('--lg-dy', `${dy}px`);
      el.style.setProperty('--lg-sx', String(1 + (Math.abs(dx) - Math.abs(dy)) / 160));
      el.style.setProperty('--lg-sy', String(1 + (Math.abs(dy) - Math.abs(dx)) / 160));
      el.style.setProperty('--lg-px', `${e.clientX - r.left}px`);
      el.style.setProperty('--lg-py', `${e.clientY - r.top}px`);
    },
    onPointerUp: end, onPointerLeave: end, onPointerCancel: end,
  };
}

interface Registry {add(el: HTMLElement, radius: number | 'capsule'): () => void}
const ContainerContext = createContext<Registry | null>(null);

export interface GlassProps extends HTMLAttributes<HTMLElement> {
  as?: ElementType;
  /** For `as="button"`. */
  type?: 'button' | 'submit';
  variant?: GlassVariant;
  radius?: number | 'capsule';
  tint?: string;
  /** React to touch the way `.glassEffect(.regular.interactive())` does. */
  interactive?: boolean;
  optics?: Partial<GlassOptics>;
  shade?: MaterialProps['shade'];
  ref?: Ref<HTMLElement>;
}

/** A piece of Liquid Glass with content on top. */
export function Glass({as: As = 'div', variant = 'regular', radius = 'capsule', tint, interactive = false, optics, shade, className, children, ref, ...rest}: GlassProps) {
  const own = useRef<HTMLElement | null>(null);
  const container = useContext(ContainerContext);
  const merged = !!container && !tint && variant === 'regular';
  const press = useGlassPress(interactive);
  useEffect(() => (merged && own.current ? container!.add(own.current, radius) : undefined), [merged, container, radius]);
  const setRef = (el: HTMLElement | null) => {
    own.current = el;
    if (typeof ref === 'function') ref(el); else if (ref) ref.current = el;
  };
  const chained = Object.fromEntries(Object.entries(press).map(([k, fn]) => [k, (e: never) => {
    (fn as (e: never) => void)(e);
    (rest as Record<string, unknown> as Record<string, ((e: never) => void) | undefined>)[k]?.(e);
  }]));
  return (
    <As {...rest} {...chained} ref={setRef} className={cx('lg-glass', interactive && 'lg-interactive', className)} data-tinted={tint ? '' : undefined}>
      {!merged && variant !== 'identity' && <Material variant={variant} radius={radius} tint={tint} optics={optics} shade={shade} />}
      {/* Glass inside glass draws its own surface instead of joining the container. */}
      {container ? <ContainerContext.Provider value={null}>{children}</ContainerContext.Provider> : children}
    </As>
  );
}

export interface GlassContainerProps extends HTMLAttributes<HTMLDivElement> {
  /** Distance in px at which neighbouring pieces start to flow into each other. */
  spacing?: number;
}

/** Draws every `Glass` inside as one surface (up to 8), so pieces merge and split like liquid when they move. */
export function GlassContainer({spacing = 16, className, children, ...rest}: GlassContainerProps) {
  const layer = useRef<HTMLSpanElement>(null);
  const items = useRef(new Map<HTMLElement, number | 'capsule'>());
  const [registry] = useState<Registry>(() => ({add(el, r) { items.current.set(el, r); refreshGlass(); return () => { items.current.delete(el); refreshGlass(); }; }}));
  const {level} = useGlass();
  const handle = useRef<GlassHandle | null>(null);
  const options = {spacing, optics: opticsAt(level), shapes: (): GlassShape[] => {
    const el = layer.current!, box = el.getBoundingClientRect(), k = box.width / (el.offsetWidth || 1) || 1;
    return [...items.current].flatMap(([e, r]) => {
      const b = e.getBoundingClientRect(), w = b.width / k, h = b.height / k;
      return w && h ? [{x: (b.left - box.left) / k, y: (b.top - box.top) / k, w, h, radius: r === 'capsule' ? 1e4 : r}] : [];
    });
  }};
  useIsoLayoutEffect(() => {
    handle.current = attachGlass(layer.current!, options);
    return () => { handle.current?.destroy(); handle.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useIsoLayoutEffect(() => { handle.current?.update(options); });
  return (
    <div {...rest} className={cx('lg-container', className)}>
      <span ref={layer} aria-hidden className="lg-material" />
      <ContainerContext.Provider value={registry}>{children as ReactNode}</ContainerContext.Provider>
    </div>
  );
}
