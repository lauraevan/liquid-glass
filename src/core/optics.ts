/** How the glass remaps what is behind it: `out = gain * luma + lift + gain * saturation * chroma`, in 0 to 255. */
export interface GlassTone {gain: number; lift: number; saturation: number}
export interface GlassOptics {
  /** Strength of the bend at the rim. The edge is a round bevel, which pulls the backdrop inwards and mirrors it, further the taller the glass. 1 is what iOS does. A lens takes px. */
  refraction: number;
  /** Width of that bevel in px. For a lens, the px over which its displacement falls to 1/e. */
  falloff: number;
  /** Most of the way to the middle line that this bevel may take on small glass, 0 to 1. */
  share: number;
  /** Strength of the light caught by the rim. 1 is what iOS does. */
  rim: number;
  /** Strength of the drop shadow, and of the dark hairline along the top and bottom. */
  shadow: number;
  /** Chromatic separation, 0 to 1. */
  dispersion: number;
  /** Standard deviation in px of the blur on the direct image. */
  frost: number;
  /** Share of light that arrives fully scattered, 0 to 1. */
  diffusion: number;
  /** In dark mode, how far scattered light adds to the image instead of replacing part of it, while greys level off early. 0 to 1. The default look does this fully. */
  vivid: number;
  /** Uniform magnification of the backdrop. */
  magnify: number;
  /** 1 for the lens of a pressed control: it squeezes its surroundings in around the edge, and is shaded inside and below. */
  lens: number;
  light: GlassTone;
  dark: GlassTone;
  /** Coverage of the surface colour (`--lg-tint-rgb`) on top, 0 to 1. */
  wash: number;
}

/*
 * Measured from native 3x screenshots of iOS 27 at the three marked positions of
 * the Liquid Glass slider. The bevel was solved from mirrored text in two bars,
 * 48 and 62pt high. Clear glass, and regular glass larger than a bar, were solved
 * row by row from a recreation over a known photo, which agrees with the native
 * bars where the two overlap. Least certain are the dark tinted tone and the dark
 * and default menus.
 */
export const NEUTRAL: GlassTone = {gain: 1, lift: 0, saturation: 1};
const BASE = {refraction: 1, falloff: 14.5, share: 0.44, rim: 1, shadow: 1, dispersion: 0, vivid: 0, magnify: 1, lens: 0, wash: 0};
export const GLASS_STOPS: readonly GlassOptics[] = [
  {...BASE, frost: 0.3, diffusion: 0.4, light: {gain: 0.599, lift: 102, saturation: 2.06}, dark: {gain: 0.446, lift: 32, saturation: 1.3}},
  {...BASE, frost: 0.4, diffusion: 0.5, vivid: 1, light: {gain: 0.465, lift: 133.5, saturation: 2.06}, dark: {gain: 0.446, lift: 32, saturation: 1.3}},
  {...BASE, frost: 12, diffusion: 0.35, light: {gain: 0.284, lift: 179, saturation: 2.06}, dark: {gain: 0.25, lift: 32, saturation: 1.3}},
];
/** What that glass becomes at the size of a panel: the same colour, softer. */
const PANEL_STOPS: readonly GlassOptics[] = [
  {...GLASS_STOPS[0], rim: 0.25, frost: 4},
  {...GLASS_STOPS[1], rim: 0.25, frost: 7.5, diffusion: 0.15, vivid: 0, light: {gain: 0.465, lift: 141, saturation: 2.06}, dark: {gain: 0.74, lift: 43, saturation: 1.6}},
  {...GLASS_STOPS[2], rim: 0.25, frost: 14},
];
/** Menus, alerts and sheets: thicker, so it scatters more and hides more. */
const THICK_STOPS: readonly GlassOptics[] = [
  {...BASE, frost: 4, diffusion: 0.15, light: {gain: 0.236, lift: 181, saturation: 2.6}, dark: {gain: 0.32, lift: 60, saturation: 3}},
  {...BASE, frost: 7, diffusion: 0.35, light: {gain: 0.16, lift: 207, saturation: 3.4}, dark: {gain: 0.5, lift: 33, saturation: 1.55}},
  {...BASE, frost: 14, diffusion: 0.6, light: {gain: 0.125, lift: 217, saturation: 2.6}, dark: {gain: 0.16, lift: 40, saturation: 2}},
];

/** The clear variant: the backdrop itself, a little brighter and barely soft, with a wider bevel. The same in light and dark. */
const PLAIN: GlassTone = {gain: 1.02, lift: 25, saturation: 1};
export const CLEAR_OPTICS: GlassOptics = {...BASE, refraction: 1.1, falloff: 20, share: 0.8, rim: 0.4, shadow: 0, frost: 1.2, diffusion: 0, light: PLAIN, dark: PLAIN};
/** The same at the size of a panel. */
export const CLEAR_PANEL: GlassOptics = {...CLEAR_OPTICS, frost: 1.4};
/** The digits of the lock screen clock, measured on two of Apple's pictures of iOS 26. */
const DIGITS: GlassTone = {gain: 0.5, lift: 122, saturation: 1.7};
export const DIGIT_OPTICS: GlassOptics = {...BASE, diffusion: 0, refraction: 0.5, falloff: 7, share: 0.8, shadow: 0, frost: 5, light: DIGITS, dark: DIGITS};
/** The lens that the knob of a toggle or slider turns into while pressed. */
export const LENS_OPTICS: GlassOptics = {...BASE, refraction: 11, falloff: 0.75, dispersion: 0, frost: 0, diffusion: 0, lens: 1, light: NEUTRAL, dark: NEUTRAL};
/** The larger one that slides over segments and tabs, which also enlarges and splits colours. */
export const TRACK_LENS_OPTICS: GlassOptics = {...LENS_OPTICS, refraction: 16, falloff: 0.6, dispersion: 0.34, magnify: 1.02};
/** The mark behind the selected tab: darker than its bar, and more colourful. */
const SELECTED: GlassTone = {gain: 1, lift: -29, saturation: 1.18};
export const PILL_OPTICS: GlassOptics = {...BASE, refraction: 0, dispersion: 0, frost: 4, diffusion: 0, light: SELECTED, dark: SELECTED};

/** Blends two materials. */
export function mixOptics<T extends object>(a: T, b: T, t: number): T {
  return Object.fromEntries(Object.entries(a).map(([k, v]) => {
    const w = b[k as keyof T] as unknown;
    return [k, typeof v === 'number' ? v + ((w as number) - v) * t : mixOptics(v as object, w as object, t)];
  })) as T;
}

/** Optics for a slider position: 0 is clearest, 0.5 the default, 1 fully tinted. */
export function opticsAt(level: number, kind: 'bar' | 'panel' | 'menu' = 'bar'): GlassOptics {
  const stops = kind === 'menu' ? THICK_STOPS : kind === 'panel' ? PANEL_STOPS : GLASS_STOPS;
  const x = Math.min(1, Math.max(0, level)) * 2, i = Math.min(1, Math.floor(x)), t = x - i;
  return mixOptics(stops[i], stops[i + 1], t);
}

/**
 * Continuous corner. `extent` is how far the curve runs along each side and `n`
 * the superellipse exponent that keeps the diagonal where a circle of the
 * nominal radius would put it. 1.1 is the best fit to the Bézier iOS draws (see
 * tests). Degrades to a circle as the shape nears a capsule.
 */
export interface Corner {extent: number; n: number}
export function continuousCorner(w: number, h: number, radius: number, smoothing = 1.1): Corner {
  const half = Math.min(w, h) / 2, r = Math.min(radius, half);
  if (r <= 0) return {extent: 0, n: 2};
  const extent = Math.min(r * smoothing, half);
  return {extent, n: Math.max(2, -1 / Math.log2(1 - (0.292893 * r) / extent))};
}

/** Signed distance to a continuous rounded rect centred on 0,0. The shader runs the same function. */
export function shapeSDF(x: number, y: number, hw: number, hh: number, c: Corner): number {
  const qx = Math.abs(x) - (hw - c.extent), qy = Math.abs(y) - (hh - c.extent);
  if (qx <= 0 || qy <= 0) return Math.max(qx, qy) - c.extent;
  const f = Math.pow(Math.pow(qx, c.n) + Math.pow(qy, c.n), 1 / c.n);
  return (f - c.extent) / (Math.hypot(Math.pow(qx / f, c.n - 1), Math.pow(qy / f, c.n - 1)) || 1);
}
