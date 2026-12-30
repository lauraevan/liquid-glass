export const MAX_SHAPES = 8;

/** A quad over `uRect` (x, y, w, h in the caller's own units), placed through `uClip` (scale xy, offset zw). */
export const QUAD_VS = `#version 300 es
uniform vec4 uRect, uClip;
out vec2 vPos, vUnit;
void main() {
  vUnit = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vPos = uRect.xy + vUnit * uRect.zw;
  gl_Position = vec4(vPos * uClip.xy + uClip.zw, 0., 1.);
}`;

export const COPY_FS = `#version 300 es
precision highp float;
uniform sampler2D uTex; uniform float uAlpha;
in vec2 vUnit; out vec4 o;
void main() { o = texture(uTex, vUnit) * uAlpha; }`;

/** One blur step. With `uDir` zero it is a plain downsample. Samples stay inside `uBounds`. */
export const BLUR_FS = `#version 300 es
precision highp float;
uniform sampler2D uTex; uniform vec4 uSrc, uBounds; uniform vec2 uDir; uniform float uSigma;
in vec2 vUnit; out vec4 o;
vec4 at(vec2 p) { return texture(uTex, clamp(p, uBounds.xy, uBounds.zw)); }
void main() {
  vec2 p = uSrc.xy + vUnit * uSrc.zw;
  if (uSigma <= 0.) { o = at(p); return; }
  vec4 sum = at(p); float total = 1.;
  // Pairs of texels are read through one bilinear tap each.
  for (float i = 1.; i < 14.; i += 2.) {
    float a = exp(-i * i / (2. * uSigma * uSigma)), b = exp(-(i + 1.) * (i + 1.) / (2. * uSigma * uSigma)), w = a + b;
    if (w < .002) break;
    vec2 d = uDir * (i + b / w);
    sum += (at(p + d) + at(p - d)) * w; total += 2. * w;
  }
  o = sum / total;
}`;

export const GLASS_FS = `#version 300 es
precision highp float;
#define MAX ${MAX_SHAPES}
uniform sampler2D uTex, uWide, uMask;
uniform vec3 uCut;          // glass px to uv of the shape it is cut to, and the margin around that; zero for none
uniform vec4 uShape[MAX];   // centre xy, half size zw
uniform vec2 uCorner[MAX];  // extent, exponent
uniform int uCount;
uniform float uMerge;       // reach of the smooth union
uniform vec4 uMap, uBounds;         // glass px to uv of the direct image: scale xy, offset zw
uniform vec4 uWideMap, uWideBounds; // the same for the scattered one
uniform vec2 uCentre;
uniform vec2 uBend;         // displacement at the rim, falloff
uniform float uDiffusion, uVivid, uDispersion, uMagnify, uPx, uAlpha;
uniform vec3 uTone;         // gain, lift, saturation
uniform vec4 uTint;         // surface colour, coverage in a
uniform vec4 uColour;       // prominent colour, coverage in a
uniform vec4 uEdge;         // rim light, hairline on top and bottom, hairline on the sides, lens
uniform vec3 uRim;          // rim light of its own, share taken from the backdrop, and its strength
uniform float uShadow, uDark, uLens;
uniform vec2 uDepth;        // how much this is a bar, how much a panel
uniform vec4 uGlow;         // position xy, strength, and how: 0 regular glass, 1 a whole bar, 2 clear glass, 3 coloured glass
uniform vec3 uShade;        // where the black starts to clear, light let through at the bottom (negative: none), and the same over a bright page
uniform vec4 uOrb;          // Siri's orb: centre xy, radius, voice level
uniform float uTime;
in vec2 vPos; out vec4 o;

float shape(vec2 p, vec4 s, vec2 c) {
  vec2 q = abs(p - s.xy) - (s.zw - c.x);
  if (min(q.x, q.y) <= 0.) return max(q.x, q.y) - c.x;
  float f = pow(pow(q.x, c.y) + pow(q.y, c.y), 1. / c.y);
  return (f - c.x) / max(1e-4, length(pow(q / f, vec2(c.y - 1.))));
}
/** The same for one shape, with the direction away from it, which comes almost for free here. */
float edge(vec2 p, vec4 s, vec2 c, out vec2 n) {
  // A knob is curved all the way round: nearly round at the ends, gently arched along the top and bottom. Measured on iOS.
  if (c.x < 0.) {
    const vec2 k = vec2(3.45, 2.1);
    vec2 r = p - s.xy, q = max(abs(r), .05) / s.zw;
    float sum = pow(q.x, k.x) + pow(q.y, k.y), f = pow(sum, 1. / k.y);
    vec2 g = f / (sum * k.y) * k * pow(q, k - 1.) / s.zw;
    float l = max(1e-4, length(g));
    n = vec2(r.x < 0. ? -1. : 1., r.y < 0. ? -1. : 1.) * g / l;
    return (f - 1.) / l;
  }
  vec2 r = p - s.xy, q = abs(r) - (s.zw - c.x), side = vec2(r.x < 0. ? -1. : 1., r.y < 0. ? -1. : 1.);
  if (min(q.x, q.y) <= 0.) { n = q.x > q.y ? vec2(side.x, 0.) : vec2(0., side.y); return max(q.x, q.y) - c.x; }
  float f = pow(pow(q.x, c.y) + pow(q.y, c.y), 1. / c.y);
  vec2 g = pow(q / f, vec2(c.y - 1.));
  float l = max(1e-4, length(g));
  n = side * g / l;
  return (f - c.x) / l;
}
float field(vec2 p) {
  if (uCut.x > 0.) return texture(uMask, (p + uCut.z) * uCut.xy).r;
  float d = shape(p, uShape[0], uCorner[0]);
  for (int i = 1; i < MAX; i++) {
    if (i >= uCount) break;
    float e = shape(p, uShape[i], uCorner[i]), k = max(uMerge, .001), t = max(k - abs(d - e), 0.) / k;
    d = min(d, e) - t * t * k * .25;
  }
  return d;
}
vec3 scattered(vec2 p) { return texture(uWide, clamp(p * uWideMap.xy + uWideMap.zw, uWideBounds.xy, uWideBounds.zw)).rgb; }
vec3 behind(vec2 p) {
  vec3 c = texture(uTex, clamp(p * uMap.xy + uMap.zw, uBounds.xy, uBounds.zw)).rgb;
  if (uDiffusion > 0. && uVivid < 1.) c = mix(c, scattered(p), uDiffusion * (1. - uVivid));
  return c;
}

/**
 * Siri's wave across the middle of the orb, in units of its radius: three curves with veils of light between them.
 * In silence they lie on top of each other and glow as one. Each colour rides a little higher or lower, which makes
 * the orange and blue edges.
 */
float veil(float a, float b, float y, float soft) {
  float lo = min(a, b), hi = max(a, b), w = max(hi - lo, .001), at = clamp((y - lo) / w, 0., 1.);
  float in_ = smoothstep(lo - soft, lo + soft, y) * (1. - smoothstep(hi - soft, hi + soft, y));
  // Brightest along the curve it hangs from.
  return in_ * smoothstep(0., .07, w) * (.09 + .5 * pow(a < b ? at : 1. - at, 2.));
}
vec3 wave(vec2 q) {
  float x = q.x / sqrt(max(.05, 1. - q.y * q.y)), loud = uOrb.w, t = uTime, open = smoothstep(.02, .2, loud);
  float env = pow(max(0., 1. - x * x), 1.7), peak = exp(-pow((x - .12 * sin(t * .9)) / .44, 2.));
  float hum = env * (.075 * sin(x * 1.5 + t * 1.9) + .035 * sin(x * 3.3 - t * 1.3));
  float a = hum + env * loud * (.33 * sin(x * 1.7 + t * 3.1) + .05 * sin(x * 3.9 - t * 2.6));
  float b = hum + env * loud * (.33 * sin(x * 2. - t * 2.6 + 2.1) + .05 * sin(x * 3.4 + t * 3.3));
  float c = hum + env * loud * (.28 * sin(x * 2.5 + t * 2.1 + 4.2) + .04 * sin(x * 4.4 - t * 3.7));
  float split = env * (.034 + .008 * open) * (sin(t * 1.1 + x * 1.5) + .3 * sin(t * 2.7)), mid = (a + b + c) / 3.;
  vec3 sum;
  for (int i = 0; i < 3; i++) {
    float k = float(i) - 1., y = q.y - .03 - k * split, core = .016 + .03 * peak;
    float still = exp(-pow((y - mid) / core, 2.)) * (.1 + .9 * peak) * smoothstep(1.03, .7, abs(x));
    float open3 = veil(a, b + k * .02 * env, y, .012) + veil(b + k * .02 * env, c - k * .03 * env, y, .012) + veil(c - k * .03 * env, a, y, .012);
    sum[i] = still * (1. - .75 * open) + open3 * open * smoothstep(0., .75, env) + .45 * open * peak * exp(-pow((y - a) / .035, 2.));
    sum[i] += (.5 * exp(-abs(y - mid) / .09) + .42 * exp(-abs(y - mid) / .25)) * peak;
  }
  return mix(vec3(dot(sum, vec3(1. / 3.))), sum, .68);
}
vec4 orb(float d, vec2 n, float cover) {
  float R = uOrb.z, inside = max(0., -d);
  vec2 q = (vPos - uOrb.xy) / R;
  // A ball of glass: true to life in the middle, folding over near the rim.
  float t = clamp(1. - inside / (.3 * R), 0., 1.), fold = 1.2 * R * (1. - sqrt(max(0., 1. - t * t)));
  vec3 col;
  for (int i = 0; i < 3; i++) col[i] = behind(vPos - n * fold * (1. + (float(i) - 1.) * .05))[i];
  // Still hanging from the edge of the screen it is all black.
  float clear = clamp(.14 + 1.13 * q.y, 0., 1.) * smoothstep(-.14, .1, q.y) * smoothstep(-.1, .75, uOrb.y / R - .5);
  col = col * clear + .036 * (1. - clear);
  col += (1. - col) * (vec3(.2, .17, .22) * smoothstep(.6, 1., q.y) + vec3(.13, .15, .15) * exp(-pow(q.x / .5, 2.)) * smoothstep(0., .3, q.y));
  vec3 light = wave(q);
  col = 1. - (1. - clamp(col, 0., 1.)) * (1. - clamp(light, 0., 1.));
  float rim = max(0., 1. - inside / 1.1), side = exp(-pow((q.y - .08) / .2, 2.));
  col += rim * (.1 + .5 * smoothstep(.25, .95, n.y) + .4 * side) + (.1 + .12 * side) * exp(-inside / 5.) * (.35 + side + smoothstep(.3, 1., n.y));
  float under = length(vPos - uOrb.xy - vec2(0., 18.)) - R;
  float shadow = .19 * (1. - smoothstep(-8., 28., under)) * uAlpha;
  float a = cover * uAlpha;
  return vec4(clamp(col, 0., 1.) * a, a + shadow * (1. - cover));
}

void main() {
  float d, whole = 1.; vec2 n;
  bool cut = uCut.x > 0.;
  if (uCount == 1 && !cut) d = edge(vPos, uShape[0], uCorner[0], n); else d = field(vPos);
  // No shadow reaches this far.
  if (d > (uOrb.z > 0. ? 47. : 31.)) { o = vec4(0.); return; }
  if (uCount > 1 || cut) {
    n = vec2(field(vPos + vec2(.5, 0.)) - field(vPos - vec2(.5, 0.)), field(vPos + vec2(0., .5)) - field(vPos - vec2(0., .5)));
    // Where two pieces flow together the slope fades out instead of flipping over.
    whole = smoothstep(0., .9, length(n));
    n /= max(1e-4, length(n));
  }
  float cover = clamp(.5 - d * uPx, 0., 1.);
  float upright = abs(n.y);
  if (uOrb.z > 0.) { o = orb(d, n, cover); return; }

  bool knob = uLens > 0. && uDispersion <= 0.;
  vec4 outside = vec4(0.);
  if (cover < 1.) {
    // A dark hairline hugs the outside, strongest where the rim light is weakest.
    float beyond = max(d, 0.), line = min(1., mix(uEdge.z * exp(-beyond / .27), uEdge.y * exp(-beyond / .57), upright * upright));
    if (uLens <= 0.) {
      // Over something bright the hairline is fainter, and it is never more than two device pixels wide at 3x.
      float bright = smoothstep(.35, .9, dot(behind(vPos), vec3(.2126, .7152, .0722)));
      vec2 most = mix(vec2(uEdge.z, uEdge.y), vec2(uEdge.z * .485, uEdge.y * .54), bright), reach = mix(vec2(.27, .57), vec2(.47, .68), bright);
      line = min(1., mix(most.x * exp(-beyond / reach.x), most.y * exp(-beyond / reach.y), upright * upright)) * (1. - smoothstep(.55, .85, beyond));
    }
    else if (!knob) line = max(line, .8 * uDark * uLens * (1. - smoothstep(.25, .75, beyond)));
    if (knob) line = .57 * (.8 - .5 * dot(behind(vPos), vec3(.2126, .7152, .0722))) * upright * upright * (1. - smoothstep(.45, 1.15, beyond));
    // The shadow of a lens falls 8px lower and is lightest right where the two touch.
    float under = field(vPos - vec2(0., 8.)) + 2.5;
    vec2 m;
    float shade = knob ? uShadow * smoothstep(-6., 6., beyond) * (1. - smoothstep(-7., 17., edge(vPos - vec2(0., 7.), uShape[0], uCorner[0], m))) : uLens > 0. ? uLens * uShadow * (1. - uDark) * exp(-under * under / 27.) : uShadow > 0. ? uShadow * (1. - smoothstep(-10., 26., field(vPos - vec2(0., 4.)))) : 0.;
    outside = vec4(0., 0., 0., (1. - (1. - line) * (1. - shade)) * uAlpha);
    if (cover <= 0.) { o = outside; return; }
  }
  float inside = max(0., -d);

  // The edge is a round bevel, so the bend follows a circle: steep at the rim, where it mirrors the backdrop, and gone where the top is flat.
  // A lens also looks outwards further in, so what lies around it appears squeezed inside its edge.
  float out_ = uLens * 3.9 * exp(-(inside - 7.) * (inside - 7.) / 25.);
  // Close to the middle line there is nothing to squeeze: a thin slider track keeps its thickness there.
  vec2 pull = n * out_;
  pull.y *= mix(1., smoothstep(3., 11., abs(vPos.y - uShape[0].y)), uLens);
  float rise = clamp(1. - inside / uBend.y, 0., 1.);
  float amount = uLens > 0. ? exp(-inside / (uBend.y * (knob ? mix(3.6, 1., smoothstep(.75, .97, upright)) : 1.))) : (1. - sqrt(1. - rise * rise)) * whole;
  vec2 bend = -n * uBend.x * amount + pull, base = vPos + (vPos - uCentre) * (1. / uMagnify - 1.);
  if (uLens > 0. && uDispersion > 0.) {
    // The lens over tabs and segments. Along its flat top and bottom it shows a band of what lies outside the bar.
    // Around the ends the depth it looks at stops falling 9px in, so artwork there flares out to the rim.
    // A lens with little spread is for plain words: it bends the ends less, so that letters there stay letters.
    float calm = 1. - min(1., uDispersion / .3), flat_ = smoothstep(mix(.76, .55, calm), mix(.96, 1., calm), upright), small = min(1., uShape[0].w / 34.), far = inside / small;
    float outward = 6.8 * exp(-(far - 6.) * (far - 6.) / 22.), inward = 1.45 * log(1. + exp((8.5 - far) / 1.6));
    // Just inside that band the middle is drawn towards the edge, so labels sit lower than their neighbours outside.
    outward -= (1. - calm) * 2.6 * exp(-(far - 15.5) * (far - 15.5) / 22.);
    bend = n * small * (mix(-inward * mix(1., .3, calm), outward, flat_) - mix(10., 3., calm) * exp(-far / .6));
  }
  vec3 col = behind(base + bend);
  if (uDispersion > 0. && uVivid < 1. && inside < (uLens > 0. ? 16. : uBend.y)) {
    if (uLens > 0.) {
      // A lens spreads the spectrum smoothly instead of showing three separate copies.
      vec3 sum = vec3(0.), total = vec3(0.);
      for (int i = 0; i < 9; i++) {
        float t = float(i) / 4. - 1.;
        vec3 w = max(vec3(0.), 1. - abs(t - vec3(-.55, 0., .55)) / vec3(.6));
        sum += w * behind(base + bend * (1. + t * uDispersion));
        total += w;
      }
      col = sum / total;
    } else {
      col.r = behind(base + bend * (1. - uDispersion * .5)).r;
      col.b = behind(base + bend * (1. + uDispersion * .5)).b;
    }
  }
  vec3 raw = col;
  float luma = dot(col, vec3(.2126, .7152, .0722));
  float gain = uTone.x, lift = uTone.y;
  // Dark glass over dark grey stands out more than over black or over a picture: 0 becomes 32, 28 becomes 58.
  if (uDark > 0. && uLens <= 0. && uVivid < 1.) lift += uDark * uDepth.x * .053 * smoothstep(.3, .42, gain) * smoothstep(0., .1, luma) * (1. - smoothstep(.12, .27, luma));
  float grey = gain * luma + lift;
  vec3 hue = gain * uTone.z * (col - luma);
  // Colours too strong to show give up some saturation, not only the channel that ran out.
  float most = max(hue.r, max(hue.g, hue.b)), least = min(hue.r, min(hue.g, hue.b));
  float fits = min(1., min(most > 1e-4 ? (1. - grey) / most : 1., least < -1e-4 ? grey / -least : 1.));
  col = clamp(grey + hue * mix(1., max(fits, 0.), .5), 0., 1.);
  if (uVivid > 0.) {
    // The default look in the dark, solved from a native screenshot of the Music bar. Greys level off, which makes words behind the glass flat and dim,
    // colours keep a third of their strength, and scattered light comes on top. Over one even colour the two add up to more colour than the page
    // has: red bars glow. That eases off over bright pages. Checked against Music in red and yellow.
    vec3 far_ = scattered(vPos);
    float farLuma = dot(far_, vec3(.2126, .7152, .0722));
    vec3 near_ = raw - luma; far_ -= farLuma;
    float same = clamp(dot(near_, far_) / max(1e-4, dot(near_, near_)), 0., 1.);
    vec3 lit_ = .125 + .13 * (1. - exp(-luma * luma / (luma + .06) / .2)) + .55 * farLuma + (.35 + mix(.31, .08, smoothstep(.3, .65, farLuma)) * same * same) * near_ + .55 * far_;
    col = mix(col, clamp(lit_, 0., 1.), uVivid);
  }
  col = mix(col, uTint.rgb, uTint.a);
  if (uColour.a > 0.) col = mix(col, uColour.rgb, uColour.a);

  float shadeIn = 1.;
  if (uLens > 0.) {
    float under_ = vPos.y - (uShape[0].y - uShape[0].w), side = uShape[0].z - abs(vPos.x - uShape[0].x);
    // A knob shades itself in a soft arc some way in from the edge, deepest under the top and gone at the bottom, and glows a little right at the edge.
    if (knob) {
      vec2 m; float in_ = -edge(vPos - vec2(0., 6.), uShape[0], uCorner[0], m) - 3.5, low = (vPos.y - uShape[0].y) / uShape[0].w;
      shadeIn = 1. - mix(.088, .2, uDark) * exp(-in_ * in_ / mix(80., 24., uDark)) * (1. - smoothstep(.25, .85, low));
      col += .05 * uDark * upright * exp(-inside / 2.5);
      // Its ring lies inside the edge at the sides, sharp on the outside, and is fainter over something bright.
      shadeIn *= 1. - (.88 - .53 * dot(raw, vec3(.2126, .7152, .0722))) * (1. - upright * upright) * max(0., 1. - inside / 1.6) * step(inside, 1.1);
    }
    else col *= 1. - uLens * mix(.09, .16, uDark) * smoothstep(-1., 8., under_) * (1. - smoothstep(8.5, 17., under_)) * smoothstep(-4., 14., side);
    col += (uDispersion > 0. ? .015 : mix(.035, .1, uDark)) * (1. - col);
    col *= shadeIn;
  }

  // Light bars carry a faint shade under the top edge. Panels are lit there instead, and darker towards the bottom.
  float top = vPos.y - (uShape[0].y - uShape[0].w);
  col -= uDepth.x * (1. - uDark) * mix(.01, .016, smoothstep(22.5, 23.5, uShape[0].w)) * smoothstep(2., 6., top) * (1. - smoothstep(13., 24., top));
  col += uDepth.y * upright * (n.y < 0. ? .075 * exp(-inside / 4.5) : -.04 * exp(-inside / 7.));

  float lets = 1.;
  if (uShade.y >= 0.) {
    float down = clamp((top / (2. * uShape[0].w) - uShade.x) / (1. - uShade.x), 0., 1.);
    float through = uShade.y;
    if (uShade.z != uShade.y) {
      // Over a white window the whole field lets less through, so its white text stays readable. Measured on macOS 27: .9 over a brown wallpaper, .5 over white.
      float page = 0.;
      for (int i = -2; i <= 2; i++) page += dot(scattered(uShape[0].xy + vec2(float(i) * .4 * uShape[0].z, 0.)), vec3(.2126, .7152, .0722)) / 5.;
      through = mix(through, uShade.z, smoothstep(.62, .9, page));
    }
    col *= through * down;
    lets = .3 + .9 * down;
  }

  // Light falls straight down and is caught again on the way out, so top and bottom shine and the sides do not.
  float lit = whole * uEdge.x * (knob ? pow(upright, 4.) : uLens <= 0. ? (.8 * pow(upright, 5.) + .2 * smoothstep(.2, .6, upright)) * mix(upright, 1., uDark) : mix(pow(upright, 1.5), 1., uEdge.w * .5));
  // Letters are lit all the way round, and most where they face the upper left. Measured on the clock of iOS 26.
  if (cut) col += (.15 + .17 * smoothstep(.2, 1., dot(n, vec2(-.707)))) * max(0., 1. - inside / 2.2);
  else col += lets * lit * ((uRim.x + uRim.y * (knob ? .2 : 1.) * raw) * max(0., 1. - inside / 1.25) + (.035 + max(0., uRim.z - 1.) * (n.y < 0. ? .045 : .012)) * exp(-inside / (2.5 * max(1., uRim.z))));
  // Held glass brightens almost evenly. Clear and coloured glass gains strength instead of turning milky.
  if (uGlow.z > 0. && uGlow.w == 1.) col += uGlow.z * mix(.5, .55, uDark) * (.075 + .045 * exp(-dot(vPos - uGlow.xy, vPos - uGlow.xy) / 9000.) + .08 * exp(-inside / 3.5));
  else if (uGlow.z > 0.) {
    vec3 more = uGlow.w == 0. ? vec3(mix(.047, .087, uDark)) : uGlow.w == 2. ? .48 * col * (1. - col) - .03 + .02 * uDark : .8 * col * (1. - col) - .07;
    col += uGlow.z * exp(-dot(vPos - uGlow.xy, vPos - uGlow.xy) / 22000.) * more;
  }

  float a = cover * uAlpha;
  o = vec4(clamp(col, 0., 1.) * a, a) + outside * (1. - cover);
}`;
