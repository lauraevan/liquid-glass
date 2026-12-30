import {NEUTRAL} from '../core';
import {Children, useEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type ReactNode} from 'react';
import {cx, useControlled, useIsoLayoutEffect} from './context';
import {SearchField, type SearchFieldProps} from './fields';
import {Glass, Material} from './glass';
import {ButtonGroup, ToolbarButton} from './buttons';
import {Icons} from './icons';
import {useLensTrack} from './lens';

export interface ScrollViewProps extends HTMLAttributes<HTMLDivElement> {
  /** Bars that float over the content. */
  header?: ReactNode; footer?: ReactNode;
  /** iOS 27 defaults to `hard`: a uniform bar with a hairline. `soft` is the gradient fade of iOS 26. */
  edge?: 'hard' | 'soft' | 'none';
  /** `soft` fades the content out behind the footer, down to the bottom edge. */
  footEdge?: 'soft' | 'none';
  /** Called with `down` or `up` as the reader changes direction, e.g. to minimise a tab bar. */
  onDirectionChange?: (d: 'down' | 'up') => void;
}
export function ScrollView({header, footer, edge = 'hard', footEdge = 'none', onDirectionChange, className, children, ...rest}: ScrollViewProps) {
  const root = useRef<HTMLDivElement>(null), head = useRef<HTMLDivElement>(null), foot = useRef<HTMLDivElement>(null);
  const last = useRef({y: 0, d: 'up' as 'up' | 'down'});
  useIsoLayoutEffect(() => {
    const el = root.current!;
    const ro = new ResizeObserver(() => {
      el.style.setProperty('--lg-head', `${head.current?.offsetHeight ?? 0}px`);
      el.style.setProperty('--lg-foot', `${foot.current?.offsetHeight ?? 0}px`);
    });
    if (head.current) ro.observe(head.current);
    if (foot.current) ro.observe(foot.current);
    return () => ro.disconnect();
  }, [!!header, !!footer]);
  return (
    <div ref={root} className={cx('lg-scroll', className)} data-edge={edge}>
      <div {...rest} className="lg-scroll-content" onScroll={(e) => {
        rest.onScroll?.(e);
        if (e.target !== e.currentTarget) return;
        const el = e.currentTarget, y = el.scrollTop;
        root.current!.toggleAttribute('data-scrolled', y > 2);
        // The large title hands over to the inline one once it has slid under the bar.
        const big = el.querySelector<HTMLElement>('.lg-large-title');
        root.current!.toggleAttribute('data-collapsed', !!big && y > big.offsetTop + big.offsetHeight - (head.current?.offsetHeight ?? 0));
        const d = y > last.current.y ? 'down' : 'up';
        if (Math.abs(y - last.current.y) > 6) {
          if (d !== last.current.d && y > 0 && y < el.scrollHeight - el.clientHeight) { last.current.d = d; onDirectionChange?.(d); }
          last.current.y = y;
        }
      }}>{children}</div>
      {header && <>{edge !== 'none' && <div aria-hidden className="lg-scroll-edge"><Material flat radius={0} optics={edge === 'hard' ? {frost: 20, diffusion: 0, light: NEUTRAL, dark: NEUTRAL, wash: 0.72} : {frost: 6, diffusion: 0, light: NEUTRAL, dark: NEUTRAL, wash: 0.5}} /></div>}<div ref={head} className="lg-scroll-head">{header}</div></>}
      {footer && <>{footEdge === 'soft' && <div aria-hidden className="lg-scroll-fade" />}<div ref={foot} className="lg-scroll-foot">{footer}</div></>}
    </div>
  );
}

export const LargeTitle = ({className, ...p}: HTMLAttributes<HTMLHeadingElement>) => <h1 {...p} className={cx('lg-large-title', className)} />;

export interface NavigationBarProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title?: ReactNode; subtitle?: ReactNode;
  /** `large` hides the inline title until a `LargeTitle` in the same ScrollView scrolls away. */
  display?: 'inline' | 'large';
  onBack?: () => void; backLabel?: ReactNode;
  /** Wrap related items in `ButtonGroup`; each group is one piece of glass. */
  leading?: ReactNode; trailing?: ReactNode;
}
export function NavigationBar({title, subtitle, display = 'inline', onBack, backLabel, leading, trailing, className, ...rest}: NavigationBarProps) {
  return (
    <header {...rest} className={cx('lg-navbar', className)} data-display={display}>
      <div>{onBack && <ButtonGroup><ToolbarButton aria-label="Back" icon={<Icons.chevronLeft />} onClick={onBack}>{backLabel}</ToolbarButton></ButtonGroup>}{leading}</div>
      <div className="lg-navbar-title"><b>{title}</b>{subtitle && <small>{subtitle}</small>}</div>
      <div>{trailing}</div>
    </header>
  );
}

export interface ToolbarProps extends HTMLAttributes<HTMLDivElement> {}
/** A row of groups. Put `<Toolbar.Spacer />` between them to split the glass. */
export function Toolbar({className, children, ...rest}: ToolbarProps) {
  return <div {...rest} role="toolbar" className={cx('lg-toolbar', className)}>{children}</div>;
}
Toolbar.Spacer = () => <span className="lg-spacer" />;

export interface AddressBarProps extends HTMLAttributes<HTMLDivElement> {
  address: ReactNode;
  /** Pressing the address, to type another. */
  onAddress?: () => void;
  onBack?: () => void; onPageMenu?: () => void; onReload?: () => void; onTabs?: () => void;
  /** 0 to 1 while a page loads. The reload button stops it then. */
  progress?: number; onStop?: () => void;
}
/** The bottom bar of a browser: back, the address and the tabs, each on its own glass. Leaving out a handler leaves out its button. */
export function AddressBar({address, onAddress, onBack, onPageMenu, onReload, onTabs, progress, onStop, className, ...rest}: AddressBarProps) {
  const loading = progress !== undefined && progress < 1;
  return (
    <div {...rest} role="toolbar" className={cx('lg-address-bar', className)}>
      {onBack && <Glass as="button" interactive className="lg-address-side" aria-label="Back" onClick={onBack}><Icons.chevronLeft /></Glass>}
      <Glass className="lg-address" interactive>
        {onPageMenu && <button type="button" aria-label="Page menu" onClick={onPageMenu}><Icons.pageMenu /></button>}
        {onAddress ? <button type="button" className="lg-address-text" onClick={onAddress}>{address}</button> : <span className="lg-address-text">{address}</span>}
        {onReload && <button type="button" aria-label={loading ? 'Stop' : 'Reload'} onClick={loading ? onStop : onReload}>{loading ? <Icons.close /> : <Icons.reload />}</button>}
        {progress !== undefined && <span className="lg-address-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} data-done={!loading || undefined}><i style={{width: `${progress * 100}%`}} /></span>}
      </Glass>
      {onTabs && <Glass as="button" interactive className="lg-address-side" aria-label="Tabs" onClick={onTabs}><Icons.tabs /></Glass>}
    </div>
  );
}

export interface TabItem<T extends string = string> {
  value: T; label: string; icon: ReactNode; selectedIcon?: ReactNode; badge?: ReactNode;
  /** Pulls one tab out into its own piece of glass at the trailing end. Search usually has this role. */
  prominent?: boolean;
}
export interface TabBarProps<T extends string = string> extends Omit<HTMLAttributes<HTMLElement>, 'onChange' | 'defaultValue'> {
  items: TabItem<T>[]; value?: T; defaultValue?: T; onChange?: (v: T) => void;
  /** `bottom` is the iPhone's. `compact` is the lower one of landscape, with labels beside the icons. `top` is the iPad's, with labels only. */
  layout?: 'bottom' | 'compact' | 'top';
  /** What a tab shows. */
  show?: 'both' | 'icons' | 'labels';
  /** Spread the tabs over the whole width. */
  fill?: boolean;
  /** Clear glass, for bars over photos and video. */
  clear?: boolean;
  /** Colour of the selected tab. The accent colour by default. */
  tint?: string;
  /** Colour behind the prominent tab, for the one action that matters most. */
  prominentTint?: string;
  /** Collapse to the current tab, as when scrolling down. */
  minimized?: boolean; onExpand?: () => void;
  /** Sits above the bar, or inline with it once minimised (now playing, for example). */
  accessory?: ReactNode;
  /** Turns the prominent tab into a search field while it is selected. The other tabs shrink to the last one used, which leads back. */
  search?: Pick<SearchFieldProps, 'value' | 'defaultValue' | 'onChange' | 'onSearch' | 'onDictate' | 'placeholder'>;
  /** Shows a button in front of the tabs that swaps the bar for a sidebar. */
  onSidebar?: () => void;
}
const TabFace = ({item: t, on, show = 'both'}: {item: TabItem; on: boolean; show?: TabBarProps['show']}) => {
  const badge = t.badge !== undefined && <span className="lg-badge">{t.badge}</span>;
  return <>{show !== 'labels' && <span className="lg-icon">{on ? t.selectedIcon ?? t.icon : t.icon}{badge}</span>}{show !== 'icons' && <span>{t.label}</span>}{show === 'labels' && badge}</>;
};
/** The selected tab is a lens that can be picked up and slid between tabs. */
export function TabBar<T extends string = string>({items, value, defaultValue, onChange, layout = 'bottom', show = layout === 'top' ? 'labels' : 'both', fill, clear, tint, prominentTint, minimized, onExpand, accessory, search, onSidebar, className, style, ...rest}: TabBarProps<T>) {
  const main = items.filter((i) => !i.prominent), extra = items.find((i) => i.prominent);
  const [v, set] = useControlled(value, defaultValue ?? items[0]?.value, onChange);
  const found = main.findIndex((i) => i.value === v);
  const [kept, setKept] = useState(Math.max(0, found));
  useEffect(() => { if (found >= 0) setKept(found); }, [found]);
  const index = found >= 0 ? found : kept;
  const track = useRef<HTMLDivElement>(null), bar = useRef<HTMLElement>(null);
  const lens = useLensTrack(track, index, (i) => set(main[i].value), `${main.length}${layout}${show}${fill}`, found < 0);
  const current = main[index];
  const searching = !!search && !!extra && v === extra.value, small = minimized || searching;
  const glass = clear ? 'clear' : 'regular';
  useEffect(() => { if (searching) bar.current?.querySelector('input')?.focus({preventScroll: true}); }, [searching]);
  return (
    <nav {...rest} ref={bar} className={cx('lg-tabbar', className)} data-layout={layout} data-show={show} data-fill={fill || undefined} data-minimized={(minimized && !searching) || undefined} data-searching={searching || undefined}
      style={{...style, ...(tint && {'--lg-accent': tint})} as CSSProperties}>
      {accessory && <Glass variant={glass} className="lg-tab-accessory">{accessory}</Glass>}
      {onSidebar && <Glass as="button" interactive variant={glass} className="lg-tab-side" aria-label="Show sidebar" onClick={onSidebar}><span className="lg-icon"><Icons.sidebar /></span></Glass>}
      <Glass variant={glass} className="lg-tabs" data-held={lens.held || undefined} data-glow={lens.held || undefined}>
        <div ref={track} role="tablist" className="lg-tabs-track" inert={small} data-none={found < 0 || undefined} {...lens.handlers}>
          <span className="lg-pill"><Material variant="pill" /></span>
          {main.map((t, i) => {
            const on = lens.active === i && (found >= 0 || lens.held);
            return (
              <button key={t.value} type="button" role="tab" data-lens-item data-lg-layer aria-label={show === 'icons' ? t.label : undefined} aria-selected={found === i} tabIndex={i === index ? 0 : -1} data-active={on || undefined}
                onClick={lens.click(i)}>
                <TabFace item={t} on={on} show={show} />
              </button>
            );
          })}
          <span className="lg-tint" data-lg-layer aria-hidden><span>{main.map((t) => <span key={t.value} className="lg-tab-copy"><TabFace item={t} on show={show} /></span>)}</span></span>
          <span className="lg-lens"><Material variant="track-lens" /></span>
        </div>
        <button type="button" className="lg-tab-mini" aria-label={searching ? `Back to ${current?.label}` : `Show tabs, ${current?.label}`} inert={!small} onClick={searching ? () => set(current.value) : onExpand}><span className="lg-icon">{current?.selectedIcon ?? current?.icon}</span></button>
      </Glass>
      {extra && (searching
        ? <SearchField {...search} className="lg-tab-search" onKeyDown={(e) => { if (e.key === 'Escape' && !e.currentTarget.value) set(current.value); }} />
        : <Glass as="button" interactive variant={glass} tint={prominentTint} className="lg-tab-prominent" aria-label={extra.label} aria-pressed={v === extra.value} onClick={() => set(extra.value)}><span className="lg-icon">{extra.icon}{extra.badge !== undefined && <span className="lg-badge">{extra.badge}</span>}</span></Glass>)}
    </nav>
  );
}

export interface SidebarItem {value: string; label: ReactNode; icon?: ReactNode; /** Icon colour. */ color?: string; badge?: ReactNode; items?: SidebarItem[]}
export interface SidebarSection {title?: ReactNode; items: SidebarItem[]}
export interface SidebarProps extends Omit<HTMLAttributes<HTMLElement>, 'onChange' | 'defaultValue'> {
  sections: SidebarSection[]; value?: string; defaultValue?: string; onChange?: (v: string) => void;
  header?: ReactNode; footer?: ReactNode; open?: boolean; width?: number;
}
/** Runs edge to edge with coloured icons, as sidebars do again in the 27 releases. */
export function Sidebar({sections, value, defaultValue, onChange, header, footer, open = true, width, className, style, ...rest}: SidebarProps) {
  const [v, set] = useControlled(value, defaultValue ?? sections[0]?.items[0]?.value, onChange);
  return (
    <nav {...rest} className={cx('lg-sidebar', className)} data-open={open || undefined} inert={!open} style={{...style, ...(width && {'--lg-w': `${width}px`})} as CSSProperties}>
      <Material radius={0} flat optics={{frost: 30}} className="lg-sidebar-material" />
      <div className="lg-sidebar-inner">
        {header}
        <div className="lg-sidebar-scroll">
          {sections.map((s, i) => <SidebarGroup key={i} section={s} value={v} onPick={set} />)}
        </div>
        {footer && <div className="lg-sidebar-footer">{footer}</div>}
      </div>
    </nav>
  );
}
function SidebarGroup({section, value, onPick}: {section: SidebarSection; value: string; onPick: (v: string) => void}) {
  const [open, setOpen] = useState(true);
  return (
    <section>
      {section.title && <button type="button" className="lg-sidebar-heading" aria-expanded={open} onClick={() => setOpen(!open)}>{section.title}<Icons.chevronRight strokeWidth={3} /></button>}
      {open && section.items.map((it) => <SidebarRow key={it.value} item={it} value={value} onPick={onPick} depth={0} />)}
    </section>
  );
}
function SidebarRow({item, value, onPick, depth}: {item: SidebarItem; value: string; onPick: (v: string) => void; depth: number}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="lg-sidebar-row" data-selected={value === item.value || undefined} style={{'--lg-depth': depth} as CSSProperties}>
        {item.items && <button type="button" className="lg-twist" aria-label="Toggle" aria-expanded={open} onClick={() => setOpen(!open)}><Icons.chevronRight strokeWidth={3} /></button>}
        <button type="button" aria-current={value === item.value ? 'page' : undefined} onClick={() => onPick(item.value)}>
          {item.icon && <span className="lg-icon" style={{color: item.color}}>{item.icon}</span>}
          <span className="lg-ellipsis">{item.label}</span>{item.badge !== undefined && <span className="lg-count">{item.badge}</span>}
        </button>
      </div>
      {open && item.items?.map((c) => <SidebarRow key={c.value} item={c} value={value} onPick={onPick} depth={depth + 1} />)}
    </>
  );
}

export interface SplitViewProps extends HTMLAttributes<HTMLDivElement> {sidebar: ReactNode; inspector?: ReactNode}
export const SplitView = ({sidebar, inspector, className, children, ...rest}: SplitViewProps) => (
  <div {...rest} className={cx('lg-split', className)}>{sidebar}<main>{children}</main>{inspector}</div>
);

export interface PageControlProps {count: number; index: number; onChange?: (i: number) => void; /** Show the dots on a platter of glass. */ glass?: boolean; className?: string}
export function PageControl({count, index, onChange, glass, className}: PageControlProps) {
  const dots = Array.from({length: count}, (_, i) => <button key={i} type="button" role="tab" aria-label={`Page ${i + 1}`} aria-selected={i === index} onClick={() => onChange?.(i)} />);
  const p = {role: 'tablist', className: cx('lg-pages', className)};
  return glass ? <Glass {...p}>{dots}</Glass> : <div {...p}>{dots}</div>;
}

export interface PageViewProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {index?: number; onChange?: (i: number) => void}
/** Swipeable pages with their page control. */
export function PageView({index, onChange, className, children, ...rest}: PageViewProps) {
  const [i, set] = useControlled(index, 0, onChange);
  const ref = useRef<HTMLDivElement>(null), n = Children.count(children);
  const go = (k: number) => ref.current!.scrollTo({left: k * ref.current!.clientWidth, behavior: 'smooth'});
  useEffect(() => {
    const el = ref.current!;
    if (index !== undefined && Math.round(el.scrollLeft / el.clientWidth) !== index) el.scrollTo({left: index * el.clientWidth, behavior: 'smooth'});
  }, [index]);
  return (
    <div {...rest} className={cx('lg-pageview', className)}>
      <div ref={ref} onScroll={(e) => { const el = e.currentTarget, k = Math.round(el.scrollLeft / el.clientWidth); if (k !== i) set(k); }}>{Children.map(children, (c) => <section>{c}</section>)}</div>
      <PageControl glass count={n} index={i} onChange={go} />
    </div>
  );
}
