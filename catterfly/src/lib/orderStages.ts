// LOCATION: src/lib/orderStages.ts   (NEW file)
// Text (English + Tamil) for every step of the production journey, plus a few small UI labels.
import type { OrderStage } from '../types';
import { useLanguage } from '../contexts/LanguageContext';

type Bi = { en: string; ta: string };

export const STAGE_TEXT: Record<OrderStage, { label: Bi; desc: Bi }> = {
  Confirmed: {
    label: { en: 'Order Confirmed', ta: 'ஆர்டர் உறுதி செய்யப்பட்டது' },
    desc: { en: 'We have received your order and payment.', ta: 'உங்கள் ஆர்டரையும் கட்டணத்தையும் பெற்றோம்.' },
  },
  Measurement: {
    label: { en: 'Measurement Confirmed', ta: 'அளவீடு உறுதி செய்யப்பட்டது' },
    desc: { en: 'Your measurements are verified and sent to our tailor.', ta: 'உங்கள் அளவீடுகள் சரிபார்க்கப்பட்டு எங்கள் தையல்காரருக்கு அனுப்பப்பட்டன.' },
  },
  Cutting: {
    label: { en: 'Cutting', ta: 'வெட்டுதல்' },
    desc: { en: 'Your fabric is being cut to your exact measurements.', ta: 'உங்கள் துணி உங்கள் அளவீடுகளுக்கு ஏற்ப வெட்டப்படுகிறது.' },
  },
  Stitching: {
    label: { en: 'Stitching', ta: 'தையல்' },
    desc: { en: 'Our tailor is stitching your outfit.', ta: 'எங்கள் தையல்காரர் உங்கள் ஆடையைத் தைக்கிறார்.' },
  },
  'Quality Check': {
    label: { en: 'Quality Check', ta: 'தரச் சோதனை' },
    desc: { en: 'Every stitch and fit is checked before it leaves us.', ta: 'ஒவ்வொரு தையலும் அளவும் அனுப்பும் முன் சரிபார்க்கப்படுகிறது.' },
  },
  'Ready for Delivery': {
    label: { en: 'Ready for Delivery', ta: 'டெலிவரிக்கு தயார்' },
    desc: { en: 'Your outfit is packed and ready to be dispatched.', ta: 'உங்கள் ஆடை பேக் செய்யப்பட்டு அனுப்பத் தயாராக உள்ளது.' },
  },
  'Out for Delivery': {
    label: { en: 'Out for Delivery', ta: 'டெலிவரிக்கு புறப்பட்டது' },
    desc: { en: 'Our delivery partner is on the way to you.', ta: 'எங்கள் டெலிவரி பார்ட்னர் உங்களை நோக்கி வருகிறார்.' },
  },
  Delivered: {
    label: { en: 'Delivered', ta: 'டெலிவரி செய்யப்பட்டது' },
    desc: { en: 'Your outfit has been delivered. Enjoy!', ta: 'உங்கள் ஆடை டெலிவரி செய்யப்பட்டது. மகிழுங்கள்!' },
  },
};

/** Steps that are simply "done" events (shown with a tick as soon as they are reached). */
export const EVENT_STAGES: OrderStage[] = ['Confirmed', 'Measurement', 'Delivered'];

const UI = {
  journey: { en: 'Your order journey', ta: 'உங்கள் ஆர்டர் பயணம்' },
  step: { en: 'Step {n} of {total}', ta: 'படி {n} / {total}' },
  now: { en: 'In progress', ta: 'நடைபெறுகிறது' },
  current: { en: 'Current status', ta: 'தற்போதைய நிலை' },
} satisfies Record<string, Bi>;

export function useStageText() {
  const { language } = useLanguage();
  const l = language === 'ta' ? 'ta' : 'en';
  return {
    label: (s: OrderStage) => STAGE_TEXT[s]?.label[l] ?? s,
    desc: (s: OrderStage) => STAGE_TEXT[s]?.desc[l] ?? '',
    ui: (k: keyof typeof UI, vars?: Record<string, string | number>) =>
      Object.entries(vars ?? {}).reduce((str, [key, v]) => str.replace(`{${key}}`, String(v)), UI[k][l]),
  };
}