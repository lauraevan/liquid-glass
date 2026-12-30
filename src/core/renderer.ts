import {drawFrame} from './clock';
import {continuousCorner, opticsAt, mixOptics, type GlassOptics, type GlassTone} from './optics';
import {Mirror, type Host} from './mirror';
import {Painter} from './painter';
import {BLUR_FS, COPY_FS, GLASS_FS, MAX_SHAPES, QUAD_VS} from './shaders';

export interface GlassShape {x: number; y: number; w: number; h: number; radius: number}
/** Any shape at all, as the distance to its edge in px: positive outside, `scale` values to a px, with a margin around the element. */
export interface GlassMask {data: Float32Array; w: number; h: number; scale: number; margin: number; /** Half the thickness of its strokes, in px. */ half: number}
export interface GlassOptions {
  /** Glass cut to a shape of its own, such as letters, instead of a rounded rectangle. */
  mask?: GlassMask;
  /** Corner radius in px, `capsule`, or `css` to follow `--lg-radius` in every frame. */
  radius?: number | 'capsule' | 'css';
  /** How far a corner reaches along the sides, in radii. 1.1 by default. */
  smoothing?: number;
  optics?: GlassOptics;
  /** What `optics` turns into as the glass grows from the height of a bar to that of a panel, or as `--lg-thick` goes from 0 to 1 where that is set. */
  grown?: GlassOptics;
  /** Several shapes drawn as one liquid surface, in the element's own coordinates. At most 8. */
  shapes?: () => GlassShape[];
  /** Distance at which those shapes start to flow together. */
  spacing?: number;
  /** Leave out rim light, edge and shadow, as for bars and sidebars that meet the window edge. */
  flat?: boolean;
  /** Casts a visible shadow, as menus and alerts do. */
  raised?: boolean;
  /** Black at the top that clears towards the bottom, as on Siri's glass: where it starts to clear, and how much light passes at the bottom. Both 0 to 1. */
  shade?: [start: number, through: number, bright?: number];
  /** Siri's orb. Centre and radius are in the element's own coordinates, `level` is how loud the voice is, 0 to 1, and `time` is in seconds. */
  orb?: () => {x: number; y: number; r: number; level: number; time: number};
}
export interface GlassHandle {update(options: GlassOptions): void; destroy(): void}

interface Capture {
  texElementSubImage2D(target: number, level: number, x: number, y: number, el: Element): void;
}
interface Stage extends HTMLCanvasElement {
  requestPaint(): void;
  getElementImageDefaultSize(el: Element): {width: number; height: number};
  onpaint: ((e: Event & {changedElements?: Element[]}) => void) | null;
}
/** How far the rim of glass this high looks inwards, in px: 24 at 48, 34 at 60 and 51 at 88. */
const bevel = (height: number) => Math.min(60, 0.58 * height, Math.max(0.42 * height, 0.857 * height - 17));
/** Reach of the fully scattered light. The screenshots only show that it is at least this wide. */
const SCATTER = 32;
type RGB = [number, number, number];
interface Program {p: WebGLProgram; u: (n: string) => WebGLUniformLocation | null}
interface Surface {
  el: HTMLElement; host: HTMLElement; options: GlassOptions; canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D;
  glow: number; even: boolean; glowAt: [number, number]; at: [number, number];
  /** Where and how it was last drawn, and whether its options changed since. */
  mark: string; fresh: boolean;
  /** The shape it is cut to, once the GPU has it. */
  cut?: {data: Float32Array; tex: WebGLTexture};
  /** The painted page is still right around it. */
  clean: boolean;
  /** Something behind it changed, and the new picture of the page may still be on its way. */
  wait: boolean;
}
/** An element that is changing without affecting others, and where it was last seen. */
interface Hot {/** Frames to go. */ left: number; rect?: Box; w: number; h: number;
}
interface Box {x: number; y: number; r: number; b: number}
/** A surface as it stands this frame. */
interface Frame {
  /** 0 for a bar, 1 for a menu, if the page decides. */ thick?: number;
  s?: Surface; host: Host; rect: Box; clip: Box; w: number; h: number; scale: number; alpha: number; order: number;
  shapes: GlassShape[]; dark: number; tint: RGB; colour?: RGB; covered: boolean;
  /** Needs drawing. */
  go: boolean;
}

/** Room around a surface for its shadow. */
const PAD = 32;
/** Where something changed, and which layer it lies on if that is not the page itself. */
type Damage = Box & {order?: number};
const within = (a: Box, b: Box) => a.x >= b.x && a.y >= b.y && a.r <= b.r && a.b <= b.b;
const hit = (a: Box, b: Box) => a.x < b.r && b.x < a.r && a.y < b.b && b.y < a.b;
const meet = (a: Box, b: Box): Box => ({x: Math.max(a.x, b.x), y: Math.max(a.y, b.y), r: Math.min(a.r, b.r), b: Math.min(a.b, b.b)});
const box = (r: DOMRect): Box => ({x: r.left, y: r.top, r: r.right, b: r.bottom});
const colour = (v: string): RGB | undefined => {
  const n = v.match(/-?[\d.]+(?:e-?\d+)?/g)?.map(Number);
  if (!n || n.length < 3) return;
  const k = v.startsWith('rgb') ? 255 : 1;
  // `color(srgb r g b)` is what browsers report for color-mix().
  return [n[0] / k, n[1] / k, n[2] / k];
};

class Renderer {
  private live: boolean;
  private mirror?: Mirror;
  private painter?: Painter;
  /** Whichever of the two supplies the page. */
  private source!: Mirror | Painter;
  private surfaces = new Map<HTMLElement, Surface>();
  private layers = new Set<HTMLElement>();
  private programs: Record<'copy' | 'blur' | 'glass', Program>;
  private textures = new Map<Element, {tex: WebGLTexture; w: number; h: number; ready: boolean}>();
  private targets: {tex: WebGLTexture; fb: WebGLFramebuffer}[] = [];
  private order = new Map<Element, number>();
  private clips = new Map<Element, Element[]>();
  /** Size of the scene in device px. The stage is larger by the shadow margin, so that glass as wide as the page still fits. */
  private W = 0;
  private H = 0;
  private raf = 0;
  private until = 0;
  private sorted = 0;
  private stale = true;
  private last = 0;

  constructor(private gl: WebGL2RenderingContext, private stage: Stage) {
    this.live = 'texElementSubImage2D' in gl && typeof stage.requestPaint === 'function';
    stage.setAttribute('content', 'drawable');
    stage.setAttribute('aria-hidden', 'true');
    stage.inert = true;
    stage.className = 'lg-stage';
    stage.style.cssText = 'position:fixed;left:0;top:0;z-index:-2147483648;pointer-events:none;margin:0;border:0;padding:0';
    // Outside <body>, so that observing the page never sees the copy.
    document.documentElement.append(stage);
    this.programs = {copy: this.build(COPY_FS), blur: this.build(BLUR_FS), glass: this.build(GLASS_FS)};
    gl.bindVertexArray(gl.createVertexArray());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.resize();

    if (this.live) {
      this.source = this.mirror = new Mirror(stage);
      stage.onpaint = (e) => this.paint(e.changedElements);
      this.scanLayers(document.body);
      this.mirror.reset();
    } else {
      this.source = this.painter = new Painter(() => this.wake());
      this.scanLayers(document.body);
      for (const t of ['transitionend', 'animationend']) addEventListener(t, () => { this.painter!.invalidate(); this.wake(); }, true);
    }
    const wake = () => this.wake();
    const observer = new MutationObserver((list) => {
      const seen = list.filter((r) => !((r.target as Element).closest?.('.lg-material')));
      if (!seen.length) return;
      for (const r of seen) if (r.type === 'childList') {
        this.stale = true;
        for (const n of r.addedNodes) if (n instanceof Element) this.scanLayers(n);
        for (const n of r.removedNodes) if (n instanceof Element && !n.isConnected) for (const l of this.layers) if (n.contains(l)) { this.layers.delete(l); this.source.setHost(l, false); }
      }
      this.mirror?.mutate(seen);
      if (seen.every((r) => r.attributeName === 'style')) for (const e of new Set(seen.map((r) => r.target as Element))) { this.painter?.forget(e); this.touch(e); }
      else { this.painter?.invalidate(); this.wake(); }
    });
    observer.observe(document.body, {subtree: true, childList: true, characterData: true, attributes: true});
    addEventListener('scroll', (e) => { if (e.target instanceof Element) { this.mirror?.scrolled(e.target); this.touch(e.target); } else this.wake(); }, {capture: true, passive: true});
    addEventListener('resize', () => { this.resize(); this.wake(); });
    for (const t of ['input', 'change']) addEventListener(t, (e) => { if (e.target instanceof Element) this.mirror?.value(e.target); this.wake(); }, true);
    addEventListener('load', wake, true);
    // What moves is looked up in every frame, see `tick`.
    for (const t of ['transitionrun', 'animationstart']) addEventListener(t, () => this.nudge(), true);
    document.fonts?.addEventListener('loadingdone', wake);
    document.addEventListener('visibilitychange', wake);
    stage.addEventListener('webglcontextlost', (e) => e.preventDefault());
    stage.addEventListener('webglcontextrestored', () => { renderer = undefined; });
  }

  private build(fs: string): Program {
    const {gl} = this, p = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, QUAD_VS], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(`Liquid Glass shader: ${gl.getShaderInfoLog(s)}`);
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    const at = new Map<string, WebGLUniformLocation | null>();
    return {p, u: (n) => { if (!at.has(n)) at.set(n, gl.getUniformLocation(p, n)); return at.get(n)!; }};
  }

  private scanLayers(root: Element) {
    for (const el of [root, ...root.querySelectorAll('[data-lg-layer]')]) if (el instanceof HTMLElement && el.hasAttribute('data-lg-layer') && !this.layers.has(el)) {
      this.layers.add(el);
      this.source.setHost(el, true);
    }
  }

  private resize() {
    const {gl, stage} = this, w = Math.max(1, Math.round(innerWidth * devicePixelRatio)), h = Math.max(1, Math.round(innerHeight * devicePixelRatio));
    if (this.W === w && this.H === h && this.targets.length) return;
    this.W = w; this.H = h;
    const m = Math.ceil(PAD * 2 * devicePixelRatio);
    stage.width = w + m; stage.height = h + m;
    // The same scale as the page, so that layers are captured one to one.
    stage.style.width = `${((w + m) * innerWidth) / w}px`; stage.style.height = `${((h + m) * innerHeight) / h}px`;
    for (const t of this.targets) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); }
    // 0 accumulates the scene. 1 and 2 are scratch for the direct image, 3 and 4 for the scattered one.
    this.targets = [0, 1, 2, 3, 4].map(() => {
      const tex = this.texture(w, h), fb = gl.createFramebuffer()!;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      return {tex, fb};
    });
  }
  private texture(w: number, h: number) {
    const {gl} = this, tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return tex;
  }

  attach(el: HTMLElement, options: GlassOptions): GlassHandle {
    const canvas = document.createElement('canvas');
    canvas.style.cssText = `position:absolute;left:${-PAD}px;top:${-PAD}px;width:calc(100% + ${PAD * 2}px);height:calc(100% + ${PAD * 2}px);max-width:none;pointer-events:none`;
    el.append(canvas);
    const s: Surface = {el, host: el.parentElement!, options, canvas, ctx: canvas.getContext('2d')!, glow: 0, even: false, glowAt: [0, 0], at: [-PAD, -PAD], mark: '', fresh: true, clean: false, wait: true};
    this.surfaces.set(el, s);
    this.source.setHost(s.host, true);
    this.stale = true;
    this.wake();
    return {
      update: (o) => { s.options = o; s.fresh = true; this.nudge(); },
      destroy: () => {
        this.surfaces.delete(el);
        if (s.cut) this.gl.deleteTexture(s.cut.tex);
        canvas.remove();
        if (![...this.surfaces.values()].some((x) => x.host === s.host)) this.source.setHost(s.host, false);
        this.stale = true;
        this.wake();
      },
    };
  }

  /** Everything may have changed. Draws all glass for a few frames, and once more when the page has come to rest. */
  wake() { this.all = 3; this.owed = true; this.nudge(); }
  /** Only this element changed. Glass it does not come near keeps what it shows. */
  private touch(el: Element) {
    const h = this.hot.get(el);
    if (h) h.left = 3; else this.hot.set(el, {left: 3, w: -1, h: -1});
    this.owed = true;
    this.nudge();
  }
  private nudge() {
    this.until = performance.now() + 250;
    if (!this.raf) { this.raf = 1; drawFrame(this.tick); }
  }
  private all = 0;
  private hot = new Map<Element, Hot>();
  /** Something moved since everything was last drawn. */
  private owed = false;
  private known = '';
  /** The parts of the page that the painter has up to date. */
  private seen: Box[] = [];
  private tick = (now: number) => {
    this.raf = 0;
    const targets = new Set<Element>();
    for (const a of document.getAnimations()) if (a.playState === 'running' && a.effect?.getComputedTiming().endTime !== Infinity) { const e = (a.effect as KeyframeEffect).target; if (e) targets.add(e); }
    for (const e of targets) { this.painter?.forget(e); this.touch(e); }
    const busy = now < this.until || this.source.hasMedia || targets.size > 0;
    this.source.measure();
    // Whenever a movement ends, one full round makes up for anything it did elsewhere.
    let full = this.all-- > 0 || this.source.hasMedia || (!busy && this.owed);
    if (!busy) this.owed = false;
    const damage: Damage[] = [];
    for (const [e, h] of this.hot) {
      if (!e.isConnected || h.left-- <= 0) { this.hot.delete(e); continue; }
      const b = box(e.getBoundingClientRect()), w = (e as HTMLElement).offsetWidth ?? 0, k = (e as HTMLElement).offsetHeight ?? 0;
      // A new size moves whatever comes after it, and something without one can only be judged by its contents.
      if (h.w >= 0 && (h.w !== w || h.h !== k) && !/absolute|fixed/.test(getComputedStyle(e).position) || !w || !k) full = true;
      // What lies on glass can only be seen by the glass above it.
      let on: Element | null = e; while (on && !this.order.has(on)) on = on.parentElement;
      const order = on ? this.order.get(on) : undefined;
      damage.push({...b, order}); if (h.rect) damage.push({...h.rect, order});
      h.rect = b; h.w = w; h.h = k;
    }
    this.collect();
    this.pick(full, damage);
    // The browser reports changes to the copy only when asked in the same frame.
    if (this.live) this.stage.requestPaint(); else if (this.frames.some((f) => f.go)) this.paint();
    if (!busy) for (const s of this.surfaces.values()) s.wait = false;
    // Looking around above may have asked for another frame already.
    if (busy && !document.hidden && !this.raf) { this.raf = 1; drawFrame(this.tick); }
  };
  /** Decides which glass to draw: what changed itself, what something changed behind, and all that overlaps those. */
  private pick(full: boolean, damage: Damage[]) {
    const {frames} = this, known = frames.map((f) => f.order).join();
    if (known !== this.known) { this.known = known; full = true; }
    if (full) this.seen = []; else for (const d of damage) if (d.order === undefined) this.seen = this.seen.filter((b) => !hit(b, d));
    for (const f of frames) {
      const {s} = f;
      f.go = full;
      if (!s) continue;
      const mark = JSON.stringify([f.rect, f.clip, f.w, f.h, f.alpha, f.dark, f.tint, f.colour, f.shapes, f.thick]), reach = (s.options.optics?.diffusion ? 100 : 48);
      const near = {x: f.rect.x - reach, y: f.rect.y - reach, r: f.rect.r + reach, b: f.rect.b + reach}, touched = full || damage.some((b) => (b.order === undefined || b.order < f.order) && hit(b, near));
      // Glass that moves over a part of the page that is painted already has what it needs.
      if (touched || mark !== s.mark) { s.clean = !touched && this.seen.some((b) => within(meet(f.rect, f.clip), b)); s.wait = true; }
      f.go = touched || s.fresh || s.glow > 0 || s.host.dataset.pressed !== undefined || s.host.dataset.glow !== undefined || mark !== s.mark;
      s.mark = mark;
    }
    if (!full) this.spread();
  }
  private spread() {
    const {frames} = this;
    for (let more = true; more;) {
      more = false;
      for (const a of frames) if (a.go) for (const b of frames) if (!b.go && hit(a.rect, b.rect)) b.go = more = true;
    }
  }

  /** Paint order: z-index of every ancestor first, document order second. */
  private sort() {
    const now = performance.now();
    if (!this.stale && now - this.sorted < 150) return;
    this.stale = false; this.sorted = now;
    const list = [...new Set([...[...this.surfaces.values()].map((s) => s.host), ...this.layers])].filter((e) => e.isConnected);
    this.clips.clear(); this.order.clear();
    const paths = new Map<Element, [number, Element][]>();
    for (const e of list) {
      const path: [number, Element][] = [], clips: Element[] = [];
      for (let p: Element | null = e; p && p !== document.documentElement; p = p.parentElement) {
        const c = getComputedStyle(p);
        if (c.zIndex !== 'auto') path.unshift([Number(c.zIndex), p]);
        if (p !== e && p !== document.body && c.overflow !== 'visible' && c.display !== 'contents') clips.push(p);
      }
      paths.set(e, path); this.clips.set(e, clips);
    }
    const before = (a: Element, b: Element) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
    list.sort((a, b) => {
      const x = paths.get(a)!, y = paths.get(b)!;
      for (let i = 0; i < Math.max(x.length, y.length); i++) {
        if (x[i]?.[1] === y[i]?.[1]) continue;
        const d = (x[i]?.[0] ?? 0) - (y[i]?.[0] ?? 0);
        return d || before(a, b);
      }
      return before(a, b);
    });
    list.forEach((e, i) => this.order.set(e, i));
  }

  private frames: Frame[] = [];
  private collect() {
    this.sort();
    const view: Box = {x: 0, y: 0, r: innerWidth, b: innerHeight}, out: Frame[] = [];
    const hosts = this.source.hosts;
    const visible = (el: HTMLElement, host: Element) => {
      const r = box(el.getBoundingClientRect());
      if (r.r - r.x < 1 || r.b - r.y < 1) return;
      let clip = view;
      for (const c of this.clips.get(host) ?? []) clip = meet(clip, box(c.getBoundingClientRect()));
      // The shadow reaches further than the glass.
      return hit({x: r.x - PAD, y: r.y - PAD, r: r.r + PAD, b: r.b + PAD}, clip) ? {rect: r, clip} : undefined;
    };
    for (const s of this.surfaces.values()) {
      const v = visible(s.el, s.host);
      if (!v) continue;
      const c = getComputedStyle(s.el), seen = Number(c.opacity) * Number(getComputedStyle(s.host).opacity);
      // New glass is drawn once before it fades in, or what lies on it would show up first.
      if ((seen < 0.01 && !s.fresh) || c.visibility === 'hidden') continue;
      const alpha = Math.max(0.01, seen);
      const w = s.el.offsetWidth, h = s.el.offsetHeight;
      if (!w || !h) continue;
      const r = s.options.radius ?? 'capsule';
      const shapes = s.options.shapes?.().slice(0, MAX_SHAPES) ?? [{x: 0, y: 0, w, h, radius: r === 'capsule' ? 1e4 : r === 'css' ? parseFloat(c.getPropertyValue('--lg-radius')) || 0 : r}];
      const tint = c.getPropertyValue('--lg-tint-rgb').trim().split(/[\s,]+/).map((n) => Number(n) / 255) as RGB;
      out.push({s, host: hosts.get(s.host) ?? {el: s.host, w, h}, ...v, w, h, thick: s.options.grown && c.getPropertyValue('--lg-thick') ? Number(c.getPropertyValue('--lg-thick')) : undefined, scale: (v.rect.r - v.rect.x) / w, alpha, order: this.order.get(s.host) ?? 0, shapes,
        dark: Number(c.getPropertyValue('--lg-dark')) || 0, tint: tint.length === 3 ? tint : [0.98, 0.98, 0.988], colour: s.el.hasAttribute('data-tinted') ? colour(c.color) : undefined, covered: false, go: true});
    }
    for (const el of this.layers) {
      const v = visible(el, el), alpha = v ? Number(getComputedStyle(el).opacity) : 0, host = hosts.get(el);
      if (v && host && alpha > 0.01) out.push({host, ...v, w: host.w, h: host.h, scale: 1, alpha, order: this.order.get(el) ?? 0, shapes: [], dark: 0, tint: [0, 0, 0], covered: false, go: true});
    }
    out.sort((a, b) => a.order - b.order);
    for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length && !out[i].covered; j++) if (out[j].s && hit(out[i].rect, out[j].rect)) out[i].covered = true;
    {
      const need = new Set(out.filter((f) => f.covered).map((f) => f.host));
      for (const h of this.source.hosts.values()) {
        const had = h.layer;
        this.source.setLayer(h, need.has(h));
        if (had && !h.layer) { const t = this.textures.get(had); if (t) this.gl.deleteTexture(t.tex); this.textures.delete(had); }
      }
    }
    this.frames = out;
  }

  private use(name: 'copy' | 'blur' | 'glass') { const p = this.programs[name]; this.gl.useProgram(p.p); return p.u; }
  private target(i: number | null, w: number, h: number, x = 0, y = 0) {
    this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, i === null ? null : this.targets[i].fb);
    this.gl.viewport(x, y, w, h);
  }
  private quad() { this.gl.drawArrays(this.gl.TRIANGLE_STRIP, 0, 4); }

  private upload(el: Element) {
    const {gl, stage} = this;
    let size: {width: number; height: number};
    try { size = stage.getElementImageDefaultSize(el); } catch { return; }
    const w = Math.ceil(size.width), h = Math.ceil(size.height);
    if (!w || !h) return;
    let t = this.textures.get(el);
    if (!t || t.w !== w || t.h !== h) {
      if (t) gl.deleteTexture(t.tex);
      this.textures.set(el, (t = {tex: this.texture(w, h), w, h, ready: false}));
    }
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    try { (gl as unknown as Capture).texElementSubImage2D(gl.TEXTURE_2D, 0, 0, 0, el); t.ready = true; } catch { /* Not laid out yet. It is reported as changed again once it is. */ }
  }

  private send(c: HTMLCanvasElement) {
    const {gl} = this, t = this.textures.get(c);
    if (t?.w === c.width && t.h === c.height) gl.bindTexture(gl.TEXTURE_2D, t.tex);
    else { if (t) gl.deleteTexture(t.tex); this.textures.set(c, {tex: this.texture(c.width, c.height), w: c.width, h: c.height, ready: true}); }
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, c);
  }

  private paint(changed?: Element[]) {
    const {gl} = this;
    if (gl.isContextLost()) return;
    if (this.painter) {
      const ratio = Math.min(2, devicePixelRatio), glass = this.frames.filter((f) => f.s && f.go);
      // Glass that only changed itself, like Siri's wave, has the page it needs already.
      if (glass.some((f) => !f.s!.clean)) {
        for (const s of this.surfaces.values()) s.clean = false;
        this.seen = glass.map((f) => meet(f.rect, f.clip));
        this.painter.page(ratio, this.seen);
        this.send(this.painter.base);
        for (const f of glass) f.s!.clean = true;
      }
      for (const f of this.frames) if (f.go && f.covered && f.host.layer) { this.painter.layer(f.host, ratio); this.send(f.host.layer as HTMLCanvasElement); }
    } else {
      for (const el of changed ?? []) if (el.isConnected) this.upload(el);
      if (changed?.length) { for (const f of this.frames) if (f.s?.wait || !f.s) f.go = true; this.spread(); }
    }
    const page = this.textures.get(this.source.base), draw = this.frames.filter((f) => f.go);
    if (!page?.ready || !draw.length) return;
    const now = performance.now(), dt = Math.min(0.05, (now - this.last) / 1000), {W, H} = this, dpr = W / innerWidth;
    this.last = now;
    gl.disable(gl.SCISSOR_TEST);
    this.target(0, W, H);
    gl.disable(gl.BLEND);
    // Only the part some glass can see.
    const M = 130, seen = draw.reduce((a, f) => ({x: Math.min(a.x, f.rect.x), y: Math.min(a.y, f.rect.y), r: Math.max(a.r, f.rect.r), b: Math.max(a.b, f.rect.b)}), {x: 1e5, y: 1e5, r: 0, b: 0});
    this.scissor({x: seen.x - M, y: seen.y - M, r: seen.r + M, b: seen.b + M}, dpr, H);
    this.layerQuad(page.tex, {x: 0, y: 0, r: innerWidth, b: innerHeight}, 1);
    gl.disable(gl.SCISSOR_TEST);
    gl.enable(gl.BLEND);
    for (const f of draw) {
      f.go = false;
      if (f.s && f.s.el.isConnected) { this.surface(f, f.s, dpr, dt); f.s.fresh = false; }
      const t = f.covered && f.host.layer && this.textures.get(f.host.layer);
      if (!t || !t.ready) continue;
      this.target(0, W, H);
      this.scissor(f.clip, dpr, H);
      const r = f.host.el.getBoundingClientRect();
      this.layerQuad(t.tex, box(r), f.s ? 1 : f.alpha);
      gl.disable(gl.SCISSOR_TEST);
    }
    this.flush();
  }

  /** Finished surfaces waiting in the default framebuffer. Copying them out together costs one snapshot of it instead of one each. */
  private atlas: {s: Surface; x: number; y: number; w: number; h: number}[] = [];
  private shelf = {x: 0, y: 0, h: 0};
  private reserve(w: number, h: number): [number, number] {
    const {shelf, stage} = this;
    if (shelf.x + w > stage.width) { shelf.y += shelf.h; shelf.x = shelf.h = 0; }
    if (shelf.y + h > stage.height) this.flush();
    const at: [number, number] = [shelf.x, shelf.y];
    shelf.x += w; shelf.h = Math.max(shelf.h, h);
    return at;
  }
  private flush() {
    const {gl, stage, shelf} = this;
    for (const {s, x, y, w, h} of this.atlas) {
      if (s.canvas.width !== w || s.canvas.height !== h) { s.canvas.width = w; s.canvas.height = h; } else s.ctx.clearRect(0, 0, w, h);
      s.ctx.drawImage(stage, x, y, w, h, 0, 0, w, h);
    }
    this.atlas = [];
    shelf.x = shelf.y = shelf.h = 0;
    this.target(null, stage.width, stage.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }
  private scissor(c: Box, dpr: number, H: number) {
    // Row 0 of the scene is its top.
    const x = Math.max(0, Math.floor(c.x * dpr)), y = Math.max(0, Math.floor(c.y * dpr));
    this.gl.enable(this.gl.SCISSOR_TEST);
    this.gl.scissor(x, y, Math.max(0, Math.ceil(c.r * dpr) - x), Math.max(0, Math.min(H, Math.ceil(c.b * dpr)) - y));
  }
  private layerQuad(tex: WebGLTexture, r: Box, alpha: number) {
    const {gl} = this, u = this.use('copy');
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform4f(u('uRect'), r.x, r.y, r.r - r.x, r.b - r.y);
    gl.uniform4f(u('uClip'), 2 / innerWidth, 2 / innerHeight, -1, -1);
    gl.uniform1f(u('uAlpha'), alpha);
    this.quad();
  }

  /** Blurs a region of the scene. Returns the scratch texture and how screen px map into it. */
  private blur(region: Box, sigma: number, a: number) {
    const {gl, W, H} = this;
    const reach = Math.ceil(sigma * 3) + 2;
    const r = meet({x: Math.floor(region.x) - reach, y: Math.floor(region.y) - reach, r: Math.ceil(region.r) + reach, b: Math.ceil(region.b) + reach}, {x: 0, y: 0, r: W, b: H});
    if (sigma < 0.3 || r.r <= r.x || r.b <= r.y) return {tex: this.targets[0].tex, x: 0, y: 0, w: W, h: H};
    const u = this.use('blur');
    gl.disable(gl.BLEND);
    gl.uniform4f(u('uRect'), 0, 0, 1, 1);
    gl.uniform4f(u('uClip'), 2, 2, -1, -1);
    let src = 0, sx = r.x, sy = r.y, w = r.r - r.x, h = r.b - r.y, k = 1;
    const pass = (dw: number, dh: number, dx: number, dy: number, s: number) => {
      const dst = src === a ? a + 1 : a;
      this.target(dst, dw, dh);
      gl.bindTexture(gl.TEXTURE_2D, this.targets[src].tex);
      gl.uniform4f(u('uSrc'), sx / W, sy / H, w / W, h / H);
      gl.uniform4f(u('uBounds'), (sx + 0.5) / W, (sy + 0.5) / H, (sx + w - 0.5) / W, (sy + h - 0.5) / H);
      gl.uniform2f(u('uDir'), dx / W, dy / H);
      gl.uniform1f(u('uSigma'), s);
      this.quad();
      src = dst; sx = sy = 0; w = dw; h = dh;
    };
    // Halve until the kernel is small.
    while (sigma / k > 5 && w > 8 && h > 8) { pass(Math.ceil(w / 2), Math.ceil(h / 2), 0, 0, 0); k *= 2; }
    pass(w, h, 1, 0, sigma / k);
    pass(w, h, 0, 1, sigma / k);
    gl.enable(gl.BLEND);
    return {tex: this.targets[src].tex, x: r.x, y: r.y, w, h, sw: r.r - r.x, sh: r.b - r.y};
  }

  private surface(f: Frame, s: Surface, dpr: number, dt: number) {
    const {gl, stage, W, H} = this, side = f.shapes.length ? Math.max(...f.shapes.map((q) => Math.min(q.w, q.h))) : 0;
    const big = Math.min(1, Math.max(0, (side - 64) / 40)), depth = f.thick !== undefined ? f.thick : s.options.raised ? 1 : s.options.grown ? big * big * (3 - 2 * big) : 0;
    const thin = s.options.optics ?? opticsAt(0.5), o = s.options.grown && depth ? mixOptics(thin, s.options.grown, depth) : thin;
    const inside = meet(f.rect, f.clip);
    const region = {x: inside.x * dpr, y: inside.y * dpr, r: inside.r * dpr, b: inside.b * dpr};
    const back = this.blur(region, o.frost * f.scale * dpr, 1);
    const vivid = o.vivid * f.dark, wide = o.diffusion > 0 ? this.blur(region, (SCATTER - 16 * vivid) * f.scale * dpr, 3) : null;

    const all = s.host.dataset.glow !== undefined, pressed = all || s.host.dataset.pressed !== undefined;
    if (pressed) s.even = all;
    if (pressed) s.glowAt = [parseFloat(s.host.style.getPropertyValue('--lg-px')) || f.w / 2, parseFloat(s.host.style.getPropertyValue('--lg-py')) || f.h / 2];
    s.glow += ((pressed ? 1 : 0) - s.glow) * (1 - Math.exp(-dt * (pressed ? 35 : 8)));
    if (s.glow > 0.004 && !pressed) this.nudge(); else if (!pressed) s.glow = 0;

    const u = this.use('glass');
    const shapes = f.shapes.length ? f.shapes : [{x: -999, y: -999, w: 1, h: 1, radius: 0}];
    const box4 = new Float32Array(MAX_SHAPES * 4), corner = new Float32Array(MAX_SHAPES * 2);
    const lens = o.lens > 0, knob = lens && !o.dispersion;
    let half = Infinity;
    shapes.forEach((q, i) => {
      const c = knob ? {extent: -1, n: 2} : continuousCorner(q.w, q.h, q.radius, s.options.smoothing);
      box4.set([q.x + q.w / 2, q.y + q.h / 2, q.w / 2, q.h / 2], i * 4);
      corner.set([c.extent, c.n], i * 2);
      half = Math.min(half, q.w / 2, q.h / 2);
    });
    const mask = s.options.mask;
    if (mask) {
      half = mask.half;
      gl.activeTexture(gl.TEXTURE2);
      if (s.cut?.data !== mask.data) {
        s.cut ??= {data: mask.data, tex: gl.createTexture()!}; s.cut.data = mask.data;
        gl.bindTexture(gl.TEXTURE_2D, s.cut.tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, mask.w, mask.h, 0, gl.RED, gl.FLOAT, mask.data);
        for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      } else gl.bindTexture(gl.TEXTURE_2D, s.cut.tex);
      gl.activeTexture(gl.TEXTURE0);
    }
    gl.uniform1i(u('uMask'), mask ? 2 : 0);
    gl.uniform3f(u('uCut'), mask ? mask.scale / mask.w : 0, mask ? mask.scale / mask.h : 0, mask?.margin ?? 0);
    const flat = s.options.flat, mix = (a: number, b: number) => a + (b - a) * f.dark;
    // Glass too small for the full bend gets a proportionally smaller one.
    const small = Math.min(1, half / 24), tone = (k: keyof GlassTone) => mix(o.light[k], o.dark[k]);
    gl.uniform4fv(u('uShape'), box4);
    gl.uniform2fv(u('uCorner'), corner);
    gl.uniform1i(u('uCount'), shapes.length);
    gl.uniform1f(u('uMerge'), 4.35 * Math.sqrt(s.options.spacing ?? 0));
    gl.uniform2f(u('uCentre'), f.w / 2, f.h / 2);
    if (lens) gl.uniform2f(u('uBend'), o.refraction * small, Math.max(0.01, o.falloff * small));
    else gl.uniform2f(u('uBend'), flat ? 0 : o.refraction * bevel(half * 2), Math.max(0.01, Math.min(half * o.share, o.falloff)));
    gl.uniform1f(u('uDiffusion'), wide ? o.diffusion : 0);
    gl.uniform1f(u('uDispersion'), o.dispersion);
    gl.uniform1f(u('uVivid'), wide ? vivid : 0);
    gl.uniform1f(u('uMagnify'), o.magnify);
    gl.uniform3f(u('uTone'), tone('gain'), tone('lift') / 255, tone('saturation'));
    gl.uniform4f(u('uTint'), ...f.tint, o.wash);
    gl.uniform4f(u('uColour'), ...(f.colour ?? ([0, 0, 0] as RGB)), f.colour ? 0.92 : 0);
    if (flat || mask) gl.uniform4f(u('uEdge'), 0, 0, 0, 0);
    else gl.uniform4f(u('uEdge'), knob ? mix(0.5, 0.75) : lens ? 0.12 : f.colour ? 0.6 : 1, knob ? 0.15 : lens ? 0.24 : mix(0.21, 0) * o.shadow, knob ? mix(0.12, 0.5) : lens ? 0.6 : mix(0.95, 1.3), lens ? 1 : 0);
    gl.uniform3f(u('uRim'), mix(0.11, 0.235) * o.rim, mix(0.4, 0.16) * o.rim, o.rim);
    gl.uniform1f(u('uLens'), o.lens);
    gl.uniform1f(u('uShadow'), flat ? 0 : lens ? mix(0.075, 0.2) : (0.006 + depth * (s.options.raised ? mix(0.044, 0.114) : 0.016)) * o.shadow);
    gl.uniform2f(u('uDepth'), flat || lens || f.colour || !o.shadow ? 0 : 1 - depth, flat || lens || !s.options.raised ? 0 : depth);
    gl.uniform1f(u('uDark'), f.dark);
    const shade = s.options.shade ?? [0, -1];
    gl.uniform3f(u('uShade'), shade[0], shade[1], shade[2] ?? shade[1]);
    const orb = s.options.orb?.();
    gl.uniform4f(u('uOrb'), orb?.x ?? 0, orb?.y ?? 0, orb?.r ?? 0, orb?.level ?? 0);
    gl.uniform1f(u('uTime'), orb?.time ?? 0);
    gl.uniform4f(u('uGlow'), s.glowAt[0], s.glowAt[1], s.glow, s.even ? 1 : f.colour ? 3 : o.shadow ? 0 : 2);
    gl.uniform1i(u('uTex'), 0);
    gl.uniform1i(u('uWide'), 1);
    const place = (b: NonNullable<typeof back>, map: string, bounds: string) => {
      const kx = b.sw ? b.w / b.sw : 1, ky = b.sh ? b.h / b.sh : 1;
      gl.uniform4f(u(map), (f.scale * dpr * kx) / W, ((f.rect.b - f.rect.y) / f.h) * dpr * ky / H, ((f.rect.x * dpr - b.x) * kx) / W, ((f.rect.y * dpr - b.y) * ky) / H);
      gl.uniform4f(u(bounds), 0.5 / W, 0.5 / H, (b.w - 0.5) / W, (b.h - 0.5) / H);
      gl.bindTexture(gl.TEXTURE_2D, b.tex);
    };
    if (wide) { gl.activeTexture(gl.TEXTURE1); place(wide, 'uWideMap', 'uWideBounds'); gl.activeTexture(gl.TEXTURE0); }
    place(back, 'uMap', 'uBounds');
    // Land the canvas on whole device pixels, or the browser would resample it and smear the hairlines.
    const snap = (at: number) => (Math.abs(f.scale - 1) < 1e-3 ? Math.round(at * dpr) / dpr - at : 0);
    const ox = snap(f.rect.x - PAD) - PAD, oy = snap(f.rect.y - PAD) - PAD;
    if (Math.abs(ox - s.at[0]) + Math.abs(oy - s.at[1]) > 0.02) { s.at = [ox, oy]; s.canvas.style.left = `${ox}px`; s.canvas.style.top = `${oy}px`; }
    gl.uniform4f(u('uRect'), ox, oy, f.w + PAD * 2, f.h + PAD * 2);

    // Into the element's own canvas. The default framebuffer is upside down compared to the scene.
    const pw = Math.round((f.w + PAD * 2) * dpr), ph = Math.round((f.h + PAD * 2) * dpr), fit = Math.min(1, stage.width / pw, stage.height / ph), SH = stage.height, cw = Math.round(pw * fit), ch = Math.round(ph * fit);
    const [ax, ay] = this.reserve(cw, ch);
    this.target(null, cw, ch, ax, SH - ay - ch);
    const clip = (x: number, y: number, w: number, h: number) => gl.uniform4f(u('uClip'), 2 / w, -2 / h, -1 - (2 * x) / w, 1 + (2 * y) / h);
    clip(ox, oy, f.w + PAD * 2, f.h + PAD * 2);
    gl.uniform1f(u('uPx'), dpr * fit);
    gl.uniform1f(u('uAlpha'), 1);
    this.quad();
    this.atlas.push({s, x: ax, y: ay, w: cw, h: ch});

    // And into the scene, for whatever glass lies on top of this one.
    if (f.covered) {
      this.target(0, W, H);
      this.scissor(f.clip, dpr, H);
      const sy = (f.rect.b - f.rect.y) / f.h;
      gl.uniform4f(u('uClip'), (2 * f.scale) / innerWidth, (2 * sy) / innerHeight, (2 * f.rect.x) / innerWidth - 1, (2 * f.rect.y) / innerHeight - 1);
      gl.uniform1f(u('uPx'), f.scale * dpr);
      gl.uniform1f(u('uAlpha'), f.alpha);
      if (back.tex === this.targets[0].tex) {
        // Unblurred glass samples the scene it is about to be drawn into, so it reads from a copy.
        gl.bindTexture(gl.TEXTURE_2D, this.targets[1].tex);
        gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, W, H);
      }
      this.quad();
      gl.disable(gl.SCISSOR_TEST);
    }
  }

}

let renderer: Renderer | undefined | null;
/** The one renderer all glass and effects draw with, or null without WebGL2. */
export function shared(): Renderer | null {
  if (renderer === undefined) {
    const stage = document.createElement('canvas') as Stage;
    const gl = stage.getContext('webgl2', {alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance'});
    renderer = gl ? new Renderer(gl, stage) : null;
    if (!gl) document.documentElement.classList.add('lg-no-gpu');
  }
  return renderer;
}

/** Whether this browser can draw the glass at all. */
export const supportsRefraction = () => !!shared();

/**
 * Turns an element into glass. It should be an empty, absolutely positioned layer
 * behind its siblings: its parent's other children are treated as lying on the glass.
 */
export function attachGlass(el: HTMLElement, options: GlassOptions = {}): GlassHandle {
  return shared()?.attach(el, options) ?? {update() {}, destroy() {}};
}

/** Call after a change the page cannot announce by itself, such as drawing into a canvas behind the glass. */
export const refreshGlass = () => shared()?.wake();
