import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({mode}) => ({
  plugins: [react()],
  base: './',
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
