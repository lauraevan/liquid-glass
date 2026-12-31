import {createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import * as L from 'lucide-react';
import {
  ActionSheet, ActivityView, AddressBar, AppLauncher, MiniPlayer, Alert, AppIcon, Avatar, Badge, Banner, Button, ButtonGroup, Calendar, Checkbox, CircularProgress, CloseButton, ColorPicker, ColorWell, ComboBox,
  ContextMenu, ControlCenter, ControlCluster, ControlMedia, ControlModule, ControlSlider, ControlTile, DatePicker, Desktop, DisclosureGroup, Dock, DynamicIsland, EditMenu, EmptyState, FaceID, Gauge, Glass,
  GlassContainer, GroupBox, HUD, Icons, Inspector, Keyboard, LargeTitle, LevelIndicator, LiquidGlassProvider, List, ListRow, ListSection, LiveActivity, LockClock, Menu, MenuBar, NavigationBar, NowPlayingBar,
  Notification, OutlineView, PageView, PasskeySheet, PathControl, PermissionAlert, PhoneFrame, Player, Popover, PopUpButton, ProgressBar, RadioGroup, RatingIndicator, ReviewPrompt, ScrollView,
  MacControlCenter, MAC_CONTROL_VALUES, MAC_CONTROLS, SearchField, SearchOrAsk, SecureField, SegmentedControl, Sheet, Sidebar, Siri, Slider, Spinner, Stepper, TabBar, Table, Text, TextArea, TextField, TimePicker, Toggle, TokenField, Toolbar,
  ToolbarButton, Tooltip, Widget, Window, type MacControlValues, type MenuEntry, type PhoneFrameProps, type Scheme, type SearchMode, type SearchResult, type SiriMessage,
} from '../src';
import {supportsRefraction} from '../src/core';
import {ALBUMS, walls} from './art';
import * as F from './solid';
import {APPS} from './apps';
import {AppsIcon, CATEGORIES, launcherApps, RECENT} from './launcher';
import {S} from './symbols';
import {Tarn, type Scene} from './tarn';
import '../src/styles/index.css';
import './demo.css';

const TILES: Record<keyof typeof APPS, string> = {
  Music: 'linear-gradient(#ff6a80, #fa1f43)', Mail: 'linear-gradient(#4fc3ff, #0a6cff)', Photos: 'linear-gradient(#fff, #f1f1f4)', Maps: 'linear-gradient(#9be27f, #34b44d)',
  Notes: 'linear-gradient(#ffd84a, #ffb700 30%, #e6e6e8 30%, #fff 32%, #f4f4f6)', Weather: 'linear-gradient(#3d9bfa, #7cc4ff)', Files: 'linear-gradient(#6cc4ff, #1f86ff)', Settings: 'linear-gradient(#a9adb7, #686c76)',
};
const TILE_LIST = (Object.keys(TILES) as (keyof typeof APPS)[]).map((n) => [n, TILES[n]] as const);
const icon = (n: string, size?: number, mode?: 'default' | 'dark' | 'clear' | 'tinted') => { const k = n as keyof typeof APPS; return <AppIcon key={n + mode} name={n} background={TILES[k]} glyph={APPS[k]} size={size} mode={mode} />; };
const Art = ({i, size = 48}: {i: number; size?: number}) => <span style={{width: size, height: size, borderRadius: size / 6, background: ALBUMS[i].art, flex: 'none', display: 'block'}} />;

const FILE_MENU: MenuEntry[] = [
  {row: [{label: 'Copy', icon: <L.Copy />}, {label: 'Share', icon: <L.Share />}, {label: 'Pin', icon: <L.Pin />}]}, '-',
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
  const [tab, setTab] = useState('home'), [small, setSmall] = useState(false), [sheet, setSheet] = useState<{i: number} | null>(null), [play, setPlay] = useState(false), [share, setShare] = useState(false), [player, setPlayer] = useState(false), [track, setTrack] = useState(4), bar = useRef<HTMLDivElement>(null);
  const last = useRef(0);
  if (sheet) last.current = sheet.i;
  const skip = (n: number) => setTrack((track + n + ALBUMS.length) % ALBUMS.length);
  return (
    <Screen scheme={scheme} accent="var(--lg-pink)" island={<DynamicIsland leading={<Art i={4} size={22} />} trailing={<L.AudioLines size={18} color="#ff5b7f" />}>
      <div className="d-island"><Art i={4} size={52} /><div><b>{ALBUMS[4].title}</b><small>Now playing</small></div><L.AudioLines color="#ff5b7f" /></div><ProgressBar value={0.4} aria-label="Playback" /></DynamicIsland>}>
      <ScrollView onDirectionChange={(d) => setSmall(d === 'down')}
        header={<div className="d-head"><NavigationBar display="large" title="Listen Now" trailing={<ButtonGroup><ToolbarButton aria-label="Share" icon={<L.Share />} onClick={() => setShare(true)} /><Menu items={FILE_MENU} align="end"><ToolbarButton aria-label="More" icon={<L.Ellipsis />} /></Menu></ButtonGroup>} /></div>}
        footer={<TabBar value={tab} onChange={setTab} minimized={small} onExpand={() => setSmall(false)}
          fill accessory={<NowPlayingBar title={ALBUMS[track].title} artist={ALBUMS[track].artist} artwork={<span ref={bar} data-artwork=""><Art i={track} size={30} /></span>} playing={play} onPlay={() => setPlay(!play)} onNext={() => skip(1)} onOpen={() => setPlayer(true)} />}
          items={[{value: 'home', label: 'Home', icon: S.home}, {value: 'new', label: 'New', icon: S.grid}, {value: 'radio', label: 'Radio', icon: S.radio}, {value: 'library', label: 'Library', icon: S.library}, {value: 'search', label: 'Search', icon: S.search, badge: undefined}]} />}>
        <LargeTitle>Listen Now</LargeTitle>
        <div className="d-albums">{ALBUMS.map((a, i) => <button key={a.title} onClick={() => setSheet({i})}><span style={{background: a.art}} /><b>{a.title}</b><small>{a.artist}</small></button>)}</div>
        <List style={{background: 'none'}}><ListSection header="Recent">{ALBUMS.slice(0, 5).map((a, i) => <ListRow key={a.title} icon={<Art i={i} size={30} />} title={a.title} subtitle={a.artist} onSelect={() => setSheet({i})}
          swipeActions={[{label: 'Pin', icon: <F.PushPin />, color: 'var(--lg-orange)'}, {label: 'Delete', icon: <F.Trash />, destructive: true}]} />)}</ListSection></List>
      </ScrollView>
      <Sheet open={!!sheet} onOpenChange={() => setSheet(null)} detents={['medium', 'large']} title={ALBUMS[last.current].title} trailing={<Button size="large" variant="prominent" aria-label="Play album" icon={<Icons.play />} onClick={() => { setTrack(last.current); setPlay(true); setSheet(null); }} />}>
        <div className="d-sheet-album"><Art i={last.current} size={132} /><p>{ALBUMS[last.current].artist}</p>
          <List style={{background: 'none', padding: 0}}><ListSection>{['Morning', 'Low Tide', 'The Garden Wall', 'Evening Light'].map((t, i) => <ListRow key={t} title={t} value={`${i + 2}:1${i}`} onSelect={() => { setTrack(last.current); setPlay(true); setSheet(null); }} />)}</ListSection></List></div>
      </Sheet>
      <Player open={player} onOpenChange={setPlayer} from={() => bar.current?.closest('.lg-tab-accessory') ?? bar.current} title={ALBUMS[track].title} artist={ALBUMS[track].artist} artwork={<Art i={track} />} duration={224} playing={play} onPlay={() => setPlay(!play)} onPrevious={() => skip(-1)} onNext={() => skip(1)} color="#3d4654"
        actions={<><button className="lg-player-round" aria-label="Favourite"><Icons.star /></button><button className="lg-player-round" aria-label="More"><Icons.more /></button></>}
        footer={<><button aria-label="Lyrics"><F.Quotes size={22} /></button><button aria-label="Output"><Icons.airplay /></button><button aria-label="Queue"><L.ListMusic size={24} /></button></>} />
      <ActivityView open={share} onOpenChange={setShare} title="Listen Now" subtitle="8 albums" preview={<Art i={2} size={40} />} people={[{name: 'Ada L'}, {name: 'Sam K'}, {name: 'Noor B'}, {name: 'Leo M'}]} apps={['Mail', 'Notes', 'Files'].map((n) => ({name: n, icon: icon(n, 60)}))} actions={[{label: 'Copy', icon: <L.Copy />}, {label: 'Add to Reading List', icon: <L.Glasses />}]} />
    </Screen>
  );
}

const SHOWS = ['The Long Gallery', 'Paint and Weather', 'One Picture', 'Night Shift at the Museum', 'Harbour Notes', 'The Colour Room', 'Slow Looking', 'Frame by Frame'];
function PodcastPhone({scheme}: {scheme: Scheme}) {
  const [play, setPlay] = useState(true), [at, setAt] = useState(0), [which, setWhich] = useState('all'), [player, setPlayer] = useState(false);
  const art = useRef<HTMLSpanElement>(null), step = (n: number) => setAt((at + n + 8) % 8);
  return (
    <Screen scheme={scheme} accent="var(--lg-orange)">
      <ScrollView className="d-plain" footEdge="soft" header={<div className="d-head"><NavigationBar trailing={<><ButtonGroup><ToolbarButton aria-label="Settings" icon={<L.Settings />} /><ToolbarButton aria-label="Downloads" icon={<L.ArrowDown />} /></ButtonGroup><ButtonGroup><ToolbarButton aria-label="Search" icon={<L.Search />} /></ButtonGroup></>} /></div>}
        footer={<MiniPlayer overline={ALBUMS[at].artist} title={SHOWS[at]} playing={play} onPlay={() => setPlay(!play)} onOpen={() => setPlayer(true)} artwork={<span ref={art} data-artwork="" style={{background: ALBUMS[at].art}} />} />}>
        <LargeTitle>Library</LargeTitle>
        <div className="d-lists">{([['All Episodes', <L.LayoutList />, 'var(--lg-purple)'], ['Queue', <L.Inbox />, 'var(--lg-orange)'], ['Downloaded', <L.CircleArrowDown />, 'var(--lg-orange)'], ['In Progress', <L.Contrast />, 'var(--lg-orange)']] as const).map(([n, i, c]) => <button key={n} style={{color: c}}><i>{i}</i><small>{n}</small></button>)}</div>
        <div className="d-shows"><header><h3>Shows</h3><SegmentedControl aria-label="Shows" value={which} onChange={setWhich} options={[{value: 'current', label: 'Current'}, {value: 'all', label: 'All'}]} /></header>
          {SHOWS.map((n, i) => (which === 'all' || i % 2 === 0) && <button key={n} onClick={() => { setAt(i); setPlay(true); }}><span style={{background: ALBUMS[i].art}} /><div><b>{n}</b><small>{ALBUMS[i].artist}</small></div><Icons.chevronRight /></button>)}</div>
      </ScrollView>
      <Player open={player} onOpenChange={setPlayer} from={() => art.current} title={SHOWS[at]} artist={ALBUMS[at].artist} artwork={<Art i={at} />} duration={2460} playing={play} onPlay={() => setPlay(!play)} onPrevious={() => step(-1)} onNext={() => step(1)} color="#5b4632" />
    </Screen>
  );
}
function BrowserPhone({scheme}: {scheme: Scheme}) {
  const [load, setLoad] = useState<number>(), [menu, setMenu] = useState(false);
  useEffect(() => { if (load === undefined || load >= 1) return; const t = setTimeout(() => setLoad(Math.min(1, load + 0.09 + Math.random() * 0.2)), 180); return () => clearTimeout(t); }, [load]);
  return (
    <Screen scheme={scheme}>
      <ScrollView className="d-plain" footer={<AddressBar address="gallery.example" onBack={() => setLoad(0.08)} onPageMenu={() => setMenu(true)} onAddress={() => setMenu(true)} progress={load} onReload={() => setLoad(0.08)} onStop={() => setLoad(undefined)} onTabs={() => setMenu(true)} />}>
        <article className="d-article"><small>The Collection</small><h1>Eight pictures of water and weather</h1>
          {[0, 1, 2, 3, 4].map((i) => <section key={i}><div style={{background: ALBUMS[i].art}} /><h2>{ALBUMS[i].title}</h2><p>{ALBUMS[i].artist} painted outdoors where he could, and finished the rest from memory. Stand back and the strokes settle into light; step in and they come apart again.</p></section>)}</article>
      </ScrollView>
      <ActionSheet open={menu} onOpenChange={setMenu} title="gallery.example" actions={[{label: 'Show Reader'}, {label: 'Find on Page'}, {label: 'Cancel', role: 'cancel'}]} />
    </Screen>
  );
}

const SignalBars = () => <svg width="21" height="13" viewBox="0 0 19 12" fill="currentColor">{[0, 1, 2, 3].map((i) => <rect key={i} x={i * 5} y={8 - i * 2.5} width="3.2" height={4 + i * 2.5} rx="1" opacity={i < 3 ? 1 : 0.3} />)}</svg>;
const BatteryGlyph = ({value}: {value: number}) => <svg width="30" height="14" viewBox="0 0 30 14" fill="currentColor"><rect width="27" height="14" rx="4.2" opacity=".45" /><path d={`M4.2 0H${27 * value}V14H4.2A4.2 4.2 0 0 1 0 9.800V4.200A4.2 4.2 0 0 1 4.2 0`} /><path d="M28.200 4.800v4.400c.9-.3 1.500-1.200 1.500-2.200s-.6-1.900-1.500-2.200" opacity=".45" /></svg>;
function LockPhone({scheme, controls = false}: {scheme: Scheme; controls?: boolean}) {
  const [cc, setCc] = useState(false), [play, setPlay] = useState(false), [track, setTrack] = useState(4), [torch, setTorch] = useState(false);
  useEffect(() => { if (controls) { const t = setTimeout(() => setCc(true), 550); return () => clearTimeout(t); } }, [controls]);
  const skip = (n: number) => setTrack((track + n + ALBUMS.length) % ALBUMS.length);
  const [net, setNet] = useState<Record<string, boolean>>({wifi: true, bt: true, cell: true, drop: true});
  const link = (id: string, label: string, glyph: ReactNode, color?: string, mini = false) => <ControlTile mini={mini} label={label} icon={glyph} color={color} on={!!net[id]} onChange={(v) => setNet((n) => ({...n, [id]: v}))} />;
  const say = (id: string, name: string, on: string, tile: ReactNode) => <div>{tile}<span>{name}<small>{net[id] ? on : 'Off'}</small></span></div>;
  const networks = <div className="lg-control-list">{say('plane', 'Aeroplane', 'On', link('plane', 'Aeroplane Mode', <Icons.plane />, 'var(--lg-orange)'))}{say('drop', 'AirDrop', 'Contacts', link('drop', 'AirDrop', <Icons.airdrop />))}{say('wifi', 'Wi-Fi', 'Harbour', link('wifi', 'Wi-Fi', <Icons.wifi />))}{say('cell', 'Mobile Data', 'On', link('cell', 'Mobile Data', <Icons.cellular />, 'var(--lg-green)'))}{say('bt', 'Bluetooth', 'On', link('bt', 'Bluetooth', <Icons.bluetooth />))}{say('spot', 'Hotspot', 'On', link('spot', 'Personal Hotspot', <Icons.linkOff />, 'var(--lg-green)'))}</div>;
  const media = <ControlMedia title={ALBUMS[track].title} artist={ALBUMS[track].artist} artwork={<Art i={track} />} duration={224} playing={play} onPlay={() => setPlay(!play)} onPrevious={() => skip(-1)} onNext={() => skip(1)} />;
  return (
    <Screen scheme={scheme} statusColor="#fff" style={{background: ALBUMS[4].art.replace('center', '22% 50%')}}>
      <div className="d-lock"><LockClock date="Monday 14 September" height={170} /><div className="d-stack"><LiveActivity><div className="d-ferry"><span>{icon('Maps', 40)}</span><div><Text textStyle="headline">Ferry to Sausalito</Text><Text textStyle="footnote" color="secondary">Pier 41, Gate B</Text></div><div><Text textStyle="title2" emphasized>12</Text><Text textStyle="footnote" color="secondary">min</Text></div></div><ProgressBar value={0.6} aria-label="Trip" /></LiveActivity>
        <Notification icon={icon('Mail', 38)} title="Noor" time="9:41" body="Tickets are booked. See you at the pier!" stack={3} /></div></div>
      <div className="d-lockbar"><Button size="large" aria-label="Torch" aria-pressed={torch} icon={<Icons.torch />} onClick={() => setTorch(!torch)} />{controls && <Button size="large" onClick={() => setCc(true)}>Control Center</Button>}<Button size="large" aria-label="Camera" icon={<Icons.cameraFill />} /></div>
      <ControlCenter open={cc} onOpenChange={setCc} onEdit={() => {}} onPower={() => setCc(false)} leading={<><SignalBars /> Harbour <Icons.wifi /></>} trailing={<><Icons.rotationLock /> 78% <BatteryGlyph value={0.78} /></>}
        pages={[{label: 'Music', icon: <Icons.musicFill />, content: <ControlMedia large title={ALBUMS[track].title} artist={ALBUMS[track].artist} artwork={<Art i={track} />} duration={224} playing={play} onPlay={() => setPlay(!play)} onPrevious={() => skip(-1)} onNext={() => skip(1)} />}, {label: 'Connectivity', icon: <Icons.broadcast />, content: <div className="d-cc-net">{networks}</div>}]}>
        <ControlModule label="Connectivity" expanded={networks}>
          {link('plane', 'Aeroplane Mode', <Icons.plane />, 'var(--lg-orange)')}{link('drop', 'AirDrop', <Icons.airdrop />)}{link('wifi', 'Wi-Fi', <Icons.wifi />)}
          <ControlCluster>{link('cell', 'Mobile Data', <Icons.cellular />, 'var(--lg-green)', true)}{link('bt', 'Bluetooth', <Icons.bluetooth />, undefined, true)}{link('spot', 'Personal Hotspot', <Icons.linkOff />, 'var(--lg-green)', true)}{link('vpn', 'VPN', <Icons.globe />, undefined, true)}</ControlCluster>
        </ControlModule>
        {media}
        <ControlTile label="Rotation Lock" icon={<Icons.rotationLock />} color="var(--lg-red)" defaultOn /><ControlTile label="Silent Mode" icon={<Icons.bellFill />} color="var(--lg-red)" />
        <ControlSlider label="Brightness" icon={<Icons.sunDuo />} color="var(--lg-yellow)" defaultValue={0.89} /><ControlSlider label="Volume" icon={<Icons.speakerLow />} defaultValue={0.14} />
        <ControlTile wide menu label="Focus" icon={<Icons.focus />} color="var(--lg-indigo)" />
        <ControlTile label="Torch" icon={<Icons.torch />} on={torch} onChange={setTorch} /><ControlTile label="Timer" icon={<Icons.timerDial />} color="var(--lg-orange)" /><ControlTile label="Calculator" icon={<Icons.calculatorFill />} color="var(--lg-orange)" /><ControlTile label="Camera" icon={<Icons.cameraFill />} />
        <ControlTile label="Screen Mirroring" icon={<Icons.screens />} /><ControlTile label="Code Scanner" icon={<Icons.scanner />} /><ControlTile label="Dark Mode" icon={<Icons.halves />} color="#000" /><ControlTile label="Music Recognition" icon={<Icons.musicFill />} />
        <ControlTile label="Motion Cues" icon={<Icons.motionCues />} defaultOn />
      </ControlCenter>
    </Screen>
  );
}

const FILES = [{name: 'Field notes', kind: 'Document', size: 24, date: '12 Sep'}, {name: 'Harbour', kind: 'Image', size: 4100, date: '9 Sep'}, {name: 'Budget', kind: 'Spreadsheet', size: 310, date: '2 Sep'}, {name: 'Interview', kind: 'Audio', size: 18200, date: '28 Aug'}, {name: 'Roadmap', kind: 'Slides', size: 960, date: '20 Aug'}];
function Mac({scheme: given, controls = false}: {scheme: Scheme; controls?: boolean}) {
  const [cc, setCc] = useState(false), [vals, setVals] = useState<MacControlValues>({...MAC_CONTROL_VALUES, dark: given === 'dark'}), [pins, setPins] = useState<string[]>([]), [track, setTrack] = useState(4), [play, setPlay] = useState(false);
  const scheme: Scheme = vals.dark ? 'dark' : 'light';
  useEffect(() => setVals((v) => ({...v, dark: given === 'dark'})), [given]);
  useEffect(() => { if (controls) { const t = setTimeout(() => setCc(true), 500); return () => clearTimeout(t); } }, [controls]);
  const [sel, setSel] = useState('Harbour'), [insp, setInsp] = useState(false), [siri, setSiri] = useState<Asking>({}), [sideSet, setSide] = useState<boolean | null>(null), [about, setAbout] = useState(false), [front, setFront] = useState(0), [hud, setHud] = useState(false), [view, setView] = useState('List');
  const f = FILES.find((x) => x.name === sel)!;
  // The desktop fits the space it gets: windows shrink with it, and the extras go first.
  const probe = useRef<HTMLDivElement>(null), [room, setRoom] = useState(1240);
  useLayoutEffect(() => { const el = probe.current!, fit = () => setRoom(el.clientWidth || 1240); fit(); const o = new ResizeObserver(fit); o.observe(el); return () => o.disconnect(); }, []);
  const small = room < 600, side = sideSet ?? !small, edge = small ? 12 : room < 900 ? 24 : 44;
  const volume = () => { setHud(true); setTimeout(() => setHud(false), 1600); };
  return (
    <Desktop scheme={scheme} wallpaper={walls.cliff} className="d-mac"
      menuBar={<MenuBar tone="light" menus={[{label: <L.Hexagon size={15} fill="currentColor" />, items: [{label: 'About This Mac', onSelect: () => setAbout(true)}, '-', {label: 'System Settings…', icon: <L.Settings />}, '-', {label: 'Sleep'}, {label: 'Restart…'}]},
        {label: 'Files', bold: true, items: [{label: 'About Files'}, {label: 'Settings…', shortcut: '⌘,'}]},
        {label: 'File', items: [{label: 'New Window', icon: <L.SquarePlus />, shortcut: '⌘N'}, {label: 'New Folder', shortcut: '⇧⌘N'}, {label: 'Open With', items: [{label: 'Preview'}, {label: 'Photos'}, '-', {label: 'Other…'}]}, '-', {label: 'Print…', icon: <L.Printer />, shortcut: '⌘P', disabled: true}]},
        {label: 'View', items: [{label: 'as Icons', checked: false, shortcut: '⌘1'}, {label: 'as List', checked: true, shortcut: '⌘2'}, '-', {label: 'Show Inspector', checked: insp, onSelect: () => setInsp(!insp)}]}]}
        status={<>{pins.map((id) => { const c = MAC_CONTROLS.find((x) => x.id === id)!; return <button key={id} aria-label={c.label} title={c.label} onClick={() => setPins(pins.filter((p) => p !== id))}>{c.icon}</button>; })}<button aria-label="Volume" onClick={volume}><Icons.speakerHigh /></button>{!small && <><Icons.wifi /><Icons.battery className="d-battery" /></>}<button className="d-ccbutton" aria-label="Control Center" aria-expanded={cc} onClick={() => setCc(!cc)}><Icons.controls /></button><button aria-label="Siri" onClick={() => setSiri({ask: true})}><Icons.siriMenu /></button><span>{small ? '9:41' : 'Mon 14 Sep 9:41'}</span></>} />}
      dock={<Dock size={small ? Math.min(52, Math.floor((room - 72) / 8)) : 52} magnify={small ? 0 : 84} items={[{name: 'Apps', icon: <AppsIcon />, onClick: () => setSiri({apps: true})}, ...TILE_LIST.slice(0, 6).map(([n], i) => ({name: n, icon: icon(n), running: i < 2})), '-', {name: 'Settings', icon: icon('Settings')}]} />}>
      <div ref={probe} className="d-probe" />
      {!controls && <><Window title="Settings" active={front === 1} onPointerDown={() => setFront(1)} width={Math.min(430, room - 2 * edge)} height={400} style={{position: 'absolute', right: small ? 12 : 40, top: small ? 44 : 70, zIndex: front === 1 ? 2 : 1}}>
        <div className="d-form"><GroupBox title="Appearance"><div className="d-line"><span>Accent colour</span><ColorWell /></div><div className="d-line"><span>Show scroll bars</span><PopUpButton options={[{value: 'a', label: 'Automatically'}, {value: 'b', label: 'When scrolling'}, {value: 'c', label: 'Always'}]} /></div><div className="d-line"><span>Tint windows</span><Toggle defaultChecked aria-label="Tint windows" /></div></GroupBox>
          <GroupBox title="Click in the scroll bar to"><RadioGroup options={[{value: 'a', label: 'Jump to the next page'}, {value: 'b', label: 'Jump to the spot that’s clicked'}]} /></GroupBox><Checkbox defaultChecked>Close windows when quitting an app</Checkbox><div className="d-line"><Button>Cancel</Button><Button variant="prominent">Apply</Button></div></div>
      </Window>
      <Window title="Documents" subtitle={`${FILES.length} items`} active={front === 0} onPointerDown={() => setFront(0)} width={Math.min(780, room - 2 * edge)} height={440} style={{position: 'absolute', left: edge, top: 120, zIndex: front === 0 ? 2 : 1}}
        leading={<ButtonGroup><ToolbarButton aria-label="Sidebar" icon={<L.PanelLeft />} onClick={() => setSide(!side)} /></ButtonGroup>}
        toolbar={!(small && side) && <><ButtonGroup><ToolbarButton aria-label="Share" icon={<L.Share />} /><Tooltip content="Show details for the selected file"><ToolbarButton aria-label="Info" icon={<L.Info />} selected={insp} onClick={() => setInsp(!insp)} /></Tooltip></ButtonGroup>{room > 760 && <SearchField style={{width: 90}} className="d-macsearch" />}</>}
        sidebar={<Sidebar open={side} width={190} sections={[{title: 'Favourites', items: [{value: 'recents', label: 'Recents', icon: <L.Clock />, color: 'var(--lg-blue)'}, {value: 'docs', label: 'Documents', icon: <L.FileText />, color: 'var(--lg-cyan)', badge: 5}, {value: 'dl', label: 'Downloads', icon: <L.CircleArrowDown />, color: 'var(--lg-green)'}, {value: 'pics', label: 'Pictures', icon: <L.Image />, color: 'var(--lg-orange)'}]}, {title: 'Tags', items: [{value: 'red', label: 'Urgent', icon: <L.Circle fill="currentColor" />, color: 'var(--lg-red)'}, {value: 'purple', label: 'Personal', icon: <L.Circle fill="currentColor" />, color: 'var(--lg-purple)'}]}]} defaultValue="docs" />}
        inspector={<Inspector open={insp} title={f.name} width={190}><Text as="p" textStyle="subheadline" color="secondary">{f.kind}, {f.size} KB<br />Modified {f.date}</Text></Inspector>}>
        <div className="d-finder"><SegmentedControl options={['Icons', 'List', 'Outline']} value={view} onChange={setView} style={{width: 220}} />
          {view === 'List' && <Table rows={FILES} rowKey={(r) => r.name} selected={sel} onSelect={setSel} columns={[{key: 'name', title: 'Name'}, ...(room > 700 ? [{key: 'kind' as const, title: 'Kind'}] : []), {key: 'size', title: 'Size', align: 'right', render: (r) => `${r.size} KB`}, {key: 'date', title: 'Modified'}]} />}
          {view === 'Outline' && <OutlineView aria-label="Files" defaultExpanded={['p']} nodes={[{id: 'p', label: 'Projects', icon: <L.Folder fill="currentColor" />, children: [{id: 'a', label: 'Atlas', icon: <L.Folder fill="currentColor" />, children: [{id: 'x', label: 'Plan', icon: <L.FileText />}]}, {id: 'b', label: 'Beacon', icon: <L.FileText />}]}, {id: 'q', label: 'Archive', icon: <L.Folder fill="currentColor" />, children: [{id: 'z', label: '2025', icon: <L.FileText />}]}]} />}
          {view === 'Icons' && <div className="d-icons">{FILES.map((x) => <span key={x.name}><L.FileText size={44} strokeWidth={1} />{x.name}</span>)}</div>}
          <PathControl items={[{label: 'Macintosh HD', icon: <L.HardDrive />}, {label: 'Users', icon: <L.Folder />}, {label: 'Documents', icon: <L.Folder />}]} /></div>
      </Window></>}
      <Siri open={!!siri.orb} onOpenChange={(o) => setSiri({orb: o})} level={siri.speak ? voice : 0} />
      <Ask open={!!siri.ask} onOpenChange={(o) => setSiri({ask: o})} onDictate={() => setSiri({orb: true, speak: true})} said={siri.said} onShowApps={() => setSiri({apps: true})} search={(q) => TILE_LIST.filter((t) => t[0].toLowerCase().includes(q.toLowerCase())).map((t) => ({id: t[0], title: t[0], subtitle: 'Application', icon: icon(t[0], 26)}))} />
      <AppLauncher siri={siri.apps !== 'plain'} open={!!siri.apps} onOpenChange={(o) => setSiri(o ? {apps: true} : {})} apps={LAUNCH} recent={RECENT} categories={CATEGORIES} onBack={() => setSiri({ask: true})} onAsk={(said) => setSiri({ask: true, said})} />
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
  if (only) return only === name ? <div className="d-solo" data-only={name}>{children}</div> : null;
  return <figure className="d-card" data-wide={wide || undefined} data-card={name}><div style={{background: wall}} data-wall={wall ? '' : undefined}>{children}</div><figcaption>{name}</figcaption></figure>;
};

/** A few of the same kind, under a heading. */
const Group = ({title, bare, children}: {title: string; bare?: boolean; children: ReactNode}) => <section className="d-group" data-bare={bare || undefined}><h3>{title}</h3><div>{children}</div></section>;
const Line = ({label, children}: {label: string; children: ReactNode}) => <div className="d-line"><span>{label}</span>{children}</div>;
const TABS = [{value: 'a', label: 'Home', icon: S.home}, {value: 'b', label: 'Browse', icon: S.compass}, {value: 'c', label: 'Inbox', icon: S.tray, badge: 4}, {value: 'd', label: 'Profile', icon: S.person}];
const FIND = {value: 's', label: 'Search', icon: S.search, prominent: true};
/** Every shape a tab bar comes in. */
function Bars() {
  const [small, setSmall] = useState(true), [side, setSide] = useState(false);
  const row = (name: string, bar: ReactNode) => <div className="d-bar-row"><span>{name}</span>{bar}</div>;
  const now = <NowPlayingBar title={ALBUMS[4].title} artist={ALBUMS[4].artist} artwork={<Art i={4} size={30} />} onNext={() => {}} />;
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
/** Glass to push around over the painting. */
function Loose() {
  const ref = useRef<HTMLElement>(null), at = useRef<[number, number, number, number]>([0, 0, 0, 0]);
  return <Glass ref={ref} className="d-shape d-round" variant="clear" interactive style={{color: '#fff', touchAction: 'none', cursor: 'grab'}}
    onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); at.current = [e.clientX - at.current[2], e.clientY - at.current[3], at.current[2], at.current[3]]; }}
    onPointerMove={(e) => { if (!e.currentTarget.hasPointerCapture(e.pointerId)) return; const a = at.current; a[2] = e.clientX - a[0]; a[3] = e.clientY - a[1]; ref.current!.style.translate = `${a[2]}px ${a[3]}px`; }}><L.Move /></Glass>;
}
function Catalogue() {
  const [open, setOpen] = useState<string | null>(null), from = useRef<HTMLElement>(null);
  const dlg = (n: string) => ({open: open === n, onOpenChange: (o: boolean) => setOpen(o ? n : null)});
  const [typed, setTyped] = useState(''), [gap, setGap] = useState(6), [colour, setColour] = useState('#0088ff');
  return (
    <div className="d-grid">
      <Card name="Glass" wall={walls.boat} wide><Group bare title="Variants"><Glass className="d-shape" radius={34}>Regular</Glass><Glass className="d-shape" radius={34} variant="clear" style={{color: '#fff'}}>Clear</Glass><Glass className="d-shape" radius={34} variant="tinted">Tinted</Glass><Glass className="d-shape" radius={34} interactive>Press me</Glass></Group><Group bare title="Drag it"><Loose /></Group></Card>
      <Card name="GlassContainer" wall={walls.water}><Group bare title="Glass that comes close flows together"><GlassContainer spacing={20} style={{display: 'flex', gap}}><Glass className="d-dot"><F.PencilSimple size={24} /></Glass><Glass className="d-dot"><F.Eraser size={24} /></Glass><Glass className="d-dot"><F.Highlighter size={24} /></Glass></GlassContainer></Group><Group bare title="Gap"><Glass className="d-gap"><Slider aria-label="Gap" min={-20} max={48} value={gap} onChange={setGap} /></Glass></Group></Card>
      <Card name="Button" wall={walls.trees} wide><Group bare title="Sizes"><Button size="small">Small</Button><Button>Medium</Button><Button size="large">Large</Button></Group><Group bare title="Styles"><Button size="large">Glass</Button><Button size="large" variant="clear" style={{color: '#fff'}}>Clear</Button></Group><Group bare title="Colour"><Button size="large" variant="prominent">Prominent</Button><Button variant="prominent" tint="var(--lg-orange)" size="large">Tinted</Button><Button size="large" role="destructive">Delete</Button></Group><Group bare title="Shapes"><Button size="large" aria-label="Like" icon={<Icons.heart />} /><Button size="large" shape="rounded">Rounded</Button><Button size="large" shape="rounded" variant="prominent" icon={<L.Download />}>Install</Button></Group><Group bare title="States"><Button size="large" disabled>Disabled</Button><Button size="large" loading>Loading</Button></Group></Card>
      <Card name="Standard buttons"><Group title="Styles"><div className="d-row"><Button variant="filled">Filled</Button><Button variant="tinted">Tinted</Button><Button variant="bordered">Bordered</Button><Button variant="borderless">Plain</Button></div></Group><Group title="Full width"><div className="d-stackup"><Button size="large" variant="filled">Continue</Button><Button size="large" variant="tinted">Try It Free</Button><Button size="large" variant="borderless">Not Now</Button></div></Group><Group title="Close"><div className="d-row"><CloseButton variant="bordered" /></div></Group></Card>
      <Card name="ButtonGroup and Toolbar" wall={walls.cliff}><Toolbar style={{padding: 0, width: '100%'}}><ButtonGroup><ToolbarButton aria-label="Back" icon={<L.ChevronLeft />} /></ButtonGroup><Toolbar.Spacer /><ButtonGroup><ToolbarButton aria-label="Share" icon={<L.Share />} /><ToolbarButton aria-label="Inbox" icon={<L.Inbox />} badge={3} /><ToolbarButton aria-label="Delete" icon={<L.Trash2 />} /></ButtonGroup><Button size="large" variant="prominent" aria-label="Compose" icon={<L.SquarePen />} style={{'--lg-h': '48px'} as object} /></Toolbar></Card>
      <Card name="Toggle"><Group title="Settings"><Line label="Aeroplane Mode"><Toggle aria-label="Off" /></Line><Line label="Wi-Fi"><Toggle defaultChecked aria-label="On" /></Line><Line label="Low Power Mode"><Toggle defaultChecked tint="var(--lg-orange)" aria-label="Tinted" /></Line><Line label="Not available"><Toggle disabled aria-label="Disabled" /></Line></Group><Group title="Mac sizes"><Line label="Small"><Toggle size="small" defaultChecked aria-label="Small" /></Line><Line label="Mini"><Toggle size="mini" defaultChecked aria-label="Mini" /></Line></Group></Card>
      <Card name="Slider"><Group title="Continuous"><Slider defaultValue={60} aria-label="Value" /></Group><Group title="Steps"><Slider defaultValue={50} step={25} ticks={5} aria-label="Stepped" /></Group><Group title="From the middle"><Slider defaultValue={20} min={-50} max={50} origin={0} aria-label="Balance" minLabel="L" maxLabel="R" /></Group><Group title="Knob on demand"><Slider knob="auto" defaultValue={40} aria-label="Hidden knob" minLabel={<Icons.sunDim size={18} />} maxLabel={<Icons.sun size={18} />} /></Group></Card>
      <Card name="SegmentedControl"><Group title="Regular"><SegmentedControl options={['Day', 'Week', 'Month']} defaultValue="Week" /></Group><Group title="Large, with icons"><SegmentedControl size="large" options={[{value: 'g', icon: <L.LayoutGrid size={18} />, label: 'Grid'}, {value: 'l', icon: <L.List size={18} />, label: 'List'}]} /></Group><Group title="Mini"><SegmentedControl size="mini" options={['All', 'Unread', 'Flagged']} /></Group><Group title="Glass"><SegmentedControl glass options={['Map', 'Transit', 'Satellite']} /></Group><Group title="Tinted"><SegmentedControl tint="var(--lg-orange)" options={['1×', '1.5×', '2×']} /></Group></Card>
      <Card name="TabBar" wall={walls.boat} wide><TabBar style={{width: 402, padding: 0}} items={[{value: 'a', label: 'Home', icon: S.home}, {value: 'b', label: 'Browse', icon: S.compass}, {value: 'c', label: 'Inbox', icon: S.tray, badge: 4}, {value: 'd', label: 'Profile', icon: S.person}, {value: 's', label: 'Search', icon: S.search, prominent: true}]} /></Card>
      <Card name="TabBar layouts" wall={walls.boat} wide><Bars /></Card>
      <Card name="Stepper, Checkbox, RadioGroup"><Group title="Booking"><Line label="Tickets"><Stepper aria-label="Quantity" min={0} /></Line><Line label="Guests"><Stepper glass aria-label="Guests" min={1} defaultValue={2} /></Line></Group><Group title="Options"><div className="d-checks"><Checkbox defaultChecked>Remember my seat</Checkbox><Checkbox indeterminate>Add some extras</Checkbox><Checkbox>Send me a reminder</Checkbox></div></Group><Group title="Delivery"><RadioGroup options={[{value: 'a', label: 'Standard, 3 to 5 days'}, {value: 'b', label: 'Express, tomorrow'}]} /></Group></Card>
      <Card name="TextField, SecureField, TextArea"><Group title="Account"><div className="d-fields"><TextField label="Email" placeholder="name@example.com" clearable /><SecureField label="Password" defaultValue="hunter22" /></div></Group><Group title="With an error"><TextField defaultValue="12a" error="Enter a number" aria-label="Amount" /></Group><Group title="Longer text"><TextArea aria-label="Notes" placeholder="Notes" rows={3} /></Group></Card>
      <Card name="SearchField, TokenField, ComboBox"><Group bare title="Glass"><SearchField onDictate={() => {}} onCancel={() => {}} /></Group><Group bare title="With scopes"><SearchField placeholder="Search Mail" scopes={['All Mailboxes', 'Current']} /></Group><Group title="Inside content"><SearchField glass={false} /></Group><Group title="Tokens"><TokenField defaultValue={['Ada', 'Noor']} label="To:" /></Group><Group title="Combo box"><ComboBox aria-label="City" placeholder="City" options={['Lisbon', 'Kyoto', 'Oslo', 'Montréal']} /></Group></Card>
      <Card name="Menu, PopUpButton, ContextMenu" wall={walls.trees}><Group bare title="Menu"><Menu items={FILE_MENU}><Button size="large">Menu</Button></Menu></Group><Group bare title="Pop-up button"><PopUpButton variant="glass" options={[{value: 'n', label: 'Newest'}, {value: 'o', label: 'Oldest'}, {value: 'a', label: 'Alphabetical'}]} /></Group><Group bare title="Context menu, hold or right-click"><ContextMenu items={FILE_MENU}><div className="d-photo" style={{background: ALBUMS[1].art}} /></ContextMenu></Group></Card>
      <Card name="Popover, Tooltip, EditMenu" wall={walls.cliff}><Group bare title="Edit menu"><EditMenu actions={['Cut', 'Copy', 'Paste', 'Look Up', 'Translate', 'Share'].map((label) => ({label}))} /></Group><Group bare title="Popover"><Popover label="Info" trigger={<Button size="large">Popover</Button>}><div style={{width: 220}}><Text as="p" textStyle="headline">Water Lilies</Text><Text as="p" textStyle="subheadline" color="secondary">Claude Monet, 1906. Oil on canvas, 89.9 × 94.1 cm.</Text></div></Popover></Group><Group bare title="Tooltip, on hover"><Tooltip content="A short hint" delay={200}><Button size="large" aria-label="Hint" icon={<L.CircleQuestionMark />} /></Tooltip></Group></Card>
      <Card name="Alerts, sheets, banners" wall={walls.cliff}><Group bare title="Alerts">{['Alert', 'Login', 'Permission'].map((n) => <Button key={n} size="large" onClick={() => setOpen(n)}>{n}</Button>)}</Group><Group bare title="System sheets">{['Passkey', 'Review'].map((n) => <Button key={n} size="large" onClick={() => setOpen(n)}>{n}</Button>)}</Group><Group bare title="Sheets and banners">{['Action sheet', 'Sheet', 'Banner'].map((n) => <Button key={n} size="large" onClick={(e) => { from.current = e.currentTarget; setOpen(n); }}>{n}</Button>)}</Group></Card>
      <Card name="Calendar"><Group title="Date"><Calendar defaultValue={new Date(2026, 8, 14)} /></Group></Card>
      <Card name="DatePicker, TimePicker"><Group title="Appointment"><Line label="Starts"><DatePicker defaultValue={new Date(2026, 8, 14, 9, 41)} /></Line></Group><Group title="Wheel"><TimePicker /></Group></Card>
      <Card name="ColorPicker, ColorWell"><Group title="Picker"><ColorPicker value={colour} onChange={setColour} /></Group><Group title="Well"><Line label="Accent colour"><ColorWell value={colour} onChange={setColour} /></Line></Group></Card>
      <Card name="List, ListRow, DisclosureGroup" wide><List style={{width: '100%', background: 'none', padding: 0}}><ListSection header="General" footer="Swipe the last row to reveal its actions."><ListRow icon={<Icons.wifi />} iconColor="var(--lg-blue)" title="Wi-Fi" value="Harbour" onSelect={() => {}} /><ListRow icon={<F.Bell />} iconColor="var(--lg-red)" title="Notifications" accessory={<Toggle defaultChecked aria-label="Notifications" />} /><DisclosureGroup title="Advanced"><ListRow title="Diagnostics" value="Off" /></DisclosureGroup><ListRow title="Noor" subtitle="See you at the pier" swipeActions={[{label: 'Flag', icon: <F.Flag />, color: 'var(--lg-orange)'}, {label: 'Delete', icon: <F.Trash />, destructive: true}]} /></ListSection></List></Card>
      <Card name="Progress and gauges"><Group title="Bars"><div className="d-stackup"><ProgressBar label="Uploading" value={0.45} detail="3 of 8" /><ProgressBar aria-label="Busy" /></div></Group><Group title="Spinners"><div className="d-row"><Spinner size="small" /><Spinner /><Spinner size="large" /></div></Group><Group title="Gauges"><div className="d-row"><CircularProgress value={0.7} size={60} stroke={7} /><Gauge value={62} label="AQI" /><LevelIndicator value={7} aria-label="Level" /></div></Group><Group title="Rating"><Line label="Your rating"><RatingIndicator defaultValue={3} /></Line></Group></Card>
      <Card name="PageView, PageControl" wall={walls.water}><PageView style={{width: '100%', height: 440}}>{ALBUMS.slice(2, 7).map((a) => <div key={a.title} className="d-page"><span style={{background: a.art}} /><b>{a.title}</b><small>{a.artist}</small></div>)}</PageView></Card>
      <Card name="Notification, LiveActivity" wall={walls.volcano}><LiquidGlassProvider scheme="dark" className="d-col d-fill"><Notification icon={icon('Weather', 38)} title="Weather" time="now" body="Clear skies until this evening." /><Notification icon={icon('Mail', 38)} title="Noor" time="9:32" body="Tickets are booked. See you at the pier!" stack={3} /><LiveActivity><div className="d-score"><span style={{background: '#1f6fd6'}}>TD</span><b>3</b><div><Text textStyle="footnote" color="secondary">2nd half</Text><Text textStyle="headline">71:04</Text></div><b>2</b><span style={{background: '#d6451f'}}>BY</span></div></LiveActivity></LiquidGlassProvider></Card>
      <Card name="AppIcon, Widget" wall={walls.boat} wide><Group bare title="Icons"><div className="d-appicons">{['Music', 'Weather'].map((n) => (['default', 'dark', 'clear', 'tinted'] as const).map((m) => icon(n, 64, m)))}</div></Group><Group bare title="Widgets"><Widget background="linear-gradient(#3f94ec, #7cc0f6)" className="d-weather" style={{color: '#fff'}}><Text textStyle="headline">Sausalito</Text><b>18°</b><Icons.sun size={20} color="#ffd60a" /><Text textStyle="footnote">Mostly sunny<br />H:21° L:12°</Text></Widget>
        <Widget mode="clear" className="d-battery-widget">{([[82, <F.DeviceMobile key="a" />], [64, <F.Headphones key="b" />], [18, <F.Watch key="c" />], [0, null]] as [number, ReactNode][]).map(([v, g]) => <span key={v}><CircularProgress value={v / 100} size={58} stroke={6} tint={!v ? 'transparent' : v < 20 ? 'var(--lg-red)' : 'var(--lg-green)'} /><i>{g}</i></span>)}</Widget>
        <Widget className="d-date-widget"><Text textStyle="footnote" emphasized style={{color: 'var(--lg-red)'}}>MONDAY</Text><b>14</b><p>Ferry to Sausalito<small>10:15 to 10:45</small></p></Widget><Widget background="#1c1c1e" className="d-clock-widget"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="#fff" />{Array.from({length: 12}, (_, i) => <path key={i} d="M50 6v7" stroke="#1c1c1e" strokeWidth={i % 3 ? 1.6 : 3} strokeLinecap="round" transform={`rotate(${i * 30} 50 50)`} />)}<path d="M50 50V26" stroke="#1c1c1e" strokeWidth="4.5" strokeLinecap="round" transform="rotate(290 50 50)" /><path d="M50 50V13" stroke="#1c1c1e" strokeWidth="3.5" strokeLinecap="round" transform="rotate(246 50 50)" /><path d="M50 58V12" stroke="#ff8d28" strokeWidth="1.2" strokeLinecap="round" transform="rotate(120 50 50)" /><circle cx="50" cy="50" r="2.5" fill="#ff8d28" /></svg></Widget></Group></Card>
      <Card name="FaceID, Avatar, Badge, Text"><Group title="People"><div className="d-row"><Avatar size={52} name="Ada Lovelace" /><Avatar size={52} name="Sam Kerr" color="#e0682f" /><Avatar size={52} name="Noor Bakri" color="#6a5fd8" /><Avatar size={52} name="Leo Marsh" color="#2f9d6a" /></div></Group><Group title="Badges"><div className="d-row"><Badge>12</Badge><Badge color="var(--lg-blue)">New</Badge><Badge color="var(--lg-green)">On</Badge></div></Group><Group title="Text styles"><div className="d-type"><Text textStyle="largeTitle" emphasized>Large Title</Text><Text textStyle="title2" emphasized>Title 2</Text><Text textStyle="headline">Headline</Text><Text textStyle="body">Body</Text><Text textStyle="footnote" color="secondary">Footnote</Text></div></Group><Group title="Face ID"><div className="d-row"><FaceID /></div></Group></Card>
      <Card name="Keyboard" wall={walls.cliff}><div className="d-col d-typing"><Glass className="d-typed">{typed ? <span>{typed}<i /></span> : <span data-empty=""><i />Message</span>}</Glass><Keyboard suggestions={['Hello', 'Liquid', 'Glass']} onKey={(k) => setTyped((t) => (k === 'Backspace' ? t.slice(0, -1) : k === 'Enter' ? '' : t + (k.length > 1 ? `${k} ` : k)))} /></div></Card>
      <Card name="EmptyState"><EmptyState icon={<L.Inbox size={52} strokeWidth={1.4} />} title="No Messages" message="New messages will appear here."><Button variant="tinted">Refresh</Button></EmptyState></Card>
      <Alert {...dlg('Alert')} title="Delete “Harbour”?" message="This photo will be removed from all your devices." actions={[{label: 'Cancel', role: 'cancel'}, {label: 'Delete', role: 'destructive'}]} />
      <Alert {...dlg('Login')} title="Sign In" message="Enter your account details." actions={[{label: 'Cancel', role: 'cancel'}, {label: 'Sign In'}]}><TextField placeholder="Email" aria-label="Email" /><SecureField placeholder="Password" aria-label="Password" /></Alert>
      <PermissionAlert {...dlg('Permission')} app="Ferry" permission="use your location" reason="Your location is used to show nearby piers." />
      <PasskeySheet {...dlg('Passkey')} site="example.com" account="ada@example.com" /><ReviewPrompt {...dlg('Review')} app="Ferry" icon={icon('Maps', 56)} />
      <ActionSheet {...dlg('Action sheet')} source={from} title="Edit draft" message="This draft hasn’t been saved." actions={[{label: 'Delete Draft', role: 'destructive'}, {label: 'Save Draft'}, {label: 'Cancel', role: 'cancel'}]} />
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

interface Asking {orb?: boolean; speak?: boolean; ask?: boolean; apps?: boolean | 'plain'; /** What the launcher handed to Siri. */ said?: string}
/** Stands in for a microphone: syllables of uneven loudness, then a pause. */
const voice = () => { const t = performance.now() / 1000, said = Math.max(0, 0.45 + Math.sin(t * 1.3)) ** 0.4; return said * (0.55 + 0.3 * Math.sin(t * 9.1) + 0.2 * Math.sin(t * 14.7)); };
/** Pretend files, actions and clippings for Search or Ask to look through. */
const place = (id: string, label: string, glyph: ReactNode, note: string, titles: string[]): SearchMode => ({id, label, icon: glyph, search: (q) => titles.filter((t) => t.toLowerCase().includes(q.toLowerCase())).map((t) => ({id: t, title: t, subtitle: note, icon: glyph}))});
const PLACES = [
  place('files', 'Files', <Icons.files />, 'Documents', ['Harbour Notes', 'Invoice 14', 'Packing List', 'Reading Group', 'Trip Budget']),
  place('actions', 'Actions', <Icons.actions />, 'Action', ['Create Event', 'Send Message', 'Set Timer', 'Start Playlist', 'Take Screenshot']),
  place('clipboard', 'Clipboard', <Icons.clipboard />, 'Copied', ['14 September, 9:41', 'Meet at the north gate', 'npm run build', 'Two lemons, one basil']),
];
/** The field and a pretend conversation. */
const LAUNCH = launcherApps((n) => icon(n, 62));
function Ask({open, onOpenChange, onDictate, onShowApps, search, said}: {open: boolean; onOpenChange: (o: boolean) => void; onDictate: () => void; onShowApps: () => void; search: (q: string) => SearchResult[]; said?: string}) {
  const [messages, setMessages] = useState<SiriMessage[]>([]), [busy, setBusy] = useState(false), timer = useRef(0);
  const close = (o: boolean) => { onOpenChange(o); if (!o) { clearTimeout(timer.current); setTimeout(() => { setMessages([]); setBusy(false); }, 280); } };
  const ask = (q: string) => {
    setMessages((m) => [...m, {from: 'user', content: q}]); setBusy(true);
    timer.current = window.setTimeout(() => { setBusy(false); setMessages((m) => [...m, {from: 'siri', content: <><p>This is where the answer to “{q}” would go.</p><p>The component brings the look and the motion. The assistant behind it is yours to connect.</p></>}]); }, 1500);
  };
  useEffect(() => { if (open && said) ask(said); }, [open, said]);
  return <SearchOrAsk open={open} onOpenChange={close} onAsk={ask} search={search} messages={messages} busy={busy} onDictate={onDictate} modes={[{id: 'apps', label: 'Applications', icon: <Icons.apps />, onSelect: onShowApps}, ...PLACES]} onAttach={() => {}} onExpand={() => {}} />;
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
    {id: 'music', title: 'Music', icon: <F.MusicNotes />, colour: 'var(--lg-pink)'}, {id: 'podcasts', title: 'Podcasts', icon: <F.MusicNotes />, colour: 'var(--lg-purple)'}, {id: 'browser', title: 'Browser', icon: <F.AppWindow />, colour: 'var(--lg-blue)'}, {id: 'lock-screen', title: 'Lock Screen', icon: <F.LockKey />, colour: 'var(--lg-indigo)'}, {id: 'ios-controls', title: 'Control Center', icon: <F.ToggleRight />, colour: 'var(--lg-gray)'}, {id: 'mac', title: 'Mac Desktop', icon: <F.Laptop />, colour: 'var(--lg-blue)'}, {id: 'control-center', title: 'Mac Control Center', icon: <F.Faders />, colour: 'var(--lg-gray)'}]},
  {title: 'Tarn OS', items: [
    {id: 'tarn', title: 'Desktop', icon: <svg viewBox="6 18 88 68" width="20" fill="#fff"><path d="M8 56 34 24c2-2.500 5-2.500 7 0l11 14 7-8c2-2.300 5-2.300 7 0l26 26zM8 62h84c-2 14-20 22-42 22S10 76 8 62z" /></svg>, colour: 'var(--lg-indigo)'}, {id: 'tarn-island', title: 'Dynamic Island', icon: <span style={{width: 18, height: 6, borderRadius: 3, background: '#fff'}} />, colour: '#1c1c1e'},
    {id: 'tarn-dock', title: 'App Dock', icon: <F.SquaresFour />, colour: 'var(--lg-purple)'}, {id: 'tarn-player', title: 'Floating Player', icon: <F.MusicNotes />, colour: 'var(--lg-pink)'}]},
  {title: 'Glass', items: [
    {id: 'siri', title: 'Siri', icon: <F.Sparkle />, colour: 'var(--lg-purple)', wall: walls.trees},
    {id: 'glass', title: 'Glass', icon: <F.Drop />, colour: 'var(--lg-blue)', card: 'Glass', wall: walls.boat}, {id: 'merging', title: 'Glass Container', icon: <F.CirclesThree />, colour: 'var(--lg-blue)', card: 'GlassContainer', wall: walls.water}]},
  {title: 'Controls', items: [
    {id: 'button', title: 'Button', icon: <F.Rectangle />, colour: 'var(--lg-blue)', card: 'Button', wall: walls.boat}, {id: 'plain-button', title: 'Standard Button', icon: <F.CursorClick />, colour: 'var(--lg-blue)', card: 'Standard buttons'},
    {id: 'switch', title: 'Switch', icon: <F.ToggleRight />, colour: 'var(--lg-green)', card: 'Toggle'}, {id: 'slider', title: 'Slider', icon: <F.Faders />, colour: 'var(--lg-blue)', card: 'Slider'},
    {id: 'segmented', title: 'Segmented Control', icon: <F.Columns />, colour: 'var(--lg-blue)', card: 'SegmentedControl'}, {id: 'stepper', title: 'Stepper & Checkbox', icon: <F.PlusMinus />, colour: 'var(--lg-blue)', card: 'Stepper, Checkbox, RadioGroup'},
    {id: 'fields', title: 'Text Field', icon: <F.Textbox />, colour: 'var(--lg-orange)', card: 'TextField, SecureField, TextArea'}, {id: 'search', title: 'Search & Tokens', icon: <Icons.search strokeWidth={3} />, colour: 'var(--lg-orange)', card: 'SearchField, TokenField, ComboBox'},
    {id: 'keyboard', title: 'Keyboard', icon: <F.Keyboard />, colour: 'var(--lg-orange)', card: 'Keyboard', wall: walls.cliff}]},
  {title: 'Bars & menus', items: [
    {id: 'tab-bar', title: 'Tab Bar', icon: <F.SquareSplitVertical />, colour: 'var(--lg-indigo)', card: 'TabBar', album: [2, '#b53416']}, {id: 'tab-layouts', title: 'Bar Layouts', icon: <F.Tabs />, colour: 'var(--lg-indigo)', card: 'TabBar layouts', wall: walls.boat}, {id: 'toolbar', title: 'Toolbar', icon: <F.AppWindow />, colour: 'var(--lg-indigo)', card: 'ButtonGroup and Toolbar', album: [7, '#6b37c4']},
    {id: 'menu', title: 'Menu', icon: <F.DotsThreeCircle />, colour: 'var(--lg-indigo)', card: 'Menu, PopUpButton, ContextMenu', wall: walls.trees}, {id: 'popover', title: 'Popover & Tooltip', icon: <F.ChatTeardrop />, colour: 'var(--lg-indigo)', card: 'Popover, Tooltip, EditMenu', wall: walls.water},
    {id: 'alert', title: 'Alert & Sheet', icon: <F.Warning />, colour: 'var(--lg-red)', card: 'Alerts, sheets, banners', wall: walls.cliff}]},
  {title: 'Pickers', items: [
    {id: 'calendar', title: 'Calendar', icon: <F.CalendarDots />, colour: 'var(--lg-red)', card: 'Calendar'}, {id: 'date', title: 'Date & Time', icon: <F.Clock />, colour: 'var(--lg-red)', card: 'DatePicker, TimePicker'}, {id: 'colour', title: 'Colour', icon: <F.Palette />, colour: 'var(--lg-pink)', card: 'ColorPicker, ColorWell'}]},
  {title: 'Content', items: [
    {id: 'list', title: 'List', icon: <F.ListBullets />, colour: 'var(--lg-green)', card: 'List, ListRow, DisclosureGroup'}, {id: 'progress', title: 'Progress & Gauge', icon: <F.Gauge />, colour: 'var(--lg-green)', card: 'Progress and gauges'},
    {id: 'pages', title: 'Page View', icon: <F.Slideshow />, colour: 'var(--lg-green)', card: 'PageView, PageControl', wall: walls.water}, {id: 'notification', title: 'Notification', icon: <F.Bell />, colour: 'var(--lg-red)', card: 'Notification, LiveActivity', wall: walls.volcano},
    {id: 'widget', title: 'App Icon & Widget', icon: <F.SquaresFour />, colour: 'var(--lg-green)', card: 'AppIcon, Widget', wall: walls.trees}, {id: 'avatar', title: 'Avatar & Text', icon: <F.UserCircle />, colour: 'var(--lg-green)', card: 'FaceID, Avatar, Badge, Text'}, {id: 'empty', title: 'Empty State', icon: <F.Tray />, colour: 'var(--lg-green)', card: 'EmptyState'}]},
];
const ENTRIES = GALLERY.flatMap((g) => g.items);

function Page({entry, scheme, onBack, siri, setSiri}: {entry: Entry; scheme: Scheme; onBack?: () => void; siri: Asking; setSiri: (s: Asking) => void}) {
  const back = onBack && <Button size="large" className="d-back" aria-label="Back" icon={<Icons.chevronLeft size={21} strokeWidth={2.3} style={{marginLeft: -2}} />} onClick={onBack} />;
  const behind = entry.album && <><Album index={entry.album[0] % ALBUMS.length} colour={entry.album[1]} /><div className="d-fade" style={{background: `linear-gradient(${entry.album[1]} 45%, ${entry.album[1]}00)`}} /></>;
  if (entry.id === 'siri') return (
    <div className="d-screen" data-wall="" style={{background: entry.wall}}>
      <div className="d-stage"><Glass radius={26} className="d-siri">
        <p>Siri drops in from the top edge. “Speak” plays a made-up voice.</p>
        <div><Button size="large" variant="prominent" onClick={() => setSiri(!siri.orb ? {orb: true} : {})}>{siri.orb ? 'Send Away' : 'Siri'}</Button><Button size="large" variant="bordered" onClick={() => setSiri({orb: true, speak: true})}>Speak</Button></div>
        <div><Button size="large" variant="bordered" onClick={() => setSiri({ask: true})}>Search or Ask</Button><Button size="large" variant="bordered" onClick={() => setSiri({apps: true})}>Apps</Button></div>
        <div><Button size="large" variant="bordered" onClick={() => setSiri({apps: 'plain'})}>Apps, Siri Off</Button></div>
      </Glass></div>
      <header className="d-bar">{back}<h2>Siri</h2></header>
    </div>
  );
  if (entry.id.startsWith('tarn')) return <Tarn key={entry.id} scene={entry.id as Scene} apps={LAUNCH}>{onBack && <button type="button" className="t-exit" aria-label="Back" onClick={onBack}><Icons.chevronLeft strokeWidth={2.6} /></button>}</Tarn>;
  if (entry.id === 'podcasts') return <Full.Provider value><PodcastPhone scheme={scheme} />{back}</Full.Provider>;
  if (entry.id === 'browser') return <Full.Provider value><BrowserPhone scheme={scheme} />{back}</Full.Provider>;
  if (entry.id === 'music') return <Full.Provider value><MusicPhone scheme={scheme} />{back}</Full.Provider>;
  if (entry.id === 'lock-screen' || entry.id === 'ios-controls') return <Full.Provider value><LockPhone key={entry.id} scheme="dark" controls={entry.id !== 'lock-screen'} />{back}</Full.Provider>;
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
  useEffect(() => { if (!moving) return; const t = setTimeout(() => { setMoving(false); setLeaving(undefined); }, 340); return () => clearTimeout(t); }, [moving, entry]);
  const go = (e?: Entry) => { if (!wide) { setLeaving(e ? undefined : entry); setMoving(true); } at.current = list.current?.scrollTop ?? at.current; setEntry(e); try { history.replaceState(null, '', e ? `#${e.id}` : '#'); } catch { /* the address is only a convenience */ } };
  const shown = entry ?? (wide ? ENTRIES[4] : undefined), alone = !!entry?.id.startsWith('tarn'); // Tarn takes the whole window.
  useEffect(() => { if (list.current && !wide) list.current.scrollTop = at.current; }, [entry]);
  return (
    <LiquidGlassProvider scheme={scheme} level={level} contained className="d-app">
      {((wide && !alone) || !shown || (moving && !wide)) && (
        <div className="d-list" ref={list} data-moving={moving ? (entry ? 'out' : 'in') : undefined} inert={moving && !!entry}>
          <h1>Liquid Glass</h1>
          <List style={{background: 'none'}}>
            <ListSection header="Appearance" footer={supportsRefraction() ? undefined : 'WebGL 2 is off in this browser, so the glass is a plain tint.'}>
              <div className="d-setting"><SegmentedControl options={[{value: 'light', label: 'Light'}, {value: 'dark', label: 'Dark'}]} value={scheme} onChange={setScheme} /></div>
              <div className="d-setting"><Slider aria-label="Liquid Glass" min={0} max={1} step={0.01} value={level} onChange={setLevel} minLabel="Clear" maxLabel="Tinted" /></div>
            </ListSection>
            {GALLERY.map((g) => <ListSection key={g.title} header={g.title}>{g.items.map((e) => <ListRow key={e.id} data-current={(wide && e === shown) || undefined} icon={e.icon} iconColor={e.colour} title={e.title} onSelect={() => go(e)} />)}</ListSection>)}
          </List>
          <p className="d-credit">Paintings from the Art Institute of Chicago, public domain</p>
        </div>
      )}
      {(shown ?? leaving) && <main key={(shown ?? leaving)!.id} className="d-detail" data-push={!wide && moving ? (shown ? 'in' : 'out') : undefined}><Page entry={(shown ?? leaving)!} scheme={scheme} siri={siri} setSiri={setSiri} onBack={wide && !alone ? undefined : () => go()} /></main>}
      <Siri open={!!siri.orb} onOpenChange={(o) => setSiri({orb: o})} level={siri.speak ? voice : 0} />
      <Ask open={!!siri.ask} onOpenChange={(o) => setSiri({ask: o})} onDictate={() => setSiri({orb: true, speak: true})} said={siri.said} onShowApps={() => setSiri({apps: true})} search={(q) => ENTRIES.filter((e) => q.toLowerCase().split(/\W+/).some((w) => w.length > 1 && e.title.toLowerCase().split(' ').some((t) => t.startsWith(w)))).sort((x, y) => Number(y.title.toLowerCase().startsWith(q.toLowerCase())) - Number(x.title.toLowerCase().startsWith(q.toLowerCase()))).map((e) => ({id: e.id, title: e.title, subtitle: 'Screen', icon: <span className="d-found" style={{background: e.colour}}>{e.icon}</span>, onSelect: () => go(e)}))} />
      <AppLauncher siri={siri.apps !== 'plain'} open={!!siri.apps} onOpenChange={(o) => setSiri(o ? {apps: true} : {})} apps={LAUNCH} recent={RECENT} categories={CATEGORIES} onBack={() => setSiri({ask: true})} onAsk={(said) => setSiri({ask: true, said})} />
    </LiquidGlassProvider>
  );
}
createRoot(document.getElementById('root')!).render(location.search.includes('everything') ? <Everything /> : <App />);
