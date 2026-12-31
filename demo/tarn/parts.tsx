import {cloneElement, createContext, memo, useContext, useEffect, useId, useState, type ReactElement} from 'react';
import {AppIcon, type AppIconProps, type LauncherApp} from '../../src';
import {BRANDS} from './brands';
import {glow} from './glow';
import {useNow, useTarn} from './store';

export interface Room {/** Pixels to one unit. */ u: number; w: number; h: number; touch: boolean; apps: LauncherApp[]; open: (name: string) => void}
export const RoomContext = createContext<Room>({u: 1, w: 1280, h: 800, touch: false, apps: [], open: () => {}});
export const useRoom = () => useContext(RoomContext);

const BLACK = 'linear-gradient(#3a3a3e, #161618)', part = (n: number) => `${n * 1.7857}em`;
/** What stands on an app's tile: a mark, today's date, or the time. */
function own(name: string): Pick<AppIconProps, 'background' | 'glyph'> | undefined {
  const b = BRANDS[name];
  if (b) { const [background, size, w, h, drawing] = b, k = size / Math.max(w, h); return {background, glyph: <svg viewBox={`0 0 ${w} ${h}`} aria-hidden style={{width: part(w * k), height: part(h * k)}} dangerouslySetInnerHTML={{__html: drawing}} />}; }
  if (name === 'Clock') return {background: BLACK, glyph: <span style={{width: part(0.84), height: part(0.84)}}><Dial small /></span>};
  if (name !== 'Calendar') return;
  const now = new Date();
  return {background: 'linear-gradient(#fff, #eeeef2)', glyph: <svg viewBox="0 0 100 100" aria-hidden style={{width: part(1), height: part(1)}}><text x="50" y="29" textAnchor="middle" fontSize="19" fontWeight="600" fill="#ff383c">{now.toLocaleDateString('en', {weekday: 'short'})}</text><text x="50" y="80" textAnchor="middle" fontSize="54" letterSpacing="-2" fill="#1c1c1e">{now.getDate()}</text></svg>};
}
/** An app's icon at any size, in units. */
export const Glyph = memo(function Glyph({name, size}: {name: string; size: number}) {
  const {apps, u} = useRoom(), s = Math.round(size * u * 2) / 2, mine = own(name);
  if (mine) return <AppIcon name={name} size={s} {...mine} />;
  const icon = apps.find((a) => a.name === name)?.icon as ReactElement<AppIconProps> | undefined;
  return icon ? cloneElement(icon, {size: s}) : <AppIcon name={name} size={s} />;
});
export const useWall = () => { const wall = useTarn((s) => s.wall), rings = useTarn((s) => s.rings); return rings ?? glow(wall); };

const spoke = (i: number) => `rotate(${i * 6} 50 50)`;
/** What does not move on a clock. */
const Marks = memo(function Marks({ink, small}: {ink: string; small?: boolean}) {
  return small ? Array.from({length: 12}, (_, i) => <path key={i} d={i % 3 ? 'M50 8v5' : 'M50 8v9'} stroke={ink} strokeOpacity={i % 3 ? 0.35 : 0.8} strokeWidth="3.600" strokeLinecap="round" transform={spoke(i * 5)} />)
        : <>{Array.from({length: 60}, (_, i) => <path key={i} d={i % 5 ? 'M50 4v2.600' : 'M50 4v4.600'} stroke={ink} strokeOpacity={i % 5 ? 0.32 : 0.95} strokeWidth={i % 5 ? 0.9 : 1.7} strokeLinecap="round" transform={spoke(i)} />)}
          <g fill={ink} fontSize="12.500" fontWeight="600" textAnchor="middle" letterSpacing="-.4">{Array.from({length: 12}, (_, i) => { const a = ((i + 1) * Math.PI) / 6; return <text key={i} x={50 + 33.5 * Math.sin(a)} y={54.4 - 33.5 * Math.cos(a)}>{i + 1}</text>; })}</g></>;
});
/** A clock. A small one leaves the numerals out and has stouter hands. */
export function Dial({dark, small, seconds}: {dark?: boolean; small?: boolean; seconds?: boolean}) {
  const now = useNow(), s = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds(), ink = dark ? '#fff' : '#111114', id = useId(), wide = small ? 7 : 4.8;
  const hand = (turn: number, length: number, neck: number) => <g transform={`rotate(${turn} 50 50)`} stroke={ink} strokeLinecap="round"><path d={`M50 50V${50 - neck}`} strokeWidth={wide * 0.46} /><path d={`M50 ${50 - neck}V${50 - length}`} strokeWidth={wide} /></g>;
  return (
    <svg viewBox="0 0 100 100" className="t-dial" role="img" aria-label={now.toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'})}>
      <defs><radialGradient id={id} cx=".5" cy=".36" r=".7"><stop offset="0" stopColor={dark ? '#26262c' : '#fff'} /><stop offset=".7" stopColor={dark ? '#17171b' : '#fbfbfd'} /><stop offset="1" stopColor={dark ? '#0c0c0f' : '#dcdce4'} /></radialGradient></defs>
      <circle cx="50" cy="50" r="50" fill={`url(#${id})`} /><circle cx="50" cy="50" r="49.500" fill="none" stroke={dark ? '#fff' : '#000'} strokeOpacity=".12" />
      <Marks ink={ink} small={small} />
      {hand((s / 120) % 360, small ? 25 : 23, small ? 8 : 9)}{hand((s / 10) % 360, small ? 38 : 38, small ? 8 : 9)}
      <circle cx="50" cy="50" r={small ? 5 : 3.6} fill={ink} />
      {seconds && <g className="t-second" style={{transform: `rotate(${s * 6}deg)`}}><path d="M50 61V9" stroke="#ff7a1a" strokeWidth="1.500" strokeLinecap="round" /><circle cx="50" cy="50" r="2.500" fill="#ff7a1a" /><circle cx="50" cy="50" r="1" fill={dark ? '#17171b' : '#fff'} /></g>}
    </svg>
  );
}
/** One dot for each day of the month. */
export const MonthDots = memo(function MonthDots() {
  const now = useNow(60000), n = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate(), left = n - now.getDate();
  return <div className="t-dots"><div aria-hidden>{Array.from({length: n}, (_, i) => <i key={i} data-gone={i < now.getDate() - 1 || undefined} />)}</div><p><span>{now.toLocaleDateString('en', {month: 'long'})}</span><span>{left} {left === 1 ? 'day' : 'days'} left</span></p></div>;
});
/** A number that counts up to where it belongs when it appears. */
export function useSoon(ms: number) { const [on, set] = useState(false); useEffect(() => { const t = setTimeout(() => set(true), ms); return () => clearTimeout(t); }, [ms]); return on; }
