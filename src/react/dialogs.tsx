import {useEffect, useId, useRef, useState, type CSSProperties, type FormEvent, type PointerEvent, type ReactNode, type RefObject} from 'react';
import {Spring} from '../core';
import {cx, Overlay, rectOf, useGlass, useIsoLayoutEffect, useModal, usePresence} from './context';
import {Button, CloseButton} from './buttons';
import {Material} from './glass';
import {Icons} from './icons';
import {Likeness} from './menus';
import {Morph, useLinger} from './motion';

export interface AlertAction {label: ReactNode; role?: 'default' | 'cancel' | 'destructive'; onSelect?: () => void; disabled?: boolean}
export interface AlertProps {
  open: boolean; onOpenChange: (open: boolean) => void;
  title: ReactNode; message?: ReactNode; icon?: ReactNode; actions?: AlertAction[];
  /** Fields or other content between the message and the buttons. */
  children?: ReactNode;
}
/** Two short actions sit side by side, anything else stacks. */
export function Alert({open, onOpenChange, title, message, icon, actions = [{label: 'OK'}], children}: AlertProps) {
  const {platform} = useGlass();
  const ref = useRef<HTMLDivElement>(null), id = useId();
  const {mounted, state} = usePresence(open, 240);
  const cancel = actions.find((a) => a.role === 'cancel');
  useModal(ref, open && mounted, () => { onOpenChange(false); cancel?.onSelect?.(); });
  if (!mounted) return null;
  const short = actions.length === 2 && actions.every((a) => typeof a.label !== 'string' || a.label.length < 13);
  const primary = actions.findIndex((a) => !a.role || a.role === 'default');
  return (
    <Overlay>
      <div data-lg-layer className="lg-dim" data-state={state} />
      <div className="lg-center">
        <div ref={ref} role="alertdialog" aria-modal aria-labelledby={`${id}t`} aria-describedby={`${id}m`} tabIndex={-1} className="lg-alert" data-state={state}>
          <Material thick radius={platform === 'macos' ? 26 : 32} />
          <form onSubmit={(e: FormEvent) => { e.preventDefault(); const a = actions[primary]; if (a && !a.disabled) { onOpenChange(false); a.onSelect?.(); } }}>
            {icon && <div className="lg-alert-icon">{icon}</div>}
            <h2 id={`${id}t`}>{title}</h2>
            {message && <p id={`${id}m`}>{message}</p>}
            {children && <div className="lg-alert-content">{children}</div>}
            <div className="lg-alert-actions" data-row={short || undefined}>
              {actions.map((a, i) => <Button key={i} type={i === primary ? 'submit' : 'button'} size="large" disabled={a.disabled} variant={i === primary ? 'filled' : 'bordered'} role={a.role}
                onClick={i === primary ? undefined : () => { onOpenChange(false); a.onSelect?.(); }}>{a.label}</Button>)}
            </div>
          </form>
        </div>
      </div>
    </Overlay>
  );
}

export interface ActionSheetProps {open: boolean; onOpenChange: (open: boolean) => void; title?: ReactNode; message?: ReactNode; actions: AlertAction[];
  /** The glass button this belongs to. On iOS the sheet grows out of it and needs no Cancel. Without one it opens in the middle. */ source?: HTMLElement | null | RefObject<HTMLElement | null>}
export function ActionSheet({open, onOpenChange, title, message, actions, source}: ActionSheetProps) {
  const {platform, overlay} = useGlass();
  const ref = useRef<HTMLDivElement>(null);
  const {mounted, state} = usePresence(open, 300);
  const el = source && 'current' in source ? source.current : source ?? null;
  const [kept, drop] = useLinger(open && platform !== 'macos' && el?.matches('.lg-glass') ? el : null);
  const cancel = actions.find((a) => a.role === 'cancel');
  const leave = () => { onOpenChange(false); cancel?.onSelect?.(); };
  useModal(ref, open && mounted && !kept, leave);
  if (!mounted && !kept) return null;
  const list = kept ? actions.filter((a) => a !== cancel) : [...actions].sort((a, b) => Number(a.role === 'cancel') - Number(b.role === 'cancel'));
  const label = typeof title === 'string' ? title : 'Actions';
  const inside = (
    <>
      {(title || message) && <header>{title && <h2>{title}</h2>}{message && <p>{message}</p>}</header>}
      {list.map((a, i) => <Button key={i} block size="large" variant="bordered" role={a.role} disabled={a.disabled} onClick={() => { onOpenChange(false); a.onSelect?.(); }}>{a.label}</Button>)}
    </>
  );
  if (kept) {
    const o = overlay!.getBoundingClientRect(), a = rectOf(kept), x = a.left - o.left, y = a.top - o.top, w = a.right - a.left, h = a.bottom - a.top;
    return (
      <Overlay>
        {open && <div data-lg-layer className="lg-scrim-clear" onClick={leave} />}
        <Morph swell open={open} label={label} width={300} className="lg-menu-morph" face={<Likeness of={kept} />} onEscape={leave}
          onProgress={(p) => { kept.style.transition = p ? 'none' : ''; kept.style.opacity = p ? '0' : ''; }} onClosed={() => { kept.style.opacity = kept.style.transition = ''; drop(); }}
          from={() => ({x, y, w, h, r: Math.min(w, h) / 2})}
          to={(tall) => ({x: Math.max(8, Math.min(x + w / 2 - 150, o.width - 308)), y: y + tall > o.height - 8 ? Math.max(8, Math.min(y + h, o.height - 8) - tall) : y, w: 300, h: tall, r: 32})}>
          <div ref={ref} className="lg-action-sheet" data-state={open ? 'open' : 'closed'}>{inside}</div>
        </Morph>
      </Overlay>
    );
  }
  return (
    <Overlay>
      <div data-lg-layer className="lg-dim" data-state={state} onClick={leave} />
      <div className="lg-center">
        <div ref={ref} role="dialog" aria-modal aria-label={label} tabIndex={-1} className="lg-action-sheet" data-state={state}><Material thick radius={32} />{inside}</div>
      </div>
    </Overlay>
  );
}

export type Detent = 'medium' | 'large' | number;
export interface SheetProps {
  open: boolean; onOpenChange: (open: boolean) => void;
  /** Resting heights: `medium` is half, `large` nearly full, or a height in px. */
  detents?: Detent[]; detent?: Detent; onDetentChange?: (d: Detent) => void;
  title?: ReactNode; leading?: ReactNode; trailing?: ReactNode; grabber?: boolean; dismissible?: boolean;
  children?: ReactNode; className?: string;
}
/** Partial sheets float inset on glass; at full height they meet the edges and turn opaque. */
export function Sheet({open, onOpenChange, detents = ['large'], detent, onDetentChange, title, leading, trailing, grabber = detents.length > 1, dismissible = true, children, className}: SheetProps) {
  const {overlay, platform} = useGlass();
  const {mounted, state} = usePresence(open, 420);
  const ref = useRef<HTMLDivElement>(null), spring = useRef<Spring | null>(null);
  const drag = useRef<{y: number; h: number; t: number; last: number; v: number} | null>(null);
  const [inner, setInner] = useState<Detent>(detent ?? detents[0]);
  const at = detent ?? inner;
  const [full, setFull] = useState(false);
  const mac = platform === 'macos';
  const room = () => overlay?.clientHeight ?? 800;
  // Taller than this it stretches, shorter it slides below the edge as it is.
  const floor = useRef(0);
  const height = (d: Detent) => (d === 'medium' ? room() * 0.5 : d === 'large' ? room() - Math.min(60, room() * 0.08) : Math.min(d, room() - 20));
  useModal(ref, open && mounted, dismissible ? () => onOpenChange(false) : undefined);

  useIsoLayoutEffect(() => {
    if (!mounted || mac) return;
    const max = height('large');
    spring.current = new Spring(0, (h) => {
      const el = ref.current;
      if (!el) return;
      // 0 while floating, 1 once docked to the edges at full height.
      const tall = Math.max(h, floor.current), gone = tall ? 1 - h / tall : 1;
      const dock = Math.max(0, Math.min(1, (tall - max + 90) / 90));
      el.style.height = `${tall}px`;
      // A little further than its height, to take its margin and shadow along.
      el.style.transform = gone > 0 ? `translateY(${gone * (tall + 40)}px)` : '';
      el.style.setProperty('--lg-dock', dock.toFixed(3));
      setFull(dock > 0.98);
    }, 0.42, 0.86);
    return () => spring.current?.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, mac]);
  useEffect(() => {
    const s = spring.current;
    if (!mounted || mac || !s) return;
    if (state !== 'open') floor.current = Math.max(floor.current, s.value); else if (s.value <= 0) floor.current = height(at);
    s.to(state === 'open' ? height(at) : 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, at, mounted, mac]);

  const settle = () => {
    const d = drag.current, s = spring.current;
    if (!d || !s) return;
    drag.current = null;
    const aim = s.value - d.v * 0.18;
    if (dismissible && aim < Math.min(...detents.map(height)) * 0.6) return onOpenChange(false);
    const next = detents.reduce((a, b) => (Math.abs(height(b) - aim) < Math.abs(height(a) - aim) ? b : a));
    setInner(next); onDetentChange?.(next);
    s.to(height(detent !== undefined && !onDetentChange ? detent : next));
  };
  const grab = {
    onPointerDown(e: PointerEvent<HTMLElement>) {
      if (mac || e.button || (e.target as Element).closest('button,input,a')) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      floor.current = Math.min(spring.current!.value, ...detents.map(height));
      drag.current = {y: e.clientY, h: spring.current!.value, t: performance.now(), last: e.clientY, v: 0};
    },
    onPointerMove(e: PointerEvent<HTMLElement>) {
      const d = drag.current;
      if (!d) return;
      const now = performance.now(), dt = Math.max(1, now - d.t);
      d.v = d.v * 0.6 + ((e.clientY - d.last) / dt) * 1000 * 0.4; d.t = now; d.last = e.clientY;
      const max = Math.max(...detents.map(height));
      const h = d.h - (e.clientY - d.y);
      spring.current!.jump(h > max ? max + (h - max) * 0.15 : h);
    },
    onPointerUp: settle, onPointerCancel: settle,
  };
  if (!mounted) return null;
  return (
    <Overlay>
      <div data-lg-layer className="lg-dim" data-state={state} onClick={() => dismissible && onOpenChange(false)} />
      <div ref={ref} role="dialog" aria-modal aria-label={typeof title === 'string' ? title : undefined} tabIndex={-1} className={cx('lg-sheet', className)} data-state={state} data-full={full || undefined}>
        <Material thick={!full} radius={mac ? 26 : full ? 38 : 44} className="lg-sheet-material" optics={full ? {wash: 1} : undefined} />
        <header {...grab}>
          {grabber && !mac && <span className="lg-grabber" />}
          {(title || leading || trailing || dismissible) && (
            <div className="lg-sheet-bar">
              <span>{leading ?? (dismissible && <CloseButton size="large" onClick={() => onOpenChange(false)} />)}</span>
              <h2>{title}</h2><span>{trailing}</span>
            </div>
          )}
        </header>
        <div className="lg-sheet-body">{children}</div>
      </div>
    </Overlay>
  );
}

export interface InspectorProps {open: boolean; title?: ReactNode; onClose?: () => void; children?: ReactNode; width?: number; className?: string}
/** Trailing panel for details of the current selection. Lay it out next to your content. */
export function Inspector({open, title, onClose, children, width = 270, className}: InspectorProps) {
  return (
    <aside className={cx('lg-inspector', className)} data-open={open || undefined} inert={!open} style={{'--lg-w': `${width}px`} as CSSProperties}>
      <div>{(title || onClose) && <header><h2>{title}</h2>{onClose && <CloseButton size="small" variant="bordered" onClick={onClose} />}</header>}{children}</div>
    </aside>
  );
}

export interface ActivityViewProps {
  open: boolean; onOpenChange: (open: boolean) => void; title: ReactNode; subtitle?: ReactNode; preview?: ReactNode;
  people?: {name: string; avatar?: ReactNode; onSelect?: () => void}[];
  apps?: {name: string; icon: ReactNode; onSelect?: () => void}[];
  actions?: {label: ReactNode; icon?: ReactNode; onSelect?: () => void}[];
}
/** The share sheet. */
export function ActivityView({open, onOpenChange, title, subtitle, preview, people = [], apps = [], actions = []}: ActivityViewProps) {
  const pick = (fn?: () => void) => () => { onOpenChange(false); fn?.(); };
  return (
    <Sheet open={open} onOpenChange={onOpenChange} detents={['medium', 'large']} leading={<span className="lg-share-head">{preview}<span><b>{title}</b>{subtitle && <small>{subtitle}</small>}</span></span>}
      trailing={<CloseButton size="large" onClick={() => onOpenChange(false)} />} className="lg-activity">
      {people.length > 0 && <div className="lg-share-row">{people.map((p) => <button key={p.name} type="button" onClick={pick(p.onSelect)}><span className="lg-avatar">{p.avatar ?? p.name.split(' ').map((s) => s[0]).join('').slice(0, 2)}</span>{p.name}</button>)}</div>}
      {apps.length > 0 && <div className="lg-share-row">{apps.map((a) => <button key={a.name} type="button" onClick={pick(a.onSelect)}>{a.icon}{a.name}</button>)}</div>}
      <div className="lg-list-body lg-share-actions">{actions.map((a, i) => <button key={i} type="button" className="lg-row" onClick={pick(a.onSelect)}><span className="lg-row-main">{a.label}</span><span className="lg-icon">{a.icon}</span></button>)}</div>
    </Sheet>
  );
}

export interface PermissionAlertProps {open: boolean; onOpenChange: (o: boolean) => void; app: string; permission: string; reason?: ReactNode; onDecide?: (d: 'once' | 'always' | 'deny') => void}
export const PermissionAlert = ({open, onOpenChange, app, permission, reason, onDecide}: PermissionAlertProps) => (
  <Alert open={open} onOpenChange={onOpenChange} title={`Allow “${app}” to ${permission}?`} message={reason} actions={[
    {label: 'Allow Once', role: 'cancel', onSelect: () => onDecide?.('once')},
    {label: 'Allow While Using App', role: 'cancel', onSelect: () => onDecide?.('always')},
    {label: 'Don’t Allow', role: 'cancel', onSelect: () => onDecide?.('deny')},
  ]} />
);

export interface PasskeySheetProps {open: boolean; onOpenChange: (o: boolean) => void; site: string; account: string; onContinue?: () => void}
export const PasskeySheet = ({open, onOpenChange, site, account, onContinue}: PasskeySheetProps) => (
  <Alert open={open} onOpenChange={onOpenChange} icon={<span className="lg-passkey"><Icons.faceId strokeWidth={1.5} /></span>} title="Sign In"
    message={<>Use Face ID to sign in to “{site}” with your passkey for “{account}”?</>} actions={[{label: 'Continue', onSelect: onContinue}, {label: 'Other Options', role: 'cancel'}]} />
);

export interface ReviewPromptProps {open: boolean; onOpenChange: (o: boolean) => void; app: string; icon?: ReactNode; onSubmit?: (stars: number) => void}
export function ReviewPrompt({open, onOpenChange, app, icon, onSubmit}: ReviewPromptProps) {
  const [stars, setStars] = useState(0);
  return (
    <Alert open={open} onOpenChange={onOpenChange} icon={icon} title={`Enjoying ${app}?`} message="Tap a star to rate it."
      actions={stars ? [{label: 'Cancel', role: 'cancel'}, {label: 'Submit', onSelect: () => onSubmit?.(stars)}] : [{label: 'Not Now', role: 'cancel'}]}>
      <div className="lg-stars" role="radiogroup" aria-label="Rating">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={stars === n} aria-label={`${n} stars`} data-on={n <= stars || undefined} onClick={() => setStars(n)}><Icons.star /></button>)}</div>
    </Alert>
  );
}
