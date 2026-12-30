import {createContext, useContext, useEffect, useRef, useState, type ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import * as L from 'lucide-react';
import {
  ActionSheet, ActivityView, Alert, AppIcon, Avatar, Badge, Banner, Button, ButtonGroup, Calendar, Checkbox, CircularProgress, CloseButton, ColorPicker, ColorWell, ComboBox,
  ContextMenu, ControlCenter, ControlModule, ControlSlider, ControlTile, DatePicker, Desktop, DisclosureGroup, Dock, DynamicIsland, EditMenu, EmptyState, FaceID, Gauge, Glass,
  GlassContainer, GroupBox, HUD, Icons, Inspector, Keyboard, LargeTitle, LevelIndicator, LiquidGlassProvider, List, ListRow, ListSection, LiveActivity, LockClock, Menu, MenuBar, NavigationBar,
  Notification, OutlineView, PageView, PasskeySheet, PathControl, PermissionAlert, PhoneFrame, Popover, PopUpButton, ProgressBar, RadioGroup, RatingIndicator, ReviewPrompt, ScrollView,
  MacControlCenter, MAC_CONTROL_VALUES, MAC_CONTROLS, SearchField, SearchOrAsk, SecureField, SegmentedControl, Sheet, Sidebar, Siri, Slider, Spinner, Stepper, TabBar, Table, Text, TextArea, TextField, TimePicker, Toggle, TokenField, Toolbar,
  ToolbarButton, Tooltip, Widget, Window, type MacControlValues, type MenuEntry, type PhoneFrameProps, type Scheme, type SearchResult, type SiriMessage,
} from '../src';
import {supportsRefraction} from '../src/core';
import {ALBUMS, walls} from './art';
import {S} from './symbols';
import '../src/styles/index.css';
import './demo.css';

const TILES: [string, string, ReactNode][] = [
  ['Music', 'linear-gradient(#ff6a80, #fa1f43)', <L.Music fill="currentColor" />], ['Mail', 'linear-gradient(#5ac8ff, #0a6cff)', <L.Mail />], ['Photos', 'linear-gradient(#ffd36e, #ff7a59)', <L.Flower2 />],
  ['Maps', 'linear-gradient(#8fe07a, #28a745)', <L.Navigation fill="currentColor" />], ['Notes', 'linear-gradient(#ffe27a, #ffb800)', <L.NotebookPen />], ['Weather', 'linear-gradient(#4aa8ff, #1b5fe0)', <L.CloudSun />],
  ['Files', 'linear-gradient(#7cc8ff, #2a8cff)', <L.Folder fill="currentColor" />], ['Settings', 'linear-gradient(#b8bcc6, #70747f)', <L.Settings />],
];
const icon = (n: string, size?: number, mode?: 'default' | 'dark' | 'clear' | 'tinted') => { const t = TILES.find((x) => x[0] === n)!; return <AppIcon key={n + mode} name={t[0]} background={t[1]} glyph={t[2]} size={size} mode={mode} />; };
const Art = ({i, size = 48}: {i: number; size?: number}) => <span style={{width: size, height: size, borderRadius: size / 6, background: ALBUMS[i].art, flex: 'none', display: 'block'}} />;

const FILE_MENU: MenuEntry[] = [
  {row: [{label: 'Copy', icon: <L.Copy />}, {label: 'Share', icon: <L.Share />}, {label: 'Pin', icon: <L.Pin />}]},
  {label: 'Favourite', icon: <L.Heart />}, {label: 'Move to', icon: <L.Folder />, items: [{label: 'Documents'}, {label: 'Archive'}]},
  '-', {label: 'Delete', icon: <L.Trash2 />, destructive: true},
];

/** Fills the window with a phone's screen instead of drawing the phone around it. */
const Full = createContext(false);
function Screen(p: PhoneFrameProps) {
  const {island, statusBar, statusColor, children, ...rest} = p;
  return useContext(Full) ? <LiquidGlassProvider {...rest} contained className="d-full">{children}</LiquidGlassProvider> : <PhoneFrame {...p} />;
}

function MusicPhone({scheme}: {scheme: Scheme}) {
  const [tab, setTab] = useState('home'), [small, setSmall] = useState(false), [sheet, setSheet] = useState(false), [play, setPlay] = useState(false), [share, setShare] = useState(false);
  return (
    <Screen scheme={scheme} accent="var(--lg-pink)" island={<DynamicIsland leading={<Art i={4} size={22} />} trailing={<L.AudioLines size={18} color="#ff5b7f" />}>
      <div className="d-island"><Art i={4} size={52} /><div><b>{ALBUMS[4].title}</b><small>Now playing</small></div><L.AudioLines color="#ff5b7f" /></div><ProgressBar value={0.4} aria-label="Playback" /></DynamicIsland>}>
      <ScrollView onDirectionChange={(d) => setSmall(d === 'down')}
        header={<div className="d-head"><NavigationBar display="large" title="Listen Now" trailing={<ButtonGroup><ToolbarButton aria-label="Share" icon={<L.Share />} onClick={() => setShare(true)} /><Menu items={FILE_MENU} align="end"><ToolbarButton aria-label="More" icon={<L.Ellipsis />} /></Menu></ButtonGroup>} /></div>}
        footer={<TabBar value={tab} onChange={setTab} minimized={small} onExpand={() => setSmall(false)}
          accessory={<div className="d-now"><Art i={4} size={30} /><b onClick={() => setSheet(true)}>{ALBUMS[4].title}<small>{ALBUMS[4].artist}</small></b><ToolbarButton aria-label={play ? 'Pause' : 'Play'} icon={play ? <L.Pause fill="currentColor" /> : <L.Play fill="currentColor" />} onClick={() => setPlay(!play)} /></div>}
          items={[{value: 'home', label: 'Home', icon: S.home}, {value: 'new', label: 'New', icon: S.grid}, {value: 'radio', label: 'Radio', icon: S.radio}, {value: 'library', label: 'Library', icon: S.library}, {value: 'search', label: 'Search', icon: S.search, badge: undefined}]} />}>
        <LargeTitle>Listen Now</LargeTitle>
        <div className="d-albums">{ALBUMS.map((a) => <button key={a.title} onClick={() => setSheet(true)}><span style={{background: a.art}} /><b>{a.title}</b><small>{a.artist}</small></button>)}</div>
        <List style={{background: 'none'}}><ListSection header="Recent">{ALBUMS.slice(0, 5).map((a, i) => <ListRow key={a.title} icon={<Art i={i} size={30} />} title={a.title} subtitle={a.artist} onSelect={() => setSheet(true)}
          swipeActions={[{label: 'Pin', icon: <L.Pin />, color: 'var(--lg-orange)'}, {label: 'Delete', icon: <L.Trash2 />, destructive: true}]} />)}</ListSection></List>
      </ScrollView>
      <Sheet open={sheet} onOpenChange={setSheet} detents={['medium', 'large']} title={ALBUMS[4].title} trailing={<Button size="large" variant="prominent" aria-label="Done" icon={<L.Check />} onClick={() => setSheet(false)} />}>
        <div className="d-player"><Art i={4} size={150} /><Slider defaultValue={38} aria-label="Position" /><Toolbar style={{padding: 0, justifyContent: 'center'}}><ToolbarButton aria-label="Previous" icon={<L.Rewind fill="currentColor" />} /><ToolbarButton aria-label="Play" icon={<L.Play fill="currentColor" />} /><ToolbarButton aria-label="Next" icon={<L.FastForward fill="currentColor" />} /></Toolbar>
          <Slider defaultValue={60} aria-label="Volume" minLabel={<L.Volume1 size={18} />} maxLabel={<L.Volume2 size={20} />} /></div>
      </Sheet>
      <ActivityView open={share} onOpenChange={setShare} title="Listen Now" subtitle="8 albums" preview={<Art i={2} size={40} />} people={[{name: 'Ada L'}, {name: 'Sam K'}, {name: 'Noor B'}, {name: 'Leo M'}]} apps={['Mail', 'Notes', 'Files'].map((n) => ({name: n, icon: icon(n, 60)}))} actions={[{label: 'Copy', icon: <L.Copy />}, {label: 'Add to Reading List', icon: <L.Glasses />}]} />
    </Screen>
  );
}

function LockPhone({scheme}: {scheme: Scheme}) {
  const [cc, setCc] = useState(false);
  return (
    <Screen scheme={scheme} statusColor="#fff" style={{background: ALBUMS[4].art.replace('center', '22% 50%')}}>
      {cc ? (
        <div className="d-cc"><ControlCenter>
          <ControlModule className="d-conn"><ControlTile label="Aeroplane Mode" icon={<L.Plane />} color="var(--lg-orange)" /><ControlTile label="Wi-Fi" icon={<L.Wifi />} defaultOn /><ControlTile label="Bluetooth" icon={<L.Bluetooth />} defaultOn /><ControlTile label="Cellular" icon={<L.Signal />} defaultOn color="var(--lg-green)" /></ControlModule>
          <ControlModule className="d-media"><b>{ALBUMS[4].title}</b><span><L.Rewind fill="currentColor" /><L.Play fill="currentColor" /><L.FastForward fill="currentColor" /></span></ControlModule>
          <ControlTile wide label="Focus" icon={<L.Moon />} color="var(--lg-indigo)" /><ControlSlider label="Brightness" icon={<L.Sun />} defaultValue={0.7} /><ControlSlider label="Volume" icon={<L.Volume2 />} defaultValue={0.35} />
          <ControlTile label="Rotation lock" icon={<L.LockKeyhole />} color="var(--lg-red)" /><ControlTile label="Torch" icon={<L.Flashlight />} /></ControlCenter></div>
      ) : (
        <div className="d-lock"><LockClock date="Monday 14 September" /><div className="d-stack"><LiveActivity><Text textStyle="headline">Ferry to Sausalito</Text><ProgressBar value={0.6} detail="Arrives in 12 min" aria-label="Trip" /></LiveActivity>
          <Notification icon={icon('Mail', 38)} title="Noor" time="9:41" body="Tickets are booked. See you at the pier!" stack={3} /></div></div>
      )}
      <div className="d-lockbar"><Button size="large" aria-label="Torch" icon={<L.Flashlight />} /><Button size="large" onClick={() => setCc(!cc)}>{cc ? 'Lock Screen' : 'Control Centre'}</Button><Button size="large" aria-label="Camera" icon={<L.Camera />} /></div>
    </Screen>
  );
}

const FILES = [{name: 'Field notes', kind: 'Document', size: 24, date: '12 Sep'}, {name: 'Harbour', kind: 'Image', size: 4100, date: '9 Sep'}, {name: 'Budget', kind: 'Spreadsheet', size: 310, date: '2 Sep'}, {name: 'Interview', kind: 'Audio', size: 18200, date: '28 Aug'}, {name: 'Roadmap', kind: 'Slides', size: 960, date: '20 Aug'}];
function Mac({scheme: given, controls = false}: {scheme: Scheme; controls?: boolean}) {
  const [cc, setCc] = useState(false), [vals, setVals] = useState<MacControlValues>({...MAC_CONTROL_VALUES, dark: given === 'dark'}), [pins, setPins] = useState<string[]>([]), [track, setTrack] = useState(4), [play, setPlay] = useState(false);
  const scheme: Scheme = vals.dark ? 'dark' : 'light';
  useEffect(() => setVals((v) => ({...v, dark: given === 'dark'})), [given]);
  useEffect(() => { if (controls) { const stage = document.body.querySelector('.d-stage[data-mac]'); if (stage) stage.scrollLeft = 1e4; const t = setTimeout(() => setCc(true), 500); return () => clearTimeout(t); } }, [controls]);
  const [sel, setSel] = useState('Harbour'), [insp, setInsp] = useState(false), [siri, setSiri] = useState<Asking>({}), [side, setSide] = useState(true), [about, setAbout] = useState(false), [front, setFront] = useState(0), [hud, setHud] = useState(false), [view, setView] = useState('List');
  const f = FILES.find((x) => x.name === sel)!;
  const volume = () => { setHud(true); setTimeout(() => setHud(false), 1600); };
  return (
    <Desktop scheme={scheme} wallpaper={walls.cliff} className="d-mac"
      menuBar={<MenuBar tone="light" menus={[{label: <L.Hexagon size={15} fill="currentColor" />, items: [{label: 'About This Mac', onSelect: () => setAbout(true)}, '-', {label: 'System Settings…', icon: <L.Settings />}, '-', {label: 'Sleep'}, {label: 'Restart…'}]},
        {label: 'Files', bold: true, items: [{label: 'About Files'}, {label: 'Settings…', shortcut: '⌘,'}]},
        {label: 'File', items: [{label: 'New Window', icon: <L.SquarePlus />, shortcut: '⌘N'}, {label: 'New Folder', shortcut: '⇧⌘N'}, {label: 'Open With', items: [{label: 'Preview'}, {label: 'Photos'}, '-', {label: 'Other…'}]}, '-', {label: 'Print…', icon: <L.Printer />, shortcut: '⌘P', disabled: true}]},
        {label: 'View', items: [{label: 'as Icons', checked: false, shortcut: '⌘1'}, {label: 'as List', checked: true, shortcut: '⌘2'}, '-', {label: 'Show Inspector', checked: insp, onSelect: () => setInsp(!insp)}]}]}
        status={<>{pins.map((id) => { const c = MAC_CONTROLS.find((x) => x.id === id)!; return <button key={id} aria-label={c.label} title={c.label} onClick={() => setPins(pins.filter((p) => p !== id))}>{c.icon}</button>; })}<button aria-label="Volume" onClick={volume}><Icons.speakerHigh /></button><Icons.wifi /><Icons.battery className="d-battery" /><button className="d-ccbutton" aria-label="Control Center" aria-expanded={cc} onClick={() => setCc(!cc)}><Icons.controls /></button><button aria-label="Siri" onClick={() => setSiri({ask: true})}><Icons.siriMenu /></button><span>Mon 14 Sep 9:41</span></>} />}
      dock={<Dock items={[...TILES.slice(0, 6).map(([n], i) => ({name: n, icon: icon(n), running: i < 2})), '-', {name: 'Settings', icon: icon('Settings')}]} />}>
      {!controls && <><Window title="Settings" active={front === 1} onPointerDown={() => setFront(1)} width={430} height={400} style={{position: 'absolute', right: 40, top: 70, zIndex: front === 1 ? 2 : 1}}>
        <div className="d-form"><GroupBox title="Appearance"><div className="d-line"><span>Accent colour</span><ColorWell /></div><div className="d-line"><span>Show scroll bars</span><PopUpButton options={[{value: 'a', label: 'Automatically'}, {value: 'b', label: 'When scrolling'}, {value: 'c', label: 'Always'}]} /></div><div className="d-line"><span>Tint windows</span><Toggle defaultChecked aria-label="Tint windows" /></div></GroupBox>
          <GroupBox title="Click in the scroll bar to"><RadioGroup options={[{value: 'a', label: 'Jump to the next page'}, {value: 'b', label: 'Jump to the spot that’s clicked'}]} /></GroupBox><Checkbox defaultChecked>Close windows when quitting an app</Checkbox><div className="d-line"><Button>Cancel</Button><Button variant="prominent">Apply</Button></div></div>
      </Window>
      <Window title="Documents" subtitle={`${FILES.length} items`} active={front === 0} onPointerDown={() => setFront(0)} width={780} height={440} style={{position: 'absolute', left: 44, top: 120, zIndex: front === 0 ? 2 : 1}}
        leading={<ButtonGroup><ToolbarButton aria-label="Sidebar" icon={<L.PanelLeft />} onClick={() => setSide(!side)} /></ButtonGroup>}
        toolbar={<><ButtonGroup><ToolbarButton aria-label="Share" icon={<L.Share />} /><Tooltip content="Show details for the selected file"><ToolbarButton aria-label="Info" icon={<L.Info />} selected={insp} onClick={() => setInsp(!insp)} /></Tooltip></ButtonGroup><SearchField style={{width: 90}} className="d-macsearch" /></>}
        sidebar={<Sidebar open={side} width={190} sections={[{title: 'Favourites', items: [{value: 'recents', label: 'Recents', icon: <L.Clock />, color: 'var(--lg-blue)'}, {value: 'docs', label: 'Documents', icon: <L.FileText />, color: 'var(--lg-cyan)', badge: 5}, {value: 'dl', label: 'Downloads', icon: <L.CircleArrowDown />, color: 'var(--lg-green)'}, {value: 'pics', label: 'Pictures', icon: <L.Image />, color: 'var(--lg-orange)'}]}, {title: 'Tags', items: [{value: 'red', label: 'Urgent', icon: <L.Circle fill="currentColor" />, color: 'var(--lg-red)'}, {value: 'purple', label: 'Personal', icon: <L.Circle fill="currentColor" />, color: 'var(--lg-purple)'}]}]} defaultValue="docs" />}
        inspector={<Inspector open={insp} title={f.name} width={190}><Text as="p" textStyle="subheadline" color="secondary">{f.kind}, {f.size} KB<br />Modified {f.date}</Text></Inspector>}>
        <div className="d-finder"><SegmentedControl options={['Icons', 'List', 'Outline']} value={view} onChange={setView} style={{width: 220}} />
          {view === 'List' && <Table rows={FILES} rowKey={(r) => r.name} selected={sel} onSelect={setSel} columns={[{key: 'name', title: 'Name'}, {key: 'kind', title: 'Kind'}, {key: 'size', title: 'Size', align: 'right', render: (r) => `${r.size} KB`}, {key: 'date', title: 'Modified'}]} />}
          {view === 'Outline' && <OutlineView aria-label="Files" defaultExpanded={['p']} nodes={[{id: 'p', label: 'Projects', icon: <L.Folder fill="currentColor" />, children: [{id: 'a', label: 'Atlas', icon: <L.Folder fill="currentColor" />, children: [{id: 'x', label: 'Plan', icon: <L.FileText />}]}, {id: 'b', label: 'Beacon', icon: <L.FileText />}]}, {id: 'q', label: 'Archive', icon: <L.Folder fill="currentColor" />, children: [{id: 'z', label: '2025', icon: <L.FileText />}]}]} />}
          {view === 'Icons' && <div className="d-icons">{FILES.map((x) => <span key={x.name}><L.FileText size={44} strokeWidth={1} />{x.name}</span>)}</div>}
          <PathControl items={[{label: 'Macintosh HD', icon: <L.HardDrive />}, {label: 'Users', icon: <L.Folder />}, {label: 'Documents', icon: <L.Folder />}]} /></div>
      </Window></>}
      <Siri open={!!siri.orb} onOpenChange={(o) => setSiri({orb: o})} level={siri.speak ? voice : 0} />
      <Ask open={!!siri.ask} onOpenChange={(o) => setSiri({ask: o})} onDictate={() => setSiri({orb: true, speak: true})} search={(q) => TILES.filter((t) => t[0].toLowerCase().includes(q.toLowerCase())).map((t) => ({id: t[0], title: t[0], subtitle: 'Application', icon: <span className="d-found" style={{background: t[1]}}>{t[2]}</span>}))} />
      <Alert open={about} onOpenChange={setAbout} icon={icon('Settings', 56)} title="Liquid Glass Demo" message="Every surface here is live DOM, refracted by the engine in this package." />
      <HUD open={hud} value={Number(vals.sound)} label="Sound" />
      <MacControlCenter privacy={controls ? {label: 'FaceTime recently'} : undefined} open={cc} onOpenChange={setCc} values={vals} onValuesChange={(v) => setVals(v)} onPin={(id) => setPins((p) => (p.includes(id) ? p : [...p, id]))}
        playing={{title: ALBUMS[track].title, artist: ALBUMS[track].artist, artwork: <Art i={track} size={40} />, playing: play, onPlay: () => setPlay(!play), onPrevious: () => setTrack((track + ALBUMS.length - 1) % ALBUMS.length), onNext: () => setTrack((track + 1) % ALBUMS.length)}} />
    </Desktop>
  );
}

/** The one card a gallery page shows. */
const Only = createContext('');
const Card = ({name, wall, wide, children}: {name: string; wall?: string; wide?: boolean; children: ReactNode}) => {
  const only = useContext(Only);
  if (only) return only === name ? <div className="d-solo" data-plain={!wall || undefined} data-only={name}>{children}</div> : null;
  return <figure className="d-card" data-wide={wide || undefined} data-card={name}><div style={{background: wall}} data-wall={wall ? '' : undefined}>{children}</div><figcaption>{name}</figcaption></figure>;
};

const TABS = [{value: 'a', label: 'Home', icon: S.home}, {value: 'b', label: 'Browse', icon: S.compass}, {value: 'c', label: 'Inbox', icon: S.tray, badge: 4}, {value: 'd', label: 'Profile', icon: S.person}];
const FIND = {value: 's', label: 'Search', icon: S.search, prominent: true};
/** Every shape a tab bar comes in. */
function Bars() {
  const [small, setSmall] = useState(true), [side, setSide] = useState(false);
  const row = (name: string, bar: ReactNode) => <div className="d-bar-row"><span>{name}</span>{bar}</div>;
  const now = <div className="d-now"><Art i={4} size={30} /><b>{ALBUMS[4].title}<small>{ALBUMS[4].artist}</small></b><ToolbarButton aria-label="Play" icon={<L.Play fill="currentColor" />} /></div>;
  return (
    <div className="d-bars">
      {row('Search expands into a field', <TabBar items={[...TABS.slice(0, 3), FIND]} search={{placeholder: 'Artists, songs, lyrics'}} />)}
      {row('Search among the other tabs', <TabBar fill items={[...TABS.slice(0, 3), {...FIND, prominent: false}]} defaultValue="s" />)}
      {row('With an accessory', <TabBar items={[...TABS.slice(0, 3), FIND]} accessory={now} />)}
      {row('Minimised, tap to expand', <TabBar items={[...TABS.slice(0, 3), FIND]} accessory={now} minimized={small} onExpand={() => { setSmall(false); setTimeout(() => setSmall(true), 2500); }} />)}
      {row('One main action', <TabBar items={[...TABS.slice(0, 3), {value: 'n', label: 'New', icon: <Icons.plus />, prominent: true}]} prominentTint="var(--lg-blue)" />)}
      {row('Icons only, own tint', <TabBar show="icons" tint="var(--lg-pink)" items={TABS} />)}
      {row('Labels only, clear glass', <TabBar show="labels" clear tint="#fff" style={{color: '#fff'}} items={TABS.map((t) => ({...t, badge: undefined}))} />)}
      {row('Compact, for landscape', <TabBar layout="compact" items={[...TABS.slice(0, 3), FIND]} />)}
      {row(side ? 'iPad, as a sidebar' : 'iPad, at the top', side ? <Glass radius={26} className="d-ipadside"><button className="d-ipadtoggle" aria-label="Show tab bar" onClick={() => setSide(false)}><Icons.sidebar /></button>{TABS.map((t, i) => <button key={t.value} data-on={!i || undefined}>{t.icon}{t.label}</button>)}</Glass> : <TabBar layout="top" onSidebar={() => setSide(true)} items={[...TABS.slice(0, 3).map((t) => ({...t, badge: undefined})), FIND]} />)}
    </div>
  );
}
function Catalogue() {
  const [open, setOpen] = useState<string | null>(null);
  const dlg = (n: string) => ({open: open === n, onOpenChange: (o: boolean) => setOpen(o ? n : null)});
  const [typed, setTyped] = useState(''), [gap, setGap] = useState(6), [colour, setColour] = useState('#0088ff');
  return (
    <div className="d-grid">
      <Card name="Glass" wall={walls.boat} wide><Glass className="d-shape" radius={34}>Regular</Glass><Glass className="d-shape d-round" variant="clear" interactive style={{color: '#fff'}}>Clear</Glass><Glass className="d-shape" radius={34} variant="tinted">Tinted</Glass></Card>
      <Card name="GlassContainer" wall={walls.water}><div className="d-col"><GlassContainer spacing={20} style={{display: 'flex', gap}}><Glass className="d-dot"><L.Pencil /></Glass><Glass className="d-dot"><L.Eraser /></Glass><Glass className="d-dot"><L.Highlighter /></Glass></GlassContainer><Slider aria-label="Gap" min={-20} max={48} value={gap} onChange={setGap} style={{width: 200}} /></div></Card>
      <Card name="Button" wall={walls.trees} wide><div className="d-col"><div className="d-row"><Button size="small">Small</Button><Button>Medium</Button><Button size="large">Large</Button><Button size="large" variant="prominent">Prominent</Button><Button size="large" aria-label="Like" icon={<L.Heart />} /></div><div className="d-row"><Button variant="clear" size="large">Clear</Button><Button variant="prominent" tint="var(--lg-orange)" size="large">Tinted</Button><Button size="large" role="destructive">Delete</Button><Button size="large" disabled>Disabled</Button></div><div className="d-row"><Button size="large" shape="rounded">Rounded</Button><Button size="large" shape="rounded" variant="prominent" icon={<L.Download />}>Install</Button><Button size="large" loading>Loading</Button></div></div></Card>
      <Card name="Standard buttons"><div className="d-row"><Button variant="filled">Filled</Button><Button variant="tinted">Tinted</Button><Button variant="bordered">Bordered</Button><Button variant="borderless">Plain</Button><CloseButton variant="bordered" /></div></Card>
      <Card name="ButtonGroup and Toolbar" wall={walls.cliff}><Toolbar style={{padding: 0, width: '100%'}}><ButtonGroup><ToolbarButton aria-label="Back" icon={<L.ChevronLeft />} /></ButtonGroup><Toolbar.Spacer /><ButtonGroup><ToolbarButton aria-label="Share" icon={<L.Share />} /><ToolbarButton aria-label="Inbox" icon={<L.Inbox />} badge={3} /><ToolbarButton aria-label="Delete" icon={<L.Trash2 />} /></ButtonGroup><Button size="large" variant="prominent" aria-label="Compose" icon={<L.SquarePen />} style={{'--lg-h': '48px'} as object} /></Toolbar></Card>
      <Card name="Toggle"><div className="d-row"><Toggle defaultChecked aria-label="On" /><Toggle aria-label="Off" /><Toggle defaultChecked tint="var(--lg-orange)" aria-label="Tinted" /><Toggle disabled aria-label="Disabled" /><Toggle size="small" defaultChecked aria-label="Small" /><Toggle size="mini" defaultChecked aria-label="Mini" /></div></Card>
      <Card name="Slider"><div className="d-col d-fill"><Slider defaultValue={60} aria-label="Value" /><Slider defaultValue={50} step={25} ticks={5} aria-label="Stepped" /><Slider defaultValue={20} min={-50} max={50} origin={0} aria-label="Balance" minLabel="L" maxLabel="R" /><Slider knob="auto" defaultValue={40} aria-label="Hidden knob" minLabel={<Icons.sunDim size={18} />} maxLabel={<Icons.sun size={18} />} /></div></Card>
      <Card name="SegmentedControl"><div className="d-col d-fill"><SegmentedControl options={['Day', 'Week', 'Month']} defaultValue="Week" /><SegmentedControl size="large" options={[{value: 'g', icon: <L.LayoutGrid size={18} />, label: 'Grid'}, {value: 'l', icon: <L.List size={18} />, label: 'List'}]} /><SegmentedControl size="mini" options={['All', 'Unread', 'Flagged']} /><SegmentedControl glass options={['Map', 'Transit', 'Satellite']} /><SegmentedControl tint="var(--lg-orange)" options={['1×', '1.5×', '2×']} /></div></Card>
      <Card name="TabBar" wall={walls.boat} wide><TabBar style={{width: 402, padding: 0}} items={[{value: 'a', label: 'Home', icon: S.home}, {value: 'b', label: 'Browse', icon: S.compass}, {value: 'c', label: 'Inbox', icon: S.tray, badge: 4}, {value: 'd', label: 'Profile', icon: S.person}, {value: 's', label: 'Search', icon: S.search, prominent: true}]} /></Card>
      <Card name="TabBar layouts" wall={walls.boat} wide><Bars /></Card>
      <Card name="Stepper, Checkbox, RadioGroup"><div className="d-row"><Stepper aria-label="Quantity" min={0} /><Stepper glass aria-label="Guests" min={1} defaultValue={2} /><Checkbox defaultChecked>Remember</Checkbox><Checkbox indeterminate>Some</Checkbox><RadioGroup options={[{value: 'a', label: 'Standard'}, {value: 'b', label: 'Express'}]} /></div></Card>
      <Card name="TextField, SecureField, TextArea"><div className="d-col d-fill"><TextField label="Email" placeholder="name@example.com" clearable /><SecureField label="Password" defaultValue="hunter22" /><TextField defaultValue="12a" error="Enter a number" aria-label="Amount" /><TextArea aria-label="Notes" placeholder="Notes" rows={2} /></div></Card>
      <Card name="SearchField, TokenField, ComboBox"><div className="d-col d-fill"><SearchField onDictate={() => {}} onCancel={() => {}} /><SearchField placeholder="Search Mail" scopes={['All Mailboxes', 'Current']} /><SearchField glass={false} /><TokenField defaultValue={['Ada', 'Noor']} label="To:" /><ComboBox aria-label="City" placeholder="City" options={['Lisbon', 'Kyoto', 'Oslo', 'Montréal']} /></div></Card>
      <Card name="Menu, PopUpButton, ContextMenu" wall={walls.trees}><div className="d-row"><Menu items={FILE_MENU}><Button size="large">Menu</Button></Menu><PopUpButton variant="glass" options={[{value: 'n', label: 'Newest'}, {value: 'o', label: 'Oldest'}]} /><ContextMenu items={FILE_MENU}><div className="d-photo">Right click<br />or hold</div></ContextMenu></div></Card>
      <Card name="Popover, Tooltip, EditMenu" wall={walls.cliff}><div className="d-col"><EditMenu actions={['Cut', 'Copy', 'Paste', 'Look Up', 'Translate', 'Share'].map((label) => ({label}))} /><div className="d-row"><Popover label="Info" trigger={<Button size="large">Popover</Button>}><div style={{width: 200}}><Text as="p" textStyle="headline">Popover</Text><Text as="p" textStyle="subheadline" color="secondary">Grows out of its trigger and flips to fit.</Text></div></Popover><Tooltip content="A short hint" delay={200}><Button size="large" aria-label="Hint" icon={<L.CircleQuestionMark />} /></Tooltip></div></div></Card>
      <Card name="Alerts, sheets, banners"><div className="d-row">{['Alert', 'Login', 'Permission', 'Passkey', 'Review', 'Action sheet', 'Sheet', 'Banner'].map((n) => <Button key={n} onClick={() => setOpen(n)}>{n}</Button>)}</div></Card>
      <Card name="Calendar"><Calendar defaultValue={new Date(2026, 8, 14)} /></Card>
      <Card name="DatePicker, TimePicker"><div className="d-col"><DatePicker defaultValue={new Date(2026, 8, 14, 9, 41)} /><TimePicker /></div></Card>
      <Card name="ColorPicker, ColorWell"><div className="d-col"><ColorPicker value={colour} onChange={setColour} /><ColorWell value={colour} onChange={setColour} /></div></Card>
      <Card name="List, ListRow, DisclosureGroup" wide><List style={{width: '100%', background: 'none', padding: 0}}><ListSection header="General" footer="Swipe the last row to reveal its actions."><ListRow icon={<L.Wifi />} iconColor="var(--lg-blue)" title="Wi-Fi" value="Harbour" onSelect={() => {}} /><ListRow icon={<L.Bell />} iconColor="var(--lg-red)" title="Notifications" accessory={<Toggle defaultChecked aria-label="Notifications" />} /><DisclosureGroup title="Advanced"><ListRow title="Diagnostics" value="Off" /></DisclosureGroup><ListRow title="Noor" subtitle="See you at the pier" swipeActions={[{label: 'Flag', icon: <L.Flag />, color: 'var(--lg-orange)'}, {label: 'Delete', icon: <L.Trash2 />, destructive: true}]} /></ListSection></List></Card>
      <Card name="Progress and gauges"><div className="d-col d-fill"><ProgressBar label="Uploading" value={0.45} detail="3 of 8" /><ProgressBar aria-label="Busy" /><div className="d-row"><Spinner size="small" /><Spinner /><Spinner size="large" /><CircularProgress value={0.7} size={44} stroke={6} /><Gauge value={62} label="AQI" /><LevelIndicator value={7} aria-label="Level" /><RatingIndicator defaultValue={3} /></div></div></Card>
      <Card name="PageView, PageControl" wall={walls.water}><PageView style={{width: '100%', height: 170}}>{['One', 'Two', 'Three'].map((n) => <div key={n} className="d-page">{n}</div>)}</PageView></Card>
      <Card name="Notification, LiveActivity" wall={walls.volcano}><LiquidGlassProvider scheme="dark" className="d-col d-fill"><Notification icon={icon('Weather', 38)} title="Weather" time="now" body="Clear skies until this evening." stack={2} /><LiveActivity><div className="d-line"><Text textStyle="headline">Tide 3</Text><Text textStyle="headline">Bay 2</Text></div><Text textStyle="footnote" color="secondary">2nd half, 71:04</Text></LiveActivity></LiquidGlassProvider></Card>
      <Card name="AppIcon, Widget" wall={walls.boat} wide><div className="d-row">{(['default', 'dark', 'clear', 'tinted'] as const).map((m) => icon('Music', 64, m))}<Widget background="linear-gradient(#4aa8ff, #1b5fe0)" style={{color: '#fff'}}><Text textStyle="headline">Sausalito</Text><div style={{fontSize: 48, lineHeight: '56px', fontWeight: 300}}>18°</div><Text textStyle="footnote">Mostly sunny</Text></Widget><Widget mode="clear"><Text textStyle="headline">Battery</Text><div style={{marginTop: 12}}><Gauge value={82} colors={['var(--lg-green)', 'var(--lg-green)']} /></div></Widget></div></Card>
      <Card name="FaceID, Avatar, Badge, Text"><div className="d-row"><FaceID /><Avatar name="Ada Lovelace" /><Badge>12</Badge><Badge color="var(--lg-blue)">New</Badge><Text textStyle="title2" emphasized>Title 2</Text></div></Card>
      <Card name="Keyboard" wall={walls.cliff}><div className="d-col" style={{alignItems: 'stretch'}}><div className="d-typed">{typed || 'Type something'}</div><Keyboard suggestions={['Hello', 'Liquid', 'Glass']} onKey={(k) => setTyped((t) => (k === 'Backspace' ? t.slice(0, -1) : k === 'Enter' ? '' : t + (k.length > 1 ? `${k} ` : k)))} /></div></Card>
      <Card name="EmptyState"><EmptyState icon={<L.Inbox size={52} strokeWidth={1.4} />} title="No Messages" message="New messages will appear here."><Button variant="tinted">Refresh</Button></EmptyState></Card>
      <Alert {...dlg('Alert')} title="Delete “Harbour”?" message="This photo will be removed from all your devices." actions={[{label: 'Cancel', role: 'cancel'}, {label: 'Delete', role: 'destructive'}]} />
      <Alert {...dlg('Login')} title="Sign In" message="Enter your account details." actions={[{label: 'Cancel', role: 'cancel'}, {label: 'Sign In'}]}><TextField placeholder="Email" aria-label="Email" /><SecureField placeholder="Password" aria-label="Password" /></Alert>
      <PermissionAlert {...dlg('Permission')} app="Ferry" permission="use your location" reason="Your location is used to show nearby piers." />
      <PasskeySheet {...dlg('Passkey')} site="example.com" account="ada@example.com" /><ReviewPrompt {...dlg('Review')} app="Ferry" icon={icon('Maps', 56)} />
      <ActionSheet {...dlg('Action sheet')} title="Edit draft" message="This draft hasn’t been saved." actions={[{label: 'Delete Draft', role: 'destructive'}, {label: 'Save Draft'}, {label: 'Cancel', role: 'cancel'}]} />
      <Sheet {...dlg('Sheet')} title="Sheet" detents={['medium', 'large']}><List style={{background: 'none', padding: 0}}><ListSection>{ALBUMS.map((a) => <ListRow key={a.title} title={a.title} />)}</ListSection></List></Sheet>
      <Banner {...dlg('Banner')} icon={icon('Mail', 38)} title="Noor" time="now" body="Flick me up to dismiss." />
    </div>
  );
}

/** Everything on one long page, which the tests drive. */
function Everything() {
  const params = new URLSearchParams(location.search);
  const scheme = (params.get('scheme') as Scheme) ?? 'light', level = Number(params.get('level') ?? 0.5);
  return (
    <LiquidGlassProvider scheme={scheme} level={level} className="d-page-root">
      <section className="d-devices"><MusicPhone scheme={scheme} /><LockPhone scheme="dark" /></section>
      <section className="d-macwrap"><Mac scheme={scheme} /></section>
      <Catalogue />
    </LiquidGlassProvider>
  );
}

interface Asking {orb?: boolean; speak?: boolean; ask?: boolean}
/** Stands in for a microphone: syllables of uneven loudness, then a pause. */
const voice = () => { const t = performance.now() / 1000, said = Math.max(0, 0.45 + Math.sin(t * 1.3)) ** 0.4; return said * (0.55 + 0.3 * Math.sin(t * 9.1) + 0.2 * Math.sin(t * 14.7)); };
/** The field and a pretend conversation. */
function Ask({open, onOpenChange, onDictate, search}: {open: boolean; onOpenChange: (o: boolean) => void; onDictate: () => void; search: (q: string) => SearchResult[]}) {
  const [messages, setMessages] = useState<SiriMessage[]>([]), [busy, setBusy] = useState(false), timer = useRef(0);
  const close = (o: boolean) => { onOpenChange(o); if (!o) { clearTimeout(timer.current); setTimeout(() => { setMessages([]); setBusy(false); }, 280); } };
  const ask = (q: string) => {
    setMessages((m) => [...m, {from: 'user', content: q}]); setBusy(true);
    timer.current = window.setTimeout(() => { setBusy(false); setMessages((m) => [...m, {from: 'siri', content: <><p>This is where the answer to “{q}” would go.</p><p>The component brings the look and the motion. The assistant behind it is yours to connect.</p></>}]); }, 1500);
  };
  return <SearchOrAsk open={open} onOpenChange={close} onAsk={ask} search={search} messages={messages} busy={busy} onDictate={onDictate} onAttach={() => {}} onExpand={() => {}} />;
}
interface Entry {id: string; title: string; icon: ReactNode; colour: string; card?: string; wall?: string; album?: [index: number, colour: string]}
/** An album page to scroll behind the glass: crisp type, strong colour and hard edges are what bring refraction out. */
function Album({index, colour}: {index: number; colour: string}) {
  const a = ALBUMS[index], tracks = [...ALBUMS.slice(index + 1), ...ALBUMS.slice(0, index + 1)];
  return (
    <div className="d-album" style={{background: colour}}>
      <div className="d-cover" style={{background: a.art}} />
      <h3>{a.title}</h3><p>{a.artist}</p>
      <div className="d-tracks">{[...tracks, ...tracks, ...tracks].map((t, i) => <div key={i}><span style={{background: t.art}} /><div><b>{t.title}</b><small>{t.artist}</small></div><i>•••</i></div>)}</div>
    </div>
  );
}
const GALLERY: {title: string; items: Entry[]}[] = [
  {title: 'In use', items: [
    {id: 'music', title: 'Music', icon: <L.Music />, colour: 'var(--lg-pink)'}, {id: 'lock-screen', title: 'Lock Screen', icon: <L.LockKeyhole />, colour: 'var(--lg-indigo)'}, {id: 'mac', title: 'Mac Desktop', icon: <L.Laptop />, colour: 'var(--lg-blue)'}, {id: 'control-center', title: 'Mac Control Center', icon: <L.SlidersHorizontal />, colour: 'var(--lg-gray)'}]},
  {title: 'Glass', items: [
    {id: 'siri', title: 'Siri', icon: <L.Sparkles />, colour: 'var(--lg-purple)', album: [6, '#1d6f8f']},
    {id: 'glass', title: 'Glass', icon: <L.Droplet />, colour: 'var(--lg-blue)', card: 'Glass', album: [3, '#b53416']}, {id: 'merging', title: 'Glass Container', icon: <L.Droplets />, colour: 'var(--lg-blue)', card: 'GlassContainer', album: [5, '#6b37c4']}]},
  {title: 'Controls', items: [
    {id: 'button', title: 'Button', icon: <L.RectangleHorizontal />, colour: 'var(--lg-blue)', card: 'Button', album: [1, '#b53416']}, {id: 'plain-button', title: 'Standard Button', icon: <L.SquareMousePointer />, colour: 'var(--lg-blue)', card: 'Standard buttons'},
    {id: 'switch', title: 'Switch', icon: <L.ToggleRight />, colour: 'var(--lg-green)', card: 'Toggle'}, {id: 'slider', title: 'Slider', icon: <L.SlidersHorizontal />, colour: 'var(--lg-blue)', card: 'Slider'},
    {id: 'segmented', title: 'Segmented Control', icon: <L.Columns3 />, colour: 'var(--lg-blue)', card: 'SegmentedControl'}, {id: 'stepper', title: 'Stepper & Checkbox', icon: <L.Diff />, colour: 'var(--lg-blue)', card: 'Stepper, Checkbox, RadioGroup'},
    {id: 'fields', title: 'Text Field', icon: <L.TextCursorInput />, colour: 'var(--lg-orange)', card: 'TextField, SecureField, TextArea'}, {id: 'search', title: 'Search & Tokens', icon: <L.Search />, colour: 'var(--lg-orange)', card: 'SearchField, TokenField, ComboBox'},
    {id: 'keyboard', title: 'Keyboard', icon: <L.Keyboard />, colour: 'var(--lg-orange)', card: 'Keyboard', wall: walls.cliff}]},
  {title: 'Bars & menus', items: [
    {id: 'tab-bar', title: 'Tab Bar', icon: <L.PanelBottom />, colour: 'var(--lg-indigo)', card: 'TabBar', album: [2, '#b53416']}, {id: 'tab-layouts', title: 'Bar Layouts', icon: <L.PanelsTopLeft />, colour: 'var(--lg-indigo)', card: 'TabBar layouts', wall: walls.boat}, {id: 'toolbar', title: 'Toolbar', icon: <L.PanelTop />, colour: 'var(--lg-indigo)', card: 'ButtonGroup and Toolbar', album: [7, '#6b37c4']},
    {id: 'menu', title: 'Menu', icon: <L.Ellipsis />, colour: 'var(--lg-indigo)', card: 'Menu, PopUpButton, ContextMenu', album: [4, '#24517f']}, {id: 'popover', title: 'Popover & Tooltip', icon: <L.MessageSquare />, colour: 'var(--lg-indigo)', card: 'Popover, Tooltip, EditMenu', album: [0, '#1f7a5c']},
    {id: 'alert', title: 'Alert & Sheet', icon: <L.TriangleAlert />, colour: 'var(--lg-red)', card: 'Alerts, sheets, banners', album: [5, '#b53416']}]},
  {title: 'Pickers', items: [
    {id: 'calendar', title: 'Calendar', icon: <L.Calendar />, colour: 'var(--lg-red)', card: 'Calendar'}, {id: 'date', title: 'Date & Time', icon: <L.Clock />, colour: 'var(--lg-red)', card: 'DatePicker, TimePicker'}, {id: 'colour', title: 'Colour', icon: <L.Palette />, colour: 'var(--lg-pink)', card: 'ColorPicker, ColorWell'}]},
  {title: 'Content', items: [
    {id: 'list', title: 'List', icon: <L.List />, colour: 'var(--lg-green)', card: 'List, ListRow, DisclosureGroup'}, {id: 'progress', title: 'Progress & Gauge', icon: <L.Gauge />, colour: 'var(--lg-green)', card: 'Progress and gauges'},
    {id: 'pages', title: 'Page View', icon: <L.GalleryHorizontal />, colour: 'var(--lg-green)', card: 'PageView, PageControl', wall: walls.water}, {id: 'notification', title: 'Notification', icon: <L.Bell />, colour: 'var(--lg-red)', card: 'Notification, LiveActivity', wall: walls.volcano},
    {id: 'widget', title: 'App Icon & Widget', icon: <L.LayoutGrid />, colour: 'var(--lg-green)', card: 'AppIcon, Widget', wall: walls.trees}, {id: 'avatar', title: 'Avatar & Text', icon: <L.CircleUser />, colour: 'var(--lg-green)', card: 'FaceID, Avatar, Badge, Text'}, {id: 'empty', title: 'Empty State', icon: <L.Inbox />, colour: 'var(--lg-green)', card: 'EmptyState'}]},
];
const ENTRIES = GALLERY.flatMap((g) => g.items);

function Page({entry, scheme, onBack, siri, setSiri}: {entry: Entry; scheme: Scheme; onBack?: () => void; siri: Asking; setSiri: (s: Asking) => void}) {
  const back = onBack && <Button size="large" className="d-back" aria-label="Back" icon={<L.ChevronLeft />} onClick={onBack} />;
  const behind = entry.album && <><Album index={entry.album[0] % ALBUMS.length} colour={entry.album[1]} /><div className="d-fade" style={{background: `linear-gradient(${entry.album[1]} 45%, ${entry.album[1]}00)`}} /></>;
  if (entry.id === 'siri') return (
    <div className="d-screen" data-wall="" data-album="">
      {behind}<div className="d-stage"><Glass radius={26} className="d-siri">
        <p>Siri drops in from the top edge. “Speak” plays a made-up voice.</p>
        <div><Button size="large" variant="prominent" onClick={() => setSiri(!siri.orb ? {orb: true} : {})}>{siri.orb ? 'Send Away' : 'Siri'}</Button><Button size="large" variant="bordered" onClick={() => setSiri({orb: true, speak: true})}>Speak</Button></div>
        <div><Button size="large" variant="bordered" onClick={() => setSiri({ask: true})}>Search or Ask</Button></div>
      </Glass></div>
      <header className="d-bar">{back}<h2>Siri</h2></header>
    </div>
  );
  if (entry.id === 'music') return <Full.Provider value><MusicPhone scheme={scheme} />{back}</Full.Provider>;
  if (entry.id === 'lock-screen') return <Full.Provider value><LockPhone scheme="dark" />{back}</Full.Provider>;
  return (
    <div className="d-screen" data-wall={entry.wall || behind ? '' : undefined} data-album={behind ? '' : undefined} style={{background: entry.wall}}>
      {behind}<div className="d-stage" data-mac={entry.id === 'mac' || entry.id === 'control-center' || undefined}>{entry.id === 'mac' || entry.id === 'control-center' ? <Mac key={entry.id} scheme={scheme} controls={entry.id !== 'mac'} /> : <Only.Provider value={entry.card!}><Catalogue /></Only.Provider>}</div>
      <header className="d-bar">{back}<h2>{entry.title}</h2></header>
    </div>
  );
}

function App() {
  const read = () => ENTRIES.find((e) => e.id === location.hash.slice(1));
  const [entry, setEntry] = useState(read), [scheme, setScheme] = useState<Scheme>('light'), [level, setLevel] = useState(0.5);
  const [wide, setWide] = useState(innerWidth >= 860);
  const [siri, setSiri] = useState<Asking>({});
  const list = useRef<HTMLDivElement>(null), at = useRef(0);
  useEffect(() => {
    const hash = () => setEntry(read()), size = () => setWide(innerWidth >= 860);
    addEventListener('hashchange', hash); addEventListener('resize', size);
    return () => { removeEventListener('hashchange', hash); removeEventListener('resize', size); };
  }, []);
  // The page being left slides a third of the way out underneath, and comes back the same way.
  const [leaving, setLeaving] = useState<Entry>();
  const [moving, setMoving] = useState(false);
  useEffect(() => { if (!moving) return; const t = setTimeout(() => { setMoving(false); setLeaving(undefined); }, 520); return () => clearTimeout(t); }, [moving, entry]);
  const go = (e?: Entry) => { if (!wide) { setLeaving(e ? undefined : entry); setMoving(true); } at.current = list.current?.scrollTop ?? at.current; setEntry(e); try { history.replaceState(null, '', e ? `#${e.id}` : '#'); } catch { /* the address is only a convenience */ } };
  const shown = entry ?? (wide ? ENTRIES[3] : undefined);
  useEffect(() => { if (list.current && !wide) list.current.scrollTop = at.current; }, [entry]);
  return (
    <LiquidGlassProvider scheme={scheme} level={level} contained className="d-app">
      {(wide || !shown || moving) && (
        <div className="d-list" ref={list} data-moving={moving ? (entry ? 'out' : 'in') : undefined} inert={moving && !!entry}>
          <h1>Liquid Glass</h1>
          <List style={{background: 'none'}}>
            <ListSection header="Appearance" footer={supportsRefraction() ? undefined : 'WebGL 2 is off in this browser, so the glass is a plain tint.'}>
              <div className="d-setting"><SegmentedControl options={[{value: 'light', label: 'Light'}, {value: 'dark', label: 'Dark'}]} value={scheme} onChange={setScheme} /></div>
              <div className="d-setting"><Slider aria-label="Liquid Glass" min={0} max={1} step={0.01} value={level} onChange={setLevel} minLabel="Clear" maxLabel="Tinted" /></div>
            </ListSection>
            {GALLERY.map((g) => <ListSection key={g.title} header={g.title}>{g.items.map((e) => <ListRow key={e.id} data-current={(wide && e === shown) || undefined} icon={<span className="d-glyph" style={{color: e.colour}}>{e.icon}</span>} title={e.title} onSelect={() => go(e)} />)}</ListSection>)}
          </List>
          <p className="d-credit">Paintings from the Art Institute of Chicago, public domain</p>
        </div>
      )}
      {(shown ?? leaving) && <main key={(shown ?? leaving)!.id} className="d-detail" data-push={!wide && moving ? (shown ? 'in' : 'out') : undefined}><Page entry={(shown ?? leaving)!} scheme={scheme} siri={siri} setSiri={setSiri} onBack={wide ? undefined : () => go()} /></main>}
      <Siri open={!!siri.orb} onOpenChange={(o) => setSiri({orb: o})} level={siri.speak ? voice : 0} />
      <Ask open={!!siri.ask} onOpenChange={(o) => setSiri({ask: o})} onDictate={() => setSiri({orb: true, speak: true})} search={(q) => ENTRIES.filter((e) => q.toLowerCase().split(/\W+/).some((w) => w.length > 1 && e.title.toLowerCase().split(' ').some((t) => t.startsWith(w)))).sort((x, y) => Number(y.title.toLowerCase().startsWith(q.toLowerCase())) - Number(x.title.toLowerCase().startsWith(q.toLowerCase()))).map((e) => ({id: e.id, title: e.title, subtitle: 'Screen', icon: <span className="d-found" style={{background: e.colour}}>{e.icon}</span>, onSelect: () => go(e)}))} />
    </LiquidGlassProvider>
  );
}
createRoot(document.getElementById('root')!).render(location.search.includes('everything') ? <Everything /> : <App />);
