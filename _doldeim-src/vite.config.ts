import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Two single-file builds: the free page (index.html) and, with --mode premium, the premium page.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [viteSingleFile()],
  build: mode === 'premium'
    ? { outDir: 'dist-premium', rollupOptions: { input: 'premium.html' } }
    : { outDir: 'dist' },
}));
