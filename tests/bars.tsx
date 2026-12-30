/** The bottoms of Safari (at three glass levels) and Podcasts as in native 3x screenshots, 402 wide. The page behind is rebuilt from a few shapes. */
import {createRoot} from 'react-dom/client';
import '../src/styles/index.css';
import {AddressBar, LiquidGlassProvider, MiniPlayer} from '../src';

const none = () => {};
const at = (left: number, top: number, width: number, height: number, background: string, more: object = {}) => <div style={{position: 'absolute', left, top, width, height, background, ...more}} />;
const Safari = ({level}: {level: number}) => (
  <LiquidGlassProvider platform="ios" scheme="light" level={level}>
    <div style={{position: 'relative', width: 402, height: 97, overflow: 'hidden', background: 'linear-gradient(90deg, rgb(78 40 42), rgb(58 38 44) 22%, rgb(38 36 48) 40%, rgb(44 46 60) 66%, rgb(38 37 51) 85%, rgb(33 31 44))'}}>
      {at(-45, -46, 91, 88, 'radial-gradient(circle at 45% 60%, rgb(255 178 150), rgb(238 128 108))', {borderRadius: '50%'})}
      {at(152, 7, 34, 34, 'rgb(196 184 200)', {borderRadius: 6, rotate: '-12deg'})}{at(161, 10, 20, 24, 'rgb(28 98 190)', {rotate: '-12deg'})}
      {at(204, -8, 146, 22, 'rgb(168 164 194)', {rotate: '-9deg'})}
      {at(198, 24, 46, 36, 'rgb(206 128 112)', {borderRadius: 18})}{at(186, 20, 40, 9, 'rgb(206 128 112)', {borderRadius: 5, rotate: '14deg'})}{at(224, 60, 60, 44, 'rgb(132 112 102)', {rotate: '40deg'})}
      <AddressBar style={{position: 'absolute', left: 0, right: 0, top: 7}} address="macstories.net" onBack={none} onPageMenu={none} onAddress={none} onReload={none} onTabs={none} />
    </div>
  </LiquidGlassProvider>);
createRoot(document.getElementById('root')!).render(<>
  <Safari level={0} /><Safari level={0.5} /><Safari level={1} />
  <LiquidGlassProvider platform="ios" scheme="light">
    <div style={{position: 'relative', width: 402, height: 130, overflow: 'hidden', background: '#fff'}}>
      {at(20, 14, 58, 58, 'linear-gradient(rgb(112 166 98) 16%, rgb(250 194 74) 16% 36%, rgb(248 160 70) 36% 52%, rgb(226 96 90) 52% 70%, rgb(150 110 190) 70% 85%, rgb(100 180 230) 85%)', {borderRadius: 5})}{at(94, 2, 292, 1, '#e5e5e7')}{at(94, 81, 292, 1, '#e5e5e7')}
      <MiniPlayer style={{position: 'absolute', left: 0, right: 0, top: 20}} overline="NPC: Next Portable Console" title="Anbernic Floods the Market" artwork={<i style={{background: '#d8d8d6'}} />} tint="rgb(255 149 0)" playing onPlay={none} />
    </div>
  </LiquidGlassProvider></>);
