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

There is no `backdrop-filter` and no SVG filter. A picture of the page is handed to the GPU, and for every piece of glass, in paint order, a shader refracts what is behind it, scatters it, remaps its tone and adds the rim. Glass on top of glass sees the glass below it. An idle page does no GPU work.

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

The lens that slides along a tab bar, its size, its flared sides and the band along its top and bottom come from a device photo taken mid-drag in dark mode, as does how dark bars lighten over black. The timing of its movement, the lens on switches and sliders, merging and Siri are matched to the rendered output of [uikit.even.how](https://uikit.even.how), a UIKit recreation and not a device. None of that site's code is used.

Not exact, or not verified:

- San Francisco and SF Symbols cannot be redistributed. Apple devices use the system font. Elsewhere it falls back to Inter or the system sans. Bring your own icons.
- macOS control sizes and the window radius are estimates.
- The lens profile was fitted by eye to that one capture. Siri's colours are matched by eye and by pixel samples.
- Dark menus at the default and tinted levels are not fitted to screenshots. Glass thickens from bar to panel as it grows, and both ends are measured, but the sizes in between are not. The dark tinted tone rests on one sample.

## Components

**Glass** Glass, GlassContainer, Material · **Buttons** Button, ButtonGroup, Toolbar · **Controls** Toggle, Slider, SegmentedControl, Stepper, Checkbox, RadioGroup · **Fields** TextField, SecureField, TextArea, SearchField, TokenField, ComboBox · **Menus** Menu, ContextMenu, PopUpButton, EditMenu, Popover, Tooltip · **Dialogs** alerts, action sheets, Sheet, banners · **Navigation** ScrollView, TabBar, Sidebar, PageView, PageControl · **Lists** List, ListRow, DisclosureGroup, Table · **Pickers** Calendar, DatePicker, TimePicker, ColorPicker · **Status** progress, gauges, rating, badges · **System** Keyboard, Notification, LiveActivity, Dynamic Island, Control Centre, widgets, app icons, Siri · **macOS** Window, MenuBar, Dock, Spotlight

`npm run dev` opens a gallery app with a screen for each. Add `?everything` to see them all on one page.

### Siri

```tsx
const [open, setOpen] = useState(false);
<Siri open={open} onOpenChange={setOpen} onAsk={(text) => ask(text)}>{answer}</Siri>
```

A wave of light leaves the side button, bends and blurs the page as it passes, and leaves a glow around the edge. The page stays usable underneath. `origin` moves the starting point. Leave out `onAsk` for the light alone. It brings the look only: answers are yours to supply.

## Development

```sh
npm install
npm run dev
npm run build
npm test        # runs both ways of drawing the page; needs Chromium 157 or later; set CHROMIUM_PATH to choose one
```

The demo shows public domain (CC0) works from the [Art Institute of Chicago](https://www.artic.edu/open-access/open-access-images).
