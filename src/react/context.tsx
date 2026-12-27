import {createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type RefObject} from 'react';
import {createPortal} from 'react-dom';

export type Platform = 'ios' | 'macos';
export type Scheme = 'light' | 'dark';

export const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

interface GlassContextValue {
  platform: Platform;
  scheme: Scheme;
  /** Position of the system Liquid Glass slider: 0 clear, 0.5 default, 1 tinted. */
  level: number;
  overlay: HTMLElement | null;
}
const GlassContext = createContext<GlassContextValue>({platform: 'ios', scheme: 'light', level: 0.5, overlay: null});
export const useGlass = () => useContext(GlassContext);

export function useMediaQuery(query: string) {
  const [match, set] = useState(false);
  useIsoLayoutEffect(() => {
    const m = matchMedia(query);
    const on = () => set(m.matches);
    on();
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, [query]);
  return match;
}

export interface LiquidGlassProviderProps {
  platform?: Platform;
  scheme?: Scheme | 'auto';
  /** The system Liquid Glass slider: 0 ultra clear, 0.5 default, 1 fully tinted. */
  level?: number;
  /** Any CSS colour. Defaults to system blue. */
  accent?: string;
  /** Keep sheets, alerts and menus inside this element instead of the viewport. */
  contained?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

/** Sets platform metrics, colours and glass level for everything inside, and hosts overlays. Can be nested. */
export function LiquidGlassProvider({platform, scheme, level, accent, contained, className, style, children}: LiquidGlassProviderProps) {
  const parent = useGlass();
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)');
  const opaque = useMediaQuery('(prefers-reduced-transparency: reduce)');
  const [overlay, setOverlay] = useState<HTMLElement | null>(null);
  const p = platform ?? parent.platform;
  const s = scheme === 'auto' ? (prefersDark ? 'dark' : 'light') : scheme ?? parent.scheme;
  const l = opaque ? 1 : level ?? parent.level;
  const value = useMemo(() => ({platform: p, scheme: s, level: l, overlay}), [p, s, l, overlay]);
  return (
    <GlassContext.Provider value={value}>
      <div className={cx('lg-root', className)} data-platform={p} data-scheme={s} data-contained={contained || undefined}
        style={{...style, ...(accent && {'--lg-accent': accent})} as CSSProperties}>
        {children}
        <div ref={setOverlay} className="lg-overlay" />
      </div>
    </GlassContext.Provider>
  );
}

export function Overlay({children}: {children: ReactNode}) {
  const {overlay} = useGlass();
  return overlay ? createPortal(children, overlay) : null;
}

export function useControlled<T>(value: T | undefined, initial: T, onChange?: (v: T) => void): [T, (v: T) => void] {
  const [inner, setInner] = useState(initial);
  const current = value === undefined ? inner : value;
  const cb = useRef(onChange);
  cb.current = onChange;
  const set = useCallback((v: T) => { setInner(v); cb.current?.(v); }, []);
  return [current, set];
}

/** Keeps something mounted while its exit transition runs. */
export function usePresence(open: boolean, exitMs = 320): {mounted: boolean; state: 'open' | 'closed'} {
  const [mounted, setMounted] = useState(open);
  const [state, setState] = useState<'open' | 'closed'>('closed');
  useEffect(() => {
    if (open) {
      setMounted(true);
      let b = 0;
      const a = requestAnimationFrame(() => { b = requestAnimationFrame(() => setState('open')); });
      return () => { cancelAnimationFrame(a); cancelAnimationFrame(b); };
    }
    setState('closed');
    const t = setTimeout(() => setMounted(false), exitMs);
    return () => clearTimeout(t);
  }, [open, exitMs]);
  return {mounted: mounted || open, state};
}

const FOCUSABLE = 'button:not([disabled]),[href],input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';

/** Focus trap, Escape to dismiss, and focus restoration for modal surfaces. */
export function useModal(ref: RefObject<HTMLElement | null>, active: boolean, onDismiss?: () => void) {
  const dismiss = useRef(onDismiss);
  dismiss.current = onDismiss;
  useEffect(() => {
    if (!active) return;
    const before = document.activeElement as HTMLElement | null;
    const el = ref.current;
    if (el && !el.contains(before)) (el.querySelector<HTMLElement>('[data-autofocus]') ?? el).focus({preventScroll: true});
    const onKey = (e: KeyboardEvent) => {
      if (!ref.current || !ref.current.contains(document.activeElement)) return;
      if (e.key === 'Escape') { e.stopPropagation(); dismiss.current?.(); }
      if (e.key !== 'Tab') return;
      const f = [...ref.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
      if (!f.length) return e.preventDefault();
      const at = f.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey ? at <= 0 : at === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); before?.focus?.({preventScroll: true}); };
  }, [active, ref]);
}

export type Side = 'bottom' | 'top' | 'right' | 'left';
export interface Anchor {left: number; top: number; right: number; bottom: number}
export const rectOf = (el: Element): Anchor => { const {left, top, right, bottom} = el.getBoundingClientRect(); return {left, top, right, bottom}; };

/** Places a floating panel next to an anchor (viewport coordinates), flipping and clamping within the overlay. */
export function usePlacement(ref: RefObject<HTMLElement | null>, anchor: Anchor | null, side: Side = 'bottom', align: 'start' | 'center' | 'end' = 'start', gap = 8) {
  const {overlay} = useGlass();
  const [placed, setPlaced] = useState<{style: CSSProperties; side: Side}>({style: {visibility: 'hidden'}, side});
  const key = anchor && `${anchor.left},${anchor.top},${anchor.right},${anchor.bottom}`;
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el || !anchor || !overlay) return;
    const o = overlay.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight, m = 8;
    const a = {l: anchor.left - o.left, t: anchor.top - o.top, r: anchor.right - o.left, b: anchor.bottom - o.top};
    let s = side;
    if (s === 'bottom' && a.b + gap + h > o.height - m && a.t - gap - h > m) s = 'top';
    else if (s === 'top' && a.t - gap - h < m) s = 'bottom';
    else if (s === 'right' && a.r + gap + w > o.width - m) s = 'left';
    else if (s === 'left' && a.l - gap - w < m) s = 'right';
    const vertical = s === 'top' || s === 'bottom';
    const lo = vertical ? a.l : a.t, hi = vertical ? a.r : a.b, size = vertical ? w : h;
    const cross = align === 'start' ? lo : align === 'end' ? hi - size : (lo + hi - size) / 2;
    let x = vertical ? cross : s === 'right' ? a.r + gap : a.l - gap - w;
    let y = vertical ? (s === 'bottom' ? a.b + gap : a.t - gap - h) : cross;
    x = Math.max(m, Math.min(x, o.width - w - m));
    y = Math.max(m, Math.min(y, o.height - h - m));
    const ox = (a.l + a.r) / 2 - x, oy = (a.t + a.b) / 2 - y;
    setPlaced({side: s, style: {left: x, top: y, transformOrigin: `${ox}px ${oy}px`, '--lg-ox': `${ox}px`, '--lg-oy': `${oy}px`} as CSSProperties});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, side, align, gap, overlay, ref]);
  return placed;
}
