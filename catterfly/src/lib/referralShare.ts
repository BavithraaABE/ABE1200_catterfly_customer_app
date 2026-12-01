// LOCATION: src/lib/referralShare.ts   (NEW FILE)
// Builds the invitation link / message and shares it (WhatsApp first, then the normal share sheet).
import { Linking, Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as ExpoLinking from 'expo-linking';
import { SHARE_BASE_URL } from './shareDesign';

/**
 * Invitation link.
 *  * With a website / universal-link domain in SHARE_BASE_URL (lib/shareDesign.ts):  https://catterfly.in/invite/CF483920K
 *    -> that page should send the visitor to the Play Store / App Store (installed app opens straight to registration).
 *  * Without a domain it falls back to the app's own deep link (catterfly://invite/CODE), which only works for people who
 *    already have the app. The share message always carries the plain CODE too, so a friend can type it in at sign-up.
 */
export function buildReferralLink(code: string): string {
  const base: string = SHARE_BASE_URL;
  if (base) return `${base.replace(/\/$/, '')}/invite/${encodeURIComponent(code)}`;
  return ExpoLinking.createURL(`invite/${encodeURIComponent(code)}`);
}

export function buildShareMessage(code: string, link: string, friendReward?: string): string {
  const gift = friendReward ? ` and get ${friendReward}` : '';
  return `Hi! I love Catterfly for custom-stitched blouses, kurtis & more. Join with my referral code ${code}${gift}.\n${link}`;
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await Clipboard.setStringAsync(text);
    return true;
  } catch {
    return false;
  }
}

/** Opens WhatsApp with the message ready to send (falls back to wa.me, then to the normal share sheet). */
export async function shareViaWhatsApp(message: string): Promise<'shared' | 'failed'> {
  const text = encodeURIComponent(message);
  try {
    await Linking.openURL(`whatsapp://send?text=${text}`);
    return 'shared';
  } catch {
    try {
      await Linking.openURL(`https://wa.me/?text=${text}`);
      return 'shared';
    } catch {
      return shareViaSheet(message);
    }
  }
}

/** The phone's share sheet (SMS, Telegram, Instagram, email, …). */
export async function shareViaSheet(message: string): Promise<'shared' | 'failed'> {
  try {
    await Share.share({ message });
    return 'shared';
  } catch {
    return 'failed';
  }
}