import {createContext, useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type ElementType, type HTMLAttributes, type PointerEvent, type ReactNode, type Ref} from 'react';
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
  /** What `optics` starts out as. It gets there as `--lg-thick` goes from 0 to 1. */
  from?: Partial<GlassOptics>;
  /** Heavier diffusion, for surfaces that carry a lot of content. */
  thick?: boolean;
  /** With `thick`: starts as thin as a bar and thickens as `--lg-thick` goes from 0 to 1. */
  swell?: boolean;
  /** No rim light, edge or shadow, for bars that meet the window edge. */
  flat?: boolean;
  /** Black at the top that clears downwards, as on Siri's glass. See `GlassOptions`. */
  shade?: [start: number, through: number, bright?: number];
  className?: string;
  style?: CSSProperties;
}

export function resolveOptics(variant: GlassVariant, level: number, extra?: Partial<GlassOptics>, kind?: 'bar' | 'panel' | 'menu'): GlassOptics {
  const base = variant === 'lens' ? LENS_OPTICS : variant === 'track-lens' ? TRACK_LENS_OPTICS : variant === 'pill' ? PILL_OPTICS : variant === 'clear' ? (kind === 'panel' ? CLEAR_PANEL : CLEAR_OPTICS) : opticsAt(variant === 'tinted' ? 1 : level, kind);
  return extra ? {...base, ...extra} : base;
}

/** The bare glass layer. Fills its nearest positioned ancestor; put content next to it, not inside. */
export function Material({variant = 'regular', radius = 'capsule', smoothing, tint, optics, from, thick, swell, flat, shade, className, style}: MaterialProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const handle = useRef<GlassHandle | null>(null);
  const {level} = useGlass();
  const resolved = resolveOptics(variant, level, from ? {...optics, ...from} : optics, thick && !swell ? 'menu' : 'bar');
  const grown = from ? resolveOptics(variant, level, optics) : swell ? resolveOptics(variant, level, optics, 'menu') : thick || flat || optics || tint || variant.endsWith('lens') || variant === 'pill' ? undefined : resolveOptics(variant, level, undefined, 'panel');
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

/** How much glass this size swells under a finger: small pieces a lot, large ones hardly. Measured from 90 x 70 to 338 x 170. */
export const pressGrowth = (w: number, h: number) => 1 + Math.min(0.18, 6920 / Math.pow(Math.max(1, w * h), 1.21));

/** Press feedback for interactive glass: it swells, glows, and leans and stretches towards a drag, also once the finger has left it. */
export function useGlassPress(enabled: boolean) {
  const release = useRef<(() => void) | null>(null);
  useEffect(() => () => release.current?.(), []);
  if (!enabled) return {};
  return {
    onPointerDown(e: PointerEvent<HTMLElement>) {
      if (e.button) return;
      release.current?.();
      const el = e.currentTarget, id = e.pointerId, r = el.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY, grow = pressGrowth(el.offsetWidth, el.offsetHeight);
      const set = (k: string, v: string) => el.style.setProperty(k, v);
      set('--lg-grow', grow.toFixed(4));
      set('--lg-px', `${x0 - r.left}px`); set('--lg-py', `${y0 - r.top}px`);
      el.dataset.pressed = '';
      const move = (m: globalThis.PointerEvent) => {
        if (m.pointerId !== id) return;
        const dx = m.clientX - x0, dy = m.clientY - y0, far = Math.hypot(dx, dy) || 1;
        // Nothing happens at first, then it follows by a small share of the way.
        const lean = 14 * (1 - Math.exp((-0.28 * (grow - 1) * Math.max(0, far - 28)) / 14)), x = (dx / far) * lean, y = (dy / far) * lean, stretch = (Math.abs(x) - Math.abs(y)) * 0.008;
        if (lean) el.dataset.dragged = '';
        set('--lg-dx', `${x.toFixed(2)}px`); set('--lg-dy', `${y.toFixed(2)}px`);
        set('--lg-sx', (1 + stretch).toFixed(4)); set('--lg-sy', (1 - stretch).toFixed(4));
        const b = el.getBoundingClientRect();
        set('--lg-px', `${m.clientX - b.left}px`); set('--lg-py', `${m.clientY - b.top}px`);
      };
      const end = (m?: Event) => {
        if (m && 'pointerId' in m && m.pointerId !== id) return;
        window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end); window.removeEventListener('blur', end);
        release.current = null;
        delete el.dataset.pressed; delete el.dataset.dragged;
        for (const k of ['--lg-dx', '--lg-dy', '--lg-sx', '--lg-sy']) el.style.removeProperty(k);
      };
      release.current = () => end();
      window.addEventListener('pointermove', move); window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end); window.addEventListener('blur', end);
    },
  };
}

interface Registry {variant: 'regular' | 'clear'; add(el: HTMLElement, radius: number | 'capsule'): () => void}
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
  const merged = !!container && !tint && variant === container.variant;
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
  /** The glass they are made of. Pieces of another variant inside are drawn on their own. */
  variant?: 'regular' | 'clear';
}

/** Draws every `Glass` inside as one surface (up to 8), so pieces merge and split like liquid when they move. */
export function GlassContainer({spacing = 16, variant = 'regular', className, children, ...rest}: GlassContainerProps) {
  const layer = useRef<HTMLSpanElement>(null);
  const items = useRef(new Map<HTMLElement, number | 'capsule'>());
  const [registry] = useState(() => ({add(el: HTMLElement, r: number | 'capsule') { items.current.set(el, r); refreshGlass(); return () => { items.current.delete(el); refreshGlass(); }; }}));
  const shared = useMemo(() => ({variant, ...registry}), [variant, registry]);
  const {level} = useGlass();
  const handle = useRef<GlassHandle | null>(null);
  const options = {spacing, optics: resolveOptics(variant, level), grown: resolveOptics(variant, level, undefined, 'panel'), shapes: (): GlassShape[] => {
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
      <ContainerContext.Provider value={shared}>{children as ReactNode}</ContainerContext.Provider>
    </div>
  );
}
