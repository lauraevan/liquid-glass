import {cloneElement, createContext, useContext, useEffect, useState, type ReactElement} from 'react';
import {AppIcon, type AppIconProps, type LauncherApp} from '../../src';
import {glow} from './glow';
import {useNow, useTarn} from './store';

export interface Room {/** Pixels to one unit. */ u: number; w: number; h: number; touch: boolean; apps: LauncherApp[]; open: (name: string) => void}
export const RoomContext = createContext<Room>({u: 1, w: 1280, h: 800, touch: false, apps: [], open: () => {}});
export const useRoom = () => useContext(RoomContext);

/** An app's icon at any size, in units. */
export function Glyph({name, size}: {name: string; size: number}) {
  const {apps, u} = useRoom(), icon = apps.find((a) => a.name === name)?.icon as ReactElement<AppIconProps> | undefined;
  return icon ? cloneElement(icon, {size: Math.round(size * u * 2) / 2}) : <AppIcon name={name} size={size * u} />;
}
export const useWall = () => { const wall = useTarn((s) => s.wall), rings = useTarn((s) => s.rings); return rings ?? glow(wall); };

export function Dial({dark, ticks, seconds}: {dark?: boolean; ticks?: boolean; seconds?: boolean}) {
  const now = useNow(), m = now.getMinutes() + now.getSeconds() / 60, h = (now.getHours() % 12) + m / 60, ink = dark ? '#fff' : '#3a3a3e';
  return (
    <svg viewBox="0 0 100 100" className="t-dial" role="img" aria-label={now.toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'})}>
      {!dark && <circle cx="50" cy="50" r="50" fill="#fff" />}
      {ticks && Array.from({length: 12}, (_, i) => <path key={i} d="M50 5v8" stroke={ink} strokeOpacity=".75" strokeWidth="2" strokeLinecap="round" transform={`rotate(${i * 30} 50 50)`} />)}
      <path d="M50 50V30" stroke={ink} strokeWidth={dark ? 4 : 3} strokeLinecap="round" transform={`rotate(${h * 30} 50 50)`} /><path d="M50 50V14" stroke={dark ? '#8cc8ff' : ink} strokeWidth="2.600" strokeLinecap="round" transform={`rotate(${m * 6} 50 50)`} />
      {seconds && <path d="M50 54V20" stroke="#e2354a" strokeWidth="1.600" strokeLinecap="round" transform={`rotate(${now.getSeconds() * 6} 50 50)`} />}<circle cx="50" cy="50" r="2.800" fill={ink} />
    </svg>
  );
}
/** One dot for each day of the month. */
export function MonthDots() {
  const now = useNow(60000), n = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate(), left = n - now.getDate();
  return <div className="t-dots"><div aria-hidden>{Array.from({length: n}, (_, i) => <i key={i} data-gone={i < now.getDate() - 1 || undefined} />)}</div><p><span>{now.toLocaleDateString('en', {month: 'long'})}</span><span>{left} {left === 1 ? 'day' : 'days'} left</span></p></div>;
}
/** A number that counts up to where it belongs when it appears. */
export function useSoon(ms: number) { const [on, set] = useState(false); useEffect(() => { const t = setTimeout(() => set(true), ms); return () => clearTimeout(t); }, [ms]); return on; }
