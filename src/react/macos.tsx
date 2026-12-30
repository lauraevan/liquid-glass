import {useEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type ReactNode} from 'react';
import {cx, LiquidGlassProvider, Overlay, rectOf, useModal, usePresence, type Anchor, type LiquidGlassProviderProps} from './context';
import {Material} from './glass';
import {Icons} from './icons';
import {MenuPanel, type MenuEntry} from './menus';

export interface WindowProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  title?: ReactNode; subtitle?: ReactNode;
  /** Toolbar items after the title. */
  toolbar?: ReactNode; leading?: ReactNode; sidebar?: ReactNode; inspector?: ReactNode;
  active?: boolean; width?: number | string; height?: number | string;
  onClose?: () => void; onMinimize?: () => void; onZoom?: () => void;
}
/** One corner radius for every window, a sidebar that meets the edges, and a uniform toolbar. */
export function Window({title, subtitle, toolbar, leading, sidebar, inspector, active = true, width, height, onClose, onMinimize, onZoom, className, style, children, ...rest}: WindowProps) {
  const [scrolled, setScrolled] = useState(false);
  return (
    <div data-lg-layer="" {...rest} role={rest.role ?? 'group'} aria-label={typeof title === 'string' ? title : undefined} className={cx('lg-window', className)} data-inactive={!active || undefined} data-sidebar={sidebar ? '' : undefined} style={{...style, width, height}}>
      <div className="lg-traffic">
        <button type="button" aria-label="Close" onClick={onClose}><Icons.close strokeWidth={4} /></button>
        <button type="button" aria-label="Minimise" onClick={onMinimize}><Icons.minus strokeWidth={4} /></button>
        <button type="button" aria-label="Zoom" onClick={onZoom}><Icons.plus strokeWidth={4} /></button>
      </div>
      {sidebar}
      <div className="lg-window-main" data-scrolled={scrolled || undefined}>
        <header className="lg-titlebar">{leading}<div><b>{title}</b>{subtitle && <small>{subtitle}</small>}</div><span className="lg-spacer" />{toolbar}</header>
        <div className="lg-window-body" onScroll={(e) => { if (e.target === e.currentTarget) setScrolled(e.currentTarget.scrollTop > 2); }}>{children}</div>
      </div>
      {inspector}
    </div>
  );
}

export interface MenuBarProps {menus: {label: ReactNode; bold?: boolean; items: MenuEntry[]}[]; status?: ReactNode; /** Colour of the text, to suit the wallpaper. Follows light and dark mode by default. */ tone?: 'light' | 'dark'; className?: string}
/** Transparent menu bar. Once one menu is open, moving across the bar opens the others. */
export function MenuBar({menus, status, tone, className}: MenuBarProps) {
  const [open, setOpen] = useState(-1);
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const bar = useRef<HTMLDivElement>(null);
  const show = (i: number, el: Element) => { setAnchor(rectOf(el)); setOpen(i); };
  const near = (d: number) => { const i = (open + d + menus.length) % menus.length; show(i, bar.current!.querySelectorAll('[role=menuitem]')[i]); };
  return (
    <div className={cx('lg-menubar', className)} data-tone={tone} data-open={open >= 0 || undefined} onKeyDown={(e) => { if (open < 0) return; if (e.key === 'ArrowRight') near(1); if (e.key === 'ArrowLeft') near(-1); }}>
      <div ref={bar} role="menubar">
        {menus.map((m, i) => <button key={i} type="button" role="menuitem" aria-haspopup="menu" aria-expanded={open === i} data-bold={m.bold || undefined}
          onClick={(e) => (open === i ? setOpen(-1) : show(i, e.currentTarget))} onPointerEnter={(e) => { if (open >= 0 && open !== i) show(i, e.currentTarget); }}>{m.label}</button>)}
      </div>
      <div className="lg-menubar-status">{status}</div>
      {anchor && open >= 0 && <MenuPanel key={open} open items={menus[open].items} anchor={anchor} gap={3} onClose={() => setOpen(-1)} />}
    </div>
  );
}

export interface DockItem {name: string; icon: ReactNode; running?: boolean; onClick?: () => void}
export interface DockProps {items: (DockItem | '-')[]; size?: number; /** Largest icon size under the pointer. Set to `size` to turn magnification off. */ magnify?: number; className?: string}
export function Dock({items, size = 52, magnify = 84, className}: DockProps) {
  const ref = useRef<HTMLDivElement>(null);
  const sweep = (x: number | null) => {
    ref.current!.querySelectorAll<HTMLElement>('.lg-dock-item').forEach((el) => {
      const r = el.getBoundingClientRect();
      const d = x === null ? Infinity : Math.abs(x - (r.left + r.width / 2)), reach = size * 2.5;
      el.style.setProperty('--s', `${d < reach ? size + (magnify - size) * Math.cos((d / reach) * (Math.PI / 2)) ** 2 : size}px`);
    });
  };
  return (
    <div ref={ref} role="toolbar" aria-label="Dock" className={cx('lg-dock-bar', className)} data-hover={undefined} style={{'--base': `${size}px`} as CSSProperties}
      onPointerMove={(e) => { if (e.pointerType === 'mouse') { ref.current!.dataset.hover = ''; sweep(e.clientX); } }} onPointerLeave={() => { delete ref.current!.dataset.hover; sweep(null); }}>
      <Material radius={size * 0.46} className="lg-dock-material" />
      {items.map((it, i) => (it === '-' ? <i key={i} className="lg-dock-sep" /> : (
        <button key={i} type="button" className="lg-dock-item" aria-label={it.name} data-running={it.running || undefined} onClick={(e) => { const el = e.currentTarget; el.classList.remove('lg-bounce'); void el.offsetWidth; el.classList.add('lg-bounce'); it.onClick?.(); }}>
          <span className="lg-dock-name"><Material radius={9} variant="tinted" /><span>{it.name}</span></span><span className="lg-dock-icon">{it.icon}</span>
        </button>)))}
    </div>
  );
}

export interface SpotlightResult {id: string; title: string; subtitle?: string; icon?: ReactNode; onSelect?: () => void}
export interface SpotlightProps {open: boolean; onOpenChange: (o: boolean) => void; search: (query: string) => SpotlightResult[]; placeholder?: string}
export function Spotlight({open, onOpenChange, search, placeholder = 'Spotlight Search'}: SpotlightProps) {
  const {mounted, state} = usePresence(open, 190);
  const ref = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState(''), [at, setAt] = useState(0);
  useModal(ref, open && mounted, () => onOpenChange(false));
  useEffect(() => { if (open) { setQ(''); setAt(0); } }, [open]);
  if (!mounted) return null;
  const hits = q ? search(q) : [];
  const run = (r?: SpotlightResult) => { if (r) { onOpenChange(false); r.onSelect?.(); } };
  return (
    <Overlay>
      <div className="lg-scrim-clear" onPointerDown={() => onOpenChange(false)} />
      <div ref={ref} role="dialog" aria-label={placeholder} tabIndex={-1} className="lg-spotlight" data-state={state} onKeyDown={(e) => {
        if (e.key === 'ArrowDown') setAt(Math.min(hits.length - 1, at + 1)); else if (e.key === 'ArrowUp') setAt(Math.max(0, at - 1)); else if (e.key === 'Enter') run(hits[at]); else return;
        e.preventDefault();
      }}>
        <Material thick radius={28} />
        <label><Icons.search /><input data-autofocus aria-label={placeholder} placeholder={placeholder} value={q} onChange={(e) => { setQ(e.target.value); setAt(0); }} /></label>
        {hits.length > 0 && <div role="listbox">{hits.map((r, i) => <div key={r.id} role="option" aria-selected={i === at} onPointerEnter={() => setAt(i)} onClick={() => run(r)}><span className="lg-icon">{r.icon}</span><span className="lg-ellipsis">{r.title}</span>{r.subtitle && <small>{r.subtitle}</small>}</div>)}</div>}
      </div>
    </Overlay>
  );
}

export interface PathControlProps {items: {label: ReactNode; icon?: ReactNode; onSelect?: () => void}[]; className?: string}
export const PathControl = ({items, className}: PathControlProps) => (
  <nav aria-label="Path" className={cx('lg-path', className)}>{items.map((p, i) => <span key={i}>{i > 0 && <Icons.chevronRight strokeWidth={3} />}<button type="button" aria-current={i === items.length - 1 ? 'location' : undefined} onClick={p.onSelect}>{p.icon && <span className="lg-icon">{p.icon}</span>}{p.label}</button></span>)}</nav>
);

export interface DesktopProps extends LiquidGlassProviderProps {menuBar?: ReactNode; dock?: ReactNode; wallpaper?: string}
/** A macOS screen that keeps its windows, menus and dialogs inside itself. */
export const Desktop = ({menuBar, dock, wallpaper, children, className, style, ...p}: DesktopProps) => (
  <LiquidGlassProvider {...p} platform="macos" contained className={cx('lg-desktop', className)} style={{background: wallpaper, ...style}}>{menuBar}{children}{dock}</LiquidGlassProvider>
);
