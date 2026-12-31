import {useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode} from 'react';
import {ArrowLeft, ArrowRight, Cpu, MoonStar, Ellipsis, Settings, Shuffle, Sparkle, Thermometer} from 'lucide-react';
import {ContextMenu, type MenuEntry} from '../../src';
import {Cat, Forward, Mark, Pause, Play, Rewind} from './glyphs';
import {ABSTRACT, glow, picture} from './glow';
import {Marquee, Seek, useDeck} from './player';
import {Command, FOLDER, PanelBody, PANELS} from './panels';
import {Dial, Glyph, RoomContext, useRoom, useWall} from './parts';
import {useSprings} from './shape';
import {clock, drag, set, TRACKS, useNow, useTarn, WIDGETS, type WidgetId} from './store';

export const DOCKS: Record<string, WidgetId[]> = {Everyday: WIDGETS, Studio: ['clock', 'music', 'weather', 'glow', 'rings', 'date', 'apps', 'files', 'stack'], Business: ['date', 'clock', 'sales', 'weather', 'music', 'apps', 'files']};
const NAMES: Record<WidgetId, string> = {clock: 'Clock', music: 'Music', pet: 'Mochi', date: 'Calendar', stack: 'Recent files', apps: 'Folder', files: 'Tarn', focus: 'Focus', weather: 'Weather', glow: 'Glowing', rings: 'Sensors', sales: 'Sales'};
const WIDTHS: Partial<Record<WidgetId, number>> = {music: 276, focus: 274, weather: 172, sales: 262, rings: 183, glow: 226, stack: 101};
const LAP = 26, CURVE = 20, STACK = [3, 0, 4], ART = TRACKS.map((t) => t.art);

function MusicTile() {
  const deck = useDeck(), t = TRACKS[deck.track];
  return <><i key={t.title} className="t-cover" style={{background: t.art}} /><Marquee className="t-name">{t.title}</Marquee><Marquee className="t-by">{t.artist}</Marquee><div className="t-times"><span>{clock(deck.pos)}</span><span>{clock(t.length)}</span></div><Seek deck={deck} />
    <div className="t-four"><button type="button" aria-label="Shuffle" aria-pressed={deck.shuffle} onClick={deck.mix}><Shuffle /></button><button type="button" aria-label={deck.playing ? 'Pause' : 'Play'} onClick={deck.play}>{deck.playing ? <Pause size={11} /> : <Play size={12} />}</button><button type="button" aria-label="Previous" onClick={deck.previous}><Rewind size={22} /></button><button type="button" aria-label="Next" onClick={deck.next}><Forward size={22} /></button></div></>;
}
function DateTile() { const d = useNow(60000); return <><em>{d.toLocaleDateString('en', {weekday: 'short'})}</em><b>{d.getDate()}</b><span>{d.toLocaleDateString('en', {month: 'short'})}</span></>; }
function PetTile() { const [blink, setBlink] = useState(false); useEffect(() => { let a = 0; const b = setInterval(() => { setBlink(true); a = window.setTimeout(() => setBlink(false), 160); }, 3400); return () => { clearInterval(b); clearTimeout(a); }; }, []); return <Cat hat blink={blink} />; }
function FocusTile() {
  const f = useTarn((s) => s.focus);
  return <><strong>{f.running ? 'Focus' : f.left < f.length ? 'Paused' : 'Ready'}</strong><b>{clock(f.left)}</b><span className="t-pips" aria-hidden>{[0, 1, 2, 3].map((i) => <i key={i} data-on={i < f.sessions % 5 || undefined} />)}</span><p>Today<br />Sessions: {f.sessions}<br />Focus: {Math.floor(f.spent / 3600)}:{String(Math.floor(f.spent / 60) % 60).padStart(2, '0')}</p>
    <button type="button" aria-label="Reset" onClick={() => set({focus: {...f, left: f.length, running: false}})}><Ellipsis /></button><button type="button" aria-label={f.running ? 'Pause timer' : 'Start timer'} onClick={() => set({focus: {...f, running: !f.running}})}>{f.running ? <Pause size={9} /> : <Play size={11} />}</button></>;
}
function Ring({v, unit, colour, icon}: {v: number; unit: string; colour: string; icon: ReactNode}) { return <div className="t-ring" style={{color: colour}}><svg viewBox="0 0 100 100" aria-hidden><circle cx="50" cy="50" r="42" strokeOpacity=".18" /><circle cx="50" cy="50" r="42" pathLength={100} strokeDasharray={`${v} 100`} transform="rotate(-90 50 50)" /></svg>{icon}<b>{v}{unit}</b></div>; }
function RingsTile() { const [v, put] = useState([70, 45]); useEffect(() => { const t = setInterval(() => put([67 + Math.round(Math.random() * 5), 28 + Math.round(Math.random() * 36)]), 2600); return () => clearInterval(t); }, []); return <><Ring v={v[0]} unit="°" colour="#4bdc6a" icon={<Thermometer />} /><Ring v={v[1]} unit="%" colour="#4cc3f0" icon={<Cpu />} /></>; }
function GlowTile() {
  const wall = useTarn((s) => s.wall), go = (n: number) => set({wall: ABSTRACT[(Math.max(0, ABSTRACT.indexOf(wall)) + n + ABSTRACT.length) % ABSTRACT.length], rings: null}), [run, setRun] = useState(false);
  useEffect(() => { if (!run) return; const t = setInterval(() => set((s) => ({wall: ABSTRACT[(ABSTRACT.indexOf(s.wall) + 1) % ABSTRACT.length], rings: null})), 4000); return () => clearInterval(t); }, [run]);
  return <><span className="t-swatch" style={{background: glow(wall, true)}}><i /></span><div className="t-four"><button type="button" aria-label={run ? 'Stop changing' : 'Change by itself'} onClick={() => setRun(!run)}>{run ? <Pause size={8} /> : <Play size={9} />}</button><button type="button" aria-label="Wallpaper settings" onClick={() => set({popover: 'glow'})}><Settings /></button><button type="button" aria-label="Previous wallpaper" onClick={() => go(-1)}><ArrowLeft /></button><button type="button" aria-label="Next wallpaper" onClick={() => go(1)}><ArrowRight /></button></div></>;
}
function Tile({id}: {id: WidgetId}) {
  switch (id) {
    case 'clock': return <Dial seconds />; case 'music': return <MusicTile />; case 'pet': return <PetTile />; case 'date': return <DateTile />; case 'focus': return <FocusTile />; case 'rings': return <RingsTile />; case 'glow': return <GlowTile />;
    case 'stack': return <>{STACK.map((i) => <i key={i} style={{background: TRACKS[i].art}} />)}<i /></>;
    case 'apps': return <>{FOLDER.map((n) => <Glyph key={n} name={n} size={17} />)}</>;
    case 'files': return <span><Mark size={62} /></span>;
    case 'weather': return <><strong>New York</strong><b>12°</b><span>↑14° ↓8°</span><MoonStar /></>;
    case 'sales': return <><i><Sparkle fill="currentColor" /></i><table><tbody>{[['Orders', '1,569', '31%'], ['Active subs', '3,093', '10%'], ['Earnings', '$42,557', '31%']].map((r) => <tr key={r[0]}><th scope="row">{r[0]}</th><td>{r[1]}</td><td>↗ {r[2]}</td></tr>)}</tbody></table></>;
  }
}

/** The bar of widgets. What a widget opens grows out of the bar itself. */
export function TarnDock({first}: {/** A panel to start with. */ first?: WidgetId}) {
  const room = useRoom(), widgets = useTarn((s) => s.widgets), wall = useWall(), popover = useTarn((s) => s.popover);
  const [open, setOpen] = useState<WidgetId | null>(null), [body, setBody] = useState<{id: WidgetId; key: number; way: number}[]>([]), [wide, setWide] = useState(0), [ask, setAsk] = useState(false);
  const row = useRef<HTMLDivElement>(null), skin = useRef<HTMLDivElement>(null), panel = useRef<HTMLDivElement>(null), left = useRef<HTMLElement>(null), right = useRef<HTMLElement>(null), timer = useRef(0), n = useRef(0), geo = useRef({W: 0, k: 1});
  // With a pointer the whole bar is always in view, a little smaller if it has to be. With a finger it scrolls.
  const long = widgets.reduce((n, id) => n + (WIDTHS[id] ?? 85) + 13, 7), k = room.touch ? room.u : Math.min(room.u, (room.w - 28) / long), H = 105 * k, W = Math.min(wide || long * k, room.w - 16);
  geo.current = {W, k};
  // What shows through the dock is the wallpaper itself, so each part of it knows where in the room it lies.
  const side = (room.w - W) / 2, line = room.h - 114 * k;
  const springs = useSprings({x0: 0, x1: 100, h: 0}, ({x0, x1, h}) => {
    const {W, k} = geo.current, p = panel.current, e = Math.max(0, h), c = CURVE * k, px = (n: number) => `${n.toFixed(1)}px`;
    if (!p) return;
    Object.assign(p.style, {visibility: e < 0.5 ? 'hidden' : 'visible', transform: `translate3d(${px(x0)}, 0, 0)`, width: px(x1 - x0), height: px(e + LAP * k), boxShadow: x0 < 0.5 ? 'inset 1px 0 rgb(255 255 255 / .17)' : W - x1 < 0.5 ? 'inset -1px 0 rgb(255 255 255 / .17)' : 'none', backgroundPosition: `0 0, ${px(-side - x0)} ${px(e - line)}`});
    // The curves that fill the corners. Near an end of the bar they shrink away.
    ([[left.current, x0 - c, x0], [right.current, x1, W - x1]] as const).forEach(([el, x, room]) => { if (el) Object.assign(el.style, {transform: `translate3d(${px(x)}, 0, 0) scale(${Math.max(0, Math.min(1, room / (34 * k), e / (2 * c))).toFixed(3)})`, backgroundPosition: `0 0, 0 0, ${px(-side - x)} ${px(c - line)}`}); });
  }, 0.36, 0.74);
  useLayoutEffect(() => { const el = row.current!, fit = () => setWide(el.scrollWidth > el.clientWidth ? el.scrollWidth : [...el.children].reduce((w, c) => Math.max(w, (c as HTMLElement).offsetLeft + (c as HTMLElement).offsetWidth), 0) + 10 * geo.current.k); fit(); const o = new ResizeObserver(fit); [...el.children].forEach((c) => o.observe(c)); return () => o.disconnect(); }, [widgets, k]);
  const place = (id: WidgetId) => {
    const {W, k} = geo.current, tile = row.current?.querySelector<HTMLElement>(`[data-widget="${id}"]`), size = PANELS[id];
    if (!tile || !size) return null;
    const w = Math.min(size[0] * k, W), c = tile.offsetLeft - row.current!.scrollLeft + tile.offsetWidth / 2;
    let x = Math.max(0, Math.min(W - w, c - w / 2));
    // A panel that almost reaches the end of the bar goes all the way.
    if (x < 34 * k) x = 0; else if (W - w - x < 34 * k) x = W - w;
    return {x0: x, x1: x + w, h: size[1] * k};
  };
  useEffect(() => {
    if (!open) { springs.to({h: 0}); setBody((b) => b.slice(-1)); const t = setTimeout(() => setBody([]), 320); return () => clearTimeout(t); }
    const to = place(open);
    if (!to) return setOpen(null);
    const from = springs.read(), way = from.h < 2 ? 0 : Math.sign(to.x0 + to.x1 - from.x0 - from.x1);
    if (from.h < 2) springs.jump({x0: to.x0, x1: to.x1}); else springs.to({x0: to.x0, x1: to.x1});
    springs.to({h: to.h});
    const key = ++n.current;
    setBody((b) => [...b.slice(-1), {id: open, key, way}]);
    const t = setTimeout(() => setBody((b) => b.filter((o) => o.key === key)), 240);
    return () => clearTimeout(t);
  }, [open, k, W]);
  useLayoutEffect(() => { springs.jump({h: springs.read().h}); }, [W, k]);
  useEffect(() => { if (!first) return; const t = setTimeout(() => setOpen(first), 700); return () => clearTimeout(t); }, [first]);
  useEffect(() => { setOpen(null); }, [widgets]);
  useEffect(() => { if (popover) setOpen(null); }, [popover]);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (!(e.target as Element).closest?.('.t-dock')) setOpen(null); }, key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null); };
    document.addEventListener('pointerdown', away); document.addEventListener('keydown', key);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', key); };
  }, [open]);
  useEffect(() => () => clearTimeout(timer.current), []);
  const soon = (id: WidgetId | null, ms: number) => { clearTimeout(timer.current); timer.current = window.setTimeout(() => setOpen(id), ms); };
  const act = (id: WidgetId) => { clearTimeout(timer.current); if (id === 'glow') set((s) => ({popover: s.popover ? null : 'glow'})); else if (id === 'files') { set({launcher: true}); setOpen(null); } else if (PANELS[id]) setOpen(open === id ? null : id); };
  const menu: MenuEntry[] = [...Object.entries(DOCKS).map(([label, ids]) => ({label, checked: widgets === ids, onSelect: () => set({widgets: ids})})), '-', {label: 'Widgets', items: (Object.keys(NAMES) as WidgetId[]).map((id) => ({label: NAMES[id], checked: widgets.includes(id), onSelect: () => set((s) => ({widgets: s.widgets.includes(id) ? s.widgets.filter((x) => x !== id) : [...s.widgets, id]}))}))}, '-', {label: 'New Event…', onSelect: () => setAsk(true)}, {label: 'Wallpaper…', onSelect: () => set({popover: 'glow'})}];
  // The music widget comes off the bar as a floating player.
  const pull = (e: React.PointerEvent, id: WidgetId) => { if (id !== 'music' || (e.target as Element).closest('button:not(.t-open), input')) return; drag(e, (_x, _y, m) => { const o = skin.current!.closest('.t-desk')!.getBoundingClientRect(); setOpen(null); clearTimeout(timer.current); set({player: true, at: [m.clientX - o.left - 146 * k, m.clientY - o.top - 40 * k], held: true}); }, () => set({held: false})); };
  return (
    <RoomContext.Provider value={{...room, u: k}}><div className="t-dock" data-open={open ?? undefined} style={{width: W, height: H, '--u': `${k}px`, '--wall': picture(wall), '--room': `${room.w}px ${room.h}px`} as CSSProperties} onPointerLeave={(e) => { if (e.pointerType === 'mouse') soon(null, 180); }}>
      {ask && <Command onDone={() => setAsk(false)} />}
      <ContextMenu items={menu}>
        <div className="t-skin" ref={skin}>
          <div className="t-bar t-through" style={{backgroundPosition: `0 0, ${-side}px ${-line}px`}} />
          <div className="t-grow t-through" ref={panel} aria-hidden={!open || undefined}>{body.map((b, i) => <div key={b.key} data-out={i < body.length - 1 || !open || undefined} style={{width: Math.min(PANELS[b.id]![0] * k, W), marginLeft: Math.min(PANELS[b.id]![0] * k, W) / -2, height: PANELS[b.id]![1] * k, '--way': i < body.length - 1 ? -body[i + 1].way : b.way} as CSSProperties} role="group" aria-label={NAMES[b.id]}><PanelBody id={b.id} art={ART} /></div>)}</div>
          <i className="t-curve t-through" ref={left} /><i className="t-curve t-through" data-right="" ref={right} />
          <div className="t-tiles" ref={row} style={{height: H}} onScroll={() => { if (open && room.touch) setOpen(null); }}>
            {widgets.map((id) => <div key={id} data-widget={id} className="t-tile" onPointerDown={(e) => pull(e, id)} onPointerEnter={(e) => { if (e.pointerType === 'mouse' && !popover) soon(PANELS[id] ? id : null, open ? 60 : 130); }}><button type="button" className="t-open" aria-label={NAMES[id]} aria-expanded={PANELS[id] ? open === id : undefined} onClick={() => act(id)} /><Tile id={id} /></div>)}
          </div>
        </div>
      </ContextMenu>
    </div></RoomContext.Provider>
  );
}
