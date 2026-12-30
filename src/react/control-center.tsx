import {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as Press, type ReactNode} from 'react';
import type {GlassOptics} from '../core';
import {Button} from './buttons';
import {Overlay, useControlled, useGlass, useModal, usePresence} from './context';
import {Slider, Toggle} from './controls';
import {SearchField} from './fields';
import {Glass, Material} from './glass';
import {Icons} from './icons';
import type {NowPlaying} from './media';
import {MenuPanel} from './menus';
import {Morph, useBounce, useLinger, usePour} from './motion';

export type MacControlSize = 'small' | 'medium' | 'large';
export interface MacControlChoice {value: string; label: string; icon?: ReactNode; detail?: ReactNode; locked?: boolean}
/** One control: what it is called, how it behaves, and what its detail view offers. */
export interface MacControl {
  id: string; label: string; icon: ReactNode;
  /** `toggle` by default. */
  kind?: 'toggle' | 'button' | 'slider' | 'playing';
  /** Heading and sidebar entry in the gallery. */
  group?: string;
  sizes?: MacControlSize[];
  /** Second line of a medium or large tile. Without it, the chosen option or On and Off. */
  detail?: ReactNode;
  /** Colour of the glyph while on. */
  color?: string;
  /** Glyph at the high end of a slider. */
  maxIcon?: ReactNode;
  /** Shows the output button at the end of a slider. */
  output?: boolean;
  /** Options of the detail view, with the heading above them. */
  choices?: MacControlChoice[]; choicesTitle?: string;
  /** Other toggles offered in the detail view, by id. */
  extras?: string[];
  /** Last row of the detail view. */
  settings?: string;
  onSelect?: () => void;
}
export interface MacControlPlacement {id: string; size: MacControlSize}
export type MacControlValues = Record<string, boolean | number | string>;

const NET = <Icons.wifi />;
/** The controls macOS starts with, and more to pick from in the gallery. */
export const MAC_CONTROLS: MacControl[] = [
  {id: 'wifi', label: 'Wi-Fi', icon: <Icons.wifi />, group: 'Connectivity', choicesTitle: 'Known Networks', choices: [{value: 'Home', label: 'Home', icon: NET, locked: true}, {value: 'Studio', label: 'Studio', icon: NET, locked: true}, {value: 'Library', label: 'Library', icon: NET}], settings: 'Wi-Fi Settings…'},
  {id: 'bluetooth', label: 'Bluetooth', icon: <Icons.bluetooth />, group: 'Connectivity', detail: '', choicesTitle: 'Devices', choices: [{value: 'Headphones', label: 'Headphones', icon: <Icons.headphones />, detail: '86%'}, {value: 'Keyboard', label: 'Keyboard', icon: <Icons.keyboardLight />}], settings: 'Bluetooth Settings…'},
  {id: 'airdrop', label: 'AirDrop', icon: <Icons.airdrop />, group: 'Connectivity', choices: [{value: 'Contacts Only', label: 'Contacts Only'}, {value: 'Everyone', label: 'Everyone'}], settings: 'AirDrop Settings…'},
  {id: 'stage', label: 'Stage Manager', icon: <Icons.stage />, group: 'Desktop & Dock'},
  {id: 'dock', label: 'Hide Dock', icon: <Icons.dock />, group: 'Desktop & Dock'},
  {id: 'mirroring', label: 'Screen Mirroring', icon: <Icons.mirror />, kind: 'button', group: 'Display & Brightness', choicesTitle: 'Mirror or extend to', choices: [{value: 'Living Room', label: 'Living Room', icon: <Icons.airplay />}, {value: 'Meeting Room', label: 'Meeting Room', icon: <Icons.airplay />}], settings: 'Display Settings…'},
  {id: 'dark', label: 'Dark Mode', icon: <Icons.appearance />, group: 'Display & Brightness'},
  {id: 'nightshift', label: 'Night Shift', icon: <Icons.nightShift />, group: 'Display & Brightness', color: 'var(--lg-orange)'},
  {id: 'truetone', label: 'True Tone', icon: <Icons.sun />, group: 'Display & Brightness'},
  {id: 'focus', label: 'Focus', icon: <Icons.focus />, group: 'Focus', color: 'var(--lg-indigo)', choices: [{value: 'Do Not Disturb', label: 'Do Not Disturb', icon: <Icons.focus />}, {value: 'Work', label: 'Work', icon: <Icons.laptop />}, {value: 'Personal', label: 'Personal', icon: <Icons.star />}], settings: 'Focus Settings…'},
  {id: 'display', label: 'Display', icon: <Icons.sunDim />, maxIcon: <Icons.sun />, kind: 'slider', group: 'Display & Brightness', extras: ['dark', 'nightshift', 'truetone'], settings: 'Display Settings…'},
  {id: 'sound', label: 'Sound', icon: <Icons.speakerLow />, maxIcon: <Icons.speakerHigh />, kind: 'slider', output: true, group: 'Sound', choicesTitle: 'Output', choices: [{value: 'Mac Speakers', label: 'Mac Speakers', icon: <Icons.laptop />}, {value: 'Headphones', label: 'Headphones', icon: <Icons.headphones />}], settings: 'Sound Settings…'},
  {id: 'keys', label: 'Keyboard Brightness', icon: <Icons.keyboardLight />, kind: 'slider', group: 'Keyboards'},
  {id: 'playing', label: 'Now Playing', icon: <Icons.play />, kind: 'playing', group: 'Now Playing'},
  {id: 'timer', label: 'Timer', icon: <Icons.timer />, kind: 'button', group: 'Clock'},
  {id: 'calculator', label: 'Calculator', icon: <Icons.calculator />, kind: 'button', group: 'Utilities'},
  {id: 'recognise', label: 'Music Recognition', icon: <Icons.waveform />, kind: 'button', group: 'Sound'},
  {id: 'lock', label: 'Lock Screen', icon: <Icons.lock />, kind: 'button', group: 'Lock Screen'},
  {id: 'note', label: 'Quick Note', icon: <Icons.note />, kind: 'button', group: 'Notes'},
  {id: 'screenshot', label: 'Screenshot', icon: <Icons.screenshot />, kind: 'button', group: 'Utilities'},
];
export const MAC_CONTROL_LAYOUT: MacControlPlacement[] = [
  {id: 'wifi', size: 'medium'}, {id: 'playing', size: 'large'}, {id: 'bluetooth', size: 'medium'}, {id: 'airdrop', size: 'medium'}, {id: 'stage', size: 'small'}, {id: 'mirroring', size: 'small'},
  {id: 'dark', size: 'small'}, {id: 'dock', size: 'small'}, {id: 'focus', size: 'medium'}, {id: 'display', size: 'large'}, {id: 'sound', size: 'large'},
];
export const MAC_CONTROL_VALUES: MacControlValues = {wifi: true, bluetooth: true, airdrop: true, display: 0.48, sound: 0.55, keys: 0.3, truetone: true, 'wifi.choice': 'Home', 'airdrop.choice': 'Everyone', 'sound.choice': 'Mac Speakers', 'focus.choice': 'Do Not Disturb'};

/* Fitted to Apple's picture of the macOS 27 panel: darker than what is behind it in light and dark mode alike, barely soft, bent harder and lit brighter at the edge than a bar in iOS. */
const TONE = {gain: 0.68, lift: 34, saturation: 1.85};
const TILE: Partial<GlassOptics> = {refraction: 1.7, falloff: 18, frost: 3, diffusion: 0, rim: 2.1, light: TONE, dark: TONE};
const radiusOf = (c: MacControl, s: MacControlSize) => (c.kind === 'slider' ? 20 : s === 'large' ? 29 : 32);

export const sizesOf = (c: MacControl): MacControlSize[] => c.sizes ?? (c.kind === 'slider' || c.kind === 'playing' ? ['medium', 'large'] : ['small', 'medium', 'large']);
const cells = (c: MacControl | undefined, s: MacControlSize) => (s === 'small' ? 1 : s === 'medium' ? 2 : 4) * (c ? 1 : 0);

export interface MacControlCenterProps {
  open: boolean; onOpenChange: (open: boolean) => void;
  controls?: MacControl[];
  /** Order and size of the tiles. Changes in Edit Controls. */
  layout?: MacControlPlacement[]; defaultLayout?: MacControlPlacement[]; onLayoutChange?: (l: MacControlPlacement[]) => void;
  /** By id: true or false, or 0 to 1 for a slider. `id.choice` holds what is picked in the detail view. */
  values?: MacControlValues; defaultValues?: MacControlValues; onValuesChange?: (v: MacControlValues) => void;
  playing?: NowPlaying;
  /** The capsule on top that names an app using the camera, microphone or location. */
  privacy?: {label: ReactNode; icon?: ReactNode; color?: string};
  /** Offers "Add to Menu Bar" in the gallery. */
  onPin?: (id: string) => void;
}

interface TileProps {
  c: MacControl; size: MacControlSize; values: MacControlValues; playing?: NowPlaying; still?: boolean;
  onValue: (id: string, v: boolean | number | string) => void; onDetail?: (id: string) => void;
}
/** What is on a tile, without its glass. Also used for the previews in the gallery. */
function TileFace({c, size, values, playing, still, onValue, onDetail}: TileProps) {
  const on = c.kind !== 'button' && c.kind !== 'slider' && values[c.id] === true;
  const glyph = useBounce<HTMLSpanElement>(c.kind === 'playing' ? !!playing?.playing : on);
  const more = !!(c.choices || c.extras) && !!onDetail;
  const press = () => { if (c.kind === 'button') { c.onSelect?.(); if (more) onDetail!(c.id); } else { onValue(c.id, !on); c.onSelect?.(); } };
  const tab = still ? {tabIndex: -1, 'aria-hidden': true as const} : {};
  if (c.kind === 'slider') return (
    <div className="lg-cc-slide" data-output={c.output || undefined} {...tab}>
      {more ? <button type="button" className="lg-cc-title" tabIndex={still ? -1 : undefined} onClick={() => onDetail!(c.id)}>{c.label}<Icons.chevronRight strokeWidth={3} /></button> : <b className="lg-cc-title">{c.label}</b>}
      <div><Slider knob="auto" aria-label={c.label} min={0} max={1} step={0.01} value={Number(values[c.id] ?? 0.5)} onChange={(v) => onValue(c.id, v)} minLabel={c.icon} maxLabel={size === 'large' ? c.maxIcon : undefined} disabled={still} />
        {c.output && size === 'large' && <button type="button" className="lg-cc-output" aria-label="Output" tabIndex={still ? -1 : undefined} onClick={() => onDetail?.(c.id)}><Icons.airplay /></button>}</div>
    </div>
  );
  if (c.kind === 'playing') {
    const p = playing ?? {}, idle = !p.title;
    return (
      <div className="lg-cc-playing" data-idle={idle || undefined} {...tab}>
        <span className="lg-cc-art">{p.artwork}</span>
        <div className="lg-cc-song"><b>{p.title ?? 'Not Playing'}</b>{p.artist && <small>{p.artist}</small>}</div>
        <div className="lg-cc-transport">
          <button type="button" aria-label="Previous" disabled={idle || still} onClick={p.onPrevious}><Icons.back /></button>
          <button type="button" aria-label={p.playing ? 'Pause' : 'Play'} disabled={still} onClick={p.onPlay}><span ref={glyph} className="lg-icon">{p.playing ? <Icons.pause /> : <Icons.play />}</span></button>
          <button type="button" aria-label="Next" disabled={idle || still} onClick={p.onNext}><Icons.forward /></button>
        </div>
      </div>
    );
  }
  const icon = <span ref={glyph} className="lg-icon" style={on ? {color: c.color ?? 'var(--lg-cc-blue)'} : undefined}>{c.icon}</span>;
  if (size === 'small') return <button type="button" className="lg-cc-round" aria-label={c.label} aria-pressed={c.kind === 'button' ? undefined : on} title={c.label} {...tab} onClick={press}>{icon}</button>;
  const pick = c.choices && values[`${c.id}.choice`];
  const detail = c.kind === 'button' ? c.detail : on ? c.detail || (pick as ReactNode) || 'On' : c.id === 'focus' ? undefined : 'Off';
  return (
    <div className="lg-cc-row" {...tab}>
      <button type="button" className="lg-cc-knob" data-on={on || undefined} aria-label={c.label} aria-pressed={c.kind === 'button' ? undefined : on} tabIndex={still ? -1 : undefined} onClick={press}>{icon}</button>
      <button type="button" className="lg-cc-text" aria-label={more ? `${c.label} details` : c.label} tabIndex={still ? -1 : undefined} onClick={() => (more ? onDetail!(c.id) : press())}>
        <span><b>{c.label}</b>{detail && <small>{detail}</small>}</span>{more && <Icons.chevronRight strokeWidth={3} />}
      </button>
    </div>
  );
}

/** What opens when a tile is clicked beside its icon. */
function Detail({c, all, values, onValue, onBack}: {c: MacControl; all: MacControl[]; values: MacControlValues; onValue: TileProps['onValue']; onBack: () => void}) {
  const key = `${c.id}.choice`, picked = values[key], toggles = c.kind === undefined || c.kind === 'toggle';
  const pick = (v: string) => { onValue(key, v); if (toggles) onValue(c.id, true); };
  return (
    <div className="lg-cc-detail-body">
      <header><button type="button" aria-label="Back" onClick={onBack}><Icons.chevronLeft strokeWidth={2.6} /></button><b>{c.label}</b>{toggles && <Toggle size="small" aria-label={c.label} checked={values[c.id] === true} onChange={(v) => onValue(c.id, v)} />}</header>
      {c.kind === 'slider' && <Slider aria-label={c.label} min={0} max={1} step={0.01} value={Number(values[c.id] ?? 0.5)} onChange={(v) => onValue(c.id, v)} minLabel={c.icon} maxLabel={c.maxIcon} />}
      {c.extras && <div className="lg-cc-extras">{c.extras.map((id) => { const e = all.find((x) => x.id === id); return e && <button key={id} type="button" aria-pressed={values[id] === true} onClick={() => onValue(id, !values[id])}><span className="lg-icon">{e.icon}</span><small>{e.label}</small></button>; })}</div>}
      {c.choices && <><hr />{c.choicesTitle && <h4>{c.choicesTitle}</h4>}<div role="radiogroup" aria-label={c.choicesTitle ?? c.label}>{c.choices.map((o) => {
        const sel = picked === o.value && (!toggles || values[c.id] === true);
        return <button key={o.value} type="button" role="radio" aria-checked={sel} onClick={() => pick(o.value)}><span className="lg-cc-choice">{o.icon ?? (sel && <Icons.check strokeWidth={3} />)}</span><span>{o.label}</span>{o.detail && <small>{o.detail}</small>}{o.locked && <Icons.lock className="lg-cc-lock" />}</button>;
      })}</div></>}
      {c.settings && <><hr /><button type="button" className="lg-cc-settings">{c.settings}</button></>}
    </div>
  );
}

/** Everything that can be added, with search and groups. */
function Gallery({controls, playing, values, placed, onAdd, onGrab, onPin, onDone}: {controls: MacControl[]; playing?: NowPlaying; values: MacControlValues; placed: string[]; onAdd: (id: string) => void; onGrab: (id: string, e: Press<HTMLElement>) => void; onPin?: (id: string) => void; onDone: () => void}) {
  const [q, setQ] = useState(''), [group, setGroup] = useState<string | null>(null), [menu, setMenu] = useState<{id: string; x: number; y: number} | null>(null);
  const groups = useMemo(() => [...new Set(controls.map((c) => c.group ?? 'Other'))].sort(), [controls]);
  const off = () => {};
  const shown = groups.filter((g) => q || !group || g === group).map((g) => [g, controls.filter((c) => (c.group ?? 'Other') === g && c.label.toLowerCase().includes(q.trim().toLowerCase()))] as const).filter(([, l]) => l.length);
  return (
    <section className="lg-cc-gallery" aria-label="Edit Controls" onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); onDone(); } }}>
      <Material thick radius={26} />
      <nav>
        <SearchField glass={false} placeholder="Search Controls" value={q} onChange={setQ} />
        <div>{[null, ...groups].map((g) => <button key={g ?? ''} type="button" aria-current={(!q && g === group) || undefined} onClick={() => { setGroup(g); setQ(''); }}><span className="lg-icon">{g ? controls.find((c) => (c.group ?? 'Other') === g)!.icon : <Icons.gridDots />}</span><span>{g ?? 'All Controls'}</span></button>)}</div>
      </nav>
      <div className="lg-cc-shelf">
        <div className="lg-cc-shelf-scroll">
          {shown.map(([g, list]) => <section key={g}><h4>{g}</h4><div>{list.map((c) => {
            const size = sizesOf(c)[0], has = placed.includes(c.id);
            return (
              <figure key={c.id} data-has={has || undefined} onContextMenu={(e) => { e.preventDefault(); setMenu({id: c.id, x: e.clientX, y: e.clientY}); }}>
                <div role="button" tabIndex={has ? -1 : 0} className="lg-cc-sample" data-size={size} data-kind={c.kind} aria-disabled={has} onKeyDown={(e) => { if (!has && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onAdd(c.id); } }} aria-label={`Add ${c.label}`} onPointerDown={(e) => { if (!has) onGrab(c.id, e); }} onClick={() => { if (!has) onAdd(c.id); }}>
                  <span className="lg-cc-sample-in" inert><TileFace still c={c} size={size} values={{...values, [c.id]: c.kind === 'slider' ? 0.5 : false}} playing={playing} onValue={off} /></span>{!has && <i className="lg-cc-add"><Icons.plus strokeWidth={3} /></i>}
                </div>
                <figcaption>{c.label}</figcaption>
              </figure>
            );
          })}</div></section>)}
          {!shown.length && <p>No Results</p>}
        </div>
        <footer><span>Drag a control to place it in Control Center{onPin ? ' or right-click to add it to the menu bar' : ''}.</span><Button variant="filled" onClick={onDone}>Done</Button></footer>
      </div>
      {menu && <MenuPanel open anchor={{left: menu.x, right: menu.x, top: menu.y, bottom: menu.y}} gap={2} onClose={() => setMenu(null)}
        items={[{label: 'Add to Control Center', disabled: placed.includes(menu.id), onSelect: () => onAdd(menu.id)}, ...(onPin ? [{label: 'Add to Menu Bar', onSelect: () => onPin(menu.id)}] : [])]} />}
    </section>
  );
}

/**
 * Control Center as it opens from the macOS menu bar: tiles in three sizes, detail
 * views, and Edit Controls with a gallery to add from, drag to reorder and
 * control-click to resize.
 */
export function MacControlCenter({open, onOpenChange, controls = MAC_CONTROLS, layout, defaultLayout = MAC_CONTROL_LAYOUT, onLayoutChange, values, defaultValues = MAC_CONTROL_VALUES, onValuesChange, playing, privacy, onPin}: MacControlCenterProps) {
  const {mounted, state} = usePresence(open, 280);
  const {overlay} = useGlass();
  const root = useRef<HTMLDivElement>(null), grid = useRef<HTMLDivElement>(null);
  const [tiles, setTiles] = useControlled(layout, defaultLayout, onLayoutChange);
  const [vals, setVals] = useControlled(values, defaultValues, onValuesChange);
  const [editing, setEditing] = useState(false);
  const [detail, setDetail] = useState<string | null>(null);
  const [menu, setMenu] = useState<{id: string; x: number; y: number} | null>(null);
  const [ghost, setGhost] = useState<{id: string; x: number; y: number} | null>(null);
  const [held, setHeld] = useState<string | null>(null);
  const live = useRef({tiles, vals}); live.current = {tiles, vals};
  const onValue = useCallback((id: string, v: boolean | number | string) => { live.current.vals = {...live.current.vals, [id]: v}; setVals(live.current.vals); }, [setVals]);
  const place = (l: MacControlPlacement[]) => { live.current.tiles = l; setTiles(l); };
  const find = (id: string) => controls.find((c) => c.id === id);
  const close = () => { if (editing) setEditing(false); else if (detail) setDetail(null); else onOpenChange(false); };
  useModal(root, open && mounted, close);
  useEffect(() => { if (!mounted) { setEditing(false); setDetail(null); } }, [mounted]);
  // Whatever had focus in the gallery or a detail view is gone once that closes, and Escape has to keep working.
  useEffect(() => { if (open && mounted && !editing && !detail && !root.current?.contains(document.activeElement)) root.current?.focus({preventScroll: true}); }, [open, mounted, editing, detail]);
  const [shown, drop] = useLinger(detail);
  // Everything pours out of the button in the menu bar, and runs back into it.
  const pour = usePour(root, '.lg-cc-grid > .lg-cc-tile, .lg-cc-privacy, .lg-cc-edit', open && mounted, (el) => [el.offsetWidth * 0.62, -26], {pull: 0.6, small: 0.34, step: 4});

  const tileEls = () => [...(grid.current?.querySelectorAll<HTMLElement>('.lg-cc-tile') ?? [])];
  // Tiles glide to where a change of order or size puts them.
  const spots = useRef(new Map<string, [x: number, y: number, w: number, h: number]>());
  useLayoutEffect(() => {
    const next = new Map<string, [number, number, number, number]>(), ease = getComputedStyle(grid.current ?? document.body).getPropertyValue('--lg-ease');
    for (const el of tileEls()) {
      const id = el.dataset.id!, now: [number, number, number, number] = [el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight], was = spots.current.get(id);
      next.set(id, now);
      if (was && id !== held && (was[0] !== now[0] || was[1] !== now[1])) {
        el.style.transition = 'none'; el.style.transform = `translate(${was[0] - now[0]}px, ${was[1] - now[1]}px)`;
        void el.offsetWidth; el.style.transition = ''; el.style.transform = '';
      }
      // A new size grows out of the old one, with the new content fading in.
      if (was && (was[2] !== now[2] || was[3] !== now[3]) && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        el.animate([{width: `${was[2]}px`, height: `${was[3]}px`}, {width: `${now[2]}px`, height: `${now[3]}px`}], {duration: 300, easing: ease || 'ease-out'});
        el.querySelector('.lg-cc-face')?.animate([{opacity: 0}, {opacity: 0, offset: 0.2}, {opacity: 1}], {duration: 200});
      }
    }
    spots.current = next;
    follow();
  });

  const drag = useRef<{id: string; x: number; y: number; gx: number; gy: number; over: string | null} | null>(null);
  const follow = () => {
    const d = drag.current, el = d && tileEls().find((e) => e.dataset.id === d.id);
    if (!d || !el) return;
    const g = grid.current!.getBoundingClientRect();
    el.style.transform = `translate(${d.x - d.gx - g.left - el.offsetLeft}px, ${d.y - d.gy - g.top - el.offsetTop}px) scale(1.05)`;
  };
  const ends = useRef<(() => void) | null>(null);
  useEffect(() => () => ends.current?.(), []);
  /** Follows the pointer from here on, wherever it goes. */
  const grab = (id: string, e: Press<HTMLElement>, el: HTMLElement | null) => {
    if (e.button) return;
    const r = el?.getBoundingClientRect(), from = {x: e.clientX, y: e.clientY}, pid = e.pointerId;
    const g = {gx: r ? e.clientX - r.left : 32, gy: r ? e.clientY - r.top : 32};
    let moved = false;
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== pid || (!moved && Math.hypot(ev.clientX - from.x, ev.clientY - from.y) < 5)) return;
      moved = true;
      const box = grid.current!.getBoundingClientRect(), x = ev.clientX - box.left, y = ev.clientY - box.top;
      const inside = x > -20 && y > -20 && x < box.width + 20 && y < box.height + 20, list = live.current.tiles;
      if (!list.some((t) => t.id === id)) {
        const o = overlay!.getBoundingClientRect();
        if (!inside) { setGhost({id, x: ev.clientX - o.left, y: ev.clientY - o.top}); return; }
        setGhost(null); place([...list, {id, size: sizesOf(find(id)!)[0]}]);
      }
      const d = (drag.current ??= {id, x: 0, y: 0, ...g, over: null});
      d.x = ev.clientX; d.y = ev.clientY; setHeld(id);
      const over = tileEls().find((t) => t.dataset.id !== id && x > t.offsetLeft && y > t.offsetTop && x < t.offsetLeft + t.offsetWidth && y < t.offsetTop + t.offsetHeight)?.dataset.id ?? null;
      if (over !== d.over) {
        d.over = over;
        if (over) { const l = [...live.current.tiles], a = l.findIndex((t) => t.id === id), b = l.findIndex((t) => t.id === over); if (a >= 0 && b >= 0) { l.splice(b, 0, ...l.splice(a, 1)); place(l); } }
      }
      follow();
    };
    const end = (ev?: Event) => {
      if (ev && (ev as PointerEvent).pointerId !== pid) return;
      removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end);
      ends.current = null;
      const d = drag.current; drag.current = null; setGhost(null); setHeld(null);
      const t = d && tileEls().find((x) => x.dataset.id === d.id);
      if (t) t.style.transform = '';
      // The click that follows a drag is not one.
      if (moved) { const eat = (c: Event) => { c.stopPropagation(); c.preventDefault(); }; addEventListener('click', eat, true); setTimeout(() => removeEventListener('click', eat, true), 0); }
    };
    ends.current?.(); ends.current = end;
    addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  };

  if (!mounted) return null;
  const used = tiles.reduce((n, t) => n + cells(find(t.id), t.size), 0), rest = 4 - (used % 4);
  const opened = shown ? find(shown) : undefined, source = tiles.find((t) => t.id === shown);
  const tileOf = (id: string) => tileEls().find((e) => e.dataset.id === id);
  // While a tile opens up, the others step back.
  const recede = (p: number) => {
    const g = grid.current, t = shown && tileOf(shown);
    if (!g || !t) return;
    const v = Math.max(0, Math.min(1, p));
    t.style.visibility = v ? 'hidden' : '';
    g.style.opacity = v ? String(Math.max(0, 1 - v / 0.6)) : ''; g.style.scale = v ? String(1 - 0.08 * v) : ''; g.style.visibility = v > 0.62 ? 'hidden' : '';
  };
  const sizing = menu && find(menu.id);
  return (
    <Overlay>
      <div className="lg-scrim-clear" onPointerDown={() => (editing ? setEditing(false) : onOpenChange(false))} />
      {editing && <Gallery controls={controls} playing={playing} values={vals} placed={tiles.map((t) => t.id)} onPin={onPin} onDone={() => setEditing(false)}
        onGrab={(id, e) => grab(id, e, null)} onAdd={(id) => place([...live.current.tiles, {id, size: sizesOf(find(id)!)[0]}])} />}
      <div ref={root} role="dialog" aria-label="Control Center" tabIndex={-1} className="lg-cc" data-state={open ? 'open' : state} data-editing={editing || undefined}>
        {privacy && <Glass className="lg-cc-privacy" optics={TILE}><span style={{background: privacy.color ?? 'var(--lg-green)'}}>{privacy.icon ?? <Icons.camera />}</span>{privacy.label}</Glass>}
        <div className="lg-cc-stack">
          <div ref={grid} className="lg-cc-grid" inert={!!detail}>
            {tiles.map(({id, size}) => {
              const c = find(id);
              if (!c) return null;
              const on = size === 'small' && c.kind !== 'button' && vals[id] === true;
              return (
                <div key={id} className="lg-cc-tile" data-id={id} data-size={size} data-kind={c.kind ?? 'toggle'} data-held={held === id || undefined}
                  onContextMenu={(e) => { e.preventDefault(); setMenu({id, x: e.clientX, y: e.clientY}); }}
                  onPointerDown={(e) => { if (editing && !(e.target as Element).closest('.lg-cc-remove')) { e.preventDefault(); grab(id, e, e.currentTarget); } }}>
                  <Glass radius={radiusOf(c, size)} optics={TILE} className="lg-cc-glass" interactive={!editing && c.kind !== 'slider' && c.kind !== 'playing'}>
                    {size === 'small' && <i className="lg-cc-fill" data-on={on || undefined} />}
                    <div className="lg-cc-face" inert={editing}><TileFace c={c} size={size} values={vals} playing={playing} onValue={onValue} onDetail={setDetail} /></div>
                  </Glass>
                  {editing && <button type="button" className="lg-cc-remove" aria-label={`Remove ${c.label}`} onClick={() => pour.leave(tileOf(id), () => place(live.current.tiles.filter((t) => t.id !== id)))}><Icons.minus strokeWidth={3} /></button>}
                </div>
              );
            })}
            {editing && Array.from({length: rest}, (_, i) => <i key={i} className="lg-cc-empty" />)}
          </div>
          {opened && (
            <Morph key={opened.id} open={!!detail} label={opened.label} className="lg-cc-detail" width={292} optics={{...TILE, frost: 16, diffusion: 0.35}} onProgress={recede} onClosed={drop} onEscape={() => setDetail(null)}
              from={() => { const t = tileOf(opened.id); return {x: t?.offsetLeft ?? 0, y: t?.offsetTop ?? 0, w: t?.offsetWidth ?? 64, h: t?.offsetHeight ?? 64, r: radiusOf(opened, source?.size ?? 'small')}; }} to={(h) => ({x: 0, y: 0, w: 292, h, r: 26})}
              face={<div className="lg-cc-tile" data-size={source?.size} data-kind={opened.kind ?? 'toggle'}><div className="lg-cc-face"><TileFace still c={opened} size={source?.size ?? 'small'} values={vals} playing={playing} onValue={onValue} onDetail={setDetail} /></div></div>}>
              <Detail c={opened} all={controls} values={vals} onValue={onValue} onBack={() => setDetail(null)} />
            </Morph>
          )}
        </div>
        {!editing && <Glass as="button" interactive className="lg-cc-edit" optics={TILE} onClick={() => { setDetail(null); setEditing(true); }}>Edit Controls</Glass>}
      </div>
      {ghost && <div className="lg-cc-ghost" style={{left: ghost.x, top: ghost.y}}><Glass optics={TILE} className="lg-cc-glass"><span className="lg-icon">{find(ghost.id)?.icon}</span></Glass></div>}
      {menu && sizing && <MenuPanel open label="Size" anchor={{left: menu.x, right: menu.x, top: menu.y, bottom: menu.y}} gap={2} onClose={() => setMenu(null)}
        items={[{section: 'Size', items: sizesOf(sizing).map((s) => ({label: s[0].toUpperCase() + s.slice(1), checked: tiles.find((t) => t.id === menu.id)?.size === s, onSelect: () => place(live.current.tiles.map((t) => (t.id === menu.id ? {...t, size: s} : t)))}))}]} />}
    </Overlay>
  );
}
