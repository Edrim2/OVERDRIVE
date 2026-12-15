import { defineConfig } from 'vite';

// base './' → funciona no GitHub Pages de projeto (/OVERDRIVE/)
export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    sourcemap: true,
  },
});
