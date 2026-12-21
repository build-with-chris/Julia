import { useContext, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { SeoCollectorContext } from '@/lib/seoContext';
import { headTags, applyHead } from '@/lib/seoHead';

/**
 * Titel, Beschreibung, Vorschaubild, Canonical und strukturierte Daten einer Seite.
 *
 * Beim Build (scripts/prerender.js) landen sie fest im HTML, damit Suchmaschinen
 * und KI-Agenten sie ohne JavaScript sehen. Im Browser werden sie beim
 * Seitenwechsel aktualisiert.
 *
 * <SEO
 *   title="Seitentitel"           // ohne "Julia Mayr" wird der Markenname angehaengt
 *   description="Meta-Description"
 *   image="/path/to/og-image.webp" // optional
 *   jsonLd={serviceSchema(...)}     // optional, siehe src/data/structuredData.js
 * />
 */
const SEO = ({ title, description, image, jsonLd }) => {
  const { pathname } = useLocation();
  const collect = useContext(SeoCollectorContext);
  const head = headTags({ title, description, image, path: pathname, jsonLd });

  // Nur beim Vorrendern gesetzt, dort laufen keine Effekte.
  if (collect) collect(head);

  const serialized = JSON.stringify(head);
  useEffect(() => {
    applyHead(JSON.parse(serialized));
  }, [serialized]);

  return null;
};

export default SEO;
