// LOCATION: src/data/contact.ts   (NEW file)
// Catterfly contact details. Change them here and they update everywhere.
import { Linking } from 'react-native';

export const CONTACT = {
  phoneDial: '+917449191199',        // used when the customer taps to call
  phoneDisplay: '+91 74491 91199',   // what the customer sees
  email: 'catterfly.ai@gmail.com',
} as const;

export const callUs = () => Linking.openURL(`tel:${CONTACT.phoneDial}`).catch(() => {});
export const emailUs = () => Linking.openURL(`mailto:${CONTACT.email}`).catch(() => {});