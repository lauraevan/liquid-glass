import {useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode} from 'react';
import {opticsAt} from '../core';
import {cx, Overlay, useGlass, useIsoLayoutEffect, useModal, usePresence} from './context';
import {Material} from './glass';
import {Icons} from './icons';
import {Menu} from './menus';
import {AskText, FIELD, PANE, PANEL, SHADE} from './siri';

export interface LauncherApp {
  id: string; name: string;
  /** Drawn 62 points wide in the grid. `<AppIcon size={62} />` fits. */
  icon: ReactNode;
  category?: string;
  /** Runs on the iPhone. These come last, under a heading of their own, and can be hidden. */
  phone?: boolean;
  onOpen?: () => void;
}
export interface AppLauncherProps {
  open: boolean; onOpenChange: (open: boolean) => void;
  apps: LauncherApp[];
  /** Ids of the apps used last, newest first. As many as fit make up the top row. */
  recent?: string[];
  /** The order of the categories. Without it they come as the apps first name them. */
  categories?: string[];
  defaultView?: 'grid' | 'list';
  /** Offers what was typed to Siri after the apps that match, or straight away when none does. */
  onAsk?: (text: string) => void;
  /** Backspace in the empty field leads here, the way back to Search or Ask. */
  onBack?: () => void;
  placeholder?: string;
  /** Siri's look, which macOS 27 uses while Siri is on: the black field on its own above a panel of dark glass. */
  siri?: boolean;
}

/** Names that start with the text first, then those with a later word that does, then those that contain at least three letters of it. */
const rank = (name: string, q: string) => { const n = name.toLowerCase(); return n.startsWith(q) ? 0 : n.split(/[\s-]+/).some((w) => w.startsWith(q)) ? 1 : q.length > 2 && n.includes(q) ? 2 : 3; };
const byName = (a: LauncherApp, b: LauncherApp) => a.name.localeCompare(b.name);

/** Every app on the Mac in one panel of glass: what the Apps icon in the Dock opens, and Command 1 in Search or Ask. */
export function AppLauncher({open, onOpenChange, apps, recent = [], categories: order = [], defaultView = 'grid', onAsk, onBack, placeholder = 'Applications', siri = false}: AppLauncherProps) {
  const {mounted, state} = usePresence(open, 190), {level} = useGlass();
  const root = useRef<HTMLDivElement>(null), field = useRef<HTMLInputElement & HTMLTextAreaElement>(null), [pane, setPane] = useState<HTMLDivElement | null>(null);
  const [text, setText] = useState(''), [category, setCategory] = useState<string>(), [view, setView] = useState(defaultView), [phones, setPhones] = useState(true), [at, setAt] = useState(-1), [cols, setCols] = useState(7);
  const id = useId(), chosen = useRef(false);
  useModal(root, open && mounted && !!pane, () => onOpenChange(false));
  useEffect(() => { if (open) { setText(''); setCategory(undefined); setAt(-1); } }, [open]);
  useIsoLayoutEffect(() => {
    if (!pane) return;
    const fit = () => setCols(Math.max(3, Math.min(7, Math.floor((pane.clientWidth - 40) / (pane.clientWidth < 500 ? 80 : 104)))));
    fit();
    const o = new ResizeObserver(fit);
    o.observe(pane);
    return () => o.disconnect();
  }, [pane]);
  useEffect(() => { pane?.scrollTo({top: 0}); }, [pane, text, view]);
  useEffect(() => { if (at >= 0) document.getElementById(`${id}-${at}`)?.scrollIntoView({block: 'nearest'}); }, [at, id]);
  if (!mounted) return null;

  // One category starts with its recent apps, all of them together go by name.
  const used = (a: LauncherApp) => { const i = recent.indexOf(a.id); return i < 0 ? recent.length : i; };
  const q = text.trim().toLowerCase(), visible = apps.filter((a) => (phones || !a.phone) && (!category || a.category === category));
  const found = q ? visible.filter((a) => rank(a.name, q) < 3).sort((a, b) => rank(a.name, q) - rank(b.name, q) || byName(a, b)) : [...visible].sort((a, b) => (category ? used(a) - used(b) : 0) || byName(a, b));
  const last = q || category ? [] : recent.map((r) => visible.find((a) => a.id === r)).filter((a) => !!a).slice(0, cols);
  const groups = [{id: 'recent', items: last}, {id: 'mac', items: found.filter((a) => !a.phone)}, {id: 'phone', title: 'iPhone Apps', items: found.filter((a) => a.phone)}].filter((g) => g.items.length);
  const flat = groups.flatMap((g) => g.items), asks = !!q && !!onAsk, count = flat.length + Number(asks);
  // Typing picks the best match, so Return opens it.
  const on = q && at < 0 ? 0 : Math.min(at, count - 1);
  const place = (c: string) => (order.includes(c) ? order.indexOf(c) : order.length);
  const categories = [...new Set(apps.filter((a) => (phones || !a.phone) && a.category).map((a) => a.category!))].sort((a, b) => place(a) - place(b));
  const list = view === 'list', across = list ? 1 : cols;

  const run = (a: LauncherApp) => { onOpenChange(false); a.onOpen?.(); };
  const pick = (i: number) => { if (i < 0) return; if (i < flat.length) run(flat[i]); else if (asks) { onOpenChange(false); onAsk(text.trim()); } };
  /** The menu hands the focus back to its button, which passes it on to the field, so that typing goes on. */
  const choose = (change: () => void) => { chosen.current = true; setAt(-1); change(); };
  const only = (c?: string) => { setCategory(c); setAt(-1); field.current?.focus({preventScroll: true}); };
  /** The app above or below: rows are cut short at the end of each group, so they are counted, not computed. */
  const step = (dir: 1 | -1) => {
    if (on < 0) return dir > 0 ? 0 : -1;
    const rows: number[][] = [];
    let n = 0;
    for (const g of groups) for (let i = 0; i < g.items.length; i += across) { rows.push(g.items.slice(i, i + across).map((_, k) => n + k)); n += rows[rows.length - 1].length; }
    if (asks) rows.push([n]);
    const row = rows.findIndex((r) => r.includes(on)), next = rows[row + dir], x = rows[row].indexOf(on);
    return next ? next[Math.min(x, next.length - 1)] : dir < 0 ? (q ? on : -1) : on;
  };
  const keys = (e: KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'ArrowDown') setAt(step(1));
    else if (e.key === 'ArrowUp') setAt(step(-1));
    else if (e.key === 'ArrowRight' && !list && on >= 0 && !e.shiftKey && !e.metaKey && !e.altKey) setAt(Math.min(count - 1, on + 1));
    else if (e.key === 'ArrowLeft' && !list && on >= 0 && !e.shiftKey && !e.metaKey && !e.altKey) setAt(Math.max(0, on - 1));
    else if (e.key === 'Enter') pick(on);
    else if (e.key === 'Backspace' && !text && category) only();
    else if (e.key === 'Backspace' && !text && onBack) onBack();
    else return;
    e.preventDefault();
  };
  // Measured on macOS 27: the tone of any panel, over a deeper blur.
  const own = opticsAt(level, 'panel'), optics = {...own, frost: own.frost + 6.5};
  // Siri's field finishes the word and says what Return does.
  const best = on >= 0 && q ? flat[on] : undefined, suffix = !q ? '' : !best ? (asks ? ' \u2014 Ask Siri' : '') : best.name.toLowerCase().startsWith(text.toLowerCase()) ? `${best.name.slice(text.length)} \u2014 Open` : ` \u2014 ${best.name}`;
  let n = 0;
  return (
    <Overlay>
      <div className="lg-scrim-clear" onPointerDown={() => onOpenChange(false)} />
      <div ref={root} role="dialog" aria-label={placeholder} tabIndex={-1} className="lg-apps" data-state={state} data-siri={siri || undefined} data-scheme={siri ? 'dark' : undefined}>
        {!siri && <Material radius={28} optics={optics} />}
        <div className="lg-apps-body">
          <div className={cx('lg-apps-field', siri && 'lg-ask-field')}>
            {siri && <Material thick radius={43} smoothing={1.4} optics={FIELD} shade={SHADE} />}
            <Icons.apps />
            {category && <button type="button" className="lg-apps-token" aria-label={`Show all, not only ${category}`} onClick={() => only()}>{category}</button>}
            {siri ? <AskText area={field} value={text} label={placeholder} placeholder={category ? undefined : placeholder} suffix={suffix} onValue={(v) => { setText(v.replace(/\n/g, ' ')); setAt(-1); }} onKeyDown={keys} onFocus={() => { chosen.current = false; }}
              aria={{role: 'combobox', 'aria-expanded': true, 'aria-controls': `${id}-list`, 'aria-activedescendant': on >= 0 ? `${id}-${on}` : undefined}} />
            : <input ref={field} data-autofocus role="combobox" value={text} aria-label={placeholder} placeholder={category ? undefined : placeholder} autoComplete="off" spellCheck={false} enterKeyHint="go"
              aria-expanded aria-controls={`${id}-list`} aria-activedescendant={on >= 0 ? `${id}-${on}` : undefined} onFocus={() => { chosen.current = false; }} onChange={(e) => { setText(e.target.value); setAt(-1); }} onKeyDown={keys} />}
            <Menu align="end" label="View" scheme={siri ? 'dark' : undefined} items={[{label: 'Grid', checked: !list, onSelect: () => choose(() => setView('grid'))}, {label: 'List', checked: list, onSelect: () => choose(() => setView('list'))}, ...(apps.some((a) => a.phone) ? ['-' as const, {label: 'Show iPhone Apps', checked: phones, onSelect: () => choose(() => setPhones(!phones))}] : [])]}>
              <button type="button" aria-label="More" onFocus={() => { if (chosen.current) { chosen.current = false; field.current?.focus({preventScroll: true}); } }}><Icons.more /></button>
            </Menu>
          </div>
          <div className="lg-apps-main">
          {siri && <Material thick className="lg-apps-glass" radius={28} optics={PANEL} shade={PANE} />}
          <div className="lg-apps-sheet">
          {categories.length > 0 && !category && !q && <div className="lg-apps-chips" role="group" aria-label="Categories">{categories.map((c) => <button key={c} type="button" onClick={() => only(c)}><span>{c}</span></button>)}</div>}
          <div ref={setPane} className="lg-apps-pane" id={`${id}-list`} role="listbox" aria-label="Apps" data-view={view} style={{'--cols': cols} as React.CSSProperties} key={category ?? ''}>
            {groups.map((g) => (
              <div key={g.id} role="group" aria-label={g.title ?? (g.id === 'recent' ? 'Recent' : 'All')} className="lg-apps-group">
                {g.title && <h3>{g.title}</h3>}
                {g.items.map((a) => { const i = n++; return (
                  <div key={a.id} id={`${id}-${i}`} role="option" aria-selected={i === on} aria-label={a.name} className="lg-apps-item" onClick={() => run(a)}><span aria-hidden>{a.icon}</span><span>{a.name}</span></div>
                ); })}
              </div>
            ))}
            {!flat.length && !asks && <p className="lg-apps-none">No Apps Found</p>}
            {asks && <div id={`${id}-${n}`} role="option" aria-selected={n === on} className={cx('lg-ask-row', 'lg-apps-ask')} onClick={() => pick(flat.length)}><span className="lg-icon"><Icons.siri /></span><span>{text.trim()}</span><small>Ask Siri</small></div>}
          </div>
          </div>
          </div>
        </div>
      </div>
    </Overlay>
  );
}
