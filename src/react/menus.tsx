import {NEUTRAL, Spring} from '../core';
import {cloneElement, useEffect, useLayoutEffect, useRef, useState, type HTMLAttributes, type KeyboardEvent, type PointerEvent, type ReactElement, type ReactNode} from 'react';
import {cx, Overlay, rectOf, useControlled, useGlass, usePlacement, usePresence, type Anchor, type Side} from './context';
import {Glass, Material} from './glass';
import {Icons} from './icons';
import {Morph, useLinger} from './motion';

export interface MenuItem {
  label: ReactNode; detail?: ReactNode; icon?: ReactNode; shortcut?: string;
  checked?: boolean; disabled?: boolean; destructive?: boolean;
  onSelect?: () => void; items?: MenuEntry[];
}
/** An action, a divider, a titled section, or a row of compact icon actions. */
export type MenuEntry = MenuItem | '-' | {section: ReactNode; items: MenuEntry[]} | {row: MenuItem[]};

const isItem = (e: MenuEntry): e is MenuItem => typeof e === 'object' && 'label' in e;
const anyChecked = (items: MenuEntry[]): boolean => items.some((e) => (isItem(e) ? e.checked !== undefined : typeof e === 'object' && 'section' in e && anyChecked(e.items)));

interface MenuPanelProps {
  items: MenuEntry[]; anchor: Anchor; side?: Side; align?: 'start' | 'center' | 'end'; gap?: number;
  open: boolean; onClose: (all?: boolean) => void; minWidth?: number; label?: string; submenu?: boolean; before?: ReactNode;
  /** Glass that the menu grows out of and shrinks back into, in its place. */ source?: HTMLElement | null;
  scheme?: 'dark';
}
/** The floating list behind every menu. Usually reached through `Menu`, `ContextMenu` or `PopUpButton`. */
export function MenuPanel({items, anchor, side = 'bottom', align = 'start', gap = 8, open, onClose, minWidth, label, submenu, before, source, scheme}: MenuPanelProps) {
  const {platform, overlay} = useGlass();
  const mac = platform === 'macos';
  const ref = useRef<HTMLDivElement>(null);
  const seen = usePresence(open, before ? 340 : 210), [kept, drop] = useLinger(source && open ? source : null);
  const mounted = kept ? true : !source && seen.mounted, state = kept ? (open ? 'open' : 'closed') : seen.state;
  const placed = usePlacement(ref, mounted ? anchor : null, side, align, gap);
  const [sub, setSub] = useState<{key: string; items: MenuEntry[]; anchor: Anchor} | null>(null);
  const checks = anyChecked(items);

  useEffect(() => {
    if (state !== 'open') { setSub(null); return; }
    const before = submenu ? null : (document.activeElement as HTMLElement | null);
    ref.current?.focus({preventScroll: true});
    return () => before?.focus?.({preventScroll: true});
  }, [state, submenu]);

  const rows = () => [...(ref.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]:not([aria-disabled="true"])') ?? [])];
  const onKeyDown = (e: KeyboardEvent) => {
    e.stopPropagation();
    const r = rows(), at = r.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'ArrowDown') r[(at + 1) % r.length]?.focus();
    else if (e.key === 'ArrowUp') r[(at - 1 + r.length) % r.length]?.focus();
    else if (e.key === 'Home') r[0]?.focus();
    else if (e.key === 'End') r[r.length - 1]?.focus();
    else if (e.key === 'ArrowRight' && document.activeElement?.getAttribute('aria-haspopup')) (document.activeElement as HTMLElement).click();
    else if (e.key === 'Escape' || (e.key === 'ArrowLeft' && submenu)) onClose();
    else if (e.key === 'Tab') onClose(true);
    else if (e.key.length === 1 && /\S/.test(e.key)) { r.find((x, i) => i > at && x.textContent?.toLowerCase().startsWith(e.key.toLowerCase()))?.focus(); return; }
    else return;
    e.preventDefault();
  };
  const choose = (it: MenuItem, key: string, el: HTMLElement) => {
    if (it.disabled) return;
    if (it.items) { setSub(sub?.key === key ? null : {key, items: it.items, anchor: rectOf(el)}); return; }
    onClose(true); it.onSelect?.();
  };

  const render = (list: MenuEntry[], prefix = ''): ReactNode => list.map((e, i) => {
    const key = `${prefix}${i}`;
    if (e === '-') return <div key={key} role="separator" className="lg-menu-separator" />;
    if ('section' in e) return <div key={key} role="group" className="lg-menu-section"><div className="lg-menu-heading">{e.section}</div>{render(e.items, `${key}.`)}</div>;
    if ('row' in e) return (
      <div key={key} role="group" className="lg-menu-row">
        {e.row.map((it, j) => <button key={j} type="button" role="menuitem" tabIndex={-1} aria-disabled={it.disabled} data-destructive={it.destructive || undefined} onClick={(ev) => choose(it, `${key}.${j}`, ev.currentTarget)}>
          <span className="lg-icon">{it.icon}</span><span>{it.label}</span></button>)}
      </div>
    );
    const expanded = sub?.key === key;
    return (
      <div key={key} className="lg-menu-group">
        <div role={e.checked === undefined ? 'menuitem' : 'menuitemcheckbox'} aria-checked={e.checked} aria-disabled={e.disabled} aria-haspopup={e.items ? 'menu' : undefined} aria-expanded={e.items ? expanded : undefined}
          tabIndex={-1} className="lg-menu-item" data-destructive={e.destructive || undefined}
          onClick={(ev) => choose(e, key, ev.currentTarget)}
          onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); choose(e, key, ev.currentTarget); } }}
          onPointerEnter={(ev: PointerEvent<HTMLElement>) => {
            if (ev.pointerType !== 'mouse') return;
            if (!e.disabled) ev.currentTarget.focus({preventScroll: true});
            if (mac) setSub(e.items && !e.disabled ? {key, items: e.items, anchor: rectOf(ev.currentTarget)} : null);
          }}>
          {checks && <span className="lg-menu-check">{e.checked && <Icons.check strokeWidth={2.6} />}</span>}
          {e.icon && <span className="lg-icon">{e.icon}</span>}
          <span className="lg-menu-label">{e.label}{e.detail && <small>{e.detail}</small>}</span>
          {e.shortcut && <kbd>{e.shortcut}</kbd>}
          {e.items && <span className="lg-menu-more"><Icons.chevronRight strokeWidth={2.6} /></span>}
        </div>
        {/* iOS unfolds submenus in place, macOS opens them alongside. */}
        {!mac && expanded && <div role="menu" className="lg-menu-inline">{render(sub.items, `${key}.`)}</div>}
      </div>
    );
  });

  if (!mounted) return null;
  if (kept) {
    const width = Math.max(250, minWidth ?? 0), a = {l: anchor.left, t: anchor.top, r: anchor.right, b: anchor.bottom};
    const o = overlay!.getBoundingClientRect(), mid = (a.l + a.r) / 2 - o.left - o.width / 2;
    const x = Math.abs(mid) < 40 ? (a.l + a.r - width) / 2 : mid > 0 ? a.r - width : a.l;
    return (
      <Overlay>
        {open && <div className="lg-scrim-clear" onPointerDown={(e) => { e.preventDefault(); onClose(true); }} onContextMenu={(e) => { e.preventDefault(); onClose(true); }} />}
        <Morph swell open={open} className="lg-menu-morph" width={width} face={<Likeness of={kept} />} onProgress={(p) => { kept.style.transition = p ? 'none' : ''; kept.style.opacity = p ? '0' : ''; }} onClosed={() => { kept.style.opacity = kept.style.transition = ''; drop(); }}
          from={() => ({x: a.l - o.left, y: a.t - o.top, w: a.r - a.l, h: a.b - a.t, r: Math.min(a.b - a.t, a.r - a.l) / 2})}
          to={(h) => ({x: Math.max(8, Math.min(x - o.left, o.width - width - 8)), y: a.t - o.top + h > o.height - 8 ? Math.max(8, Math.min(a.b - o.top, o.height - 8) - h) : a.t - o.top, w: width, h, r: 34})}>
          <div ref={ref} role="menu" aria-label={label} tabIndex={-1} className="lg-menu" data-state={state} onKeyDown={onKeyDown}><div className="lg-menu-scroll" data-checks={checks || undefined}>{render(items)}</div></div>
        </Morph>
      </Overlay>
    );
  }
  const panel = (
    <>
      {!submenu && open && <div className="lg-scrim-clear" onPointerDown={(e) => { e.preventDefault(); onClose(true); }} onContextMenu={(e) => { e.preventDefault(); onClose(true); }} />}
      {before}
      <div ref={ref} role="menu" aria-label={label} tabIndex={-1} className="lg-menu" data-scheme={scheme} data-state={state} data-side={placed.side} style={{...placed.style, minWidth}} onKeyDown={onKeyDown}>
        <Material thick radius={mac ? 12 : 34} />
        <div className="lg-menu-scroll" data-checks={checks || undefined}>{render(items)}</div>
      </div>
      {mac && sub && <MenuPanel submenu open scheme={scheme} items={sub.items} anchor={sub.anchor} side="right" gap={-2} onClose={(all) => { setSub(null); if (all) onClose(true); else ref.current?.focus(); }} />}
    </>
  );
  return submenu ? panel : <Overlay>{panel}</Overlay>;
}

/** A lifeless copy of what lies on a piece of glass, to fade out while that glass changes shape. */
export function Likeness({of}: {of: HTMLElement}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const c = of.cloneNode(true) as HTMLElement;
    c.querySelectorAll('.lg-material').forEach((m) => m.remove());
    c.removeAttribute('id'); c.style.cssText += ';opacity:1;transform:none;margin:0;width:100%;height:100%';
    ref.current!.replaceChildren(c);
  }, [of]);
  return <div ref={ref} />;
}

export interface MenuProps {items: MenuEntry[]; children: ReactElement<HTMLAttributes<HTMLElement>>; side?: Side; align?: 'start' | 'center' | 'end'; label?: string; /** Keeps the menu dark, whatever the page is. */ scheme?: 'dark'}
/** Pull-down menu. On iOS the glass of its trigger grows into it. */
export function Menu({items, children, side = 'bottom', align = 'start', label, scheme}: MenuProps) {
  const {platform} = useGlass();
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const [open, setOpen] = useState(false), [source, setSource] = useState<HTMLElement | null>(null);
  const show = (e: HTMLElement) => {
    const glass = platform === 'ios' && side === 'bottom' ? e.closest<HTMLElement>('.lg-glass') : null, own = glass && glass.offsetWidth <= 238 && glass.offsetHeight <= 70 ? glass : null;
    setSource(own); setAnchor(rectOf(own ?? e)); setOpen(true);
  };
  const trigger = cloneElement(children, {
    'aria-haspopup': 'menu', 'aria-expanded': open,
    onClick: (e: React.MouseEvent<HTMLElement>) => { children.props.onClick?.(e); show(e.currentTarget); },
  } as HTMLAttributes<HTMLElement>);
  return <>{trigger}{anchor && <MenuPanel items={items} anchor={anchor} side={side} align={align} gap={platform === 'macos' ? 4 : 8} source={source} open={open} label={label} scheme={scheme} onClose={() => setOpen(false)} />}</>;
}

export interface ContextMenuProps extends HTMLAttributes<HTMLDivElement> {items: MenuEntry[]; preview?: ReactNode}
/** Right click, or touch and hold. On iOS the content lifts above a dimmed background. */
export function ContextMenu({items, preview, children, className, ...rest}: ContextMenuProps) {
  const {platform} = useGlass();
  const ios = platform === 'ios';
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const [open, setOpen] = useState(false), [up, setUp] = useState(false);
  const host = useRef<HTMLDivElement>(null), timer = useRef<ReturnType<typeof setTimeout>>(undefined), from = useRef([0, 0]);
  const show = (x: number, y: number) => { setAnchor(ios ? rectOf(host.current!) : {left: x, right: x, top: y, bottom: y}); setUp(ios); setOpen(true); };
  const cancel = () => clearTimeout(timer.current);
  // The menu lines up with the lifted preview, which is a little larger than what it stands for.
  const lifted = (a: Anchor): Anchor => { const x = (a.right - a.left) * 0.015, y = (a.bottom - a.top) * 0.015; return {left: a.left - x, right: a.right + x, top: a.top - y, bottom: a.bottom + y}; };
  useEffect(() => cancel, []);
  return (
    <div {...rest} ref={host} className={cx('lg-context', className)} data-open={up || undefined}
      onContextMenu={(e) => { e.preventDefault(); cancel(); show(e.clientX, e.clientY); }}
      onPointerDown={(e) => { if (e.pointerType !== 'mouse') { from.current = [e.clientX, e.clientY]; const [x, y] = from.current; timer.current = setTimeout(() => show(x, y), 450); } }}
      onPointerMove={(e) => { if (Math.hypot(e.clientX - from.current[0], e.clientY - from.current[1]) > 10) cancel(); }}
      onPointerUp={cancel} onPointerCancel={cancel}>
      {children}
      {anchor && <MenuPanel items={items} anchor={ios ? lifted(anchor) : anchor} gap={ios ? 10 : 0} open={open} onClose={() => setOpen(false)}
        before={up && <ContextLift open={open} anchor={anchor} onDown={() => setUp(false)}>{preview ?? children}</ContextLift>} />}
    </div>
  );
}
function ContextLift({open, anchor, onDown, children}: {open: boolean; anchor: Anchor; onDown: () => void; children: ReactNode}) {
  const {overlay} = useGlass();
  const box = useRef<HTMLDivElement>(null), spring = useRef<Spring | null>(null);
  const live = useRef({open, onDown}); live.current = {open, onDown};
  // One spring for the blur and the lift: the page goes out of focus as the preview comes up, and back.
  useLayoutEffect(() => {
    const draw = (v: number) => { (box.current?.firstElementChild as HTMLElement | undefined)?.style.setProperty('--lg-thick', String(Math.max(0, Math.min(1, v)))); box.current?.style.setProperty('--lg-up', String(v)); };
    const s = spring.current = new Spring(0, (v) => { draw(v); if (!v && !live.current.open) live.current.onDown(); }, 0.26, 0.82, 0.002);
    draw(0);
    // What it stands for is hidden for as long as this is here.
    return () => { s.stop(); live.current.onDown(); };
  }, []);
  useEffect(() => { const s = spring.current!; s.response = open ? 0.26 : 0.2; s.damping = open ? 0.82 : 1; s.to(open ? 1 : 0); }, [open]);
  const o = overlay!.getBoundingClientRect();
  return (
    <div ref={box} className="lg-context-stage">
      <div className="lg-context-dim"><Material flat radius={0} from={{frost: 0, wash: 0}} optics={{frost: 10, diffusion: 0, refraction: 0, light: NEUTRAL, dark: NEUTRAL, wash: 0.1}} /></div>
      <div aria-hidden inert className="lg-context-lift" style={{left: anchor.left - o.left, top: anchor.top - o.top, width: anchor.right - anchor.left, height: anchor.bottom - anchor.top}}>{children}</div>
    </div>
  );
}

export interface PopUpButtonProps<T extends string = string> {
  options: {value: T; label: ReactNode; icon?: ReactNode; disabled?: boolean}[];
  value?: T; defaultValue?: T; onChange?: (v: T) => void; disabled?: boolean; 'aria-label'?: string; className?: string;
  /** `inline` drops the bezel, for list rows. */
  variant?: 'bordered' | 'glass' | 'inline';
}
/** Shows the current choice and opens a checked menu of alternatives. */
export function PopUpButton<T extends string = string>({options, value, defaultValue, onChange, variant = 'bordered', disabled, className, ...rest}: PopUpButtonProps<T>) {
  const [v, set] = useControlled(value, defaultValue ?? options[0]?.value, onChange);
  const current = options.find((o) => o.value === v);
  const items = options.map((o) => ({label: o.label, icon: o.icon, disabled: o.disabled, checked: o.value === v, onSelect: () => set(o.value)}));
  const body = <><span>{current?.label}</span><Icons.chevronUpDown strokeWidth={2.6} /></>;
  return <Menu items={items} align="end">{variant === 'glass'
    ? <Glass as="button" interactive {...rest} className={cx('lg-popup', className)}>{body}</Glass>
    : <button type="button" {...rest} disabled={disabled} className={cx('lg-popup', className)} data-variant={variant}>{body}</button>}</Menu>;
}

export interface PopoverProps {
  trigger: ReactElement<HTMLAttributes<HTMLElement>>; children: ReactNode | ((close: () => void) => ReactNode);
  open?: boolean; onOpenChange?: (open: boolean) => void; side?: Side; align?: 'start' | 'center' | 'end'; label?: string; className?: string;
}
export function Popover({trigger, children, open, onOpenChange, side = 'bottom', align = 'center', label, className}: PopoverProps) {
  const {platform, overlay} = useGlass();
  const [isOpen, set] = useControlled(open, false, onOpenChange);
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const ref = useRef<HTMLDivElement>(null), wrap = useRef<HTMLSpanElement>(null);
  const {mounted, state} = usePresence(isOpen, 210);
  // A glass button on iOS turns into the popover itself. Anything else gets one that grows next to it.
  const [source, setSource] = useState<HTMLElement | null>(null), [kept, drop] = useLinger(isOpen ? source : null);
  // Placed before the first paint, so that it has somewhere to grow from.
  useLayoutEffect(() => {
    if (!isOpen) return;
    const el = wrap.current!.firstElementChild as HTMLElement;
    setAnchor(rectOf(el)); setSource(platform !== 'macos' && el.matches('.lg-glass') ? el : null);
  }, [isOpen, platform]);
  useEffect(() => {
    if (!isOpen) return;
    const before = document.activeElement as HTMLElement | null;
    const t = setTimeout(() => ref.current?.focus({preventScroll: true}), 40);
    return () => { clearTimeout(t); before?.focus?.({preventScroll: true}); };
  }, [isOpen]);
  const placed = usePlacement(ref, mounted && !kept ? anchor : null, side, align, 10);
  const inside = typeof children === 'function' ? children(() => set(false)) : children;
  const o = kept && overlay ? overlay.getBoundingClientRect() : null;
  return (
    <>
      <span ref={wrap} style={{display: 'contents'}}>{cloneElement(trigger, {'aria-haspopup': 'dialog', 'aria-expanded': isOpen, onClick: (e: React.MouseEvent<HTMLElement>) => { trigger.props.onClick?.(e); set(!isOpen); }} as HTMLAttributes<HTMLElement>)}</span>
      {kept && anchor && o && (
        <Overlay>
          {isOpen && <div className="lg-scrim-clear" onPointerDown={() => set(false)} />}
          <Morph swell open={isOpen} className="lg-menu-morph" width="max-content" face={<Likeness of={kept} />} onEscape={() => set(false)}
            onProgress={(p) => { kept.style.transition = p ? 'none' : ''; kept.style.opacity = p ? '0' : ''; }} onClosed={() => { kept.style.opacity = kept.style.transition = ''; drop(); }}
            from={() => ({x: anchor.left - o.left, y: anchor.top - o.top, w: anchor.right - anchor.left, h: anchor.bottom - anchor.top, r: Math.min(anchor.bottom - anchor.top, anchor.right - anchor.left) / 2})}
            to={(h) => {
              const w = ref.current?.offsetWidth || 240, l = align === 'start' ? anchor.left : align === 'end' ? anchor.right - w : (anchor.left + anchor.right - w) / 2, up = side === 'top' || anchor.top - o.top + h > o.height - 8;
              return {x: Math.max(8, Math.min(l - o.left, o.width - w - 8)), y: up ? Math.max(8, Math.min(anchor.bottom - o.top, o.height - 8) - h) : anchor.top - o.top, w, h, r: 34};
            }}>
            <div ref={ref} role="dialog" aria-label={label} tabIndex={-1} className={cx('lg-popover', className)} data-state={isOpen ? 'open' : 'closed'}><div>{inside}</div></div>
          </Morph>
        </Overlay>
      )}
      {mounted && anchor && !kept && !(isOpen && source) && (
        <Overlay>
          {isOpen && <div className="lg-scrim-clear" onPointerDown={() => set(false)} />}
          <div ref={ref} role="dialog" aria-label={label} tabIndex={-1} className={cx('lg-popover', className)} data-state={state} data-side={placed.side} style={placed.style}
            onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); set(false); } }}>
            <Material thick radius={platform === 'macos' ? 18 : 34} />
            <div>{inside}</div>
          </div>
        </Overlay>
      )}
    </>
  );
}

export interface TooltipProps {content: ReactNode; children: ReactElement<HTMLAttributes<HTMLElement>>; side?: Side; delay?: number}
export function Tooltip({content, children, side = 'bottom', delay = 600}: TooltipProps) {
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const ref = useRef<HTMLDivElement>(null), wrap = useRef<HTMLSpanElement>(null), timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const placed = usePlacement(ref, anchor, side, 'center', 6);
  const show = (d: number) => { clearTimeout(timer.current); timer.current = setTimeout(() => wrap.current && setAnchor(rectOf(wrap.current.firstElementChild!)), d); };
  const hide = () => { clearTimeout(timer.current); setAnchor(null); };
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <span ref={wrap} style={{display: 'contents'}} onPointerOver={(e) => e.pointerType === 'mouse' && show(delay)} onPointerOut={hide} onPointerDown={hide} onFocus={(e) => (e.target as Element).matches(':focus-visible') && show(0)} onBlur={hide}>
      {children}
      {anchor && <Overlay><div ref={ref} role="tooltip" className="lg-tooltip" style={placed.style}><Material radius={8} variant="tinted" /><span>{content}</span></div></Overlay>}
    </span>
  );
}

export interface EditMenuProps extends HTMLAttributes<HTMLElement> {actions: {label: ReactNode; icon?: ReactNode; onSelect?: () => void}[]}
/** The horizontal cut, copy, paste bar shown over a text selection. */
export function EditMenu({actions, className, ...rest}: EditMenuProps) {
  const [page, setPage] = useState(0);
  const per = 4, pages = Math.ceil(actions.length / per);
  return (
    <Glass role="toolbar" {...rest} className={cx('lg-edit-menu', className)}>
      {page > 0 && <button type="button" aria-label="Previous" onClick={() => setPage(page - 1)}><Icons.chevronLeft /></button>}
      {actions.slice(page * per, page * per + per).map((a, i) => <button key={i} type="button" onClick={a.onSelect}>{a.icon ?? a.label}</button>)}
      {page < pages - 1 && <button type="button" aria-label="More" onClick={() => setPage(page + 1)}><Icons.chevronRight /></button>}
    </Glass>
  );
}
