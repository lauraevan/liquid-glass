# Liquid Glass

iOS 27 and macOS 27 Liquid Glass for the web, drawn by WebGL2 shaders. React components, a framework-free core and a `<liquid-glass>` element.

```tsx
import {LiquidGlassProvider, TabBar, Button} from '@lauraevan/liquid-glass';
import '@lauraevan/liquid-glass/style.css';

<LiquidGlassProvider platform="ios" scheme="light" level={0.5}>
  <Button variant="prominent">Play</Button>
</LiquidGlassProvider>
```

`level` is the system Liquid Glass slider: 0 is clearest, 0.5 the default, 1 fully tinted.

Without React:

```js
import {attachGlass, opticsAt} from '@lauraevan/liquid-glass/core';
attachGlass(layer, {radius: 'capsule', optics: opticsAt(0)}); // an empty, absolutely positioned layer behind its siblings
```

```html
<liquid-glass radius="26" level="0.5">Hello</liquid-glass>
```

## How it renders

There is no `backdrop-filter` and no SVG filter. A picture of the page is handed to the GPU, and for every piece of glass, in paint order, a shader refracts what is behind it, scatters it, remaps its tone and adds the rim. Glass on top of glass sees the glass below it. While things move, only glass that changed or has something changing near it is drawn again. An idle page does no GPU work.

| Browser | How the page reaches the shader |
| --- | --- |
| Chromium 157 and later | The browser draws it, through [HTML-in-Canvas](https://html-in-canvas.dev/docs/overview/) |
| Safari, Firefox and others with WebGL2 | The package draws it: backgrounds, gradients, borders, images (always scaled to cover), icons, form values and text. Shadows, filters, masks, rotation and `::before`/`::after` behind glass are left out |
| No WebGL2 | Plain tinted surfaces |

Things to know:

- In Chromium the copy lives in a canvas outside `<body>`. Scope global queries to `body` (`document.body.querySelectorAll(...)`) or they will find elements twice.
- Browsers leave cross-origin iframes and images without CORS out of the copy, so glass over them shows a gap.
- After drawing into your own canvas behind glass, call `refreshGlass()`.

## Accuracy

The glass is fitted to native 3x screenshots of iOS 27: body colour in light and dark, how sharp and how scattered the backdrop is at the slider positions, rim light, hairline, and the selected tab. The bend at the edge was solved from mirrored text in two bars, 48 and 62pt high. `npm test` checks the pixel values.

The lens that slides along a tab bar, its size, its flared sides and the band along its top and bottom come from a device photo taken mid-drag in dark mode. How dark glass looks over black and dark grey comes from native screenshots. The default dark look, the lit bar around a held lens and the lens itself were then solved from a native screenshot of the Music bar taken mid-drag, which `tests/music.html` rebuilds and `npm test` compares. Menus take their positions from native context menus and their colours from those and the recreation below; `tests/menu.html` holds them to it. Cards on sheets follow a native sheet. The browser bar and the mini player follow native Safari and Podcasts (`tests/bars.html`), Safari's at three glass levels. Clear light glass was solved over known words from the sample in Settings (`tests/search.html`), dark glass over strong colours from Music in red and yellow, and the held switch and slider from the recreation below. Clear glass, regular glass larger than a bar, merging, and how glass swells, leans and springs back come from the same recreation, solved row by row and frame by frame over its own photo (`tests/glass.html`). The timing of its movement, the lens on switches and sliders, and merging are matched to the rendered output of [uikit.even.how](https://uikit.even.how), a UIKit recreation and not a device. None of that site's code is used.

Siri follows published material on macOS 27 and iPadOS 27: Apple's own screenshots and press screenshots for Search or Ask and the conversation, and recordings of the orb on iPad and iPhone for its look and motion.

Not exact, or not verified:

- San Francisco and SF Symbols cannot be redistributed. Apple devices use the system font. Elsewhere it falls back to Inter or the system sans. Bring your own icons.
- macOS control sizes and the window radius are estimates.
- The lens profile was fitted by eye to that one capture. Siri's orb is fitted to pixel samples of two recordings, compressed ones, and its wave to their look. Its size on a Mac is assumed to be that on an iPad. No recording of the orb on a Mac was available.
- Dark menus at the default and tinted levels are not fitted to screenshots. Glass thickens from bar to panel as it grows, and both ends are measured, but the sizes in between are not. The dark tinted tone rests on one sample.

## Components

**Glass** Glass, GlassContainer, Material · **Buttons** Button, ButtonGroup, Toolbar · **Controls** Toggle, Slider, SegmentedControl, Stepper, Checkbox, RadioGroup · **Fields** TextField, SecureField, TextArea, SearchField, TokenField, ComboBox · **Menus** Menu, ContextMenu, PopUpButton, EditMenu, Popover, Tooltip · **Dialogs** alerts, action sheets, Sheet, banners · **Navigation** ScrollView, TabBar, Sidebar, PageView, PageControl · **Lists** List, ListRow, DisclosureGroup, Table · **Pickers** Calendar, DatePicker, TimePicker, ColorPicker · **Status** progress, gauges, rating, badges · **System** Keyboard, Notification, LiveActivity, Dynamic Island, ControlCenter, Player, widgets, app icons · **Siri** Siri, SearchOrAsk, AppLauncher · **macOS** Window, MenuBar, Dock, Spotlight, MacControlCenter

`npm run dev` opens a gallery app with a screen for each. Add `?everything` to see them all on one page.

### Siri

```tsx
<Siri open={listening} onOpenChange={setListening} level={() => microphone.level} />
<SearchOrAsk open={open} onOpenChange={setOpen} search={find} onAsk={ask} messages={messages} busy={busy} modes={modes} />
<AppLauncher open={browsing} onOpenChange={setBrowsing} siri apps={apps} recent={['mail', 'notes']} onAsk={ask} onBack={search} />
```

`Siri` is the orb: it drips out of the top edge as liquid, black above and clear glass below, with a wave of light that follows `level` (0 to 1). `SearchOrAsk` is what Command Space opens on the Mac. It completes and lists what `search` returns, and offers everything else to Siri. Once there are `messages` it becomes a conversation. Browsers never see Command Space on a Mac, so open it with a shortcut of your own. Both bring the look only: hearing and answering are yours to supply.

`modes` are the places it can look in. They appear below the empty field when the pointer moves over it, on a tap or on Arrow Down: Applications, Files, Actions and Clipboard on macOS 27, with Command 1 to 4. One with `search` narrows the field down to that place until Backspace, one with `onSelect` leads elsewhere.

`ActionSheet` grows out of the glass button passed as `source`, as on iOS 26, and is dismissed with a tap outside. Without a `source` it opens in the middle and shows its Cancel button.

`LockClock` cuts its digits out of glass. They are drawn here rather than taken from a font, with the widths, strokes and light measured on Apple's pictures of the iOS 26 Lock Screen; `height` makes them longer without making them bolder. Those pictures show 9, 4, 1 and the colon, the other digits follow from them. `attachGlass` takes any such shape as `mask`.

`AppLauncher` shows every app in one panel: what the Apps icon in the Dock opens, and Command 1 in `SearchOrAsk` through `modes`. All of it is measured on macOS 27: the size, spacing and glass from the picture in Apple's user guide, the row of categories and the recent apps from screenshots of the June beta and the September release. Secondary text there is the glass less a fixed amount and a category is the glass plus one, so both keep the hue of what lies behind. `categories` sets their order. With `siri` it takes the look macOS 27 gives it while Siri is on: the black field of `SearchOrAsk` on its own, 11 points above a wider panel of dark glass, measured on a photo of a Mac. Handing an unmatched search to Siri (`onAsk`), the highlight of the selected app and the dark version are this package's own.

### Tab bars

```tsx
<TabBar items={tabs} search={{placeholder: 'Artists, songs, lyrics'}} />   // the prominent tab opens into a field
<TabBar items={tabs} accessory={<NowPlayingBar title="The Great Wave" artist="Hokusai" artwork={art} onNext={next} />} minimized={scrolled} />
<ScrollView footEdge="soft" footer={<MiniPlayer overline="The Long Gallery" title="Episode 12" artwork={art} playing onPlay={toggle} />}>…</ScrollView>
<AddressBar address="example.com" onBack={back} onPageMenu={menu} onReload={reload} onTabs={tabs} progress={loading} />
<TabBar items={tabs} layout="top" onSidebar={showSidebar} />                // iPad
```

`layout` is `bottom`, `compact` (landscape) or `top` (iPad), `show` is `both`, `icons` or `labels`. `fill`, `clear`, `tint` and `prominentTint` change the rest. The iPad and compact sizes come from the guidelines and by eye, not from measurements.

### Control Center

```tsx
<ControlCenter open={open} onOpenChange={setOpen} onEdit={edit} leading={signal} trailing={battery} pages={[{label: 'Music', icon, content}]}>
  <ControlModule label="Connectivity" expanded={<All />}>…</ControlModule>
  <ControlMedia title={title} artwork={artwork} />
  <ControlTile label="Torch" icon={<Icons.torch />} />
  <ControlSlider label="Brightness" icon={<Icons.sunDuo />} color="var(--lg-yellow)" />
</ControlCenter>
```

Pull it down from the top right corner of the screen, push it up or tap beside the tiles to close it, and hold a module to open it. The grid, the sizes and the tone of the glass were measured in one native 3x screenshot over a dark app. How much the page behind it is dimmed is estimated from the same picture, and the opened modules are assumptions. `Player` is the full Now Playing screen, which grows out of the mini player.

On iOS a `Menu` whose trigger is glass grows out of that glass and shrinks back into it.

Here and on the Mac, everything moves on springs that can be interrupted. No recording of the real animations was available, so their timing is by eye.

### Mac Control Center

```tsx
<MacControlCenter open={open} onOpenChange={setOpen} values={values} onValuesChange={setValues} playing={{title, artist, artwork}} />
```

Works without any setup, or with your own `controls`, `layout` and `values`. Positions, sizes, glyphs, the tone of the glass, its bend and its edge light were fitted to the picture of the macOS 27 panel in Apple's user guide. Edit Controls follows screenshots of macOS 26. What the detail views look like, how the slider knob appears under the pointer, and the motion are assumptions, as no picture of them on macOS 27 was available.

## Development

```sh
npm install
npm run dev
npm run build
npm test        # `node tests/run.mjs --part=1/3` runs a third; runs both ways of drawing the page; needs Chromium 157 or later; set CHROMIUM_PATH to choose one
```

`demo/tarn` is Tarn OS, a small web desktop built on the library: an island at the top edge, a dock of widgets whose panels grow out of the bar, a floating music player in several looks, wallpapers drawn in code, and a launcher. Its state is in `store.ts`; the music has no sound, and the weather, sales and sensor figures are samples, so connect your own there. The marks of real apps in `demo/tarn/brands.ts` come from the CC0 `gilbarbara/logos` set and stay the property of their owners.

The demo shows public domain (CC0) works from the [Art Institute of Chicago](https://www.artic.edu/open-access/open-access-images).
