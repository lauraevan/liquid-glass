import {useState, type CSSProperties, type HTMLAttributes, type ReactNode} from 'react';
import {cx, useControlled} from './context';
import {Icons} from './icons';

export interface ProgressBarProps extends HTMLAttributes<HTMLDivElement> {/** 0 to 1. Leave out for indeterminate. */ value?: number; label?: ReactNode; detail?: ReactNode}
export function ProgressBar({value, label, detail, className, ...rest}: ProgressBarProps) {
  const done = value === undefined ? undefined : Math.max(0, Math.min(1, value));
  return (
    <div {...rest} className={cx('lg-progress', className)}>
      {label && <span>{label}</span>}
      <div role="progressbar" aria-label={typeof label === 'string' ? label : rest['aria-label'] ?? 'Progress'} aria-valuemin={0} aria-valuemax={100} aria-valuenow={done === undefined ? undefined : Math.round(done * 100)} data-indeterminate={done === undefined || undefined}>
        <i style={{width: done === undefined ? undefined : `${done * 100}%`}} /></div>
      {detail && <small>{detail}</small>}
    </div>
  );
}
/** The eight-spoke activity indicator: 14, 20 or 35 pt. */
export const Spinner = ({size = 'medium', className, label = 'Loading'}: {size?: 'small' | 'medium' | 'large'; className?: string; label?: string}) => (
  <span role="status" aria-label={label} className={cx('lg-spinner', className)} data-size={size}>{Array.from({length: 8}, (_, i) => <i key={i} style={{'--i': i} as CSSProperties} />)}</span>
);
export function CircularProgress({value, size = 28, stroke = 4, children, label = 'Progress', tint}: {value: number; size?: number; stroke?: number; children?: ReactNode; label?: string; tint?: string}) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return (
    <span className="lg-ring" role="progressbar" aria-label={label} aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100} style={{width: size, height: size, ...(tint && {'--lg-accent': tint})} as CSSProperties}>
      <svg width={size} height={size}><circle cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} /><circle cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, value))} /></svg>{children}
    </span>
  );
}
export interface GaugeProps {value: number; min?: number; max?: number; label?: ReactNode; /** CSS gradient stops, low to high. */ colors?: [string, string, ...string[]]; children?: ReactNode}
/** The accessory circular gauge: an open arc with a marker. */
export function Gauge({value, min = 0, max = 100, label, colors = ['var(--lg-green)', 'var(--lg-yellow)', 'var(--lg-red)'], children}: GaugeProps) {
  const p = Math.max(0, Math.min(1, (value - min) / (max - min || 1)));
  return (
    <span className="lg-gauge" role="meter" aria-valuenow={value} aria-valuemin={min} aria-valuemax={max} aria-label={typeof label === 'string' ? label : undefined} style={{'--p': p, '--stops': colors.map((c, i) => `${c} ${(i / (colors.length - 1)) * 270}deg`).join(', ')} as CSSProperties}>
      <i /><b /><strong>{children ?? value}</strong>{label && <small>{label}</small>}
    </span>
  );
}
export function LevelIndicator({value, max = 10, warning = 0.7, critical = 0.9, 'aria-label': label}: {value: number; max?: number; warning?: number; critical?: number; 'aria-label'?: string}) {
  const k = value / max;
  return <span role="meter" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} className="lg-level" data-level={k > critical ? 'critical' : k > warning ? 'warning' : 'ok'}>{Array.from({length: max}, (_, i) => <i key={i} data-on={i < value || undefined} />)}</span>;
}
export function RatingIndicator({value, defaultValue = 0, max = 5, onChange, readOnly}: {value?: number; defaultValue?: number; max?: number; onChange?: (v: number) => void; readOnly?: boolean}) {
  const [v, set] = useControlled(value, defaultValue, onChange);
  const [hover, setHover] = useState(0);
  return <span className="lg-rating" role={readOnly ? 'img' : 'radiogroup'} aria-label={`${v} of ${max} stars`} onPointerLeave={() => setHover(0)}>{Array.from({length: max}, (_, i) => readOnly ? <Icons.star key={i} data-on={i < v || undefined} />
    : <button key={i} type="button" role="radio" aria-checked={v === i + 1} aria-label={`${i + 1} stars`} data-on={i < (hover || v) || undefined} onPointerEnter={() => setHover(i + 1)} onClick={() => set(i + 1 === v ? 0 : i + 1)}><Icons.star /></button>)}</span>;
}
export const Badge = ({children, color, className}: {children: ReactNode; color?: string; className?: string}) => <span className={cx('lg-badge lg-badge-inline', className)} style={{background: color}}>{children}</span>;
export const Avatar = ({name, src, size = 40, color}: {name: string; src?: string; size?: number; color?: string}) => (
  <span className="lg-avatar" role="img" aria-label={name} style={{width: size, height: size, fontSize: size * 0.4, background: color && `linear-gradient(color-mix(in srgb, ${color}, #fff 28%), ${color})`}}>{src ? <img alt="" src={src} /> : name.split(' ').map((s) => s[0]).join('').slice(0, 2)}</span>
);
export const Divider = ({vertical}: {vertical?: boolean}) => <hr className="lg-divider" aria-orientation={vertical ? 'vertical' : undefined} />;

export type TextStyle = 'largeTitle' | 'title1' | 'title2' | 'title3' | 'headline' | 'body' | 'callout' | 'subheadline' | 'footnote' | 'caption1' | 'caption2';
export interface TextProps extends HTMLAttributes<HTMLElement> {as?: 'span' | 'p' | 'h1' | 'h2' | 'h3' | 'div' | 'label'; textStyle?: TextStyle; emphasized?: boolean; color?: 'primary' | 'secondary' | 'tertiary' | 'accent'}
/** The system type ramp for the current platform. */
export const Text = ({as: As = 'span', textStyle = 'body', emphasized, color = 'primary', className, ...rest}: TextProps) => <As {...rest} className={cx('lg-text', className)} data-style={textStyle} data-emphasized={emphasized || undefined} data-color={color} />;

export const EmptyState = ({icon, title, message, children}: {icon?: ReactNode; title: ReactNode; message?: ReactNode; children?: ReactNode}) => (
  <div className="lg-empty">{icon && <span className="lg-icon">{icon}</span>}<h2>{title}</h2>{message && <p>{message}</p>}{children}</div>
);
