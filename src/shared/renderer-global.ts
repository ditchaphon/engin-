// Entry for dist/renderer.js: the shared renderer as a plain script (window.OverlayRenderer).
import { OverlayRenderer } from './renderer.js';

(window as unknown as { OverlayRenderer: typeof OverlayRenderer }).OverlayRenderer = OverlayRenderer;
