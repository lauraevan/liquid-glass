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
  emoji: make(<><circle cx="12" cy="12" r="9" /><path d="M8 14.500c2 2.7 6 2.7 8 0M9 9v.8M15 9v.8" /></>),
  shift: make(<path d="M12 4 4 12.500h4V19h8v-6.500h4z" />),
  shiftFill: make(<path d="M12 3 3 12.800a.8.8 0 0 0 .6 1.300H7.500V19a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1v-4.900h3.900a.8.8 0 0 0 .6-1.300z" />, true),
  backspace: make(<path d="M8.5 5H19a2.5 2.5 0 0 1 2.5 2.500v9A2.5 2.5 0 0 1 19 19H8.500L2.5 12zM11 9.500l5 5M16 9.500l-5 5" />),
  return: make(<path d="M20 5.500v5a3 3 0 0 1-3 3H5m4.5-4.500L5 13.5 9.5 18" />),
  faceId: make(<><path d="M3 8V6a3 3 0 0 1 3-3h2M16 3h2a3 3 0 0 1 3 3v2M21 16v2a3 3 0 0 1-3 3h-2M8 21H6a3 3 0 0 1-3-3v-2M8 8.500V10M16 8.500V10M12 8.500v4.500h-1M8.5 16c2 1.7 5 1.7 7 0" /></>),
  speaker: make(<path d="M11 4.200v15.600a.8.8 0 0 1-1.3.6L5.5 16.500H3a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h2.500l4.2-3.900a.8.8 0 0 1 1.3.6zM14.5 9.200a1 1 0 0 1 1.5-1.3 6 6 0 0 1 0 8.2 1 1 0 0 1-1.5-1.3 4.1 4.1 0 0 0 0-5.600zM17.6 6.300a1 1 0 0 1 1.5-1.3 10.3 10.3 0 0 1 0 14 1 1 0 0 1-1.5-1.3 8.4 8.4 0 0 0 0-11.400z" />, true),
  folder: make(<path d="M2 6.500A2.5 2.5 0 0 1 4.5 4H9l2.2 2.200h8.300A2.5 2.5 0 0 1 22 8.700v8.800a2.5 2.5 0 0 1-2.5 2.500h-15A2.5 2.5 0 0 1 2 17.500z" />, true),
};
