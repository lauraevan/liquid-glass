import {useEffect, useId, useRef, useState, type AriaAttributes, type KeyboardEvent, type ReactNode, type RefObject} from 'react';
import {attachGlass, NEUTRAL, opticsAt, Spring, type GlassHandle, type GlassOptics, type GlassShape, nextFrame} from '../core';
import {cx, Overlay, useControlled, useIsoLayoutEffect, useModal, usePresence} from './context';
import {Glass, Material} from './glass';
import {Icons} from './icons';

export interface SiriProps {
  open?: boolean; defaultOpen?: boolean; onOpenChange?: (open: boolean) => void;
  /** How loud the voice is, 0 to 1. Pass a function to have it read on every frame, for example from a microphone. */
  level?: number | (() => number);
}
const ORB = {width: 300, r: 52, y: 84};
/**
 * Siri listening: a ball of glass that drips out of the top edge of the screen,
 * black above and clear below, with a wave of light across the middle. The page
 * stays usable. Escape sends Siri away.
 */
export function Siri({open: given, defaultOpen = false, onOpenChange, level = 0}: SiriProps) {
  const [open, setOpen] = useControlled(given, defaultOpen, onOpenChange);
  const {mounted} = usePresence(open, 280);
  const layer = useRef<HTMLSpanElement>(null), drop = useRef<Spring | null>(null), loud = useRef(level);
  loud.current = level;
  useIsoLayoutEffect(() => {
    if (!mounted || !layer.current) return;
    const spring = drop.current = new Spring(0, () => {}, 0.28, 0.68, 0.001);
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches, began = performance.now();
    let heard = 0, cancel = () => {}, last = began;
    const at = () => {
      const p = spring.value, s = Math.max(-0.16, Math.min(0.16, spring.velocity / 60));
      return {y: -66 + (ORB.y + 66) * p, r: ORB.r * (0.74 + 0.26 * Math.min(1, Math.max(0, p))), s};
    };
    const options = {
      optics: {...opticsAt(0), frost: 0, light: NEUTRAL, dark: NEUTRAL} as GlassOptics, spacing: 30,
      // The second shape is the edge of the screen itself, just out of sight. The two part like liquid.
      shapes: (): GlassShape[] => {
        const {y, r, s} = at(), w = r * 2 * (1 - s * 0.5), h = r * 2 * (1 + s);
        return [{x: ORB.width / 2 - w / 2, y: y - h / 2, w, h, radius: 1e4}, {x: -300, y: -108, w: ORB.width + 600, h: 100, radius: 0}];
      },
      orb: () => { const {y, r} = at(); return {x: ORB.width / 2, y, r, level: heard, time: still ? 0.6 : ((performance.now() - began) / 1000) % 3600}; },
    };
    const handle: GlassHandle = attachGlass(layer.current, options);
    const frame = (now: number) => {
      const v = loud.current, want = Math.max(0, Math.min(1, typeof v === 'function' ? v() : v));
      heard += (want - heard) * (1 - Math.exp(-(now - last) / (want > heard ? 90 : 240)));
      last = now;
      handle.update(options);
      cancel = nextFrame(frame);
    };
    cancel = nextFrame(frame);
    return () => { cancel(); spring.stop(); handle.destroy(); drop.current = null; };
  }, [mounted]);
  useIsoLayoutEffect(() => {
    const s = drop.current;
    if (!s) return;
    if (open) { s.response = 0.28; s.damping = 0.68; s.to(1); } else { s.response = 0.2; s.damping = 1; s.to(-0.1); }
  }, [mounted, open]);
  useEffect(() => {
    if (!open) return;
    const key = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented) setOpen(false); };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [open, setOpen]);
  if (!mounted) return null;
  return (
    <Overlay>
      <div className="lg-siri" role="region" aria-label="Siri">
        <div className="lg-siri-orb"><span ref={layer} className="lg-material" aria-hidden /></div>
        <span className="lg-sr" role="status">Listening</span>
      </div>
    </Overlay>
  );
}

export interface SearchResult {id: string; title: string; subtitle?: string; icon?: ReactNode; onSelect?: () => void}
export interface SiriMessage {from: 'user' | 'siri'; content: ReactNode}
/** One place to look in: `search` narrows the field down to it, `onSelect` leads elsewhere, for example to an `AppLauncher`. */
export interface SearchMode {id: string; label: string; icon?: ReactNode; search?: (query: string) => SearchResult[]; onSelect?: () => void}
export interface SearchOrAskProps {
  open: boolean; onOpenChange: (open: boolean) => void;
  /** Called with what was asked, first in the field and then in the conversation. */
  onAsk?: (text: string) => void;
  /** Finds apps, files and so on. A result whose title starts with the text is offered first, before asking Siri. */
  search?: (query: string) => SearchResult[];
  /** The conversation so far. As soon as there is one, the field turns into a panel. */
  messages?: SiriMessage[];
  /** Siri is working on an answer. */
  busy?: boolean;
  /** Shows a microphone. */
  onDictate?: () => void;
  /** Shows a button that opens the conversation somewhere larger. */
  onExpand?: () => void;
  /** Shows a plus button next to the field of the conversation. */
  onAttach?: () => void;
  /** The places to look in, listed below the empty field when the pointer moves over it, on a tap, or on Arrow Down. Command 1 leads to the first, and so on. */
  modes?: SearchMode[];
  placeholder?: string;
}
/** The black glass of the field and the dark glass of what hangs below it. The launcher in Siri's look wears the same. */
export const FIELD: Partial<GlassOptics> = {frost: 3, diffusion: 0.3, light: NEUTRAL, dark: NEUTRAL};
/** Black at the top. It lets less through over a bright page. */
export const SHADE: [number, number, number] = [0.14, 0.92, 0.5];
/** What hangs below it: dark at the top and nearly clear at the bottom. */
export const PANE: [number, number] = [-1.15, 0.95];
export const PANEL: Partial<GlassOptics> = {...FIELD, frost: 14, diffusion: 0.35};
const DIM = {gain: 0.62, lift: 0, saturation: 1.1}, LIT = {gain: 1, lift: 20, saturation: 1};
const PILL: Partial<GlassOptics> = {frost: 3, diffusion: 0.3, light: DIM, dark: DIM}, KNOB: Partial<GlassOptics> = {frost: 3, diffusion: 0, light: LIT, dark: LIT};

/** The text of the field with its glowing caret, drawn under a text area that takes the typing. */
export function AskText({area, value, onValue, placeholder, suffix, label = placeholder, onSize, onKeyDown, onFocus, aria}: {
  area: RefObject<HTMLTextAreaElement | null>; value: string; onValue: (v: string) => void; placeholder?: string; suffix?: string; label?: string;
  onSize?: (height: number) => void; onKeyDown: (e: KeyboardEvent) => void; onFocus?: () => void; aria?: AriaAttributes & {role?: string};
}) {
  const [range, setRange] = useState([0, 0]), lines = useRef<HTMLDivElement>(null);
  const a = Math.min(range[0], value.length), b = Math.min(range[1], value.length);
  useIsoLayoutEffect(() => { if (lines.current) onSize?.(lines.current.offsetHeight); }, [value, a, b]);
  const track = (t: HTMLTextAreaElement) => setRange([t.selectionStart, t.selectionEnd]);
  return (
    <div className="lg-ask-text">
      <div ref={lines} aria-hidden>{value ? <>{value.slice(0, b)}{a === b && <i key={b} />}{value.slice(b)}<span>{suffix}</span></> : <><i /><span>{placeholder}</span></>}</div>
      <textarea ref={area} data-autofocus rows={1} value={value} aria-label={label} onChange={(e) => { onValue(e.target.value); track(e.target); }} onSelect={(e) => track(e.currentTarget)} onKeyDown={onKeyDown} onFocus={onFocus} autoComplete="off" spellCheck={false} enterKeyHint="go" {...aria} />
    </div>
  );
}

/** What the Mac opens with Command Space: one field to search or to ask Siri, which grows into a conversation. */
export function SearchOrAsk({open, onOpenChange, onAsk, search, messages = [], busy, onDictate, onExpand, onAttach, modes = [], placeholder = 'Search or Ask'}: SearchOrAskProps) {
  const {mounted, state} = usePresence(open, 190);
  const root = useRef<HTMLDivElement>(null), area = useRef<HTMLTextAreaElement>(null), log = useRef<HTMLDivElement>(null);
  const [text, setText] = useState(''), [at, setAt] = useState(0), [shown, setShown] = useState(false), [height, setHeight] = useState(27), [mode, setMode] = useState<SearchMode>(), [menu, setMenu] = useState(false), [over, setOver] = useState(-1);
  const id = useId(), chat = messages.length > 0 || !!busy;
  useModal(root, open && mounted, () => onOpenChange(false));
  useEffect(() => { if (open) { setText(''); setAt(0); setShown(false); setMode(undefined); setMenu(false); setOver(-1); } }, [open]);
  useEffect(() => { log.current?.scrollTo({top: log.current.scrollHeight, behavior: 'smooth'}); }, [messages.length, busy]);
  const wasChat = useRef(chat);
  useEffect(() => { if (chat !== wasChat.current) { wasChat.current = chat; root.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus({preventScroll: true}); } }, [chat]);
  if (!mounted) return null;

  const query = text.trim(), hits = chat ? [] : mode?.search ? mode.search(query) : query && search ? search(query) : [], exact = !!hits[0] && hits[0].title.toLowerCase().startsWith(query.toLowerCase());
  const listed = hits.length > 0 && (exact || shown || !!mode), chosen = exact || shown || mode ? (at < hits.length ? at : -1) : -1, hit = listed && chosen >= 0 ? hits[chosen] : undefined;
  const run = (r: SearchResult) => { onOpenChange(false); r.onSelect?.(); };
  const asks = !!onAsk && !!query, offered = !chat && !mode && !text && menu && modes.length > 0;
  const pick = (m: SearchMode) => { setMenu(false); setOver(-1); if (m.search) { setMode(m); setText(''); setAt(0); area.current?.focus({preventScroll: true}); } m.onSelect?.(); };
  const ask = () => { if (query && !busy) { onAsk?.(query); setText(''); setShown(false); } };
  const change = (v: string) => { setText(v); setAt(0); setShown(false); };
  const keys = (e: KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return;
    const direct = (e.metaKey || e.ctrlKey) && /^[1-9]$/.test(e.key) ? modes[Number(e.key) - 1] : undefined;
    if (direct) pick(direct);
    else if (mode && !text && e.key === 'Backspace') { setMode(undefined); setMenu(true); }
    else if (offered && e.key === 'ArrowDown') setOver(Math.min(modes.length - 1, over + 1));
    else if (offered && e.key === 'ArrowUp') { if (over < 0) return; setOver(over - 1); }
    else if (offered && over >= 0 && e.key === 'Enter') pick(modes[over]);
    else if (!text && !mode && modes.length > 0 && e.key === 'ArrowDown') { setMenu(true); setOver(0); }
    // Asking Siri comes after the last result.
    else if (listed && e.key === 'ArrowDown') setAt(Math.min(asks ? hits.length : hits.length - 1, at + 1));
    else if (listed && e.key === 'ArrowUp') setAt(Math.max(0, at - 1));
    else if (e.key === 'Enter' && !e.shiftKey) { if (hit) run(hit); else ask(); } else return;
    e.preventDefault();
  };
  const rest = hit && chosen === 0 && exact ? hit.title.slice(query.length) : '', suffix = !text ? '' : hit ? (chosen === 0 && exact ? `${rest} \u2014 Open` : ` \u2014 ${hit.title}`) : onAsk ? ' \u2014 Ask Siri' : '';
  return (
    <Overlay>
      {!chat && <div className="lg-scrim-clear" onPointerDown={() => onOpenChange(false)} />}
      <div ref={root} role="dialog" aria-label={chat ? 'Siri' : placeholder} tabIndex={-1} className="lg-ask" data-state={state} data-chat={chat || undefined}
        onPointerMove={(e) => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) setMenu(true); }} onPointerDown={(e) => { if (e.pointerType !== 'mouse') setMenu(true); }}>
        <div className="lg-ask-body" style={chat ? undefined : {height: height + 59}}>
          <Material thick radius={chat ? 32 : 43} smoothing={chat ? undefined : 1.4} optics={chat ? PANEL : FIELD} shade={chat ? [0.04, 0.62] : SHADE} />
          {chat ? (
            <div className="lg-ask-chat">
              <header><Glass as="button" type="button" interactive optics={KNOB} aria-label="Close" onClick={() => onOpenChange(false)}><Icons.close /></Glass>
                {onExpand && <Glass as="button" type="button" interactive optics={KNOB} aria-label="Open in Siri" onClick={onExpand}><Icons.expand /></Glass>}</header>
              <div ref={log} className="lg-ask-log" role="log" aria-live="polite" tabIndex={0} aria-label="Conversation">
                {messages.map((m, i) => <div key={i} data-from={m.from}>{m.content}</div>)}
                {busy && <div data-from="siri"><span className="lg-ask-busy" role="status" aria-label="Thinking">{[0, 1, 2, 3, 4, 5].map((i) => <i key={i} />)}</span></div>}
              </div>
              <form onSubmit={(e) => { e.preventDefault(); ask(); }}>
                {onAttach && <Glass as="button" type="button" interactive optics={KNOB} aria-label="Add" onClick={onAttach}><Icons.plus /></Glass>}
                <Glass className="lg-ask-reply" optics={KNOB}><label htmlFor={id} className="lg-sr">Ask Siri</label><input id={id} data-autofocus value={text} onChange={(e) => change(e.target.value)} placeholder="Ask Siri" autoComplete="off" enterKeyHint="send" /></Glass>
                {onDictate && <Glass as="button" type="button" interactive optics={KNOB} aria-label="Dictate" onClick={onDictate}><Icons.mic /></Glass>}
              </form>
            </div>
          ) : (
            <div className="lg-ask-field">
              {mode && <span className="lg-ask-mode lg-icon">{mode.icon}</span>}
              <AskText area={area} value={text} onValue={change} label={mode?.label ?? placeholder} placeholder={mode?.label ?? (offered && over >= 0 ? modes[over].label : placeholder)} suffix={suffix} onSize={(h) => setHeight(Math.min(135, Math.max(27, h)))} onKeyDown={keys}
                aria={{'aria-controls': listed ? `${id}-list` : undefined, 'aria-activedescendant': hit ? `${id}-${chosen}` : undefined}} />
              {onDictate && !text && <button type="button" aria-label="Dictate" onClick={onDictate}><Icons.mic strokeWidth={1.7} /></button>}
            </div>
          )}
        </div>
        {!chat && hits.length > 0 && !listed && (
          <Glass as="button" type="button" interactive optics={PILL} className="lg-ask-more" onClick={() => { setShown(true); setAt(0); area.current?.focus(); }}>
            <span>{hits.slice(0, 2).map((h) => <span key={h.id} className="lg-icon">{h.icon}</span>)}</span>Show Results
          </Glass>
        )}
        {offered && (
          <div className="lg-ask-list" role="menu" aria-label="Look in" onPointerLeave={() => setOver(-1)}>
            <Material thick radius={32} optics={PANEL} shade={PANE} />
            {modes.map((m, i) => <div key={m.id} role="menuitem" aria-keyshortcuts={`Meta+${i + 1}`} data-on={i === over || undefined} className="lg-ask-row lg-ask-place" onPointerMove={() => { if (i !== over) setOver(i); }} onClick={() => pick(m)}><span className="lg-icon">{m.icon}</span><span>{m.label}</span><small aria-hidden>{'\u2318'}{i + 1}</small></div>)}
          </div>
        )}
        {listed && (
          <div className="lg-ask-list" id={`${id}-list`} role="listbox" aria-label="Results">
            <Material thick radius={32} optics={PANEL} shade={PANE} />
            {hits.slice(0, 7).map((h, i) => <Row key={h.id} id={`${id}-${i}`} on={i === chosen} onEnter={() => setAt(i)} onPick={() => run(h)} icon={h.icon} title={h.title} note={h.subtitle} />)}
            {asks && <Row id={`${id}-ask`} on={chosen < 0} onEnter={() => setAt(hits.length)} onPick={ask} icon={<Icons.siri />} title={query} note="Ask Siri" />}
          </div>
        )}
      </div>
    </Overlay>
  );
}
const Row = ({id, on, onEnter, onPick, icon, title, note}: {id: string; on: boolean; onEnter: () => void; onPick: () => void; icon?: ReactNode; title: string; note?: string}) => (
  <div id={id} role="option" aria-selected={on} className={cx('lg-ask-row')} onPointerMove={() => { if (!on) onEnter(); }} onClick={onPick}><span className="lg-icon">{icon}</span><span>{title}</span>{note && <small>{note}</small>}</div>
);
