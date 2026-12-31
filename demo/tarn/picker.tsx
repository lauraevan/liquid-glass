import {useEffect, useRef, useState, type CSSProperties} from 'react';
import {Grid3x3, Image as Picture, ImagePlus, Monitor, Sparkles, Sun} from 'lucide-react';
import {Slider, Toggle} from '../../src';
import {walls} from '../art';
import {ABSTRACT, glow, LIGHT, rings} from './glow';
import {useRoom} from './parts';
import {say, set, useTarn} from './store';

type Tab = 'Light' | 'Abstract' | 'Rings';
const TABS: [Tab, typeof Sun][] = [['Light', Sun], ['Abstract', Sparkles], ['Rings', Grid3x3]];
const source = (css: string) => /url\("(.+?)"\)/.exec(css)![1];
/** Chooses the wallpaper: light, colour, or a picture made of rings. */
export function Glowing({x, closing}: {/** Where its arrow points, from the left. */ x: number; closing: boolean}) {
  const room = useRoom(), wall = useTarn((s) => s.wall), on = useTarn((s) => s.rings), grain = useTarn((s) => s.grain), dim = useTarn((s) => s.dim);
  const [tab, setTab] = useState<Tab>(on ? 'Rings' : LIGHT.includes(wall) ? 'Light' : 'Abstract'), [pic, setPic] = useState(source(walls.volcano)), [size, setSize] = useState(8), file = useRef<HTMLInputElement>(null), last = useRef(0.66), own = useRef('');
  const w = 453 * room.u, left = Math.max(8, Math.min(room.w - w - 8, x - w / 2));
  const take = (f?: File | null) => { if (!f?.type.startsWith('image/')) return; if (own.current) URL.revokeObjectURL(own.current); setPic(own.current = URL.createObjectURL(f)); };
  useEffect(() => { const away = (e: Event) => { if (!(e.target as Element).closest?.('.t-glowing, .t-dock, .t-island')) set({popover: null}); }, key = (e: KeyboardEvent) => { if (e.key === 'Escape') set({popover: null}); }; document.addEventListener('pointerdown', away); document.addEventListener('keydown', key); return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', key); if (own.current) URL.revokeObjectURL(own.current); }; }, []);
  return (
    <div className="t-glowing" role="dialog" aria-label="Glowing" data-out={closing || undefined} style={{left, transformOrigin: `${x - left}px 100%`, '--at': `${x - left}px`} as CSSProperties}>
      <div>
        <header><b>Glowing</b><button type="button" onClick={() => set({popover: null})}>Close</button></header>
        <div className="t-tabs" role="tablist">{TABS.map(([t, I]) => <button type="button" role="tab" key={t} aria-selected={t === tab} onClick={() => setTab(t)}><I />{t}</button>)}</div>
        {tab !== 'Rings' ? <div className="t-swatches">{(tab === 'Light' ? LIGHT : ABSTRACT).map((n) => <button type="button" key={n} aria-pressed={!on && wall === n} onClick={() => set({wall: n, rings: null})}><i style={{background: glow(n, true)}} /><span>{n}</span></button>)}</div>
          : <div className="t-rings-tab"><button type="button" className="t-drop" style={{background: `linear-gradient(rgb(0 0 0 / .35), rgb(0 0 0 / .35)), url("${pic}") center / cover`}} onClick={() => file.current!.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); e.stopPropagation(); take(e.dataTransfer.files[0]); }}><ImagePlus />Drop an image or click to choose</button><input ref={file} type="file" accept="image/*" hidden onChange={(e) => take(e.target.files?.[0])} />
            <label>Ring size<Slider aria-label="Ring size" min={5} max={18} step={1} value={size} onChange={setSize} /><span>{size}</span></label><button type="button" className="t-wide" onClick={async () => { try { set({rings: await rings(pic, size)}); } catch { say('Can’t read that picture'); } }}><Monitor />Apply</button></div>}
        <hr />
        <div className="t-line">Grain effect<Toggle size="small" aria-label="Grain effect" checked={grain > 0} onChange={(o) => { if (!o) last.current = grain; set({grain: o ? last.current : 0}); }} /></div>
        <label>Intensity<Slider aria-label="Intensity" min={0} max={1} step={0.01} value={grain} onChange={(v) => set({grain: v})} /><span>{Math.round(grain * 100)}%</span></label>
        <label>Dim<Slider aria-label="Dim" min={0} max={0.7} step={0.01} value={dim} onChange={(v) => set({dim: v})} /><span>{Math.round(dim * 100)}%</span></label>
        <hr />
        <button type="button" className="t-wide" onClick={() => { say('Wallpaper set'); set({popover: null}); }}><Picture />Set as background</button>
      </div>
    </div>
  );
}
