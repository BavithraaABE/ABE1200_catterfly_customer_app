// LOCATION: src/lib/acceptance.ts   (NEW file)
// Records that a customer ticked "I agree" to the Terms of Use and Privacy Policy, with the versions and exact wording shown.
// The tick happens on the login screen, before a Customer ID exists, so it is held as a pending record on this phone and
// attached to the customer by PrivacyProvider as soon as they are logged in.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PRIVACY_POLICY_VERSION, TERMS_VERSION, newId } from './privacy';

export interface AcceptanceRecord {
  id: string;
  customerId: string; // '' while pending
  termsVersion: string;
  privacyVersion: string;
  wording: string;
  at: string; // ISO timestamp of the tick
}

export const ACCEPTANCE_WORDING = 'I have read and agree to the Terms of Use and the Privacy Policy.';
const PENDING_KEY = 'catterfly:acceptance:pending';

export const makeAcceptance = (customerId = ''): AcceptanceRecord => ({
  id: newId('ACC'),
  customerId,
  termsVersion: TERMS_VERSION,
  privacyVersion: PRIVACY_POLICY_VERSION,
  wording: ACCEPTANCE_WORDING,
  at: new Date().toISOString(),
});

/** True when the latest acceptance covers the versions in force now. */
export const acceptanceIsCurrent = (list: AcceptanceRecord[]) => {
  const last = list[list.length - 1];
  return !!last && last.termsVersion === TERMS_VERSION && last.privacyVersion === PRIVACY_POLICY_VERSION;
};

export const savePendingAcceptance = (a: AcceptanceRecord) => AsyncStorage.setItem(PENDING_KEY, JSON.stringify(a)).catch(() => {});
export const clearPendingAcceptance = () => AsyncStorage.removeItem(PENDING_KEY).catch(() => {});
export const loadPendingAcceptance = async (): Promise<AcceptanceRecord | null> => {
  try {
    const raw = await AsyncStorage.getItem(PENDING_KEY);
    return raw ? (JSON.parse(raw) as AcceptanceRecord) : null;
  } catch {
    return null;
  }
};