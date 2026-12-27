import {useState, type ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import * as L from 'lucide-react';
import {
  ActionSheet, ActivityView, Alert, AppIcon, Avatar, Badge, Banner, Button, ButtonGroup, Calendar, Checkbox, CircularProgress, CloseButton, ColorPicker, ColorWell, ComboBox,
  ContextMenu, ControlCenter, ControlModule, ControlSlider, ControlTile, DatePicker, Desktop, DisclosureGroup, Dock, DynamicIsland, EditMenu, EmptyState, FaceID, Gauge, Glass,
  GlassContainer, GroupBox, HUD, Inspector, Keyboard, LargeTitle, LevelIndicator, LiquidGlassProvider, List, ListRow, ListSection, LiveActivity, LockClock, Menu, MenuBar, NavigationBar,
  Notification, OutlineView, PageView, PasskeySheet, PathControl, PermissionAlert, PhoneFrame, Popover, PopUpButton, ProgressBar, RadioGroup, RatingIndicator, ReviewPrompt, ScrollView,
  SearchField, SecureField, SegmentedControl, Sheet, Sidebar, Slider, Spinner, Spotlight, Stepper, TabBar, Table, Text, TextArea, TextField, TimePicker, Toggle, TokenField, Toolbar,
  ToolbarButton, Tooltip, Widget, Window, type MenuEntry, type Scheme,
} from '../src';
import {supportsRefraction} from '../src/core';
import {walls} from './wallpaper';
import '../src/styles/index.css';
import './demo.css';

const TILES: [string, string, ReactNode][] = [
  ['Music', 'linear-gradient(#ff6a80, #fa1f43)', <L.Music fill="currentColor" />], ['Mail', 'linear-gradient(#5ac8ff, #0a6cff)', <L.Mail />], ['Photos', 'linear-gradient(#ffd36e, #ff7a59)', <L.Flower2 />],
  ['Maps', 'linear-gradient(#8fe07a, #28a745)', <L.Navigation fill="currentColor" />], ['Notes', 'linear-gradient(#ffe27a, #ffb800)', <L.NotebookPen />], ['Weather', 'linear-gradient(#4aa8ff, #1b5fe0)', <L.CloudSun />],
  ['Files', 'linear-gradient(#7cc8ff, #2a8cff)', <L.Folder fill="currentColor" />], ['Settings', 'linear-gradient(#b8bcc6, #70747f)', <L.Settings />],
];
const icon = (n: string, size?: number, mode?: 'default' | 'dark' | 'clear' | 'tinted') => { const t = TILES.find((x) => x[0] === n)!; return <AppIcon key={n + mode} name={t[0]} background={t[1]} glyph={t[2]} size={size} mode={mode} />; };
const ALBUMS = ['Golden Hour', 'Low Tide', 'Paper Planes', 'Northbound', 'Afterglow', 'Quiet Cities', 'Salt & Cedar', 'Slow Orbit'];
const art = (i: number) => `linear-gradient(${i * 47}deg, hsl(${i * 47} 85% 62%), hsl(${i * 47 + 70} 80% 45%))`;
const Art = ({i, size = 48}: {i: number; size?: number}) => <span style={{width: size, height: size, borderRadius: size / 6, background: art(i), flex: 'none', display: 'block'}} />;

const FILE_MENU: MenuEntry[] = [
  {row: [{label: 'Copy', icon: <L.Copy />}, {label: 'Share', icon: <L.Share />}, {label: 'Pin', icon: <L.Pin />}]},
  {label: 'Favourite', icon: <L.Heart />}, {label: 'Move to', icon: <L.Folder />, items: [{label: 'Documents'}, {label: 'Archive'}]},
  '-', {label: 'Delete', icon: <L.Trash2 />, destructive: true},
];

function MusicPhone({scheme}: {scheme: Scheme}) {
  const [tab, setTab] = useState('home'), [small, setSmall] = useState(false), [sheet, setSheet] = useState(false), [play, setPlay] = useState(false), [share, setShare] = useState(false);
  return (
    <PhoneFrame scheme={scheme} accent="var(--lg-pink)" island={<DynamicIsland leading={<Art i={4} size={22} />} trailing={<L.AudioLines size={18} color="#ff5b7f" />}>
      <div className="d-island"><Art i={4} size={52} /><div><b>Afterglow</b><small>Now playing</small></div><L.AudioLines color="#ff5b7f" /></div><ProgressBar value={0.4} aria-label="Playback" /></DynamicIsland>}>
      <ScrollView onDirectionChange={(d) => setSmall(d === 'down')}
        header={<div style={{paddingTop: 58}}><NavigationBar display="large" title="Listen Now" trailing={<ButtonGroup><ToolbarButton aria-label="Share" icon={<L.Share />} onClick={() => setShare(true)} /><Menu items={FILE_MENU} align="end"><ToolbarButton aria-label="More" icon={<L.Ellipsis />} /></Menu></ButtonGroup>} /></div>}
        footer={<TabBar value={tab} onChange={setTab} minimized={small} onExpand={() => setSmall(false)}
          accessory={<div className="d-now"><Art i={4} size={30} /><b onClick={() => setSheet(true)}>Afterglow<small>Noor Haddad</small></b><ToolbarButton aria-label={play ? 'Pause' : 'Play'} icon={play ? <L.Pause fill="currentColor" /> : <L.Play fill="currentColor" />} onClick={() => setPlay(!play)} /></div>}
          items={[{value: 'home', label: 'Home', icon: <L.House />, selectedIcon: <L.House fill="currentColor" />}, {value: 'new', label: 'New', icon: <L.LayoutGrid />, selectedIcon: <L.LayoutGrid fill="currentColor" />, badge: 2}, {value: 'radio', label: 'Radio', icon: <L.Radio />}, {value: 'library', label: 'Library', icon: <L.LibraryBig />}, {value: 'search', label: 'Search', icon: <L.Search />, badge: undefined}]} />}>
        <LargeTitle>Listen Now</LargeTitle>
        <div className="d-albums">{ALBUMS.map((a, i) => <button key={a} onClick={() => setSheet(true)}><span style={{background: art(i)}} /><b>{a}</b><small>Album {i + 1}</small></button>)}</div>
        <List style={{background: 'none'}}><ListSection header="Recent">{ALBUMS.slice(0, 5).map((a, i) => <ListRow key={a} icon={<Art i={i} size={30} />} title={a} subtitle="Playlist" onSelect={() => setSheet(true)}
          swipeActions={[{label: 'Pin', icon: <L.Pin />, color: 'var(--lg-orange)'}, {label: 'Delete', icon: <L.Trash2 />, destructive: true}]} />)}</ListSection></List>
      </ScrollView>
      <Sheet open={sheet} onOpenChange={setSheet} detents={['medium', 'large']} title="Afterglow" trailing={<Button size="large" variant="prominent" aria-label="Done" icon={<L.Check />} onClick={() => setSheet(false)} />}>
        <div className="d-player"><Art i={4} size={150} /><Slider defaultValue={38} aria-label="Position" /><Toolbar style={{padding: 0, justifyContent: 'center'}}><ToolbarButton aria-label="Previous" icon={<L.Rewind fill="currentColor" />} /><ToolbarButton aria-label="Play" icon={<L.Play fill="currentColor" />} /><ToolbarButton aria-label="Next" icon={<L.FastForward fill="currentColor" />} /></Toolbar>
          <Slider defaultValue={60} aria-label="Volume" minLabel={<L.Volume1 size={18} />} maxLabel={<L.Volume2 size={20} />} /></div>
      </Sheet>
      <ActivityView open={share} onOpenChange={setShare} title="Listen Now" subtitle="8 albums" preview={<Art i={2} size={40} />} people={[{name: 'Ada L'}, {name: 'Sam K'}, {name: 'Noor B'}, {name: 'Leo M'}]} apps={['Mail', 'Notes', 'Files'].map((n) => ({name: n, icon: icon(n, 60)}))} actions={[{label: 'Copy', icon: <L.Copy />}, {label: 'Add to Reading List', icon: <L.Glasses />}]} />
    </PhoneFrame>
  );
}

function LockPhone({scheme}: {scheme: Scheme}) {
  const [cc, setCc] = useState(false);
  return (
    <PhoneFrame scheme={scheme} statusColor="#fff" style={{background: walls.sunset}}>
      {cc ? (
        <div className="d-cc"><ControlCenter>
          <ControlModule className="d-conn"><ControlTile label="Aeroplane Mode" icon={<L.Plane />} color="var(--lg-orange)" /><ControlTile label="Wi-Fi" icon={<L.Wifi />} defaultOn /><ControlTile label="Bluetooth" icon={<L.Bluetooth />} defaultOn /><ControlTile label="Cellular" icon={<L.Signal />} defaultOn color="var(--lg-green)" /></ControlModule>
          <ControlModule className="d-media"><b>Afterglow</b><span><L.Rewind fill="currentColor" /><L.Play fill="currentColor" /><L.FastForward fill="currentColor" /></span></ControlModule>
          <ControlTile wide label="Focus" icon={<L.Moon />} color="var(--lg-indigo)" /><ControlSlider label="Brightness" icon={<L.Sun />} defaultValue={0.7} /><ControlSlider label="Volume" icon={<L.Volume2 />} defaultValue={0.35} />
          <ControlTile label="Rotation lock" icon={<L.LockKeyhole />} color="var(--lg-red)" /><ControlTile label="Torch" icon={<L.Flashlight />} /></ControlCenter></div>
      ) : (
        <div className="d-lock"><LockClock date="Monday 14 September" /><div className="d-stack"><LiveActivity><Text textStyle="headline">Ferry to Sausalito</Text><ProgressBar value={0.6} detail="Arrives in 12 min" aria-label="Trip" /></LiveActivity>
          <Notification icon={icon('Mail', 38)} title="Noor" time="9:41" body="Tickets are booked. See you at the pier!" stack={3} /></div></div>
      )}
      <div className="d-lockbar"><Button size="large" aria-label="Torch" icon={<L.Flashlight />} /><Button size="large" onClick={() => setCc(!cc)}>{cc ? 'Lock Screen' : 'Control Centre'}</Button><Button size="large" aria-label="Camera" icon={<L.Camera />} /></div>
    </PhoneFrame>
  );
}

const FILES = [{name: 'Field notes', kind: 'Document', size: 24, date: '12 Sep'}, {name: 'Harbour', kind: 'Image', size: 4100, date: '9 Sep'}, {name: 'Budget', kind: 'Spreadsheet', size: 310, date: '2 Sep'}, {name: 'Interview', kind: 'Audio', size: 18200, date: '28 Aug'}, {name: 'Roadmap', kind: 'Slides', size: 960, date: '20 Aug'}];
function Mac({scheme}: {scheme: Scheme}) {
  const [sel, setSel] = useState('Harbour'), [insp, setInsp] = useState(false), [spot, setSpot] = useState(false), [side, setSide] = useState(true), [about, setAbout] = useState(false), [front, setFront] = useState(0), [hud, setHud] = useState(false), [view, setView] = useState('List');
  const f = FILES.find((x) => x.name === sel)!;
  const volume = () => { setHud(true); setTimeout(() => setHud(false), 1600); };
  return (
    <Desktop scheme={scheme} wallpaper={walls.ocean} className="d-mac"
      menuBar={<MenuBar menus={[{label: <L.Hexagon size={15} fill="currentColor" />, items: [{label: 'About This Mac', onSelect: () => setAbout(true)}, '-', {label: 'System Settings…', icon: <L.Settings />}, '-', {label: 'Sleep'}, {label: 'Restart…'}]},
        {label: 'Files', bold: true, items: [{label: 'About Files'}, {label: 'Settings…', shortcut: '⌘,'}]},
        {label: 'File', items: [{label: 'New Window', icon: <L.SquarePlus />, shortcut: '⌘N'}, {label: 'New Folder', shortcut: '⇧⌘N'}, {label: 'Open With', items: [{label: 'Preview'}, {label: 'Photos'}, '-', {label: 'Other…'}]}, '-', {label: 'Print…', icon: <L.Printer />, shortcut: '⌘P', disabled: true}]},
        {label: 'View', items: [{label: 'as Icons', checked: false, shortcut: '⌘1'}, {label: 'as List', checked: true, shortcut: '⌘2'}, '-', {label: 'Show Inspector', checked: insp, onSelect: () => setInsp(!insp)}]}]}
        status={<><button aria-label="Volume" onClick={volume}><L.Volume2 /></button><L.Wifi /><L.BatteryFull /><button aria-label="Spotlight" onClick={() => setSpot(true)}><L.Search /></button><span>Mon 14 Sep 9:41</span></>} />}
      dock={<Dock items={[...TILES.slice(0, 6).map(([n], i) => ({name: n, icon: icon(n), running: i < 2})), '-', {name: 'Settings', icon: icon('Settings')}]} />}>
      <Window title="Settings" active={front === 1} onPointerDown={() => setFront(1)} width={430} height={400} style={{position: 'absolute', right: 40, top: 70, zIndex: front === 1 ? 2 : 1}}>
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
      </Window>
      <Spotlight open={spot} onOpenChange={setSpot} search={(q) => TILES.filter((t) => t[0].toLowerCase().includes(q.toLowerCase())).map((t) => ({id: t[0], title: t[0], subtitle: 'Application', icon: <span className="d-mini" style={{background: t[1]}}>{t[2]}</span>}))} />
      <Alert open={about} onOpenChange={setAbout} icon={icon('Settings', 56)} title="Liquid Glass Demo" message="Every surface here is live DOM, refracted by the engine in this package." />
      <HUD open={hud} value={0.6} label="Sound" />
    </Desktop>
  );
}

const Card = ({name, wall, wide, children}: {name: string; wall?: string; wide?: boolean; children: ReactNode}) => (
  <figure className="d-card" data-wide={wide || undefined} data-card={name}><div style={{background: wall}} data-wall={wall ? '' : undefined}>{children}</div><figcaption>{name}</figcaption></figure>
);

function Catalogue() {
  const [open, setOpen] = useState<string | null>(null);
  const dlg = (n: string) => ({open: open === n, onOpenChange: (o: boolean) => setOpen(o ? n : null)});
  const [typed, setTyped] = useState(''), [gap, setGap] = useState(6), [colour, setColour] = useState('#0088ff');
  return (
    <div className="d-grid">
      <Card name="Glass" wall={walls.sunset} wide><Glass className="d-shape" radius={34}>Regular</Glass><Glass className="d-shape d-round" variant="clear" interactive>Clear</Glass><Glass className="d-shape" radius={34} variant="tinted">Tinted</Glass></Card>
      <Card name="GlassContainer" wall={walls.ocean}><div className="d-col"><GlassContainer spacing={20} style={{display: 'flex', gap}}><Glass className="d-dot"><L.Pencil /></Glass><Glass className="d-dot"><L.Eraser /></Glass><Glass className="d-dot"><L.Highlighter /></Glass></GlassContainer><Slider aria-label="Gap" min={-20} max={48} value={gap} onChange={setGap} style={{width: 200}} /></div></Card>
      <Card name="Button" wall={walls.meadow} wide><div className="d-col"><div className="d-row"><Button size="small">Small</Button><Button>Medium</Button><Button size="large">Large</Button><Button size="large" variant="prominent">Prominent</Button><Button size="large" aria-label="Like" icon={<L.Heart />} /></div><div className="d-row"><Button variant="clear" size="large">Clear</Button><Button variant="prominent" tint="var(--lg-orange)" size="large">Tinted</Button><Button size="large" role="destructive">Delete</Button><Button size="large" disabled>Disabled</Button></div></div></Card>
      <Card name="Standard buttons"><div className="d-row"><Button variant="filled">Filled</Button><Button variant="tinted">Tinted</Button><Button variant="bordered">Bordered</Button><Button variant="borderless">Plain</Button><CloseButton variant="bordered" /></div></Card>
      <Card name="ButtonGroup and Toolbar" wall={walls.bloom}><Toolbar style={{padding: 0, width: '100%'}}><ButtonGroup><ToolbarButton aria-label="Back" icon={<L.ChevronLeft />} /></ButtonGroup><Toolbar.Spacer /><ButtonGroup><ToolbarButton aria-label="Share" icon={<L.Share />} /><ToolbarButton aria-label="Inbox" icon={<L.Inbox />} badge={3} /><ToolbarButton aria-label="Delete" icon={<L.Trash2 />} /></ButtonGroup><Button size="large" variant="prominent" aria-label="Compose" icon={<L.SquarePen />} style={{'--lg-h': '48px'} as object} /></Toolbar></Card>
      <Card name="Toggle"><div className="d-row"><Toggle defaultChecked aria-label="On" /><Toggle aria-label="Off" /><Toggle defaultChecked tint="var(--lg-orange)" aria-label="Tinted" /><Toggle disabled aria-label="Disabled" /></div></Card>
      <Card name="Slider"><div className="d-col d-fill"><Slider defaultValue={60} aria-label="Value" /><Slider defaultValue={50} step={25} ticks={5} aria-label="Stepped" /><Slider defaultValue={20} min={-50} max={50} origin={0} aria-label="Balance" minLabel="L" maxLabel="R" /></div></Card>
      <Card name="SegmentedControl"><div className="d-col d-fill"><SegmentedControl options={['Day', 'Week', 'Month']} defaultValue="Week" /><SegmentedControl size="large" options={[{value: 'g', icon: <L.LayoutGrid size={18} />, label: 'Grid'}, {value: 'l', icon: <L.List size={18} />, label: 'List'}]} /></div></Card>
      <Card name="TabBar" wall={walls.sunset} wide><TabBar style={{width: 402, padding: 0}} items={[{value: 'a', label: 'Home', icon: <L.House fill="currentColor" />}, {value: 'b', label: 'Browse', icon: <L.Compass />}, {value: 'c', label: 'Inbox', icon: <L.Inbox />, badge: 4}, {value: 'd', label: 'Profile', icon: <L.CircleUser />}, {value: 's', label: 'Search', icon: <L.Search />, prominent: true}]} /></Card>
      <Card name="Stepper, Checkbox, RadioGroup"><div className="d-row"><Stepper aria-label="Quantity" min={0} /><Checkbox defaultChecked>Remember</Checkbox><Checkbox indeterminate>Some</Checkbox><RadioGroup options={[{value: 'a', label: 'Standard'}, {value: 'b', label: 'Express'}]} /></div></Card>
      <Card name="TextField, SecureField, TextArea"><div className="d-col d-fill"><TextField label="Email" placeholder="name@example.com" clearable /><SecureField label="Password" defaultValue="hunter22" /><TextField defaultValue="12a" error="Enter a number" aria-label="Amount" /><TextArea aria-label="Notes" placeholder="Notes" rows={2} /></div></Card>
      <Card name="SearchField, TokenField, ComboBox"><div className="d-col d-fill"><SearchField onDictate={() => {}} onCancel={() => {}} /><SearchField glass={false} /><TokenField defaultValue={['Ada', 'Noor']} label="To:" /><ComboBox aria-label="City" placeholder="City" options={['Lisbon', 'Kyoto', 'Oslo', 'Montréal']} /></div></Card>
      <Card name="Menu, PopUpButton, ContextMenu" wall={walls.meadow}><div className="d-row"><Menu items={FILE_MENU}><Button size="large">Menu</Button></Menu><PopUpButton variant="glass" options={[{value: 'n', label: 'Newest'}, {value: 'o', label: 'Oldest'}]} /><ContextMenu items={FILE_MENU}><div className="d-photo">Right click<br />or hold</div></ContextMenu></div></Card>
      <Card name="Popover, Tooltip, EditMenu" wall={walls.bloom}><div className="d-col"><EditMenu actions={['Cut', 'Copy', 'Paste', 'Look Up', 'Translate', 'Share'].map((label) => ({label}))} /><div className="d-row"><Popover label="Info" trigger={<Button size="large">Popover</Button>}><div style={{width: 200}}><Text as="p" textStyle="headline">Popover</Text><Text as="p" textStyle="subheadline" color="secondary">Grows out of its trigger and flips to fit.</Text></div></Popover><Tooltip content="A short hint" delay={200}><Button size="large" aria-label="Hint" icon={<L.CircleQuestionMark />} /></Tooltip></div></div></Card>
      <Card name="Alerts, sheets, banners"><div className="d-row">{['Alert', 'Login', 'Permission', 'Passkey', 'Review', 'Action sheet', 'Sheet', 'Banner'].map((n) => <Button key={n} variant="bordered" onClick={() => setOpen(n)}>{n}</Button>)}</div></Card>
      <Card name="Calendar"><Calendar defaultValue={new Date(2026, 8, 14)} /></Card>
      <Card name="DatePicker, TimePicker"><div className="d-col"><DatePicker defaultValue={new Date(2026, 8, 14, 9, 41)} /><TimePicker /></div></Card>
      <Card name="ColorPicker, ColorWell"><div className="d-col"><ColorPicker value={colour} onChange={setColour} /><ColorWell value={colour} onChange={setColour} /></div></Card>
      <Card name="List, ListRow, DisclosureGroup" wide><List style={{width: '100%', background: 'none', padding: 0}}><ListSection header="General" footer="Swipe the last row to reveal its actions."><ListRow icon={<L.Wifi />} iconColor="var(--lg-blue)" title="Wi-Fi" value="Harbour" onSelect={() => {}} /><ListRow icon={<L.Bell />} iconColor="var(--lg-red)" title="Notifications" accessory={<Toggle defaultChecked aria-label="Notifications" />} /><DisclosureGroup title="Advanced"><ListRow title="Diagnostics" value="Off" /></DisclosureGroup><ListRow title="Noor" subtitle="See you at the pier" swipeActions={[{label: 'Flag', icon: <L.Flag />, color: 'var(--lg-orange)'}, {label: 'Delete', icon: <L.Trash2 />, destructive: true}]} /></ListSection></List></Card>
      <Card name="Progress and gauges"><div className="d-col d-fill"><ProgressBar label="Uploading" value={0.45} detail="3 of 8" /><ProgressBar aria-label="Busy" /><div className="d-row"><Spinner size="small" /><Spinner /><Spinner size="large" /><CircularProgress value={0.7} size={44} stroke={6} /><Gauge value={62} label="AQI" /><LevelIndicator value={7} aria-label="Level" /><RatingIndicator defaultValue={3} /></div></div></Card>
      <Card name="PageView, PageControl" wall={walls.ocean}><PageView style={{width: '100%', height: 170}}>{['One', 'Two', 'Three'].map((n) => <div key={n} className="d-page">{n}</div>)}</PageView></Card>
      <Card name="Notification, LiveActivity" wall={walls.night}><LiquidGlassProvider scheme="dark" className="d-col d-fill"><Notification icon={icon('Weather', 38)} title="Weather" time="now" body="Clear skies until this evening." stack={2} /><LiveActivity><div className="d-line"><Text textStyle="headline">Tide 3</Text><Text textStyle="headline">Bay 2</Text></div><Text textStyle="footnote" color="secondary">2nd half, 71:04</Text></LiveActivity></LiquidGlassProvider></Card>
      <Card name="AppIcon, Widget" wall={walls.sunset} wide><div className="d-row">{(['default', 'dark', 'clear', 'tinted'] as const).map((m) => icon('Music', 64, m))}<Widget background="linear-gradient(#4aa8ff, #1b5fe0)" style={{color: '#fff'}}><Text textStyle="headline">Sausalito</Text><div style={{fontSize: 48, lineHeight: '56px', fontWeight: 300}}>18°</div><Text textStyle="footnote">Mostly sunny</Text></Widget><Widget mode="clear"><Text textStyle="headline">Battery</Text><div style={{marginTop: 12}}><Gauge value={82} colors={['var(--lg-green)', 'var(--lg-green)']} /></div></Widget></div></Card>
      <Card name="FaceID, Avatar, Badge, Text"><div className="d-row"><FaceID /><Avatar name="Ada Lovelace" /><Badge>12</Badge><Badge color="var(--lg-blue)">New</Badge><Text textStyle="title2" emphasized>Title 2</Text></div></Card>
      <Card name="Keyboard" wall={walls.bloom}><div className="d-col" style={{alignItems: 'stretch'}}><div className="d-typed">{typed || 'Type something'}</div><Keyboard suggestions={['Hello', 'Liquid', 'Glass']} onKey={(k) => setTyped((t) => (k === 'Backspace' ? t.slice(0, -1) : k === 'Enter' ? '' : t + (k.length > 1 ? `${k} ` : k)))} /></div></Card>
      <Card name="EmptyState"><EmptyState icon={<L.Inbox size={52} strokeWidth={1.4} />} title="No Messages" message="New messages will appear here."><Button variant="tinted">Refresh</Button></EmptyState></Card>
      <Alert {...dlg('Alert')} title="Delete “Harbour”?" message="This photo will be removed from all your devices." actions={[{label: 'Cancel', role: 'cancel'}, {label: 'Delete', role: 'destructive'}]} />
      <Alert {...dlg('Login')} title="Sign In" message="Enter your account details." actions={[{label: 'Cancel', role: 'cancel'}, {label: 'Sign In'}]}><TextField placeholder="Email" aria-label="Email" /><SecureField placeholder="Password" aria-label="Password" /></Alert>
      <PermissionAlert {...dlg('Permission')} app="Ferry" permission="use your location" reason="Your location is used to show nearby piers." />
      <PasskeySheet {...dlg('Passkey')} site="example.com" account="ada@example.com" /><ReviewPrompt {...dlg('Review')} app="Ferry" icon={icon('Maps', 56)} />
      <ActionSheet {...dlg('Action sheet')} title="Edit draft" message="This draft hasn’t been saved." actions={[{label: 'Delete Draft', role: 'destructive'}, {label: 'Save Draft'}, {label: 'Cancel', role: 'cancel'}]} />
      <Sheet {...dlg('Sheet')} title="Sheet" detents={['medium', 'large']}><List style={{background: 'none', padding: 0}}><ListSection>{ALBUMS.map((a) => <ListRow key={a} title={a} />)}</ListSection></List></Sheet>
      <Banner {...dlg('Banner')} icon={icon('Mail', 38)} title="Noor" time="now" body="Flick me up to dismiss." />
    </div>
  );
}

function App() {
  const params = new URLSearchParams(location.search);
  const [scheme, setScheme] = useState<Scheme>((params.get('scheme') as Scheme) ?? 'light'), [level, setLevel] = useState(Number(params.get('level') ?? 0.5));
  return (
    <LiquidGlassProvider scheme={scheme} level={level} className="d-page-root">
      <header className="d-hero" style={{background: scheme === 'dark' ? walls.night : walls.bloom}}><h1>Liquid Glass</h1><p>iOS 27 and macOS 27 components for React</p>{!supportsRefraction() && <p className="d-note">This browser can’t give a page’s pixels to the GPU, so you’re seeing tinted glass without refraction. Open it in Chrome 157 or later for the real thing.</p>}</header>
      <div className="d-controls"><Glass radius={32} className="d-controlbar"><SegmentedControl options={[{value: 'light', label: 'Light'}, {value: 'dark', label: 'Dark'}]} value={scheme} onChange={setScheme} style={{width: 160}} /><Slider aria-label="Liquid Glass" min={0} max={1} step={0.01} value={level} onChange={setLevel} minLabel="Clear" maxLabel="Tinted" /></Glass></div>
      <section className="d-devices"><MusicPhone scheme={scheme} /><LockPhone scheme="dark" /></section>
      <section className="d-macwrap"><Mac scheme={scheme} /></section>
      <Catalogue />
    </LiquidGlassProvider>
  );
}
createRoot(document.getElementById('root')!).render(<App />);
