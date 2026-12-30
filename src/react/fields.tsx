import {useId, useRef, useState, type InputHTMLAttributes, type KeyboardEvent, type ReactNode, type Ref, type TextareaHTMLAttributes} from 'react';
import {cx, rectOf, useControlled, useGlass, usePlacement, usePresence, Overlay, type Anchor} from './context';
import {SegmentedControl} from './controls';
import {Glass, Material} from './glass';
import {Icons} from './icons';

type InputBase = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value' | 'defaultValue' | 'size'>;
export interface TextFieldProps extends InputBase {
  value?: string; defaultValue?: string; onChange?: (value: string) => void;
  label?: ReactNode; leading?: ReactNode; trailing?: ReactNode;
  clearable?: boolean; error?: ReactNode; glass?: boolean; ref?: Ref<HTMLInputElement>;
}
export function TextField({value, defaultValue = '', onChange, label, leading, trailing, clearable, error, glass, className, id, ref, ...rest}: TextFieldProps) {
  const [v, set] = useControlled(value, defaultValue, onChange);
  const auto = useId(), field = id ?? auto;
  const body = (
    <>
      {label && <label htmlFor={field} className="lg-field-label">{label}</label>}
      {leading && <span className="lg-icon">{leading}</span>}
      <input {...rest} ref={ref} id={field} value={v} onChange={(e) => set(e.target.value)} aria-invalid={!!error || undefined} aria-describedby={error ? `${field}-e` : undefined} />
      {clearable && v && !rest.disabled && <button type="button" className="lg-clear" aria-label="Clear" onPointerDown={(e) => e.preventDefault()} onClick={() => set('')}><Icons.close strokeWidth={3} /></button>}
      {trailing}
    </>
  );
  return (
    <div className={cx('lg-field-wrap', className)}>
      {glass ? <Glass className="lg-field lg-field-glass">{body}</Glass> : <div className="lg-field" data-invalid={!!error || undefined}>{body}</div>}
      {error && <span id={`${field}-e`} className="lg-field-error">{error}</span>}
    </div>
  );
}

export function SecureField(props: Omit<TextFieldProps, 'type' | 'trailing'>) {
  const [show, setShow] = useState(false);
  return <TextField {...props} type={show ? 'text' : 'password'} trailing={
    <button type="button" className="lg-field-button" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)}>{show ? <Icons.eyeOff /> : <Icons.eye />}</button>} />;
}

export interface TextAreaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange'> {onChange?: (value: string) => void}
export const TextArea = ({onChange, className, ...rest}: TextAreaProps) => <textarea rows={4} {...rest} className={cx('lg-textarea', className)} onChange={(e) => onChange?.(e.target.value)} />;

export interface SearchFieldProps extends InputBase {
  value?: string; defaultValue?: string; onChange?: (value: string) => void; onSearch?: (value: string) => void;
  /** Show the dictation glyph. */
  onDictate?: () => void;
  /** Show a cancel button next to the field while it has focus. */
  onCancel?: () => void;
  /** `false` puts the field on a plain fill, for use inside content. */
  glass?: boolean;
  /** Narrows the search. Shown under the field while it is in use. */
  scopes?: string[]; scope?: string; onScopeChange?: (scope: string) => void;
}
export function SearchField({value, defaultValue = '', onChange, onSearch, onDictate, onCancel, glass = true, scopes, scope, onScopeChange, placeholder = 'Search', className, ...rest}: SearchFieldProps) {
  const [v, set] = useControlled(value, defaultValue, onChange);
  const [focus, setFocus] = useState(false);
  const busy = focus || !!v, cancel = usePresence(!!onCancel && busy, 320), scoped = usePresence(!!scopes && busy, 320);
  const body = (
    <>
      <span className="lg-icon"><Icons.search /></span>
      <input type="search" enterKeyHint="search" aria-label={placeholder} {...rest} placeholder={placeholder} value={v} onChange={(e) => set(e.target.value)}
        onFocus={(e) => { setFocus(true); rest.onFocus?.(e); }} onBlur={(e) => { setFocus(false); rest.onBlur?.(e); }}
        onKeyDown={(e) => { if (e.key === 'Enter') onSearch?.(v); if (e.key === 'Escape' && v) { e.stopPropagation(); set(''); } }} />
      {v ? <button type="button" className="lg-clear" aria-label="Clear" onPointerDown={(e) => e.preventDefault()} onClick={() => set('')}><Icons.close strokeWidth={3} /></button>
        : onDictate && <button type="button" className="lg-field-button" aria-label="Dictate" onClick={onDictate}><Icons.mic /></button>}
    </>
  );
  const row = (
    <div className={cx('lg-search-row', className)}>
      {glass ? <Glass className="lg-search">{body}</Glass> : <div className="lg-search lg-search-plain">{body}</div>}
      {cancel.mounted && (
        <Glass as="button" interactive className="lg-search-cancel" data-state={cancel.state} inert={!busy} aria-label="Cancel" onPointerDown={(e) => e.preventDefault()}
          onClick={() => { set(''); (document.activeElement as HTMLElement)?.blur(); onCancel?.(); }}><Icons.close /></Glass>
      )}
    </div>
  );
  return scopes ? <div className="lg-search-scoped" onPointerDown={(e) => { if (!(e.target as Element).closest('input')) e.preventDefault(); }}>{row}{scoped.mounted && <div className="lg-search-scope" data-state={scoped.state} inert={!busy}><div><SegmentedControl options={scopes} value={scope} onChange={onScopeChange} aria-label="Scope" /></div></div>}</div> : row;
}

export interface TokenFieldProps {value?: string[]; defaultValue?: string[]; onChange?: (v: string[]) => void; placeholder?: string; label?: ReactNode; className?: string}
export function TokenField({value, defaultValue = [], onChange, placeholder, label, className}: TokenFieldProps) {
  const [tokens, set] = useControlled(value, defaultValue, onChange);
  const [text, setText] = useState('');
  const id = useId();
  const add = () => { const t = text.trim().replace(/,$/, ''); if (t && !tokens.includes(t)) set([...tokens, t]); setText(''); };
  return (
    <div className={cx('lg-field lg-token-field', className)}>
      {label && <label htmlFor={id} className="lg-field-label">{label}</label>}
      {tokens.map((t) => <span key={t} className="lg-token">{t}<button type="button" aria-label={`Remove ${t}`} onClick={() => set(tokens.filter((x) => x !== t))}><Icons.close strokeWidth={3} /></button></span>)}
      <input id={id} value={text} placeholder={tokens.length ? '' : placeholder} onBlur={add} onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(); } if (e.key === 'Backspace' && !text) set(tokens.slice(0, -1)); }} />
    </div>
  );
}

export interface ComboBoxProps {options: string[]; value?: string; defaultValue?: string; onChange?: (v: string) => void; placeholder?: string; 'aria-label'?: string; className?: string}
export function ComboBox({options, value, defaultValue = '', onChange, placeholder, className, ...rest}: ComboBoxProps) {
  const [v, set] = useControlled(value, defaultValue, onChange);
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const [typed, setTyped] = useState(false);
  const [at, setAt] = useState(-1);
  const box = useRef<HTMLDivElement>(null), list = useRef<HTMLDivElement>(null);
  const id = useId();
  const {platform} = useGlass(), mac = platform === 'macos', kept = useRef<Anchor | null>(null);
  if (anchor) kept.current = anchor;
  const shown = typed ? options.filter((o) => o.toLowerCase().includes(v.toLowerCase())) : options;
  const {mounted, state} = usePresence(!!anchor && shown.length > 0, 220);
  const placed = usePlacement(list, mounted ? kept.current : null, 'bottom', 'start', mac ? 4 : 8);
  const open = () => { setTyped(false); setAt(options.indexOf(v)); setAnchor(rectOf(box.current!)); };
  const pick = (o: string) => { set(o); setAnchor(null); };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!anchor) return open();
      setAt((at + (e.key === 'ArrowDown' ? 1 : -1) + shown.length) % shown.length);
    } else if (e.key === 'Enter' && anchor && shown[at]) { e.preventDefault(); pick(shown[at]); }
    else if (e.key === 'Escape' && anchor) { e.stopPropagation(); setAnchor(null); }
  };
  return (
    <div ref={box} className={cx('lg-field lg-combo', className)}>
      <input {...rest} role="combobox" aria-expanded={!!anchor} aria-controls={id} aria-activedescendant={anchor && at >= 0 ? `${id}-${at}` : undefined} value={v} placeholder={placeholder}
        onChange={(e) => { set(e.target.value); setTyped(true); setAt(0); if (!anchor) setAnchor(rectOf(box.current!)); }} onKeyDown={onKeyDown} onBlur={() => setAnchor(null)} />
      <button type="button" tabIndex={-1} aria-label="Show options" className="lg-combo-arrow" onPointerDown={(e) => { e.preventDefault(); if (anchor) setAnchor(null); else { box.current!.querySelector('input')!.focus(); open(); } }}><Icons.chevronDown strokeWidth={3} /></button>
      {mounted && kept.current && (
        <Overlay>
          <div ref={list} className="lg-menu lg-combo-list" data-state={state} style={{...placed.style, width: kept.current.right - kept.current.left}}>
            <Material thick radius={mac ? 12 : 26} />
            <div role="listbox" id={id}>
              {shown.map((o, i) => <div key={o} id={`${id}-${i}`} role="option" aria-selected={o === v} data-active={i === at || undefined} className="lg-menu-item"
                onPointerEnter={() => setAt(i)} onPointerDown={(e) => { e.preventDefault(); pick(o); }}>
                <span className="lg-menu-check">{o === v && <Icons.check strokeWidth={2.6} />}</span><span className="lg-menu-label">{o}</span></div>)}
            </div>
          </div>
        </Overlay>
      )}
    </div>
  );
}
