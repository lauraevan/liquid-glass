/** Bare glass in fixed places over a picture (`?src=`) or a drawn pattern, to compare with other renderings pixel by pixel. */
import {createRoot} from 'react-dom/client';
import {Glass, GlassContainer, LiquidGlassProvider} from '../src';
import '../src/styles/index.css';

const q = new URLSearchParams(location.search), src = q.get('src'), dark = q.has('dark'), level = Number(q.get('level') ?? 0.5), words = !q.has('bare');
const at = (x: number, y: number, w: number, h: number) => ({position: 'absolute', left: x, top: y, width: w, height: h, font: '600 14px var(--lg-font)'}) as const;
const lines = 'repeating-linear-gradient(0deg, #0003 0 2px, #0000 2px 20px), repeating-linear-gradient(90deg, #0003 0 2px, #0000 2px 20px), linear-gradient(120deg, #0a5f73, #35b7c0 40%, #f3efe8 60%, #a3542a)';
const Tile = ({name, x, y, ...rest}: {name: string; x: number; y: number; variant?: 'clear'; interactive?: boolean}) =>
  <Glass {...rest} id={name} radius={20} style={at(x, y, 179, 88)}>{words && <span style={{position: 'absolute', left: 14, top: 38}}>{name}</span>}</Glass>;

createRoot(document.getElementById('root')!).render(
  <LiquidGlassProvider scheme={dark ? 'dark' : 'light'} level={level} style={{position: 'fixed', inset: 0, background: src ? undefined : lines}}>
    {src && <img src={src} alt="" style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}} />}
    <Glass style={at(16, 32, 44, 44)} />
    <Glass radius={34} style={at(16, 102, 370, 214)} />
    <Glass style={at(16, 340, 101, 26)} />
    <Tile name="Regular" x={16} y={376} /><Tile name="Clear" x={207} y={376} variant="clear" />
    <Tile name="Interactive" x={16} y={476} interactive /><Tile name="Interactive-Clear" x={207} y={476} variant="clear" interactive />
    <GlassContainer spacing={Number(q.get('spacing') ?? 24)} style={{position: 'absolute', inset: '590px 0 0'}}>
      <Glass id="A" radius={20} style={at(29, 0, 106, 52)} /><Glass id="B" radius={20} style={at(145, 0, 106, 52)} />
    </GlassContainer>
    <Glass id="C" variant="clear" radius={20} style={at(267, 590, 106, 52)} />
  </LiquidGlassProvider>);
