// LOCATION: src/lib/shareDesign.ts   (NEW file)
// Catterfly catalogue designs are NEVER shared as images. Customers share an app-generated link only.
import { Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import type { Design } from '../types';

/**
 * Public base URL used in shared links, e.g. 'https://catterfly.in'.
 * Leave '' until a website / universal-link domain exists — the app then falls back to its own
 * deep link (catterfly://design/<id>), which opens the app for anyone who has it installed.
 */
export const SHARE_BASE_URL: string = '';

export function buildDesignLink(id: string): string {
  const safeId = encodeURIComponent(id);
  const base: string = SHARE_BASE_URL;
  if (base) return `${base.replace(/\/$/, '')}/design/${safeId}`;
  return Linking.createURL(`design/${safeId}`);
}

/** Extracts the design id from any Catterfly design link (https, catterfly://, or exp:// in dev). */
export function parseDesignLink(url: string): string | null {
  const m = /(?:^|[/:])design\/([^/?#]+)/.exec(url);
  return m ? decodeURIComponent(m[1]) : null;
}

/** Opens the share sheet with text + link only (no image). Returns 'shared' | 'copied' | 'failed'. */
export async function shareDesignLink(design: Design): Promise<'shared' | 'copied' | 'failed'> {
  if (design.isCustom) return 'failed'; // customer-built designs are private
  const link = buildDesignLink(design.id);
  const message = `${design.name} — ₹${design.price.toLocaleString('en-IN')} on Catterfly\n${link}`;
  try {
    await Share.share({ message });
    return 'shared';
  } catch {
    try {
      await Clipboard.setStringAsync(link);
      return 'copied';
    } catch {
      return 'failed';
    }
  }
}