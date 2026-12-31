/** Wallpapers drawn from a few lines of numbers, so nothing has to be downloaded and every one of them is ours. */
type RGB = [number, number, number];
const hex = (c: string): RGB => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as RGB;
const soft = (t: number) => t * t * (3 - 2 * t), clamp = (v: number) => Math.max(0, Math.min(1, v));
type Stop = [number, string];
/** A ribbon of colour: `line` says how far across it a point lies. */
const ribbon = (stops: Stop[], line: (x: number, y: number) => number, shade?: (x: number, y: number) => number) => {
  const s = stops.map(([t, c]) => [t, hex(c)] as const);
  return (x: number, y: number): RGB => {
    const t = clamp(line(x, y)); let i = 0; while (i < s.length - 2 && t > s[i + 1][0]) i++;
    const k = soft(clamp((t - s[i][0]) / (s[i + 1][0] - s[i][0]))), d = shade ? shade(x, y) : 1;
    return s[i][1].map((v, n) => (v + (s[i + 1][1][n] - v) * k) * d) as RGB;
  };
};
/** Lights that lie on a dark ground: x, y, reach across and down, colour. */
const lights = (ground: string, l: [number, number, number, number, string][]) => {
  const g = hex(ground), k = l.map((v) => hex(v[4]));
  return (x: number, y: number): RGB => l.reduce((o, [cx, cy, rx, ry], i) => { const w = Math.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2)); return o.map((v, n) => v + (k[i][n] - v) * w) as RGB; }, g);
};
const {sin, cos, exp} = Math;
const GLOWS: Record<string, (x: number, y: number) => RGB> = {
  Aurora: ribbon([[0, '#0b0a5c'], [0.34, '#1c12a8'], [0.5, '#7a3df0'], [0.62, '#d07be8'], [0.74, '#4a2aa0'], [1, '#0c0838']], (x, y) => 0.2 + x * 0.75 - (y - 0.4) * 0.5 + 0.16 * sin(y * 4.6 + 0.6)),
  // Two bands that come down from the top left, turn, and run out to the right.
  Silk: ribbon([[0, '#050a2e'], [0.13, '#0c0f4a'], [0.27, '#b23bc4'], [0.36, '#f24fee'], [0.43, '#c545dc'], [0.55, '#2a2a9c'], [0.63, '#6a97fb'], [0.68, '#5a90fb'], [0.77, '#0d62f2'], [1, '#0550dc']], (x, y) => 0.64 + (x - 0.36 - 1.5 * (y - 0.13) ** 2 - 0.05 * y) * 0.86),
  Prism: ribbon([[0, '#0a86b4'], [0.24, '#16a6d8'], [0.42, '#8a9aa4'], [0.54, '#ffa78f'], [0.66, '#f7643a'], [0.8, '#7a6e60'], [1, '#f08a2c']], (x, y) => 0.08 + x * 0.82 + 0.13 * sin(y * 4 + 0.4), (x, y) => 1 - 0.5 * clamp(y - 0.45) * (1.25 - x) + 0.28 * exp(-(((y - 0.8 + x * 0.1) / 0.04) ** 2)) * (1 - x * 0.6)),
  Ember: ribbon([[0, '#4a0c10'], [0.3, '#a81c22'], [0.5, '#e0453c'], [0.57, '#ffb45c'], [0.64, '#c4282c'], [1, '#5c0f16']], (x, y) => y * 0.9 + 0.1 * sin(x * 5 + 0.6) + 0.04 * sin(x * 11)),
  Lagoon: lights('#04342c', [[0.62, 0.62, 0.3, 0.42, '#4ccf3a'], [0.1, 0.85, 0.26, 0.4, '#36c08c'], [0.92, 0.12, 0.22, 0.3, '#e8a13a'], [0.35, 0.1, 0.35, 0.3, '#0c5a4c']]),
  Opal: ribbon([[0, '#4a9c98'], [0.3, '#a9d2c8'], [0.5, '#e6dccb'], [0.66, '#f0c3a6'], [0.82, '#c9d3c6'], [1, '#6ab0ac']], (x, y) => 0.14 + x * 0.7 + 0.16 * sin(y * 4.4 + x * 2)),
  Nocturne: lights('#0a1c2a', [[0.12, 0.3, 0.3, 0.7, '#1c5a78'], [0.56, 0.1, 0.16, 0.46, '#c7d6da'], [0.66, 0.78, 0.24, 0.4, '#c4703c'], [0.95, 0.4, 0.2, 0.6, '#12202c']]),
  'Solar Drift': ribbon([[0, '#3a0a04'], [0.22, '#c2300c'], [0.4, '#ff8a1e'], [0.5, '#ffd05a'], [0.6, '#f0541a'], [0.78, '#8a3a08'], [1, '#c98a10']], (x, y) => y * 0.96 + 0.07 * sin(x * 6 + 1) - 0.1 * x),
  Verdant: lights('#02120a', [[0.16, 0.05, 0.14, 0.34, '#c9a63a'], [0.98, 0.72, 0.13, 0.26, '#e86a2c'], [0.45, 0.55, 0.36, 0.4, '#0c4a26'], [0.8, 0.12, 0.3, 0.3, '#0b3420']]),
};
const LIGHTS: Record<string, (x: number, y: number) => RGB> = Object.fromEntries(([['Dawn', '#ffd9c2', '#f3a5a0', '#8fa6d8'], ['Noon', '#ffffff', '#dfe6f2', '#a9b4c8'], ['Dusk', '#ffb27a', '#c85a86', '#3a2f72']] as const).map(([n, a, b, c]) =>
  [n, ribbon([[0, c], [0.32, b], [0.5, a], [0.7, b], [1, c]], (x, y) => 0.16 + x * 0.7 + 0.18 * sin(y * 4.2 + 0.9) - 0.1 * cos(x * 3))]));
export const ABSTRACT = Object.keys(GLOWS), LIGHT = Object.keys(LIGHTS);

/** A short address for a drawing, so that the drawing itself is not repeated in the page's styles. */
const address = (c: HTMLCanvasElement, type = 'image/png', q?: number) => { const d = c.toDataURL(type, q), b = Uint8Array.from(atob(d.slice(d.indexOf(',') + 1)), (v) => v.charCodeAt(0)); return URL.createObjectURL(new Blob([b], {type})); };
const softer = new Map<string, string>();
/** The picture of a wallpaper alone. One made of rings gives a small, soft version of itself, for showing through the dock. */
export const picture = (css: string) => softer.get(css) ?? /url\(".+?"\)/.exec(css)![0];
const made = new Map<string, string>();
/** A CSS background of a wallpaper. Small ones are for the picker. */
export function glow(name: string, small = false): string {
  const key = name + small, had = made.get(key);
  if (had) return had;
  const f = GLOWS[name] ?? LIGHTS[name] ?? GLOWS.Silk, w = small ? 110 : 480, h = small ? 72 : 300;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d')!, d = x.createImageData(w, h);
  for (let i = 0, j = 0; j < h; j++) for (let k = 0; k < w; k++, i += 4) { const p = f(k / w, j / h), n = Math.random() - 0.5; d.data[i] = p[0] + n; d.data[i + 1] = p[1] + n; d.data[i + 2] = p[2] + n; d.data[i + 3] = 255; }
  x.putImageData(d, 0, 0);
  const css = `url("${address(c, 'image/jpeg', 0.95)}") center / 100% 100%`;
  made.set(key, css);
  return css;
}
let speck = '';
/** Film grain, as a tile. */
export function grain(): string {
  if (speck) return speck;
  const c = document.createElement('canvas'); c.width = c.height = 440;
  const x = c.getContext('2d')!, d = x.createImageData(440, 440);
  for (let i = 0; i < d.data.length; i += 4) { const v = Math.random(); d.data[i] = d.data[i + 1] = d.data[i + 2] = v < 0.5 ? 0 : 255; d.data[i + 3] = Math.abs(v - 0.5) * 120; }
  x.putImageData(d, 0, 0);
  return (speck = `url("${address(c)}") 0 0 / ${440 / Math.min(2, Math.max(1, devicePixelRatio))}px`);
}
/** Turns a picture into rows of small rings on black, larger where it is brighter. */
export async function rings(src: string, step: number, w = 1280, h = 800): Promise<string> {
  const img = new Image(); img.src = src; await img.decode();
  const cols = Math.ceil(w / step), rows = Math.ceil(h / (step * 0.866)), s = document.createElement('canvas'); s.width = cols; s.height = rows;
  const k = Math.max(w / img.width, h / img.height), iw = (img.width * k) / step, ih = (img.height * k) / (step * 0.866);
  const a = s.getContext('2d')!; a.imageSmoothingQuality = 'high'; a.drawImage(img, (cols - iw) / 2, (rows - ih) / 2, iw, ih);
  const d = a.getImageData(0, 0, cols, rows).data, c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d')!; x.fillStyle = '#04050a'; x.fillRect(0, 0, w, h);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const o = (j * cols + i) * 4, l = Math.max(d[o], d[o + 1], d[o + 2]) / 255;
    if (l < 0.08) continue;
    const e = 0.5 + l * 1.25;
    x.strokeStyle = `rgb(${d[o] * e} ${d[o + 1] * e} ${d[o + 2] * e})`; x.lineWidth = step * (0.12 + l * 0.17);
    x.beginPath(); x.arc((i + (j % 2 ? 0.5 : 0)) * step, j * step * 0.866, step * (0.13 + l * 0.2), 0, 7); x.stroke();
  }
  const css = `url("${address(c, 'image/jpeg', 0.92)}") center / cover`, t = document.createElement('canvas'); t.width = 24; t.height = 15;
  t.getContext('2d')!.drawImage(img, (24 - (img.width * k * 24) / w) / 2, (15 - (img.height * k * 15) / h) / 2, (img.width * k * 24) / w, (img.height * k * 15) / h);
  softer.set(css, `url("${address(t)}")`);
  return css;
}
