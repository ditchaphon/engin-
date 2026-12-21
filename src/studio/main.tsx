// Overlay Studio entry (studio.html).
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { OverlayRenderer } from '../shared/renderer.js';
import { App } from './App';
import './styles.css';

(window as unknown as { OverlayRenderer: typeof OverlayRenderer }).OverlayRenderer = OverlayRenderer;
const root = createRoot(document.getElementById('root')!);
flushSync(() => root.render(<App />));   // the frame must be in the page before legacy.js looks up its elements
import('./legacy.js');
