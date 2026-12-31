import {useEffect, useRef, useState, useSyncExternalStore} from 'react';
import {ALBUMS} from '../art';

export type Cover = 'full' | 'half' | 'minimal' | 'vinyl';
export type WidgetId = 'clock' | 'music' | 'pet' | 'date' | 'stack' | 'apps' | 'files' | 'focus' | 'weather' | 'glow' | 'rings' | 'sales';
export interface Track {title: string; artist: string; album: string; art: string; length: number}
export interface TarnState {
  track: number; playing: boolean; pos: number; volume: number; shuffle: boolean;
  /** The player that floats on the desktop. `null` for where it opens by itself. */
  player: boolean; /** Under a finger right now. */ held: boolean; at: [number, number] | null; cover: Cover; colour: boolean; compact: boolean; square: boolean; lyrics: boolean; full: boolean;
  wall: string; grain: number; dim: number; rings: string | null;
  widgets: WidgetId[]; popover: WidgetId | null; launcher: boolean; windows: string[];
  focus: {length: number; left: number; running: boolean; sessions: number; spent: number};
  clips: string[]; shelf: {name: string; url?: string}[]; note: string | null;
}
const LENGTHS = [434, 203, 217, 323, 325, 156, 214, 241];
/** Paintings stand in for records. There is no sound: hook `playing`, `pos` and `track` up to a player of your own. */
export const TRACKS: Track[] = ALBUMS.map((a, i) => ({title: a.title, artist: a.artist, album: ['Giverny', 'Haystacks', 'Sunday', 'Arles', 'Thirty-Six Views', 'Yellow House', 'Munich', 'Chatou'][i], art: a.art, length: LENGTHS[i]}));
export const LYRICS = ['The morning opens wide', 'Slow light on the water', '♪', 'I left the window open', 'to hear the colours talk', 'We drift where the river bends', 'Every shadow turning blue', '♪', 'Hold on to the afternoon', 'before it runs like paint', 'We drift where the river bends', 'and nobody calls us home'];
export const WIDGETS: WidgetId[] = ['clock', 'music', 'pet', 'date', 'stack', 'apps', 'files', 'focus'];

let state: TarnState = {
  track: 5, playing: true, pos: 54, volume: 0.6, shuffle: false,
  player: true, held: false, at: null, cover: 'minimal', colour: false, compact: false, square: false, lyrics: false, full: false,
  wall: 'Silk', grain: 0.66, dim: 0, rings: null,
  widgets: WIDGETS, popover: null, launcher: false, windows: [],
  focus: {length: 1500, left: 1500, running: false, sessions: 0, spent: 0},
  clips: ['The strokes settle into light', '#8a3fd1', 'tarn.example/desktop'], shelf: [], note: null,
};
const heard = new Set<() => void>();
export const get = () => state;
export function set(change: Partial<TarnState> | ((s: TarnState) => Partial<TarnState>)) { state = {...state, ...(typeof change === 'function' ? change(state) : change)}; heard.forEach((f) => f()); }
const listen = (f: () => void) => { heard.add(f); return () => { heard.delete(f); }; };
/** Renders again only when the part it asks for changes. */
export const useTarn = <T,>(pick: (s: TarnState) => T): T => useSyncExternalStore(listen, () => pick(state));

export const skip = (n: number) => set((s) => ({track: s.shuffle && n > 0 ? (s.track + 1 + Math.floor(Math.random() * (TRACKS.length - 1))) % TRACKS.length : (s.track + n + TRACKS.length) % TRACKS.length, pos: 0}));
/** The back button starts the song again first, unless it has only just begun. */
export const back = () => (state.pos > 4 ? set({pos: 0}) : skip(-1));
let hush = 0;
/** A short word in the island. */
export const say = (note: string) => { clearTimeout(hush); set({note}); hush = window.setTimeout(() => set({note: null}), 1600); };
export const copy = (text: string) => { navigator.clipboard?.writeText(text).catch(() => {}); set((s) => ({clips: [text, ...s.clips.filter((c) => c !== text)].slice(0, 6)})); say('Copied'); };

/** One second at a time, for the song and the focus timer. */
export function useTicking() {
  useEffect(() => {
    const t = setInterval(() => {
      const s = state;
      if (s.playing) { if (s.pos + 1 >= TRACKS[s.track].length) skip(1); else set({pos: s.pos + 1}); }
      if (s.focus.running) {
        const done = s.focus.left <= 1;
        set({focus: {...s.focus, left: done ? s.focus.length : s.focus.left - 1, running: !done, sessions: s.focus.sessions + Number(done), spent: s.focus.spent + 1}});
        if (done) say('Focus done');
      }
    }, 1000);
    return () => clearInterval(t);
  }, []);
}
export function useNow(every = 1000) {
  const [now, set] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => set(new Date()), every); return () => clearInterval(t); }, [every]);
  return now;
}
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** Where the pointer last went down, so that a window can open from there. */
export const tap: [number, number] = [0, 0];
/** Follows a pointer until it is let go. `move` gets the way it has come. */
export function drag(e: React.PointerEvent, move: (dx: number, dy: number, e: PointerEvent) => void, end?: (dx: number, dy: number, moved: boolean) => void) {
  const id = e.pointerId, x = e.clientX, y = e.clientY; let moved = false;
  const go = (m: PointerEvent) => { if (m.pointerId !== id) return; if (!moved && Math.hypot(m.clientX - x, m.clientY - y) < 5) return; moved = true; move(m.clientX - x, m.clientY - y, m); };
  const up = (m: PointerEvent) => {
    if (m.pointerId !== id) return;
    removeEventListener('pointermove', go); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
    if (moved) { const eat = (c: Event) => { c.stopPropagation(); c.preventDefault(); }; addEventListener('click', eat, true); setTimeout(() => removeEventListener('click', eat, true), 0); }
    end?.(m.clientX - x, m.clientY - y, moved);
  };
  addEventListener('pointermove', go); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}

/** Three colours of a cover, from its brightest to its deepest, kept strong enough to carry white text. */
export type Palette = [string, string, string];
const known = new Map<string, Palette>(), PLAIN: Palette = ['#7a4fc0', '#4a2f8c', '#5a4290'];
const picture = (css: string) => /url\("(.+?)"\)/.exec(css)?.[1];
const hsl = (r: number, g: number, b: number) => { r /= 255; g /= 255; b /= 255; const a = Math.max(r, g, b), i = Math.min(r, g, b), d = a - i, l = (a + i) / 2; return [d ? ((a === r ? (g - b) / d + 6 : a === g ? (b - r) / d + 2 : (r - g) / d + 4) % 6) * 60 : 0, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l]; };
export function usePalette(art: string): Palette {
  const [, draw] = useState(0), want = useRef(art); want.current = art;
  useEffect(() => {
    const src = picture(art);
    if (known.has(art) || !src) return;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = c.height = 28;
      const x = c.getContext('2d')!; x.drawImage(img, 0, 0, 28, 28);
      const d = x.getImageData(0, 0, 28, 28).data, bins = Array.from({length: 12}, () => [0, 0, 0]);
      for (let i = 0; i < d.length; i += 4) { const [h, s, l] = hsl(d[i], d[i + 1], d[i + 2]), w = s * (1 - Math.abs(2 * l - 1)) + 0.002, b = bins[Math.floor(h / 30) % 12]; b[0] += w; b[1] += w * s; b[2] += w * (h % 30); }
      const best = bins.map((b, i) => ({w: b[0], h: i * 30 + b[2] / b[0], s: b[1] / b[0]})).sort((a, b) => b.w - a.w), a = best[0], b = best.find((o) => Math.abs(o.h - a.h) > 20 && o.w > a.w * 0.25) ?? a;
      const s = (v: number, k: number) => Math.round(Math.min(0.78, Math.max(0.46, v * k)) * 100);
      known.set(art, [`hsl(${a.h | 0} ${s(a.s, 1.5)}% 46%)`, `hsl(${b.h | 0} ${s(b.s, 1.3)}% 26%)`, `hsl(${a.h | 0} ${s(a.s, 0.8)}% 34%)`]);
      if (want.current === art) draw((n) => n + 1);
    };
    img.src = src;
  }, [art]);
  return known.get(art) ?? PLAIN;
}
