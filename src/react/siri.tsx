import {useEffect, useId, useRef, useState, type FormEvent, type ReactNode} from 'react';
import {SiriEffect, snapshotPage, type SiriOptions} from '../core';
import {Overlay, useControlled, usePresence} from './context';
import {Glass} from './glass';
import {Icons} from './icons';

export interface SiriProps extends SiriOptions {
  open?: boolean; defaultOpen?: boolean; onOpenChange?: (open: boolean) => void;
  /** Shows a field to type to Siri. Called with what was asked. */
  onAsk?: (text: string) => void;
  onDictate?: () => void;
  placeholder?: string;
  /** Siri's answer, on a piece of glass above the field. */
  children?: ReactNode;
}
/**
 * Siri over the whole screen: a wave of light leaves the side button, bends and
 * blurs the page as it passes, and leaves a glow around the edge. The page stays
 * usable underneath. Escape sends Siri away.
 */
export function Siri({open: given, defaultOpen = false, onOpenChange, origin, radius, onAsk, onDictate, placeholder = 'Ask Siri', children}: SiriProps) {
  const [open, setOpen] = useControlled(given, defaultOpen, onOpenChange);
  const {mounted, state} = usePresence(open, 450);
  const canvas = useRef<HTMLCanvasElement>(null), effect = useRef<SiriEffect | null>(null);
  const [text, setText] = useState('');
  const id = useId();
  useEffect(() => {
    if (!mounted || !canvas.current) return;
    const root = canvas.current.closest('.lg-root'), corner = root ? parseFloat(getComputedStyle(root).borderTopLeftRadius) || 0 : 0;
    const fx = effect.current = new SiriEffect(canvas.current, {origin, radius: radius ?? corner});
    return () => { fx.destroy(); effect.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted]);
  useEffect(() => {
    if (!mounted) return;
    if (!open) return effect.current?.stop();
    let on = true;
    snapshotPage().then((picture) => { if (on) effect.current?.start(picture); });
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented) setOpen(false); };
    addEventListener('keydown', key);
    return () => { on = false; removeEventListener('keydown', key); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, open]);
  if (!mounted) return null;
  const ask = (e: FormEvent) => { e.preventDefault(); if (text.trim()) { onAsk?.(text.trim()); setText(''); } };
  return (
    <Overlay>
      <div className="lg-siri" data-state={state} role="region" aria-label="Siri">
        {(children || onAsk) && (
          <div className="lg-siri-panel">
            <div aria-live="polite">{children && <Glass radius={30} className="lg-siri-answer">{children}</Glass>}</div>
            {onAsk && (
              <Glass className="lg-siri-field">
                <form onSubmit={ask}>
                  <span className="lg-siri-orb" aria-hidden />
                  <label htmlFor={id} className="lg-sr">{placeholder}</label>
                  <input id={id} value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} autoComplete="off" enterKeyHint="send" />
                  {text ? <button type="submit" aria-label="Ask"><Icons.arrowUp strokeWidth={2.6} /></button> : onDictate && <button type="button" aria-label="Dictate" onClick={onDictate}><Icons.mic /></button>}
                </form>
              </Glass>
            )}
          </div>
        )}
        <span className="lg-material lg-siri-light" aria-hidden><canvas ref={canvas} /></span>
      </div>
    </Overlay>
  );
}
