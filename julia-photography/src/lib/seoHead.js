import { SITE_URL, SITE_NAME, pageGraph } from '@/data/structuredData';

/**
 * Kopfdaten einer Seite als neutrale Liste. Daraus schreibt
 * scripts/prerender.js das HTML, und im Browser aktualisiert applyHead()
 * dieselben Tags beim Seitenwechsel.
 */
export function headTags({ title, description, image, path = '/', jsonLd }) {
  const fullTitle = !title ? SITE_NAME : title.includes('Julia Mayr') ? title : `${title} | ${SITE_NAME}`;
  const url = `${SITE_URL}${path === '/' ? '/' : path}`;
  const imageUrl = image ? `${SITE_URL}${encodeURI(image)}` : null;

  const tags = [
    { tag: 'meta', key: 'name', attrs: { name: 'description', content: description } },
    { tag: 'link', key: 'rel', attrs: { rel: 'canonical', href: url } },
    { tag: 'meta', key: 'property', attrs: { property: 'og:type', content: 'website' } },
    { tag: 'meta', key: 'property', attrs: { property: 'og:locale', content: 'de_DE' } },
    { tag: 'meta', key: 'property', attrs: { property: 'og:site_name', content: SITE_NAME } },
    { tag: 'meta', key: 'property', attrs: { property: 'og:title', content: fullTitle } },
    { tag: 'meta', key: 'property', attrs: { property: 'og:description', content: description } },
    { tag: 'meta', key: 'property', attrs: { property: 'og:url', content: url } },
    { tag: 'meta', key: 'property', attrs: { property: 'og:image', content: imageUrl } },
    { tag: 'meta', key: 'name', attrs: { name: 'twitter:card', content: 'summary_large_image' } },
  ].filter((t) => Object.values(t.attrs).every((v) => v));

  return {
    title: fullTitle,
    tags,
    jsonLd: JSON.stringify(pageGraph(jsonLd)),
  };
}

const escapeHtml = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** HTML fuer den <head> einer vorgerenderten Seite. */
export function headHtml(head) {
  const lines = [`<title>${escapeHtml(head.title)}</title>`];
  for (const { tag, attrs } of head.tags) {
    const a = Object.entries(attrs)
      .map(([k, v]) => `${k}="${escapeHtml(v)}"`)
      .join(' ');
    lines.push(`<${tag} ${a} />`);
  }
  // "</" im JSON darf das Script-Tag nicht vorzeitig schliessen.
  lines.push(`<script type="application/ld+json" data-seo>${head.jsonLd.replace(/<\//g, '<\\/')}</script>`);
  return lines.join('\n    ');
}

/** Im Browser: vorhandene Tags aktualisieren, fehlende anlegen. */
export function applyHead(head) {
  document.title = head.title;
  for (const { tag, key, attrs } of head.tags) {
    const selector = `${tag}[${key}="${attrs[key]}"]`;
    let el = document.head.querySelector(selector);
    if (!el) {
      el = document.createElement(tag);
      document.head.appendChild(el);
    }
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  }
  let script = document.head.querySelector('script[data-seo]');
  if (!script) {
    script = document.createElement('script');
    script.type = 'application/ld+json';
    script.setAttribute('data-seo', '');
    document.head.appendChild(script);
  }
  script.textContent = head.jsonLd;
}
