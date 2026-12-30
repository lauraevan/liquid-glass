import type {GlassMask} from './renderer';

/**
 * The digits of the lock screen clock. They are as wide and as bold as on iOS 26 and keep that when they are made taller:
 * only the straight parts stretch, as they do when the clock is dragged longer there.
 */
const STROKE = 18, WIDE = 71, DOT = 21, ONE = 42, FOUR = 74;
const widthOf = (c: string) => (c === '1' ? ONE : c === '4' ? FOUR : c === ':' || c === '.' ? DOT : WIDE);
const GAPS: Record<string, number> = {'41': 1, '11': 6, '21': 4, '31': 4, '51': 4, '71': 6, '01': 5, '61': 5, '81': 5, '91': 5};
const gap = (a: string, b: string) => (a === ':' || a === '.' ? 6.5 : b === ':' || b === '.' ? 8.5 : GAPS[a + b] ?? 8);
const known = (text: string) => [...text].filter((c) => /[\d:.]/.test(c));

/** Room the digits take up, in px. */
export function digitsWidth(text: string) {
  return known(text).reduce((w, c, i, all) => w + widthOf(c) + (i ? gap(all[i - 1], c) : 0), 0);
}

function draw(g: CanvasRenderingContext2D, c: string, h: number) {
  const s = STROKE, l = s / 2, r = WIDE - l, m = WIDE / 2, t = l, b = h - l, rx = m - l, ry = Math.min(rx * 1.12, h * 0.2);
  g.beginPath(); g.lineWidth = s; g.lineCap = 'butt'; g.lineJoin = 'miter';
  /** Half a bowl: `up` turns over the top, otherwise under the bottom, from left to right or back. */
  const bowl = (y: number, up: boolean, right: boolean) => {
    // A little squarer than an ellipse.
    const k = 0.63, e = up ? y - ry : y + ry, a = right ? l : r, z = right ? r : l, d = right ? rx : -rx, v = (e - y) * k;
    g.bezierCurveTo(a, y + v, m - d * k, e, m, e); g.bezierCurveTo(m + d * k, e, z, y + v, z, y);
  };
  const ring = (top: number, bottom: number) => { g.moveTo(l, (top + bottom) / 2); g.lineTo(l, top + ry); bowl(top + ry, true, true); g.lineTo(r, bottom - ry); bowl(bottom - ry, false, false); g.closePath(); };
  switch (c) {
    case '0': ring(t, b); break;
    case '1':
      g.moveTo(ONE, 0); g.lineTo(ONE, h); g.lineTo(ONE - s, h); g.lineTo(ONE - s, 20); g.lineTo(1.5, 35); g.lineTo(0, 17.5); g.lineTo(ONE - s - 1, 0); g.closePath(); g.fill(); return;
    case '2':
      g.moveTo(l, h * 0.28); g.lineTo(l, t + ry); bowl(t + ry, true, true); g.lineTo(r, h * 0.3);
      g.bezierCurveTo(r, h * 0.52, l + 1, h * 0.66, l + 1, b); g.lineTo(WIDE, b); break;
    case '3': {
      const mid = h * 0.475, k = Math.min(ry, h * 0.17);
      g.moveTo(l, h * 0.27); g.lineTo(l, t + ry); bowl(t + ry, true, true); g.lineTo(r - 1, mid - k);
      g.bezierCurveTo(r - 1, mid - k * 0.3, r - rx * 0.5, mid, m, mid); g.lineTo(m - 9, mid); g.moveTo(m - 1, mid);
      g.bezierCurveTo(r - rx * 0.4, mid, r, mid + k * 0.35, r, mid + k); g.lineTo(r, b - ry); bowl(b - ry, false, false); g.lineTo(l, h * 0.73); break;
    }
    case '4': {
      const bar = h * 0.795, x = 45, thick = 15.5;
      g.fillRect(x, 0, s, h); g.fillRect(0, bar - thick, FOUR, thick);
      g.moveTo(x + 2, 0); g.lineTo(34, 0); g.lineTo(0, bar - thick - 1); g.lineTo(0, bar); g.lineTo(17, bar); g.lineTo(17, bar - thick); g.lineTo(x + 0.5, 27); g.closePath(); g.fill(); return;
    }
    case '5':
      g.moveTo(WIDE - 4, t); g.lineTo(l + 2, t); g.lineTo(l + 1, h * 0.5); g.stroke(); g.beginPath();
      g.moveTo(l + 0.5, h * 0.5); g.bezierCurveTo(l + 6, h * 0.4, r, h * 0.33, r, h * 0.4 + ry); g.lineTo(r, b - ry); bowl(b - ry, false, false); g.lineTo(l, h * 0.73); break;
    case '6': case '9': {
      if (c === '6') { g.translate(WIDE, h); g.rotate(Math.PI); }
      ring(t, h * 0.625 - l); g.moveTo(r, h * 0.4); g.lineTo(r, b - ry); bowl(b - ry, false, false); g.lineTo(l, h * 0.707); break;
    }
    case '7':
      g.moveTo(0, 0); g.lineTo(WIDE, 0); g.lineTo(WIDE, 17); g.lineTo(34, h); g.lineTo(15, h); g.lineTo(51, s - 1); g.lineTo(0, s - 1); g.closePath(); g.fill(); return;
    case '8': ring(t, h * 0.49 + l / 2); ring(h * 0.49 - l / 2, b); break;
    default:
      for (const y of c === ':' ? [0.3, 0.7] : [1 - DOT / 2 / h]) { g.moveTo(DOT, h * y); g.arc(DOT / 2, h * y, DOT / 2, 0, 7); }
      g.fill(); return;
  }
  g.stroke();
}

/**
 * Signed distance to the edge of a picture of coverage, in its own pixels, positive outside. Every pixel next to the edge finds the
 * exact point where it runs, and the others take over the nearest point their neighbours know.
 */
function distance(a: Float32Array, w: number, h: number) {
  const n = w * h, px = new Float32Array(n).fill(1e6), py = new Float32Array(n).fill(1e6), d = new Float32Array(n);
  for (let y = 1; y < h - 1; y++) for (let x = 1, i = y * w + 1; x < w - 1; x++, i++) {
    const in_ = a[i] >= 0.5;
    if (in_ === a[i - 1] >= 0.5 && in_ === a[i + 1] >= 0.5 && in_ === a[i - w] >= 0.5 && in_ === a[i + w] >= 0.5) continue;
    const gx = a[i + 1 - w] + 2 * a[i + 1] + a[i + 1 + w] - a[i - 1 - w] - 2 * a[i - 1] - a[i - 1 + w];
    const gy = a[i + w - 1] + 2 * a[i + w] + a[i + w + 1] - a[i - w - 1] - 2 * a[i - w] - a[i - w + 1], l = Math.hypot(gx, gy) || 1, t = 0.5 - a[i];
    px[i] = x + (gx / l) * t; py[i] = y + (gy / l) * t;
  }
  const ask = (i: number, x: number, y: number, j: number) => { if ((px[j] - x) ** 2 + (py[j] - y) ** 2 < (px[i] - x) ** 2 + (py[i] - y) ** 2) { px[i] = px[j]; py[i] = py[j]; } };
  for (const up of [false, true]) for (let k = 1; k < h - 1; k++) {
    const y = up ? h - 1 - k : k, v = up ? w : -w;
    for (let x = 1, i = y * w + 1; x < w - 1; x++, i++) { ask(i, x, y, i + v); ask(i, x, y, i + v - 1); ask(i, x, y, i + v + 1); ask(i, x, y, i - 1); }
    for (let x = w - 2, i = y * w + x; x > 0; x--, i--) ask(i, x, y, i + 1);
  }
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) d[i] = Math.hypot(px[i] - x, py[i] - y) * (a[i] >= 0.5 ? -1 : 1);
  // The outermost pixels have no neighbours to ask.
  for (let x = 0; x < w; x++) { d[x] = d[x + w]; d[n - w + x] = d[n - 2 * w + x]; }
  for (let y = 0; y < h; y++) { d[y * w] = d[y * w + 1]; d[y * w + w - 1] = d[y * w + w - 2]; }
  return d;
}

/** Evens out what whole pixels leave in the distances, or the edge would ripple. */
function smooth(d: Float32Array, w: number, h: number, times: number) {
  const t = new Float32Array(d.length);
  for (let k = 0; k < times; k++) {
    for (let y = 0; y < h; y++) for (let x = 0, i = y * w; x < w; x++, i++) t[i] = (d[i - (x > 0 ? 1 : 0)] + 2 * d[i] + d[i + (x < w - 1 ? 1 : 0)]) / 4;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) d[i] = (t[i - (y > 0 ? w : 0)] + 2 * t[i] + t[i + (y < h - 1 ? w : 0)]) / 4;
  }
  return d;
}

/** The digits as a shape for glass, `height` px high. */
export function digitsMask(text: string, height: number): GlassMask {
  const scale = 2, margin = 8, w = Math.ceil((digitsWidth(text) + margin * 2) * scale), h = Math.ceil((height + margin * 2) * scale);
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  const g = canvas.getContext('2d', {willReadFrequently: true})!;
  g.scale(scale, scale); g.translate(margin, margin);
  known(text).forEach((c, i, all) => { if (i) g.translate(gap(all[i - 1], c), 0); g.save(); draw(g, c, height); g.restore(); g.translate(widthOf(c), 0); });
  const px = g.getImageData(0, 0, w, h).data, cover = new Float32Array(w * h);
  for (let i = 0; i < cover.length; i++) cover[i] = px[i * 4 + 3] / 255;
  // In by a little and out again: that rounds the outer corners and leaves the inner ones crisp.
  const round = 2.4 * scale, first = smooth(distance(cover, w, h), w, h, 1);
  const data = smooth(distance(first.map((d) => Math.min(1, Math.max(0, 0.5 - round - d))), w, h), w, h, 2);
  for (let i = 0; i < data.length; i++) data[i] = (data[i] - round) / scale;
  return {data, w, h, scale, margin, half: STROKE / 2};
}
