/**
 * Alle Seiten der Website an einer Stelle.
 *
 * - App.jsx laedt jede Seite als eigenes JS-Paket (React.lazy).
 * - scripts/prerender.js rendert jede Route beim Build zu fertigem HTML und
 *   kuendigt ueber `file` das passende JS-Paket per modulepreload an.
 * - Daraus entstehen auch sitemap.xml und llms.txt.
 *
 * Neue Seite: hier eintragen, sonst wird sie weder vorgerendert noch gefunden.
 */
export const routes = [
  { path: '/', file: 'src/pages/Home.jsx', load: () => import('./pages/Home.jsx') },
  { path: '/portrait', file: 'src/pages/PortraitPage.jsx', load: () => import('./pages/PortraitPage.jsx') },
  { path: '/paare', file: 'src/pages/PaarePage.jsx', load: () => import('./pages/PaarePage.jsx') },
  { path: '/familie', file: 'src/pages/FamiliePage.jsx', load: () => import('./pages/FamiliePage.jsx') },
  { path: '/hochzeiten', file: 'src/pages/HochzeitenPage.jsx', load: () => import('./pages/HochzeitenPage.jsx') },
  { path: '/about', file: 'src/pages/AboutPage.jsx', load: () => import('./pages/AboutPage.jsx') },
  { path: '/kontakt', file: 'src/pages/ContactPage.jsx', load: () => import('./pages/ContactPage.jsx') },
  { path: '/impressum', file: 'src/pages/ImpressumPage.jsx', load: () => import('./pages/ImpressumPage.jsx') },
  { path: '/datenschutz', file: 'src/pages/DatenschutzPage.jsx', load: () => import('./pages/DatenschutzPage.jsx') },
];
