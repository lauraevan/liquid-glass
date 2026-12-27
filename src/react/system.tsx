import {useEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type PointerEvent, type ReactNode} from 'react';
import {cx, LiquidGlassProvider, Overlay, useControlled, usePresence, type LiquidGlassProviderProps} from './context';
import {Glass, Material} from './glass';
import {Icons} from './icons';

export interface StatusBarProps {time?: string; battery?: number; signal?: number; wifi?: number; color?: string}
export function StatusBar({time = '9:41', battery = 1, signal = 4, wifi = 3, color}: StatusBarProps) {
  return (
    <div className="lg-statusbar" style={{color}}>
      <b>{time}</b>
      <span role="img" aria-label={`Battery ${Math.round(battery * 100)}%`}>
        <svg width="19" height="12" viewBox="0 0 19 12" fill="currentColor">{[0, 1, 2, 3].map((i) => <rect key={i} x={i * 5} y={8 - i * 2.5} width="3.2" height={4 + i * 2.5} rx="1" opacity={i < signal ? 1 : 0.3} />)}</svg>
        <svg width="17" height="12" viewBox="0 0 17 12" fill="none" stroke="currentColor" strokeWidth="2.1">
          <path d="M1.3 4.300a10.3 10.3 0 0 1 14.4 0" opacity={wifi > 2 ? 1 : 0.3} /><path d="M4 7.200a6.5 6.5 0 0 1 9 0" opacity={wifi > 1 ? 1 : 0.3} /><path d="M8.5 11.6 6.4 9.500a3 3 0 0 1 4.2 0z" fill="currentColor" stroke="none" /></svg>
        <svg width="27" height="13" viewBox="0 0 27 13"><rect x=".5" y=".5" width="24" height="12" rx="3.8" fill="none" stroke="currentColor" opacity=".35" /><path d="M26 4.500v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2z" fill="currentColor" opacity=".4" /><rect x="2" y="2" width={21 * battery} height="9" rx="2.5" fill={battery <= 0.2 ? 'var(--lg-red)' : 'currentColor'} /></svg>
      </span>
    </div>
  );
}
export const HomeIndicator = ({color}: {color?: string}) => <div aria-hidden className="lg-home-indicator" style={{color}}><i /></div>;

export interface PhoneFrameProps extends LiquidGlassProviderProps {/** Slot for the Dynamic Island. `null` removes it. */ island?: ReactNode; statusBar?: ReactNode; statusColor?: string}
/** A 402 × 874 screen that keeps sheets, menus and alerts inside itself. For previews and marketing pages. */
export function PhoneFrame({island, statusBar, statusColor, children, className, ...p}: PhoneFrameProps) {
  return (
    <div className={cx('lg-phone', className)}>
      <LiquidGlassProvider {...p} platform="ios" contained className="lg-phone-screen">
        {children}
        {statusBar === undefined ? <StatusBar color={statusColor} /> : statusBar}
        {island === undefined ? <DynamicIsland /> : island}
        <HomeIndicator color={statusColor} />
      </LiquidGlassProvider>
    </div>
  );
}

export interface DynamicIslandProps {
  leading?: ReactNode; trailing?: ReactNode;
  /** Detached circle to the side, for a second activity. */
  minimal?: ReactNode;
  /** Content of the expanded presentation, opened by tapping or holding. */
  children?: ReactNode; expanded?: boolean; onExpandedChange?: (e: boolean) => void; expandedHeight?: number;
}
export function DynamicIsland({leading, trailing, minimal, children, expanded, onExpandedChange, expandedHeight = 144}: DynamicIslandProps) {
  const [open, set] = useControlled(expanded, false, onExpandedChange);
  const active = !!(leading || trailing), big = open && !!children;
  return (
    <div className="lg-island-wrap" data-mode={big ? 'expanded' : active ? 'compact' : 'idle'}>
      <div className="lg-island" style={big ? {height: expandedHeight} : undefined} role={children ? 'button' : undefined} tabIndex={children ? 0 : undefined} aria-expanded={children ? big : undefined}
        onClick={(e) => { if (children && !(big && (e.target as Element).closest('button,a,[role=slider]'))) set(!open); }}
        onKeyDown={(e) => { if (children && e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); set(!open); } }}>
        <div className="lg-island-compact" inert={big}><span>{leading}</span><span>{trailing}</span></div>
        {children && <div className="lg-island-expanded" inert={!big} style={{height: expandedHeight}}>{children}</div>}
      </div>
      {minimal && !big && <div className="lg-island lg-island-minimal">{minimal}</div>}
    </div>
  );
}

export interface NotificationProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {icon?: ReactNode; title: ReactNode; body?: ReactNode; time?: ReactNode; thumbnail?: ReactNode; /** Cards peeking out below: 1 to 3 in total. */ stack?: 1 | 2 | 3}
export function Notification({icon, title, body, time, thumbnail, stack = 1, className, ...rest}: NotificationProps) {
  return (
    <div className="lg-notification-wrap" data-stack={stack}>
      {stack > 2 && <Glass aria-hidden radius={22} className="lg-notification-under" data-n="2" />}
      {stack > 1 && <Glass aria-hidden radius={22} className="lg-notification-under" data-n="1" />}
      <Glass {...rest} radius={24} className={cx('lg-notification', className)}>
        {icon}<div><header><b>{title}</b>{time && <time>{time}</time>}</header>{body && <p>{body}</p>}</div>{thumbnail}
      </Glass>
    </div>
  );
}
export interface BannerProps extends NotificationProps {open: boolean; onOpenChange: (o: boolean) => void; duration?: number}
/** A notification that drops in from the top. Flick it up to dismiss. */
export function Banner({open, onOpenChange, duration = 5000, ...p}: BannerProps) {
  const {mounted, state} = usePresence(open, 420);
  const from = useRef<number | null>(null), el = useRef<HTMLDivElement>(null);
  const close = useRef(onOpenChange);
  close.current = onOpenChange;
  useEffect(() => { if (!open || !duration) return; const t = setTimeout(() => close.current(false), duration); return () => clearTimeout(t); }, [open, duration]);
  if (!mounted) return null;
  const up = () => { if (from.current !== null) { from.current = null; el.current?.style.removeProperty('--lg-dy'); } };
  return (
    <Overlay><div ref={el} role="status" className="lg-banner" data-state={state}
      onPointerDown={(e) => { from.current = e.clientY; }}
      onPointerMove={(e: PointerEvent) => { if (from.current === null) return; const d = e.clientY - from.current; if (d < -24) { up(); onOpenChange(false); } else el.current!.style.setProperty('--lg-dy', `${d > 0 ? d * 0.2 : d}px`); }}
      onPointerUp={up} onPointerLeave={up} onPointerCancel={up}><Notification {...p} /></div></Overlay>
  );
}
export const LiveActivity = ({className, ...p}: HTMLAttributes<HTMLElement>) => <Glass {...p} radius={26} className={cx('lg-live', className)} />;

export type IconMode = 'default' | 'dark' | 'clear' | 'tinted';
export interface AppIconProps {name: string; /** Glyph drawn as a layer of glass. */ glyph?: ReactNode; background?: string; size?: number; mode?: IconMode; tint?: string; badge?: ReactNode; showLabel?: boolean; onClick?: () => void; className?: string; style?: CSSProperties}
export function AppIcon({name, glyph, background = 'linear-gradient(#5ac8fa, #0088ff)', size = 60, mode = 'default', tint, badge, showLabel, onClick, className, style}: AppIconProps) {
  // A plain image unless it does something, so it can sit inside other buttons.
  const Tag = onClick ? 'button' : 'span';
  return (
    <Tag {...(onClick ? {type: 'button' as const} : {role: 'img'})} className={cx('lg-appicon', className)} aria-label={name} data-mode={mode} onClick={onClick} style={{...style, '--s': `${size}px`, '--bg': background, ...(tint && {'--tint': tint})} as CSSProperties}>
      <span className="lg-appicon-tile">{mode === 'clear' && <Material radius={size * 0.225} variant="clear" optics={{frost: 3}} />}<span className="lg-appicon-glyph">{glyph}</span></span>
      {badge !== undefined && <span className="lg-badge">{badge}</span>}
      {showLabel && <span className="lg-appicon-name">{name}</span>}
    </Tag>
  );
}

export interface WidgetProps extends HTMLAttributes<HTMLElement> {size?: 'small' | 'medium' | 'large'; mode?: 'full' | 'clear'; background?: string}
export function Widget({size = 'small', mode = 'full', background, className, style, children, ...rest}: WidgetProps) {
  const p = {...rest, className: cx('lg-widget', className), 'data-size': size, 'data-mode': mode, style: {...style, ...(mode === 'full' && {background})}};
  return mode === 'clear' ? <Glass {...p} radius={28}>{children}</Glass> : <div {...p}>{children}</div>;
}

export interface ControlTileProps {icon: ReactNode; label: string; detail?: ReactNode; on?: boolean; defaultOn?: boolean; onChange?: (on: boolean) => void; color?: string; wide?: boolean}
/** A Control Center toggle: round, or a wide capsule with a label. */
export function ControlTile({icon, label, detail, on, defaultOn = false, onChange, color = 'var(--lg-blue)', wide}: ControlTileProps) {
  const [v, set] = useControlled(on, defaultOn, onChange);
  return (
    <Glass as="button" interactive optics={{frost: 10}} aria-pressed={v} aria-label={label} className="lg-tile" data-wide={wide || undefined} style={{'--c': color} as CSSProperties} onClick={() => set(!v)}>
      <span className="lg-tile-icon">{icon}</span>{wide && <span className="lg-tile-text"><b>{label}</b><small>{detail ?? (v ? 'On' : 'Off')}</small></span>}
    </Glass>
  );
}
export interface ControlSliderProps {icon: ReactNode; label: string; value?: number; defaultValue?: number; onChange?: (v: number) => void}
/** The tall brightness and volume control, 0 to 1. */
export function ControlSlider({icon, label, value, defaultValue = 0.5, onChange}: ControlSliderProps) {
  const [v, set] = useControlled(value, defaultValue, onChange);
  const drag = useRef<{y: number; from: number} | null>(null);
  const clamp = (n: number) => Math.max(0, Math.min(1, n));
  const end = () => { drag.current = null; };
  return (
    <Glass interactive radius={36} optics={{frost: 10}} role="slider" tabIndex={0} aria-label={label} aria-orientation="vertical" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v * 100)} className="lg-control-slider" style={{'--v': v} as CSSProperties}
      onKeyDown={(e) => { const d = {ArrowUp: 0.05, ArrowRight: 0.05, ArrowDown: -0.05, ArrowLeft: -0.05}[e.key]; if (d) { e.preventDefault(); set(clamp(v + d)); } }}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = {y: e.clientY, from: v}; }}
      onPointerMove={(e) => { if (drag.current) set(clamp(drag.current.from + (drag.current.y - e.clientY) / e.currentTarget.offsetHeight)); }} onPointerUp={end} onPointerCancel={end}>
      <span className="lg-control-fill"><i /></span><span className="lg-icon">{icon}</span>
    </Glass>
  );
}
export const ControlCenter = ({className, ...p}: HTMLAttributes<HTMLDivElement>) => <div {...p} className={cx('lg-control-center', className)} />;
export const ControlModule = ({className, ...p}: HTMLAttributes<HTMLElement>) => <Glass {...p} radius={36} optics={{frost: 10}} className={cx('lg-module', className)} />;

/** The volume and brightness read-out. */
export function HUD({open, icon = <Icons.speaker />, value, label}: {open: boolean; icon?: ReactNode; value: number; label?: ReactNode}) {
  const {mounted, state} = usePresence(open, 300);
  return mounted ? <Overlay><div className="lg-hud" role="status" data-state={state}><Material />{label && <b>{label}</b>}<span><span className="lg-icon">{icon}</span><i><i style={{width: `${value * 100}%`}} /></i></span></div></Overlay> : null;
}
/** Lock screen clock with digits cut from glass. */
export function LockClock({time = '9:41', date}: {time?: string; date?: ReactNode}) {
  return <div className="lg-lockclock">{date && <span>{date}</span>}<time>{time}</time></div>;
}

export function FaceID({state = 'scanning'}: {state?: 'scanning' | 'success' | 'failure'}) {
  return <div className="lg-faceid" role="status" aria-label={`Face ID ${state}`} data-state={state}>{state === 'success' ? <Icons.check strokeWidth={1.6} /> : <Icons.faceId strokeWidth={1.3} />}</div>;
}

const ROWS = {
  letters: ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'],
  numbers: ['1234567890', '-/:;()$&@"', '.,?!’'],
  symbols: ['[]{}#%^*+=', '_\\|~<>€£¥•', '.,?!’'],
};
export interface KeyboardProps {onKey?: (key: string) => void; suggestions?: string[]; returnLabel?: ReactNode; className?: string}
/** The software keyboard. `onKey` gets a character, `Backspace` or `Enter`; suggestions arrive as whole words. */
export function Keyboard({onKey, suggestions = [], returnLabel, className}: KeyboardProps) {
  const [set, setSet] = useState<keyof typeof ROWS>('letters');
  const [shift, setShift] = useState<0 | 1 | 2>(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined), tapped = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const hit = (k: string) => { onKey?.(shift && k.length === 1 ? k.toUpperCase() : k); if (shift === 1) setShift(0); };
  const stop = () => clearTimeout(timer.current);
  const rows = ROWS[set];
  // Pointer presses act on touch-down; keyboards and assistive tech arrive as clicks without a detail count.
  const act = (fn: () => void) => ({onPointerDown: (e: PointerEvent) => { e.preventDefault(); fn(); }, onClick: (e: React.MouseEvent) => { if (e.detail === 0) fn(); }});
  const key = (k: string) => <button key={k} type="button" className="lg-key" {...act(() => hit(k))}><span>{shift ? k.toUpperCase() : k}</span></button>;
  return (
    <div className={cx('lg-keyboard', className)} role="group" aria-label="Keyboard">
      <Material thick radius={26} />
      {suggestions.length > 0 && <div className="lg-suggestions">{suggestions.slice(0, 3).map((s) => <button key={s} type="button" {...act(() => onKey?.(s))}>{s}</button>)}</div>}
      <div className="lg-keyrow">{[...rows[0]].map(key)}</div>
      <div className="lg-keyrow" data-inset={set === 'letters' || undefined}>{[...rows[1]].map(key)}</div>
      <div className="lg-keyrow">
        {set === 'letters'
          ? <button type="button" className="lg-key lg-key-fn" aria-label="Shift" aria-pressed={shift > 0} data-lock={shift === 2 || undefined} {...act(() => { const n = performance.now(); setShift(n - tapped.current < 320 ? 2 : shift ? 0 : 1); tapped.current = n; })}>{shift ? <Icons.shiftFill /> : <Icons.shift />}</button>
          : <button type="button" className="lg-key lg-key-fn" {...act(() => setSet(set === 'numbers' ? 'symbols' : 'numbers'))}>{set === 'numbers' ? '#+=' : '123'}</button>}
        <span className="lg-keymid">{[...rows[2]].map(key)}</span>
        <button type="button" className="lg-key lg-key-fn" aria-label="Delete" onPointerUp={stop} onPointerLeave={stop} {...act(() => {
          onKey?.('Backspace');
          const again = () => { onKey?.('Backspace'); timer.current = setTimeout(again, 80); };
          timer.current = setTimeout(again, 450);
        })}><Icons.backspace /></button>
      </div>
      <div className="lg-keyrow">
        <button type="button" className="lg-key lg-key-mode" {...act(() => setSet(set === 'letters' ? 'numbers' : 'letters'))}>{set === 'letters' ? '123' : 'ABC'}</button>
        <button type="button" className="lg-key lg-key-space" aria-label="Space" {...act(() => hit(' '))} />
        <button type="button" className="lg-key lg-key-return" aria-label="Return" {...act(() => onKey?.('Enter'))}>{returnLabel ?? <Icons.return />}</button>
      </div>
      <div className="lg-keyfoot"><Icons.emoji /><Icons.mic /></div>
    </div>
  );
}
