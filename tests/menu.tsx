/** A long menu over coloured cards, 402 x 874, placed as in the UIKit recreation it is compared with. `?light` for the light one. */
import {createRoot} from 'react-dom/client';
import * as L from 'lucide-react';
import '../src/styles/index.css';
import {LiquidGlassProvider, MenuPanel} from '../src';

const light = location.search === '?light', none = () => {};
const cards = ['rgb(153 204 250)', 'rgb(191 171 242)', 'rgb(247 196 145)', 'rgb(166 219 194)', 'rgb(235 168 187)', 'rgb(186 201 250)'];
createRoot(document.getElementById('root')!).render(
  <LiquidGlassProvider platform="ios" scheme={light ? 'light' : 'dark'}>
    <div style={{position: 'relative', width: 402, height: 874, overflow: 'hidden', background: light ? '#fff' : '#000'}}>
      {cards.map((c, i) => <div key={c} style={{position: 'absolute', left: 20, width: 362, top: 310 + i * 108, height: 92, borderRadius: 18, background: c}} />)}
      <MenuPanel open onClose={none} anchor={{left: 136, right: 386, top: 25, bottom: 25}} items={[{section: 'Options', items: [
        {label: 'Copy', icon: <L.Files />}, {label: 'Share', detail: 'Send to a contact', icon: <L.Share />}, {label: 'Favorite', checked: true, icon: <L.Heart fill="currentColor" />}, '-',
        {label: 'Sort By', icon: <L.ArrowUpDown />, items: []}, '-',
        {row: [{label: 'Cut', icon: <L.Scissors />}, {label: 'Paste', icon: <L.ClipboardPaste />}, {label: 'Duplicate', icon: <L.CopyPlus />}]}, '-',
        {label: 'Archive', disabled: true, icon: <L.Archive />}, {label: 'Delete', destructive: true, icon: <L.Trash2 />}, {label: 'Keep Open', icon: <L.Pin />}, '-', {label: 'Repeat It', icon: <L.Clock />}]}]} />
    </div>
  </LiquidGlassProvider>);
