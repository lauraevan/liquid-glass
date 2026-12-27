import {attachGlass, opticsAt, type GlassHandle} from './core';

/**
 * `<liquid-glass radius="26" level="0.5">` for Vue, Svelte, Angular or plain HTML.
 * Import the stylesheet as well. `radius` defaults to a capsule.
 */
export class LiquidGlassElement extends HTMLElement {
  static observedAttributes = ['radius', 'level'];
  private handle?: GlassHandle;
  private layer?: HTMLElement;

  connectedCallback() {
    this.classList.add('lg-glass');
    this.layer ??= Object.assign(document.createElement('span'), {className: 'lg-material', ariaHidden: 'true'});
    if (this.layer.parentElement !== this) this.prepend(this.layer);
    this.handle = attachGlass(this.layer, this.options());
  }
  disconnectedCallback() { this.handle?.destroy(); this.handle = undefined; }
  attributeChangedCallback() { this.handle?.update(this.options()); }

  private options() {
    const r = this.getAttribute('radius');
    return {radius: r === null || r === 'capsule' ? ('capsule' as const) : Number(r), optics: opticsAt(Number(this.getAttribute('level') ?? 0.5))};
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('liquid-glass')) {
  customElements.define('liquid-glass', LiquidGlassElement);
}
