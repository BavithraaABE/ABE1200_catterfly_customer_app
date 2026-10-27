// LOCATION: src/lib/catalogImages.ts   (REPLACE the existing file)
import { Image, type ImageSourcePropType } from 'react-native';
import { IMAGES } from './imageMap';

/**
 * Resolves a bare catalogue filename (e.g. "Aari_full_view.png") to a bundled
 * image source. Data files keep referring to images by their original plain
 * filename; Metro needs static require() paths, so they live in ./imageMap.ts.
 * Returns undefined for files that were referenced in the web project but never
 * shipped (a few optional catalogue photos) so callers can fall back gracefully.
 */
const isRemote = (f: string) => /^https?:\/\//i.test(f);

export function resolveCatalogImage(filename: string | undefined): ImageSourcePropType | undefined {
  if (!filename) return undefined;
  // Admin-uploaded images (e.g. materials) arrive as full https URLs; bundled ones as plain filenames.
  if (isRemote(filename)) return { uri: filename };
  return IMAGES[filename];
}

/** Same lookup, but returns a URI string (needed when an image is sent to an AI API). */
export function resolveCatalogUri(filename: string | undefined): string {
  if (filename && isRemote(filename)) return filename;
  const src = resolveCatalogImage(filename);
  if (!src) return '';
  return Image.resolveAssetSource(src)?.uri ?? '';
}

export const getDesignImage = resolveCatalogImage;