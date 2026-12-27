import {shared} from './renderer';

const SIRI_FS = `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform vec4 uCrop;             // where this element lies in the picture, in uv
uniform vec2 uSize, uOrigin;    // px
uniform float uPhoto, uWave, uGlow, uTime, uRadius, uDpr;
in vec2 vUnit; out vec4 o;

const vec3 RING[5] = vec3[5](vec3(.13, .47, .86), vec3(.55, .39, .87), vec3(.86, .38, .62), vec3(.93, .47, .17), vec3(.72, .55, .33));
vec3 ring(float a) {
  float x = fract(a) * 5.; int i = int(x);
  return mix(RING[i], RING[(i + 1) % 5], smoothstep(0., 1., x - float(i)));
}
vec3 photo(vec2 p, float blur) {
  vec2 uv = uCrop.xy + p / uSize * uCrop.zw;
  if (blur < .3) return textureLod(uTex, uv, 0.).rgb;
  // A golden angle spiral over a mip level that suits the spacing of its samples.
  vec3 sum = vec3(0.); float total = 0., lod = max(0., log2(blur * uDpr * .5));
  for (int i = 0; i < 20; i++) {
    float r = sqrt((float(i) + .5) / 20.), a = float(i) * 2.39996, w = exp(-1.6 * r * r);
    sum += w * textureLod(uTex, uv + vec2(cos(a), sin(a)) * r * blur * 1.9 / uSize * uCrop.zw, lod).rgb; total += w;
  }
  return sum / total;
}
void main() {
  vec2 p = vUnit * uSize, away = p - uOrigin, c = p / uSize - .5;
  // Time in ms since the front of the wave came past. It crosses any screen in the same time.
  float since = uWave - length(away) / (2.4 * length(uSize) / 962.), came = smoothstep(0., 70., since);
  float turn = atan(c.y, c.x) / 6.28318;
  vec4 back = vec4(0.);
  if (uWave < 1300.) {
    float soft = came * (1. - smoothstep(70., 270., since)), tint = came * (1. - smoothstep(80., 680., since)), show = came * (1. - smoothstep(520., 760., since));
    vec3 hue = mix(vec3(.25, .72, 1.), ring(turn + .22 + uTime / 12.), .55 * smoothstep(.05, .5, length(c)));
    hue = mix(vec3(.85, .4, .95), hue, smoothstep(10., 130., length(away)));
    if (uPhoto > 0.) {
      vec3 col = photo(p - normalize(away + 1e-3) * 16. * soft * (1. - came * .4), soft * 5.);
      vec3 lit = 1. - (1. - col) * (1. - hue * .62);
      back = vec4(mix(col, lit * mix(vec3(1.), hue + .35, .22), tint), 1.) * show;
    } else back = vec4(hue, 1.) * tint * .45;
  }
  vec2 q = abs(p - uSize * .5) - uSize * .5 + uRadius;
  float inside = max(0., -(min(max(q.x, q.y), 0.) + length(max(q, 0.)) - uRadius));
  float wide = 1. + .25 * sin(turn * 18.85 + uTime * .9) * sin(turn * 6.283 - uTime * .6);
  float a = min(.8, .82 * exp((1. - inside) / (4. * wide))) * uGlow * came;
  o = vec4(ring(turn + uTime / 12.) * a, a) + back * (1. - a);
}`;

export interface SiriOptions {
  /** Where the wave starts, as shares of the width and height. Default: the side button. */
  origin?: [number, number];
  /** Corner radius of the screen in px. */
  radius?: number;
}

/** Draws Siri's wave and edge glow into a canvas that covers the screen. */
export class SiriEffect {
  private raf = 0;
  private began = -1e4;
  private glow = 0;
  private want = 0;
  private last = 0;
  private skip = false;
  private gpu = shared();
  private tex: WebGLTexture | null = null;
  private ctx: CanvasRenderingContext2D;

  constructor(private canvas: HTMLCanvasElement, public options: SiriOptions = {}) { this.ctx = canvas.getContext('2d')!; }

  /** `picture` is what the wave bends and blurs, see `snapshotPage`. Without one it only tints. */
  start(picture: HTMLCanvasElement | null) {
    this.want = 1;
    this.tex = this.gpu?.picture(picture, this.tex) ?? null;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // The clock starts with the first frame, so a slow one does not swallow the wave.
    this.began = still ? -1e4 : Infinity;
    if (!still) this.glow = 1;
    this.run();
  }
  stop() { this.want = 0; this.run(); }
  destroy() { cancelAnimationFrame(this.raf); this.raf = -1; this.gpu?.picture(null, this.tex); this.tex = null; }

  private run() { if (!this.raf && this.gpu) { this.last = performance.now(); this.raf = requestAnimationFrame(this.frame); } }
  private frame = (now: number) => {
    if (this.began === Infinity) this.began = now;
    const {canvas, options} = this, wave = Math.max(0, now - this.began);
    this.raf = requestAnimationFrame(this.frame);
    // The resting glow turns slowly, every other frame will do.
    if ((this.skip = !this.skip) && wave > 1300 && this.want && this.glow > 0.99) return;
    this.glow += (this.want - this.glow) * (1 - Math.exp(-Math.min(0.05, (now - this.last) / 1000) * 14));
    this.last = now;
    const r = canvas.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio), w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const gone = !this.want && this.glow < 0.01, [ox, oy] = options.origin ?? [1, 0.34];
    this.gpu!.effect(SIRI_FS, this.ctx, this.tex, (gl, u) => {
      gl.uniform4f(u('uCrop'), r.left / innerWidth, r.top / innerHeight, r.width / innerWidth, r.height / innerHeight);
      gl.uniform2f(u('uSize'), r.width, r.height);
      gl.uniform2f(u('uOrigin'), ox * r.width, oy * r.height);
      gl.uniform1f(u('uPhoto'), this.tex ? 1 : 0);
      gl.uniform1f(u('uWave'), this.want ? wave : 1e5);
      gl.uniform1f(u('uGlow'), gone ? 0 : this.glow);
      gl.uniform1f(u('uTime'), now / 1000 % 3600);
      gl.uniform1f(u('uRadius'), options.radius ?? 0);
      gl.uniform1f(u('uDpr'), dpr);
    });
    if (gone) { cancelAnimationFrame(this.raf); this.raf = 0; this.glow = 0; }
  };
}
