import { lazy, Suspense, useEffect } from 'react';
import { Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { routes } from './routes';

// Jede Seite ist ein eigenes JS-Paket. Der Router kommt von aussen:
// BrowserRouter im Browser (main.jsx), StaticRouter beim Vorrendern
// (entry-server.jsx).
const pages = routes.map((route) => ({ ...route, Page: lazy(route.load) }));

// Component to ensure scrolling is enabled on route changes
function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    // Ensure body scroll is enabled
    document.body.style.overflow = '';
    // Scroll to top on route change
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

function App() {
  return (
    <>
      <ScrollToTop />
      {/* Beim Hydrieren einer vorgerenderten Seite bleibt deren HTML stehen,
          bis das JS-Paket der Seite geladen ist. Bei einem Seitenwechsel
          zeigt der Router die alte Seite, bis die neue bereit ist. */}
      <Suspense fallback={null}>
        <Routes>
          {pages.map(({ path, Page }) => (
            <Route key={path} path={path} element={<Page />} />
          ))}
          {/* Unbekannte Pfade auf die Startseite. Ohne das zeigt jeder Tippfehler
              und jeder alte Link, etwa auf die entfernte Koenigsbrunn-Anmeldung,
              eine weisse Seite. Der Server antwortet dort mit 404. */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </>
  );
}

export default App;
