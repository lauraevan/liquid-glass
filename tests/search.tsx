/** The sample in Settings > Liquid Glass at its clearest, 402 x 233 of a native 3x screenshot: a filter button and a search field over words whose place is known. */
import {createRoot} from 'react-dom/client';
import '../src/styles/index.css';
import {Glass, Icons, LiquidGlassProvider, SearchField, Slider} from '../src';

/** One line with its baseline at `y`, squeezed or spread to `width` so that the letters land where they do in the native font. */
const Line = ({x, y, size, weight, color, width, children}: {x: number; y: number; size: number; weight: number; color: string; width: number; children: string}) => (
  <span ref={(e) => { if (e) { e.style.letterSpacing = '0px'; e.style.letterSpacing = `${(width - e.offsetWidth) / (children.length - 1)}px`; } }}
    style={{position: 'absolute', left: x, top: y - 0.905 * size - (40 - 1.21 * size) / 2 - 0.063 * size, fontSize: size, lineHeight: '40px', fontWeight: weight, color, whiteSpace: 'nowrap'}}>{children}</span>);
createRoot(document.getElementById('root')!).render(
  <LiquidGlassProvider platform="ios" scheme="light" level={0}>
    <div style={{position: 'relative', width: 402, height: 233, overflow: 'hidden', background: '#f1f0f6'}}>
      <div style={{position: 'absolute', left: 16, top: 22.3, width: 370, height: 121.7, borderRadius: '0 0 30px 30px', background: 'rgb(231 228 221)'}} />
      <div style={{position: 'absolute', left: 16, top: 0, width: 370, height: 22.3, background: 'rgb(56 52 50)'}} />
      <Line x={32.5} y={70} size={24} weight={700} color="#000" width={260}>Welcome to Apple Park</Line>
      <Line x={32.5} y={104} size={24} weight={600} color="rgb(128 127 123)" width={216.5}>Cupertino, California</Line>
      <Line x={32.5} y={136} size={14} weight={400} color="#000" width={318.5}>Learn about the design and history of Apple Park,</Line>
      <Glass style={{position: 'absolute', left: 39, top: 76, width: 48, height: 48, display: 'grid', placeItems: 'center'}}><svg width="21" height="13" viewBox="0 0 21 13" stroke="#000" strokeWidth="1.900" strokeLinecap="round"><path d="M1.300 1.500h18.400M4 6.500h13M6 11.500h9" /></svg></Glass>
      <div style={{position: 'absolute', left: 98, top: 76, width: 268}}><SearchField /></div>
      <div style={{position: 'absolute', left: 16, top: 180, width: 370, height: 51.7, borderRadius: 26, background: '#fff'}} />
      <div style={{position: 'absolute', left: 60.7, top: 184, width: 280.6}}><Slider aria-label="Level" value={0} min={0} max={100} /></div>
    </div>
  </LiquidGlassProvider>);
