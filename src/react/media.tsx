import {useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type PointerEvent, type ReactNode} from 'react';
import {Spring} from '../core';
import {cx, Overlay, useControlled, useModal} from './context';
import {Glass} from './glass';
import {Icons} from './icons';
import {useBounce} from './motion';

export interface NowPlaying {
  title?: ReactNode; artist?: ReactNode; artwork?: ReactNode; playing?: boolean; onPlay?: () => void; onPrevious?: () => void; onNext?: () => void;
  /** Seconds. */
  position?: number; duration?: number; onSeek?: (seconds: number) => void;
  /** 0 to 1. */
  volume?: number; onVolume?: (v: number) => void;
}

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const between = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export interface ScrubberProps {label: string; value: number; onChange?: (v: number) => void; onCommit?: (v: number) => void; min?: ReactNode; max?: ReactNode; /** Glyphs beside the track instead of times below it. */ inline?: boolean; valueText?: string}
/** The track without a knob that Now Playing uses, 0 to 1. It swells while held, and stretches a little when pulled past an end. */
export function Scrubber({label, value, onChange, onCommit, min, max, inline, valueText}: ScrubberProps) {
  const [held, hold] = useState(false), rail = useRef<HTMLDivElement>(null), drag = useRef<{x: number; from: number; v: number} | null>(null);
  const pull = useRef<Spring | null>(null);
  useEffect(() => {
    const s = pull.current = new Spring(0, (v) => { const e = rail.current; if (e) { e.style.scale = v ? `${1 + Math.abs(v) / 260} ${1 - Math.abs(v) / 60}` : ''; e.style.transformOrigin = v < 0 ? '100% 50%' : '0 50%'; } }, 0.25, 0.65);
    return () => s.stop();
  }, []);
  const end = () => { if (!drag.current) return; onCommit?.(drag.current.v); drag.current = null; hold(false); pull.current?.to(0); };
  return (
    <div className="lg-scrubber" data-inline={inline || undefined} data-held={held || undefined} style={{'--p': value} as CSSProperties}>
      {min !== undefined && <span>{min}</span>}
      <div ref={rail} role="slider" tabIndex={0} aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)} aria-valuetext={valueText}
        onKeyDown={(e) => { const d = {ArrowRight: 0.05, ArrowUp: 0.05, ArrowLeft: -0.05, ArrowDown: -0.05}[e.key]; if (d) { e.preventDefault(); const v = clamp(value + d); onChange?.(v); onCommit?.(v); } }}
        onPointerDown={(e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); drag.current = {x: e.clientX, from: value, v: value}; hold(true); }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          const raw = d.from + (e.clientX - d.x) / e.currentTarget.offsetWidth, over = raw < 0 ? raw : raw > 1 ? raw - 1 : 0;
          d.v = clamp(raw); onChange?.(d.v);
          pull.current?.jump(Math.sign(over) * 16 * (1 - Math.exp(-Math.abs(over) * 5)));
        }} onPointerUp={end} onPointerCancel={end}><i /></div>
      {max !== undefined && <span>{max}</span>}
    </div>
  );
}

/** Position in the track, with the time gone and the time left. Moves on by itself while playing, unless `position` is given. */
export function PlaybackScrubber({position, duration = 0, onSeek, playing}: Pick<NowPlaying, 'position' | 'duration' | 'onSeek' | 'playing'>) {
  const [at, set] = useControlled(position, 0), [drag, setDrag] = useState<number | null>(null);
  useEffect(() => { if (!playing || position !== undefined || drag !== null) return; const t = setInterval(() => set(Math.min(duration, at + 0.5)), 500); return () => clearInterval(t); }, [playing, position, duration, at, drag, set]);
  const now = drag ?? at;
  return <Scrubber label="Position" value={duration ? now / duration : 0} valueText={clock(now)} min={clock(now)} max={`-${clock(Math.max(0, duration - now))}`} onChange={(v) => setDrag(v * duration)} onCommit={(v) => { setDrag(null); set(v * duration); onSeek?.(v * duration); }} />;
}
export function VolumeScrubber({volume, onVolume}: Pick<NowPlaying, 'volume' | 'onVolume'>) {
  const [v, set] = useControlled(volume, 0.6, onVolume);
  return <Scrubber inline label="Volume" value={v} onChange={set} min={<Icons.speakerLow />} max={<Icons.speakerHigh />} />;
}
/** Previous, play or pause, next. */
export function Transport({playing, onPlay, onPrevious, onNext, className}: NowPlaying & {className?: string}) {
  const glyph = useBounce<HTMLSpanElement>(!!playing);
  return (
    <div className={cx('lg-transport', className)}>
      <button type="button" aria-label="Previous" onClick={onPrevious}><Icons.back /></button>
      <button type="button" aria-label={playing ? 'Pause' : 'Play'} onClick={onPlay}><span ref={glyph} className="lg-icon">{playing ? <Icons.pause /> : <Icons.play />}</span></button>
      <button type="button" aria-label="Next" onClick={onNext}><Icons.forward /></button>
    </div>
  );
}

export interface PlayerProps extends NowPlaying {
  open: boolean; onOpenChange: (o: boolean) => void;
  /** What it grows out of, usually the bar above the tab bar. A `[data-artwork]` inside carries the picture over. */
  from?: () => Element | null | undefined;
  /** Beside the title. */ actions?: ReactNode;
  /** Bottom row: lyrics, output, queue. */ footer?: ReactNode;
  /** Colour behind the blurred artwork. */ color?: string;
}
/** Now Playing on the full screen. It grows out of the mini player, and a drag down puts it back. */
export function Player({open, onOpenChange, from, actions, footer, color = '#3a3f4b', ...media}: PlayerProps) {
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);
  const root = useRef<HTMLDivElement>(null), slot = useRef<HTMLDivElement>(null), art = useRef<HTMLDivElement>(null), body = useRef<HTMLDivElement>(null), card = useRef<HTMLDivElement>(null);
  const spring = useRef<Spring | null>(null), live = useRef({open, from}); live.current = {open, from};
  const drag = useRef<{y: number; last: number; t: number; v: number} | null>(null);
  useModal(root, open && mounted, () => onOpenChange(false));
  const draw = (p: number) => {
    const el = root.current, c = card.current, s = slot.current, a = art.current;
    if (!el || !c || !s || !a) return;
    const o = el.getBoundingClientRect(), k = o.width / (el.offsetWidth || 1) || 1, W = el.offsetWidth, H = el.offsetHeight;
    const bar = live.current.from?.(), pic = bar?.querySelector('[data-artwork]'), rel = (e: Element) => { const r = e.getBoundingClientRect(); return {x: (r.left - o.left) / k, y: (r.top - o.top) / k, w: r.width / k, h: r.height / k}; };
    const b = bar ? rel(bar) : {x: 0, y: H, w: W, h: 60}, q = pic ? rel(pic) : {x: b.x + 12, y: b.y + 10, w: 32, h: 32};
    const x = mix(b.x, 0, p), y = mix(b.y, 0, p), w = mix(b.w, W, p), h = mix(b.h, H, p);
    Object.assign(c.style, {left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px`, borderRadius: p > 0.995 ? '0' : `${mix(b.h / 2, 48, clamp(p))}px`, opacity: String(between(p, 0, 0.12))});
    let sx = 0, sy = 0; for (let e: HTMLElement | null = s; e && e !== c; e = e.offsetParent as HTMLElement | null) { sx += e.offsetLeft; sy += e.offsetTop; }
    const size = mix(q.w, s.offsetWidth, p) / s.offsetWidth;
    a.style.width = a.style.height = `${s.offsetWidth}px`;
    a.style.transform = `translate(${mix(q.x - x, sx, p)}px, ${mix(q.y - y, sy, p)}px) scale(${size})`;
    body.current!.style.opacity = String(between(p, 0.4, 0.85)); body.current!.style.translate = `0 ${(1 - p) * 40}px`;
    if (bar) (bar as HTMLElement).style.visibility = p > 0.02 ? 'hidden' : '';
  };
  useLayoutEffect(() => {
    if (!mounted) return;
    const s = spring.current = new Spring(0, (v) => { draw(v); if (!v && !live.current.open) setMounted(false); }, 0.31, 0.88, 0.001);
    draw(0);
    const again = () => { if (s.value === 1) draw(1); };
    addEventListener('resize', again);
    return () => { s.stop(); removeEventListener('resize', again); const bar = live.current.from?.(); if (bar) (bar as HTMLElement).style.visibility = ''; };
  }, [mounted]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const s = spring.current;
    if (!mounted || !s) return;
    if (!open && s.value === 0) { setMounted(false); return; }
    s.damping = open ? 0.88 : 0.96; s.to(open ? 1 : 0);
  }, [open, mounted]);
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const now = performance.now(); d.v = d.v * 0.6 + ((e.clientY - d.last) / Math.max(1, now - d.t)) * 400; d.last = e.clientY; d.t = now;
    spring.current!.jump(clamp(1 - Math.max(0, e.clientY - d.y) / (root.current!.offsetHeight * 1.15), 0.02, 1));
  };
  const end = () => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    if (d.last - d.y > root.current!.offsetHeight * 0.22 || d.v > 700) onOpenChange(false); else spring.current!.to(1);
  };
  if (!mounted) return null;
  return (
    <Overlay>
      <div ref={root} className="lg-player" role="dialog" aria-label="Now Playing" tabIndex={-1} data-state={open ? 'open' : 'closed'}>
        <div ref={card} className="lg-player-card" style={{'--c': color} as CSSProperties}>
          <div className="lg-player-haze" aria-hidden>{media.artwork}</div>
          <div ref={body} className="lg-player-body">
            <button type="button" className="lg-player-grab" aria-label="Close" onClick={() => onOpenChange(false)}><i /></button>
            <div ref={slot} className="lg-player-slot" />
            <div className="lg-player-title"><div><b>{media.title ?? 'Not Playing'}</b><span>{media.artist}</span></div>{actions}</div>
            <PlaybackScrubber key={String(media.title)} position={media.position} duration={media.duration} onSeek={media.onSeek} playing={media.playing} />
            <Transport {...media} />
            <VolumeScrubber volume={media.volume} onVolume={media.onVolume} />
            {footer && <div className="lg-player-footer">{footer}</div>}
          </div>
          <div ref={art} className="lg-player-art" data-playing={media.playing || undefined}
            onPointerDown={(e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); drag.current = {y: e.clientY, last: e.clientY, t: performance.now(), v: 0}; }} onPointerMove={move} onPointerUp={end} onPointerCancel={end}><div>{media.artwork}</div></div>
        </div>
      </div>
    </Overlay>
  );
}

export interface NowPlayingBarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'onPlay'>, Pick<NowPlaying, 'title' | 'artist' | 'artwork' | 'playing' | 'onPlay' | 'onNext'> {
  /** Pressing the title opens the full player. */
  onOpen?: () => void;
}
/** What is playing, for the `accessory` of a tab bar. Next goes away once the bar is minimised. */
export function NowPlayingBar({title, artist, artwork, playing, onPlay, onNext, onOpen, className, ...rest}: NowPlayingBarProps) {
  const words = <><b>{title}</b><span>{artist}</span></>;
  return (
    <div {...rest} className={cx('lg-now-bar', className)}>
      {artwork && <span className="lg-now-art">{artwork}</span>}
      {onOpen ? <button type="button" className="lg-now-words" onClick={onOpen}>{words}</button> : <span className="lg-now-words">{words}</span>}
      <button type="button" className="lg-now-play" aria-label={playing ? 'Pause' : 'Play'} onClick={onPlay}>{playing ? <Icons.pause /> : <Icons.play />}</button>
      {onNext && <button type="button" className="lg-now-next" aria-label="Next" onClick={onNext}><Icons.forward /></button>}
    </div>
  );
}

export interface MiniPlayerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'onPlay'>, Pick<NowPlaying, 'title' | 'artwork' | 'playing' | 'onPlay'> {
  /** The small line above the title: the show, the station, the album. */
  overline?: ReactNode;
  /** Pressing the title opens the full player. */
  onOpen?: () => void;
  /** Colour of the button while playing. The accent colour by default. */
  tint?: string;
}
/** What is playing, for the bottom of an app without tabs, with the button on its own piece of glass. Goes in the `footer` of a ScrollView. */
export function MiniPlayer({title, overline, artwork, playing, onPlay, onOpen, tint, className, style, ...rest}: MiniPlayerProps) {
  const body = <>{artwork && <span className="lg-mini-art">{artwork}</span>}<span className="lg-mini-words">{overline && <small>{overline}</small>}<b>{title}</b></span></>;
  return (
    <div {...rest} className={cx('lg-mini-player', className)} style={tint ? {...style, '--lg-mini-tint': tint} as CSSProperties : style}>
      <Glass className="lg-mini-body" interactive={!!onOpen}>{onOpen ? <button type="button" onClick={onOpen}>{body}</button> : <div>{body}</div>}</Glass>
      <Glass as="button" interactive className="lg-mini-play" aria-label={playing ? 'Pause' : 'Play'} data-playing={playing || undefined} onClick={onPlay}>{playing ? <Icons.pause /> : <Icons.play />}</Glass>
    </div>
  );
}
