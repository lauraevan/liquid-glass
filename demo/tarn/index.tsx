import {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode} from 'react';
import {ContextMenu, LiquidGlassProvider, SegmentedControl, Window, type LauncherApp, type MenuEntry} from '../../src';
import {DOCKS, TarnDock} from './dock';
import {grain} from './glow';
import {Island} from './island';
import {Launcher} from './launcher';
import {FullPlayer} from './full';
import {Glyph, RoomContext, useRoom, useWall, type Room} from './parts';
import {Glowing} from './picker';
import {Face, lookOf, tall, useDeck, useOwnDeck, type Look} from './player';
import {useSprings} from './shape';
import {drag, set, tap, useTarn, useTicking, type TarnState} from './store';
import './player.css';
import './tarn.css';

export type Scene = 'tarn' | 'tarn-island' | 'tarn-dock' | 'tarn-player';

/** Keeps something around while it leaves. */
function useStay(open: boolean, ms: number): [boolean, boolean] { const [here, setHere] = useState(open); useEffect(() => { if (open) return setHere(true); const t = setTimeout(() => setHere(false), ms); return () => clearTimeout(t); }, [open, ms]); return [open || here, !open]; }

const COVERS: [string, Partial<TarnState>][] = [['Full Cover', {cover: 'full', colour: true}], ['Half Cover', {cover: 'half', colour: true}], ['Minimal', {cover: 'minimal', colour: false}], ['Vinyl', {cover: 'vinyl', colour: false}], ['Minimal Art Color', {cover: 'minimal', colour: true}], ['Vinyl Art Color', {cover: 'vinyl', colour: true}]];
function Floating({hide}: {hide: boolean}) {
  const room = useRoom(), deck = useDeck(), at = useTarn((s) => s.at), held = useTarn((s) => s.held), player = useTarn((s) => s.player), [stay, leaving] = useStay(player && !hide, 240);
  const cover = useTarn((s) => s.cover), colour = useTarn((s) => s.colour), compact = useTarn((s) => s.compact), square = useTarn((s) => s.square), lyrics = useTarn((s) => s.lyrics), look: Look = {cover, colour, compact, square, lyrics};
  const h = tall(look) * room.u, w = 292 * room.u, floor = room.h - 128 * room.u, low = 58 * room.u, el = useRef<HTMLDivElement>(null);
  const keep = (x: number, y: number): [number, number] => [Math.max(8, Math.min(room.w - w - 8, x)), Math.max(low, Math.min(Math.max(low, floor - h), y))];
  const [left, top] = at ? (held ? at : keep(...at)) : keep(room.touch ? (room.w - w) / 2 : room.w - w - 34 * room.u, Math.max(low, Math.min(96 * room.u, floor - h)));
  // It moves without React: a drag goes straight to the element, and letting go hands its speed to a spring.
  const place = ({x, y}: {x: number; y: number}) => { if (el.current) el.current.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`; };
  const springs = useSprings({x: left, y: top}, place, 0.4, 0.74), was = useRef(stay);
  useLayoutEffect(() => { if (held || !was.current) { springs.jump({x: left, y: top}); place({x: left, y: top}); } else springs.to({x: left, y: top}); was.current = stay; }, [left, top, held, stay]);
  if (!stay) return null;
  const plain = {compact: false, square: false, lyrics: false}, kind = lookOf(look);
  const menu: MenuEntry[] = [{label: 'Compact', checked: compact, onSelect: () => set({...plain, compact: !compact})}, {label: 'Squared', checked: kind === 'square', onSelect: () => set({...plain, square: !square})}, '-', ...COVERS.map(([label, v]) => ({label, checked: kind === v.cover && colour === v.colour, onSelect: () => set({...plain, ...v})})), '-', {label: 'Lyrics', checked: kind === 'lyrics', onSelect: () => set({...plain, lyrics: !lyrics})}, {label: 'Close', onSelect: () => set({player: false})}];
  const grab = (e: React.PointerEvent) => {
    if (e.button || (e.target as Element).closest('button, input')) return;
    const from = springs.read(), trail: [number, number, number][] = [];
    drag(e, (dx, dy, m) => { el.current?.setAttribute('data-held', ''); springs.jump({x: from.x + dx, y: from.y + dy}); trail.push([m.timeStamp, m.clientX, m.clientY]); if (trail.length > 5) trail.shift(); }, (dx, dy, moved) => {
      el.current?.removeAttribute('data-held');
      if (!moved) return;
      const [a, b] = [trail[0], trail[trail.length - 1]], ms = Math.max(8, b[0] - a[0]), vx = ((b[1] - a[1]) / ms) * 1000, vy = ((b[2] - a[2]) / ms) * 1000, x = from.x + dx, y = from.y + dy;
      if (y > room.h - 150 * room.u) {
        // Let go over the dock, it goes back into its widget.
        const o = el.current!.closest('.t-desk')!.getBoundingClientRect(), t = el.current!.closest('.t-desk')!.querySelector('[data-widget=music]')?.getBoundingClientRect();
        if (t) springs.to({x: t.left - o.left + t.width / 2 - w / 2, y: t.top - o.top + t.height / 2 - h / 2});
        return set({player: false, at: null});
      }
      const [tx, ty] = keep(x + vx * 0.16, y + vy * 0.16);
      springs.to({x: tx, y: ty}); springs.push({x: vx, y: vy}); set({at: [tx, ty]});
    });
  };
  return (
    <div className="t-floating" ref={el} data-out={leaving || undefined} style={{zIndex: 6}} onPointerDown={grab}>
      <ContextMenu items={menu}><Face deck={deck} look={look} onLyrics={() => set({compact: false, square: false, lyrics: !lyrics})} onExpand={() => set({full: true})} /></ContextMenu>
    </div>
  );
}
function AppWindow({name, order, onFront}: {name: string; order: number; onFront: () => void}) {
  const room = useRoom(), [at, setAt] = useState<[number, number]>([Math.max(12, room.w * 0.1 + order * 26), 76 * room.u + order * 24]), [from] = useState<[number, number]>([tap[0] - at[0], tap[1] - at[1]]), [to, setTo] = useState<[number, number] | null>(null), el = useRef<HTMLDivElement>(null);
  const w = Math.min(520, room.w - 24), h = Math.min(340, room.h * 0.5), gone = () => set((s) => ({windows: s.windows.filter((n) => n !== name)}));
  // It opens out of whatever was pressed, and goes down into the dock when put away.
  const leave = (down: boolean) => { const d = el.current!.closest('.t-desk')!, o = d.getBoundingClientRect(), t = d.querySelector('[data-widget=apps]')?.getBoundingClientRect(); setTo(down && t ? [t.left - o.left + t.width / 2 - at[0], t.top - o.top + t.height / 2 - at[1]] : [w / 2, h / 2]); setTimeout(gone, down ? 300 : 170); };
  return <div className="t-window" ref={el} style={{transform: `translate3d(${at[0]}px, ${at[1]}px, 0)`}} onPointerDown={(e) => { onFront(); if ((e.target as Element).closest('button') || !(e.target as Element).closest('.lg-titlebar')) return; let now = at; drag(e, (dx, dy) => { now = [Math.max(-200, Math.min(room.w - 80, at[0] + dx)), Math.max(8, Math.min(room.h - 160 * room.u, at[1] + dy))]; el.current!.style.transform = `translate3d(${now[0]}px, ${now[1]}px, 0)`; }, () => setAt(now)); }}>
    <div data-out={to ? (to[1] > h ? 'down' : 'away') : undefined} style={{transformOrigin: `${(to ?? from)[0]}px ${(to ?? from)[1]}px`}}><Window title={name} width={w} height={h} onClose={() => leave(false)} onMinimize={() => leave(true)}><div className="t-blank"><Glyph name={name} size={76} /><p>{name} goes here</p></div></Window></div></div>;
}
function Wall() {
  const wall = useWall(), strength = useTarn((s) => s.grain), dim = useTarn((s) => s.dim), [layers, setLayers] = useState([wall]);
  useEffect(() => { if (layers[layers.length - 1] === wall) return; setLayers((l) => [...l.slice(-1), wall]); const t = setTimeout(() => setLayers([wall]), 760); return () => clearTimeout(t); }, [wall]);
  return <div className="t-wall">{layers.map((l, i) => <i key={l} data-in={i ? '' : undefined} style={{background: l}} />)}<i style={{background: grain(), opacity: strength * 0.6}} /><i style={{background: '#000', opacity: dim}} /></div>;
}
const SHOW: [string, number, number, Look][] = (['full', 'half', 'square', 'lyrics', 'compact'] as const).map((k, i) => [k, [0, 0, 6, 1, 0][i], [54, 65, 23, 38, 40][i], {cover: k === 'half' ? 'half' : 'full', colour: true, compact: k === 'compact', square: k === 'square', lyrics: k === 'lyrics'}]);
function Sample({name, track, pos, look: first}: {name: string; track: number; pos: number; look: Look}) { const deck = useOwnDeck(track, pos), [look, setLook] = useState(first); return <div data-sample={name}><Face deck={deck} look={look} onLyrics={() => setLook((l) => ({...l, compact: false, square: false, lyrics: !l.lyrics}))} onExpand={() => set({full: true})} /></div>; }
const Gallery = () => <div className="t-gallery"><header><h3>Floating Music Player</h3><p>Pull it out of the island or the Dock,{' '}<br />in any of its looks. Now with lyrics.</p></header>{SHOW.map(([name, track, pos, look]) => <Sample key={name} {...{name, track, pos, look}} />)}</div>;

function Desk({scene, children}: {scene: Scene; children?: ReactNode}) {
  const room = useRoom(), popover = useTarn((s) => s.popover), launcher = useTarn((s) => s.launcher), full = useTarn((s) => s.full), windows = useTarn((s) => s.windows), widgets = useTarn((s) => s.widgets);
  const [glow, glowOut] = useStay(!!popover, 180), [warm, setWarm] = useState(false), [play, playOut] = useStay(full, 240), desk = scene === 'tarn', [x, setX] = useState(room.w / 2);
  useTicking();
  useEffect(() => { const t = document.querySelector('.t-desk')?.querySelector('[data-widget=glow]')?.getBoundingClientRect(), d = document.querySelector('.t-desk')?.getBoundingClientRect(); setX(t && d ? t.left - d.left + t.width * 0.36 : room.w / 2); }, [popover, room.w, widgets]);
  useEffect(() => () => set({popover: null, launcher: false, full: false, held: false}), []);
  // The launcher is built once things are quiet, so that it only has to be shown.
  useEffect(() => { if (!desk && scene !== 'tarn-dock') return; const t = setTimeout(() => setWarm(true), 1600); return () => clearTimeout(t); }, []);
  return (
    <>
      {scene === 'tarn-player' ? <><div className="t-paper" style={{'--speck': grain()} as CSSProperties} /><Gallery /></> : <Wall />}
      {scene === 'tarn-dock' && <div className="t-hint"><SegmentedControl options={Object.keys(DOCKS).map((v) => ({value: v, label: v}))} value={Object.entries(DOCKS).find(([, w]) => w === widgets)?.[0] as string} onChange={(v) => set({widgets: DOCKS[v]})} /></div>}
      {desk && windows.map((n, i) => <AppWindow key={n} name={n} order={i} onFront={() => { if (windows[windows.length - 1] !== n) set({windows: [...windows.filter((w) => w !== n), n]}); }} />)}
      {desk && <Floating hide={launcher} />}
      {(warm || launcher) && <Launcher open={launcher} />}
      {(desk || scene === 'tarn-dock') && <TarnDock key={scene} first={desk ? undefined : 'date'} />}
      {(desk || scene === 'tarn-island') && <Island first={!desk} />}
      {glow && <Glowing x={x} closing={glowOut} />}
      {play && <FullPlayer closing={playOut} />}
      {children}
    </>
  );
}
/** A small desktop of its own: an island at the top, a dock of widgets at the bottom, a player that floats, and room for apps. */
export function Tarn({scene, apps, children}: {scene: Scene; apps: LauncherApp[]; children?: ReactNode}) {
  const el = useRef<HTMLDivElement>(null), [size, setSize] = useState<[number, number]>();
  useLayoutEffect(() => { const fit = () => setSize([el.current!.clientWidth, el.current!.clientHeight]); fit(); const o = new ResizeObserver(fit); o.observe(el.current!); return () => o.disconnect(); }, []);
  const open = useCallback((name: string) => set((s) => (scene === 'tarn' ? {windows: [...s.windows.filter((w) => w !== name), name].slice(-5)} : {})), [scene]);
  const [w, h] = size ?? [1280, 800], touch = w < 760, u = touch ? Math.min(0.8, Math.max(0.68, w / 545)) : Math.min(1, Math.max(0.6, Math.min((w - 28) / 1189, h / 860)));
  const room = useMemo<Room>(() => ({u, w, h, touch, apps, open}), [u, w, h, touch, apps, open]);
  return <LiquidGlassProvider platform="macos" scheme="dark" contained className="t-desk" style={{'--u': `${u}px`} as CSSProperties}><div className="t-fit" onPointerDownCapture={(e) => { const o = el.current!.getBoundingClientRect(); tap[0] = e.clientX - o.left; tap[1] = e.clientY - o.top; }} ref={el} data-touch={touch || undefined}>{size && <RoomContext.Provider value={room}><Desk scene={scene}>{children}</Desk></RoomContext.Provider>}</div></LiquidGlassProvider>;
}
