// Builds the four pages into dist/. node server.js serves dist/ at http://127.0.0.1:5600/.
// npm run dev serves the same pages with hot reload and sends api/ and tours/ to server.js (start it first).
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const SERVER = 'http://127.0.0.1:' + (process.env.ROV_STUDIO_PORT || 5600);

export default defineConfig({
  base: './',                       // relative links: works at / (server.js) and at /<repo>/ (GitHub Pages)
  plugins: [react()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: { input: { index: 'index.html', studio: 'studio.html', player: 'player.html', output: 'output.html' } },
  },
  server: {
    port: 5173,
    proxy: { '/api': SERVER, '/tours': SERVER },
  },
});
