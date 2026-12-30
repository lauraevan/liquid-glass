import type {ReactNode, SVGProps} from 'react';

export interface IconProps extends SVGProps<SVGSVGElement> {size?: number | string}
const make = (body: ReactNode, fill = false) => function Icon({size = '1em', ...p}: IconProps) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" width={size} height={size} fill={fill ? 'currentColor' : 'none'} stroke={fill ? 'none' : 'currentColor'}
      strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round" {...p}>{body}</svg>
  );
};

/** Original glyphs used by the components themselves. SF Symbols may not be redistributed, so pass your own icons for content. */
export const Icons = {
  chevronRight: make(<path d="m9 5 7 7-7 7" />),
  chevronLeft: make(<path d="m15 4.5-7.5 7.5 7.5 7.5" />),
  chevronDown: make(<path d="m5 9 7 7 7-7" />),
  chevronUpDown: make(<path d="m7.5 9.5 4.5-4.5 4.5 4.5M7.5 14.5l4.5 4.5 4.5-4.5" />),
  check: make(<path d="m5 13 4.5 5L19 6" />),
  close: make(<path d="m6 6 12 12M18 6 6 18" />),
  plus: make(<path d="M12 4.5v15M4.5 12h15" />),
  minus: make(<path d="M4.5 12h15" />),
  more: make(<><circle cx="5" cy="12" r="1.9" /><circle cx="12" cy="12" r="1.9" /><circle cx="19" cy="12" r="1.9" /></>, true),
  search: make(<><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></>),
  arrowUp: make(<path d="M12 19.5V5M5.5 11.5 12 5l6.5 6.5" />),
  /** Siri's own mark: a wave inside a circle. */
  siri: make(<><circle cx="12" cy="12" r="9.2" strokeWidth="1.8" /><path d="M3.2 12.6c4.2-.2 5.4-2.7 8.6-2.7 3.4 0 4.4 2.7 9 2.7-3.8 1.9-5.7 2.4-8.6 2.1-3.2-.4-4.6-2-9-2.1Z" fill="currentColor" stroke="none" /></>),
  expand: make(<path d="M14 5h5v5M19 5l-6.2 6.2M10 19H5v-5M5 19l6.2-6.2" />),
  mic: make(<><rect x="9" y="2.5" width="6" height="11.5" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5" /></>),
  star: make(<path d="m12 2.6 2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.6l-5.9 3.2 1.2-6.6L2.5 9.6l6.6-.9z" />, true),
  sidebar: make(<><rect x="3" y="4.5" width="18" height="15" rx="3.5" /><path d="M9.5 4.5v15" /></>),
  eye: make(<><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="3" /></>),
  eyeOff: make(<><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="3" /><path d="m4 3.5 16 17" /></>),
  globe: make(<><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c5 5.5 5 12.5 0 18M12 3c-5 5.5-5 12.5 0 18" /></>),
  emoji: make(<><circle cx="12" cy="12" r="9" /><path d="M8 14.5c2 2.7 6 2.7 8 0M9 9v.8M15 9v.8" /></>),
  shift: make(<path d="M12 4 4 12.5h4V19h8v-6.5h4z" />),
  shiftFill: make(<path d="M12 3 3 12.8a.8.8 0 0 0 .6 1.3H7.5V19a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1v-4.9h3.9a.8.8 0 0 0 .6-1.3z" />, true),
  backspace: make(<path d="M8.5 5H19a2.5 2.5 0 0 1 2.5 2.5v9A2.5 2.5 0 0 1 19 19H8.5L2.5 12zM11 9.5l5 5M16 9.5l-5 5" />),
  return: make(<path d="M20 5.5v5a3 3 0 0 1-3 3H5m4.5-4.5L5 13.5 9.5 18" />),
  faceId: make(<><path d="M3 8V6a3 3 0 0 1 3-3h2M16 3h2a3 3 0 0 1 3 3v2M21 16v2a3 3 0 0 1-3 3h-2M8 21H6a3 3 0 0 1-3-3v-2M8 8.5V10M16 8.5V10M12 8.5v4.5h-1M8.5 16c2 1.7 5 1.7 7 0" /></>),
  speaker: make(<path d="M11 4.2v15.6a.8.8 0 0 1-1.3.6L5.5 16.5H3a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h2.5l4.2-3.9a.8.8 0 0 1 1.3.6zM14.5 9.2a1 1 0 0 1 1.5-1.3 6 6 0 0 1 0 8.2 1 1 0 0 1-1.5-1.3 4.1 4.1 0 0 0 0-5.6zM17.6 6.3a1 1 0 0 1 1.5-1.3 10.3 10.3 0 0 1 0 14 1 1 0 0 1-1.5-1.3 8.4 8.4 0 0 0 0-11.4z" />, true),
  folder: make(<path d="M2 6.5A2.5 2.5 0 0 1 4.5 4H9l2.2 2.2h8.3A2.5 2.5 0 0 1 22 8.7v8.8a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 17.5z" />, true),
  wifi: make(<><path d="M2.14 9.74a14.6 14.6 0 0 1 19.72 0" strokeWidth={3.4} /><path d="M6.2 14.44a8.4 8.4 0 0 1 11.6 0" strokeWidth={3.2} /><path d="M12 19.9 8.9 16.6a4.5 4.5 0 0 1 6.2 0z" fill="currentColor" strokeWidth={1.2} /></>),
  bluetooth: make(<path d="m6.7 7.3 10.5 9.3-5.2 4.6V2.8l5.2 4.6-10.5 9.3" strokeWidth={2.1} />),
  airdrop: make(<g strokeWidth={1.9}><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" /><path d="M9.7 15.1a3.9 3.9 0 1 1 4.6 0M8 17.4a6.75 6.75 0 1 1 8 0M6.9 20.3a9.7 9.7 0 1 1 10.2 0" /></g>),
  focus: make(<path d="M21.6 15a10.2 10.2 0 1 1-12.4-12.9.7.7 0 0 1 .9.9 8.6 8.6 0 0 0 10.7 11.1.6.6 0 0 1 .8.9" />, true),
  stage: make(<><path d="M.6 4.1h4.2v4H.6zM.6 10h4.2v4H.6zM.6 15.9h4.2v4H.6z" fill="currentColor" stroke="none" /><rect x="8" y="5.5" width="14.6" height="13" rx="1.8" opacity=".6" strokeWidth={2} /></>),
  mirror: make(<g strokeWidth={2}><path d="M5.9 15.4H4.1a2.2 2.2 0 0 1-2.2-2.2V6.1a2.2 2.2 0 0 1 2.2-2.2h11.4a2.2 2.2 0 0 1 2.2 2.2v1.2" /><rect x="6.8" y="8.3" width="15.3" height="11.8" rx="2.2" /></g>),
  appearance: make(<><circle cx="12" cy="12" r="8.1" strokeWidth={2} /><path d="M12 3.5a8.5 8.5 0 0 1 0 17v-4.9a3.6 3.6 0 0 0 0-7.2z" fill="currentColor" stroke="none" /><path d="M12 8.4a3.6 3.6 0 0 0 0 7.2z" fill="currentColor" stroke="none" /></>),
  dock: make(<><rect x="2.8" y="4.7" width="18.4" height="14.6" rx="2.6" opacity=".62" strokeWidth={2} /><path d="M3.8 8.2h16.4" opacity=".62" strokeWidth={1.5} strokeLinecap="butt" /><rect x="5.8" y="14" width="12.4" height="3" rx=".7" fill="currentColor" stroke="none" /></>),
  sun: make(<><circle cx="12" cy="12" r="5" fill="currentColor" stroke="none" /><path d="M12 1.7v2.3M12 20v2.3M1.7 12H4M20 12h2.3M4.7 4.7l1.6 1.6M17.7 17.7l1.6 1.6M4.7 19.3l1.6-1.6M17.7 6.3l1.6-1.6" strokeWidth={1.8} /></>),
  sunDim: make(<><circle cx="12" cy="12" r="6" fill="currentColor" stroke="none" /><path d="M12 1.4v0M12 22.6v0M1.4 12h0M22.6 12h0M4.5 4.5h0M19.5 19.5h0M4.5 19.5h0M19.5 4.5h0" strokeWidth={2} /></>),
  nightShift: make(<><path d="M12 1.9v2M12 20.1v2M1.9 12h2M20.1 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" strokeWidth={1.8} /><path d="M16.8 13.3A5.3 5.3 0 1 1 10.6 7a4.4 4.4 0 0 0 6.2 6.3" fill="currentColor" stroke="none" /></>),
  speakerLow: make(<path d="M9.2 7.9H6.4a1.2 1.2 0 0 0-1.2 1.2v5.8c0 .7.5 1.2 1.2 1.2h2.8l5 4.7a1 1 0 0 0 1.7-.7V3.9a1 1 0 0 0-1.7-.7z" />, true),
  speakerHigh: make(<><path d="M3.9 8.3H1.6A1 1 0 0 0 .6 9.3v5.4a1 1 0 0 0 1 1h2.3l4.3 4a.9.9 0 0 0 1.5-.6V4.9a.9.9 0 0 0-1.5-.6z" fill="currentColor" stroke="none" /><path d="M13 9.7a4.2 4.2 0 0 1 0 4.6M16.5 7.2a8.6 8.6 0 0 1 0 9.6M20 5a13 13 0 0 1 0 14" strokeWidth={1.7} /></>),
  airplay: make(<g strokeWidth={1.7}><path d="M12 14.3 17.3 21H6.7z" fill="currentColor" strokeWidth={1} /><path d="M9.3 14.3a3.4 3.4 0 1 1 5.4 0M7.2 16.7a6.6 6.6 0 1 1 9.6 0M5.2 19a9.8 9.8 0 1 1 13.6 0" /></g>),
  play: make(<path d="M6 4.3v15.4c0 .9 1 1.5 1.8 1l13-7.7a1.2 1.2 0 0 0 0-2L7.8 3.3A1.2 1.2 0 0 0 6 4.3" />, true),
  pause: make(<path d="M6.5 3.5h2.8c.6 0 1 .4 1 1v15c0 .6-.4 1-1 1H6.5c-.6 0-1-.4-1-1v-15c0-.6.4-1 1-1m8.2 0h2.8c.6 0 1 .4 1 1v15c0 .6-.4 1-1 1h-2.8c-.6 0-1-.4-1-1v-15c0-.6.4-1 1-1" />, true),
  back: make(<path d="M11.7 7.3v9.4c0 .7-.7 1.1-1.3.7L2.3 12.7a.8.8 0 0 1 0-1.4l8.1-4.7c.6-.4 1.3 0 1.3.7m10.3 0v9.4c0 .7-.7 1.1-1.3.7l-8.1-4.7a.8.8 0 0 1 0-1.4l8.1-4.7c.6-.4 1.3 0 1.3.7" />, true),
  forward: make(<path d="M12.3 7.3v9.4c0 .7.7 1.1 1.3.7l8.1-4.7a.8.8 0 0 0 0-1.4l-8.1-4.7c-.6-.4-1.3 0-1.3.7M2 7.3v9.4c0 .7.7 1.1 1.3.7l8.1-4.7a.8.8 0 0 0 0-1.4L3.3 6.6C2.7 6.2 2 6.6 2 7.3" />, true),
  controls: make(<><rect x="1.2" y="2.5" width="21.6" height="8.5" rx="4.25" strokeWidth={1.9} /><rect x="3.7" y="4.9" width="8.2" height="3.7" rx="1.85" fill="currentColor" stroke="none" /><path fillRule="evenodd" d="M5.4 12.1h13.2a5.1 5.1 0 1 1 0 10.2H5.4a5.1 5.1 0 1 1 0-10.2m13 2.1h-3.8a3 3 0 1 0 0 6h3.8a3 3 0 1 0 0-6" fill="currentColor" stroke="none" /></>),
  timer: make(<g strokeWidth={1.9}><path d="M12 3.2a8.8 8.8 0 1 1-6.9 3.3" /><path d="m12 12-4-4.4" strokeWidth={2.6} /></g>),
  calculator: make(<path fillRule="evenodd" d="M7.5 2.5h9A2.5 2.5 0 0 1 19 5v14a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 19V5a2.5 2.5 0 0 1 2.5-2.5m.3 2.7v3.4h8.4V5.2zm0 5.8v2h2v-2zm3.2 0v2h2v-2zm3.2 0v2h2v-2zm-6.4 3.1v2h2v-2zm3.2 0v2h2v-2zm3.2 0v2h2v-2zM7.8 17.2v2h2v-2zm3.2 0v2h2v-2zm3.2 0v2h2v-2z" />, true),
  screenshot: make(<><path d="M3 7.5V5.2A2.2 2.2 0 0 1 5.2 3h2.3M16.5 3h2.3A2.2 2.2 0 0 1 21 5.2v2.3M21 16.5v2.3a2.2 2.2 0 0 1-2.2 2.2h-2.3M7.5 21H5.2A2.2 2.2 0 0 1 3 18.8v-2.3" strokeWidth={1.8} opacity=".6" /><path fillRule="evenodd" d="M10 8h4l.8 1.3h1.4c.8 0 1.3.5 1.3 1.3v4.1c0 .8-.5 1.3-1.3 1.3H7.8c-.8 0-1.3-.5-1.3-1.3v-4.1c0-.8.5-1.3 1.3-1.3h1.4zm2 2.5a2.1 2.1 0 1 0 0 4.2 2.1 2.1 0 0 0 0-4.2" fill="currentColor" stroke="none" /></>),
  lock: make(<path fillRule="evenodd" d="M12 2.3a4.8 4.8 0 0 1 4.8 4.8v2.7h.4A2.3 2.3 0 0 1 19.5 12v7a2.3 2.3 0 0 1-2.3 2.3H6.8A2.3 2.3 0 0 1 4.5 19v-7a2.3 2.3 0 0 1 2.3-2.2h.4V7.1A4.8 4.8 0 0 1 12 2.3m0 2a2.8 2.8 0 0 0-2.8 2.8v2.7h5.6V7.1A2.8 2.8 0 0 0 12 4.3" />, true),
  note: make(<><rect x="3" y="4" width="18" height="16" rx="3" strokeWidth={1.9} /><path d="M3.5 8.3h17" strokeWidth={1.7} /><path d="m7 15.6 2.6-3 1.9 3 2.3-3 1.6 3H17" strokeWidth={1.5} /></>),
  keyboardLight: make(<><path d="M12 5.5v2.5M5.3 8l1.6 1.7M18.7 8l-1.6 1.7" strokeWidth={1.9} /><path d="M3 17.5h18" strokeWidth={2.6} /><path d="M8.3 14a4 4 0 0 1 7.4 0" strokeWidth={1.9} /></>),
  waveform: make(<path d="M2.6 10.5v3M6.3 7.5v9M10 4v16M13.8 7v10M17.5 5.5v13M21.3 10.5v3" strokeWidth={1.9} />),
  gridDots: make(<path d="M7 3.3a3.7 3.7 0 1 1 0 7.4 3.7 3.7 0 0 1 0-7.4m10 0a3.7 3.7 0 1 1 0 7.4 3.7 3.7 0 0 1 0-7.4m-10 10a3.7 3.7 0 1 1 0 7.4 3.7 3.7 0 0 1 0-7.4m10 0a3.7 3.7 0 1 1 0 7.4 3.7 3.7 0 0 1 0-7.4" />, true),
  headphones: make(<><path d="M4 15v-3a8 8 0 0 1 16 0v3" strokeWidth={1.9} /><path d="M4.5 13.5h1.7c.7 0 1.3.6 1.3 1.3v4c0 .7-.6 1.3-1.3 1.3h-.7A2.5 2.5 0 0 1 3 17.6V15a1.5 1.5 0 0 1 1.5-1.5m15 0A1.5 1.5 0 0 1 21 15v2.6a2.5 2.5 0 0 1-2.5 2.5h-.7c-.7 0-1.3-.6-1.3-1.3v-4c0-.7.6-1.3 1.3-1.3z" fill="currentColor" stroke="none" /></>),
  laptop: make(<><rect x="4.2" y="5" width="15.6" height="10.6" rx="1.8" strokeWidth={1.9} /><path d="M1.8 18.8h20.4" strokeWidth={2.2} /></>),
  camera: make(<path d="M4 6.5h8.5A2.5 2.5 0 0 1 15 9v6a2.5 2.5 0 0 1-2.5 2.5H4A2.5 2.5 0 0 1 1.5 15V9A2.5 2.5 0 0 1 4 6.5m12.5 4.3 4.2-3a1 1 0 0 1 1.6.8v6.8a1 1 0 0 1-1.6.8l-4.2-3z" />, true),
  battery: make(<><rect x=".6" y="6" width="20.2" height="12" rx="3.8" fill="currentColor" stroke="none" /><path d="M22 9.9a2.6 2.6 0 0 1 0 4.200z" fill="currentColor" stroke="none" opacity=".55" /></>),
  /** Siri as it sits in the macOS menu bar. */
  siriMenu: make(<g strokeWidth={2}><circle cx="12" cy="12" r="9.6" /><path d="M2.8 13.3c2.6-2.4 5.7-2.3 9-.7 3.2 1.5 6.1 2 9.6.9" /></g>),
};
