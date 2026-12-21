/**
 * Einstieg fuer das Vorrendern beim Build (scripts/prerender.js), nicht fuer den Browser.
 */
import { StrictMode } from 'react';
import { prerenderToNodeStream } from 'react-dom/static';
import { StaticRouter } from 'react-router-dom';
import App from './App.jsx';
import { SeoCollectorContext } from './lib/seoContext';

export { routes } from './routes';
export { headHtml } from './lib/seoHead';
export { business, SITE_URL, SITE_NAME } from './data/structuredData';

/** Rendert eine Route zu HTML und liefert die Kopfdaten, die die Seite gesetzt hat. */
export async function render(url) {
  let head = null;
  const { prelude } = await prerenderToNodeStream(
    <StrictMode>
      <SeoCollectorContext value={(h) => { head = h; }}>
        <StaticRouter location={url}>
          <App />
        </StaticRouter>
      </SeoCollectorContext>
    </StrictMode>,
  );

  let html = '';
  for await (const chunk of prelude) html += chunk;
  return { html, head };
}
