import {useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode} from 'react';
import {cx, useControlled} from './context';
import {SegmentedControl, Slider} from './controls';
import {Popover} from './menus';
import {Icons} from './icons';

const ROW = 32;
export interface WheelProps<T extends string | number = string> {options: {value: T; label: ReactNode}[]; value?: T; defaultValue?: T; onChange?: (v: T) => void; 'aria-label'?: string; width?: number | string}
/** One column of a picker drum. */
export function Wheel<T extends string | number = string>({options, value, defaultValue, onChange, width, ...rest}: WheelProps<T>) {
  const [v, set] = useControlled(value, defaultValue ?? options[0].value, onChange);
  const ref = useRef<HTMLDivElement>(null), timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const index = Math.max(0, options.findIndex((o) => o.value === v));
  const paint = () => {
    const el = ref.current!, at = el.scrollTop / ROW;
    for (let i = 0; i < el.children.length; i++) {
      const c = el.children[i].firstElementChild as HTMLElement, d = i - at, a = Math.max(-90, Math.min(90, d * 19));
      const r = (a * Math.PI) / 180, R = ROW / ((19 * Math.PI) / 180);
      c.style.transform = `translateY(${(Math.sin(r) * R - d * ROW).toFixed(2)}px) scaleY(${Math.cos(r).toFixed(3)})`;
      c.style.opacity = String(Math.abs(d) < 0.5 ? 1 : Math.max(0, 0.55 * Math.cos(r)));
    }
  };
  useEffect(() => { const el = ref.current!; if (Math.round(el.scrollTop / ROW) !== index) el.scrollTop = index * ROW; paint(); }, [index, options.length]);
  useEffect(() => () => clearTimeout(timer.current), []);
  const go = (i: number) => ref.current!.scrollTo({top: Math.max(0, Math.min(options.length - 1, i)) * ROW, behavior: 'smooth'});
  return (
    <div {...rest} ref={ref} role="listbox" tabIndex={0} className="lg-wheel" style={{width}} onScroll={() => {
      paint();
      clearTimeout(timer.current);
      timer.current = setTimeout(() => { const o = options[Math.round((ref.current?.scrollTop ?? 0) / ROW)]; if (o && o.value !== v) set(o.value); }, 90);
    }} onKeyDown={(e) => { const d = {ArrowDown: 1, ArrowUp: -1}[e.key]; if (d) { e.preventDefault(); go(index + d); } }}>
      {options.map((o, i) => <div key={o.value} role="option" aria-selected={i === index} onClick={() => go(i)}><span>{o.label}</span></div>)}
    </div>
  );
}
/** Joins wheels on one selection band. */
export const WheelPicker = ({children, className}: {children: ReactNode; className?: string}) => <div className={cx('lg-wheels', className)}><i />{children}</div>;

const pad = (n: number) => String(n).padStart(2, '0');
export interface TimePickerProps {value?: string; defaultValue?: string; /** 24-hour `HH:MM`. */ onChange?: (v: string) => void; minuteStep?: number; hour12?: boolean}
export function TimePicker({value, defaultValue = '09:41', onChange, minuteStep = 1, hour12 = true}: TimePickerProps) {
  const [v, set] = useControlled(value, defaultValue, onChange);
  const [h, m] = v.split(':').map(Number), pm = h >= 12;
  const range = (n: number, f: (i: number) => {value: number; label: string}) => Array.from({length: n}, (_, i) => f(i));
  return (
    <WheelPicker>
      {hour12
        ? <Wheel aria-label="Hour" width={64} value={h % 12} onChange={(x) => set(`${pad(x + (pm ? 12 : 0))}:${pad(m)}`)} options={range(12, (i) => ({value: i, label: String(i || 12)}))} />
        : <Wheel aria-label="Hour" width={64} value={h} onChange={(x) => set(`${pad(x)}:${pad(m)}`)} options={range(24, (i) => ({value: i, label: pad(i)}))} />}
      <Wheel aria-label="Minute" width={64} value={m} onChange={(x) => set(`${pad(h)}:${pad(x)}`)} options={range(Math.ceil(60 / minuteStep), (i) => ({value: i * minuteStep, label: pad(i * minuteStep)}))} />
      {hour12 && <Wheel aria-label="AM or PM" width={64} value={pm ? 'PM' : 'AM'} onChange={(x) => set(`${pad((h % 12) + (x === 'PM' ? 12 : 0))}:${pad(m)}`)} options={[{value: 'AM', label: 'AM'}, {value: 'PM', label: 'PM'}]} />}
    </WheelPicker>
  );
}

export interface CalendarProps {value?: Date; defaultValue?: Date; onChange?: (d: Date) => void; min?: Date; max?: Date; locale?: string; weekStart?: 0 | 1; className?: string}
/** The inline date picker. Tapping the month switches to wheels. */
export function Calendar({value, defaultValue, onChange, min, max, locale, weekStart = 0, className}: CalendarProps) {
  const [today] = useState(() => new Date());
  const [v, set] = useControlled(value, defaultValue ?? today, onChange);
  const [view, setView] = useState(() => new Date(v.getFullYear(), v.getMonth(), 1));
  const [wheels, setWheels] = useState(false);
  const grid = useRef<HTMLDivElement>(null);
  const y = view.getFullYear(), m = view.getMonth();
  const lead = (view.getDay() - weekStart + 7) % 7, days = new Date(y, m + 1, 0).getDate();
  const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const allowed = (d: Date) => (!min || day(d) >= day(min)) && (!max || day(d) <= day(max));
  const name = (d: Date, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, o).format(d);
  const move = (n: number) => setView(new Date(y, m + n, 1));
  const onKeyDown = (e: KeyboardEvent) => {
    const step = {ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7}[e.key];
    if (!step) return;
    e.preventDefault();
    const n = new Date(v.getFullYear(), v.getMonth(), v.getDate() + step, v.getHours(), v.getMinutes());
    if (!allowed(n)) return;
    set(n); setView(new Date(n.getFullYear(), n.getMonth(), 1));
    requestAnimationFrame(() => grid.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus());
  };
  return (
    <div className={cx('lg-calendar', className)}>
      <header>
        <button type="button" aria-expanded={wheels} onClick={() => setWheels(!wheels)}>{name(view, {month: 'long', year: 'numeric'})}<Icons.chevronRight strokeWidth={3} /></button>
        {!wheels && <span><button type="button" aria-label="Previous month" onClick={() => move(-1)}><Icons.chevronLeft strokeWidth={2.6} /></button><button type="button" aria-label="Next month" onClick={() => move(1)}><Icons.chevronRight strokeWidth={2.6} /></button></span>}
      </header>
      {wheels ? (
        <WheelPicker>
          <Wheel aria-label="Month" width={150} value={m} onChange={(x) => setView(new Date(y, x, 1))} options={Array.from({length: 12}, (_, i) => ({value: i, label: name(new Date(2024, i, 1), {month: 'long'})}))} />
          <Wheel aria-label="Year" width={90} value={y} onChange={(x) => setView(new Date(x, m, 1))} options={Array.from({length: 201}, (_, i) => ({value: today.getFullYear() - 100 + i, label: String(today.getFullYear() - 100 + i)}))} />
        </WheelPicker>
      ) : (
        <div ref={grid} role="grid" className="lg-calendar-grid" onKeyDown={onKeyDown}>
          {Array.from({length: 7}, (_, i) => <span key={i} className="lg-weekday">{name(new Date(2024, 8, 1 + weekStart + i), {weekday: 'short'})}</span>)}
          {Array.from({length: days}, (_, i) => {
            const d = new Date(y, m, i + 1, v.getHours(), v.getMinutes()), on = same(d, v);
            return <button key={i} type="button" aria-selected={on} aria-label={name(d, {dateStyle: 'full'})} tabIndex={on || (i === 0 && (v.getMonth() !== m || v.getFullYear() !== y)) ? 0 : -1} data-today={same(d, today) || undefined} disabled={!allowed(d)} style={i ? undefined : {gridColumnStart: lead + 1}} onClick={() => set(d)}>{i + 1}</button>;
          })}
        </div>
      )}
    </div>
  );
}

export interface DatePickerProps extends CalendarProps {/** Which parts can be edited. */ components?: 'date' | 'time' | 'both'}
/** The compact picker: capsules that open a calendar or a time drum. */
export function DatePicker({components = 'both', ...p}: DatePickerProps) {
  const [v, set] = useControlled(p.value, p.defaultValue ?? new Date(), p.onChange);
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(p.locale, o).format(v);
  return (
    <span className="lg-datepicker">
      {components !== 'time' && <Popover label="Date" trigger={<button type="button" className="lg-chip">{f({dateStyle: 'medium'})}</button>}><Calendar {...p} value={v} defaultValue={undefined} onChange={set} /></Popover>}
      {components !== 'date' && <Popover label="Time" trigger={<button type="button" className="lg-chip">{f({timeStyle: 'short'})}</button>}>
        <TimePicker value={`${pad(v.getHours())}:${pad(v.getMinutes())}`} onChange={(t) => { const [h, m] = t.split(':').map(Number); const d = new Date(v); d.setHours(h, m); set(d); }} /></Popover>}
    </span>
  );
}

const hsl = (h: number, s: number, l: number) => {
  const f = (n: number) => { const k = (n + h / 30) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); };
  return `#${[f(0), f(8), f(4)].map((x) => x.toString(16).padStart(2, '0')).join('')}`;
};
const HUES = [196, 217, 254, 284, 337, 7, 19, 36, 45, 55, 70, 97];
const GRID = [
  ...Array.from({length: 12}, (_, i) => hsl(0, 0, 1 - i / 11)),
  ...[0.16, 0.24, 0.32, 0.4, 0.5, 0.62, 0.72, 0.82, 0.91].flatMap((l) => HUES.map((h) => hsl(h, l > 0.45 && l < 0.55 ? 1 : 0.9, l))),
];
const parse = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) || 0);
export interface ColorPickerProps {value?: string; defaultValue?: string; /** `#rrggbb`, or `#rrggbbaa` when not opaque. */ onChange?: (hex: string) => void; opacity?: boolean; swatches?: string[]}
export function ColorPicker({value, defaultValue = '#0088ff', onChange, opacity = true, swatches = ['#000000', '#0088ff', '#34c759', '#ffcc00', '#ff383c']}: ColorPickerProps) {
  const [v, set] = useControlled(value, defaultValue, onChange);
  const [tab, setTab] = useState<'Grid' | 'Spectrum' | 'Sliders'>('Grid');
  const base = v.slice(0, 7).toLowerCase(), alpha = v.length > 7 ? parseInt(v.slice(7), 16) / 255 : 1;
  const put = (hex: string, a = alpha) => set(a >= 1 ? hex : hex + Math.round(a * 255).toString(16).padStart(2, '0'));
  const rgb = parse(base);
  const [spot, setSpot] = useState<[number, number] | null>(null);
  const pick = (e: React.PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect(), x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
    setSpot([x, y]); put(hsl(x * 359.9, 1, 1 - y));
  };
  return (
    <div className="lg-colorpicker">
      <SegmentedControl options={['Grid', 'Spectrum', 'Sliders']} value={tab} onChange={setTab} />
      {tab === 'Grid' && <div className="lg-color-grid" role="listbox" aria-label="Colours">{GRID.map((c, i) => <button key={i} type="button" role="option" aria-label={c} aria-selected={c === base} style={{background: c}} onClick={() => put(c)} />)}</div>}
      {tab === 'Spectrum' && <div className="lg-spectrum" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); pick(e); }} onPointerMove={(e) => { if (e.buttons) pick(e); }}>{spot && <i style={{left: `${spot[0] * 100}%`, top: `${spot[1] * 100}%`, background: base}} />}</div>}
      {tab === 'Sliders' && <div className="lg-rgb">{['Red', 'Green', 'Blue'].map((n, i) => {
        const at = (x: number) => `#${rgb.map((c, j) => (j === i ? x : c).toString(16).padStart(2, '0')).join('')}`;
        return <label key={n}><span>{n}</span><Slider aria-label={n} max={255} value={rgb[i]} onChange={(x) => put(at(x))} track={`linear-gradient(90deg, ${at(0)}, ${at(255)})`} /><output>{rgb[i]}</output></label>;
      })}</div>}
      {opacity && <label className="lg-opacity"><span>Opacity</span><Slider aria-label="Opacity" value={Math.round(alpha * 100)} onChange={(x) => put(base, x / 100)} track={`linear-gradient(90deg, transparent, ${base}), repeating-conic-gradient(#8884 0 25%, #fff4 0 50%) 0 0 / 12px 12px`} /><output>{Math.round(alpha * 100)}%</output></label>}
      <div className="lg-swatches"><span style={{'--c': v} as CSSProperties} />{swatches.map((s) => <button key={s} type="button" aria-label={s} style={{background: s}} onClick={() => put(s)} />)}</div>
    </div>
  );
}
/** The rainbow ringed well that opens a `ColorPicker`. */
export function ColorWell(p: ColorPickerProps & {'aria-label'?: string}) {
  const [v, set] = useControlled(p.value, p.defaultValue ?? '#0088ff', p.onChange);
  return <Popover label="Colours" trigger={<button type="button" className="lg-colorwell" aria-label={p['aria-label'] ?? 'Choose colour'}><i style={{background: v}} /></button>}><ColorPicker {...p} value={v} onChange={set} /></Popover>;
}
