import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Single-file build for the live preview. Drop the plugin when moving into the site's own build.
export default defineConfig({ base: './', plugins: [viteSingleFile()] });
