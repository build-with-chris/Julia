/**
 * Rendert jede Seite beim Build zu fertigem HTML.
 *
 * Laeuft nach `vite build` (Browser-Paket in dist/) und
 * `vite build --ssr src/entry-server.jsx --outDir dist-ssr`. Ergebnis:
 *
 *   dist/index.html, dist/paare.html, ...  Text, Bilder, Kopfdaten und JSON-LD
 *                                          stehen im HTML, das JS hydriert nur.
 *   dist/404.html                          leere Huelle, rendert im Browser und
 *                                          leitet auf die Startseite weiter.
 *   dist/sitemap.xml, dist/llms.txt        aus denselben Routen und Kopfdaten.
 *
 * Vercel liefert /paare dank `cleanUrls` aus paare.html aus und antwortet auf
 * unbekannte Pfade mit 404.html und Status 404.
 */
import { readFile, writeFile, rm } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const ssrDir = path.join(root, 'dist-ssr');

const { render, routes, headHtml, business, SITE_URL, SITE_NAME } = await import(
  pathToFileURL(path.join(ssrDir, 'entry-server.js')).href
);

const template = await readFile(path.join(dist, 'index.html'), 'utf8');
const manifest = JSON.parse(await readFile(path.join(dist, '.vite/manifest.json'), 'utf8'));

if (!template.includes('<div id="root"></div>')) {
  throw new Error('dist/index.html: <div id="root"></div> nicht gefunden');
}

// JS-Pakete, die index.html ohnehin laedt
const entryKey = Object.keys(manifest).find((key) => manifest[key].isEntry);
const alreadyLoaded = new Set();
(function walk(key) {
  if (alreadyLoaded.has(key)) return;
  alreadyLoaded.add(key);
  (manifest[key].imports || []).forEach(walk);
})(entryKey);

/** modulepreload- und CSS-Links fuer das JS-Paket einer Seite. */
function preloadLinks(file) {
  if (!manifest[file]) throw new Error(`${file} fehlt im Vite-Manifest. Steht die Seite in src/routes.js?`);
  const seen = new Set();
  const links = [];
  (function walk(key) {
    if (seen.has(key) || alreadyLoaded.has(key)) return;
    seen.add(key);
    const chunk = manifest[key];
    links.push(`<link rel="modulepreload" crossorigin href="/${chunk.file}">`);
    (chunk.css || []).forEach((css) => links.push(`<link rel="stylesheet" crossorigin href="/${css}">`));
    (chunk.imports || []).forEach(walk);
  })(file);
  return links;
}

const outFile = (route) => (route.path === '/' ? 'index.html' : `${route.path.slice(1)}.html`);
const pages = [];

for (const route of routes) {
  const rendered = await render(route.path);
  const { head } = rendered;
  if (!head) throw new Error(`${route.path}: Die Seite setzt kein <SEO />`);
  if (rendered.html.length < 2000) throw new Error(`${route.path}: verdaechtig wenig HTML (${rendered.html.length} Zeichen)`);

  // React stellt Preloads fuer die ersten Bilder (Logo, Titelbild) vor das
  // HTML der Seite. Die gehoeren in den <head>, nicht in #root, das hydriert wird.
  const imagePreloads = rendered.html.match(/^(?:<link [^>]*\/>)*/)[0];
  const html = rendered.html.slice(imagePreloads.length);

  const page = template
    .replace(/<title>[\s\S]*?<\/title>\s*/, '')
    .replace(/<meta name="description"[^>]*>\s*/, '')
    .replace(
      '</head>',
      `  ${[headHtml(head), ...(imagePreloads.match(/<link [^>]*\/>/g) || []), ...preloadLinks(route.file)].join('\n    ')}\n  </head>`,
    )
    .replace('<div id="root"></div>', `<div id="root" data-prerendered>${html}</div>`);

  await writeFile(path.join(dist, outFile(route)), page);
  pages.push({ route, head, bytes: page.length });
}

// Leere Huelle fuer unbekannte Pfade
await writeFile(path.join(dist, '404.html'), template);

// sitemap.xml
const url = (p) => `${SITE_URL}${p}`;
await writeFile(
  path.join(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes.map((r) => `  <url><loc>${url(r.path)}</loc></url>`).join('\n')}
</urlset>
`,
);

// llms.txt: Kurzfassung fuer Sprachmodelle, aus denselben Daten wie die Seiten
const euro = (n) => `${n.toLocaleString('de-DE')} €`;
const services = [];
const others = [];
for (const { route, head } of pages) {
  const graph = JSON.parse(head.jsonLd)['@graph'];
  const service = graph.find((node) => node['@type'] === 'Service');
  if (service) {
    const offers = service.offers.map((offer) => {
      const price = offer.priceSpecification ? `ab ${euro(offer.priceSpecification.minPrice)}` : 'auf Anfrage';
      return `  - ${offer.name.replace(`${service.name} `, '')}: ${price}. ${offer.description}`;
    });
    services.push(`- [${service.name}](${url(route.path)}): ${service.description}\n${offers.join('\n')}`);
  } else if (route.path !== '/') {
    others.push(`- [${head.title}](${url(route.path)}): ${head.tags.find((t) => t.attrs.name === 'description').attrs.content}`);
  }
}
const areas = business.areaServed.map((a) => a.name).join(', ');
await writeFile(
  path.join(dist, 'llms.txt'),
  `# ${SITE_NAME}

> ${business.description}

Julia Mayr fotografiert in ${areas} und Umgebung. Die Anfahrt im Raum München ist in allen Paketen enthalten, bei Hochzeiten auch im Raum Augsburg und Landshut. Sitz: ${business.address.postalCode} ${business.address.addressLocality}. Anfragen über ${url('/kontakt')} oder per E-Mail an ${business.email}.

## Leistungen und Preise

${services.join('\n')}

## Weitere Seiten

${others.join('\n')}
`,
);

await rm(ssrDir, { recursive: true, force: true });

for (const { route, bytes } of pages) {
  console.log(`  ${outFile(route).padEnd(18)} ${(bytes / 1024).toFixed(1).padStart(6)} kB  ${route.path}`);
}
console.log(`  404.html, sitemap.xml, llms.txt`);
