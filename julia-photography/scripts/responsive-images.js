/**
 * Erzeugt kleinere Fassungen aller Webbilder unter public/ und schreibt
 * src/data/imageManifest.json mit Breite, Hoehe und Varianten je Bild.
 *
 * Aufruf: npm run responsive-images
 * Nach jedem neuen oder getauschten Bild einmal laufen lassen und die
 * Aenderungen unter public/img/ sowie das Manifest mit einchecken.
 *
 * Die Varianten tragen einen Hash des Quellbilds im Namen. Wird ein Bild
 * unter demselben Namen ersetzt, entsteht eine neue URL. Deshalb darf
 * public/img/ in vercel.json als unveraenderlich gecacht werden.
 *
 * Bilder ohne Eintrag im Manifest funktionieren weiter, nur ohne srcset.
 */
import sharp from 'sharp';
import { createHash } from 'crypto';
import { readdir, readFile, writeFile, mkdir, rm, access } from 'fs/promises';
import { join, dirname, relative, sep, posix } from 'path';
import { fileURLToPath } from 'url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = join(root, 'public');
const outDir = join(publicDir, 'img');
const manifestPath = join(root, 'src', 'data', 'imageManifest.json');

// Zielbreiten in Pixeln. Eine Breite wird nur erzeugt, wenn sie hoechstens
// 75 Prozent der Quellbreite hat. Knapp darunter lohnt sich keine eigene
// Datei, dann nimmt der Browser das Original.
const WIDTHS = [480, 640, 960, 1600, 2400, 2880];
const MAX_SHARE = 0.75;
const QUALITY = 80;

async function findWebp(dir, out = []) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (full !== outDir) await findWebp(full, out);
    } else if (entry.name.toLowerCase().endsWith('.webp') && !entry.name.startsWith('._')) {
      out.push(full);
    }
  }
  return out;
}

const slug = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

async function exists(p) {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

async function processImage(file) {
  const rel = relative(publicDir, file).split(sep);
  const url = '/' + rel.join('/');
  const stem = rel[rel.length - 1].replace(/\.webp$/i, '');
  const dirSlug = rel.slice(0, -1).map(slug);

  const buffer = await readFile(file);
  const hash = createHash('sha1').update(buffer).digest('hex').slice(0, 8);
  const meta = await sharp(buffer).metadata();
  const turned = (meta.orientation ?? 1) >= 5;
  const width = turned ? meta.height : meta.width;
  const height = turned ? meta.width : meta.height;

  const variants = [];
  for (const w of WIDTHS.filter((w) => w <= width * MAX_SHARE)) {
    const name = `${slug(stem)}-${w}-${hash}.webp`;
    const target = join(outDir, ...dirSlug, name);
    if (!(await exists(target))) {
      await mkdir(dirname(target), { recursive: true });
      await sharp(buffer).rotate().resize({ width: w }).webp({ quality: QUALITY, effort: 5 }).toFile(target);
    }
    variants.push({ width: w, src: '/' + posix.join('img', ...dirSlug, name) });
  }

  return { url, width, height, variants };
}

async function main() {
  const files = (await findWebp(publicDir)).sort();
  const manifest = {};
  const keep = new Set();

  // Vier Bilder gleichzeitig reicht, sharp rechnet selbst schon parallel.
  const queue = [...files];
  const workers = Array.from({ length: 4 }, async () => {
    while (queue.length) {
      const file = queue.shift();
      const entry = await processImage(file);
      manifest[entry.url] = { width: entry.width, height: entry.height, variants: entry.variants };
      for (const v of entry.variants) {
        if (keep.has(v.src)) throw new Error(`Zwei Bilder ergeben denselben Variantennamen: ${v.src}`);
        keep.add(v.src);
      }
    }
  });
  await Promise.all(workers);

  // Varianten, zu denen es kein Quellbild mehr gibt, wieder entfernen.
  // Das betrifft nur erzeugte Dateien in public/img/.
  let removed = 0;
  if (await exists(outDir)) {
    for (const file of await findAll(outDir)) {
      const src = '/' + relative(publicDir, file).split(sep).join('/');
      if (!keep.has(src)) {
        await rm(file);
        removed++;
      }
    }
  }

  const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)));
  await writeFile(manifestPath, JSON.stringify(sorted, null, 2) + '\n');

  console.log(`${files.length} Bilder, ${keep.size} Varianten, ${removed} veraltete entfernt.`);
}

async function findAll(dir, out = []) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) await findAll(full, out);
    else out.push(full);
  }
  return out;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
