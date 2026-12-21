// Tournament Manager + Match Controller entry (index.html).
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { setFlush } from './store';
import { App } from './App';
import { initLegacy } from './legacy.js';
import './styles.css';

const root = createRoot(document.getElementById('root')!);
flushSync(() => root.render(<App />));   // the shell must be in the page before legacy.js draws (it looks up #page, #modal, #toast, …)
setFlush(flushSync);
initLegacy();
