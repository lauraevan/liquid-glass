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
import {drag, set, useTarn, useTicking, type TarnState} from './store';
import './player.css';
import './tarn.css';

export type Scene = 'tarn' | 'tarn-island' | 'tarn-dock' | 'tarn-player';

/** Keeps something around while it leaves. */
function useStay(open: boolean, ms: number): [boolean, boolean] { const [here, setHere] = useState(open); useEffect(() => { if (open) return setHere(true); const t = setTimeout(() => setHere(false), ms); return () => clearTimeout(t); }, [open, ms]); return [open || here, !open]; }

const COVERS: [string, Partial<TarnState>][] = [['Full Cover', {cover: 'full', colour: true}], ['Half Cover', {cover: 'half', colour: true}], ['Minimal', {cover: 'minimal', colour: false}], ['Vinyl', {cover: 'vinyl', colour: false}], ['Minimal Art Color', {cover: 'minimal', colour: true}], ['Vinyl Art Color', {cover: 'vinyl', colour: true}]];
function Floating({hide}: {hide: boolean}) {
  const room = useRoom(), deck = useDeck(), at = useTarn((s) => s.at), player = useTarn((s) => s.player), [stay, leaving] = useStay(player && !hide, 220);
  const cover = useTarn((s) => s.cover), colour = useTarn((s) => s.colour), compact = useTarn((s) => s.compact), square = useTarn((s) => s.square), lyrics = useTarn((s) => s.lyrics), look: Look = {cover, colour, compact, square, lyrics};
  const [front, setFront] = useState(true), h = tall(look) * room.u, w = 292 * room.u, floor = room.h - 128 * room.u, low = 58 * room.u;
  const x = at ? at[0] : room.touch ? (room.w - w) / 2 : room.w - w - 34 * room.u, y = at ? at[1] : Math.max(low, Math.min(96 * room.u, floor - h));
  const left = Math.max(8, Math.min(room.w - w - 8, x)), top = Math.max(low, Math.min(Math.max(low, floor - h), y));
  if (!stay) return null;
  const plain = {compact: false, square: false, lyrics: false}, kind = lookOf(look);
  const menu: MenuEntry[] = [{label: 'Compact', checked: compact, onSelect: () => set({...plain, compact: !compact})}, {label: 'Squared', checked: kind === 'square', onSelect: () => set({...plain, square: !square})}, '-', ...COVERS.map(([label, v]) => ({label, checked: kind === v.cover && colour === v.colour, onSelect: () => set({...plain, ...v})})), '-', {label: 'Lyrics', checked: kind === 'lyrics', onSelect: () => set({...plain, lyrics: !lyrics})}, '-', {label: 'Above All Windows', checked: front, onSelect: () => setFront(!front)}, '-', {label: 'Close Player', onSelect: () => set({player: false})}];
  return (
    <div className="t-floating" data-out={leaving || undefined} style={{transform: `translate(${left}px, ${top}px)`, zIndex: front ? 6 : 1}}
      onPointerDown={(e) => { if (e.button || (e.target as Element).closest('button, input')) return; drag(e, (dx, dy) => set({at: [left + dx, top + dy]}), (_dx, dy, moved) => { if (moved && top + dy > room.h - 150 * room.u) set({player: false, at: null}); }); }}>
      <ContextMenu items={menu}><Face deck={deck} look={look} onLyrics={() => set({compact: false, square: false, lyrics: !lyrics})} onExpand={() => set({full: true})} /></ContextMenu>
    </div>
  );
}
function AppWindow({name, order, onFront}: {name: string; order: number; onFront: () => void}) {
  const room = useRoom(), [at, setAt] = useState<[number, number]>([Math.max(12, room.w * 0.1 + order * 26), 76 * room.u + order * 24]);
  return <div className="t-window" style={{transform: `translate(${at[0]}px, ${at[1]}px)`}} onPointerDown={(e) => { onFront(); if ((e.target as Element).closest('button') || !(e.target as Element).closest('.lg-titlebar')) return; drag(e, (dx, dy) => setAt([Math.max(-200, Math.min(room.w - 80, at[0] + dx)), Math.max(8, Math.min(room.h - 160 * room.u, at[1] + dy))])); }}>
    <Window title={name} width={Math.min(520, room.w - 24)} height={Math.min(340, room.h * 0.5)} onClose={() => set((s) => ({windows: s.windows.filter((w) => w !== name)}))} onMinimize={() => set((s) => ({windows: s.windows.filter((w) => w !== name)}))}><div className="t-blank"><Glyph name={name} size={76} /><p>{name} goes here</p></div></Window></div>;
}
function Wall() {
  const wall = useWall(), strength = useTarn((s) => s.grain), dim = useTarn((s) => s.dim), [layers, setLayers] = useState([wall]);
  useEffect(() => { if (layers[layers.length - 1] === wall) return; setLayers((l) => [...l.slice(-1), wall]); const t = setTimeout(() => setLayers([wall]), 460); return () => clearTimeout(t); }, [wall]);
  return <div className="t-wall">{layers.map((l, i) => <i key={l.slice(0, 40) + l.length} data-in={i ? '' : undefined} style={{background: l}} />)}<i style={{background: grain(), opacity: strength * 0.42}} /><i style={{background: '#000', opacity: dim}} /></div>;
}
const SHOW: [string, number, number, Look][] = (['full', 'half', 'square', 'lyrics', 'compact'] as const).map((k, i) => [k, [0, 0, 6, 1, 0][i], [54, 65, 23, 38, 40][i], {cover: k === 'half' ? 'half' : 'full', colour: true, compact: k === 'compact', square: k === 'square', lyrics: k === 'lyrics'}]);
function Sample({name, track, pos, look: first}: {name: string; track: number; pos: number; look: Look}) { const deck = useOwnDeck(track, pos), [look, setLook] = useState(first); return <div data-sample={name}><Face deck={deck} look={look} onLyrics={() => setLook((l) => ({...l, compact: false, square: false, lyrics: !l.lyrics}))} onExpand={() => set({full: true})} /></div>; }
const Gallery = () => <div className="t-gallery"><header><h3>Floating Music Player</h3><p>Pull it out of the island or the Dock,{' '}<br />in any of its looks. Now with lyrics.</p></header>{SHOW.map(([name, track, pos, look]) => <Sample key={name} {...{name, track, pos, look}} />)}</div>;

function Desk({scene, children}: {scene: Scene; children?: ReactNode}) {
  const room = useRoom(), popover = useTarn((s) => s.popover), launcher = useTarn((s) => s.launcher), full = useTarn((s) => s.full), windows = useTarn((s) => s.windows), widgets = useTarn((s) => s.widgets);
  const [glow, glowOut] = useStay(!!popover, 180), [apps, appsOut] = useStay(launcher, 200), [play, playOut] = useStay(full, 240), desk = scene === 'tarn', [x, setX] = useState(room.w / 2);
  useTicking();
  useEffect(() => { const t = document.querySelector('.t-desk')?.querySelector('[data-widget=glow]')?.getBoundingClientRect(), d = document.querySelector('.t-desk')?.getBoundingClientRect(); setX(t && d ? t.left - d.left + t.width * 0.36 : room.w / 2); }, [popover, room.w, widgets]);
  useEffect(() => () => set({popover: null, launcher: false, full: false}), []);
  return (
    <>
      {scene === 'tarn-player' ? <><div className="t-paper" style={{'--speck': grain()} as CSSProperties} /><Gallery /></> : <Wall />}
      {scene === 'tarn-dock' && <div className="t-hint"><SegmentedControl options={Object.keys(DOCKS).map((v) => ({value: v, label: v}))} value={Object.entries(DOCKS).find(([, w]) => w === widgets)?.[0] as string} onChange={(v) => set({widgets: DOCKS[v]})} /></div>}
      {desk && windows.map((n, i) => <AppWindow key={n} name={n} order={i} onFront={() => { if (windows[windows.length - 1] !== n) set({windows: [...windows.filter((w) => w !== n), n]}); }} />)}
      {desk && <Floating hide={launcher} />}
      {apps && <Launcher closing={appsOut} />}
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
  return <LiquidGlassProvider platform="macos" scheme="dark" contained className="t-desk" style={{'--u': `${u}px`} as CSSProperties}><div className="t-fit" ref={el} data-touch={touch || undefined}>{size && <RoomContext.Provider value={room}><Desk scene={scene}>{children}</Desk></RoomContext.Provider>}</div></LiquidGlassProvider>;
}
