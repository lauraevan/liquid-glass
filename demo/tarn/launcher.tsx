import {useEffect, useRef, useState} from 'react';
import {Search} from 'lucide-react';
import {Night} from './glyphs';
import {BRANDS} from './brands';
import {Dial, Glyph, MonthDots, useRoom} from './parts';
import {Disc} from './player';
import {set, TRACKS, usePalette, useTarn} from './store';

const FIRST = ['Mail', 'Files', 'Photos', 'Music', 'Chrome', 'Notes', 'Spotify', 'Figma', 'VS Code', 'ChatGPT', 'Slack', 'Discord', 'Notion', 'GitHub', 'YouTube', 'Netflix', 'Calendar', 'Clock', 'Settings'];
const GROUPS: [string, string[]][] = [['Recently opened', ['Arc', 'Notion', 'Spotify', 'Messages', 'Photos', 'Maps']], ['Productivity', ['Notion', 'Linear', 'Slack', 'Gmail', 'Drive', 'Calculator']], ['Creativity', ['Figma', 'Blender', 'Paint', 'Camera', 'Voice Memos', 'Photos']], ['Social', ['Discord', 'WhatsApp', 'Telegram', 'Instagram', 'TikTok', 'Reddit']], ['Entertainment', ['YouTube', 'Netflix', 'Twitch', 'Steam', 'Spotify', 'Books']], ['Developer', ['VS Code', 'Cursor', 'GitHub', 'Terminal', 'Claude', 'ChatGPT']]];
/** Every app and the large widgets, over the whole screen. */
export function Launcher({open}: {open: boolean}) {
  const room = useRoom(), track = useTarn((s) => s.track), playing = useTarn((s) => s.playing), t = TRACKS[track], [a, b] = usePalette(t.art), [q, setQ] = useState(''), [page, setPage] = useState(0), pages = useRef<HTMLDivElement>(null), field = useRef<HTMLInputElement>(null);
  const names = [...new Set([...FIRST, ...Object.keys(BRANDS), ...room.apps.filter((x) => !x.phone && x.name !== 'Browser').map((x) => x.name)])], found = names.filter((n) => n.toLowerCase().includes(q.toLowerCase()));
  useEffect(() => { if (!open) return setQ(''); if (!room.touch) field.current?.focus({preventScroll: true}); const key = (e: KeyboardEvent) => { if (e.key === 'Escape') set({launcher: false}); }; document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key); }, [open]);
  const go = (n: string) => { set({launcher: false}); room.open(n); }, now = new Date();
  const app = (n: string) => <button type="button" key={n} onClick={() => go(n)}><Glyph name={n} size={64} /><span>{n}</span></button>;
  return (
    <div className="t-launch" role="dialog" aria-label="Apps" data-open={open || undefined} inert={!open} onClick={(e) => { if (!(e.target as Element).closest('button, input, label')) set({launcher: false}); }}>
      <pre aria-hidden>{`> SYSTEM: TARN\n> RESOLUTION: ${Math.round(room.w)}x${Math.round(room.h)}\n> USER: GUEST\n> VERS: 0.1\n> STATUS: ONLINE`}</pre>
      <label className="t-search"><Search /><input ref={field} aria-label="Search apps" placeholder="Search" value={q} onChange={(e) => { setQ(e.target.value); }} onKeyDown={(e) => { if (e.key === 'Enter' && found[0]) go(found[0]); }} /></label>
      {q ? <div className="t-pages"><section><div className="t-found">{found.map(app)}{!found.length && <p>No apps called “{q}”</p>}</div></section></div> : <>
        <div className="t-pages" ref={pages} onScroll={(e) => setPage(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
          <section><div className="t-grid">
            <div className="t-big t-say"><p>12° <i>now in</i> New York <i>feels</i> 11° <Night /> Clear</p></div>{names.slice(0, 3).map(app)}
            <button type="button" className="t-big t-spin" aria-label="Full screen player" onClick={() => set({launcher: false, full: true})}><Disc art={t.art} title={t.title} artist={t.artist} playing={open && playing} a={a} b={b} /></button>{names.slice(3, 9).map(app)}<div className="t-big"><MonthDots /></div>
            <div className="t-big t-day"><Dial dark seconds /><b>{now.toLocaleDateString('en', {weekday: 'short', month: 'short', day: 'numeric'})}</b></div>{names.slice(9, 19).map(app)}
          </div></section>
          <section><div className="t-groups">{GROUPS.map(([g, ids]) => <div key={g}><div>{ids.map((n) => <button type="button" key={n} aria-label={n} onClick={() => go(n)}><Glyph name={n} size={56} /></button>)}</div><span>{g}</span></div>)}</div></section>
        </div>
        <div className="t-page-dots">{[0, 1].map((i) => <button type="button" key={i} aria-label={`Page ${i + 1}`} aria-current={page === i || undefined} onClick={() => pages.current!.scrollTo({left: i * pages.current!.clientWidth, behavior: 'smooth'})} />)}</div></>}
    </div>
  );
}
