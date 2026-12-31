import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';

/** In Tarn OS's stylesheet `12u` is 12 units of its desktop, which grow and shrink with the window. */
const units = {postcssPlugin: 'units', Declaration(d: {value: string}) { if (/\du\b/.test(d.value)) d.value = d.value.replace(/(-?\d*\.?\d+)u\b/g, 'calc($1 * var(--u))'); }};

export default defineConfig(({mode}) => ({
  plugins: [react()],
  base: './',
  css: {postcss: {plugins: [units]}},
  build: mode === 'demo'
    ? {outDir: 'dist-demo'}
    : {
        cssCodeSplit: false,
        lib: {
          entry: {index: 'src/index.ts', core: 'src/core/index.ts', element: 'src/element.ts'},
          formats: ['es'],
          cssFileName: 'style',
        },
        rollupOptions: {external: [/^react($|\/)/, /^react-dom($|\/)/]},
      },
}));
