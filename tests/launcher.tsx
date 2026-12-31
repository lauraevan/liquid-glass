/** The app launcher alone, for comparing with Apple's screenshot: `?src=` is the wallpaper, `dark` the scheme. */
import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import {AppIcon, AppLauncher, LiquidGlassProvider} from '../src';
import '../src/styles/index.css';

const q = new URLSearchParams(location.search), src = q.get('src');
const release = ['Productivity & Finance', 'Utilities', 'Social', 'Entertainment', 'Creativity', 'Information & Reading', 'Other'];
const work = ['Mail', 'Calendar', 'Notes', 'Reminders', 'Contacts', 'Keynote', 'Pages', 'Numbers', 'Terminal', 'Preview', 'Time Machine', 'Script Editor', 'Shortcuts', 'Stickies', 'TextEdit'];
const apps = [...work.map((n) => [n, 'Productivity & Finance']), ['Music', 'Entertainment'], ['Safari', 'Utilities'], ['Health', 'Other'], ...(q.has('all') ? [['Messages', 'Social'], ['Photos', 'Creativity'], ['Books', 'Information & Reading']] : [])].map(([name, category]) => ({id: name, name, category, phone: name === 'Health', icon: <AppIcon name={name} size={62} background="linear-gradient(#4fc3ff, #0a6cff)" />}));
function Bench() {
  const [open, setOpen] = useState(true), [said, setSaid] = useState('');
  return (
    <LiquidGlassProvider scheme={q.has('dark') ? 'dark' : 'light'} level={Number(q.get('level') ?? 0.5)} contained style={{height: '100%'}}>
      {src ? <img src={src} alt="" style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}} /> : <div style={{position: 'absolute', inset: 0, background: `#${q.get('page') ?? '7a6a60'}`}} />}
      <button type="button" style={{position: 'relative'}} onClick={() => setOpen(true)}>Open</button><output>{said}</output>
      <AppLauncher siri={q.has('siri')} open={open} onOpenChange={setOpen} apps={apps.map((a) => ({...a, onOpen: () => setSaid(`opened ${a.name}`)}))} recent={work} categories={release} onAsk={(t) => setSaid(`asked ${t}`)} onBack={() => { setOpen(false); setSaid('back'); }} />
    </LiquidGlassProvider>
  );
}
createRoot(document.getElementById('app')!).render(<Bench />);
