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

/** Rows of the cat, as colour, first row, and spans of cells. A thin dark line is drawn round the whole of it. */
type Rows = [string, number, [number, number][][]];
const same = (n: number, ...s: [number, number][]) => Array.from({length: n}, () => s);
const HAT: Rows[] = [
  ['#d0243c', 1, [[[13, 21]], [[11, 21]], [[10, 22]], [[8, 21]], [[7, 21]], [[6, 21]], [[5, 21]]]], ['#9d1a30', 3, [[[19, 21]], [[18, 21]], [[19, 21]], [[18, 20]], [[17, 21]]]],
  ['#fff', 0, [[[21, 26]], [[21, 26]], [[22, 26]], [[23, 25]]]], ['#fff', 8, [[[2, 20]], [[0, 20]], [[0, 27]], [[0, 27]], [[0, 5], [20, 26]]]], 
];
const EARS: Rows[] = [['#fff', 5, [[[3, 5], [20, 22]], [[3, 7], [18, 22]], [[2, 8], [17, 23]], [[2, 23]], [[2, 23]], [[1, 24]], [[1, 24]], [[1, 24]]]], ['#f2b3bb', 7, [[[4, 6], [19, 21]], [[4, 6], [19, 21]]]]];
const BODY: Rows[] = [
  ['#fff', 12, [...same(6, [1, 24]), [[2, 23]], [[3, 22]], [[5, 20]], [[6, 19]]]], ['#cfe0ea', 12, [[[5, 21]], [[2, 5], [20, 23]]]], ['#f4e3a4', 14, [[[9, 10], [18, 19]]]], ['#f6c6cb', 17, [[[4, 7], [18, 21]]]],
  ['#15161c', 16, [[[12, 14]], [[11, 12], [14, 15]], [[11, 12], [14, 15]]]], ['#2e4a43', 22, [[[7, 18]]]],
  ['#c9223b', 23, [[[6, 19]], [[5, 20]], [[4, 21]], [[4, 21]], [[4, 21]], [[4, 21]], [[4, 21]], [[5, 20]]]], ['#fff', 24, [[[8, 9], [13, 15]], [[8, 10], [12, 14]], [[9, 13]], [[11, 14], [16, 17]], [[12, 17]], [[12, 13], [15, 16]]]],
  ['#6b1626', 30, [[[5, 8], [17, 20]]]], ['#fff', 31, [[[4, 7], [9, 12], [13, 16], [18, 21]], [[4, 7], [9, 12], [13, 16], [18, 21]], [[5, 7], [10, 12], [13, 15], [18, 20]], [[4, 7], [9, 12], [13, 16], [18, 21]]]],
  ['#fff', 27, [[[30, 33]], [[28, 33]], [[28, 34]], [[26, 32]], [[26, 31]], [[24, 30]], [[22, 28]], [[22, 27]]]], ['#cfe0e9', 28, [[[31, 33]], [[29, 30]], [[28, 30]], [[26, 27]], [[26, 28]], [[23, 25]], [[24, 26]]]],
];
const OPEN: Rows[] = [['#15161c', 13, same(3, [8, 9], [17, 18])]], SHUT: Rows[] = [['#15161c', 15, [[[7, 10], [16, 19]]]]];
const cells = (rows: Rows[], grow = 0) => rows.map(([, y, r]) => r.map((l, i) => l.map(([a, b]) => `M${a - grow} ${y + i - grow}H${b + grow}V${y + i + 1 + grow}H${a - grow}z`).join('')).join('')).join('');
/** A cat of our own, in small squares. It wears the hat in December only. */
export function Cat({hat, blink}: {hat: boolean; blink: boolean}) {
  const all = [...(hat ? [] : EARS), ...BODY, ...(hat ? HAT : [])];
  return <svg viewBox="-1 -1 36 37" shapeRendering="crispEdges" aria-hidden style={{width: u(72), height: u(74)}}><path d={cells(all, 0.9)} fill="#0b0c13" />{[...all, ...(blink ? SHUT : OPEN)].map((r, i) => <path key={i} d={cells([r])} fill={r[0]} />)}</svg>;
}
