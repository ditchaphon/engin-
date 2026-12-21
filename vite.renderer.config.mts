// Second build step: dist/renderer.js, a plain script that sets window.OverlayRenderer,
// for other systems that load it with <script src="renderer.js"> (docs/INTEGRATION.md, method 3).
import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    lib: { entry: 'src/shared/renderer-global.ts', formats: ['iife'], name: 'OverlayRendererBundle', fileName: () => 'renderer.js' },
  },
});
