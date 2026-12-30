/** The bottom of Apple Music as in a native 3x screenshot, 440 x 147: the same cards and words lie behind the same bars. */
import {createRoot} from 'react-dom/client';
import '../src/styles/index.css';
import {S} from '../demo/symbols';
import {LiquidGlassProvider, NowPlayingBar, TabBar} from '../src';

const card = (x: number, y: number, w: number, h: number, background: string) => <div style={{position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: 9, background}} />;
const words = (x: number, y: number, size: number, weight: number, color: string, text: string) => <div style={{position: 'absolute', left: x, top: y, fontSize: size, lineHeight: '20px', fontWeight: weight, color, whiteSpace: 'nowrap'}}>{text}</div>;
const pink = 'linear-gradient(90deg, rgb(237 117 65), rgb(234 74 84) 10%, rgb(235 109 156) 21%, rgb(232 96 136) 42%, rgb(227 81 117) 52%, rgb(221 59 74) 73%, rgb(221 57 66))';
const TABS = [['Home', S.home], ['New', S.grid], ['Radio', S.radio], ['Library', S.library], ['Search', S.search]].map(([label, icon]) => ({value: label as string, label: label as string, icon}));
createRoot(document.getElementById('root')!).render(
  <LiquidGlassProvider platform="ios" scheme="dark">
    <div style={{position: 'relative', width: 440, height: 147, overflow: 'hidden', background: '#000'}}>
      {card(20, -180, 191.7, 202.8, 'rgb(96 181 248)')}{card(223.7, -180, 191.7, 202.8, pink)}{card(427.5, -180, 190, 202.8, 'rgb(83 133 170)')}
      {card(20, 141, 191.7, 200, 'rgb(222 158 133)')}{card(223.7, 141, 191.7, 200, 'rgb(185 172 189)')}{card(427.5, 141, 190, 200, 'rgb(231 124 118)')}
      {words(20, 30, 15, 500, '#fff', 'New Music')}{words(20, 47.5, 15, 400, '#8e8e93', 'Radio Station')}
      {words(223.7, 30, 15, 500, '#fff', 'Laura Garrett’s Station')}{words(223.7, 47.5, 15, 400, '#8e8e93', 'Radio Station')}
      {words(427.5, 30, 15, 500, '#fff', 'Ballads')}{words(427.5, 47.5, 15, 400, '#8e8e93', 'Radio')}
      {words(20, 105, 22, 700, '#fff', 'Smooth Operators')}
      <TabBar style={{position: 'absolute', left: 0, right: 0, top: 0}} fill items={TABS} tint="rgb(0 145 255)" accessory={<NowPlayingBar title="Flashing Lights (feat. Dwele)" artist="Kanye West" artwork={<i style={{background: '#7a3a7c'}} />} onNext={() => {}} />} />
    </div>
  </LiquidGlassProvider>);
