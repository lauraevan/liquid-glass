import type {Host} from './mirror';

/**
 * Draws the page into canvases for browsers without HTML-in-Canvas. It reads
 * layout from the live elements and redraws what glass can sit on: backgrounds,
 * gradients, borders, images, icons, form values and text. Shadows, filters
 * and masks are left out, which refraction and blur mostly hide.
 */
interface Rect {x: number; y: number; r: number; b: number}
type Ctx = CanvasRenderingContext2D;
interface Look {
  hidden: boolean; opacity: number; clips: boolean; z: number; color: string; font: string; spacing: number; upper: boolean;
  fill: string; images: string[]; place: number[]; radius: number[]; borders: [number, string][]; svgColor: string; /** Radians it is rotated by, on top of its parent. */ turn: number;
}
const SKIP = new Set(['SCRIPT', 'STYLE', 'LINK', 'NOSCRIPT', 'TEMPLATE', 'IFRAME', 'OBJECT', 'EMBED', 'OPTION']);
const CLEAR = /^(transparent|rgba\(0, 0, 0, 0\)|.*\/ 0\))$/;
/** Furthest that blur and refraction look past the edge of the glass. */
const REACH = 72;

const spinOf = (s: CSSStyleDeclaration) => {
  let a = ((parseFloat(s.rotate) || 0) * Math.PI) / 180;
  const m = s.transform.match(/^matrix\(([^,]+), ([^,]+), ([^,]+), ([^,]+)/);
  if (m && +m[1] * +m[4] - +m[2] * +m[3] > 0) a += Math.atan2(+m[2], +m[1]);
  return Math.abs(Math.sin(a)) < 0.002 && Math.cos(a) > 0 ? 0 : a;
};
/** The browser only reports the upright box around something rotated. Both share a centre, so the size it really has gives the box back, unrotated. */
function upright(r: DOMRect, w: number, h: number, turn: number): [DOMRect, number] {
  const c = Math.abs(Math.cos(turn)), s = Math.abs(Math.sin(turn)), k = r.width / (w * c + h * s || 1);
  return [new DOMRect(r.left + (r.width - w * k) / 2, r.top + (r.height - h * k) / 2, w * k, h * k), k];
}
function spin(g: Ctx, r: DOMRect, turn: number) { const x = r.left + r.width / 2, y = r.top + r.height / 2; g.translate(x, y); g.rotate(turn); g.translate(-x, -y); }

/** Splits on commas outside brackets. */
function split(s: string): string[] {
  const out: string[] = []; let depth = 0, at = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '"') i = s.indexOf('"', i + 1);
    else if (s[i] === '(') depth++; else if (s[i] === ')') depth--;
    else if (s[i] === ',' && !depth) { out.push(s.slice(at, i).trim()); at = i + 1; }
  }
  out.push(s.slice(at).trim());
  return out;
}

export class Painter {
  readonly base = document.createElement('canvas');
  readonly hosts = new Map<Element, Host>();
  private looks = new WeakMap<Element, Look>();
  private images = new Map<string, HTMLImageElement>();
  /** Images already drawn at the size they are used, since drawing a vector image afresh is slow. */
  private rasters = new Map<string, HTMLCanvasElement>();
  private rasterArea = 0;
  private lines = new WeakMap<Text, {text: string; width: number; parts: [number, number][]}>();
  private areas: Rect[] = [];
  /** Images still on their way. */
  loading = 0;
  constructor(private wake: () => void) {}

  /** Forget computed styles. Positions are always read afresh. */
  invalidate() { this.looks = new WeakMap(); }
  /** Forgets one element and what is inside it, for changes that cannot reach further. */
  forget(el: Element) { this.looks.delete(el); for (const e of el.querySelectorAll('*')) this.looks.delete(e); }
  setHost(el: HTMLElement, on: boolean) {
    if (on && !this.hosts.has(el)) {
      this.hosts.set(el, {el, w: el.offsetWidth, h: el.offsetHeight});
      // Icons that only show up in motion would otherwise start loading too late.
      if (el.matches('.lg-tint')) requestAnimationFrame(() => el.querySelectorAll('svg').forEach((e) => e.isConnected && this.glyph(e, this.look(e))));
    }
    else if (!on) this.hosts.delete(el);
  }
  setLayer(host: Host, on: boolean) { host.layer = on ? host.layer ?? document.createElement('canvas') : undefined; }
  measure() { for (const h of this.hosts.values()) { h.w = h.el.offsetWidth; h.h = h.el.offsetHeight; } }
  get hasMedia() { return false; }

  /** Paints the page around `areas`, the places where glass is. */
  page(ratio: number, areas: Rect[]) {
    const c = this.base, w = Math.round(innerWidth * ratio), h = Math.round(innerHeight * ratio);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const g = c.getContext('2d')!;
    this.areas = areas.map((a) => ({x: a.x - REACH, y: a.y - REACH, r: a.r + REACH, b: a.b + REACH}));
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    const under = [document.body, document.documentElement].map((e) => getComputedStyle(e).backgroundColor).find((v) => !CLEAR.test(v)) ?? '#fff';
    g.fillStyle = under; g.fillRect(0, 0, innerWidth, innerHeight);
    this.element(g, document.body, true);
  }
  /** Paints what lies on a piece of glass, without the glass. */
  layer(host: Host, ratio: number) {
    const c = host.layer as HTMLCanvasElement, r = host.el.getBoundingClientRect(), w = Math.max(1, Math.round(r.width * ratio)), h = Math.max(1, Math.round(r.height * ratio));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const g = c.getContext('2d')!;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
    g.setTransform(ratio, 0, 0, ratio, -r.left * ratio, -r.top * ratio);
    this.areas = [{x: r.left, y: r.top, r: r.right, b: r.bottom}];
    // Labels under a sliding lens are drawn a second time in the accent colour, so the plain ones leave room for them.
    const tint = host.el.matches('[data-lifted] > [data-lens-item]') && host.el.parentElement!.querySelector(':scope > .lg-tint');
    if (!tint) return this.element(g, host.el, true);
    const t = tint.getBoundingClientRect();
    g.save(); g.beginPath(); g.rect(r.left, r.top, r.width, r.height); g.roundRect(t.left, t.top, t.width, t.height, Math.min(t.width, t.height) / 2); g.clip('evenodd');
    this.element(g, host.el, true);
    g.restore();
  }

  private look(el: Element): Look {
    let l = this.looks.get(el);
    if (l) return l;
    const s = getComputedStyle(el), px = (v: string) => parseFloat(v) || 0;
    const side = (k: string): [number, string] => [s.getPropertyValue(`border-${k}-style`) === 'none' ? 0 : px(s.getPropertyValue(`border-${k}-width`)), s.getPropertyValue(`border-${k}-color`)];
    l = {
      hidden: s.display === 'none', opacity: s.visibility === 'hidden' ? 0 : Number(s.opacity), clips: s.overflowX !== 'visible' && s.display !== 'contents', z: s.zIndex === 'auto' ? 0 : Number(s.zIndex),
      color: s.color, svgColor: s.color, font: `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`, spacing: px(s.letterSpacing), upper: s.textTransform === 'uppercase',
      fill: s.backgroundColor, place: s.backgroundPosition.split(',')[0].split(' ').map((v) => (v.endsWith('%') ? px(v) / 100 : 0.5)), images: s.backgroundImage === 'none' || s.display === 'contents' ? [] : split(s.backgroundImage),
      radius: [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomRightRadius, s.borderBottomLeftRadius].map((v) => (v.includes('%') ? -px(v) : px(v))),
      borders: [side('top'), side('right'), side('bottom'), side('left')], turn: spinOf(s),
    };
    // Text clipped to a gradient, or outlined, still needs one colour here.
    if (CLEAR.test(l.color)) { l.color = 'rgba(255,255,255,.7)'; if (s.getPropertyValue('-webkit-background-clip') === 'text') l.images = []; }
    this.looks.set(el, l);
    return l;
  }

  private near(r: DOMRect) { return this.areas.some((a) => r.left < a.r && r.right > a.x && r.top < a.b && r.bottom > a.y); }
  private path(g: Ctx, r: DOMRect, l: Look, k: number) {
    const most = Math.min(r.width, r.height) / 2;
    g.beginPath();
    g.roundRect(r.left, r.top, r.width, r.height, l.radius.map((v) => Math.max(0, Math.min(most, v < 0 ? (-v / 100) * r.width : v * k))));
  }

  private element(g: Ctx, el: Element, root = false, turned = 0) {
    if (SKIP.has(el.tagName) || el.classList.contains('lg-material') || (!root && this.hosts.has(el))) return;
    const l = this.look(el);
    if (l.hidden || (l.opacity < 0.01 && !root)) return;
    let r = el.getBoundingClientRect();
    const near = this.near(r), turn = root ? 0 : turned + l.turn;
    if (!near && l.clips && !root) return;
    const w = (el as HTMLElement).offsetWidth ?? el.clientWidth, h = (el as HTMLElement).offsetHeight ?? el.clientHeight;
    let k = (el as HTMLElement).offsetWidth ? r.width / w : 1;
    if (turn && w) [r, k] = upright(r, w, h, turn);
    g.save();
    if (!root) g.globalAlpha *= l.opacity;
    const cut = (el as HTMLElement).style?.clipPath;
    if (cut?.startsWith('path(') && !turn) { const at = new Path2D(), m = new DOMMatrix().translate(r.left, r.top).scale(k); at.addPath(new Path2D(cut.slice(cut.indexOf('"') + 1, cut.lastIndexOf('"'))), m); g.clip(at); }
    if (near && r.width && r.height) {
      // A glass host shows only its glass. A layer of the page, like a window or a dimmer, brings its own background.
      const layerRoot = root && el !== document.body && !el.hasAttribute('data-lg-layer');
      if (turn) spin(g, r, turn);
      if (!layerRoot) this.box(g, r, l, k);
      if (el instanceof SVGSVGElement) { this.icon(g, el, r, l); g.restore(); return; }
      if (el instanceof HTMLImageElement || el instanceof HTMLCanvasElement || el instanceof HTMLVideoElement) { this.media(g, el, r, l, k); g.restore(); return; }
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) this.field(g, el, r, l, k);
      if (turn) spin(g, r, -turn);
    }
    if (l.clips && (!root || el !== document.body)) { if (turn) spin(g, r, turn); this.path(g, r, l, k); g.clip(); if (turn) spin(g, r, -turn); }
    const later: [number, Element][] = [];
    for (const n of el.childNodes) {
      if (n.nodeType === 3) { if (near) this.text(g, n as Text, l, k, turn); continue; }
      if (!(n instanceof Element) || SKIP.has(n.tagName)) continue;
      const z = this.look(n).z;
      if (z > 0) later.push([z, n]); else this.element(g, n, false, turn);
    }
    for (const [, n] of later.sort((a, b) => a[0] - b[0])) this.element(g, n, false, turn);
    g.restore();
  }

  private box(g: Ctx, r: DOMRect, l: Look, k: number) {
    const solid = !CLEAR.test(l.fill);
    if (solid || l.images.length) {
      this.path(g, r, l, k);
      if (solid) { g.fillStyle = l.fill; g.fill(); }
      for (const i of [...l.images].reverse()) {
        if (i.startsWith('url(')) {
          const image = this.image(i.slice(4, -1).replace(/^["']|["']$/g, '').replace(/\\(["'()])/g, '$1'));
          if (!image) continue;
          g.save(); g.clip(); this.raster(g, image, r, true, l.place); g.restore();
        } else { const f = this.gradient(g, i, r); if (f) { g.fillStyle = f; g.fill(); } }
      }
    }
    const [t] = l.borders, same = l.borders.every((b) => b[0] === t[0] && b[1] === t[1]);
    if (same && t[0] && !CLEAR.test(t[1])) {
      const w = t[0] * k;
      this.path(g, new DOMRect(r.left + w / 2, r.top + w / 2, r.width - w, r.height - w), l, k);
      g.strokeStyle = t[1]; g.lineWidth = w; g.stroke();
    } else if (!same) l.borders.forEach(([w, c], i) => {
      if (!w || CLEAR.test(c)) return;
      g.fillStyle = c; w *= k;
      if (i % 2) g.fillRect(i === 1 ? r.right - w : r.left, r.top, w, r.height); else g.fillRect(r.left, i ? r.bottom - w : r.top, r.width, w);
    });
  }
  private cover(g: Ctx, i: CanvasImageSource, r: DOMRect, w: number, h: number, [x, y]: number[] = [0.5, 0.5]) {
    const s = Math.max(r.width / w, r.height / h);
    g.drawImage(i, r.left + (r.width - w * s) * x, r.top + (r.height - h * s) * (y ?? 0.5), w * s, h * s);
  }
  private gradient(g: Ctx, css: string, r: DOMRect): CanvasGradient | undefined {
    const m = css.match(/^(?:repeating-)?(linear|radial|conic)-gradient\((.*)\)$/s);
    if (!m) return;
    const args = split(m[2]), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const head = /^(to |from |at |circle|ellipse|closest|farthest|-?[\d.]+(deg|turn|rad))/.test(args[0]) ? args.shift()! : '';
    let f: CanvasGradient, length: number;
    if (m[1] === 'linear') {
      const to = head.startsWith('to ');
      const a = to ? Math.atan2((head.includes('right') ? 1 : head.includes('left') ? -1 : 0), (head.includes('top') ? 1 : head.includes('bottom') ? -1 : 0)) : head ? (parseFloat(head) * Math.PI) / 180 : Math.PI;
      const x = Math.sin(a), y = -Math.cos(a);
      length = Math.abs(r.width * x) + Math.abs(r.height * y);
      f = g.createLinearGradient(cx - (x * length) / 2, cy - (y * length) / 2, cx + (x * length) / 2, cy + (y * length) / 2);
    } else if (m[1] === 'radial') {
      const at = head.match(/at ([\d.]+)% ([\d.]+)%/), x = at ? r.left + (r.width * +at[1]) / 100 : cx, y = at ? r.top + (r.height * +at[2]) / 100 : cy;
      length = head.includes('side') ? Math.min(r.width, r.height) / 2 : Math.hypot(Math.max(x - r.left, r.right - x), Math.max(y - r.top, r.bottom - y));
      f = g.createRadialGradient(x, y, 0, x, y, Math.max(1, length));
    } else {
      if (!g.createConicGradient) return;
      length = 360;
      f = g.createConicGradient(((parseFloat(head.slice(5)) || 0) - 90) * (Math.PI / 180), cx, cy);
    }
    const stops: {c: string; at?: number}[] = [];
    for (const s of args) {
      const p = [...s.matchAll(/\s(-?[\d.]+)(%|px|deg)(?=\s|$)/g)], c = p.length ? s.slice(0, p[0].index).trim() : s;
      const places = p.map((q) => (q[2] === '%' ? +q[1] / 100 : +q[1] / length));
      if (places.length) for (const at of places) stops.push({c, at}); else stops.push({c});
    }
    if (!stops.length) return;
    stops[0].at ??= 0; stops[stops.length - 1].at ??= 1;
    for (let i = 0; i < stops.length; i++) if (stops[i].at === undefined) {
      let j = i; while (stops[j].at === undefined) j++;
      const from = stops[i - 1].at!, step = (stops[j].at! - from) / (j - i + 1);
      for (let n = i; n < j; n++) stops[n].at = from + step * (n - i + 1);
    }
    try { for (const s of stops) f.addColorStop(Math.min(1, Math.max(0, s.at!)), s.c); } catch { return; }
    return f;
  }

  /** Loads once and repaints when ready. Anything that would lock the canvas against reading is refused. */
  private image(url: string): HTMLImageElement | undefined {
    let i = this.images.get(url);
    if (!i) {
      if (this.images.size > 400) this.images.clear();
      this.images.set(url, (i = new Image()));
      if (!/^(data|blob):/.test(url)) i.crossOrigin = 'anonymous';
      this.loading++;
      i.onload = () => { this.loading--; this.wake(); };
      i.onerror = () => { this.loading--; };
      i.src = url;
    }
    return i.complete && i.naturalWidth ? i : undefined;
  }
  /** The last picture of each icon that finished loading, shown until a recoloured one is ready. */
  private glyphs = new WeakMap<Element, HTMLImageElement>();
  private glyph(el: SVGSVGElement, l: Look) {
    const c = el.cloneNode(true) as SVGSVGElement, w = el.clientWidth || 24, h = el.clientHeight || 24;
    c.removeAttribute('class');
    c.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    // The laid out size, not the one on screen: that changes on every frame of a zoom, and each would be a new image to load.
    c.setAttribute('width', String(Math.ceil(w * 3))); c.setAttribute('height', String(Math.ceil(h * 3)));
    c.style.color = l.svgColor;
    const i = this.image(`data:image/svg+xml,${encodeURIComponent(c.outerHTML)}`);
    if (i) this.glyphs.set(el, i);
    return i ?? this.glyphs.get(el);
  }
  private icon(g: Ctx, el: SVGSVGElement, r: DOMRect, l: Look) {
    const i = this.glyph(el, l);
    if (i) this.raster(g, i, r, false);
  }
  private raster(g: Ctx, image: HTMLImageElement, r: DOMRect, cover: boolean, place = [0.5, 0.5]) {
    const at = g.getTransform(), ratio = Math.hypot(at.a, at.b), w = Math.max(1, Math.round(r.width * ratio)), h = Math.max(1, Math.round(r.height * ratio));
    const key = `${cover && place} ${(w / h).toFixed(2)} ${image.src}`;
    let c = this.rasters.get(key);
    // Something growing or shrinking reuses what it has until that would look soft.
    if (!c || w > c.width * 1.25 || w < c.width * 0.5) {
      if (c) this.rasterArea -= c.width * c.height;
      if (this.rasterArea > 24e6) { this.rasters.clear(); this.rasterArea = 0; }
      c = document.createElement('canvas'); c.width = w; c.height = h;
      const d = c.getContext('2d')!, all = new DOMRect(0, 0, w, h);
      if (cover) this.cover(d, image, all, image.naturalWidth || w, image.naturalHeight || h, place); else d.drawImage(image, 0, 0, w, h);
      this.rasterArea += w * h;
      this.rasters.set(key, c);
    }
    g.drawImage(c, r.left, r.top, r.width, r.height);
  }
  private media(g: Ctx, el: HTMLImageElement | HTMLCanvasElement | HTMLVideoElement, r: DOMRect, l: Look, k: number) {
    let source: CanvasImageSource | undefined = el, w = 0, h = 0;
    if (el instanceof HTMLImageElement) { source = el.currentSrc ? this.image(el.currentSrc) : undefined; w = el.naturalWidth; h = el.naturalHeight; }
    else if (el instanceof HTMLVideoElement) { if (el.currentSrc && !/^(data|blob):/.test(el.currentSrc) && new URL(el.currentSrc, location.href).origin !== location.origin && !el.crossOrigin) return; w = el.videoWidth; h = el.videoHeight; }
    else { w = el.width; h = el.height; }
    if (!source || !w || !h) return;
    this.path(g, r, l, k); g.clip();
    const cover = getComputedStyle(el).objectFit === 'cover';
    if (source instanceof HTMLImageElement) this.raster(g, source, r, cover); else if (cover) this.cover(g, source, r, w, h); else g.drawImage(source, r.left, r.top, r.width, r.height);
  }

  private write(g: Ctx, text: string, l: Look, k: number, x: number, top: number, w: number | undefined, h: number) {
    g.font = l.font; g.fillStyle = l.color;
    const spaced = 'letterSpacing' in g;
    if (spaced) g.letterSpacing = `${l.spacing}px`;
    const m = g.measureText(text), up = m.fontBoundingBoxAscent, down = m.fontBoundingBoxDescent;
    g.save();
    g.translate(x, top + (h - (up + down) * k) / 2 + up * k);
    // Without letter spacing in canvas, stretching to the width it has on the page comes to the same.
    g.scale(w && m.width && !spaced ? w / m.width : k, k);
    g.fillText(text, 0, 0);
    g.restore();
  }
  private field(g: Ctx, el: HTMLInputElement | HTMLTextAreaElement, r: DOMRect, l: Look, k: number) {
    if (/checkbox|radio|range|color|file|hidden/.test(el.type)) return;
    const value = el.type === 'password' ? '•'.repeat(el.value.length) : el.value, s = getComputedStyle(el), left = r.left + parseFloat(s.paddingLeft) * k;
    if (!value) g.globalAlpha *= 0.35;
    const line = el instanceof HTMLTextAreaElement ? parseFloat(s.lineHeight) * k + 2 * parseFloat(s.paddingTop) : r.height;
    this.write(g, (value || el.placeholder).split('\n')[0], l, k, left, r.top, undefined, line);
  }
  private text(g: Ctx, node: Text, l: Look, k: number, turn = 0) {
    const raw = node.data;
    if (!raw.trim()) return;
    const range = document.createRange();
    range.selectNodeContents(node);
    const rects = range.getClientRects();
    if (!rects.length) return;
    const show = (from: number, to: number, r: DOMRect) => {
      const t = raw.slice(from, to).replace(/\s+/g, ' ').trim();
      if (!t || !this.near(r)) return;
      const words = l.upper ? t.toUpperCase() : t;
      if (!turn) return this.write(g, words, l, k, r.left, r.top, r.width, r.height);
      g.font = l.font;
      const w = g.measureText(words).width * k, box = new DOMRect(r.left + (r.width - w) / 2, r.top, w, r.height);
      g.save(); spin(g, box, turn); this.write(g, words, l, k, box.left, box.top, w, box.height); g.restore();
    };
    if (rects.length === 1) return show(0, raw.length, rects[0]);
    // Several lines: find where each begins, once per width.
    let c = this.lines.get(node);
    const width = Math.round((node.parentElement as HTMLElement).offsetWidth);
    if (!c || c.text !== raw || c.width !== width) {
      const parts: [number, number][] = [];
      let top = NaN;
      for (const m of raw.matchAll(/\S+\s*/g)) {
        range.setStart(node, m.index); range.setEnd(node, m.index + m[0].trimEnd().length);
        const y = range.getBoundingClientRect().top;
        if (Math.abs(y - top) < 3) parts[parts.length - 1][1] = m.index + m[0].length; else { parts.push([m.index, m.index + m[0].length]); top = y; }
      }
      this.lines.set(node, (c = {text: raw, width, parts}));
    }
    for (const [a, b] of c.parts) { range.setStart(node, a); range.setEnd(node, Math.min(b, raw.length)); show(a, b, range.getBoundingClientRect()); }
  }
}
