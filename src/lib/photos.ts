import photos from '../data/photos.json';

interface HostedPhoto {
  name: string;
  widths: number[];
}

const hosted: Record<string, HostedPhoto | undefined> = photos;

/**
 * Versions hébergées d’une photo, créées par `npm run photos`.
 * Une photo pas encore traitée garde son adresse d’origine.
 */
export function photo(url: string, width = 960): { src: string; srcset?: string } {
  const found = hosted[url];
  if (!found) return { src: url };

  const file = (size: number) => `/images/photos/${found.name}-${size}.webp`;
  const largest = Math.max(...found.widths);
  return {
    src: file(found.widths.find((size) => size >= width) ?? largest),
    srcset: found.widths.map((size) => `${file(size)} ${size}w`).join(', '),
  };
}
