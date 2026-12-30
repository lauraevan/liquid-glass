/**
 * A silent copy of the page, split into layers, that lives inside the renderer's
 * canvas so HTML-in-Canvas can hand it to the GPU. The real page stays on screen.
 *
 * The base layer is the page with every glass host emptied out. What a host
 * contains becomes a layer of its own, made only while another piece of glass
 * lies on top of it. Hosts keep their measured size, so nothing moves.
 */
const SKIP = new Set(['SCRIPT', 'STYLE', 'LINK', 'NOSCRIPT', 'TEMPLATE', 'IFRAME', 'OBJECT', 'EMBED']);
const DROP = /^(id|name|for|autofocus|autoplay|on.*|data-autofocus|popover)$/;
type Styled = HTMLElement | SVGElement;

const force = (el: Styled, css: Record<string, string>) => { for (const k in css) el.style.setProperty(k, css[k], 'important'); };

export interface Host {el: HTMLElement; w: number; h: number; layer?: HTMLElement}

/** The rules that go by an id, once more for the copy, which cannot have ids of its own: `getElementById` might find it. */
function idRules(rules: CSSRuleList): string {
  let out = '';
  for (const r of rules) {
    if (r instanceof CSSStyleRule) {
      if (!r.selectorText.includes('#')) continue;
      // `:is` with an id in it keeps the rule as strong as it was.
      const to = r.selectorText.replace(/"[^"]*"|'[^']*'|#((?:[\w-]|[^\0-\x7f]|\\.)+)/g, (all, id?: string) => (id ? `:is([data-lg-id="${id}"], #lg-none)` : all));
      if (to !== r.selectorText) out += to + r.cssText.slice(r.selectorText.length);
    } else if ('cssRules' in r && !(r instanceof CSSKeyframesRule)) {
      const inner = idRules((r as CSSGroupingRule).cssRules);
      if (inner) out += `${r.cssText.slice(0, r.cssText.indexOf('{'))}{${inner}}`;
    }
  }
  return out;
}

export class Mirror {
  readonly base = document.createElement('div');
  readonly hosts = new Map<Element, Host>();
  private body = document.createElement('div');
  private clones = new Map<Node, Node>();
  /** Copies of a layer's ancestors. They have no box and exist only so that selectors and inheritance still match. */
  private chains = new Map<Element, Set<Styled>>();
  private media = new Map<HTMLCanvasElement | HTMLVideoElement, HTMLCanvasElement>();
  private scrolls = new Set<Element>();
  private ids = document.createElement('style');
  private sheets = -1;

  constructor(private stage: HTMLCanvasElement) {
    this.drawable(this.base);
    this.base.append(this.body);
    stage.append(this.base);
  }

  private drawable(el: HTMLElement) {
    el.setAttribute('drawable', '');
    el.className = 'lg-mirror';
    force(el, {position: 'absolute', left: '0', top: '0', margin: '0', overflow: 'hidden', contain: 'strict'});
  }

  private copyAttributes(from: Element, to: Element) {
    for (const a of [...to.attributes]) if (!from.hasAttribute(a.name)) to.removeAttribute(a.name);
    for (const a of from.attributes) if (!DROP.test(a.name) && to.getAttribute(a.name) !== a.value) to.setAttribute(a.name, a.value);
    if (from.id) to.setAttribute('data-lg-id', from.id); else to.removeAttribute('data-lg-id');
  }

  private shell(el: Element): Element {
    // Custom elements would run their own code again, and radios would steal the selection from the originals.
    if (el instanceof HTMLVideoElement || el instanceof HTMLCanvasElement) return document.createElement('canvas');
    return el.localName.includes('-') ? document.createElement('div') : document.createElementNS(el.namespaceURI, el.localName);
  }

  private fit(host: Host, clone: Styled, content = false) {
    // A layer of the page keeps its background to itself, or it would lie under everything.
    if (!content && host.el.hasAttribute('data-lg-layer')) force(clone, {background: 'none'});
    force(clone, {'box-sizing': 'border-box', width: `${host.w}px`, height: `${host.h}px`, 'min-width': '0', 'max-width': 'none', 'min-height': '0', 'max-height': 'none', flex: 'none', transition: 'none'});
  }

  private copy(node: Node, root = false): Node | null {
    if (node.nodeType === Node.TEXT_NODE) { const t = document.createTextNode(node.nodeValue!); this.clones.set(node, t); return t; }
    if (!(node instanceof Element) || SKIP.has(node.tagName) || node.classList.contains('lg-material')) return null;
    const c = this.shell(node);
    this.copyAttributes(node, c);
    this.clones.set(node, c);
    const host = this.hosts.get(node);
    if (host && !root) { this.fit(host, c as Styled); return c; }
    if (node instanceof HTMLVideoElement || node instanceof HTMLCanvasElement) {
      this.media.set(node, c as HTMLCanvasElement);
      force(c as Styled, {width: `${node.offsetWidth}px`, height: `${node.offsetHeight}px`});
      return c;
    }
    for (const k of node.childNodes) { const x = this.copy(k); if (x) c.append(x); }
    this.value(node);
    if (node.scrollTop || node.scrollLeft) this.scrolls.add(node);
    return c;
  }

  private forget(node: Node) {
    const c = this.clones.get(node);
    this.clones.delete(node);
    if (c) for (const k of node.childNodes) this.forget(k);
    if (this.media.size) this.media.delete(node as HTMLCanvasElement);
    return c;
  }

  value(el: Element) {
    const c = this.clones.get(el);
    if (el instanceof HTMLInputElement && c instanceof HTMLInputElement) {
      if (el.type !== 'file' && c.value !== el.value) c.value = el.value;
      c.checked = el.checked; c.indeterminate = el.indeterminate;
    } else if (el instanceof HTMLTextAreaElement && c instanceof HTMLTextAreaElement) c.value = el.value;
  }
  scrolled(el: Element) { this.scrolls.add(el); }

  /** Rebuilds everything from the live page. */
  reset() {
    this.clones.clear(); this.media.clear(); this.scrolls.clear();
    for (const h of this.hosts.values()) this.drop(h);
    this.copyAttributes(document.body, this.body);
    this.body.replaceChildren(...([...document.body.childNodes].map((n) => this.copy(n)).filter(Boolean) as Node[]));
    this.clones.set(document.body, this.body);
  }

  /** Starts or stops treating an element as a glass host. */
  setHost(el: HTMLElement, on: boolean) {
    const had = this.hosts.get(el);
    if (on === !!had) return;
    if (had) { this.drop(had); this.hosts.delete(el); } else this.hosts.set(el, {el, w: el.offsetWidth, h: el.offsetHeight});
    const old = this.clones.get(el) as ChildNode | undefined;
    if (!old) return;
    this.forget(el);
    const next = el.isConnected ? this.copy(el) : null;
    if (next) old.replaceWith(next); else old.remove();
  }

  /** Gives a host's content its own layer, or takes it away. */
  setLayer(host: Host, on: boolean) {
    if (on === !!host.layer) return;
    if (!on) return this.drop(host);
    const layer = document.createElement('div');
    this.drawable(layer);
    const outer = this.clones.get(host.el);
    const content = this.copy(host.el, true) as Styled;
    // The empty copy in the parent layer stays the one that tracks the host itself.
    if (outer) this.clones.set(host.el, outer);
    let into: Element = layer;
    const up: Element[] = [];
    for (let p = host.el.parentElement; p && p !== document.documentElement; p = p.parentElement) up.unshift(p);
    for (const p of up) {
      const s = p === document.body ? document.createElement('div') : this.shell(p);
      this.copyAttributes(p, s);
      force(s as Styled, {display: 'contents'});
      let set = this.chains.get(p);
      if (!set) this.chains.set(p, (set = new Set()));
      set.add(s as Styled);
      into.append(s); into = s;
    }
    into.append(content);
    let set = this.chains.get(host.el);
    if (!set) this.chains.set(host.el, (set = new Set()));
    set.add(content);
    this.dressContent(host, content);
    force(layer, {width: `${host.w}px`, height: `${host.h}px`});
    host.layer = layer;
    this.stage.append(layer);
  }
  private dressContent(host: Host, c: Styled) {
    const own = host.el.hasAttribute('data-lg-layer');
    this.fit(host, c, true);
    force(c, {position: 'absolute', inset: '0 auto auto 0', margin: '0', transform: 'none', translate: 'none', scale: 'none', opacity: '1', ...(!own && {background: 'none'}), 'box-shadow': 'none', visibility: 'visible'});
  }
  private drop(host: Host) {
    if (!host.layer) return;
    for (const set of this.chains.values()) for (const s of set) if (host.layer.contains(s)) set.delete(s);
    for (const [k, v] of this.clones) if (host.layer.contains(v)) this.clones.delete(k);
    host.layer.remove();
    host.layer = undefined;
  }

  mutate(records: MutationRecord[]) {
    for (const r of records) {
      const t = r.target;
      if (r.type === 'characterData') { const c = this.clones.get(t); if (c) c.nodeValue = t.nodeValue; continue; }
      if (r.type === 'attributes') {
        const el = t as Element, c = this.clones.get(el) as Styled | undefined;
        const host = this.hosts.get(el);
        if (c) {
          this.copyAttributes(el, c);
          if (host) this.fit(host, c);
        }
        for (const s of this.chains.get(el) ?? []) {
          this.copyAttributes(el, s);
          if (host && host.layer?.contains(s)) this.dressContent(host, s); else force(s, {display: 'contents'});
        }
        continue;
      }
      // An emptied host has nothing to update unless its content is being kept.
      const host = this.hosts.get(t as Element);
      let parent = this.clones.get(t) as Element | undefined;
      if (host) parent = host.layer && [...(this.chains.get(host.el) ?? [])].find((s) => host.layer!.contains(s));
      for (const n of r.removedNodes) { if (!n.isConnected || this.clones.get(n)?.parentNode === parent) (this.forget(n) as ChildNode | undefined)?.remove(); }
      if (!parent) continue;
      for (const n of r.addedNodes) {
        if (n.parentNode !== t || this.clones.has(n)) continue;
        const c = this.copy(n);
        if (!c) continue;
        let after = n.nextSibling;
        while (after && this.clones.get(after)?.parentNode !== parent) after = after.nextSibling;
        parent.insertBefore(c, after ? this.clones.get(after)! : null);
      }
    }
  }

  /** Brings sizes, scroll positions and media up to date. Runs once per rendered frame. */
  measure() {
    if (document.styleSheets.length !== this.sheets) {
      let text = '';
      for (const sheet of document.styleSheets) if (sheet.ownerNode !== this.ids) try { text += idRules(sheet.cssRules); } catch { /* from another site, so it cannot be read */ }
      if (text !== this.ids.textContent) this.ids.textContent = text;
      if (text && !this.ids.isConnected) document.head.append(this.ids);
      this.sheets = document.styleSheets.length;
    }
    const b = document.body, r = b.getBoundingClientRect(), s = getComputedStyle(b), root = getComputedStyle(document.documentElement);
    const clear = 'rgba(0, 0, 0, 0)';
    const paint = s.backgroundColor !== clear ? s.backgroundColor : root.backgroundColor !== clear ? root.backgroundColor : '#fff';
    force(this.base, {width: `${innerWidth}px`, height: `${innerHeight}px`, background: paint});
    // A definite height, or `height: 100%` further in comes to nothing.
    force(this.body, {position: 'absolute', margin: '0', left: `${r.left}px`, top: `${r.top}px`, 'box-sizing': 'border-box', width: `${r.width}px`, height: `${r.height}px`, font: s.font, color: s.color, 'letter-spacing': s.letterSpacing});
    for (const h of this.hosts.values()) {
      const w = h.el.offsetWidth, k = h.el.offsetHeight;
      if (w === h.w && k === h.h) continue;
      h.w = w; h.h = k;
      const c = this.clones.get(h.el) as Styled | undefined;
      if (c) this.fit(h, c);
      if (h.layer) {
        force(h.layer, {width: `${w}px`, height: `${k}px`});
        for (const x of this.chains.get(h.el) ?? []) if (h.layer.contains(x)) this.fit(h, x);
      }
    }
    for (const el of this.scrolls) { const c = this.clones.get(el) as Element | undefined; if (c) { c.scrollTop = el.scrollTop; c.scrollLeft = el.scrollLeft; } }
    this.scrolls.clear();
    for (const [from, to] of this.media) {
      const w = from instanceof HTMLVideoElement ? from.videoWidth : from.width, h = from instanceof HTMLVideoElement ? from.videoHeight : from.height;
      if (!w || !h) continue;
      if (to.width !== w || to.height !== h) { to.width = w; to.height = h; }
      try { to.getContext('2d')!.drawImage(from, 0, 0); } catch { this.media.delete(from); }
    }
  }
  get hasMedia() { return this.media.size > 0; }
}
