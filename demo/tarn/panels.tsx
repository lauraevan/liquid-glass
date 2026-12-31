import {useState, type ReactNode} from 'react';
import {ArrowUp, CalendarPlus, Cloud, CloudSun, Droplets, Moon, Plus, Sparkle, Sun, Sunrise, Sunset, Umbrella, Wind} from 'lucide-react';
import {Face, useDeck} from './player';
import {Cat} from './glyphs';
import {Glyph, useRoom} from './parts';
import {clock, say, set, useNow, useTarn, type WidgetId} from './store';

/** Width and height of what each widget opens, in units. */
export const PANELS: Partial<Record<WidgetId, [number, number]>> = {date: [490, 206], clock: [328, 280], music: [292, 306], weather: [360, 292], sales: [530, 372], focus: [292, 148], apps: [330, 300], stack: [320, 236], pet: [236, 118]};

const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
function DatePanel() {
  const now = useNow(60000), first = new Date(now.getFullYear(), now.getMonth(), 1), n = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const next = new Date(now.getTime() + 864e5), week = Math.ceil(((+new Date(now.getFullYear(), now.getMonth(), now.getDate()) - +new Date(now.getFullYear(), 0, 1)) / 864e5 + new Date(now.getFullYear(), 0, 1).getDay() + 1) / 7);
  const mark = (d: Date) => <><em>{d.toLocaleDateString('en', {weekday: 'short'})}</em> {d.getDate()}</>;
  return (
    <div className="t-cal"><header><span>{mark(now)} <em>W{week}</em></span><em>{now.toLocaleDateString('en', {month: 'short'})}</em></header>
      <div><ul><li><b>Design review</b><span>All day</span></li><li><b>Dinner with Robin and the neig…</b><span>19:30</span></li></ul><h4>{next.toLocaleDateString('en', {weekday: 'short', month: 'short', day: 'numeric'})}</h4><ul><li><b>Ship the first build of Tarn</b><span>All day</span></li></ul></div>
      <ol>{['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <li key={d + i} data-head="">{d}</li>)}{Array.from({length: n}, (_, i) => <li key={i} style={i ? undefined : {gridColumnStart: first.getDay() + 1}} data-now={same(now, new Date(now.getFullYear(), now.getMonth(), i + 1)) || undefined}>{i + 1}</li>)}</ol>
    </div>
  );
}
const CITIES: [string, string][] = [['New York', 'America/New_York'], ['Tokyo', 'Asia/Tokyo'], ['Beijing', 'Asia/Shanghai'], ['London', 'Europe/London'], ['Sydney', 'Australia/Sydney'], ['São Paulo', 'America/Sao_Paulo']];
const inZone = (d: Date, timeZone: string) => new Date(d.toLocaleString('en-US', {timeZone}));
function ClockPanel() {
  const now = useNow(), [more, setMore] = useState(4), day = (now.getHours() * 60 + now.getMinutes()) / 1440, wave = (x: number) => 50 - Math.sin((x - 0.25) * Math.PI * 2) * 36;
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone.split('/').pop()!.replace(/_/g, ' ');
  return (
    <div className="t-world"><header><div><b>{now.toLocaleTimeString('en', {hour: 'numeric', minute: '2-digit'})}</b><strong>{zone}</strong><span>{now.toLocaleDateString('en', {month: 'long', day: 'numeric', year: 'numeric'})}</span></div>
      <svg viewBox="0 0 120 100" aria-hidden><path d="M0 50h120" stroke="#fff" strokeOpacity=".25" /><path d={`M${Array.from({length: 41}, (_, i) => `${i * 3} ${wave(i / 40).toFixed(1)}`).join('L')}`} fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="1.500" /><circle cx={day * 120} cy={wave(day)} r="10" fill="#fff" opacity=".2" /><circle cx={day * 120} cy={wave(day)} r="4.500" fill="#fff" /></svg></header>
      <ul>{CITIES.slice(more - 4, more).map(([city, z]) => { const t = inZone(now, z), h = Math.round((+t - +now) / 36e5), light = t.getHours() > 6 && t.getHours() < 19; return <li key={city}><b>{city}</b>{light ? <Sun fill="#ffd60a" color="#ffd60a" /> : <Moon fill="#4c82ff" color="#4c82ff" />}<span>{h > 0 ? '+' : ''}{h}h</span><b>{t.toLocaleTimeString('en', {hour: 'numeric', minute: '2-digit'})}</b></li>; })}</ul>
      <button type="button" onClick={() => setMore(more === 4 ? 6 : 4)}><Plus />{more === 4 ? 'More cities' : 'Back'}</button>
    </div>
  );
}
const HOURS: [string, number, ReactNode][] = [['Now', 12, <Moon />], ['8PM', 11, <Moon />], ['9PM', 11, <Cloud />], ['10PM', 10, <Cloud />], ['11PM', 10, <CloudSun />], ['12AM', 9, <Moon />]];
function WeatherPanel() {
  return (
    <div className="t-sky"><header><div><strong>New York</strong><b>12°</b></div><span>Clear<br />↑14° ↓8°</span></header>
      <dl>{([['Feels like', '11°', <Sun />], ['Humidity', '62%', <Droplets />], ['Rain', '4%', <Umbrella />], ['Wind', '9 km/h', <Wind />], ['Sunrise', '6:28', <Sunrise />], ['Sunset', '16:52', <Sunset />]] as [string, string, ReactNode][]).map(([k, v, i]) => <div key={k}><dt>{i}{k}</dt><dd>{v}</dd></div>)}</dl>
      <ol>{HOURS.map(([h, t, i]) => <li key={h}><span>{h}</span>{i}<b>{t}°</b></li>)}</ol>
    </div>
  );
}
const MONTH = [[31, 42, 38, 52, 47, 61, 40, 33, 45, 57, 43, 36, 49, 64, 58, 72, 51, 46, 60, 55], [12, 18, 26, 22, 31, 28, 35, 30, 41, 37, 44, 39, 46, 52, 48, 55, 51, 58, 62, 66], [20, 34, 29, 45, 26, 38, 51, 44, 32, 40, 55, 48, 36, 50, 61, 47, 42, 57, 53, 65]];
const FIGURES: [string, string, string, number][] = [['Revenue', '$45,597', '31%', 0], ['Orders', '1,569', '31%', 2], ['MRR', '$14,109', '18%', 1], ['Active subs', '3,093', '10%', 1], ['New customers', '412', '24%', 2], ['Refunds', '$310', '2%', 0]];
function SalesPanel() {
  const [at, setAt] = useState(0), v = MONTH[FIGURES[at][3]], pts = v.map((y, i) => [(i / (v.length - 1)) * 500, 112 - y * 1.4]);
  const d = pts.reduce((s, [x, y], i) => { if (!i) return `M${x} ${y}`; const [px, py] = pts[i - 1], m = (x + px) / 2; return `${s}C${m.toFixed(1)} ${py.toFixed(1)} ${m.toFixed(1)} ${y.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`; }, '');
  return (
    <div className="t-shop"><header><i><Sparkle fill="currentColor" /></i><b>{FIGURES[at][1]}</b><span>{FIGURES[at][0]}</span><em>This month · sample</em></header>
      <svg viewBox="0 0 500 120" aria-hidden preserveAspectRatio="none"><path key={at} pathLength={1} d={d} fill="none" stroke="#ffd52e" strokeWidth="2.200" vectorEffect="non-scaling-stroke" /></svg>
      <ul>{FIGURES.map(([name, value, up], i) => <li key={name}><button type="button" aria-pressed={i === at} onClick={() => setAt(i)}><span>{name}</span><b>{value}</b><em>↗ {up}</em></button></li>)}</ul>
    </div>
  );
}
function MusicPanel() {
  const deck = useDeck(), [lyrics, setLyrics] = useState(false);
  return <div className="t-tune"><Face bare deck={deck} look={{cover: 'half', colour: true, compact: false, square: false, lyrics}} onLyrics={() => setLyrics(!lyrics)} onExpand={() => set({full: true})} /></div>;
}
const LENGTHS = [5, 15, 25, 50];
export function FocusPanel() {
  const f = useTarn((s) => s.focus);
  return <div className="t-timer"><b>{clock(f.left)}</b><div role="group" aria-label="Length">{LENGTHS.map((m) => <button type="button" key={m} aria-pressed={f.length === m * 60} onClick={() => set({focus: {...f, length: m * 60, left: m * 60, running: false}})}>{m}</button>)}</div><div><button type="button" data-main="" onClick={() => set({focus: {...f, running: !f.running}})}>{f.running ? 'Pause' : 'Start'}</button><button type="button" onClick={() => set({focus: {...f, left: f.length, running: false}})}>Reset</button></div></div>;
}
export const FOLDER = ['Messages', 'Reminders', 'Browser', 'Shortcuts', 'Terminal', 'Translate', 'Stocks', 'Calculator', 'Voice Memos'];
function AppsPanel() {
  const {open} = useRoom();
  return <div className="t-folder">{FOLDER.map((n) => <button type="button" key={n} onClick={() => open(n)}><Glyph name={n} size={56} /><span>{n}</span></button>)}</div>;
}
const PAPERS = [['Moodboard.png', 'Today, 14:02', 0], ['Tarn icons.fig', 'Yesterday', 6], ['Lake house.jpg', 'Monday', 4]] as const;
function StackPanel({art}: {art: string[]}) {
  const shelf = useTarn((s) => s.shelf);
  return <div className="t-papers"><h4>Recent</h4><ul>{[...shelf.map((f) => [f.name, 'Dropped here', 2] as const), ...PAPERS].slice(0, 3).map(([n, d, i]) => <li key={n}><i style={{background: art[i]}} /><b>{n}</b><span>{d}</span></li>)}</ul></div>;
}
function PetPanel() {
  const [n, setN] = useState(0);
  return <div className="t-pet-panel"><div><b>Mochi</b><span>{n ? `Patted ${n} ${n === 1 ? 'time' : 'times'}` : 'Would like a pat'}</span></div><button type="button" onClick={() => setN(n + 1)}><Cat hat blink={n > 0} />{n > 0 && <i key={n} aria-hidden>♥</i>}</button></div>;
}
export function PanelBody({id, art}: {id: WidgetId; art: string[]}) {
  switch (id) {
    case 'date': return <DatePanel />; case 'clock': return <ClockPanel />; case 'weather': return <WeatherPanel />; case 'sales': return <SalesPanel />; case 'music': return <MusicPanel />;
    case 'focus': return <FocusPanel />; case 'apps': return <AppsPanel />; case 'stack': return <StackPanel art={art} />; case 'pet': return <PetPanel />; default: return null;
  }
}
/** “Add a meeting tomorrow at 8 am”: a line to type into, that the island answers. */
export function Command({onDone}: {onDone: () => void}) {
  const [text, setText] = useState('');
  return <form className="t-command" onSubmit={(e) => { e.preventDefault(); if (text.trim()) say(/remind/i.test(text) ? 'Reminder added' : 'Added to Calendar'); onDone(); }}><CalendarPlus /><input autoFocus aria-label="Command" placeholder="Add a meeting tomorrow at 8 am" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') onDone(); }} /><button type="submit" aria-label="Add"><ArrowUp /></button></form>;
}
