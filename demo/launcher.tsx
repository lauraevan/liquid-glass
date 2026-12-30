import type {ReactNode} from 'react';
import {BooksIcon, CalculatorIcon, CameraIcon, ChartLineUpIcon, ChatCircleIcon, CompassIcon, FilmSlateIcon, GameControllerIcon, HeartIcon, HouseIcon, IdentificationCardIcon, LightningIcon, MicrophoneIcon, NewspaperIcon, PaintBrushIcon, PhoneIcon, RocketLaunchIcon, StickerIcon, TranslateIcon, VideoCameraIcon, WalletIcon, type Icon} from '@phosphor-icons/react';
import {AppIcon, type LauncherApp} from '../src';

const P = 'Productivity & Finance', U = 'Utilities', C = 'Creativity', S = 'Social', E = 'Entertainment', I = 'Information & Reading', O = 'Other';
const white = 'linear-gradient(#fff, #eeeef2)', black = 'linear-gradient(#3a3a3e, #161618)';
const glyph = (G: Icon, color = '#fff') => <G size="1.08em" weight="fill" color={color} />;
const svg = (children: ReactNode) => <svg viewBox="0 0 100 100" style={{width: '1.786em', height: '1.786em'}} aria-hidden>{children}</svg>;
const day = svg(<><text x="50" y="29" textAnchor="middle" fontSize="19" fontWeight="600" fill="#ff383c">Mon</text><text x="50" y="80" textAnchor="middle" fontSize="54" fontWeight="400" letterSpacing="-2" fill="#1c1c1e">14</text></>);
const todo = svg(['#0088ff', '#ff383c', '#ff8d28'].map((c, i) => <g key={c}><circle cx="25" cy={27 + i * 23} r="6.5" fill={c} /><path d={`M42 ${27 + i * 23}h40`} stroke="#c4c4ca" strokeWidth="4" strokeLinecap="round" /></g>));
const clock = svg(<><circle cx="50" cy="50" r="39" fill="#fff" />{Array.from({length: 12}, (_, i) => <path key={i} d="M50 15v7" stroke="#1c1c1e" strokeWidth="3" strokeLinecap="round" transform={`rotate(${i * 30} 50 50)`} />)}<path d="M50 50 33.500 40M50 50l22-13" stroke="#1c1c1e" strokeWidth="4.500" strokeLinecap="round" /><path d="M50 57V74" stroke="#ff8d28" strokeWidth="2.200" strokeLinecap="round" transform="rotate(8 50 50)" /><circle cx="50" cy="50" r="3.600" fill="#ff8d28" /></>);
const prompt = svg(<path d="m20 27 14 11-14 11M41 52h20" fill="none" stroke="#fff" strokeWidth="5.500" strokeLinecap="round" strokeLinejoin="round" />);
const bars = svg([[22, 46], [43, 30], [64, 56]].map(([x, h]) => <rect key={x} x={x} y={80 - h} width="14" height={h} rx="4" fill="#fff" />));

/** name, category, background, glyph. The eight with artwork of their own come from the caller. */
const MORE: [string, string, string, ReactNode][] = [
  ['Books', I, 'linear-gradient(#ffab3d, #ff7a00)', glyph(BooksIcon)], ['Browser', I, 'linear-gradient(#47c8ff, #0a6cff)', glyph(CompassIcon)], ['Calculator', U, black, glyph(CalculatorIcon, '#ff9f0a')], ['Calendar', P, white, day],
  ['Camera', C, 'linear-gradient(#e9e9ed, #c9c9cf)', glyph(CameraIcon, '#2c2c2e')], ['Clock', U, black, clock], ['Contacts', S, 'linear-gradient(#d9cdb8, #b3a48b)', glyph(IdentificationCardIcon)], ['Games', E, 'linear-gradient(#ff6d5e, #f0303f)', glyph(GameControllerIcon)],
  ['Home', U, white, glyph(HouseIcon, '#ff8d28')], ['Trips', O, 'linear-gradient(#ff7b54, #e1341e)', glyph(RocketLaunchIcon)], ['Messages', S, 'linear-gradient(#6fe67c, #1fc143)', glyph(ChatCircleIcon)], ['Movies', E, black, glyph(FilmSlateIcon)],
  ['News', I, 'linear-gradient(#ff5d75, #f5163b)', glyph(NewspaperIcon)], ['Paint', C, 'linear-gradient(#b98cff, #7a3cf0)', glyph(PaintBrushIcon)], ['Reminders', P, white, todo], ['Sheets', P, 'linear-gradient(#46d36b, #119a3c)', bars],
  ['Shortcuts', U, 'linear-gradient(#5b4be0, #e0407f)', glyph(LightningIcon)], ['Stickers', S, 'linear-gradient(#ffd23d, #ffab00)', glyph(StickerIcon)], ['Stocks', P, black, glyph(ChartLineUpIcon, '#34c759')], ['Terminal', U, black, prompt],
  ['Translate', I, 'linear-gradient(#3fc6d8, #0b7f9d)', glyph(TranslateIcon)], ['Video Calls', S, 'linear-gradient(#6fe67c, #1fc143)', glyph(VideoCameraIcon)], ['Voice Memos', C, black, glyph(MicrophoneIcon, '#ff383c')],
];
const PHONE: typeof MORE = [['Health', O, white, glyph(HeartIcon, '#ff2d55')], ['Phone', S, 'linear-gradient(#6fe67c, #1fc143)', glyph(PhoneIcon)], ['Wallet', P, black, glyph(WalletIcon)]];
const OWN: Record<string, string> = {Mail: P, Files: U, Photos: C, Music: E, Maps: I, Notes: P, Weather: I, Settings: U};
const app = (phone: boolean) => ([name, category, background, g]: typeof MORE[number]): LauncherApp => ({id: name, name, category, phone, icon: <AppIcon name={name} background={background} glyph={g} size={62} />});

export const CATEGORIES = [P, U, S, E, C, I, O];
export const RECENT = ['Mail', 'Notes', 'Browser', 'Calendar', 'Music', 'Messages', 'Settings'];
export const launcherApps = (own: (name: string) => ReactNode): LauncherApp[] => [...Object.keys(OWN).map((name) => ({id: name, name, category: OWN[name], icon: own(name)})), ...MORE.map(app(false)), ...PHONE.map(app(true))];
/** The Dock's icon for the launcher. */
export const AppsIcon = ({size}: {size?: number}) => <AppIcon name="Apps" background={white} size={size} glyph={svg(['#ff383c', '#ff8d28', '#ffcc00', '#34c759', '#00c8b3', '#0088ff', '#6155f5', '#cb30e0', '#8e8e93'].map((c, i) => <rect key={c} x={19 + (i % 3) * 22} y={19 + Math.floor(i / 3) * 22} width="18" height="18" rx="5" fill={c} />))} />;
