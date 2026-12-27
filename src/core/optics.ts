/** How the glass remaps what is behind it: `out = gain * luma + lift + gain * saturation * chroma`, in 0 to 255. */
export interface GlassTone {gain: number; lift: number; saturation: number}
export interface GlassOptics {
  /** Displacement at the rim, as a share of the shorter side. The edge is a round bevel, which pulls the backdrop inwards and mirrors it. A lens takes px. */
  refraction: number;
  /** Width of that bevel as a share of the shorter side, at most 20px. For a lens, the px over which its displacement falls to 1/e. */
  falloff: number;
  /** Strength of the light caught by the rim, 0 to 1. */
  rim: number;
  /** Chromatic separation, 0 to 1. */
  dispersion: number;
  /** Standard deviation in px of the blur on the direct image. */
  frost: number;
  /** Share of light that arrives fully scattered, 0 to 1. */
  diffusion: number;
  /** Uniform magnification of the backdrop. */
  magnify: number;
  /** 1 for the lens of a pressed control: it squeezes its surroundings in around the edge, and is shaded inside and below. */
  lens: number;
  light: GlassTone;
  dark: GlassTone;
  /** Subtracted from every channel, 0 to 1. The selected tab is darker than its bar by this much. */
  cut: number;
  /** Coverage of the surface colour (`--lg-tint-rgb`) on top, 0 to 1. */
  wash: number;
}

/*
 * Slider ends: tones measured from native 3x screenshots of iOS 27. The middle
 * position, the clear variant and the shape of the bevel were solved from the
 * rendered output of uikit.even.how, a UIKit recreation, by regression against
 * its bare wallpaper. The default reproduces it to about 2 levels in 255.
 */
export const NEUTRAL: GlassTone = {gain: 1, lift: 0, saturation: 1};
const BASE = {refraction: 0.5, falloff: 0.24, rim: 0.25, dispersion: 0.04, magnify: 1, lens: 0, cut: 0, wash: 0};
export const GLASS_STOPS: readonly GlassOptics[] = [
  {...BASE, refraction: 0.64, rim: 1, frost: 0.3, diffusion: 0, light: {gain: 0.567, lift: 104, saturation: 2.06}, dark: {gain: 0.446, lift: 32, saturation: 1.3}},
  {...BASE, frost: 0.5, diffusion: 0.72, light: {gain: 0.485, lift: 135, saturation: 1.95}, dark: {gain: 0.684, lift: 40, saturation: 1.69}},
  {...BASE, frost: 12, diffusion: 0.72, light: {gain: 0.284, lift: 179, saturation: 2.06}, dark: {gain: 0.25, lift: 32, saturation: 1.3}},
];
/** What that glass becomes at the size of a panel: the same colour, softer. */
const PANEL_STOPS: readonly GlassOptics[] = [
  {...GLASS_STOPS[0], frost: 4, diffusion: 0.3},
  {...GLASS_STOPS[1], frost: 6, diffusion: 0.65, light: {gain: 0.5, lift: 137, saturation: 1.93}, dark: {gain: 0.624, lift: 39, saturation: 1.68}},
  {...GLASS_STOPS[2], frost: 14},
];
/** Menus, alerts and sheets: thicker, so it scatters more and hides more. */
const THICK_STOPS: readonly GlassOptics[] = [
  {...BASE, frost: 4, diffusion: 0.15, light: {gain: 0.236, lift: 181, saturation: 2.6}, dark: {gain: 0.32, lift: 60, saturation: 3}},
  {...BASE, frost: 7, diffusion: 0.5, light: {gain: 0.2, lift: 192, saturation: 2.6}, dark: {gain: 0.26, lift: 50, saturation: 2.4}},
  {...BASE, frost: 14, diffusion: 0.6, light: {gain: 0.125, lift: 217, saturation: 2.6}, dark: {gain: 0.16, lift: 40, saturation: 2}},
];

/** The clear variant: nearly the backdrop itself, bent harder at the edge. */
export const CLEAR_OPTICS: GlassOptics = {...BASE, refraction: 0.64, falloff: 0.38, rim: 0.5, frost: 1, diffusion: 0.08, light: {gain: 0.963, lift: 31, saturation: 1.1}, dark: {gain: 0.963, lift: 31, saturation: 1.1}};
/** The lens that the knob of a toggle or slider turns into while pressed. */
export const LENS_OPTICS: GlassOptics = {...BASE, refraction: 16, falloff: 1.1, dispersion: 0, frost: 0, diffusion: 0, lens: 1, light: NEUTRAL, dark: NEUTRAL};
/** The larger one that slides over segments and tabs, which also enlarges and splits colours. */
export const TRACK_LENS_OPTICS: GlassOptics = {...LENS_OPTICS, falloff: 0.6, dispersion: 0.34, magnify: 1.05};
/** The mark behind the selected tab. */
export const PILL_OPTICS: GlassOptics = {...BASE, refraction: 0, dispersion: 0, frost: 4, diffusion: 0, light: NEUTRAL, dark: NEUTRAL, cut: 0.115};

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
export function continuousCorner(w: number, h: number, radius: number): Corner {
  const half = Math.min(w, h) / 2, r = Math.min(radius, half);
  if (r <= 0) return {extent: 0, n: 2};
  const extent = Math.min(r * 1.1, half);
  return {extent, n: Math.max(2, -1 / Math.log2(1 - (0.292893 * r) / extent))};
}

/** Signed distance to a continuous rounded rect centred on 0,0. The shader runs the same function. */
export function shapeSDF(x: number, y: number, hw: number, hh: number, c: Corner): number {
  const qx = Math.abs(x) - (hw - c.extent), qy = Math.abs(y) - (hh - c.extent);
  if (qx <= 0 || qy <= 0) return Math.max(qx, qy) - c.extent;
  const f = Math.pow(Math.pow(qx, c.n) + Math.pow(qy, c.n), 1 / c.n);
  return (f - c.extent) / (Math.hypot(Math.pow(qx / f, c.n - 1), Math.pow(qy / f, c.n - 1)) || 1);
}
