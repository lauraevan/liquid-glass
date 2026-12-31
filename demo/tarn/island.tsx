import {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {CopyIcon, GearSixIcon, HouseIcon, ImageSquareIcon, TimerIcon, TrayIcon} from '@phosphor-icons/react';
import {Check, Files, Inbox, Maximize2, Shuffle, X} from 'lucide-react';
import {SegmentedControl, Toggle} from '../../src';
import {DOCKS} from './dock';
import {Forward, Night, Pause, Play, Rewind} from './glyphs';
import {FocusPanel} from './panels';
import {Dial, Glyph, MonthDots, useRoom} from './parts';
import {Bars, Marquee, Seek, useDeck} from './player';
import {useSprings} from './shape';
import {clock, copy, drag, set, TRACKS, useTarn} from './store';

type Tab = 'Home' | 'Shelf' | 'Clipboard' | 'Timer' | 'Settings';
const LEFT: [Tab, typeof HouseIcon][] = [['Home', HouseIcon], ['Shelf', TrayIcon], ['Clipboard', CopyIcon], ['Timer', TimerIcon]];
const SIX = ['VS Code', 'Netflix', 'Figma', 'Spotify', 'Cursor', 'Arc'];

function Tune({onPull}: {onPull: (e: React.PointerEvent) => void}) {
  const deck = useDeck(), t = TRACKS[deck.track];
  return (
    <section className="t-notch-tune" aria-label="Music" onPointerDown={onPull}><i key={t.title} style={{background: t.art}} /><i key={t.album} className="t-cover" style={{background: t.art}} /><b>{t.artist}</b><span>{t.album}</span><Marquee>{t.title}</Marquee>
      <div className="t-times"><span>{clock(deck.pos)}</span><span>-{clock(t.length - deck.pos)}</span></div><Seek deck={deck} />
      <div className="t-controls" onPointerDown={(e) => e.stopPropagation()}><button type="button" aria-label="Shuffle" aria-pressed={deck.shuffle} data-dim={!deck.shuffle || undefined} onClick={deck.mix}><Shuffle /></button><button type="button" aria-label="Previous" onClick={deck.previous}><Rewind size={17} /></button><button type="button" aria-label={deck.playing ? 'Pause' : 'Play'} onClick={deck.play}>{deck.playing ? <Pause size={12.5} /> : <Play size={13} />}</button><button type="button" aria-label="Next" onClick={deck.next}><Forward size={17} /></button><button type="button" aria-label="Full screen" data-small="" onClick={() => set({full: true})}><Maximize2 /></button></div>
    </section>
  );
}
function Shelf() {
  const shelf = useTarn((s) => s.shelf);
  return shelf.length ? <ul className="t-shelf">{shelf.map((f, i) => <li key={f.name + i}><a href={f.url} download={f.name} draggable><Files /><span>{f.name}</span></a><button type="button" aria-label={`Remove ${f.name}`} onClick={() => { if (f.url) URL.revokeObjectURL(f.url); set((s) => ({shelf: s.shelf.filter((_, j) => j !== i)})); }}><X /></button></li>)}</ul> : <p className="t-empty"><Inbox />Drop files here to keep them at hand</p>;
}
function Clips() { const clips = useTarn((s) => s.clips); return <ul className="t-clips">{clips.map((c) => <li key={c}><button type="button" onClick={() => copy(c)}>{/^#[0-9a-f]{6}$/i.test(c) && <i style={{background: c}} />}{c}</button></li>)}</ul>; }
function Settle() {
  const widgets = useTarn((s) => s.widgets), player = useTarn((s) => s.player), grain = useTarn((s) => s.grain), at = Object.entries(DOCKS).find(([, w]) => w === widgets)?.[0];
  return <div className="t-settle"><div>Dock<SegmentedControl size="small" options={Object.keys(DOCKS).map((v) => ({value: v, label: v}))} value={at as string} onChange={(v) => set({widgets: DOCKS[v]})} /></div><div>Floating player<Toggle aria-label="Floating player" checked={player} onChange={(o) => set({player: o})} /></div><div>Film grain<Toggle aria-label="Film grain" checked={grain > 0} onChange={(o) => set({grain: o ? 0.66 : 0})} /></div></div>;
}

/** Rests at the top edge as a small pill, says a word now and then, and opens into a tray of widgets. */
export function Island({first}: {/** Opens by itself. */ first?: boolean}) {
  const room = useRoom(), note = useTarn((s) => s.note), track = useTarn((s) => s.track), playing = useTarn((s) => s.playing), k = room.u;
  const [open, setOpen] = useState(false), [near, setNear] = useState(false), [tab, setTab] = useState<Tab>('Home'), [song, setSong] = useState(false), [over, setOver] = useState(false);
  const host = useRef<HTMLDivElement>(null), black = useRef<HTMLElement>(null), pill = useRef<HTMLButtonElement>(null), notch = useRef<HTMLDivElement>(null), ears = useRef<HTMLElement[]>([]), timer = useRef(0), seen = useRef(track);
  const W = Math.min(1070 * k, room.w - 24 * k), slim = W < 1000 * k, FULL = W + 20 * k, H = (slim ? (tab === 'Home' ? 418 : 262) : 232) * k;
  const word = note ?? (song ? TRACKS[track].title : null);
  const geo = useRef({FULL, W, H, k}); geo.current = {FULL, W, H, k};
  const springs = useSprings({w: 138 * k, h: 40 * k, y: 6 * k, q: 20 * k}, ({w, h, y, q}) => {
    // Only the black shape changes size. What lies on it is drawn once, then grown and faded as a whole.
    const {FULL, W, H, k} = geo.current, x = (FULL - w) / 2, p = Math.max(0, (h - 44 * k) / (H - 44 * k)), px = (n: number) => `${n.toFixed(1)}px`, top = Math.max(0, Math.min(q, h / 2)), foot = Math.min(27 * k, h / 2), ear = Math.max(0, -q / (9 * k)).toFixed(3);
    if (!black.current || !pill.current || !notch.current) return;
    Object.assign(black.current.style, {width: px(w), height: px(h), transform: `translate3d(${px(x)}, ${px(y)}, 0)`, borderRadius: `${px(top)} ${px(top)} ${px(foot)} ${px(foot)}`});
    Object.assign(notch.current.style, {visibility: p < 0.04 ? 'hidden' : 'visible', opacity: String(Math.min(1, Math.max(0, (p - 0.22) / 0.5))), transform: `translate3d(0, ${px(y)}, 0) scale(${(w / W).toFixed(4)})`});
    Object.assign(pill.current.style, {opacity: String(Math.max(0, 1 - p * 5)), transform: `translate3d(0, ${px(Math.min(2 * k, (h - 40 * k) / 2))}, 0) scale(${(1 + Math.min(0.5, p * 1.5)).toFixed(3)})`});
    ears.current.forEach((e, i) => { if (e) e.style.transform = `translate3d(${px(i ? x + w - 0.5 : x - 9 * k + 0.5)}, 0, 0) scale(${ear})`; });
  }, 0.38, 0.72);
  useLayoutEffect(() => {
    if (open) springs.to({w: W, h: H, y: 0, q: -9 * k});
    else { const w = (word ? 300 : near ? 152 : 138) * k, h = (word ? 44 : near ? 44 : 40) * k; springs.to({w, h, y: 6 * k, q: h / 2}); }
  }, [open, near, !!word, W, H, k]);
  // The new song's name shows for a moment.
  useEffect(() => { if (seen.current === track) return; seen.current = track; setSong(true); const t = setTimeout(() => setSong(false), 1800); return () => clearTimeout(t); }, [track]);
  useEffect(() => { if (!first) return; const t = setTimeout(() => setOpen(true), 650); return () => clearTimeout(t); }, [first]);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (!host.current?.contains(e.target as Node)) setOpen(false); }, key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', away); document.addEventListener('keydown', key);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', key); };
  }, [open]);
  useEffect(() => () => clearTimeout(timer.current), []);
  const soon = (o: boolean, ms: number) => { clearTimeout(timer.current); timer.current = window.setTimeout(() => setOpen(o), ms); };
  const pull = (e: React.PointerEvent) => { if ((e.target as Element).closest('button, input')) return; drag(e, (_x, _y, m) => { const o = host.current!.closest('.t-desk')!.getBoundingClientRect(); setOpen(false); set({player: true, at: [m.clientX - o.left - 146 * k, m.clientY - o.top - 40 * k], held: true}); }, () => set({held: false})); };
  return (
    <div className="t-island" ref={host} data-open={open || undefined} data-slim={slim || undefined} style={{width: FULL}}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') { setNear(true); soon(true, 160); } }} onPointerLeave={(e) => { if (e.pointerType === 'mouse') { setNear(false); soon(false, 240); } }}
      onDragOver={(e) => { if (!e.dataTransfer.types.includes('Files')) return; e.preventDefault(); clearTimeout(timer.current); setTab('Shelf'); setOpen(true); setOver(true); }} onDragLeave={() => setOver(false)}
      onDrop={(e) => { if (!e.dataTransfer.files.length) return; e.preventDefault(); setOver(false); const add = [...e.dataTransfer.files].map((f) => ({name: f.name, url: URL.createObjectURL(f)})); set((s) => ({shelf: [...add, ...s.shelf]})); }}>
      <div className="t-island-skin" style={{height: H + 30 * k}}>
        <i className="t-black" ref={black} /><i className="t-ear" ref={(e) => { ears.current[0] = e!; }} /><i className="t-ear" data-right="" ref={(e) => { ears.current[1] = e!; }} />
        <button type="button" className="t-pill" ref={pill} aria-label="Open the island" aria-expanded={open} tabIndex={open ? -1 : 0} style={{width: (word ? 300 : 138) * k}} onClick={() => { clearTimeout(timer.current); setOpen(true); }}><Dial small /><span aria-live="polite">{word}</span>{note ? <Check /> : <Bars on={playing} />}</button>
        <div className="t-notch" ref={notch} style={{width: W, height: H}} inert={!open} data-over={over || undefined}>
          <nav>{LEFT.map(([t, I]) => <button type="button" key={t} aria-label={t} aria-pressed={tab === t} onClick={() => setTab(t)}><I weight="fill" /></button>)}<span /><button type="button" aria-label="Wallpaper" onClick={() => { set({popover: 'glow'}); setOpen(false); }}><ImageSquareIcon weight="fill" /></button><button type="button" aria-label="Settings" aria-pressed={tab === 'Settings'} onClick={() => setTab('Settings')}><GearSixIcon weight="fill" /></button></nav>
          <div key={tab} data-tab={tab}>{tab === 'Home' ? <>
            <Tune onPull={pull} /><div className="t-six">{SIX.map((n) => <button type="button" key={n} aria-label={n} onClick={() => { setOpen(false); room.open(n); }}><Glyph name={n} size={50.5} /></button>)}</div>
            <section aria-label="Days left"><MonthDots /></section><section className="t-say" aria-label="Weather"><p>12° <i>now in</i> New York <i>feels</i> 11° <Night /> Clear</p></section></>
            : tab === 'Shelf' ? <Shelf /> : tab === 'Clipboard' ? <Clips /> : tab === 'Timer' ? <FocusPanel /> : <Settle />}</div>
        </div>
      </div>
    </div>
  );
}
