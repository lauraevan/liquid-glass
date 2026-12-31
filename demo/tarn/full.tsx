import {useEffect} from 'react';
import {ListMusic, Minimize2, Shuffle} from 'lucide-react';
import {Glass} from '../../src';
import {Forward, Pause, Play, Rewind} from './glyphs';
import {Disc, Seek, useDeck} from './player';
import {clock, set, TRACKS, usePalette, useTarn} from './store';

/** The whole screen as a record player. */
export function FullPlayer({closing}: {closing: boolean}) {
  const deck = useDeck(), t = TRACKS[deck.track], [a, b, c] = usePalette(t.art), lyrics = useTarn((s) => s.lyrics);
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.key === 'Escape') set({full: false}); if (e.key === ' ' && !(e.target as Element).closest?.('button, input')) { e.preventDefault(); set((s) => ({playing: !s.playing})); } }; document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key); }, []);
  return (
    <div className="t-full" role="dialog" aria-label="Now playing" data-out={closing || undefined} style={{background: `radial-gradient(120% 120% at 30% 20%, ${a}, ${b} 60%, ${c})`}}>
      <div className="t-stage" key={deck.track}><div className="t-platter"><Disc art={t.art} title={t.title} artist={t.artist} playing={deck.playing} a={a} b={b} /></div><div className="t-sleeve" style={{background: t.art}} />
        <svg className="t-arm" viewBox="0 0 100 200" aria-hidden data-on={deck.playing || undefined}><circle cx="70" cy="22" r="17" fill="#17151a" /><circle cx="70" cy="22" r="9" fill="#2b282f" /><g><path d="M70 22 56 150" stroke="#e8e6ec" strokeWidth="4.500" strokeLinecap="round" /><path d="M52.500 142l10 1.200-3 26-10-1.200z" fill="#141216" stroke="#6a6572" strokeWidth=".8" /><circle cx="70" cy="22" r="3.500" fill="#e8e6ec" /></g></svg></div>
      <Glass radius="capsule" variant="clear" className="t-full-bar"><button type="button" aria-label="Previous" onClick={deck.previous}><Rewind size={20} /></button><button type="button" aria-label={deck.playing ? 'Pause' : 'Play'} onClick={deck.play}>{deck.playing ? <Pause size={13} /> : <Play size={13} />}</button><button type="button" aria-label="Next" onClick={deck.next}><Forward size={20} /></button><i style={{background: t.art}} /><div><b>{t.title}</b><span>{t.artist} · {clock(deck.pos)}</span><Seek deck={deck} /></div>
        <button type="button" aria-label="Shuffle" aria-pressed={deck.shuffle} onClick={deck.mix}><Shuffle /></button><button type="button" aria-label="Show lyrics in the floating player" aria-pressed={lyrics} onClick={() => set({lyrics: true, compact: false, player: true, full: false})}><ListMusic /></button><button type="button" aria-label="Leave full screen" onClick={() => set({full: false})}><Minimize2 /></button></Glass>
    </div>
  );
}
