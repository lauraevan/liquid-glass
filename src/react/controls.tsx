import {useEffect, useId, useRef, useState, type HTMLAttributes, type KeyboardEvent, type PointerEvent, type ReactNode} from 'react';
import {Spring} from '../core';
import {cx, useControlled, useIsoLayoutEffect} from './context';
import {Glass, Material} from './glass';
import {Icons} from './icons';
import {createStretch} from './knob';
import {useLensTrack} from './lens';

/** Segments are mostly black words, which the full spread of a tab bar's lens would turn into rainbows. */
const QUIET = {dispersion: 0.1};

type Base = Omit<HTMLAttributes<HTMLElement>, 'onChange' | 'defaultValue' | 'defaultChecked'>;

export interface ToggleProps extends Base {
  checked?: boolean; defaultChecked?: boolean; onChange?: (checked: boolean) => void;
  disabled?: boolean; name?: string; tint?: string;
  /** The two smaller ones are for dense Mac forms. */
  size?: 'mini' | 'small' | 'regular';
}
/** The switch. Its knob becomes a lens while held and can be dragged across. */
export function Toggle({checked, defaultChecked = false, onChange, disabled, name, tint, size, className, style, ...rest}: ToggleProps) {
  const [on, set] = useControlled(checked, defaultChecked, onChange);
  const [held, setHeld] = useState(false);
  const landAfter = useRef(0);
  const land = () => { if (!drag.current && spring.current && performance.now() > landAfter.current && Math.abs(spring.current.value - spring.current.target) < 0.06) setHeld(false); };
  const [preview, setPreview] = useState<boolean | null>(null);
  const root = useRef<HTMLButtonElement>(null), knob = useRef<HTMLSpanElement>(null);
  const spring = useRef<Spring | null>(null);
  const drag = useRef<{x: number; from: number; moved: boolean} | null>(null);
  const travel = () => root.current!.clientWidth - knob.current!.offsetWidth - 4;
  useEffect(() => {
    const stretch = createStretch(() => knob.current);
    spring.current = new Spring(on ? 1 : 0, (v) => {
      if (knob.current && root.current) { const x = v * travel(); knob.current.style.transform = `translateX(${x.toFixed(2)}px)`; stretch.at(x); }
      land();
    }, 0.25, 0.88, 0.002);
    spring.current.jump(on ? 1 : 0);
    return () => { spring.current?.stop(); stretch.stop(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (!drag.current) spring.current?.to(on ? 1 : 0); }, [on]);
  const release = (e: PointerEvent, commit: boolean) => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    const next = !commit ? on : d.moved ? spring.current!.target > 0.5 : !on;
    setPreview(null);
    spring.current!.to(next ? 1 : 0);
    // A quick tap still shows the glass on its way across.
    setTimeout(land, Math.max(0, landAfter.current - performance.now()) + 20);
    if (next !== on) set(next);
    e.preventDefault();
  };
  return (
    <button {...rest} ref={root} type="button" role="switch" aria-checked={on} disabled={disabled} data-on={preview ?? on} data-held={held || undefined} data-size={size}
      className={cx('lg-toggle', className)} style={{...style, ...(tint && ({'--lg-toggle-tint': tint} as object))}}
      onClick={(e) => { if (e.detail === 0) set(!on); }}
      onPointerDown={(e) => {
        if (e.button) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = {x: e.clientX, from: on ? 1 : 0, moved: false};
        landAfter.current = performance.now() + 160;
        setHeld(true);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || (!d.moved && Math.abs(e.clientX - d.x) < 4)) return;
        d.moved = true;
        const v = Math.max(0, Math.min(1, d.from + (e.clientX - d.x) / travel()));
        spring.current!.jump(v);
        setPreview(v > 0.5);
      }}
      onPointerUp={(e) => release(e, true)} onPointerCancel={(e) => release(e, false)}>
      <span ref={knob} className="lg-knob"><span className="lg-knob-face" /><Material variant="lens" className="lg-knob-lens" /></span>
      {name && <input type="hidden" name={name} value={on ? 'on' : ''} disabled={!on} />}
    </button>
  );
}

export interface SliderProps extends Base {
  value?: number; defaultValue?: number; onChange?: (value: number) => void; onCommit?: (value: number) => void;
  min?: number; max?: number; step?: number;
  /** Tick marks: a count, evenly spread. */
  ticks?: number;
  /** `auto` shows the knob only while the pointer is on the slider, on a thinner track, as macOS 27 does in Control Center. */
  knob?: 'always' | 'auto';
  /** Value the fill grows from. Defaults to `min`. */
  origin?: number;
  minLabel?: ReactNode; maxLabel?: ReactNode;
  tint?: string; track?: string; disabled?: boolean; name?: string;
}
export function Slider({value, defaultValue, onChange, onCommit, min = 0, max = 100, step = 1, ticks, origin, knob, minLabel, maxLabel, tint, track, disabled, name, className, style, ...rest}: SliderProps) {
  const [v, set] = useControlled(value, defaultValue ?? min, onChange);
  const [held, setHeld] = useState(false);
  const root = useRef<HTMLDivElement>(null), rail = useRef<HTMLDivElement>(null), knobEl = useRef<HTMLSpanElement>(null);
  const drag = useRef<{x: number; from: number} | null>(null), latest = useRef(v), landAfter = useRef(Infinity);
  const pos = (n: number) => Math.max(0, Math.min(1, (n - min) / (max - min || 1)));
  const snap = (n: number) => {
    const s = step > 0 ? min + Math.round((n - min) / step) * step : n;
    return Math.max(min, Math.min(max, Number(s.toFixed(6))));
  };
  const put = (n: number) => { const s = snap(n); if (s !== latest.current) { latest.current = s; set(s); } return s; };
  latest.current = v;
  const span = () => { const r = rail.current!; return (r.getBoundingClientRect().width || 1) * (1 - (knob === 'auto' ? 0 : 37) / r.offsetWidth); };

  // Where the knob is drawn. `at` is where it belongs, `lag` how far it still is from there, `over` how far it was pulled past an end, in px.
  const first = useRef(pos(v));
  const move = useRef<{at: number; lag: Spring; over: Spring; stretch: ReturnType<typeof createStretch>; width: number} | null>(null);
  const draw = () => {
    const m = move.current, el = root.current;
    if (!m || !el) return;
    const p = m.at + m.lag.value, over = m.over.value;
    el.style.setProperty('--lg-p', p.toFixed(5));
    el.style.setProperty('--lg-over', `${over.toFixed(2)}px`);
    el.style.setProperty('--lg-longer', (1 + Math.abs(over) / m.width).toFixed(4));
    el.style.setProperty('--lg-thinner', (1 - Math.abs(over) / 70).toFixed(4));
    if (el.dataset.end !== (over < 0 ? 'start' : 'end')) el.dataset.end = over < 0 ? 'start' : 'end';
    m.stretch.at(p * m.width + over);
    land();
  };
  /** The glass stays until the knob has arrived, so that a quick tap shows it on its way across. */
  const land = () => { const m = move.current; if (m && !drag.current && performance.now() > landAfter.current && Math.abs(m.lag.value) * m.width < 3) { landAfter.current = Infinity; setHeld(false); } };
  const place = (to: number, glide: boolean) => {
    const m = move.current!, was = m.at + m.lag.value;
    m.at = to;
    if (glide && Math.abs(was - to) > 1e-4) { m.lag.value = was - to; m.lag.to(0); } else draw();
  };
  useIsoLayoutEffect(() => {
    const m = move.current = {at: first.current, lag: new Spring(0, draw, 0.24, 0.84, 0.0008), over: new Spring(0, draw, 0.26, 0.66), stretch: createStretch(() => knobEl.current), width: rail.current!.offsetWidth || 1};
    m.stretch.at(m.at * m.width, true);
    const size = new ResizeObserver(() => { m.width = rail.current?.offsetWidth || 1; m.stretch.at((m.at + m.lag.value) * m.width, true); });
    size.observe(rail.current!);
    return () => { size.disconnect(); m.lag.stop(); m.over.stop(); m.stretch.stop(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Set from outside, or with the keyboard.
  useIsoLayoutEffect(() => { if (!drag.current && move.current && Math.abs(move.current.at - pos(v)) > 1e-6) place(pos(v), true); }, [v, min, max]);
  const follow = (raw: number) => {
    const m = move.current!, s = put(raw), p = (raw - min) / (max - min || 1), past = (p < 0 ? p : p > 1 ? p - 1 : 0) * span();
    // Steps far enough apart to feel pull the knob in. Finer ones only round the value, and the knob stays under the finger.
    const coarse = (step / (max - min || 1)) * span() > 10;
    if (coarse) { if (m.at !== pos(s)) place(pos(s), true); } else place(Math.max(0, Math.min(1, p)), false);
    // The further past the end, the harder it pulls back.
    const reach = Math.sign(past) * 16 * (1 - 1 / (1 + Math.abs(past) / 60));
    if (reach !== m.over.value || m.over.target !== reach) m.over.jump(reach);
  };
  const done = () => {
    if (!drag.current) return;
    drag.current = null;
    const m = move.current!;
    m.over.to(0); place(pos(latest.current), true);
    setTimeout(land, Math.max(0, landAfter.current - performance.now()) + 20);
    onCommit?.(latest.current);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const big = (max - min) / 10;
    const d = {ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, PageUp: big, PageDown: -big}[e.key];
    const n = e.key === 'Home' ? min : e.key === 'End' ? max : d === undefined ? undefined : v + d;
    if (n === undefined) return;
    e.preventDefault(); put(n); onCommit?.(latest.current);
  };
  return (
    <div ref={root} className={cx('lg-slider', className)} data-knob={knob} data-disabled={disabled || undefined}
      style={{...style, '--lg-p': first.current, '--lg-o': pos(origin ?? min), ...(tint && {'--lg-control-tint': tint}), ...(track && {'--lg-track': track})} as React.CSSProperties}>
      {minLabel && <span className="lg-slider-label">{minLabel}</span>}
      <div {...rest} ref={rail} className="lg-slider-rail" role="slider" tabIndex={disabled ? -1 : 0} aria-valuemin={min} aria-valuemax={max} aria-valuenow={v}
        aria-disabled={disabled} data-held={held || undefined} data-custom-track={track ? '' : undefined} onKeyDown={disabled ? undefined : onKeyDown}
        onPointerDown={(e) => {
          if (disabled || e.button) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          // Pressing away from the knob jumps to that spot; pressing the knob drags it relatively.
          let start = v;
          if (!(e.target as Element).closest('.lg-knob')) {
            const r = e.currentTarget.getBoundingClientRect();
            start = min + Math.max(0, Math.min(1, (e.clientX - r.left - (r.width - span()) / 2) / span())) * (max - min);
          }
          drag.current = {x: e.clientX, from: start}; landAfter.current = performance.now() + 160; setHeld(true);
          put(start); place(pos((step / (max - min || 1)) * span() > 10 ? snap(start) : start), true);
        }}
        onPointerMove={(e) => { if (drag.current && e.clientX !== drag.current.x) follow(drag.current.from + ((e.clientX - drag.current.x) / span()) * (max - min)); }}
        onPointerUp={done} onPointerCancel={done}>
        <span className="lg-slider-track"><i /></span>
        {ticks && <span className="lg-slider-ticks">{Array.from({length: ticks}, (_, i) => <i key={i} />)}</span>}
        <span ref={knobEl} className="lg-knob"><span className="lg-knob-face" /><Material variant="lens" className="lg-knob-lens" /></span>
      </div>
      {maxLabel && <span className="lg-slider-label">{maxLabel}</span>}
      {name && <input type="hidden" name={name} value={v} />}
    </div>
  );
}

export interface SegmentedOption<T extends string = string> {value: T; label?: ReactNode; icon?: ReactNode; disabled?: boolean; 'aria-label'?: string}
export interface SegmentedControlProps<T extends string = string> extends Base {
  options: (SegmentedOption<T> | T)[];
  value?: T; defaultValue?: T; onChange?: (value: T) => void;
  size?: 'mini' | 'small' | 'large';
  /** Fills the selected segment with this colour. */
  tint?: string;
  /** Draw the track as glass, for use over content. */
  glass?: boolean;
}
export function SegmentedControl<T extends string = string>({options, value, defaultValue, onChange, size = 'small', glass, tint, className, style, ...rest}: SegmentedControlProps<T>) {
  const opts = options.map((o) => (typeof o === 'string' ? {value: o, label: o} : o) as SegmentedOption<T>);
  const [v, set] = useControlled(value, defaultValue ?? opts[0]?.value, onChange);
  const index = Math.max(0, opts.findIndex((o) => o.value === v));
  const track = useRef<HTMLDivElement>(null);
  const lens = useLensTrack(track, index, (i) => set(opts[i].value), opts.length);
  const body = (
    <div ref={track} className="lg-segments" {...lens.handlers}>
      <span className="lg-pill" />
      {opts.map((o, i) => (
        <button key={o.value} type="button" role="radio" data-lens-item aria-checked={i === index} aria-label={o['aria-label']} disabled={o.disabled} tabIndex={i === index ? 0 : -1}
          data-active={lens.active === i || undefined} onClick={lens.click(i)}>
          {o.icon && <span className="lg-icon">{o.icon}</span>}{o.label}
        </button>
      ))}
      <span className="lg-lens"><Material variant="track-lens" optics={QUIET} /></span>
    </div>
  );
  const props = {...rest, role: 'radiogroup', 'data-size': size, 'data-held': lens.held || undefined, 'data-tint': tint ? '' : undefined, style: {...style, ...(tint && {'--lg-pill': tint})} as React.CSSProperties, className: cx('lg-segmented', glass && 'lg-segmented-glass', className)};
  return glass ? <Glass {...props}>{body}</Glass> : <div {...props}>{body}</div>;
}

export interface StepperProps extends Base {value?: number; defaultValue?: number; onChange?: (v: number) => void; min?: number; max?: number; step?: number; disabled?: boolean; /** Glass, with the value between the two sides. */ glass?: boolean}
/** Holding a side repeats, speeding up as it goes. */
export function Stepper({value, defaultValue = 0, onChange, min = -Infinity, max = Infinity, step = 1, disabled, glass, className, ...rest}: StepperProps) {
  const [v, set] = useControlled(value, defaultValue, onChange);
  const now = useRef(v), timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  now.current = v;
  const bump = (d: number) => {
    const n = Math.max(min, Math.min(max, Number((now.current + d).toFixed(6))));
    if (n !== now.current) { now.current = n; set(n); }
  };
  const stop = () => clearTimeout(timer.current);
  useEffect(() => stop, []);
  const hold = (d: number) => ({
    onPointerDown: (e: PointerEvent) => {
      if (e.button) return;
      bump(d);
      let wait = 400;
      const again = () => { bump(d); wait = Math.max(50, wait === 400 ? 150 : wait * 0.9); timer.current = setTimeout(again, wait); };
      timer.current = setTimeout(again, wait);
    },
    onPointerUp: stop, onPointerLeave: stop, onPointerCancel: stop,
    onClick: (e: React.MouseEvent) => { if (e.detail === 0) bump(d); },
  });
  const Box = glass ? Glass : 'div';
  return (
    <Box {...rest} role="group" className={cx('lg-stepper', glass && 'lg-stepper-glass', className)}>
      <button type="button" aria-label="Decrement" disabled={disabled || v <= min} {...hold(-step)}><Icons.minus /></button>{glass ? <output>{v}</output> : <i />}
      <button type="button" aria-label="Increment" disabled={disabled || v >= max} {...hold(step)}><Icons.plus /></button>
    </Box>
  );
}

export interface CheckboxProps extends Base {checked?: boolean; defaultChecked?: boolean; indeterminate?: boolean; onChange?: (c: boolean) => void; disabled?: boolean; name?: string; children?: ReactNode}
export function Checkbox({checked, defaultChecked = false, indeterminate = false, onChange, disabled, name, className, children, ...rest}: CheckboxProps) {
  const [on, set] = useControlled(checked, defaultChecked, onChange);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { input.current!.indeterminate = indeterminate; }, [indeterminate]);
  return (
    <label {...rest} className={cx('lg-check', className)}>
      <input ref={input} type="checkbox" name={name} checked={on} disabled={disabled} onChange={(e) => set(e.target.checked)} />
      <span className="lg-check-box">{indeterminate ? <Icons.minus strokeWidth={3} /> : <Icons.check strokeWidth={3} />}</span>{children}
    </label>
  );
}

export interface RadioGroupProps<T extends string = string> extends Base {options: {value: T; label: ReactNode; disabled?: boolean}[]; value?: T; defaultValue?: T; onChange?: (v: T) => void; name?: string}
export function RadioGroup<T extends string = string>({options, value, defaultValue, onChange, name, className, ...rest}: RadioGroupProps<T>) {
  const [v, set] = useControlled(value, defaultValue ?? options[0]?.value, onChange);
  const id = useId();
  return (
    <div {...rest} role="radiogroup" className={cx('lg-radio-group', className)}>
      {options.map((o) => (
        <label key={o.value} className="lg-check lg-radio">
          <input type="radio" name={name ?? id} value={o.value} checked={v === o.value} disabled={o.disabled} onChange={() => set(o.value)} />
          <span className="lg-check-box" />{o.label}
        </label>
      ))}
    </div>
  );
}
