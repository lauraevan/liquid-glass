import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import {LiquidGlassProvider, LockClock} from '../src';
import '../src/styles/index.css';

/** The lock screen clock over a plain sky: `?t=12:38&h=189`. */
const q = new URLSearchParams(location.search);
function Bench() {
  const [time, setTime] = useState(q.get('t') ?? '9:41');
  return (
    <div style={{background: 'linear-gradient(rgb(112 154 171), rgb(136 170 187) 25%, rgb(167 190 204) 50%, rgb(180 199 213) 72%, rgb(191 207 222))', height: 273, width: 289, display: 'grid', justifyItems: 'center', alignContent: 'start', paddingTop: 11, boxSizing: 'border-box'}}>
      <LockClock time={time} date="Tue Apr 1" height={Number(q.get('h') ?? 189)} /><button type="button" style={{position: 'fixed', top: 290}} onClick={() => setTime('10:27')}>Later</button>
    </div>
  );
}
createRoot(document.getElementById('app')!).render(<LiquidGlassProvider><Bench /></LiquidGlassProvider>);
