import {createContext, useContext, useEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type PointerEvent, type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {Spring, type GlassOptics} from '../core';
import {cx, Overlay, useControlled, useModal, usePresence} from './context';
import {Glass, Material} from './glass';
import {Icons} from './icons';
import {PlaybackScrubber, Transport, VolumeScrubber, type NowPlaying} from './media';
import {Morph, useBounce, useLinger, usePour} from './motion';

const clamp = (v: number) => Math.max(0, Math.min(1, v));
/* Measured from a native 3x screenshot over a dark app: 52 of 255 lighter than what is behind it. */
const PALE = {gain: 0.98, lift: 52, saturation: 1.1};
const PANE: Partial<GlassOptics> = {frost: 7, diffusion: 0.1, rim: 1.5, light: PALE, dark: PALE};
const BIG = {...PANE, rim: 2.1};
/* What is behind the panel: soft and much darker, so that white stays readable on glass this light. */
const HAZE = {gain: 0.36, lift: 16, saturation: 1.25};
const BACK: Partial<GlassOptics> = {frost: 13, diffusion: 0, refraction: 0, rim: 0, light: HAZE, dark: HAZE};

/** Set inside a `ControlModule`, where the buttons are flat discs on the module's glass. */
const Inside = createContext(false);
const Panel = createContext<{root: HTMLElement | null; grid: () => HTMLElement | null}>({root: null, grid: () => null});

export interface ControlTileProps {icon: ReactNode; label: string; detail?: ReactNode; on?: boolean; defaultOn?: boolean; onChange?: (on: boolean) => void; color?: string; wide?: boolean; /** Arrows after the name of a wide one, for a choice behind it. */ menu?: boolean; /** Quarter size, for a `ControlCluster`. */ mini?: boolean; /** Opens something instead of switching on and off. */ action?: () => void}
/** A Control Center toggle: round, or a wide capsule with a label. */
export function ControlTile({icon, label, detail, on, defaultOn = false, onChange, color = 'var(--lg-blue)', wide, menu, mini, action}: ControlTileProps) {
  const [v, set] = useControlled(on, defaultOn, onChange), inside = useContext(Inside);
  const glyph = useBounce<HTMLSpanElement>(v);
  const p = {'aria-pressed': action ? undefined : v, 'aria-label': label, className: 'lg-tile', 'data-wide': wide || undefined, 'data-mini': mini || undefined, style: {'--c': color} as CSSProperties, onClick: () => (action ? action() : set(!v))};
  const face = <><i className="lg-tile-on" /><span className="lg-tile-icon"><i /><span ref={glyph} className="lg-icon">{icon}</span></span>{wide && <span className="lg-tile-text"><b>{label}{menu && <Icons.chevronUpDown strokeWidth={2.6} />}</b>{(detail || (!menu && detail !== null)) && <small>{detail ?? (v ? 'On' : 'Off')}</small>}</span>}</>;
  return inside ? <button type="button" {...p} data-flat="">{face}</button> : <Glass as="button" interactive optics={PANE} {...p}>{face}</Glass>;
}
/** Four small toggles in the place of one. */
export const ControlCluster = ({children}: {children: ReactNode}) => <div className="lg-tile-cluster">{children}</div>;

export interface ControlSliderProps {icon: ReactNode; label: string; value?: number; defaultValue?: number; onChange?: (v: number) => void; /** Of the glyph where the bar covers it. */ color?: string}
/** The tall brightness and volume control, 0 to 1. Pulled past an end it stretches and springs back. */
export function ControlSlider({icon, label, value, defaultValue = 0.5, onChange, color}: ControlSliderProps) {
  const [v, set] = useControlled(value, defaultValue, onChange), ref = useRef<HTMLElement>(null);
  const drag = useRef<{y: number; from: number} | null>(null), [held, hold] = useState(false);
  const pull = useRef<Spring | null>(null);
  useEffect(() => {
    const s = pull.current = new Spring(0, (o) => {
      const e = ref.current;
      if (!e) return;
      e.style.transformOrigin = o > 0 ? '50% 100%' : '50% 0'; e.style.transform = o ? `scale(${1 - Math.abs(o) / 700}, ${1 + Math.abs(o) / e.offsetHeight})` : '';
    }, 0.28, 0.62);
    return () => s.stop();
  }, []);
  const end = () => { if (drag.current) { drag.current = null; hold(false); pull.current?.to(0); } };
  return (
    <Glass ref={ref} radius={34} optics={PANE} role="slider" tabIndex={0} aria-label={label} aria-orientation="vertical" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v * 100)} className="lg-control-slider" data-held={held || undefined} style={{'--v': v, '--c': color} as CSSProperties}
      onKeyDown={(e) => { const d = {ArrowUp: 0.05, ArrowRight: 0.05, ArrowDown: -0.05, ArrowLeft: -0.05}[e.key]; if (d) { e.preventDefault(); set(clamp(v + d)); } }}
      onPointerDown={(e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); drag.current = {y: e.clientY, from: v}; hold(true); }}
      onPointerMove={(e) => {
        if (!drag.current) return;
        const raw = drag.current.from + (drag.current.y - e.clientY) / e.currentTarget.offsetHeight, over = raw - clamp(raw);
        set(clamp(raw)); pull.current?.jump(Math.sign(over) * 26 * (1 - Math.exp(-Math.abs(over) * 2.5)));
      }} onPointerUp={end} onPointerCancel={end}>
      <span className="lg-control-fill"><i /></span><span className="lg-icon" data-covered={v > 0.24 || undefined}>{icon}</span>
    </Glass>
  );
}

export interface ControlModuleProps extends HTMLAttributes<HTMLElement> {/** What the module opens into when it is held, or tapped beside its buttons. */ expanded?: ReactNode; label?: string}
/** Two by two cells of glass. */
export function ControlModule({className, expanded, label, children, ...p}: ControlModuleProps) {
  const {root, grid} = useContext(Panel), ref = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false), [shown, drop] = useLinger(open ? 'open' : null), timer = useRef(0), long = useRef(false);
  const can = !!expanded && !!root;
  const from = () => { const e = ref.current!; let x = 0, y = 0; for (let n: HTMLElement | null = e; n && n !== root; n = n.offsetParent as HTMLElement | null) { x += n.offsetLeft; y += n.offsetTop; } return {x, y, w: e.offsetWidth, h: e.offsetHeight, r: 34}; };
  const width = Math.min(340, (root?.offsetWidth ?? 390) - 40);
  const recede = (q: number) => {
    const g = grid(), v = clamp(q);
    if (!g || !ref.current) return;
    ref.current.style.visibility = v ? 'hidden' : ''; g.style.opacity = v ? String(Math.max(0, 1 - v / 0.6)) : ''; g.style.scale = v ? String(1 - 0.08 * v) : ''; g.style.visibility = v > 0.62 ? 'hidden' : '';
  };
  const inner = <Inside.Provider value>{children}</Inside.Provider>;
  return (
    <>
      <Glass {...p} ref={ref} radius={34} optics={BIG} className={cx('lg-module', className)} data-can={can || undefined}
        onPointerDown={(e) => { if (!can || e.button) return; long.current = false; timer.current = window.setTimeout(() => { long.current = true; setOpen(true); }, 420); }}
        onPointerUp={() => clearTimeout(timer.current)} onPointerLeave={() => clearTimeout(timer.current)} onPointerCancel={() => clearTimeout(timer.current)}
        onClickCapture={(e) => { if (long.current) { long.current = false; e.stopPropagation(); e.preventDefault(); } }}
        onClick={(e) => { if (can && !(e.target as Element).closest('button, [role=slider]')) setOpen(true); }}>
        {inner}{can && <button type="button" className="lg-module-more" aria-label={`Open ${label ?? 'module'}`} onClick={() => setOpen(true)} />}
      </Glass>
      {can && shown && createPortal(<>
        <div className="lg-module-out" onPointerDown={(e) => { e.stopPropagation(); setOpen(false); }} />
        <Morph open={open} label={label} className="lg-module-morph" optics={PANE} width={width} from={from} to={(h) => ({x: (root!.offsetWidth - width) / 2, y: Math.max(70, (root!.offsetHeight - h) / 2 - 20), w: width, h, r: 40})}
          onProgress={recede} onClosed={drop} onEscape={() => setOpen(false)} face={<div className={cx('lg-module', className)}>{inner}</div>}><Inside.Provider value>{expanded}</Inside.Provider></Morph>
      </>, root!)}
    </>
  );
}
/** The Now Playing module: artwork, title and transport, with position and volume when opened. */
export function ControlMedia({large, ...media}: NowPlaying & {/** Takes the whole width and shows everything at once. */ large?: boolean}) {
  const big = <div className="lg-cmedia-big"><header><span className="lg-cmedia-art">{media.artwork}</span><div><b>{media.title ?? 'Not Playing'}</b><small>{media.artist}</small></div><span className="lg-icon"><Icons.airplay /></span></header>
      <PlaybackScrubber key={String(media.title)} {...media} /><Transport {...media} /><VolumeScrubber {...media} /></div>;
  if (large) return <Glass radius={34} optics={BIG} className="lg-cmedia-large">{big}</Glass>;
  return (
    <ControlModule label="Now Playing" className="lg-cmedia" expanded={big}>
      <header><span className="lg-cmedia-art">{media.artwork}</span><span className="lg-icon"><Icons.airplay /></span></header>
      <div><b>{media.title ?? 'Not Playing'}</b><small>{media.artist}</small></div><Transport {...media} />
    </ControlModule>
  );
}

export interface ControlCenterProps extends HTMLAttributes<HTMLDivElement> {
  /** Makes it a panel over the whole screen that can be pulled down from the top right and pushed back up. Without it, only the grid. */
  open?: boolean; onOpenChange?: (o: boolean) => void;
  /** Buttons in the top corners. */
  onEdit?: () => void; onPower?: () => void;
  /** The line above the grid: signal and carrier, then lock and battery. */
  leading?: ReactNode; trailing?: ReactNode;
  /** Further pages, reached by the icons down the right side. The children are the first page. */
  pages?: ControlPage[]; /** Icon of the first page. */ icon?: ReactNode;
}
export interface ControlPage {label: string; icon: ReactNode; content: ReactNode}
export function ControlCenter({open, ...p}: ControlCenterProps) {
  if (open === undefined) { const {onOpenChange: _, onEdit: _e, onPower: _p, leading: _l, trailing: _t, pages: _g, icon: _i, className, ...rest} = p; return <div {...rest} className={cx('lg-control-center', className)} />; }
  return <Pulled open={open} {...p} />;
}
function Pulled({open, onOpenChange, onEdit, onPower, leading, trailing, pages, icon = <Icons.heart />, className, children, ...rest}: ControlCenterProps & {open: boolean}) {
  const [page, setPage] = useState(0);
  useEffect(() => { if (!open) return; setPage(0); }, [open]);
  const {mounted} = usePresence(open, 280), [pulling, setPulling] = useState(false), on = mounted || pulling;
  const [root, setRoot] = useState<HTMLDivElement | null>(null), ref = useRef<HTMLDivElement | null>(null), grid = useRef<HTMLDivElement>(null), back = useRef<HTMLDivElement>(null);
  const haze = useRef<Spring | null>(null), drag = useRef<{y: number; at: number; v: number; last: number; t: number; moved: boolean} | null>(null);
  const [panel] = useState(() => ({grid: () => grid.current}));
  const pour = usePour(ref, '.lg-control-center > *, .lg-cc-corners > *, .lg-cc-line, .lg-cc-rail', open, (el) => [el.offsetWidth - 40, 8], {pull: 0.34, small: 0.55, step: 4});
  useModal(ref, open && mounted, () => onOpenChange?.(false));
  useEffect(() => {
    if (!on) return;
    const s = haze.current = new Spring(0, (v) => { if (back.current) back.current.style.opacity = String(clamp(v)); }, 0.23, 1, 0.004);
    s.jump(0); if (open) s.to(1);
    return () => { s.stop(); haze.current = null; };
  }, [on]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { haze.current?.to(open ? 1 : 0); }, [open]);
  const hold = (v: number) => { pour.hold(v); haze.current?.jump(clamp(v)); };
  const down = (e: PointerEvent<HTMLElement>, at: number) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); drag.current = {y: e.clientY, at, v: at, last: e.clientY, t: performance.now(), moved: false}; };
  const move = (e: PointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d || (!d.moved && Math.abs(e.clientY - d.y) < 6)) return;
    if (!d.moved) { d.moved = true; if (!d.at) setPulling(true); }
    d.v = Math.max(0, Math.min(1, d.at + (e.clientY - d.y) / 280)); d.t = (e.clientY - d.last) || d.t; d.last = e.clientY;
    hold(d.v);
  };
  const up = () => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    // A tap on nothing closes it, and one on the corner opens it.
    const to = d.moved ? (d.at ? d.v > 0.8 : d.v > 0.35) : !d.at;
    if (to !== open) onOpenChange?.(to); else { pour.settle(to ? 1 : 0); haze.current?.to(to ? 1 : 0); }
    setTimeout(() => setPulling(false), to ? 0 : 280);
  };
  const value = root ? {root, ...panel} : null;
  return (
    <Overlay>
      <div className="lg-ios-cc-pull" aria-hidden onPointerDown={(e) => down(e, 0)} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
      {on && (
        <div {...rest} ref={(e) => { ref.current = e; setRoot(e); }} role="dialog" aria-label="Control Center" tabIndex={-1} className={cx('lg-ios-cc', className)} data-state={open || pulling ? 'open' : 'closed'}
          onPointerDown={(e) => { if (!(e.target as Element).closest('button, [role=slider], .lg-glass, .lg-morph, .lg-module-out')) down(e, 1); }} onPointerMove={(e) => { if (drag.current?.at) move(e); }} onPointerUp={() => { if (drag.current?.at) up(); }} onPointerCancel={() => { if (drag.current?.at) up(); }}>
          <div ref={back} className="lg-ios-cc-back" style={{opacity: 0}}><div><Material flat radius={0} optics={BACK} /></div></div>
          <div className="lg-cc-corners">{onEdit ? <button type="button" aria-label="Edit controls" onClick={onEdit}><Icons.plus /></button> : <span />}{onPower && <button type="button" aria-label="Power" onClick={onPower}><Icons.power /></button>}</div>
          <Panel.Provider value={value ?? {root: null, ...panel}}><div ref={grid} className="lg-control-center" key={page}>{page ? pages?.[page - 1]?.content : children}</div></Panel.Provider>
          {(leading || trailing) && <div className="lg-cc-line"><span>{leading}</span><span>{trailing}</span></div>}
          {!!pages?.length && <div className="lg-cc-rail" role="tablist" aria-label="Pages" aria-orientation="vertical">{[{label: 'Favourites', icon}, ...pages].map((g, i) => <button key={g.label} type="button" role="tab" aria-label={g.label} aria-selected={i === page} onClick={() => setPage(i)}>{g.icon}</button>)}</div>}
        </div>
      )}
    </Overlay>
  );
}
