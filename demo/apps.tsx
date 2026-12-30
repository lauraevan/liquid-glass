import {useId, type ReactNode} from 'react';
/**
 * Original artwork for the demo's app icons, drawn edge to edge on a 100 unit tile. Each is a stack of translucent sheets,
 * brighter towards the light, so overlaps show. White parts follow the text colour, which is how the tinted mode recolours them.
 */
function Art({children, defs}: {children: (sheet: (n?: 1 | 2) => string, id: string) => ReactNode; defs?: (id: string) => ReactNode}) {
  const id = useId().replace(/[^a-z0-9]/gi, '');
  const stop = (offset: number, o: number) => <stop offset={offset} stopColor="currentColor" stopOpacity={o} />;
  return (
    <svg viewBox="0 0 100 100" aria-hidden style={{width: '1.786em', height: '1.786em'}}>
      <defs><linearGradient id={`${id}s1`} x1="0" y1="0" x2="0" y2="1">{stop(0, 1)}{stop(1, 0.86)}</linearGradient><linearGradient id={`${id}s2`} x1="0" y1="0" x2="0" y2="1">{stop(0, 0.72)}{stop(1, 0.42)}</linearGradient>{defs?.(id)}</defs>
      {children((n = 1) => `url(#${id}s${n})`, id)}
    </svg>
  );
}
const petals = ['#ff9f2e', '#ffcf33', '#a5d64c', '#46c48e', '#3fa9f5', '#7a7cf0', '#c56be0', '#ff5f6d'];
const teeth = (n: number, r: number, R: number) => { // A gear with rounded shoulders.
  let d = '';
  for (let i = 0; i < n; i++) for (const [a, q] of [[-0.3, r], [-0.19, R], [0.19, R], [0.3, r]]) { const t = ((i + a) / n) * Math.PI * 2; d += `${d ? 'L' : 'M'}${(50 + Math.sin(t) * q).toFixed(2)} ${(50 - Math.cos(t) * q).toFixed(2)}`; }
  return `${d}Z`;
};
const hole = (r: number) => `M${50 - r} 50a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

export const APPS = {
  Music: <Art>{(s) => <><ellipse cx="35.5" cy="69" rx="11.5" ry="9.5" fill={s()} transform="rotate(-14 35.5 69)" /><ellipse cx="65.5" cy="62.5" rx="11.5" ry="9.5" fill={s()} transform="rotate(-14 65.5 62.5)" /><path d="M40.5 32.5c0-2.2 1.400-3.800 3.5-4.300l28.5-6.5c2.6-.6 4.5.8 4.5 3.300V62h-6.5V38.2L47 43.5V69h-6.5z" fill={s()} /></>}</Art>,
  Mail: <Art>{(s) => <><rect x="17" y="27" width="66" height="47" rx="9.5" fill={s(2)} /><path d="M19.5 69.5 42 49.5h16l22.5 20A9.5 9.5 0 0 1 73.5 74h-47a9.5 9.5 0 0 1-7-4.5" fill="currentColor" opacity=".5" /><path d="M18.800 31C20.400 28.5 23.2 27 26.5 27h47c3.300 0 6.100 1.5 7.700 4L56 54.2a9 9 0 0 1-12 0z" fill={s()} /></>}</Art>,
  Photos: <Art>{() => <g style={{mixBlendMode: 'multiply'}}>{petals.map((c, i) => <rect key={c} x="40" y="14" width="20" height="33" rx="10" fill={c} opacity=".86" transform={`rotate(${i * 45} 50 50)`} />)}</g>}</Art>,
  Maps: <Art>{(s) => <><path d="M0 58 100 24v17L0 75z" fill="currentColor" opacity=".5" /><path d="M26 0h15l22 100H48z" fill="currentColor" opacity=".34" /><circle cx="50" cy="50" r="25" fill="#0a7bff" /><circle cx="50" cy="50" r="25" fill="none" stroke="#fff" strokeWidth="3.6" /><path d="M50.900 34.700 62 61.6c.6 1.5-.8 2.900-2.2 2.2L50 58.800l-9.800 5c-1.400.7-2.800-.7-2.2-2.2l11.100-26.900c.4-.9 1.5-.9 1.800 0" fill={s()} /></>}</Art>,
  Notes: <Art>{() => <path d="M20 49h60M20 63.5h60M20 78h36" stroke="#b9b9bf" strokeWidth="4.2" strokeLinecap="round" />}</Art>,
  Weather: <Art defs={(id) => <linearGradient id={`${id}y`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe45c" /><stop offset="1" stopColor="#ffb31a" /></linearGradient>}>{(s, id) => <><circle cx="37" cy="40" r="18" fill={`url(#${id}y)`} /><path d="M34 74a14.5 14.5 0 0 1-1.5-28.900A20 20 0 0 1 70.2 49 12.700 12.700 0 0 1 71.5 74z" fill={s()} opacity=".93" /></>}</Art>,
  Files: <Art>{(s) => <><path d="M18 33.5a7.5 7.5 0 0 1 7.5-7.5h14c2 0 3.900.8 5.300 2.2l4.300 4.300h25.400A7.5 7.5 0 0 1 82 40v12H18z" fill={s(2)} /><path d="M18 48.5a7.5 7.5 0 0 1 7.5-7.5h49a7.5 7.5 0 0 1 7.5 7.5V67a7.5 7.5 0 0 1-7.5 7.5h-49A7.5 7.5 0 0 1 18 67z" fill={s()} /></>}</Art>,
  Settings: <Art>{(s) => <><path fillRule="evenodd" d={`${teeth(24, 31, 36)}${hole(24.5)}`} fill={s()} stroke={s()} strokeWidth="1.5" strokeLinejoin="round" /><path fillRule="evenodd" d={`${hole(24.5)}${hole(19)}`} fill="currentColor" opacity=".45" /><path d="M50 50V29M50 50l18.2 10.5M50 50 31.800 60.5" stroke={s()} strokeWidth="5" /><path fillRule="evenodd" d={`${hole(9)}${hole(4)}`} fill="currentColor" /></>}</Art>,
};
