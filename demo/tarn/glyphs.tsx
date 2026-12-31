import type {CSSProperties, ReactNode} from 'react';
/** `n` units of the desktop. One unit is one pixel of the design it was measured from. */
export const u = (n: number) => `calc(${n} * var(--u))`;
const make = (w: number, h: number, children: ReactNode) => ({size, style}: {size?: number; style?: CSSProperties}) => (
  <svg viewBox={`0 0 ${w} ${h}`} aria-hidden style={{width: u(size ?? w), height: u(((size ?? w) * h) / w), display: 'block', flex: 'none', ...style}} fill="currentColor" stroke="none">{children}</svg>
);
const round = {stroke: 'currentColor', strokeWidth: 2.2, strokeLinejoin: 'round'} as const;
export const Rewind = make(27, 17, <path {...round} d="M12.3 2.200v12.600L2 8.500zM25.300 2.200v12.600L15 8.500z" />);
export const Forward = make(27, 17, <path {...round} d="M14.700 2.200v12.600L25 8.500zM1.700 2.200v12.600L12 8.500z" />);
export const Pause = make(17, 22, <><rect x="0" y="0" width="6.200" height="22" rx="1.700" /><rect x="10.600" y="0" width="6.200" height="22" rx="1.700" /></>);
export const Play = make(17, 22, <path {...round} strokeWidth={3} d="M2.200 2.600v16.800L15.300 11z" />);
/** A clear night, as it stands beside the forecast. */
export const Night = make(44, 46, <g fill="none" stroke="currentColor" strokeWidth="3.300" strokeLinecap="round" strokeLinejoin="round"><path d="M15.500 11.500a16.500 16.500 0 1 0 22 21.500A16.800 16.800 0 0 1 15.500 11.500z" /><g fill="currentColor" strokeWidth="1.400"><path d="M33.500 11.500c.9 4.700 2 5.800 6.700 6.700-4.700.9-5.800 2-6.700 6.700-.9-4.700-2-5.800-6.700-6.700 4.700-.9 5.800-2 6.700-6.700zM24.500 2.500c.6 3 1.300 3.700 4.300 4.300-3 .6-3.700 1.300-4.300 4.300-.6-3-1.300-3.700-4.300-4.300 3-.6 3.700-1.300 4.300-4.300z" /></g></g>);
/** The mark of Tarn: a small lake below a ridge. */
export const Mark = make(100, 100, <><path fill="#dff1ff" d="M8 56 34 24c2-2.500 5-2.500 7 0l11 14 7-8c2-2.300 5-2.300 7 0l26 26z" /><path fill="#0b3f8c" opacity=".35" d="M37.500 22.200 41 24l11 14-7 18H34z" /><path fill="#fff" d="M8 61h84c-2 14-20 23-42 23S10 75 8 61z" opacity=".92" /><path d="M24 69h30M40 76h28" stroke="#1d7ae8" strokeWidth="3.200" strokeLinecap="round" /></>);

const CAT = ['......rrrrrw......', '....rrrrrrrww.....', '...rrrrrrrr.......', '..rrrrrrrrr.......', '.wwwwwwwwwwww.....', '.wwwwwwwwwwww.....', '..gggggggggg......', '.ggggggggggggg....', '.gkkggggggkkgg....', '.gkkggkkggkkgg....', '.gggggkkgggggg....', '..gggkggkgggg.....', '...rrrrrrrrr....gg', '..rrrwrrrwrrr..ggg', '..rrrrwrwrrrr.gg..', '..rrrrrwrrrrrggg..', '..gggrrrrrgggg....', '..gg.gg..gg.gg....'];
const INK: Record<string, string> = {r: '#d3213a', w: '#fff', k: '#15161c', g: '#e6e8ef'};
/** A cat of our own, in 18 x 18. It wears the hat in December only. */
export function Cat({hat, blink}: {hat: boolean; blink: boolean}) {
  return (
    <svg viewBox="-0.5 0 19 18.4" shapeRendering="crispEdges" aria-hidden style={{width: u(72), height: u(70)}}>
      {CAT.flatMap((row, y) => [...row].map((c, x) => {
        if (c === '.') return null;
        if (!hat && y < 6) { const ear = x > 1 && x < 12 && (y === 5 || (y > 2 && Math.abs(x - 6.5) > 5.4 - (y - 3))) && (y === 5 || Math.abs(x - 6.5) > 2.4); return ear ? <rect key={`${x} ${y}`} x={x} y={y} width="1.02" height="1.02" fill={INK.g} /> : null; }
        const eye = y === 8 && c === 'k', shut = blink && y === 9 && c === 'k' && (x < 5 || x > 8);
        if (shut) c = 'g';
        return <rect key={`${x} ${y}`} x={x} y={eye && blink ? y + 0.6 : y} width="1.02" height={eye && blink ? 0.42 : 1.02} fill={INK[c]} />;
      }))}
    </svg>
  );
}
