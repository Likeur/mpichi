/**
 * Héberge sur le site les photos citées dans le contenu.
 * Run: npm run photos
 *
 * Chaque photo est téléchargée une fois, puis déclinée en WebP dans
 * public/images/photos. Les correspondances vont dans src/data/photos.json,
 * lu par src/lib/photos.ts. Les photos déjà traitées ne sont pas redemandées.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import sharp from 'sharp';

const WIDTHS = [480, 960, 1600];
const QUALITY = 72;
const OUT = 'public/images/photos';
const DATA = 'src/data/photos.json';
const CACHE = 'node_modules/.cache/photos';
/** Wikimedia limite les téléchargements rapprochés. */
const PAUSE_MS = 3000;
const SOURCES = ['src/content/recettes', 'src/content/guides', 'src/pages/index.astro'];
const PHOTO_URL = /(?:image: *["']?|src: *')((?:https?:\/\/|\/images\/recettes\/)[^"'\n]*(?:'[\w%][^"'\n]*)*)/g;

const files = SOURCES.flatMap((source) =>
  source.endsWith('.astro')
    ? [source]
    : readdirSync(source).filter((name) => name.endsWith('.md')).map((name) => join(source, name)),
);
const urls = [
  ...new Set(
    files.flatMap((file) =>
      [...readFileSync(file, 'utf8').matchAll(PHOTO_URL)].map((match) => match[1].trim()),
    ),
  ),
].sort();

/** Nom de fichier lisible, tiré de l’adresse d’origine. */
function photoName(url) {
  const path = decodeURIComponent(new URL(url, 'https://mpichi.invalid').pathname);
  const slug = basename(path)
    .replace(/\.[a-z]+$/i, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 48)
    .replace(/^-|-$/g, '');
  return `${slug}-${hash(url.replace(/\?.*$/, '')).slice(0, 6)}`;
}

function hash(value) {
  return createHash('md5').update(value).digest('hex');
}

async function original(url) {
  if (url.startsWith('/')) return readFileSync(join('public', url));

  const cached = join(CACHE, hash(url).slice(0, 12));
  if (existsSync(cached)) return readFileSync(cached);

  for (let attempt = 1; ; attempt += 1) {
    const response = await fetch(url, {
      headers: { 'User-Agent': 'recipe-photo-mirror/1.0 (static site build)' },
    });
    if (response.ok && response.headers.get('content-type')?.startsWith('image/')) {
      const bytes = Buffer.from(await response.arrayBuffer());
      writeFileSync(cached, bytes);
      await sleep(PAUSE_MS);
      return bytes;
    }
    if (response.status !== 429 || attempt === 4) throw new Error(`HTTP ${response.status}`);
    const wait = Number(response.headers.get('retry-after')) || 60 * attempt;
    console.log(`  Limite atteinte, reprise dans ${wait} s`);
    await sleep(wait * 1000);
  }
}

mkdirSync(OUT, { recursive: true });
mkdirSync(CACHE, { recursive: true });

const known = existsSync(DATA) ? JSON.parse(readFileSync(DATA, 'utf8')) : {};
const photos = {};
const failures = [];
const save = () => writeFileSync(DATA, `${JSON.stringify(photos, null, 2)}\n`);

for (const url of urls) {
  const name = photoName(url);
  const done = known[url];
  if (done?.widths.every((width) => existsSync(join(OUT, `${done.name}-${width}.webp`)))) {
    photos[url] = done;
    continue;
  }

  try {
    const image = sharp(await original(url)).rotate();
    const { autoOrient } = await image.metadata();
    // Jamais d’agrandissement : la plus grande version s’arrête à la taille d’origine.
    const widths = [
      ...WIDTHS.filter((width) => width < autoOrient.width),
      ...(autoOrient.width <= WIDTHS.at(-1) ? [autoOrient.width] : []),
    ];
    for (const width of widths) {
      await image
        .clone()
        .resize({ width })
        .webp({ quality: QUALITY, effort: 6 })
        .toFile(join(OUT, `${name}-${width}.webp`));
    }
    photos[url] = { name, widths };
    console.log(`✓ ${name}`);
  } catch (error) {
    failures.push(`${url}\n    ${error.message}`);
  }
}

save();

const kept = new Set(
  Object.values(photos).flatMap(({ name, widths }) => widths.map((width) => `${name}-${width}.webp`)),
);
// Ne rien retirer si un téléchargement a échoué : l’ancienne version peut encore servir.
if (failures.length === 0) {
  for (const file of readdirSync(OUT)) if (!kept.has(file)) rmSync(join(OUT, file));
}

console.log(`${Object.keys(photos).length} / ${urls.length} photos hébergées sur le site.`);
if (failures.length > 0) {
  console.error(`Échecs (la photo reste chargée depuis son adresse d’origine) :\n  ${failures.join('\n  ')}`);
  process.exitCode = 1;
}
