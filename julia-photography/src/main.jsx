import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import { routes } from './routes'

// Ensure body scroll is enabled on mount
document.body.style.overflow = '';

const container = document.getElementById('root');
const app = (
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);

// Vorgerenderte Seiten (scripts/prerender.js) werden nur noch hydriert.
// Die 404-Seite und der Dev-Server rendern wie bisher im Browser.
if (container.hasAttribute('data-prerendered')) {
  hydrateRoot(container, app);
} else {
  createRoot(container).render(app);
}

// Wenn die Seite steht und der Browser Luft hat, die JS-Pakete der anderen
// Seiten holen. Ein Klick ins Menue wechselt dann ohne Wartezeit. Schlaegt das
// fehl, kuemmert sich App.jsx beim Seitenwechsel darum.
const whenIdle = window.requestIdleCallback || ((callback) => setTimeout(callback, 2000));
const prefetch = () => routes.forEach((route) => route.load().catch(() => {}));
window.addEventListener('load', () => whenIdle(prefetch), { once: true });
