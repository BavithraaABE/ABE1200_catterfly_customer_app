// LOCATION: src/data/faqs.ts   (NEW file)
// Customer FAQs. Short answers that point to the CONTROLLING policy (slugs from src/data/legalPolicies.ts).
//
// DRAFTING RULES (keep them when you edit):
//  * Every answer only restates what the linked policy already says. Do NOT add a fee, deadline, exclusion or guarantee here.
//  * If something in a policy is still a [placeholder] (a period, a charge, a cut-off), the FAQ does NOT quote a figure — it sends the customer to the policy.
//  * If an FAQ and a policy ever disagree, the policy controls (subject to applicable law and statutory rights) — the page says so.
//  * Re-check this file whenever a policy or an app workflow changes, then bump FAQ_REVIEWED_AGAINST.
import { LEGAL } from './legalPolicies';

/** The policy version these answers were last checked against (see TERMS_VERSION in legalPolicies.ts). */
export const FAQ_REVIEWED_AGAINST = '1.0-draft';

export interface FaqItem {
  id: string;
  q: string;
  /** short plain-language answer; 1–3 sentences */
  a: string;
  /** controlling policy slug(s); the first is the main one. Must exist in POLICIES (or be 'privacy-centre') */
  policies: string[];
  /** optional shortcut into the app */
  cta?: { label: string; to: string };
}

export interface FaqCategory {
  id: string;
  title: string;
  items: FaqItem[];
}

export const FAQ_CATEGORIES: FaqCategory[] = [
  {
    id: 'account',
    title: 'Account',
    items: [
      {
        id: 'account-create',
        q: 'How do I create an account?',
        a: 'Register with your mobile number and verify it with an OTP. Give your accurate name, mobile number, email (where asked) and address, and keep them up to date. You must be 18 or older to place orders; a person under 18 may use the platform only through a parent or guardian.',
        policies: ['terms-of-use'],
      },
      {
        id: 'account-mobile',
        q: 'How do I update my mobile number?',
        a: 'Open Profile → My Account, change your mobile number and tap Save changes. The Terms ask you to keep your details accurate and up to date. If you cannot change it yourself, contact support.',
        policies: ['terms-of-use'],
        cta: { label: 'Open My Account', to: '/my-account' },
      },
    ],
  },
  {
    id: 'fabric',
    title: 'Fabric',
    items: [
      {
        id: 'fabric-only',
        q: 'Can I buy fabric without stitching?',
        a: 'Yes. You can buy material only, or material with stitching (Shop & Stitch). If tailoring is full or paused, you can still buy the material without stitching.',
        policies: ['terms-of-use', 'customisation-stitching-policy'],
        cta: { label: 'Shop materials', to: '/materials' },
      },
      {
        id: 'fabric-own',
        q: 'Can I use my own fabric?',
        a: 'Not at present. We do not accept customer-owned fabric unless CATTERFLY publishes that service in the app. You choose from the materials listed as available in the catalogue.',
        policies: ['customisation-stitching-policy', 'terms-of-use'],
      },
    ],
  },
  {
    id: 'design',
    title: 'Design',
    items: [
      {
        id: 'design-neckline',
        q: 'Can I customise the neckline and sleeves?',
        a: 'Depending on the garment, you can choose the pattern, neckline, back neck, sleeve and bottom style (and embroidery or embellishment for blouses). The app shows only the choices available for the garment you selected. Please check them in the order summary before you confirm.',
        policies: ['customisation-stitching-policy'],
      },
      {
        id: 'design-upload',
        q: 'Can I upload a reference image?',
        a: 'Where the app offers it, yes. An uploaded image is a design reference only. The final result depends on fabric suitability and stitching feasibility, and CATTERFLY reviews your upload before final confirmation. Any additional charge is shown to you before you confirm.',
        policies: ['customisation-stitching-policy', 'customer-consent-photo-usage'],
      },
    ],
  },
  {
    id: 'measurements',
    title: 'Measurements',
    items: [
      {
        id: 'meas-own',
        q: 'Can I enter my own measurements?',
        a: 'Yes. Self-measurement is one of the options shown in the app, with a guide for each measurement. The app checks your entries and flags anything unusual for you to review. Your order is finalised with the measurements you explicitly confirm.',
        policies: ['measurement-fitting-policy'],
        cta: { label: 'Choose a measurement method', to: '/measurement-choice' },
      },
      {
        id: 'meas-rep',
        q: 'Can I request a representative?',
        a: 'A representative visit is by appointment and is offered only where a representative is available for your area. If it is not available, you can still use self-measurement or video assistance, where available. Measurements taken by a representative are used only after you have reviewed and approved them.',
        policies: ['measurement-fitting-policy', 'shipping-delivery-policy'],
        cta: { label: 'Book a measurement visit', to: '/book-measurement' },
      },
    ],
  },
  {
    id: 'visits',
    title: 'Representative visits',
    items: [
      {
        id: 'visit-home',
        q: 'Does the representative need to enter my home?',
        a: 'No. The representative is not required to enter private living areas or bedrooms. The measurement location is agreed together, preferably near the entrance or in an appropriate common area. A visit is by appointment at the address you give, and before you submit a request the app shows a safety acknowledgement that you tick yourself.',
        policies: ['terms-of-use', 'measurement-fitting-policy'],
      },
      {
        id: 'visit-change',
        q: 'Can I change the appointment?',
        a: 'Yes. You can reschedule or cancel a measurement appointment in the app. Repeated no-shows may affect future bookings.',
        policies: ['terms-of-use', 'measurement-fitting-policy', 'cancellation-policy'],
      },
    ],
  },
  {
    id: 'ai',
    title: 'AI features',
    items: [
      {
        id: 'ai-accuracy',
        q: 'Are AI design suggestions guaranteed to be accurate?',
        a: 'No. AI features give recommendations or assistance only. They do not guarantee exact fit, appearance or design outcome, and AI analysis may be inaccurate. You can review and correct the suggestions, and an AI estimate about body proportions is never used as a verified measurement.',
        policies: ['terms-of-use', 'customer-consent-photo-usage'],
      },
    ],
  },
  {
    id: 'photographs',
    title: 'Photographs',
    items: [
      {
        id: 'photo-why',
        q: 'Why is a photograph requested?',
        a: 'Only when it has a clear purpose for something you have chosen to do, such as comparing a design with a reference. Providing one is voluntary, and where a feature can be used without one, we offer an alternative.',
        policies: ['customer-consent-photo-usage'],
      },
      {
        id: 'photo-ai-training',
        q: 'Can I refuse AI-training consent?',
        a: 'Yes. Using your image to develop AI models is optional, off unless you choose it, and separate from any order. Saying no never stops you buying fabric or receiving standard tailoring. You can withdraw at any time in the Privacy Centre; withdrawal applies from then on.',
        policies: ['customer-consent-photo-usage'],
        cta: { label: 'Manage consent choices', to: '/privacy-centre/consents' },
      },
    ],
  },
  {
    id: 'orders',
    title: 'Orders',
    items: [
      {
        id: 'order-confirmed',
        q: 'When is my order confirmed?',
        a: 'You place the order by an explicit action and authorise payment, and we issue an Order ID. The order is accepted, and a contract is formed, only when we confirm it. An order is marked as paid only after the payment gateway confirms the payment.',
        policies: ['terms-of-use', 'customisation-stitching-policy'],
      },
      {
        id: 'order-change',
        q: 'Can I change a confirmed design?',
        a: 'Contact support as early as possible. A change made before cutting may be possible, subject to material availability and any price difference. Once cutting or stitching has started, a change may be limited or no longer possible. We will tell you what is possible for your order.',
        policies: ['customisation-stitching-policy', 'terms-of-use'],
        cta: { label: 'Contact support', to: '/help-support' },
      },
    ],
  },
  {
    id: 'payments',
    title: 'Payments',
    items: [
      {
        id: 'pay-debited',
        q: 'What if money is debited but no order appears?',
        a: 'Please wait a few minutes first, as banks and wallets can take a short time to confirm. If the payment does not succeed, the amount is normally returned automatically or refunded by us. If it is still unresolved, contact support with the transaction ID (Payments → Payment History), the order ID if you have one, and the date, amount and payment method.',
        policies: ['payment-refund-policy'],
        cta: { label: 'Open Payment History', to: '/payments/history' },
      },
    ],
  },
  {
    id: 'cancellation',
    title: 'Cancellation',
    items: [
      {
        id: 'cancel-stitching',
        q: 'Can I cancel after stitching begins?',
        a: 'A customised garment is made specifically for you, so once cutting or stitching has begun we may restrict a cancellation made only because you changed your mind. This does not take away your remedies if the product or service is defective, deficient, incorrect or not as agreed. Any cancellation charge is shown to you before the cancellation is confirmed.',
        policies: ['cancellation-policy'],
      },
    ],
  },
  {
    id: 'returns',
    title: 'Returns',
    items: [
      {
        id: 'return-damaged',
        q: 'What if the fabric is damaged or the garment is incorrectly stitched?',
        a: 'Report it with your order ID and clear photos or a short video, through the order page or support. We compare the product with your confirmed order, design, instructions and measurements, and tell you our decision and reasons. Depending on the issue and the law, the remedy may be correction or alteration, a remake, replacement or exchange, or a credit or refund. We will not reject a report only because some evidence is missing.',
        policies: ['return-exchange-policy'],
        cta: { label: 'My orders', to: '/orders' },
      },
    ],
  },
  {
    id: 'delivery',
    title: 'Delivery',
    items: [
      {
        id: 'delivery-track',
        q: 'How do I track my order?',
        a: 'Open your order in the app to see its current status and tracking details, up to Delivered. When your order arrives, the delivery partner gives you a 4-digit code that you enter in the app to confirm receipt.',
        policies: ['shipping-delivery-policy'],
        cta: { label: 'My orders', to: '/orders' },
      },
      {
        id: 'delivery-failed',
        q: 'What if delivery fails?',
        a: 'If you were unavailable or the address was wrong, we will contact you to arrange another attempt or other options. Any re-delivery charge is disclosed before you agree to it. If delivery fails for a reason on our side, you are not charged.',
        policies: ['shipping-delivery-policy'],
      },
    ],
  },
  {
    id: 'membership',
    title: 'Membership',
    items: [
      {
        id: 'member-signature',
        q: 'How do I join CATTERFLY SIGNATURE?',
        a: 'Signature is a paid membership. Before you pay, the app shows the fee, duration, benefits and conditions. It is activated only after your payment is verified. CATTERFLY Essentials is free and every customer is enrolled in it.',
        policies: ['membership-rewards-referral-policy'],
        cta: { label: 'My membership', to: '/my-membership' },
      },
      {
        id: 'member-points',
        q: 'How do reward points work?',
        a: 'You earn points on paid orders, based on the order value and your level or plan; the app shows what each order earned. Points show in your balance only once credited, and a reward still waiting for approval is shown as pending. Points expire after the period shown in the app, and you redeem them under Membership.',
        policies: ['membership-rewards-referral-policy'],
        cta: { label: 'Open Membership', to: '/membership' },
      },
    ],
  },
  {
    id: 'complaints',
    title: 'Complaints',
    items: [
      {
        id: 'complaint-raise',
        q: 'How do I raise a complaint?',
        a: `Use Help & Support (Submit a query), email ${LEGAL.grievanceEmail}, call ${LEGAL.supportPhone}, or write to the Grievance Officer at our postal address. We give you a complaint reference and acknowledge within ${LEGAL.ackDays}, and aim to resolve within ${LEGAL.resolveDays}. Your statutory consumer remedies stay open at all times.`,
        policies: ['grievance-redressal'],
        cta: { label: 'Open Help & Support', to: '/help-support' },
      },
    ],
  },
  {
    id: 'privacy',
    title: 'Privacy',
    items: [
      {
        id: 'privacy-withdraw',
        q: 'How do I withdraw consent or request deletion?',
        a: 'Open the Privacy Centre. You can withdraw an optional consent there at any time, and send a request to access, correct or erase your data, or to delete your account. We may have to keep some records, such as orders and payment references, where the law requires, and we will tell you what we keep and why.',
        policies: ['privacy-policy', 'privacy-centre'],
        cta: { label: 'Open the Privacy Centre', to: '/privacy-centre' },
      },
    ],
  },
];

export const ALL_FAQS: FaqItem[] = FAQ_CATEGORIES.flatMap((c) => c.items);