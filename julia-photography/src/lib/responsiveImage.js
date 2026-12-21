import manifest from '@/data/imageManifest.json';

/**
 * Liefert die Attribute fuer ein <img>: src, srcSet, sizes, width und height.
 *
 * Die Varianten erzeugt `npm run responsive-images` (scripts/responsive-images.js).
 * `sizes` beschreibt, wie breit das Bild auf der Seite ungefaehr dargestellt wird.
 * Daraus waehlt der Browser die kleinste Datei, die scharf genug ist.
 *
 * Fehlt ein Bild im Manifest, kommt nur `src` zurueck. Die Seite funktioniert
 * dann weiter, laedt aber das volle Bild.
 */
export function responsiveImage(src, sizes) {
  const entry = manifest[src];
  if (!entry) return { src };

  // srcset trennt Kandidaten an Leerzeichen, deshalb das Original kodieren.
  const candidates = [
    ...entry.variants.map((v) => `${v.src} ${v.width}w`),
    `${encodeURI(src)} ${entry.width}w`,
  ];

  return {
    src,
    srcSet: candidates.join(', '),
    sizes,
    width: entry.width,
    height: entry.height,
  };
}

/** Nur Breite und Hoehe, fuer Bilder ohne Varianten. */
export function imageSize(src) {
  const entry = manifest[src];
  return entry ? { width: entry.width, height: entry.height } : {};
}
