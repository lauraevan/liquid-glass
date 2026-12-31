import {memo, useEffect, useMemo, useState, type CSSProperties, type PointerEvent, type ReactNode} from 'react';
import {Maximize2, MessageSquareQuote, Shuffle, Volume2, VolumeX} from 'lucide-react';
import {Forward, Pause, Play, Rewind, u} from './glyphs';
import {back, clock, LYRICS, set, skip, TRACKS, usePalette, useTarn, type Cover, type TarnState} from './store';

export interface Deck {track: number; playing: boolean; pos: number; volume: number; shuffle: boolean; play: () => void; next: () => void; previous: () => void; seek: (s: number) => void; mute: () => void; mix: () => void}
const deckOf = (s: Pick<TarnState, 'track' | 'playing' | 'pos' | 'volume' | 'shuffle'>, act: Pick<Deck, 'play' | 'next' | 'previous' | 'seek' | 'mute' | 'mix'>): Deck => ({...s, ...act});
/** What every widget plays from. */
export function useDeck(): Deck {
  const track = useTarn((s) => s.track), playing = useTarn((s) => s.playing), pos = useTarn((s) => s.pos), volume = useTarn((s) => s.volume), shuffle = useTarn((s) => s.shuffle);
  return deckOf({track, playing, pos, volume, shuffle}, {play: () => set((s) => ({playing: !s.playing})), next: () => skip(1), previous: back, seek: (p) => set({pos: p}), mute: () => set((s) => ({volume: s.volume ? 0 : 0.6})), mix: () => set((s) => ({shuffle: !s.shuffle}))});
}
/** A deck of its own, for showing several players side by side. */
export function useOwnDeck(track: number, pos: number): Deck {
  const [s, put] = useState({track, pos, playing: true, volume: 0.6, shuffle: false});
  const go = (n: number) => put((o) => ({...o, track: (o.track + n + TRACKS.length) % TRACKS.length, pos: 0}));
  useEffect(() => { if (!s.playing) return; const t = setInterval(() => put((o) => (o.pos + 1 < TRACKS[o.track].length ? {...o, pos: o.pos + 1} : {...o, track: (o.track + 1) % TRACKS.length, pos: 0})), 1000); return () => clearInterval(t); }, [s.playing]);
  return deckOf(s, {play: () => put((o) => ({...o, playing: !o.playing})), next: () => go(1), previous: () => (s.pos > 4 ? put((o) => ({...o, pos: 0})) : go(-1)), seek: (p) => put((o) => ({...o, pos: p})), mute: () => put((o) => ({...o, volume: o.volume ? 0 : 0.6})), mix: () => put((o) => ({...o, shuffle: !o.shuffle}))});
}

/** Text that runs past its box scrolls through once in a while instead of being cut off. */
export function Marquee({children, className}: {children: string; className?: string}) {
  const [run, setRun] = useState(false), [el, setEl] = useState<HTMLSpanElement | null>(null);
  useEffect(() => { if (!el) return; const fit = () => setRun(el.firstElementChild!.firstElementChild!.scrollWidth > el.clientWidth + 1); fit(); const o = new ResizeObserver(fit); o.observe(el); return () => o.disconnect(); }, [el, children]);
  return <span ref={setEl} className={`t-marquee ${className ?? ''}`} data-run={run || undefined}><span key={children} style={{animationDuration: `${6 + children.length * 0.22}s`}}><i>{children}</i>{run && <i aria-hidden>{children}</i>}</span></span>;
}
export const Bars = memo(function Bars({on, n = 6, className}: {on: boolean; n?: number; className?: string}) {
  return <span aria-hidden className={`t-bars ${className ?? ''}`} data-on={on || undefined}>{Array.from({length: n}, (_, i) => <i key={i} style={{animationDelay: `${-((i * 37) % 11) / 10}s`, animationDuration: `${0.7 + ((i * 53) % 7) / 14}s`}} />)}</span>;
});
export function Seek({deck, className}: {deck: Deck; className?: string}) {
  const {length} = TRACKS[deck.track];
  return <span className={`t-seek ${className ?? ''}`} style={{'--p': deck.pos / length} as CSSProperties}><i /><input type="range" aria-label="Position" min={0} max={length - 1} value={deck.pos} onChange={(e) => deck.seek(+e.target.value)} onPointerDown={(e) => e.stopPropagation()} aria-valuetext={clock(deck.pos)} /></span>;
}
export function Lyrics({deck}: {deck: Deck}) {
  const at = Math.floor(deck.pos / 5) % LYRICS.length;
  return <div className="t-lyrics" aria-label="Lyrics"><div style={{transform: `translateY(${u(-33 * at)})`}}>{LYRICS.map((l, i) => <button type="button" key={i} data-far={Math.min(3, Math.abs(i - at))} aria-current={i === at || undefined} onClick={() => deck.seek(i * 5)}>{l}</button>)}</div></div>;
}
/** A record pressed with splashes in the colours of the cover. */
export const Disc = memo(function Disc({art, title, artist, playing, a, b}: {art: string; title: string; artist: string; playing: boolean; a: string; b: string}) {
  const rays = useMemo(() => { let s = title.length * 7 + 3; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    return Array.from({length: 54}, (_, i) => { const t = ((i + rnd() * 0.8) / 54) * 360, r0 = 40 + rnd() * 22, r1 = r0 + 14 + rnd() * 38, w = 0.7 + rnd() * 1.9; return <path key={i} transform={`rotate(${t.toFixed(1)} 100 100)`} d={`M${100 - w * 0.3} ${100 - r0}Q${100 - w} ${100 - (r0 + r1) / 2} ${100 - w} ${100 - Math.min(97, r1)}a${w} ${w} 0 0 1 ${2 * w} 0Q${100 + w} ${100 - (r0 + r1) / 2} ${100 + w * 0.3} ${100 - r0}z`} />; }); }, [title]);
  return (
    <div className="t-disc" data-spin={playing || undefined}>
      <svg viewBox="0 0 200 200" aria-hidden>
        <circle cx="100" cy="100" r="99" fill="#131216" stroke="rgb(255 255 255 / .34)" strokeWidth=".8" /><g fill={a}>{rays}</g>
        {[44, 52, 60, 68, 76, 84, 92].map((r) => <circle key={r} cx="100" cy="100" r={r} fill="none" stroke="#000" strokeOpacity=".3" strokeWidth=".7" />)}
        <circle cx="100" cy="100" r="37" fill="#0c0b0e" /><circle cx="100" cy="100" r="35" fill="none" stroke="#fff" strokeOpacity=".16" strokeWidth=".4" />
        <text x="100" y="86" textAnchor="middle" fill="#fff" fontSize="6.200" fontWeight="600">{title}</text><text x="100" y="118" textAnchor="middle" fill="#fff" fillOpacity=".8" fontSize="5">{artist}</text><text x="100" y="126" textAnchor="middle" fill="#fff" fillOpacity=".45" fontSize="3.200" letterSpacing=".6">TARN · 33⅓</text>
        <circle cx="100" cy="100" r="2.600" fill={b} stroke="#fff" strokeOpacity=".7" strokeWidth=".6" />
      </svg>
      <span style={{background: art}} />
    </div>
  );
});
export function Controls({deck, onExpand, onLyrics, lyrics, full = true}: {deck: Deck; onExpand?: () => void; onLyrics?: () => void; lyrics?: boolean; full?: boolean}) {
  const stop = {onPointerDown: (e: PointerEvent) => e.stopPropagation()};
  return (
    <div className="t-controls" {...stop}>
      {full && <button type="button" aria-label={deck.volume ? 'Mute' : 'Sound'} onClick={deck.mute}>{deck.volume ? <Volume2 fill="currentColor" /> : <VolumeX fill="currentColor" />}</button>}
      <button type="button" aria-label="Shuffle" aria-pressed={deck.shuffle} data-dim={!deck.shuffle || undefined} onClick={deck.mix}><Shuffle /></button>
      <button type="button" aria-label="Previous" onClick={deck.previous}><Rewind /></button>
      <button type="button" aria-label={deck.playing ? 'Pause' : 'Play'} data-play="" onClick={deck.play}>{deck.playing ? <Pause /> : <Play />}</button>
      <button type="button" aria-label="Next" onClick={deck.next}><Forward /></button>
      <button type="button" aria-label="Full screen" data-small="" onClick={onExpand}><Maximize2 /></button>
      {full && <button type="button" aria-label="Lyrics" aria-pressed={!!lyrics} onClick={onLyrics}>{lyrics ? <Said /> : <MessageSquareQuote />}</button>}
    </div>
  );
}

const Said = () => <svg className="lucide" viewBox="0 0 24 24" fill="none" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path fill="#fff" stroke="#fff" d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z" /><path stroke="#17121c" d="M14 14a2 2 0 0 0 2-2V8h-2M8 14a2 2 0 0 0 2-2V8H8" /></svg>;
export interface Look {cover: Cover; colour: boolean; compact: boolean; square: boolean; lyrics: boolean}
export const lookOf = (l: Look) => (l.compact ? 'compact' : l.lyrics ? 'lyrics' : l.square ? 'square' : l.cover);
export const tall = (l: Look) => ({compact: 160, square: 291, half: 291}[lookOf(l) as 'compact'] ?? 437);
/** The floating player. All its looks are one set of parts in other places, so changing between them moves the parts. */
export function Face({deck, look, onLyrics, onExpand, bare, children}: {deck: Deck; look: Look; onLyrics?: () => void; onExpand?: () => void; /** Without a card of its own. */ bare?: boolean; children?: ReactNode}) {
  const t = TRACKS[deck.track], [a, b, c] = usePalette(t.art), kind = lookOf(look);
  return (
    <div className="t-player" data-look={kind} data-bare={bare || undefined} data-colour={look.colour || undefined} role="group" aria-label={`Player, ${t.title}`} style={{'--a': a, '--b': b, '--c': c, height: u(tall(look))} as CSSProperties}>
      <div className="t-player-back" key={t.title}><i /><i style={{background: t.art}} /><i style={{background: t.art}} /></div>
      <div className="t-player-disc"><Disc art={t.art} title={t.title} artist={t.artist} playing={deck.playing && kind === 'vinyl'} a={a} b={b} /></div>
      <div className="t-player-art" key={t.album + t.title} style={{background: t.art}} />
      <div className="t-player-head"><b>{t.artist}</b><span>{t.album}</span></div>
      <div className="t-player-mini"><b>{t.title}</b><span>{t.artist}</span><Bars on={deck.playing} /></div>
      <Lyrics deck={deck} />
      <div className="t-player-foot">
        <Marquee className="t-player-title">{t.title}</Marquee><span className="t-player-artist">{t.artist}</span>
        <div className="t-times"><span>{clock(deck.pos)}</span><span>{clock(t.length)}</span></div>
        <Seek deck={deck} /><Controls deck={deck} onExpand={onExpand} onLyrics={onLyrics} lyrics={kind === 'lyrics'} />
      </div>
      {children}
    </div>
  );
}
