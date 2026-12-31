// Drives the demo in Chromium: geometry against the reference sizes, optics, and the main interactions.
// With --painted it runs without HTML-in-Canvas, the way Safari and Firefox do.
// With --part=2/3 it runs the second third of the tests only.
// Set CHROMIUM_PATH to use a browser other than the one Playwright installed.
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from 'playwright';

const server = await createServer({server: {port: 0}, logLevel: 'error'});
await server.listen();
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH});
const context = async (o) => {
  const c = await browser.newContext(o);
  if (process.argv.includes('--painted')) await c.addInitScript(() => { delete WebGL2RenderingContext.prototype.texElementSubImage2D; });
  return c.newPage();
};
const page = await context({viewport: {width: 1360, height: 1000}});
const problems = [];
page.on('pageerror', (e) => problems.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
let failed = 0;
const [part, parts] = (process.argv.find((a) => a.startsWith('--part='))?.slice(7) ?? '1/1').split('/').map(Number), COUNT = 73;
let nth = 0;
const test = async (name, fn) => {
  const at = nth++;
  if (name !== 'no runtime errors' && Math.floor((at * parts) / COUNT) !== part - 1) return;
  try { await fn(); console.log(`ok    ${name}`); } catch (e) { failed++; console.log(`FAIL  ${name}\n      ${e.message.split('\n').slice(0, 6).join('\n      ')}`); }
};
await page.goto(`${url}?everything`);
await page.waitForSelector('.lg-tabs > .lg-material');
await page.waitForTimeout(800);
const card = (n) => page.locator(`body [data-card="${n}"] > div`);
const size = (l) => l.evaluate((e) => [e.offsetWidth, e.offsetHeight]);
const phone = page.locator('body .lg-phone').first();

await test('continuous corner stays within 0.35px of the iOS curve at radius 34', async () => {
  const worst = await page.evaluate(async () => {
    const {continuousCorner, shapeSDF} = await import('/src/core/index.ts');
    const r = 34, c = continuousCorner(400, 300, r), at = (p, t) => p.reduce((s, v, i) => s + v * [1, 3, 3, 1][i] * (1 - t) ** (3 - i) * t ** i, 0);
    const curves = [[[1.52866483, 0], [1.08849323, 0], [0.86840689, 0], [0.66993427, 0.065496]], [[0.63149399, 0.074911], [0.37282392, 0.16905899], [0.16906013, 0.37282401], [0.07491176, 0.63149399]]];
    let m = 0;
    for (const k of curves) for (let t = 0; t <= 1; t += 0.02) m = Math.max(m, Math.abs(shapeSDF(at(k.map((p) => p[0]), t) * r - 200, at(k.map((p) => p[1]), t) * r - 150, 200, 150, c)));
    return m;
  });
  assert.ok(worst < 0.35, `worst deviation ${worst.toFixed(3)}px`);
});

const REFERENCE = [
  ['Toggle', '.lg-toggle', [63, 28]], ['Toggle', '.lg-knob', [37, 24]], ['Toggle', '.lg-knob-lens', [59, 38]],
  ['Slider', '.lg-knob', [37, 24]], ['Stepper, Checkbox, RadioGroup', '.lg-stepper', [94, 32]],
  ['TabBar', '.lg-tabs', [, 62]], ['TabBar', '[role=tab]', [77, 54]],
  ['Button', '[data-size=small]', [, 28]], ['Button', '[data-size=medium]', [, 34]], ['Button', '[data-size=large]', [, 50]],
  ['SegmentedControl', '[data-size=small]', [, 32]], ['SegmentedControl', '[data-size=large]', [, 50]],
  ['Menu, PopUpButton, ContextMenu', '.lg-popup', [, 44]], ['TextField, SecureField, TextArea', '.lg-field', [, 52]],
  ['List, ListRow, DisclosureGroup', '.lg-row', [, 52]], ['List, ListRow, DisclosureGroup', '.lg-row[data-tall]', [, 68]],
  ['PageView, PageControl', '.lg-pages', [, 26]],
];
for (const [c, sel, want] of REFERENCE) await test(`${c} ${sel} is ${want[0] ?? 'any'} x ${want[1]}`, async () => {
  const got = await size(card(c).locator(sel).first());
  want.forEach((w, i) => assert.equal(got[i], w));
});
await test('phone chrome: 402 x 874 screen, 201 x 37 compact island', async () => {
  assert.deepEqual(await size(phone.locator('.lg-phone-screen')), [402, 874]);
  assert.deepEqual(await size(phone.locator('.lg-island')), [201, 37]);
});

// The rest of the material is checked against pixels read off native 3x iOS 27 screenshots.
const glass = await context({viewport: {width: 402, height: 140}, deviceScaleFactor: 3});
await glass.goto(`${url}tests/blank.html`);
/** Puts a 360 wide capsule at 21, 40 over `html` and returns a reader for device pixels. */
const scene = async ({background, dark = 0, level = 0, html = '', height = 48, lens = false}) => {
  await glass.evaluate(async (o) => {
    const {attachGlass, opticsAt} = await import('/src/core/index.ts'), {LENS_OPTICS} = await import('/src/core/optics.ts');
    document.body.style.background = o.background;
    document.body.innerHTML = `${o.html}<div style="position:absolute;left:${o.lens ? 170 : 21}px;top:40px;width:${o.lens ? 57 : 360}px;height:${o.height}px;isolation:isolate;--lg-dark:${o.dark}"><span class="lg-material" style="position:absolute;inset:0;z-index:-1"></span></div>`;
    attachGlass(document.querySelector('body .lg-material'), {optics: o.lens ? LENS_OPTICS : opticsAt(o.level)});
  }, {background, dark, level, html, height, lens});
  await glass.waitForTimeout(500);
  const shot = (await glass.screenshot()).toString('base64');
  await glass.evaluate(async (d) => {
    const i = new Image(); i.src = `data:image/png;base64,${d}`; await i.decode();
    const c = document.createElement('canvas'); c.width = i.width; c.height = i.height;
    const x = c.getContext('2d'); x.drawImage(i, 0, 0); window.px = x.getImageData(0, 0, i.width, i.height);
  }, shot);
  return (points) => glass.evaluate((ps) => ps.map(([x, y]) => [...window.px.data.slice((y * window.px.width + x) * 4, (y * window.px.width + x) * 4 + 3)]), points);
};
const near = (got, want, slack, what) => got.forEach((g, i) => g.forEach((v, c) => assert.ok(Math.abs(v - want[i][c]) <= slack, `${what}[${i}] is ${g}, iOS has ${want[i]}`)));
const column = (y, n) => Array.from({length: n}, (_, i) => [705, y + i]);

await test('light clear glass: body, hairline and rim match iOS 27 on orange', async () => {
  const at = await scene({background: '#b53416'});
  near(await at([[705, 192]]), [[255, 119, 84]], 3, 'body');
  near(await at(column(118, 2)), [[165, 46, 19], [153, 40, 17]], 5, 'hairline');
  near(await at(column(120, 5)), [[252, 172, 119], [255, 152, 115], [255, 138, 106], [255, 128, 92], [255, 128, 92]], 9, 'rim');
});
await test('dark clear glass: body and rim match iOS 27 on purple, with no hairline above', async () => {
  const at = await scene({background: '#6b37c4', dark: 1});
  near(await at([[705, 192]]), [[83, 54, 137]], 3, 'body');
  near(await at(column(119, 1)), [[107, 55, 196]], 3, 'outside');
  near(await at(column(260, 4)), [[101, 65, 153], [117, 80, 185], [141, 100, 202], [159, 109, 245]], 26, 'rim');
});
await test('a button on a light page: one faint hairline, two pixels wide and darker at the sides', async () => {
  const at = await scene({background: '#f2f2f7', height: 44}), green = (v) => v.map((g) => [g, g]), take = async (points) => (await at(points)).map((c) => [c[1], c[1]]);
  near(await take(column(117, 3)), green([242, 229, 221]), 5, 'above');
  near(await take([[59, 186], [60, 186], [61, 186], [62, 186], [66, 186]]), green([241, 241, 203, 159, 241]), 8, 'left');
  near(await take([[705, 186]]), green([245]), 3, 'body');
});
await test('dark glass: 32 over black at every height, 58 over dark grey', async () => {
  for (const height of [44, 48, 62]) near(await (await scene({background: '#000', dark: 1, height}))([[705, 120 + height * 1.5]]), [[32, 32, 32]], 3, `${height} high`);
  near(await (await scene({background: '#1c1c1e', dark: 1}))([[705, 192]]), [[58, 58, 61]], 5, 'dark grey');
});
await test('dark glass over strong colours: as bright and as colourful as native Music in red and yellow', async () => {
  for (const [page, want] of [['rgb(181 50 22)', [223, 68, 34]], ['rgb(196 24 0)', [251, 42, 12]], ['rgb(229 163 24)', [215, 150, 18]]])
    near(await (await scene({background: page, dark: 1, level: 0.5, height: 62}))([[705, 213]]), [want], 9, page);
});
await test('held knob: dark ring, light along the top, shade under it, as in the slider reference', async () => {
  const at = await scene({background: '#1c1c1e', dark: 1, height: 37, lens: true}), x = 595 + 35, take = async (ys) => (await at(ys.map((y) => [x, y]))).map((c) => [c[1]]);
  const top = 121;
  near(await take([top - 2]), [[18]], 10, 'ring');
  near(await take([top + 1]), [[91]], 22, 'rim');
  near(await take([top + 10, top + 30, top + 80]), [[50], [40], [50]], 6, 'inside');
  // The sides are dark at the edge as well, without the light.
  assert.ok((await at([[512, 176]]))[0][1] < 60);
});
await test('Music bar while held: glass, light, bar and lens match a native screenshot', async () => {
  const music = await context({viewport: {width: 440, height: 300}, deviceScaleFactor: 3});
  await music.goto(`${url}tests/music.html`); await music.waitForTimeout(1500);
  assert.deepEqual(await size(music.locator('.lg-tabs').first()), [398, 62]);
  assert.deepEqual(await size(music.locator('.lg-tab-accessory').first()), [398, 48]);
  const t = await music.locator('.lg-tabs-track button').first().boundingBox(), y = t.y + t.height / 2;
  await music.mouse.move(t.x + t.width / 2, y); await music.mouse.down(); await music.waitForTimeout(200);
  await music.mouse.move(102, y, {steps: 6}); await music.waitForTimeout(1000);
  const bar = await music.locator('.lg-tabs').first().boundingBox(), lens = await music.locator('.lg-lens').first().boundingBox();
  assert.ok(Math.abs(bar.width - 406) < 1.5 && Math.abs(bar.height - 65.3) < 1, `bar ${bar.width} x ${bar.height}`);
  assert.ok(Math.abs(lens.width - 104) < 2 && Math.abs(lens.height - 73) < 2, `lens ${lens.width} x ${lens.height}`);
  const shot = (await music.screenshot()).toString('base64');
  const at = (points) => music.evaluate(async ([d, ps]) => {
    const i = new Image(); i.src = `data:image/png;base64,${d}`; await i.decode();
    const c = document.createElement('canvas'); c.width = i.width; c.height = i.height;
    const x = c.getContext('2d'); x.drawImage(i, 0, 0); return ps.map((p) => [...x.getImageData(...p, 1, 1).data.slice(0, 3)]);
  }, [shot, points]);
  near(await at([[560, 34], [560, 46], [560, 130], [560, 155]]), [[79, 149, 201], [73, 134, 182], [36, 41, 45], [37, 38, 40]], 14, 'over the blue card');
  near(await at([[960, 34], [960, 46], [960, 75], [960, 90]]), [[217, 87, 121], [197, 81, 110], [93, 53, 64], [79, 51, 58]], 18, 'over the pink card');
  near(await at([[530, 250], [780, 300], [1010, 250], [1240, 300], [780, 195], [780, 372]]), [[51, 51, 51], [46, 46, 46], [44, 44, 44], [43, 43, 43], [58, 58, 58], [56, 56, 56]], 6, 'lit bar');
  near(await at([[300, 430]]), [[222, 158, 133]], 3, 'no shadow under the lens');
  await music.mouse.up();
});
await test('menu: rows, separators and colours match the reference in both schemes', async () => {
  for (const [query, points, want] of [
    ['', [[150, 176], [150, 336], [150, 376], [150, 456]], [[35, 37, 38], [96, 132, 166], [97, 133, 167], [135, 120, 175]]],
    ['?light', [[150, 176], [150, 376], [150, 456]], [[251, 253, 255], [204, 239, 255], [237, 221, 255]]]]) {
    const p = await context({viewport: {width: 402, height: 874}, deviceScaleFactor: 1});
    await p.goto(`${url}tests/menu.html${query}`); await p.waitForTimeout(1800);
    const middle = async (sel, n = 0) => { const b = await p.locator(`body .lg-menu ${sel}`).filter({visible: true}).nth(n).boundingBox(); return [b.x + b.width / 2 - 136, b.y + b.height / 2 - 33]; };
    const close = (got, x, y, what) => assert.ok((x === null || Math.abs(got[0] - x) <= 1) && Math.abs(got[1] - y) <= 1, `${what} is at ${got}, should be ${x}, ${y}`);
    close(await middle('.lg-menu-item'), null, 70, 'Copy'); close(await middle('.lg-menu-item', 2), null, 172, 'Favorite'); close(await middle('.lg-menu-item', 3), null, 235, 'Sort By');
    close(await middle('.lg-menu-separator'), 125, 203.5, 'separator'); close(await middle('.lg-menu-item .lg-icon'), 54.5, 70, 'icon');
    const shot = (await p.screenshot()).toString('base64');
    near(await p.evaluate(async ([d, ps]) => {
      const i = new Image(); i.src = `data:image/png;base64,${d}`; await i.decode();
      const c = document.createElement('canvas'); c.width = i.width; c.height = i.height;
      const x = c.getContext('2d'); x.drawImage(i, 0, 0); return ps.map((q) => [...x.getImageData(...q, 1, 1).data.slice(0, 3)]);
    }, [shot, points]), want, 19, query || 'dark');
    await p.close();
  }
});
await test('browser bar and mini player: places and light glass match native screenshots at three levels', async () => {
  const p = await context({viewport: {width: 402, height: 421}, deviceScaleFactor: 1});
  await p.goto(`${url}tests/bars.html`); await p.waitForTimeout(1800);
  const box = async (sel, n = 0) => { const b = await p.locator(`.lg-root > div > ${sel}`).nth(n).boundingBox(); return [b.x, b.width, b.height]; };
  assert.deepEqual([await box('.lg-address-bar > .lg-address-side'), await box('.lg-address-bar > .lg-address'), await box('.lg-address-bar > .lg-address-side', 1)], [[34, 48, 48], [90, 222, 48], [320, 48, 48]]);
  assert.deepEqual([await box('.lg-mini-player > .lg-mini-body'), await box('.lg-mini-player > .lg-mini-play')], [[16, 298, 64], [322, 64, 64]]);
  const shot = (await p.screenshot()).toString('base64');
  const points = [0, 97, 194].flatMap((y) => [[43, y + 53], [139, y + 53], [269, y + 53], [346, y + 57]]).concat([[289, 351], [189, 331]]);
  near(await p.evaluate(async ([d, ps]) => {
    const i = new Image(); i.src = `data:image/png;base64,${d}`; await i.decode();
    const c = document.createElement('canvas'); c.width = i.width; c.height = i.height;
    const x = c.getContext('2d'); x.drawImage(i, 0, 0); return ps.map((q) => [...x.getImageData(...q, 1, 1).data.slice(0, 3)]);
  }, [shot, points]), [
    [164, 129, 135], [134, 130, 146], [140, 135, 152], [126, 123, 139], [183, 153, 157], [160, 155, 168], [164, 161, 174], [155, 151, 162],
    [208, 190, 192], [194, 193, 200], [198, 196, 204], [192, 191, 197], [252, 252, 253], [247, 247, 247]], 14, 'glass');
  await p.close();
});
const pixels = async (p, points) => {
  const shot = (await p.screenshot()).toString('base64');
  return p.evaluate(async ([d, ps]) => {
    const i = new Image(); i.src = `data:image/png;base64,${d}`; await i.decode();
    const c = document.createElement('canvas'); c.width = i.width; c.height = i.height;
    const x = c.getContext('2d'); x.drawImage(i, 0, 0); return ps.map((q) => [...x.getImageData(...q.map(Math.round), 1, 1).data.slice(0, 3)]);
  }, [shot, points]);
};
await test('clear glass over words: faint, without colour fringes, and bent only near the rim, as in Settings', async () => {
  const p = await context({viewport: {width: 402, height: 233}, deviceScaleFactor: 3});
  await p.goto(`${url}tests/search.html`); await p.waitForTimeout(1500);
  near(await pixels(p, [[900, 300], [1000, 240], [1000, 355], [190, 350]]), [[242, 238, 231], [242, 238, 231], [242, 239, 232], [242, 238, 231]], 6, 'body');
  const band = await pixels(p, Array.from({length: 60}, (_, i) => [460 + i * 5, 290]));
  const darkest = Math.min(...band.map((c) => c[1])); assert.ok(darkest < 215, `words ${darkest}`);
  const faint = await pixels(p, Array.from({length: 60}, (_, i) => [640 + i * 2, 290])), least = Math.min(...faint.map((c) => c[1]));
  assert.ok(least > 185 && least < 215, `words behind are ${least}, iOS has about 203`);
  for (const c of await pixels(p, Array.from({length: 40}, (_, i) => [340 + i * 2, 250]))) assert.ok(Math.abs((c[0] - c[2]) - 11) < 9, `fringe ${c}`);
  await p.close();
});
const glassBench = async (query, deviceScaleFactor = 3) => { const p = await context({viewport: {width: 402, height: 874}, deviceScaleFactor}); await p.goto(`${url}tests/glass.html?bare${query}`); await p.waitForTimeout(1200); return p; };
const flat = (hex) => `&src=${encodeURIComponent(`data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="402" height="874"><path fill="${hex}" d="M0 0h402v874H0z"/></svg>`)}`)}`;
await test('bare glass: clear and regular colours, light and dark, over an even colour', async () => {
  for (const [dark, hex, clear, regular] of [['', '#04738c', [27, 143, 168], [96, 203, 227]], ['&dark', '#024750', [28, 97, 106], [30, 92, 101]]]) {
    const p = await glassBench(dark + flat(hex)), [c, r] = await pixels(p, [[1040, 1260], [300, 1260]]);
    near([c], [clear], 7, 'clear'); near([r], [regular], 9, 'regular'); await p.close();
  }
});
await test('pieces of glass flow together by their spacing: apart, a thin waist, a thick one', async () => {
  const waist = async (spacing) => {
    const p = await glassBench(`&spacing=${spacing}${flat('#000000')}`), column = await pixels(p, Array.from({length: 156}, (_, i) => [420, 1770 + i])); await p.close();
    return column.filter((c) => c[1] > 60).length / 3;
  };
  const [none, thin, thick] = [await waist(13), await waist(24), await waist(36)];
  assert.ok(none < 1, `at 13 it is ${none}`); assert.ok(Math.abs(thin - 20) < 4, `at 24 it is ${thin}, should be about 20`); assert.ok(Math.abs(thick - 32) < 4, `at 36 it is ${thick}, should be about 32`);
});
await test('held glass grows by its size, leans with the finger even outside, and springs back past rest', async () => {
  const p = await glassBench('', 1), at = () => p.evaluate(() => { const r = document.getElementById('Interactive').getBoundingClientRect(); return [r.x + r.width / 2, r.width]; });
  const [x0, w0] = await at();
  await p.mouse.move(140, 520); await p.mouse.down(); await p.waitForTimeout(1500);
  const [, held] = await at(); assert.ok(Math.abs(held / w0 - 1.058) < 0.006, `grows ${held / w0}`);
  await p.mouse.move(340, 520, {steps: 4}); await p.waitForTimeout(500);
  const [x1, w1] = await at(); assert.ok(x1 - x0 > 1 && w1 > held, `leans ${x1 - x0}, ${w1}`);
  await p.evaluate(() => { const e = document.getElementById('Interactive'); window.least = 1e9; const f = () => { window.least = Math.min(window.least, e.getBoundingClientRect().width); requestAnimationFrame(f); }; f(); });
  await p.mouse.up(); await p.waitForTimeout(1500);
  const least = await p.evaluate(() => window.least); assert.ok(least < w0 - 1.5 && least > w0 - 6, `dips to ${least}`);
  assert.ok(Math.abs((await at())[1] - w0) < 0.1); await p.close();
});
await test('held switch: ring, shade and colours match the reference, light and dark', async () => {
  for (const [scheme, want] of [['light', {ring: 178, side: 232, top: 239, track: 203, low: 255}], ['dark', {ring: 7, side: 41, top: 47, track: 106, low: 52}]]) {
    const p = await context({viewport: {width: 402, height: 874}, deviceScaleFactor: 3});
    await p.goto(`${url}#switch`); await p.waitForTimeout(900);
    if (scheme === 'dark') { await p.evaluate(() => { location.hash = ''; }); await p.waitForTimeout(500); await p.getByText('Dark', {exact: true}).filter({visible: true}).first().click(); await p.evaluate(() => { location.hash = 'switch'; }); await p.waitForTimeout(900); }
    const b = await p.locator('.lg-toggle').filter({visible: true}).first().boundingBox(), y = b.y + 14;
    await p.mouse.move(b.x + 19, y); await p.mouse.down(); await p.waitForTimeout(1100);
    const lens = await p.locator('.lg-toggle .lg-knob-lens').filter({visible: true}).first().boundingBox();
    assert.ok(Math.abs(lens.width - 59) < 0.6 && Math.abs(lens.height - 37.6) < 0.6, `lens ${lens.width} x ${lens.height}`);
    const x = lens.x * 3, cx = x + 88, top = lens.y * 3, m = y * 3;
    const strip = (await pixels(p, Array.from({length: 7}, (_, i) => [x - 3 + i, m]))).map((c) => c[1]);
    assert.ok(Math.abs(Math.min(...strip) - want.ring) < 20, `ring ${strip}`);
    const [side, high, track, low] = (await pixels(p, [[x + 12, m], [cx, top + 16], [cx, m + 6], [cx, top + 100]])).map((c) => c[1]);
    for (const [got, to, what] of [[side, want.side, 'side'], [high, want.top, 'top'], [track, want.track, 'track'], [low, want.low, 'bottom']]) assert.ok(Math.abs(got - to) <= 8, `${scheme} ${what} is ${got}, should be ${to}`);
    await p.mouse.up(); await p.close();
  }
});
await test('slider levels: grey backdrop gives the three iOS 27 tones', async () => {
  for (const [level, want] of [[0, [125, 121, 136]], [0.5, [151, 147, 159]], [1, [189, 187, 195]]]) near(await (await scene({background: '#22202d', level}))([[705, 192]]), [want], 4, `level ${level}`);
});
// A line 14px below the top edge is seen in place, and again closer to the edge, upside down. The taller the bar, the further in:
// mirrored text on iOS puts it at about 4 device px in a bar 48 high and 12 in one 62 high.
for (const [height, want, slack] of [[48, 4, 2], [62, 12, 3]]) await test(`refraction in a bar ${height} high: straight through in the middle, mirrored at the rim`, async () => {
  const at = await scene({height, background: '#000', dark: 1, html: '<i style="position:absolute;left:0;right:0;top:53px;height:2px;background:#fff"></i>'});
  const lum = (await at(column(120, 72))).map((c) => c[1]);
  const peak = (from, to) => { let m = from; for (let i = from; i < to; i++) if (lum[i] > lum[m]) m = i; return m; };
  const direct = peak(28, 72), twin = peak(3, 20), dip = Math.min(...lum.slice(twin, direct));
  assert.ok(Math.abs(direct - 41) <= 4, `direct image at ${direct}`);
  assert.ok(Math.abs(twin - want) <= slack && lum[twin] > dip + 60, `mirror image at ${twin}: ${lum.slice(0, 46)}`);
});
await glass.close();

await test('toggle: click, drag and keyboard', async () => {
  const t = card('Toggle').getByRole('switch', {name: 'On', exact: true});
  await t.scrollIntoViewIfNeeded();
  await t.click(); assert.equal(await t.getAttribute('aria-checked'), 'false');
  const b = await t.boundingBox();
  await page.mouse.move(b.x + 15, b.y + 14); await page.mouse.down(); await page.mouse.move(b.x + 55, b.y + 14, {steps: 6});
  assert.equal(await t.getAttribute('data-held'), 'true'); await page.mouse.up();
  assert.equal(await t.getAttribute('aria-checked'), 'true');
  await t.press('Space'); assert.equal(await t.getAttribute('aria-checked'), 'false');
});
await test('slider: arrow keys and dragging', async () => {
  const s = card('Slider').locator('[role=slider]').first();
  const now = async () => Number(await s.getAttribute('aria-valuenow'));
  await s.press('ArrowRight'); assert.equal(await now(), 61);
  const b = await s.boundingBox();
  await page.mouse.move(b.x + 19, b.y + 14); await page.mouse.down(); await page.mouse.move(b.x + b.width / 2, b.y + 14, {steps: 5}); await page.mouse.up();
  assert.ok(Math.abs((await now()) - 50) <= 1, String(await now()));
});
await test('TabBar lens stays up until it arrives, and colours only what it covers', async () => {
  const t = card('TabBar'), track = t.locator('.lg-tabs-track');
  await t.locator('[role=tab]').nth(0).click(); await page.waitForTimeout(900);
  assert.equal(await track.getAttribute('data-lifted'), null);
  // Recorded in the page, since on a slow machine the lens can land before a question about it arrives.
  await track.evaluate((e) => {
    const log = window.lifts = [];
    window.liftsEnd = new MutationObserver(() => log.push([e.hasAttribute('data-lifted'), performance.now()]));
    window.liftsEnd.observe(e, {attributeFilter: ['data-lifted']});
  });
  await t.locator('[role=tab]').nth(2).click();
  await page.waitForTimeout(1100);
  const lifts = await page.evaluate(() => { window.liftsEnd.disconnect(); return window.lifts; });
  assert.deepEqual(lifts.map((l) => l[0]), [true, false], 'lifts once and lands once');
  assert.ok(lifts[1][1] - lifts[0][1] > 150, `glass for only ${lifts[1][1] - lifts[0][1]}ms`);
  assert.equal(await track.getAttribute('data-lifted'), null);
  const [pill, tab] = [await t.locator('.lg-pill').boundingBox(), await t.locator('[role=tab]').nth(2).boundingBox()];
  assert.ok(Math.abs(pill.x - tab.x) < 1 && Math.abs(pill.width - tab.width) < 1, 'the mark lands on the tab');
  assert.equal(await t.locator('.lg-tint').evaluate((e) => getComputedStyle(e).visibility), 'hidden');
  await t.locator('[role=tab]').nth(0).click(); await page.waitForTimeout(900);
});
await test('tab bar: tap, drag, prominent tab and back', async () => {
  const t = card('TabBar'), tabs = t.locator('[role=tab]'), sel = (i) => tabs.nth(i).getAttribute('aria-selected');
  await t.scrollIntoViewIfNeeded();
  await tabs.nth(2).click(); assert.equal(await sel(2), 'true');
  const a = await tabs.nth(2).boundingBox(), z = await tabs.nth(0).boundingBox();
  await page.mouse.move(a.x + 30, a.y + 20); await page.mouse.down(); await page.mouse.move(z.x + 30, z.y + 20, {steps: 8}); await page.mouse.up();
  assert.equal(await sel(0), 'true');
  await t.locator('.lg-tab-prominent').click(); assert.equal(await sel(0), 'false');
  await tabs.nth(0).click(); assert.equal(await sel(0), 'true');
});
await test('window: buttons keep clear of the title when the sidebar closes', async () => {
  const w = page.locator('body .d-mac .lg-window').last(); await w.scrollIntoViewIfNeeded();
  const gap = () => w.evaluate((e) => e.querySelector('.lg-titlebar > *').getBoundingClientRect().left - e.querySelector('.lg-traffic').getBoundingClientRect().right);
  await w.getByRole('button', {name: 'Sidebar'}).click(); await page.waitForTimeout(800); const shut = await gap();
  await w.getByRole('button', {name: 'Sidebar'}).click(); await page.waitForTimeout(800);
  assert.ok(shut > 4, `closed: ${shut}`); assert.ok(await gap() > 4);
});
await test('slider: glides to a tap, gives past the end and springs back', async () => {
  const s = card('Slider').locator('.lg-slider').first(); await s.scrollIntoViewIfNeeded();
  const r = await s.locator('.lg-slider-rail').boundingBox(), y = r.y + r.height / 2;
  const read = () => s.evaluate((e) => [Number(e.style.getPropertyValue('--lg-p')), parseFloat(e.style.getPropertyValue('--lg-over')) || 0]);
  await s.evaluate((e) => { window.__seen = []; new MutationObserver(() => window.__seen.push(Number(e.style.getPropertyValue('--lg-p')))).observe(e, {attributes: true, attributeFilter: ['style']}); });
  await page.mouse.click(r.x + 40, y); await page.waitForTimeout(900);
  const to = (await read())[0], seen = await page.evaluate(() => window.__seen);
  assert.ok(to < 0.2 && seen.some((p) => p > to + 0.02 && p < 0.58), `never in between: ${seen.slice(0, 8)}`);
  await page.mouse.move(r.x + 40, y); await page.mouse.down(); await page.mouse.move(r.x - 120, y, {steps: 5}); await page.waitForTimeout(100);
  const [p, over] = await read(); assert.equal(p, 0); assert.ok(over < -4 && over > -16, String(over));
  await page.mouse.up(); await page.waitForTimeout(1200);
  assert.ok(Math.abs((await read())[1]) < 0.1); assert.equal(await s.locator('.lg-slider-rail').getAttribute('data-held'), null);
});
await test('popover: grows out of its glass button and gives it back', async () => {
  const b = card('Popover, Tooltip, EditMenu').getByRole('button', {name: 'Popover'}); await b.scrollIntoViewIfNeeded();
  await b.click(); await page.waitForTimeout(900);
  const d = page.getByRole('dialog', {name: 'Info'}); assert.ok(await d.isVisible());
  assert.equal(await b.evaluate((e) => e.style.opacity), '0');
  await page.keyboard.press('Escape'); await page.waitForTimeout(1000);
  assert.equal(await d.count(), 0); assert.equal(await b.evaluate((e) => e.style.opacity), '');
});
await test('time wheel: runs on past 12 and stays in its middle copy', async () => {
  const w = card('DatePicker, TimePicker').getByRole('listbox', {name: 'Hour'}).first();
  const hour = () => w.locator('[aria-selected=true]').textContent();
  await w.focus(); const from = Number(await hour());
  for (let i = 0; i < 4; i++) { await page.keyboard.press('ArrowDown'); await page.waitForTimeout(650); }
  assert.equal(Number(await hour()), ((from + 3) % 12) + 1);
  const at = await w.evaluate((e) => e.scrollTop / 32); assert.ok(at >= 60 && at < 72, String(at));
});
await test('menu: opens focused, arrows move, submenu unfolds, Escape restores focus', async () => {
  const b = card('Menu, PopUpButton, ContextMenu').getByRole('button', {name: 'Menu', exact: true});
  await b.focus(); await page.keyboard.press('Enter');
  await page.waitForSelector('[role=menu][data-state=open]'); await page.waitForTimeout(700);
  assert.deepEqual((await size(page.locator('body [role=menu]').first()))[0], 250);
  for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowRight');
  await page.getByText('Archive', {exact: true}).last().waitFor();
  await page.keyboard.press('Escape'); await page.locator('body [role=menu]').first().waitFor({state: 'detached', timeout: 1500});
  assert.equal(await page.locator('body [role=menu]').count(), 0);
  assert.ok(await b.evaluate((e) => e === document.activeElement));
  // The button turns into the menu, so it is out of sight meanwhile and has to come back.
  await b.click(); await page.waitForTimeout(700); assert.equal(await b.evaluate((e) => getComputedStyle(e).opacity), '0');
  const [m, t] = [await page.locator('body .lg-menu-morph').boundingBox(), await b.boundingBox()]; assert.ok(Math.abs(m.y - t.y) < 1 && m.x < t.x + t.width && m.x + m.width > t.x);
  await page.keyboard.press('Escape'); await page.locator('body .lg-menu-morph').waitFor({state: 'detached', timeout: 5000}); assert.equal(await b.evaluate((e) => e.style.opacity), '');
});
await test('alert: 320 wide, traps focus, Escape closes', async () => {
  await card('Alerts, sheets, banners').getByRole('button', {name: 'Alert', exact: true}).click();
  const a = page.getByRole('alertdialog'); await a.waitFor();
  assert.equal((await size(a))[0], 320);
  for (let i = 0; i < 5; i++) { await page.keyboard.press('Tab'); assert.ok(await a.evaluate((e) => e.contains(document.activeElement))); }
  await page.keyboard.press('Escape'); await a.waitFor({state: 'detached'});
});
await test('sheet: medium detent, drags to large, drags away', async () => {
  await phone.scrollIntoViewIfNeeded();
  await phone.locator('.d-albums button').first().click();
  const s = phone.getByRole('dialog'); await s.waitFor(); await page.waitForTimeout(900);
  assert.ok(Math.abs((await size(s))[1] - 437) <= 2);
  const drag = async (dy) => { const b = await s.locator('header').boundingBox(); await page.mouse.move(b.x + 120, b.y + 8); await page.mouse.down(); await page.mouse.move(b.x + 120, b.y + 8 + dy, {steps: 12}); await page.mouse.up(); await page.waitForTimeout(900); };
  await drag(-300); assert.ok((await size(s))[1] > 780);
  await drag(700); assert.equal(await s.count(), 0);
});
await test('scrolling collapses the title and the tab bar', async () => {
  await phone.locator('.lg-scroll-content').evaluate((e) => e.scrollTo(0, 260)); await page.waitForTimeout(700);
  assert.ok(await phone.locator('.lg-scroll').evaluate((e) => e.hasAttribute('data-collapsed')));
  assert.deepEqual(await size(phone.locator('.lg-tabs')), [48, 48]);
  assert.equal((await phone.locator('.lg-tab-accessory').boundingBox()).y, (await phone.locator('.lg-tabs').boundingBox()).y);
});
await test('Mac: menu bar submenu and Search or Ask', async () => {
  const m = page.locator('body .d-mac'); await m.scrollIntoViewIfNeeded();
  await m.getByRole('menuitem', {name: 'File', exact: true}).click(); await m.getByText('Open With').hover();
  await m.getByText('Preview', {exact: true}).waitFor(); await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForTimeout(400);
  await m.getByLabel('Siri', {exact: true}).click(); await page.keyboard.type('mus'); await m.getByRole('option', {name: 'Music'}).waitFor(); await page.keyboard.press('Escape');
});
await test('Mac Control Center: toggles, details, sliders, editing and dragging', async () => {
  const m = page.locator('body .d-mac'); await m.scrollIntoViewIfNeeded();
  await m.getByLabel('Control Center', {exact: true}).first().click();
  const cc = m.getByRole('dialog', {name: 'Control Center'}); await cc.waitFor(); await page.waitForTimeout(700);
  const tile = (id) => cc.locator(`.lg-cc-tile[data-id="${id}"]`);
  assert.deepEqual(await Promise.all(['wifi', 'playing', 'stage', 'sound'].map((id) => size(tile(id)))), [[140, 64], [140, 140], [64, 64], [292, 64]]);
  const wifi = tile('wifi').getByRole('button', {name: 'Wi-Fi', exact: true}); await wifi.click(); assert.equal(await wifi.getAttribute('aria-pressed'), 'false');
  await cc.getByLabel('Wi-Fi details').click(); await cc.getByRole('radio', {name: 'Studio'}).click(); await page.waitForTimeout(500); await cc.getByLabel('Back').click();
  await tile('wifi').getByText('Studio').waitFor({timeout: 5000}); assert.equal(await wifi.getAttribute('aria-pressed'), 'true');
  const sound = cc.getByRole('slider', {name: 'Sound'}); await sound.scrollIntoViewIfNeeded(); const r = await sound.boundingBox(); await page.mouse.click(r.x + r.width * 0.25, r.y + r.height / 2);
  await page.waitForTimeout(200); const at = Number(await sound.getAttribute('aria-valuenow')); assert.ok(Math.abs(at - 0.25) <= 0.02, `${at} in ${JSON.stringify(r)}`);
  await cc.getByRole('button', {name: 'Edit Controls'}).click(); await page.waitForTimeout(500);
  await cc.getByLabel('Remove Hide Dock').click(); await tile('dock').waitFor({state: 'detached', timeout: 5000});
  await m.getByRole('button', {name: 'Add Timer'}).click(); assert.equal(await tile('timer').count(), 1);
  await tile('mirroring').scrollIntoViewIfNeeded();
  const order = () => cc.locator('.lg-cc-tile').evaluateAll((l) => l.map((e) => e.dataset.id)), a = await tile('stage').boundingBox(), b = await tile('mirroring').boundingBox();
  await page.mouse.move(a.x + 32, a.y + 32); await page.mouse.down(); await page.mouse.move(b.x + 32, b.y + 32, {steps: 6}); await page.mouse.up(); await page.waitForTimeout(500);
  const o = await order(); assert.ok(o.indexOf('stage') > o.indexOf('mirroring'));
  const find = m.getByPlaceholder('Search Controls'); await find.fill('calc'); const s = await m.getByRole('button', {name: 'Add Calculator'}).boundingBox(), g = await tile('focus').boundingBox();
  await page.mouse.move(s.x + 20, s.y + 20); await page.mouse.down(); await page.mouse.move(g.x + 60, g.y + 30, {steps: 8}); await page.mouse.up(); await page.waitForTimeout(500); assert.equal((await order()).filter((x) => x === 'calculator').length, 1);
  await tile('timer').click({button: 'right'}); await page.getByRole('menuitemcheckbox', {name: 'Medium'}).click(); await page.waitForTimeout(500); assert.deepEqual(await size(tile('timer')), [140, 64]);
  await m.getByRole('button', {name: 'Done'}).click(); await page.waitForTimeout(100); await page.keyboard.press('Escape'); await cc.waitFor({state: 'detached', timeout: 5000});
});
await test('Mac Control Center: a tile opens from where it stands and can be interrupted', async () => {
  const m = page.locator('body .d-mac'); await m.scrollIntoViewIfNeeded(); await m.getByLabel('Control Center', {exact: true}).first().click();
  const cc = m.getByRole('dialog', {name: 'Control Center'}); await cc.waitFor(); await page.waitForFunction(() => [...document.querySelectorAll('body .lg-cc .lg-cc-tile')].every((e) => !e.style.scale && !e.style.opacity && !e.style.translate), null, {timeout: 6000});
  await cc.getByLabel('Bluetooth details').click(); const d = cc.getByRole('group', {name: 'Bluetooth'}); await d.waitFor(); await page.waitForTimeout(60);
  await page.keyboard.press('Escape'); await d.waitFor({state: 'detached', timeout: 5000});
  assert.deepEqual(await cc.locator('.lg-cc-grid').evaluate((e) => [e.style.opacity, e.style.visibility, e.querySelector('[data-id=bluetooth]').style.visibility]), ['', '', '']);
  await page.keyboard.press('Escape'); await cc.waitFor({state: 'detached', timeout: 5000});
});
await test('Control Center on iPhone: pull down, tiles, open a module, push away', async () => {
  const f = page.locator('body .lg-phone').nth(1); await f.scrollIntoViewIfNeeded(); const s = f.locator('.lg-phone-screen'), b = await s.boundingBox();
  const drag = async (x, y, dy) => { await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x, y + dy, {steps: 10}); await page.mouse.up(); await page.waitForTimeout(900); };
  const cc = f.getByRole('dialog', {name: 'Control Center'});
  await drag(b.x + 340, b.y + 14, 40); assert.equal(await cc.count(), 0);
  await drag(b.x + 340, b.y + 14, 260); assert.equal(await cc.count(), 1);
  const wifi = cc.getByRole('button', {name: 'Wi-Fi', exact: true}); await wifi.click(); assert.equal(await wifi.getAttribute('aria-pressed'), 'false');
  await cc.getByRole('button', {name: 'Open Connectivity'}).focus(); await page.keyboard.press('Enter'); const g = cc.getByRole('group', {name: 'Connectivity'}); await g.waitFor(); await page.waitForTimeout(800);
  assert.ok((await size(g))[0] >= 330); await page.keyboard.press('Escape'); await g.waitFor({state: 'detached', timeout: 5000}); assert.equal(await cc.count(), 1);
  const v = cc.getByRole('slider', {name: 'Volume'}), r = await v.boundingBox(), was = Number(await v.getAttribute('aria-valuenow'));
  await drag(r.x + 30, r.y + 100, -40); assert.ok(Number(await v.getAttribute('aria-valuenow')) > was + 15); assert.equal(await v.evaluate((e) => e.style.transform), '');
  await drag(b.x + 200, b.y + 780, -240); await cc.waitFor({state: 'detached', timeout: 5000});
});
await test('Now Playing grows out of the mini player and goes back', async () => {
  await phone.scrollIntoViewIfNeeded(); await phone.locator('.lg-now-words').click(); const p = phone.getByRole('dialog', {name: 'Now Playing'}); await p.waitFor(); await page.waitForTimeout(900);
  assert.deepEqual(await size(p.locator('.lg-player-card')), [402, 874]); await p.getByRole('button', {name: 'Play', exact: true}).click(); await p.getByRole('button', {name: 'Pause'}).waitFor();
  const a = await p.locator('.lg-player-art').boundingBox(); await page.mouse.move(a.x + 90, a.y + 90); await page.mouse.down(); await page.mouse.move(a.x + 90, a.y + 420, {steps: 10}); await page.mouse.up(); await p.waitFor({state: 'detached', timeout: 5000});
  assert.equal(await phone.locator('.lg-tab-accessory').evaluate((e) => e.style.visibility), '');
});
await test('tab bar layouts: search field, prominent tint, sidebar', async () => {
  const c = card('TabBar layouts'); await c.scrollIntoViewIfNeeded(); const bar = c.locator('.lg-tabbar').first();
  await bar.getByRole('button', {name: 'Search'}).click(); const f = bar.getByPlaceholder('Artists, songs, lyrics'); await f.waitFor(); await page.waitForTimeout(700);
  assert.ok(await f.evaluate((e) => e === document.activeElement)); assert.deepEqual(await size(bar.locator('.lg-tabs')), [48, 48]);
  await bar.getByRole('button', {name: 'Back to Home'}).click(); await page.waitForTimeout(700); assert.equal((await size(bar.locator('.lg-tabs')))[1], 62);
  assert.deepEqual(await c.locator('.lg-tabbar .lg-tabs').evaluateAll((l) => [...new Set(l.map((e) => e.offsetHeight))].sort()), [44, 48, 62]);
  await c.getByRole('button', {name: 'Show sidebar'}).click(); await c.getByRole('button', {name: 'Show tab bar'}).click(); await c.getByRole('button', {name: 'Show sidebar'}).waitFor();
});
await test('keyboard types', async () => {
  const k = card('Keyboard'); await k.scrollIntoViewIfNeeded();
  for (const n of ['h', 'i']) await k.locator('.lg-key', {hasText: new RegExp(`^${n}$`)}).click();
  assert.equal(await k.locator('.d-typed').textContent(), 'hi');
});
await test('custom element renders glass', async () => {
  const painted = await page.evaluate(async () => {
    await import('/src/element.ts');
    const e = document.createElement('liquid-glass');
    e.style.cssText = 'position:fixed;left:20px;top:20px;width:90px;height:40px';
    document.body.append(e);
    await new Promise((r) => setTimeout(r, 600));
    const c = e.querySelector('canvas'), a = c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data[3];
    e.remove();
    return a;
  });
  assert.equal(painted, 255);
});
await test('Siri: the orb drops in, black above and clear below, and Escape sends it away', async () => {
  const p = await context({viewport: {width: 760, height: 700}});
  p.on('pageerror', (e) => problems.push(e.message));
  await p.goto(`${url}#siri`); await p.waitForTimeout(600);
  await p.locator('body').getByRole('button', {name: 'Speak'}).click();
  await p.locator('body').getByRole('region', {name: 'Siri'}).waitFor();
  await p.waitForTimeout(1500);
  const read = () => p.evaluate(() => {
    const c = document.querySelector('body .lg-siri canvas'), k = c.width / c.clientWidth, g = c.getContext('2d');
    // The canvas has a margin of 32px, so the orb's centre is at 182, 116.
    return [[182, 80], [182, 158], [182, 116 + 60], [20, 50]].map(([x, y]) => [...g.getImageData(x * k, y * k, 1, 1).data]);
  });
  const [top, bottom, below, far] = await read();
  assert.ok(Math.max(...top.slice(0, 3)) < 24 && top[3] === 255, `top is ${top}`);
  assert.ok(Math.max(...bottom.slice(0, 3)) > 60 && bottom[3] === 255, `bottom is ${bottom}`);
  assert.ok(below[3] > 20 && below[3] < 140, `shadow is ${below}`);
  assert.equal(far[3], 0);
  await p.keyboard.press('Escape'); await p.waitForTimeout(900);
  assert.equal(await p.locator('body .lg-siri').count(), 0);
  await p.context().close();
});
await test('Search or Ask: completes, lists, grows, and turns into a conversation', async () => {
  const p = await context({viewport: {width: 760, height: 700}});
  p.on('pageerror', (e) => problems.push(e.message));
  await p.goto(`${url}#siri`); await p.waitForTimeout(600);
  const b = p.locator('body'), field = b.getByRole('textbox', {name: 'Search or Ask'}), height = () => p.locator('body .lg-ask-body').evaluate((e) => e.offsetHeight);
  await b.getByRole('button', {name: 'Search or Ask'}).click(); await field.waitFor(); await p.waitForTimeout(500);
  assert.equal(await height(), 86);
  await p.keyboard.type('tab');
  await b.getByRole('option', {name: 'Tab Bar'}).waitFor();
  assert.match(await p.locator('body .lg-ask-text > div').textContent(), /^tab bar \u2014 Open$/i);
  await field.fill('What does it take to build a button out of nothing but light'); await p.waitForTimeout(800);
  assert.ok(await height() > 110, 'the field did not grow');
  assert.match(await p.locator('body .lg-ask-text > div').textContent(), /\u2014 Ask Siri$/);
  await b.getByRole('button', {name: 'Show Results'}).click(); await b.getByRole('option', {name: 'Standard Button'}).waitFor();
  await field.fill('Why is the sky blue?'); await p.keyboard.press('Enter');
  await b.getByRole('status', {name: 'Thinking'}).waitFor();
  await b.getByRole('log').getByText('would go').waitFor();
  const reply = b.getByRole('textbox', {name: 'Ask Siri'});
  assert.ok(await reply.evaluate((e) => e === document.activeElement), 'the reply field has no focus');
  await reply.fill('And at night?'); await p.keyboard.press('Enter');
  await p.waitForFunction(() => document.querySelectorAll('body .lg-ask-log [data-from=siri] p').length === 4);
  await p.keyboard.press('Escape'); await p.waitForTimeout(700);
  assert.equal(await p.locator('body .lg-ask').count(), 0);
  await p.context().close();
});
await test('Search or Ask: the places to look in, by pointer, keys and touch', async () => {
  const p = await context({viewport: {width: 1100, height: 760}, hasTouch: true});
  p.on('pageerror', (e) => problems.push(e.message));
  await p.goto(`${url}#siri`); await p.waitForTimeout(600);
  const b = p.locator('body'), start = b.getByRole('button', {name: 'Search or Ask'}), menu = b.getByRole('menu', {name: 'Look in'}), field = (name) => b.getByRole('textbox', {name, exact: true});
  await start.click(); await field('Search or Ask').waitFor(); await p.waitForTimeout(400);
  assert.equal(await menu.count(), 0, 'the menu is there before it is asked for');
  const at = await field('Search or Ask').boundingBox();
  await p.mouse.move(at.x + 40, at.y + 8); await p.mouse.move(at.x + 80, at.y + 10, {steps: 3}); await menu.waitFor();
  assert.deepEqual(await menu.getByRole('menuitem').evaluateAll((l) => l.map((e) => e.getAttribute('aria-keyshortcuts'))), ['Meta+1', 'Meta+2', 'Meta+3', 'Meta+4']);
  await menu.getByRole('menuitem', {name: 'Files'}).click(); await field('Files').waitFor();
  assert.ok(await field('Files').evaluate((e) => e === document.activeElement), 'the field lost its focus');
  assert.equal(await b.getByRole('option').count(), 5);
  await p.keyboard.type('trip'); await p.waitForTimeout(200);
  assert.match(await p.locator('body .lg-ask-text > div').textContent(), /^trip budget \u2014 Open$/i);
  await field('Files').fill(''); await p.keyboard.press('Backspace'); await field('Search or Ask').waitFor(); await menu.waitFor();
  await p.keyboard.type('tab'); await b.getByRole('option', {name: 'Tab Bar'}).waitFor(); assert.equal(await menu.count(), 0, 'the menu stays while typing');
  await field('Search or Ask').fill(''); await p.keyboard.press('Control+4'); await field('Clipboard').waitFor();
  await p.keyboard.press('Escape'); await p.waitForTimeout(700);
  await start.click(); await field('Search or Ask').waitFor(); await p.waitForTimeout(400);
  await field('Search or Ask').tap(); await menu.waitFor();
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter');
  await b.getByRole('dialog', {name: 'Applications'}).waitFor();
  await b.getByRole('button', {name: 'More'}).click();
  assert.equal(await b.getByRole('menu', {name: 'View'}).getAttribute('data-scheme'), 'dark');
  await p.context().close();
});
await test('Lock Screen: a clock of real glass, and what lies on small screens stays inside them', async () => {
  const p = await context({viewport: {width: 400, height: 340}});
  p.on('pageerror', (e) => problems.push(e.message));
  await p.goto(`${url}tests/clock.html`); await p.waitForTimeout(1200);
  // On the stem of the 1, beside it, and on its rim, as in Apple's picture of iOS 26: 220, 190 and nearly white.
  const digits = await p.locator('body .lg-lockclock-digits').boundingBox(), right = digits.x + digits.width, y = digits.y + 100;
  const shot = (await p.screenshot({clip: {x: Math.round(right - 30), y: Math.round(y), width: 40, height: 1}})).toString('base64');
  const row = await p.evaluate(async (d) => { const i = new Image(); i.src = `data:image/png;base64,${d}`; await i.decode(); const c = new OffscreenCanvas(i.width, 1).getContext('2d'); c.drawImage(i, 0, 0, 40, 1); return [...c.getImageData(0, 0, 40, 1).data]; }, shot), green = (x) => row[Math.round(x) * 4 + 1];
  const on = green(21), off = green(37), rim = Math.max(...Array.from({length: 40}, (_, x) => green(x)));
  assert.ok(Math.abs(on - off - 28) < 9 && rim > on + 15, `glass ${on}, sky ${off}, rim ${rim}`);
  await p.locator('body').getByRole('button', {name: 'Later'}).click(); await p.waitForTimeout(400);
  assert.ok((await p.locator('body .lg-lockclock-digits').boundingBox()).width > digits.width + 50, 'the digits did not change');
  await p.setViewportSize({width: 375, height: 700});
  const inside = async (of, m) => { const b = await p.locator(of).first().boundingBox(); assert.ok(Math.abs(b.x - m) < 1 && Math.abs(375 - b.x - b.width - m) < 1, `${of} spans ${b.x} to ${b.x + b.width}`); };
  await p.goto(`${url}#lock-screen`); await p.waitForTimeout(700); await inside('body .lg-notification', 8);
  await p.goto(`${url}#alert`); await p.waitForTimeout(700); await p.locator('body').getByRole('button', {name: 'Banner'}).click(); await p.waitForTimeout(900); await inside('body .lg-banner .lg-notification', 8);
  await p.goto(`${url}#menu`); await p.waitForTimeout(700); await p.locator('body .lg-context').first().click({button: 'right'}); await p.waitForTimeout(1100);
  const lift = await p.locator('body .lg-context-lift').boundingBox(), menu = await p.locator('body .lg-menu').last().boundingBox();
  assert.ok(Math.abs(lift.x - menu.x) < 1, `the menu starts at ${menu.x}, the preview at ${lift.x}`);
  await p.context().close();
});
await test('Movement: sheets slide, action sheets leave their button, a context menu lets go gradually', async () => {
  const p = await context({viewport: {width: 393, height: 800}}), body = p.locator('body');
  p.on('pageerror', (e) => problems.push(e.message));
  // Every frame from the click until `ms` later: boxes and visibility of what is asked for.
  const film = (act, of, ms) => p.evaluate(async ([act, of, ms]) => {
    const all = (s) => [...document.querySelectorAll(s)].find((e) => !e.closest('canvas')), out = [];
    if (act === 'Escape') document.activeElement.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true, cancelable: true}));
    else if (act) [...document.querySelectorAll('button')].find((b) => !b.closest('canvas') && b.textContent === act).click();
    for (const t = performance.now(); performance.now() - t < ms;) {
      await new Promise(requestAnimationFrame);
      const e = all(of), r = e?.getBoundingClientRect();
      out.push(e && {x: r.x, y: r.y, w: r.width, h: r.height, up: Number(getComputedStyle(e).getPropertyValue('--lg-up') || 0)});
    }
    return out;
  }, [act, of, ms]);
  await p.goto(`${url}#alert`); await p.waitForTimeout(700);
  const button = await body.getByRole('button', {name: 'Action sheet'}).boundingBox();
  const grown = (await film('Action sheet', '.lg-morph', 1100)).filter(Boolean), first = grown[0], last = grown.at(-1);
  assert.ok(Math.abs(first.w - button.width) < 2 && Math.abs(first.h - button.height) < 2 && Math.abs(first.x - button.x) < 2, `starts at ${JSON.stringify(first)}, the button is ${JSON.stringify(button)}`);
  assert.ok(Math.abs(last.w - 300) < 1 && last.x >= 8, JSON.stringify(last));
  assert.equal(await body.getByRole('button', {name: 'Cancel'}).count(), 0, 'Cancel is for sheets without a button');
  await film('Escape', '.lg-morph', 900);
  assert.equal(await body.locator('.lg-morph').count(), 0);
  assert.equal(await body.getByRole('button', {name: 'Action sheet'}).evaluate((e) => getComputedStyle(e).opacity), '1');
  await film('Sheet', '.lg-sheet', 1100);
  const closing = (await film('Escape', '.lg-sheet', 700)).filter(Boolean), heights = closing.map((f) => f.h);
  assert.ok(Math.max(...heights) - Math.min(...heights) < 2 && closing.at(-1).y > closing[0].y + 100, `the sheet went from ${heights[0]} to ${heights.at(-1)} px tall`);
  await p.goto(`${url}#menu`); await p.waitForTimeout(700); await body.locator('.lg-context').click({button: 'right'}); await p.waitForTimeout(1100);
  assert.equal(await body.locator('.lg-context').evaluate((e) => getComputedStyle(e).visibility), 'hidden');
  const down = await film('Escape', '.lg-context-lift', 900), seen = down.filter(Boolean).map((f) => f.up);
  assert.ok(seen.length > 2 && seen.some((v) => v > 0.05 && v < 0.95) && !down.at(-1), `the lift went ${seen.map((v) => v.toFixed(2))}`);
  assert.equal(await body.locator('.lg-context').evaluate((e) => getComputedStyle(e).visibility), 'visible');
  await p.goto(`${url}#search`); await p.waitForTimeout(700);
  const field = body.locator('.lg-search-row').first(), wide = (await field.locator('.lg-search').boundingBox()).width;
  await field.locator('input').click(); await p.waitForTimeout(900);
  assert.ok(Math.abs((await field.locator('.lg-search').boundingBox()).width - wide + 56) < 1);
  await field.getByRole('button', {name: 'Cancel'}).click(); await p.waitForTimeout(700);
  assert.equal(await field.getByRole('button', {name: 'Cancel'}).count(), 0);
  assert.ok(Math.abs((await field.locator('.lg-search').boundingBox()).width - wide) < 1);
  await p.context().close();
});
await test('App launcher: the size, grid and glass of the picture in the macOS 27 guide', async () => {
  // The bench is laid out by `#app { height: 100% }`, as many pages are. The glass has to see through to it all the same.
  const p = await context({viewport: {width: 1512, height: 987}});
  // The whole view first, from macOS 27 itself: the categories fill the row, 8 points apart, and are the glass plus 17.
  await p.goto(`${url}tests/launcher.html?all`); await p.waitForTimeout(1200);
  const root = await p.getByRole('dialog', {name: 'Applications'}).boundingBox(), chips = await p.locator('.lg-apps-chips button').evaluateAll((a) => a.map((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }));
  assert.equal(chips.length, 7);
  chips.forEach((c, i) => { assert.equal(c[3], 26); if (i) assert.ok(Math.abs(c[0] - chips[i - 1][0] - chips[i - 1][2] - 8) < .1, `gap ${i}`); });
  assert.ok(Math.abs(chips[0][0] - root.x - 20) < .1 && Math.abs(chips[6][0] + chips[6][2] - root.x - 824) < .1 && Math.abs(chips[0][1] - root.y - 67.3) < 1, 'the row of categories');
  const shade = await pixels(p, [[Math.round(chips[1][0] + 12), Math.round(chips[1][1] - 5)], [Math.round(chips[1][0] + 12), Math.round(chips[1][1] + 4)]]);
  near([shade[1]], [shade[0].slice(0, 3).map((v) => v + 17)], 3, 'category');
  await p.getByRole('button', {name: 'Productivity & Finance'}).click(); await p.waitForTimeout(1200);
  const at = (q) => p.locator(`body #app > .lg-root ${q}`).first().evaluate((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }), [x, y, w, h] = await at('.lg-apps');
  assert.ok(Math.abs(w - 844) < 1 && Math.abs(h - 578) < 1, `${w} x ${h}`);
  const icons = await p.locator('.lg-apps-item .lg-appicon-tile').evaluateAll((a) => a.map((e) => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y, r.width]; }));
  const middle = [77.3, 192.1, 306.7, 421.7, 536.7, 651.7, 766.3];
  middle.forEach((m, i) => assert.ok(Math.abs(icons[i][0] - x - m) < 1.5, `icon ${i} is ${icons[i][0] - x} in, should be ${m}`));
  assert.ok(Math.abs(icons[0][1] - y - 75.3) < 1.5, `first row ${icons[0][1] - y}`); assert.ok(Math.abs(icons[7][1] - icons[0][1] - 102.4) < 1, 'rows'); assert.equal(icons[0][2], 62);
  near(await pixels(p, [[Math.round(x + 600), Math.round(y + 400)]]), [[204, 189, 179]], 4, 'glass'); await p.context().close();
});
await test('App launcher with Siri on: the black field above a wider dark panel, as on a Mac with macOS 27', async () => {
  const p = await context({viewport: {width: 1200, height: 900}}); p.on('pageerror', (e) => problems.push(e.message));
  await p.goto(`${url}tests/launcher.html?siri&all&page=ecebea`); await p.waitForTimeout(2200);
  const box = p.getByRole('dialog', {name: 'Applications'}), rect = (q) => box.locator(q).first().evaluate((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }), field = await rect('.lg-apps-field'), [x, y, w, h] = await rect('.lg-apps-main');
  assert.deepEqual([field[2], field[3], w, h], [520, 86, 844, 521]); assert.ok(Math.abs(y - field[1] - 97) < .1, 'the gap'); assert.ok(Math.abs(field[0] + 260 - x - 422) < .1, 'the field is not centred');
  const chip = await rect('.lg-apps-chips button'), tile = await rect('.lg-appicon-tile'), line = await box.locator('.lg-apps-group').nth(1).boundingBox();
  assert.deepEqual([chip[0] - x, chip[1] - y, chip[3], tile[1] - y, line.y - y].map(Math.round), [20, 21, 26, 80, 179]);
  // Over a white window the field clears to half at most, the panel from half to nearly all.
  const light = (await pixels(p, [[5, field[1] + 5], [5, field[1] + 43], [5, field[1] + 80]].map(([, v]) => [Math.round(x + 480), Math.round(v)]).concat([[Math.round(x + 104), Math.round(y + 60)], [Math.round(x + 134), Math.round(y + 480)]]))).map((c) => c[1]);
  [0, 47, 106, 135, 205].forEach((v, i) => assert.ok(Math.abs(light[i] - v) < 14, `light ${light}`));
  await p.keyboard.type('sho'); assert.match(await box.locator('.lg-ask-text > div').textContent(), /^shortcuts \u2014 Open$/); await p.keyboard.press('Enter'); assert.equal(await p.locator('output').first().textContent(), 'opened Shortcuts');
  await box.waitFor({state: 'detached'}); await p.getByRole('button', {name: 'Open'}).click(); await box.getByRole('button', {name: 'Utilities'}).click(); assert.equal(await box.getByRole('option').count(), 1);
  await p.keyboard.press('Backspace'); await box.getByRole('button', {name: 'Utilities', exact: true}).waitFor(); await p.keyboard.type('why is it'); await p.keyboard.press('Enter'); assert.equal(await p.locator('output').first().textContent(), 'asked why is it');
  await p.context().close();
});
await test('App launcher: keyboard, categories, views, Siri and the way back', async () => {
  const p = await context({viewport: {width: 1200, height: 900}}); p.on('pageerror', (e) => problems.push(e.message));
  await p.goto(`${url}tests/launcher.html`);
  const box = p.getByRole('dialog', {name: 'Applications'}), field = box.getByRole('combobox'), said = () => p.locator('output').first().textContent(), on = () => box.locator('[aria-selected=true]').getAttribute('aria-label');
  const again = async () => { await box.waitFor({state: 'detached'}); await p.getByRole('button', {name: 'Open'}).click(); await box.waitFor(); await p.waitForTimeout(300); };
  await box.waitFor(); await p.waitForTimeout(400);
  assert.ok(await field.evaluate((e) => e === document.activeElement), 'the field has no focus');
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowRight'); assert.equal(await on(), 'Calendar');
  await p.keyboard.press('ArrowDown'); assert.equal(await on(), 'Contacts', 'below Calendar in the next group');
  await p.keyboard.type('sho'); assert.equal(await on(), 'Shortcuts'); await p.keyboard.press('Enter'); assert.equal(await said(), 'opened Shortcuts');
  await again(); await p.keyboard.type('ma'); assert.deepEqual(await box.getByRole('option').evaluateAll((a) => a.map((e) => e.getAttribute('aria-label'))), ['Mail', 'Time Machine', null]);
  await field.fill('why is the sky blue'); await p.keyboard.press('Enter'); assert.equal(await said(), 'asked why is the sky blue');
  await again(); await box.getByRole('button', {name: 'Utilities'}).click(); assert.equal(await box.getByRole('option').count(), 1);
  await p.keyboard.press('Backspace'); await box.getByRole('button', {name: 'Utilities', exact: true}).waitFor();
  assert.equal(await box.getByRole('option', {name: 'Health'}).count(), 1);
  await box.getByRole('button', {name: 'More'}).click(); await p.getByRole('menu').getByText('Show iPhone Apps').click(); await p.waitForTimeout(500);
  assert.equal(await box.getByRole('option', {name: 'Health'}).count(), 0);
  await box.getByRole('button', {name: 'More'}).click(); await p.getByRole('menu').getByText('List', {exact: true}).click(); await p.waitForTimeout(500);
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); assert.equal(await on(), 'Calendar', 'typing does not go on after the menu');
  await p.keyboard.press('Backspace'); assert.equal(await said(), 'back');
  await again(); await p.keyboard.press('Escape'); await box.waitFor({state: 'detached'}); await p.context().close();
});
const tarn = async (id, size = {width: 1640, height: 1000}) => { const p = await context({viewport: size}); p.on('pageerror', (e) => problems.push(e.message)); await p.goto(`${url}#${id}`); await p.waitForSelector('body .t-fit > *'); await p.waitForTimeout(1500); return p; };
await test('the Tarn dock measures 1189 x 105, and a widget grows a panel out of it that closes again', async () => {
  const p = await tarn('tarn'), box = await p.locator('body .t-dock').first().boundingBox();
  assert.ok(Math.abs(box.width - 1189) <= 2 && Math.abs(box.height - 105) <= 1, `${box.width} x ${box.height}`);
  const top = () => p.locator('body .t-grow').first().evaluate((e) => (e.style.visibility === 'hidden' ? 0 : e.offsetHeight - 26) + document.querySelector('.t-bar').offsetHeight);
  assert.ok(Math.abs(await top() - 105) < 1.5);
  await p.locator('body .t-dock').first().getByRole('button', {name: 'Calendar', exact: true}).click();
  await p.waitForTimeout(1200);
  assert.ok(Math.abs(await top() - 311) < 3, `open ${await top()}`);
  await p.keyboard.press('Escape'); await p.mouse.move(700, 300); await p.waitForTimeout(1200);
  assert.ok(Math.abs(await top() - 105) < 1.5, `closed ${await top()}`);
  await p.context().close();
});
await test('the Tarn island opens under the pointer to 1070 x 232 and closes behind it', async () => {
  const p = await tarn('tarn'), open = () => p.locator('body .t-island').first().evaluate((e) => [e.dataset.open !== undefined, e.querySelector('.t-notch').offsetWidth, e.querySelector('.t-notch').offsetHeight]);
  assert.equal((await open())[0], false);
  await p.mouse.move(820, 20); await p.waitForTimeout(900);
  assert.deepEqual(await open(), [true, 1070, 232]);
  await p.mouse.move(700, 600); await p.waitForTimeout(900);
  assert.equal((await open())[0], false);
  await p.context().close();
});
await test('in Tarn a drag carries on as thrown, a window comes out of its icon, and nothing repaints a clip or a blur on the way', async () => {
  const p = await tarn('tarn', {width: 1360, height: 860}), at = () => p.locator('body .t-floating').first().evaluate((e) => { const m = new DOMMatrix(getComputedStyle(e).transform); return [m.e, m.f]; });
  await p.waitForTimeout(600); const [x, y] = await at();
  await p.mouse.move(x + 150, y + 150); await p.mouse.down(); for (let i = 1; i <= 8; i++) { await p.mouse.move(x + 150 - i * 30, y + 150 + i * 4); await p.waitForTimeout(12); }
  const held = await at(); assert.ok(Math.abs(held[0] - (x - 240)) < 2, `${held}`);
  await p.mouse.up(); await p.waitForTimeout(900); const [end] = await at(); assert.ok(end < held[0] - 20, `stopped dead at ${end}`);
  await p.locator('body .t-dock').first().getByRole('button', {name: 'Folder', exact: true}).click(); await p.waitForTimeout(700);
  assert.equal(await p.evaluate(() => [...document.querySelectorAll('.t-dock *, .t-island *')].filter((e) => e.style.clipPath || /blur/.test(getComputedStyle(e).filter)).length), 0);
  await p.locator('body .t-grow').first().getByRole('button', {name: 'Figma'}).click();
  const size = () => p.locator('body .t-window .lg-window').first().evaluate((e) => e.getBoundingClientRect().width), early = await size(); await p.waitForTimeout(800);
  assert.ok(early < 520, `${early}`); assert.equal(Math.round(await size()), 520);
  await p.locator('body .t-window').first().getByRole('button', {name: 'Close'}).click(); await p.waitForTimeout(500); assert.equal(await p.locator('body .t-window').count(), 0);
  await p.context().close();
});
await test('the Tarn player has the sizes of its looks', async () => {
  const p = await tarn('tarn-player'), got = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('.t-gallery [data-sample]')].filter((e) => !e.closest('canvas')).map((e) => [e.dataset.sample, [e.firstChild.offsetWidth, e.firstChild.offsetHeight]])));
  assert.deepEqual(got, {full: [292, 437], half: [292, 291], square: [292, 291], lyrics: [292, 437], compact: [292, 160]});
  await p.context().close();
});
await test('the Tarn player comes off the dock, changes its look from its menu, and goes back', async () => {
  const p = await tarn('tarn'), body = p.locator('body'), player = body.locator('.t-floating .t-player').first(), c = await body.locator('[data-widget=music] .t-cover').first().boundingBox();
  await p.mouse.move(c.x + 20, c.y + 20); await p.mouse.down(); await p.mouse.move(c.x + 60, 500, {steps: 4}); await p.mouse.move(800, 300, {steps: 4}); await p.mouse.up(); await p.waitForTimeout(500);
  const at = await player.boundingBox();
  assert.ok(Math.abs(at.x - (800 - 146)) < 4 && Math.abs(at.y - 260) < 4, `${at.x} ${at.y}`);
  await player.click({button: 'right', position: {x: 100, y: 120}}); await p.waitForTimeout(500);
  await body.getByRole('menuitemcheckbox', {name: 'Compact'}).or(body.getByRole('menuitemradio', {name: 'Compact'})).or(body.getByRole('menuitem', {name: 'Compact'})).first().click(); await p.waitForTimeout(700);
  assert.equal(await player.getAttribute('data-look'), 'compact');
  await p.mouse.move(at.x + 100, at.y + 30); await p.mouse.down(); await p.mouse.move(800, 900, {steps: 6}); await p.mouse.up(); await p.waitForTimeout(700);
  assert.equal(await player.count(), 0);
  await p.context().close();
});
await test('glass does not show what a clip-path cuts away', async () => {
  const p = await glassBench('', 1), take = () => pixels(p, [[200, 200], [60, 290], [330, 130]]), before = await take();
  await p.evaluate(() => { const e = document.createElement('div'); e.style.cssText = 'position:absolute;inset:0;background:#000;clip-path:path("M0 860H60V874H0Z")'; document.querySelector('#Regular').parentElement.prepend(e); });
  await p.waitForTimeout(700); const after = await take(); await p.close();
  before.forEach((c, i) => c.forEach((v, n) => assert.ok(Math.abs(v - after[i][n]) <= 6, `${c} became ${after[i]}`)));
});
await test('Tarn takes the whole window, and its Back button brings the list again', async () => {
  const p = await tarn('tarn', {width: 1360, height: 860}), wide = () => p.locator('body .t-desk').first().evaluate((e) => e.offsetWidth);
  assert.equal(await wide(), 1360);
  await p.locator('body .t-exit').first().click(); await p.locator('body .d-list').first().waitFor();
  await p.context().close();
});
await test('no CSS filters stand in for the shader', async () => {
  assert.equal(await page.evaluate(() => [...document.body.querySelectorAll('*')].filter((e) => { const s = getComputedStyle(e); return s.backdropFilter !== 'none' || /url/.test(s.filter); }).length), 0);
});
await test('no runtime errors', () => assert.deepEqual(problems, []));
if (nth !== COUNT) { failed++; console.log(`FAIL  COUNT is ${COUNT} and there are ${nth} tests, so running in parts would leave some out`); }
await browser.close(); await server.close();
console.log(failed ? `\n${failed} failed` : '\nall passed');
process.exit(failed ? 1 : 0);
