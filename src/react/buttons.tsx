import {type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode, type Ref} from 'react';
import {cx} from './context';
import {Glass} from './glass';
import {Icons} from './icons';

export type ControlSize = 'mini' | 'small' | 'medium' | 'large' | 'xlarge';
export type ButtonVariant = 'glass' | 'prominent' | 'clear' | 'filled' | 'tinted' | 'bordered' | 'borderless';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ControlSize;
  icon?: ReactNode;
  role?: 'button' | 'destructive' | 'cancel' | (string & {});
  /** Overrides the accent colour. */
  tint?: string;
  /** A capsule by default. */
  shape?: 'capsule' | 'rounded';
  /** Replaces the label with a spinner and ignores clicks. */
  loading?: boolean;
  /** Stretch to the width of the parent. */
  block?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

/** Glass, prominent glass, and the four standard styles. An icon with no children gives a round button. */
export function Button({variant = 'glass', size = 'medium', icon, role, tint, shape, loading, block, className, children, type = 'button', ref, ...rest}: ButtonProps) {
  const destructive = role === 'destructive';
  const shared = {
    ...rest, type,
    role: role === 'destructive' || role === 'cancel' ? undefined : role,
    className: cx('lg-button', className),
    'data-variant': variant, 'data-size': size, 'data-block': block || undefined, 'data-shape': shape, 'data-loading': loading || undefined, 'aria-busy': loading || undefined, disabled: rest.disabled || loading,
    'data-icon-only': (icon && children === undefined) || undefined, 'data-destructive': destructive || undefined,
  };
  const colour = tint ?? (destructive ? 'var(--lg-red)' : 'var(--lg-accent)');
  const body = <span className="lg-button-label">{icon && <span className="lg-icon">{icon}</span>}{children}</span>, spin = loading && <span className="lg-spinner" data-size="small" aria-hidden>{Array.from({length: 8}, (_, i) => <i key={i} style={{'--i': i} as React.CSSProperties} />)}</span>;
  if (variant === 'glass' || variant === 'prominent' || variant === 'clear') {
    return (
      <Glass as="button" {...(shared as HTMLAttributes<HTMLElement>)} ref={ref as Ref<HTMLElement>} interactive={!rest.disabled && !loading} radius={shape === 'rounded' ? ({mini: 6, small: 8, medium: 12, large: 16, xlarge: 18})[size] : undefined}
        variant={variant === 'clear' ? 'clear' : 'regular'} tint={variant === 'prominent' ? colour : undefined}>{body}{spin}</Glass>
    );
  }
  return <button {...shared} ref={ref} style={{...rest.style, ...({'--lg-control-tint': colour} as object)}}>{body}{spin}</button>;
}

/** Buttons that share one capsule of glass, as toolbar items grouped by purpose do. */
export function ButtonGroup({className, children, ...rest}: HTMLAttributes<HTMLElement>) {
  return <Glass {...rest} role="group" className={cx('lg-button-group', className)}>{children}</Glass>;
}

export interface ToolbarButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {icon?: ReactNode; selected?: boolean; badge?: ReactNode; ref?: Ref<HTMLButtonElement>}
/** A borderless item for `ButtonGroup`, `Toolbar` and `NavigationBar`. */
export function ToolbarButton({icon, selected, badge, className, children, ...rest}: ToolbarButtonProps) {
  return (
    <button type="button" {...rest} className={cx('lg-toolbar-button', className)} aria-pressed={selected} data-icon-only={(icon && !children) || undefined}>
      {icon && <span className="lg-icon">{icon}</span>}{children}
      {badge !== undefined && <span className="lg-badge">{badge}</span>}
    </button>
  );
}

export const CloseButton = (p: Omit<ButtonProps, 'icon' | 'children'>) => <Button aria-label="Close" {...p} icon={<Icons.close />} />;

export interface LinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {}
export const Link = ({className, ...p}: LinkProps) => <a {...p} className={cx('lg-link', className)} />;
