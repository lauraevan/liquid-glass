import {useId, useRef, useState, type HTMLAttributes, type PointerEvent, type ReactNode} from 'react';
import {Spring} from '../core';
import {cx, useControlled} from './context';
import {Icons} from './icons';

export interface ListProps extends HTMLAttributes<HTMLDivElement> {variant?: 'inset' | 'plain'}
export const List = ({variant = 'inset', className, ...rest}: ListProps) => <div {...rest} className={cx('lg-list', className)} data-variant={variant} />;

export interface ListSectionProps extends HTMLAttributes<HTMLElement> {header?: ReactNode; footer?: ReactNode}
export function ListSection({header, footer, className, children, ...rest}: ListSectionProps) {
  return (
    <section {...rest} className={cx('lg-section', className)}>
      {header && <h3 className="lg-section-header">{header}</h3>}
      <div className="lg-list-body">{children}</div>
      {footer && <p className="lg-section-footer">{footer}</p>}
    </section>
  );
}

export interface SwipeAction {label: string; icon?: ReactNode; color?: string; destructive?: boolean; onSelect?: () => void}
export interface ListRowProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title?: ReactNode; subtitle?: ReactNode;
  icon?: ReactNode; /** Puts the icon on a coloured tile, as in Settings. */ iconColor?: string;
  value?: ReactNode; accessory?: ReactNode;
  /** `disclosure` is implied by `onSelect`. */
  indicator?: 'disclosure' | 'check' | 'none';
  onSelect?: () => void; swipeActions?: SwipeAction[]; disabled?: boolean;
}
export function ListRow({title, subtitle, icon, iconColor, value, accessory, indicator, onSelect, swipeActions, disabled, className, children, ...rest}: ListRowProps) {
  const mark = indicator ?? (onSelect ? 'disclosure' : 'none');
  const inner = (
    <>
      {icon && <span className="lg-row-icon" data-tile={iconColor ? '' : undefined} style={{background: iconColor}}>{icon}</span>}
      <span className="lg-row-main">{title}{subtitle && <small>{subtitle}</small>}{children}</span>
      {value !== undefined && <span className="lg-row-value">{value}</span>}
      {accessory}
      {mark === 'disclosure' && <span className="lg-row-chevron"><Icons.chevronRight strokeWidth={3} /></span>}
      {mark === 'check' && <span className="lg-row-check"><Icons.check strokeWidth={2.6} /></span>}
    </>
  );
  const p = {...rest, className: cx('lg-row', className), 'data-tall': subtitle ? '' : undefined, 'data-has-icon': icon ? '' : undefined};
  const row = onSelect ? <button {...p} type="button" disabled={disabled} onClick={onSelect}>{inner}</button> : <div {...p}>{inner}</div>;
  return swipeActions ? <SwipeActions actions={swipeActions}>{row}</SwipeActions> : row;
}

/** Swipe leading to reveal round actions; a full swipe fires the last one. Works on any view. */
export function SwipeActions({actions, children}: {actions: SwipeAction[]; children: ReactNode}) {
  const root = useRef<HTMLDivElement>(null);
  const spring = useRef<Spring | null>(null);
  const drag = useRef<{x: number; from: number; on: boolean} | null>(null);
  const block = useRef(false);
  const width = actions.length * 60 + 12;
  const s = () => (spring.current ??= new Spring(0, (v) => {
    root.current?.style.setProperty('--lg-swipe', `${v}px`);
    root.current?.style.setProperty('--lg-reveal', String(Math.min(1, -v / width)));
  }, 0.35, 0.82));
  const end = (e: PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.on) return;
    block.current = true;
    setTimeout(() => { block.current = false; }, 0);
    const v = s().value;
    if (v < -root.current!.offsetWidth * 0.6) { actions[actions.length - 1].onSelect?.(); s().to(0); }
    else s().to(v < -width / 2 ? -width : 0);
    e.preventDefault();
  };
  return (
    <div ref={root} className="lg-swipe" onClickCapture={(e) => { if (block.current) { e.stopPropagation(); e.preventDefault(); } }}
      onPointerDown={(e) => { if (!e.button && !(e.target as Element).closest('.lg-swipe-actions')) drag.current = {x: e.clientX, from: s().value, on: false}; }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        const dx = e.clientX - d.x;
        if (!d.on && Math.abs(dx) > 8) { d.on = true; e.currentTarget.setPointerCapture(e.pointerId); }
        if (d.on) s().jump(Math.min(0, d.from + dx));
      }}
      onPointerUp={end} onPointerCancel={end}>
      <div className="lg-swipe-content">{children}</div>
      <div className="lg-swipe-actions">{actions.map((a) => (
        <button key={a.label} type="button" aria-label={a.label} style={{background: a.color ?? (a.destructive ? 'var(--lg-red)' : 'var(--lg-gray)')}} onFocus={() => s().to(-width)} onClick={() => { a.onSelect?.(); s().to(0); }}>{a.icon ?? a.label}</button>
      ))}</div>
    </div>
  );
}

export interface DisclosureGroupProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {title: ReactNode; open?: boolean; defaultOpen?: boolean; onOpenChange?: (o: boolean) => void}
export function DisclosureGroup({title, open, defaultOpen = false, onOpenChange, className, children, ...rest}: DisclosureGroupProps) {
  const [on, set] = useControlled(open, defaultOpen, onOpenChange);
  const id = useId();
  return (
    <div {...rest} className={cx('lg-disclosure', className)} data-open={on || undefined}>
      <button type="button" className="lg-row" aria-expanded={on} aria-controls={id} onClick={() => set(!on)}><span className="lg-row-main">{title}</span><span className="lg-twist-icon"><Icons.chevronRight strokeWidth={3} /></span></button>
      <div id={id} className="lg-disclosure-body" inert={!on}><div>{children}</div></div>
    </div>
  );
}

export interface GroupBoxProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {title?: ReactNode}
export const GroupBox = ({title, className, children, ...rest}: GroupBoxProps) => <div {...rest} className={cx('lg-groupbox', className)}>{title && <h3>{title}</h3>}{children}</div>;

export interface TreeNode {id: string; label: ReactNode; icon?: ReactNode; children?: TreeNode[]}
export interface OutlineViewProps {nodes: TreeNode[]; selected?: string; defaultSelected?: string; onSelect?: (id: string) => void; defaultExpanded?: string[]; className?: string; 'aria-label'?: string}
export function OutlineView({nodes, selected, defaultSelected = '', onSelect, defaultExpanded = [], className, ...rest}: OutlineViewProps) {
  const [sel, set] = useControlled(selected, defaultSelected, onSelect);
  const [open, setOpen] = useState(() => new Set(defaultExpanded));
  const flip = (id: string, on = !open.has(id)) => { const n = new Set(open); if (on) n.add(id); else n.delete(id); setOpen(n); };
  const flat: {n: TreeNode; d: number}[] = [];
  const walk = (l: TreeNode[], d: number) => l.forEach((n) => { flat.push({n, d}); if (n.children && open.has(n.id)) walk(n.children, d + 1); });
  walk(nodes, 0);
  return (
    <div {...rest} role="tree" tabIndex={0} className={cx('lg-outline', className)} onKeyDown={(e) => {
      const i = flat.findIndex((f) => f.n.id === sel), c = flat[i]?.n;
      if (e.key === 'ArrowDown') set(flat[Math.min(flat.length - 1, i + 1)].n.id);
      else if (e.key === 'ArrowUp') set(flat[Math.max(0, i - 1)].n.id);
      else if (e.key === 'ArrowRight' && c?.children) flip(c.id, true);
      else if (e.key === 'ArrowLeft' && c?.children) flip(c.id, false);
      else return;
      e.preventDefault();
    }}>
      {flat.map(({n, d}) => (
        <div key={n.id} role="treeitem" aria-level={d + 1} aria-selected={sel === n.id} aria-expanded={n.children ? open.has(n.id) : undefined} style={{paddingLeft: 6 + d * 16}} onClick={() => set(n.id)}>
          <span className="lg-twist" aria-hidden onClick={(e) => { e.stopPropagation(); if (n.children) flip(n.id); }}>{n.children && <Icons.chevronRight strokeWidth={3} />}</span>
          {n.icon && <span className="lg-icon">{n.icon}</span>}{n.label}
        </div>
      ))}
    </div>
  );
}

export interface TableColumn<R> {key: keyof R & string; title: ReactNode; width?: number | string; align?: 'left' | 'right' | 'center'; render?: (row: R) => ReactNode; sortable?: boolean}
export interface TableProps<R> {columns: TableColumn<R>[]; rows: R[]; rowKey: (r: R) => string; selected?: string; onSelect?: (key: string) => void; className?: string}
export function Table<R>({columns, rows, rowKey, selected, onSelect, className}: TableProps<R>) {
  const [sel, set] = useControlled(selected, '', onSelect);
  const [sort, setSort] = useState<{key: string; dir: 1 | -1} | null>(null);
  const sorted = sort ? [...rows].sort((a, b) => {
    const x = a[sort.key as keyof R], y = b[sort.key as keyof R];
    return sort.dir * (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), undefined, {numeric: true}));
  }) : rows;
  return (
    <table className={cx('lg-table', className)}>
      <thead><tr>{columns.map((c) => (
        <th key={c.key} style={{width: c.width, textAlign: c.align}} aria-sort={sort?.key === c.key ? (sort.dir > 0 ? 'ascending' : 'descending') : undefined}>
          {c.sortable === false ? c.title : <button type="button" onClick={() => setSort({key: c.key, dir: sort?.key === c.key && sort.dir > 0 ? -1 : 1})}>{c.title}<Icons.chevronDown strokeWidth={3} /></button>}
        </th>))}</tr></thead>
      <tbody>{sorted.map((r) => { const k = rowKey(r); return (
        <tr key={k} tabIndex={0} aria-selected={k === sel} onClick={() => set(k)} onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); set(k); }
          const to = e.key === 'ArrowDown' ? e.currentTarget.nextElementSibling : e.key === 'ArrowUp' ? e.currentTarget.previousElementSibling : null;
          if (to) { e.preventDefault(); (to as HTMLElement).focus(); (to as HTMLElement).click(); }
        }}>{columns.map((c) => <td key={c.key} style={{textAlign: c.align}}>{c.render ? c.render(r) : String(r[c.key])}</td>)}</tr>); })}</tbody>
    </table>
  );
}
