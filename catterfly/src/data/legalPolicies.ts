// LOCATION: src/data/legalPolicies.ts   (NEW file)
// Single source of truth for the customer-facing legal section: 1 Master Terms of Use, 10 detailed policies,
// Grievance Redressal, the interactive Privacy Centre and FAQs. Used by LegalPolicies, LegalPolicy and Settings.
// DRAFT wording for Indian operations — must be reviewed by an Indian lawyer before publication.
// ONE-OWNER RULE (no duplicated rules): each subject is defined in exactly one document; every other document only
// cross-references it. Body lines starting "@ref slug|sentence" render as a tappable cross-reference.
//   Terms of Use ........ overall platform relationship (short service description only)
//   Privacy Policy ...... personal-data practices & rights      | Privacy Centre ... the controls/requests UI
//   Consent & Photo ..... image/video/AI consent only           | Measurement ...... measurements & fitting
//   Customisation ....... garment production                    | Cancellation ..... cancellation eligibility
//   Payment & Refund .... payments and refund processing        | Return/Exchange .. returns, exchanges, remedies
//   Shipping ............ delivery                              | Membership ....... membership, rewards, referral, coupons
//   Grievance ........... complaint procedure & officer details | FAQs ............. short answers + link to owner
// LAUNCH CHECKLIST (not customer-facing):
//  * PRIVACY POLICY = ACTUAL ARCHITECTURE. Statements were checked against the app source: no analytics/crash SDK, no push SDK,
//    no video recording, photos only via image picker (design references, profile photo), device location only for the
//    serviceability check, saved cards/UPI stored as gateway tokens/masked data, AI via Google Gemini / Hugging Face. Re-check
//    before launch. Do NOT add encryption / access-control / logging / backup / data-localisation claims until implemented AND tested.
//  * AI-DEVELOPMENT (training) use of customer images must stay disabled until the technical + legal handling of withdrawal is assessed.
//  * Create the internal retention schedule (account, orders, measurements, photographs, transaction references, support, consent
//    logs) and fill the [period] placeholders in the Privacy Policy section 8 from it.
//  * Show legal name, principal address, customer-care and Grievance Officer details in an accessible place (done: footer of
//    every legal page + Legal and Policies list, from LEGAL). Complaint acknowledgement/resolution times follow the
//    Consumer Protection (E-Commerce) Rules, 2020 (48 hours / one month) — lawyer to confirm.
//  * Consent needs an explicit affirmative action: no pre-ticked boxes or auto-selected consent anywhere (sign-up, checkout,
//    Privacy Centre, photo/AI/promotional choices). Verify in Login, Checkout, UploadMeasurement, PrivacySettings.
//  * No blanket clause may remove statutory remedies for defective, deficient, incorrect or misrepresented goods/services.
//  * DPDP Act/Rules commence in stages (Board provisions: 13 Nov 2025; consent managers: 13 Nov 2026; notice, consent,
//    rights, security, breach, children etc.: 13 May 2027). Documents are written for the full framework; check which provisions
//    have commenced on the actual launch date (until then the IT Act / SPDI Rules, 2011 still apply).
// Every value in LEGAL that starts with "[" must be confirmed by CATTERFLY before launch.
import {
  Camera, CreditCard, FileText, Gift, HelpCircle, Lock, Ruler, Scale, Scissors,
  ShieldCheck, ShoppingBag, Truck, XCircle,
} from 'lucide-react-native';
import { CONTACT } from './contact';

export const LEGAL = {
  legalName: '[Registered legal name of CATTERFLY]',
  tradingName: 'CATTERFLY',
  appDetails: '[Website / app details]',
  address: '[Registered address]',
  supportEmail: CONTACT.email,
  supportPhone: CONTACT.phoneDisplay,
  supportHours: '[Support hours]',
  grievanceOfficer: '[Grievance Officer name and designation]',
  grievanceEmail: '[Grievance Officer email]',
  grievancePhone: '[Grievance Officer phone]',
  grievanceAddress: '[Grievance Officer postal address]',
  ackDays: '48 hours',
  resolveDays: 'one month',
  refundDays: '[Z] working days',
  privacyContact: '[Privacy contact name / designation]',
  privacyEmail: '[Privacy contact email]',
  customerCareHours: '[Customer-care hours]',
  effectiveDate: '[Effective date]',
  lastUpdated: '[Last updated date]',
} as const;

export type PolicySection = { heading: string; body: string[] }; // body lines starting with "• " render as bullets
export type PolicyKind = 'Master terms' | 'Policy' | 'Interactive' | 'Help';

export type PolicyDoc = {
  slug: string;
  title: string;
  kind: PolicyKind;
  icon: any;
  description: string;
  /** when set, tapping opens this route instead of /legal/:slug */
  route?: string;
  intro?: string;
  sections?: PolicySection[];
  related?: string[];
};

/** The 10 statements a customer must individually tick before requesting a representative visit.
 *  Single source: shown in the app (VisitSafetyAcknowledgement) and listed in the Terms of Use. */
export const SAFETY_ACK_ITEMS: { id: string; text: string }[] = [
  { id: 'safe-environment', text: 'I will provide a safe and suitable environment for the visit.' },
  { id: 'no-private-areas', text: 'I understand the representative is not required to enter private living areas or bedrooms to take measurements.' },
  { id: 'agreed-location', text: 'The measurement location will be mutually agreed, preferably near the entrance or in an appropriate common area.' },
  { id: 'no-pressure', text: 'I will not insist, pressure or compel the representative to enter private areas.' },
  { id: 'dignity-respect', text: 'I will treat the representative with dignity, respect and courtesy.' },
  { id: 'prohibited-conduct', text: 'I understand that verbal abuse, threats, intimidation, harassment, discrimination, unwanted physical contact and inappropriate behaviour are prohibited.' },
  { id: 'boundaries', text: 'I will respect the representative\u2019s personal boundaries.' },
  { id: 'rep-may-leave', text: 'I understand the representative may refuse entry, discontinue the visit or leave if they feel unsafe or uncomfortable.' },
  { id: 'misconduct-review', text: 'I understand that misconduct may result in visit cancellation or account restrictions following review.' },
  { id: 'authorities', text: 'I understand that serious incidents may be referred to appropriate authorities under applicable law.' },
];

/** What the app stores with each representative-visit request (sent to the admin / Representative app with the booking). */
export type SafetyAckRecord = {
  customerId: string;
  visitRequestId: string;
  /** version of the safety acknowledgement wording, and of the Terms in force */
  ackVersion: string;
  termsVersion: string;
  /** when the customer submitted the request (ISO 8601) */
  submittedAt: string;
  items: { id: string; accepted: boolean; acceptedAt?: string }[];
};

/** Bump when the wording changes; store with the customer\u2019s acceptance (version + timestamp) */
export const TERMS_VERSION = '1.0-draft';
export const SAFETY_ACK_VERSION = '1.0-draft';

const L = LEGAL;

export const POLICIES: PolicyDoc[] = [
  {
    slug: 'terms-of-use', title: 'Terms of Use', kind: 'Master terms', icon: FileText,
    description: 'Master terms governing CATTERFLY accounts, orders and services.',
    intro: 'These Terms set out the overall relationship between CATTERFLY and you. Detailed procedures are in the linked policies and are not repeated here.',
    sections: [
      { heading: '1. Introduction and acceptance', body: [
        `These Terms of Use are an agreement between you and ${L.legalName}, which operates the ${L.tradingName} platform (app and website).`,
        'The platform lets you browse and buy fabrics and, if you wish, request customised stitching.',
        'Please read the relevant policies before you confirm an order. We ask you to accept these Terms by an explicit action such as tapping "I agree"; nothing is pre-ticked or accepted automatically.',
        'Policy acceptance and optional consents are captured separately where required. We will never make optional consent (such as AI-training use or promotional use of your photographs) a condition of an ordinary fabric purchase or tailoring order.'] },
      { heading: '2. Business and platform information', body: [
        `Legal name: ${L.legalName} (trading as ${L.tradingName})`,
        `Registered / principal address: ${L.address}`,
        `Website / app: ${L.appDetails}`,
        `Customer support: ${L.supportEmail}, ${L.supportPhone} (${L.customerCareHours})`,
        `Grievance Officer: ${L.grievanceOfficer}, ${L.grievanceEmail}`] },
      { heading: '3. Eligibility and your account', body: [
        '• You must be 18 or older and legally able to contract in India to place orders. A person under 18 may use the platform only through a parent or guardian.',
        '• Give your accurate name, mobile number, email address where required, and service/delivery address, and keep them up to date.',
        '• We may use OTP verification for account access and to confirm transactions.',
        '• Protect your login credentials and tell us promptly if you suspect unauthorised access. You are responsible for activity on your account.',
        '• Do not create an account using another person\u2019s identity without their authority.'] },
      { heading: '4. CATTERFLY services', body: [
        'CATTERFLY may offer:',
        '• fabric-only purchases;',
        '• fabric purchases with customised stitching;',
        '• catalogue and design browsing;',
        '• AI-assisted design recommendations and image analysis;',
        '• self-measurement guidance;',
        '• measurement assistance by appointment-based representatives;',
        '• tailoring by assigned independent tailor partners;',
        '• delivery through designated delivery partners.',
        'Availability may change, and tailoring capacity may be limited or paused. Detailed operational conditions are in the individual policies.'] },
      { heading: '5. Catalogue and product information', body: [
        'Images, colours and digital previews are illustrative. Actual appearance may vary due to lighting, screen settings, dye lots and availability.',
        'We will describe products accurately and show material details such as fabric type, composition where known, and care instructions. If you think a description is wrong, please tell us before ordering.'] },
      { heading: '6. Orders and contract formation', body: [
        'You add items to your cart, review the order summary at checkout and place the order by an explicit action, then authorise payment. We issue an Order ID.',
        'Your order is accepted, and a contract is formed, only when we confirm it. We may reject or cancel an order, for example for stock unavailability, a pricing error, inability to serve your PIN code, failed verification or suspected misuse.',
        '@ref payment-refund-policy|For refund processing, please refer to the Payment and Refund Policy.'] },
      { heading: '7. Customer responsibilities', body: [
        '• Give a correct name, phone number, delivery address and PIN code.',
        '• Check your design selection, measurement confirmation and instructions before confirming.',
        '• Do not give misleading information or misuse the platform.'] },
      { heading: '8. Measurements and customisation', body: [
        'Measurements and garment customisation are governed by the detailed policies below.',
        '@ref measurement-fitting-policy|Measurement and Fitting Policy',
        '@ref customisation-stitching-policy|Customisation and Stitching Policy'] },
      { heading: '9. Representative visits and safety', body: [
        'A representative visit is for taking measurements, by appointment only, at the address you gave. You agree to cooperate with the visit, for example by being present and providing a suitable place.',
        'Everyone involved is entitled to a safe and respectful visit. The conduct expected is set out in the safety acknowledgement in section 10.'] },
      { heading: '10. Mandatory safety acknowledgement', body: [
        'Before you submit a representative visit request, the app shows a separate acknowledgement with individual checkboxes. None is pre-ticked, and the request cannot be submitted until you tick each one:',
        ...SAFETY_ACK_ITEMS.map((it, i) => `${i + 1}. ${it.text}`),
        'We keep your Customer ID, the Visit Request ID, the status and time of each acknowledgement, and the version of the wording you accepted.'] },
      { heading: '11. Payments, cancellation, returns and delivery', body: [
        'These matters are governed by their own policies.',
        '@ref payment-refund-policy|Payment and Refund Policy',
        '@ref cancellation-policy|Cancellation Policy',
        '@ref return-exchange-policy|Return and Exchange Policy',
        '@ref shipping-delivery-policy|Shipping and Delivery Policy'] },
      { heading: '12. AI-assisted features', body: [
        'AI features give recommendations or assistance. They do not guarantee exact fit, appearance or design outcome.',
        '@ref privacy-policy|Personal data: Privacy Policy',
        '@ref customer-consent-photo-usage|Photographs: Customer Consent and Photo Usage Policy'] },
      { heading: '13. Intellectual property', body: [
        'CATTERFLY\u2019s branding, app design, catalogue content, original designs, photographs, text, graphics and software belong to CATTERFLY or its licensors, subject to third-party rights, and may not be copied or used without permission.',
        'You keep your rights in content you provide, and give us a limited licence to use it to deliver your order.'] },
      { heading: '14. Third-party services and partners', body: [
        'We use payment gateways, technology providers, independent tailors, representatives, delivery partners, and mapping and notification services to provide the platform.',
        'Using partners does not reduce your statutory rights. CATTERFLY remains responsible to you for your order.'] },
      { heading: '15. Prohibited conduct', body: [
        'You must not:',
        '• commit fraud or impersonate anyone;',
        '• harass or threaten customers, representatives, tailors or staff;',
        '• misuse customer or partner information;',
        '• copy platform content without permission or abuse the platform;',
        '• do anything unlawful.'] },
      { heading: '16. Suspension and termination', body: [
        'We may restrict or suspend an account for fraud, safety concerns, abuse or serious breach of these Terms. Where appropriate we will tell you why and give you a chance to respond. You may ask for a review of a suspension.',
        '@ref grievance-redressal|To ask for a review, please refer to Grievance Redressal.'] },
      { heading: '17. Liability and consumer rights', body: [
        'Nothing in these Terms or in any CATTERFLY policy removes or limits your rights and remedies under Indian consumer law, including for defective, deficient, incorrect or misrepresented goods or services, or any liability that cannot lawfully be limited.',
        'Detailed cancellation, return, exchange and refund procedures remain in their own policies (see section 11).',
        'Subject to that, we are not liable for losses we could not reasonably have foreseen, or for delays caused by events beyond our reasonable control.'] },
      { heading: '18. Changes to these Terms', body: [
        'We will tell you about material changes in the app before they take effect and state the effective date. Where the law or the nature of the change requires it, we will ask you to accept the updated Terms again.'] },
      { heading: '19. Governing law and disputes', body: [
        'These Terms are governed by the laws of India. [Jurisdiction to be confirmed after legal review.]',
        'Nothing in these Terms prevents you from approaching a consumer commission or any other forum that the law gives you.'] },
      { heading: '20. Grievance and contact', body: [
        `Grievance Officer: ${L.grievanceOfficer}, ${L.grievanceEmail}`,
        `Customer support: ${L.supportEmail}, ${L.supportPhone} (${L.customerCareHours})`,
        '@ref grievance-redressal|To raise a complaint, please refer to Grievance Redressal.'] },
    ],
    related: [],
  },
  {
    slug: 'privacy-policy', title: 'Privacy Policy', kind: 'Policy', icon: ShieldCheck,
    description: 'How CATTERFLY collects, uses, stores, shares and protects personal data.',
    sections: [
      { heading: '1. Introduction', body: [
        `${L.legalName} (trading as ${L.tradingName}) is responsible for the personal data it collects through the CATTERFLY app, website and related services (the "platform"), including through representatives, tailors and delivery partners acting for us.`,
        'This policy is our main privacy disclosure. It applies to customers and visitors of the platform, and is written under applicable Indian law, including the Information Technology Act, 2000 and its rules and, as its provisions come into force, the Digital Personal Data Protection Act, 2023 and the Rules made under it.'] },
      { heading: '2. Personal data we collect and why', body: [
        'We collect only the data below, and use each category for the purpose stated.',
        '• Identity and contact details (name, mobile number, email where you give it): to create your account, contact you about orders and appointments, and give support.',
        '• Account and authentication information (OTP verification, login method, a device identifier for your session): to verify it is you, keep your account secure and confirm sensitive actions.',
        '• Delivery and service addresses, and your device location if you allow it: to check whether we serve your area, arrange representative visits you request, and deliver orders.',
        '• Fabric, garment and order selections: to process, stitch, deliver and support your order.',
        '• Measurements and fitting preferences: to prepare the garment you selected.',
        '• Photographs you provide (such as design references or a profile photo): to match designs and give AI-assisted suggestions you request, and to show your profile picture.',
        '• Payment transaction references and status, and masked saved-payment details (card network, last four digits, expiry, UPI ID): to confirm payment, process refunds and show your payment history. Your full card details and UPI PIN are handled only by the payment gateway\u2019s secure flow, not stored by us.',
        '• Representative visit records (appointment details, your safety acknowledgement, visit feedback): to arrange and run the visit and keep it safe.',
        '• Support and grievance records: to resolve your queries and complaints and keep a record.',
        '[Add app logs or analytics here only if they are enabled in the released app.]'] },
      { heading: '3. How we collect it', body: [
        '• When you register and verify your number.',
        '• As you browse, customise and check out.',
        '• Through measurement forms and uploads.',
        '• During representative visits.',
        '• When you contact support.',
        '• From our payment gateway (payment status and saved-payment tokens).',
        '• From your device, with your permission, when you use features such as the location check or photo upload.'] },
      { heading: '4. Other purposes', body: [
        'Beyond the purposes given in section 2, we also use data to:',
        '• prevent fraud and keep the platform secure;',
        '• meet legal obligations and handle disputes;',
        '• provide optional features and communications you choose, such as AI-assisted design suggestions or promotional messages.'] },
      { heading: '5. Consent and other permitted grounds', body: [
        'We process your data either with your consent or on another ground the law permits, such as providing a service you asked for, complying with a legal obligation, or protecting against fraud.',
        'Where we need your consent, we ask for it by an explicit choice. Nothing is pre-selected, optional consents are separate from ordinary ordering, and refusing an optional consent never affects your access to fabric purchase or tailoring. You can withdraw consent as easily as you gave it.',
        '@ref customer-consent-photo-usage|For photographs and image-based AI use, please refer to the Customer Consent and Photo Usage Policy.'] },
      { heading: '6. Sharing of your data', body: [
        'We do not sell personal data. We share only what is needed:',
        '• Representatives get only the details needed for the visit assigned to them.',
        '• Tailors get the confirmed garment specifications, relevant measurements and instructions for the assigned order.',
        '• Delivery partners get only what is needed to deliver the package.',
        '• Payment gateways handle your payment credentials through their own secure payment flow.',
        '• Technology providers (hosting, notification and AI service providers) are limited to authorised service purposes under their agreements with us. Where you use AI-assisted design features, the design text or images you submit are sent to the AI provider that processes them (for example Google or Hugging Face). [Confirm the providers actually used at launch.]',
        '• Authorities, where the law requires.'] },
      { heading: '7. Data security', body: [
        'We take reasonable steps to protect your data. Your payment credentials are captured only by the payment gateway\u2019s secure flow.',
        '[Add other safeguards here, such as role-based access, encryption, access logging, secure storage, backups and incident response, only once the development team has implemented and tested each one.]',
        'No system is completely secure. If a breach affects you, we will inform you and the authorities as the law requires.'] },
      { heading: '8. Data retention', body: [
        'We keep each category of data only as long as it is needed for its purpose, then delete or anonymise it:',
        '• Account data: while your account is active and [period] afterwards.',
        '• Order records and invoices: [period].',
        '• Measurements: [period] after your last order, or until you delete them.',
        '• Photographs: as set out in the Customer Consent and Photo Usage Policy.',
        '• Transaction references: [period].',
        '• Support and grievance records: [period].',
        '• Consent records: [period], as proof of what you agreed to and when.',
        'Some records must be kept longer for tax, accounting, dispute resolution, fraud prevention or other legal obligations, even if you ask us to delete them.'] },
      { heading: '9. Your privacy rights', body: [
        'As the law provides, you may:',
        '• access a summary of the personal data we hold about you;',
        '• correct, complete or update it;',
        '• ask for it to be erased;',
        '• withdraw consent;',
        '• nominate someone to exercise these rights for you;',
        '• raise a grievance.',
        'We may ask for reasonable proof of identity, in proportion to the request, before acting on it. Erasure is not immediate where we must keep records by law or have another lawful basis; we will tell you what we keep and why.',
        '@ref privacy-centre|To make a request, please use the Privacy Centre.',
        '@ref grievance-redressal|For complaints, please refer to Grievance Redressal.'] },
      { heading: '10. Children\u2019s data', body: [
        'Account holders must be at least [minimum age \u2014 18 unless legal review decides otherwise]. We do not knowingly collect or process children\u2019s personal data contrary to the law. Where the law requires parental consent or extra safeguards for an activity, we put them in place before allowing that activity. If you think a child has given us data without the required consent, please contact us so we can act on it.'] },
      { heading: '11. Cookies, device identifiers and notifications', body: [
        'We use a device identifier to recognise your device for secure login. You can manage notification preferences in the app settings.',
        '[Add cookies or analytics here only if the website or app actually uses them.]'] },
      { heading: '12. Cross-border processing', body: [
        'Some providers, such as AI services, may process data outside India. [Confirm provider locations and any restrictions at launch.]',
        'Where this happens, we transfer data only as the law permits at that time.'] },
      { heading: '13. Policy updates', body: [
        'We will tell you about material changes in the app before they take effect, and show the effective date at the top of this policy. Where the law requires, we will ask for your consent again.'] },
      { heading: '14. Privacy contact', body: [
        `Privacy contact: ${L.privacyContact}`,
        `Email: ${L.privacyEmail}`,
        '@ref grievance-redressal|For complaints and escalation, please refer to Grievance Redressal.'] },
    ],
    related: [],
  },
  {
    slug: 'customer-consent-photo-usage', title: 'Customer Consent and Photo Usage Policy', kind: 'Policy', icon: Camera,
    description: 'Photographs, videos and image-based AI processing.',
    intro: 'This policy covers only how we ask for and use your photographs and other images. You have three separate, optional choices: use for your order, use for AI development, and promotional use. They are never combined into one checkbox, optional choices are never pre-selected, and declining AI-development or promotional use never stops you buying fabric or receiving standard tailoring.',
    sections: [
      { heading: '1. Why we request photographs', body: [
        'We ask for a photograph only when it has a clear purpose for something you have chosen to do, such as comparing a design with a reference or getting fitting guidance. We do not collect a photograph just because the app is able to.',
        'Providing one is voluntary. Where a feature can be used without one, we offer an alternative.',
        '@ref privacy-policy|For other personal data, please refer to the Privacy Policy.'] },
      { heading: '2. Types of images', body: [
        'Depending on what the app supports, images may include:',
        '• garment and design reference images;',
        '• a profile photo;',
        '• full-length photographs;',
        '• close-up images;',
        '• videos.',
        '[Keep only the types the released app actually supports. At present the app takes design-reference images and a profile photo.]'] },
      { heading: '3. Service-related use', body: [
        'If you voluntarily give a photograph for an active order, we use it only for the purpose we told you, for example:',
        '• supporting a measurement or fitting review;',
        '• reviewing body proportions for the garment you selected;',
        '• comparing your selected design with a reference;',
        '• giving AI-assisted design recommendations.',
        'Where consent is the legal basis for this use, we ask for it separately for the specific image, by an explicit choice. We do not use the image for any other purpose without your separate consent.',
        '@ref measurement-fitting-policy|For how measurements are confirmed and used, please refer to the Measurement and Fitting Policy.'] },
      { heading: '4. AI-assisted image processing', body: [
        'Where you use an AI-assisted feature, your image or design input is analysed to give recommendations. It may be processed by an AI service provider acting for us.',
        'AI analysis may be inaccurate and is an assistance feature only. You can review and correct the suggestions it gives. Anything an AI feature estimates about body proportions is an estimate, not a verified measurement, and is not used as one.'] },
      { heading: '5. Optional consent: AI development', body: [
        'Separately, we may ask whether we may use your image to develop or improve future AI models. This is optional, off unless you choose it, and independent of any order. If you do not agree, we use your image only as described in sections 3 and 4.',
        '[Do not enable until the technical and legal handling of withdrawal has been assessed (see section 10).]'] },
      { heading: '6. Optional consent: promotional and public use', body: [
        'We will not use your images in advertisements, social media, catalogues or public campaigns unless you give separate, specific permission for that use. Giving or refusing it has no effect on your order or account.'] },
      { heading: '7. Access and confidentiality', body: [
        'Your images are accessible only to authorised personnel for a documented service purpose. Our personnel and partners are not permitted to:',
        '• download them to personal devices;',
        '• forward them through personal messaging accounts;',
        '• upload them to public AI platforms or other third-party tools unless that is specifically authorised, disclosed to you and legally supported.',
        'We keep access logs where technically feasible.',
        '[Confirm each control above is implemented and enforced before publication; remove any that is not.]'] },
      { heading: '8. Storage and retention', body: [
        'Images are stored [location / provider to be confirmed]. We keep them only as long as needed for the purpose you gave them, then delete them: service images for [period] after your order is completed, and optional-use images until you withdraw consent or for [period], whichever is earlier. We may keep an image longer if a dispute is open or the law requires.'] },
      { heading: '9. Withdrawal and deletion requests', body: [
        'You can withdraw an optional consent at any time through the Privacy Centre or by contacting support, and ask us to delete your images. Withdrawal applies from then on, where the law requires, and we will stop the optional use. We may retain certain records for legal or legitimate operational reasons.',
        '@ref privacy-centre|To withdraw consent or request deletion, please use the Privacy Centre.'] },
      { heading: '10. Limitations and contact', body: [
        'Withdrawal does not undo use that has already happened lawfully. In particular, if an image has already been used to train an AI model, we cannot promise that withdrawing consent will automatically remove its influence from that model. [Lawyer and technical team to confirm the actual handling before AI training is enabled.]',
        `Privacy requests: ${L.privacyEmail}`,
        '@ref grievance-redressal|For complaints, please refer to Grievance Redressal.'] },
    ],
    related: [],
  },
  {
    slug: 'measurement-fitting-policy', title: 'Measurement and Fitting Policy', kind: 'Policy', icon: Ruler,
    description: 'Measurement collection, validation and fitting-related information.',
    sections: [
      { heading: '1. Scope', body: [
        'This policy covers how measurements are collected, checked and confirmed, and how measurement-related fitting concerns are reported. It does not cover how garments are produced, stitching quality or alterations.',
        '@ref customisation-stitching-policy|For production and stitching, please refer to the Customisation and Stitching Policy.'] },
      { heading: '2. Measurement options', body: [
        'You may use the methods shown in the app:',
        '• self-measurement, following CATTERFLY\u2019s instructions;',
        '• measurement by an appointed representative;',
        '• video assistance, where available.',
        'The app shows which method each measurement set came from (for example Self-measured, Representative-measured or Video-call assisted), and that method is recorded for your order.'] },
      { heading: '3. Customer preparation', body: [
        'For the best result:',
        '• wear light, fitted clothing;',
        '• stand naturally upright, relaxed and facing forward;',
        '• use a flexible measuring tape, and ask someone to help where the guide suggests it;',
        '• measure in good light, in a clear space.',
        'For each measurement, follow the guide shown in the app, including how to hold the tape.'] },
      { heading: '4. Measurement information', body: [
        'The measurements needed depend on the garment, and the app shows the fields required for the one you chose. Enter each value in the unit shown (inches or centimetres, as the app allows).',
        'Height, weight, body-shape category or photographs are not a substitute for actual garment measurements. If an AI feature gives an estimate, it is labelled as an estimate, and you can review and correct it. It is never treated as a verified measurement.'] },
      { heading: '5. Representative measurement', body: [
        'A representative visit is by appointment, at the location you provide. You agree to cooperate so the measurements can be taken accurately and safely. The representative records the values accurately and lets you review them.',
        '@ref terms-of-use|For visit conduct and the safety acknowledgement, please refer to the Terms of Use.'] },
      { heading: '6. Measurement validation', body: [
        'The app checks entries for missing values, values that do not fit together, and values that are unusual. Where it finds one:',
        '• missing values must be completed before you can confirm;',
        '• unusual or inconsistent values are flagged for you to check, and are never changed for you;',
        '• values far outside any plausible range cannot be submitted, and the app asks you to measure again.',
        'You can correct any value before confirming. A flagged value is not treated as confirmed until you have reviewed it.'] },
      { heading: '7. Customer review and confirmation', body: [
        'Please review every entry before you confirm. Measurements recorded by a representative or by video assistance are used only after you have reviewed and approved them. Your order is finalised with the measurements you explicitly confirm.'] },
      { heading: '8. Order-specific measurement snapshot', body: [
        'When you confirm an order, we keep a dated copy of the measurements (and garment specifications) used for that order, with their source. Later changes to your saved profile do not alter a confirmed order.'] },
      { heading: '9. Remeasurement', body: [
        'We may ask you to clarify or remeasure, for example where a value looks inconsistent or is missing, or the measurements and the garment selected do not match. We will not go ahead on an unclear measurement without checking with you.'] },
      { heading: '10. Fitting concerns', body: [
        'If you have a fitting concern, report it through the order support channel and say which garment and which measurement is affected. We compare the garment with the measurements confirmed for that order.',
        '@ref return-exchange-policy|For alteration, return, exchange and other remedies, please refer to the Return and Exchange Policy.'] },
      { heading: '11. Data and privacy', body: [
        '@ref privacy-policy|For how personal data is handled, please refer to the Privacy Policy.',
        '@ref customer-consent-photo-usage|For photographs and images, please refer to the Customer Consent and Photo Usage Policy.'] },
    ],
    related: [],
  },
  {
    slug: 'customisation-stitching-policy', title: 'Customisation and Stitching Policy', kind: 'Policy', icon: Scissors,
    description: 'How customised garments are chosen, confirmed and produced.',
    sections: [
      { heading: '1. Scope of customisation', body: [
        'This policy explains how you choose a garment and how it is produced. You can buy material only, or material with stitching (Shop & Stitch).',
        'Stitching is offered for the garment categories shown in the app (currently chudi sets, kurtis and blouses). [CATTERFLY to confirm the live list before publication.]',
        'Stitching depends on tailoring availability, which the app shows before you start. If tailoring is full or paused, you can still buy the material without stitching.',
        '@ref measurement-fitting-policy|For measurements and fitting, please refer to the Measurement and Fitting Policy.'] },
      { heading: '2. Fabric selection', body: [
        '• You choose fabric from the materials currently listed as available in the CATTERFLY catalogue. Out-of-stock materials cannot be selected, and availability can change until your order is confirmed.',
        '• Fabric details such as composition, width, care instructions, colour and price are shown where known and applicable.',
        '• We do not accept customer-owned fabric unless CATTERFLY publishes that service in the app.',
        'Catalogue images are illustrative. Actual fabric appearance may vary slightly because of lighting, screen settings and production batches.'] },
      { heading: '3. Design selection', body: [
        'You can pick from catalogue designs and design components. Depending on the garment, these include the pattern, neckline, back neck, sleeve, pant or bottom style, and, for blouses, the embroidery or embellishment work. Catalogue items carry a reference code (for example CF-FN-01) that is used on your order.',
        'Where the app offers it, you may upload your own design as a reference image. Uploaded images are design references only. Final execution depends on fabric suitability, stitching feasibility and any additional charges, and CATTERFLY reviews your uploads before final confirmation. Any additional charge is shown to you before you confirm.',
        '@ref customer-consent-photo-usage|For how uploaded images are used, please refer to the Customer Consent and Photo Usage Policy.'] },
      { heading: '4. Customisation instructions', body: [
        'The app shows only the choices that are available for the garment you selected, such as pattern, neckline, back neck, sleeve and bottom style. Length and fit follow your confirmed measurements and the pattern you choose. [CATTERFLY to confirm whether separate length or fit-preference options will be offered.]',
        'You may add a short written note with extra instructions. Your selections and note are used as written, so please check them in the order summary before you confirm.',
        'An instruction that cannot be produced is not treated as accepted. We will contact you before going ahead.'] },
      { heading: '5. Design preview', body: [
        'For some garments the app can generate a digital preview, with the help of AI, showing your selected material with your chosen design components.',
        'A preview is a visual design reference only. It is not a guarantee of the exact finished garment, and final stitching, fabric drape, colour and fit may vary slightly.',
        'The number of previews per order is shown in the app and follows your membership plan. Changing a selection clears the current preview.',
        '@ref membership-rewards-referral-policy|For plan benefits, please refer to the Membership, Rewards and Referral Policy.'] },
      { heading: '6. Customer confirmation', body: [
        'Before payment or final order confirmation, the app shows a summary of:',
        '• the selected fabric and its material ID;',
        '• the garment category;',
        '• your design and customisation selections;',
        '• the measurement profile and its confirmation status, with its version or date;',
        '• any additional instructions;',
        '• the stitching price and any other applicable charges;',
        '• the service option and the estimated delivery date or period.',
        'You must tick to confirm the final configuration. Your garment is added to the cart, and your order proceeds, only on what you have confirmed.'] },
      { heading: '7. Production assignment', body: [
        'Confirmed orders are assigned to eligible tailor partners. These are independent tailors engaged by CATTERFLY, and CATTERFLY remains responsible to you for the order and its quality.',
        'Tailors receive only the order information needed for production. Production is based on the confirmed design and the measurements confirmed for your order.',
        'You can follow progress in order tracking. The stages are Order Confirmed, Measurement Confirmed, Cutting, Stitching, Quality Check, Ready for Delivery, Out for Delivery and Delivered. Estimated dates are estimates, not guarantees.',
        'If a material or design becomes unavailable, or a significant change is needed, we will notify you.',
        '@ref shipping-delivery-policy|For dispatch and delivery, please refer to the Shipping and Delivery Policy.'] },
      { heading: '8. Production limitations', body: [
        'Some designs, embellishments or reference images may not suit a particular fabric or may not be technically possible. In that case we will contact you, and we will not change a design materially without checking with you.',
        'Minor variations in handwork, print placement, weave and colour are natural, especially between production batches.',
        'If an adjustment is needed, you can approve it, choose a different option, or ask to cancel.',
        '@ref cancellation-policy|For cancellation, please refer to the Cancellation Policy.'] },
      { heading: '9. Quality review', body: [
        'Before dispatch, we may review the garment for:',
        '• accuracy against the confirmed design and reference;',
        '• your customer instructions;',
        '• measurement and fitting, against the measurements confirmed for the order;',
        '• stitching quality and finishing;',
        '• accessories and final appearance.',
        'This review is part of our process. It does not limit any remedy available to you.',
        '@ref return-exchange-policy|For remedies after delivery, please refer to the Return and Exchange Policy.'] },
      { heading: '10. Changes after confirmation', body: [
        'To change an order after confirmation, contact support as early as possible. A change made before cutting may be possible, subject to material availability and any price difference.',
        'Once cutting or stitching has started, a change to the fabric, design or measurements may be limited or may no longer be possible, because the garment is already being made for you. We will tell you what is possible for your order.',
        '@ref cancellation-policy|For cancellation and cancellation charges, please refer to the Cancellation Policy.',
        '@ref payment-refund-policy|For refunds, please refer to the Payment and Refund Policy.',
        'Nothing in this section limits your statutory rights.'] },
      { heading: '11. Workmanship concerns', body: [
        'If you find a stitching or workmanship issue after delivery, report it through the order page in the app or through support. Tell us which garment and what the issue is, and share clear photos where you can.',
        'We compare the garment with your confirmed design, instructions and measurements.',
        '@ref return-exchange-policy|For alteration, return, exchange and other remedies, please refer to the Return and Exchange Policy.',
        '@ref grievance-redressal|For complaints, please refer to Grievance Redressal.'] },
    ],
    related: ['measurement-fitting-policy', 'cancellation-policy', 'return-exchange-policy'],
  },
  {
    slug: 'payment-refund-policy', title: 'Payment and Refund Policy', kind: 'Policy', icon: CreditCard,
    description: 'Payment transactions and how approved refunds are processed.',
    sections: [
      { heading: '1. Scope', body: [
        'This policy explains how payments are taken and how approved refunds are processed. It does not decide whether you are entitled to a refund.',
        '@ref cancellation-policy|For cancellation eligibility, please refer to the Cancellation Policy.',
        '@ref return-exchange-policy|For returns, exchanges and remedies, please refer to the Return and Exchange Policy.'] },
      { heading: '2. Displayed prices', body: [
        'Before you pay, the app shows a price summary with these lines, where they apply:',
        '• material (fabric) cost;',
        '• stitching charges, if you chose stitching;',
        '• additional design charges;',
        '• service charges, such as a representative visit;',
        '• delivery charges;',
        '• discounts, coupons, reward vouchers and member discounts;',
        '• taxes (GST), shown as the amount already included in the price;',
        '• CATTERFLY Credits used, if any;',
        '• the final payable amount.',
        'The final payable amount is what is charged to you. We do not add any undisclosed charge after you confirm payment.',
        'If your own design upload needs review, any additional design charge is not part of that payment. CATTERFLY will confirm it to you. [CATTERFLY to confirm this process.]',
        'Prices are shown in Indian rupees (INR).'] },
      { heading: '3. Payment methods', body: [
        'The app currently offers:',
        '• UPI;',
        '• credit and debit cards;',
        '• net banking;',
        '• wallets from the providers shown at checkout;',
        '• CATTERFLY Credits, which can cover all or part of an order.',
        'Methods can change from time to time. Checkout shows only those that are available to you. [CATTERFLY to confirm the live list, including card networks and wallets, before publication.]'] },
      { heading: '4. Payment authorisation', body: [
        'Payments are processed by a third-party payment gateway. You approve each payment on the gateway or on your bank, UPI or wallet screen.',
        'We mark an order as paid only after the gateway confirms the payment. You will see the confirmation in the app. If an order shows as awaiting payment, it starts once the payment is made.'] },
      { heading: '5. Failed and pending transactions', body: [
        'If money is debited but your order is not created, if a payment stays pending, if you are charged twice, or if the status has not updated, please wait a few minutes first. Banks and wallets can take a short time to confirm.',
        'If the payment does not succeed, the amount debited is normally returned automatically by your bank or wallet, or refunded by us. This usually takes up to ' + L.refundDays + '. [Timeline to be confirmed with the payment gateway.]',
        'If it is still not resolved, contact support and share:',
        '• the transaction ID, which you can find under Payments > Payment History;',
        '• the order ID, if you have one;',
        '• the date, amount and payment method;',
        '• the bank or UPI reference number and a screenshot of the debit, if you have them.',
        `Support: ${L.supportEmail} · ${L.supportPhone}`,
        '@ref help-support|Contact Help & Support'] },
      { heading: '6. Refund eligibility reference', body: [
        'Whether you are entitled to a refund is decided under the Cancellation Policy or the Return and Exchange Policy, as the case may be.',
        '@ref cancellation-policy|Cancellation Policy',
        '@ref return-exchange-policy|Return and Exchange Policy',
        'Nothing in this policy, or in any other CATTERFLY policy, removes or reduces your rights and remedies under the Consumer Protection Act, 2019 or other applicable law for defective, deficient, incorrect or non-conforming goods or services.'] },
      { heading: '7. Refund initiation', body: [
        'Once a refund is approved under the applicable policy, we start it through the payment channel that fits your original payment. You do not need to apply again. [CATTERFLY to confirm.]',
        `We initiate approved refunds within ${L.refundDays} of approval.`,
        'A refund appears in the app with a status (Initiated, Processing, Completed or Failed) and, once your bank provides it, a bank reference number.'] },
      { heading: '8. Refund method and timing', body: [
        'Refunds ordinarily go back to the original payment source where it is supported, subject to the payment provider\u2019s rules and applicable law. Where you choose it, or the original source cannot receive the refund, the amount can be returned as CATTERFLY Credits.',
        'After we initiate a refund, your bank, card issuer or wallet may take additional time to show it. [Realistic timelines for UPI, cards, net banking and wallets to be confirmed with the payment gateway and stated here.]'] },
      { heading: '9. Partial refunds', body: [
        'An approved refund may be partial where:',
        '• the Cancellation Policy allows a cancellation with a charge, for example for work already done or materials used;',
        '• the approved remedy under the Return and Exchange Policy is a partial refund;',
        '• only part of an order or payment is being refunded.',
        'If you paid partly with CATTERFLY Credits and partly with another method, the refund may be returned in matching parts. [CATTERFLY to confirm.]',
        'We show the amount and the reason before or when the refund is approved.'] },
      { heading: '10. Refund status and support', body: [
        'You can track refunds under Payments > Refund Details, and each payment under Payments > Payment History. Refund Details appears once you have a refund.',
        'If a refund is delayed beyond the timeline shown, or has failed, contact support with the transaction ID and order ID.',
        `Support: ${L.supportEmail} · ${L.supportPhone}`,
        '@ref grievance-redressal|If it is still unresolved, please refer to Grievance Redressal.'] },
      { heading: '11. Fraud and payment security', body: [
        '• Card, UPI and wallet details are entered on the payment gateway\u2019s secure screens. CATTERFLY does not see or store your full card number, CVV, UPI PIN or wallet PIN. Saved cards and UPI IDs are kept as gateway tokens or masked details.',
        '• CATTERFLY staff, tailors and representatives will never ask you for your UPI PIN, card PIN, CVV, OTP or net-banking password. Never share these with anyone, including someone who says they are from CATTERFLY.',
        '• Pay only through the app or the payment screens it opens. Do not pay to a personal account or an unknown link.',
        'If you receive such a request or notice a payment you do not recognise, tell your bank immediately and contact us.',
        '@ref privacy-policy|For how personal data is handled, please refer to the Privacy Policy.'] },
    ],
    related: ['cancellation-policy', 'return-exchange-policy'],
  },
  {
    slug: 'cancellation-policy', title: 'Cancellation Policy', kind: 'Policy', icon: XCircle,
    description: 'When and how an order can be cancelled.',
    sections: [
      { heading: '1. Scope', body: [
        'This policy applies to orders for material only and to orders for material with stitching (customised orders). It explains when an order can be cancelled and how a request is handled.',
        'Refund processing is covered in the Payment and Refund Policy. Returns, exchanges and remedies after delivery are covered in the Return and Exchange Policy.',
        'Measurement appointments are separate. You can reschedule or cancel them in the app, and repeated no-shows may affect future bookings.',
        '@ref payment-refund-policy|For refund processing, please refer to the Payment and Refund Policy.'] },
      { heading: '2. Customer cancellation', body: [
        `To cancel, contact support and give your order ID. Support: ${L.supportEmail} \u00b7 ${L.supportPhone}`,
        '[CATTERFLY to confirm whether a cancel option will also be shown on the order page.]',
        'Please ask as early as you can. Your request is effective when we confirm it, and what is possible depends on the stage your order has reached.',
        '@ref help-support|Contact Help & Support'] },
      { heading: '3. Order stages', body: [
        'An order moves through these stages:',
        '• placed;',
        '• payment confirmed;',
        '• processing;',
        '• fabric allocated;',
        '• cutting;',
        '• stitching;',
        '• quality check;',
        '• dispatched;',
        '• delivered.',
        'Order tracking shows the current stage of your order. Internal steps such as processing and fabric allocation may not appear as separate steps in the app. [CATTERFLY to confirm.]'] },
      { heading: '4. Cancellation cut-off', body: [
        'The window for each stage is set out below. [CATTERFLY to confirm the actual cut-offs and any charges from the production workflow. They must be disclosed before checkout.]',
        '• Placed and payment confirmed, before we accept the order: you can cancel. [No charge.]',
        '• Processing, before fabric is allocated: you can cancel. [No charge / charge to be confirmed.]',
        '• Fabric allocated, before cutting: you can cancel. [Charge for material set aside, if any, to be confirmed.]',
        '• Cutting started, and during stitching: cancellation for a change of mind may be restricted, as explained in section 5. [Charges for work done and materials used, to be confirmed.]',
        '• Quality check: [to be confirmed].',
        '• Dispatched: the order cannot be cancelled. Once it is delivered, the Return and Exchange Policy applies.',
        'Orders for material only can be cancelled before dispatch.'] },
      { heading: '5. Customised orders', body: [
        'A customised garment is made specifically for you. Once cutting or stitching has begun, we may restrict a cancellation made only because you changed your mind. We do this only where the restriction is lawful and proportionate, and it is disclosed before you buy.',
        'This does not take away your remedies where the product or service is defective, deficient, incorrect or not as agreed.',
        '@ref customisation-stitching-policy|For changes to a design or measurements after confirmation, please refer to the Customisation and Stitching Policy.',
        '@ref return-exchange-policy|For remedies, please refer to the Return and Exchange Policy.'] },
      { heading: '6. CATTERFLY cancellation', body: [
        'We may cancel an order if we cannot fulfil it. Examples are:',
        '• the material is out of stock or no longer available;',
        '• we cannot deliver to your PIN code;',
        '• we cannot produce the selected design, or tailoring is not available;',
        '• a pricing or listing error;',
        '• suspected fraud, or another operational reason.',
        'We will tell you, give the reason where appropriate, and start any refund that applies. We do not charge you a cancellation fee when we cancel.',
        '@ref payment-refund-policy|For refunds, please refer to the Payment and Refund Policy.'] },
      { heading: '7. Cancellation charges', body: [
        'Any cancellation charge is clearly shown before you confirm your order, and complies with applicable law.',
        'Where the Consumer Protection (E-Commerce) Rules, 2020 apply, we do not charge a cancellation fee unless we would bear a similar charge if we cancelled the order ourselves. [Lawyer to confirm how this applies to CATTERFLY.]',
        'If a charge applies when you ask to cancel, we tell you the amount before the cancellation is confirmed.'] },
      { heading: '8. Refund reference', body: [
        'Refunds for cancelled orders are processed under the Payment and Refund Policy.',
        '@ref payment-refund-policy|Payment and Refund Policy'] },
      { heading: '9. Cancellation confirmation', body: [
        'When a cancellation is accepted, we confirm it to you and update your order status. [CATTERFLY to confirm the channels, such as in-app notification, email or SMS.]',
        'If a cancellation cannot be accepted, we tell you why and what other options you have.'] },
      { heading: '10. Statutory rights', body: [
        'Nothing in this policy, or in any other CATTERFLY policy, removes or reduces your rights and remedies under the Consumer Protection Act, 2019, the Consumer Protection (E-Commerce) Rules, 2020 or other applicable law.',
        '@ref grievance-redressal|For complaints, please refer to Grievance Redressal.'] },
    ],
    related: ['payment-refund-policy', 'return-exchange-policy', 'customisation-stitching-policy'],
  },
  {
    slug: 'return-exchange-policy', title: 'Return and Exchange Policy', kind: 'Policy', icon: ShoppingBag,
    description: 'Returns, exchanges and remedies for delivered products and completed services.',
    sections: [
      { heading: '1. Scope', body: [
        'This policy applies after delivery, to orders for fabric only and to stitched (customised) orders. Cancellation before dispatch is covered in the Cancellation Policy.',
        '@ref cancellation-policy|For cancellation, please refer to the Cancellation Policy.'] },
      { heading: '2. Eligible issues', body: [
        'You can report any of these:',
        '• wrong fabric or wrong product supplied;',
        '• fabric materially different from the agreed description;',
        '• damaged fabric or garment;',
        '• missing items or components;',
        '• stitching that materially differs from the confirmed design;',
        '• incorrect customisation attributable to CATTERFLY or its production process;',
        '• fit that does not match the measurements confirmed for your order, where the difference is attributable to CATTERFLY;',
        '• any other defective, deficient or non-conforming product or service.',
        'Late delivery is covered in the Shipping and Delivery Policy.',
        '@ref shipping-delivery-policy|Shipping and Delivery Policy'] },
      { heading: '3. Customised garments', body: [
        'A correctly made customised garment is made specifically for you. You may not be able to return it only because you changed your mind, subject to applicable law and the terms disclosed to you before purchase.',
        'This is never used to reject a genuine complaint about a defect, a deficiency, an incorrect design, wrong measurements attributable to CATTERFLY, or a garment that does not match your confirmed order.',
        '[CATTERFLY to confirm whether unused, uncut fabric bought without stitching can be returned for a change of mind, and the conditions.]'] },
      { heading: '4. Reporting period', body: [
        'Please report an issue within [X] days of delivery. Reporting soon after delivery helps us assess it properly.',
        'A report made later will still be considered, and this period does not limit your rights under applicable law.'] },
      { heading: '5. Evidence', body: [
        'To help us assess your report, please share:',
        '• your order ID and what the issue is;',
        '• clear photos or a short video of the issue;',
        '• photos of the packaging and labels, if you still have them.',
        `You can report through support: ${L.supportEmail} \u00b7 ${L.supportPhone}`,
        'If you do not have every item, tell us what you do have. We will not reject a report only because some evidence is missing. [CATTERFLY to confirm whether in-app reporting with photo upload will be added.]',
        '@ref help-support|Contact Help & Support'] },
      { heading: '6. Inspection', body: [
        'We review your report fairly and compare the product with your confirmed order, design, instructions and measurements. We may ask for more details, or ask to inspect the item.',
        'We tell you our decision and the reasons for it. [Decision time to be confirmed.]',
        '@ref measurement-fitting-policy|For how fitting concerns are checked, please refer to the Measurement and Fitting Policy.'] },
      { heading: '7. Available remedies', body: [
        'Depending on the issue and applicable law, the remedy may be:',
        '• correction, repair or alteration;',
        '• remaking the garment;',
        '• replacement or exchange;',
        '• credit or refund;',
        '• other appropriate relief.',
        'Where the product cannot reasonably be put right, or the law entitles you to a refund, we refund you. Alteration or correction needed because of an error on our side is free. [CATTERFLY to confirm.]',
        'Free alterations that come with a membership plan are separate benefits.',
        '@ref membership-rewards-referral-policy|For membership benefits, please refer to the Membership, Rewards and Referral Policy.'] },
      { heading: '8. Non-eligible requests', body: [
        'We may decline a request where, after review, the issue is:',
        '• damage caused after delivery by misuse, washing or care not as instructed, or normal wear;',
        '• an alteration or repair made by someone other than CATTERFLY;',
        '• natural variation disclosed to you, such as minor differences in handwork, print placement, weave or colour between batches;',
        '• a fit that matches the measurements you confirmed;',
        '• a change of mind for a correctly made customised garment, as explained in section 3.',
        'Trying on a garment to check the fit does not affect your request. We tell you the reasons if we decline, and this does not affect your rights under applicable law.'] },
      { heading: '9. Return logistics', body: [
        'Where we need the item back, we arrange the pickup where possible. [CATTERFLY to confirm who bears return shipping. It will be us where the issue is attributable to CATTERFLY.]',
        'Please pack the item securely, ideally in its original packaging, with any tags and accessories. Do not send it back before we confirm how.'] },
      { heading: '10. Refund reference', body: [
        'Approved refunds are processed under the Payment and Refund Policy.',
        '@ref payment-refund-policy|Payment and Refund Policy'] },
      { heading: '11. Statutory rights', body: [
        'Nothing in this or any other CATTERFLY policy removes or reduces your rights and remedies under the Consumer Protection Act, 2019, the Consumer Protection (E-Commerce) Rules, 2020 or other applicable law. This includes goods or services that are defective, deficient, spurious, not as advertised or agreed, or delivered late in circumstances covered by those Rules.',
        '@ref grievance-redressal|For complaints, please refer to Grievance Redressal.'] },
    ],
    related: ['cancellation-policy', 'payment-refund-policy', 'measurement-fitting-policy'],
  },
  {
    slug: 'shipping-delivery-policy', title: 'Shipping and Delivery Policy', kind: 'Policy', icon: Truck,
    description: 'Serviceability, dispatch, tracking and delivery.',
    sections: [
      { heading: '1. Scope', body: [
        'This policy covers dispatch and delivery for orders of fabric only and for stitched (customised) orders. For a stitched order, delivery follows production and quality check.',
        'It does not decide return or refund eligibility.',
        '@ref return-exchange-policy|For returns and remedies, please refer to the Return and Exchange Policy.'] },
      { heading: '2. Serviceability', body: [
        'We deliver only to PIN codes in the areas we serve. You can check your PIN code in the app, either by entering it or by using your current location, before you order. Delivery is not accepted for a PIN code outside the areas we serve.',
        'Delivery serviceability and representative-visit serviceability can differ. A representative visit is offered only where a representative is available for that area. If it is not, you can still use self-measurement or video assistance, where available.',
        'Service areas can change from time to time. The app shows what applies at the time you order.',
        '@ref measurement-fitting-policy|For measurement options, please refer to the Measurement and Fitting Policy.'] },
      { heading: '3. Delivery address', body: [
        'Please give a complete and accurate delivery address, with door number, street, area, city, state, a 6-digit PIN code and a nearby landmark, and a contact number on which you can be reached.',
        'We are not responsible for a delay or failed delivery caused by an incomplete or incorrect address or contact number that you gave us.'] },
      { heading: '4. Delivery estimates', body: [
        'The app shows an estimated delivery date or range before you buy. For stitched orders it allows for production time as well as dispatch time.',
        '[CATTERFLY to confirm the dispatch and delivery windows for fabric-only orders.]',
        'Estimates are not guarantees. They can change because of operational or external factors, such as tailoring capacity, material availability, weather or delivery-partner delays.',
        'If there is a material delay, we will notify you.'] },
      { heading: '5. Shipping charges', body: [
        'Any delivery charge is shown in the price summary before you pay, and no extra shipping charge is added after you confirm payment. Delivery may be free for some membership levels, coupons or reward vouchers.',
        '@ref payment-refund-policy|For price display, please refer to the Payment and Refund Policy.',
        '@ref membership-rewards-referral-policy|For free-delivery benefits, please refer to the Membership, Rewards and Referral Policy.'] },
      { heading: '6. Order processing and dispatch', body: [
        'Fabric-only orders are packed after payment is confirmed. Stitched orders are packed after the quality check.',
        'We hand the package to a delivery partner and your order moves to Ready for Delivery and then Out for Delivery. For stitched orders, your order summary shows the service option you chose, such as doorstep pickup and delivery or self drop-off. [CATTERFLY to confirm which options are live.]',
        '@ref customisation-stitching-policy|For production, please refer to the Customisation and Stitching Policy.'] },
      { heading: '7. Tracking', body: [
        'Open your order in the app to see its current status and tracking details. You will see updates as the order moves through its stages, up to Delivered. [CATTERFLY to confirm any SMS or email notifications.]',
        'When your order arrives, the delivery partner gives you a 4-digit code. You enter it in the app to confirm receipt.'] },
      { heading: '8. Delivery attempts', body: [
        'The delivery partner contacts you on the number you gave. If you are not available, we ordinarily make [N] delivery attempts and will try to reach you before each one.',
        'If delivery still fails because you were unavailable or the address was wrong, we will contact you to arrange another attempt or other options. Any re-delivery charge is disclosed before you agree to it and complies with applicable law. [CATTERFLY to confirm what happens to an undelivered order and any charge.]',
        'If delivery fails for a reason on our side, you are not charged.'] },
      { heading: '9. Receipt and inspection', body: [
        'When you receive your order, please check that:',
        '• the package is intact and not visibly damaged or opened;',
        '• the items and components match your order;',
        '• the garment or fabric looks as you confirmed.',
        'If you notice a problem, report it as soon as you can. Photos or a short video of the package and items help, but a report is not rejected because you have none. Accepting a delivery does not affect your rights under applicable law.'] },
      { heading: '10. Delay, loss or damage', body: [
        'Report a delayed, lost or damaged order, missing items or an incorrect delivery through support, with your order ID.',
        'We look into it with the delivery partner and tell you what we find. For a lost parcel, or damaged, missing or incorrect items, we arrange the remedy under the Return and Exchange Policy. For late delivery, your rights under applicable law, including the Consumer Protection (E-Commerce) Rules, 2020, are not affected.',
        '@ref return-exchange-policy|Return and Exchange Policy'] },
      { heading: '11. Address changes', body: [
        'You can ask to change the address or contact number before your order is dispatched, by contacting support with your order ID. We accept it if it is still possible and the new address is serviceable.',
        'Once the order is dispatched, the address can no longer be changed in the usual way. If you need help, contact support and we will see what is possible. [CATTERFLY to confirm.]'] },
      { heading: '12. Support', body: [
        `For delivery help, contact ${L.supportEmail} \u00b7 ${L.supportPhone} (${L.customerCareHours}). Please have your order ID ready.`,
        '@ref help-support|Contact Help & Support',
        '@ref grievance-redressal|For complaints, please refer to Grievance Redressal.'] },
    ],
    related: ['return-exchange-policy', 'customisation-stitching-policy'],
  },
  {
    slug: 'membership-rewards-referral-policy', title: 'Membership, Rewards and Referral Policy', kind: 'Policy', icon: Gift,
    description: 'Membership plans, reward points, referrals, coupons and offers.',
    sections: [
      { heading: '1. Programme overview', body: [
        'CATTERFLY offers three related programmes: membership plans (Essentials and Signature), a rewards programme with points and levels (The Butterfly Journey), and a referral programme (Refer & Earn).',
        'This policy is separate from the Terms of Use. The exact values, limits and dates for each programme are shown in the app and can change as described in section 11. [CATTERFLY to approve all benefit wording and figures before publication.]'] },
      { heading: '2. Membership tiers', body: [
        'CATTERFLY Essentials is free. Every customer is enrolled in it, and its benefits are listed in the app. They include design previews and free alterations as set out in the app, free booking of a representative visit subject to serviceability and availability, saved measurement profiles, order tracking, standard support, rewards and general offers.',
        'CATTERFLY Signature is a paid membership. Its benefits are listed in the app before you enrol. They include a larger free-alteration allowance, priority representative booking, priority tailoring, personal assistance and design consultation, priority support, enhanced reward points, exclusive offers and early access to selected collections.',
        'Any limit on a benefit, such as the number of free alterations or design previews, is shown in the app.',
        'In addition, The Butterfly Journey has three reward levels: Cocoon, Bloom and Elysian. You reach a level through your activity, as explained in section 6. Levels are not purchased.'] },
      { heading: '3. Membership fees', body: [
        'Essentials has no fee.',
        'Before you pay for Signature, the app shows the fee, including any introductory price that applies, the applicable taxes, the membership duration, how renewal works and the benefits and conditions. [Fee and tax treatment to be confirmed by CATTERFLY. Provisional prices must not be published until approved.]',
        'The Signature fee is paid once for each membership term, which is [12] months. Renewal is manual: we do not charge you automatically and we do not set up a recurring payment. The app shows a renew prompt before your membership expires, and reminders may be sent. A renewal is added after your current expiry date, so you do not lose remaining days.',
        '[CATTERFLY to confirm the cancellation and refund terms for the membership fee.] Membership fees are non-transferable. Nothing in this policy limits your statutory rights.',
        '@ref payment-refund-policy|For payments and refunds, please refer to the Payment and Refund Policy.'] },
      { heading: '4. Membership activation', body: [
        'Signature is activated only after your payment has been verified. A failed or pending payment does not activate it.',
        'The membership is linked to your CATTERFLY account and cannot be transferred. It is valid for the term shown in the app, counted from the activation date.',
        'When your Signature membership expires, your account returns to Essentials. You can renew at any time.'] },
      { heading: '5. Benefits and exclusions', body: [
        'The benefits are as listed in the app for your plan and level. They include, depending on the plan or level, free alterations and design previews within the allowance shown, priority services, reward-point multipliers, member discounts on custom stitching, free delivery and offers.',
        'Exclusions and conditions:',
        '• priority services are subject to serviceability and availability;',
        '• free alterations under a plan cover eligible minor alterations within the allowance shown;',
        '• benefits have no cash value, cannot be transferred and cannot be exchanged for money;',
        '• some benefits apply only to certain orders, such as custom stitching.',
        'The allowance for free alterations is separate from your remedies for an error on our side. A garment that needs correction because of our error is dealt with under the Return and Exchange Policy, and it does not use up your allowance. [CATTERFLY to confirm.]',
        '@ref return-exchange-policy|For remedies, please refer to the Return and Exchange Policy.'] },
      { heading: '6. Rewards points', body: [
        'You earn points on paid orders. The number of points is based on the order value and your level or plan, and the app shows how many points each order earned. The earning rate, such as points for each block of rupees spent, is shown in the app.',
        'You may also earn welcome points, campaign bonus points, referral points and, if you have given us the dates, birthday or anniversary points.',
        'Reward levels follow your activity over a rolling period, such as your spending, number of completed orders, referrals and reviews. The criteria for each level are shown in the app. A level stays valid for the period shown in the app, and if you no longer meet the criteria at the end of it, you move to the level your recent activity supports, after any grace period shown.',
        'Points appear in your points balance only once they are credited. A reward that is still waiting for a qualifying event, a check or an approval is shown as pending and not as credited. Your membership and reward history lists every point earned, redeemed or expired.'] },
      { heading: '7. Referral programme', body: [
        'You can share your referral code or invitation link with a friend. Your friend enters the code, or opens your link, within the period shown in the app after joining. This links the two accounts. Linking by itself earns no reward.',
        'A referral qualifies only when your friend completes the qualifying event shown in the app, such as a first paid order above a minimum value, within the time shown. Rewards for the referrer and the new customer are then credited. The reward type and value, any monthly or lifetime limit, and the expiry of vouchers are shown in the app. [CATTERFLY to approve the programme terms before publication.]',
        'You cannot refer yourself. A customer can use only one referral code, and an order placed before a code was linked does not qualify the referral.'] },
      { heading: '8. Coupons and offers', body: [
        'Each coupon, voucher or offer shows its code, its value, its conditions and its validity in the app, under Rewards & Coupons.',
        'Unless an offer says otherwise, one coupon can be used on an eligible order. Whether a member discount, a reward voucher or free delivery can be used together with a coupon is shown at checkout.',
        'Offers are subject to the minimum order value, product eligibility, exclusions and campaign limits shown for that offer. An offer cannot be used after it expires, and a code that is not valid for your order is not applied.'] },
      { heading: '9. Expiry and redemption', body: [
        'Points expire after the period shown in the app, counted from the date they were earned. The oldest points are used and expire first. The app shows how many points are expiring soon and when.',
        'You redeem points under Membership, once you have the minimum balance shown, in exchange for the rewards listed, such as discount vouchers, free delivery or a free alteration. Some rewards are available only from a certain level.',
        'A redeemed voucher is valid for the number of days shown with it, can be used on one order, and has no cash value.'] },
      { heading: '10. Misuse and reversal', body: [
        'We check for misuse, such as self-referrals, duplicate or fake accounts, and attempts to claim a reward without a genuine qualifying event.',
        'We may withhold or reverse points, rewards or benefits that were obtained through misuse or credited by mistake. We may also reverse the points earned on an order that is cancelled or refunded. [CATTERFLY to confirm.] We tell you what we have done and why, and you can raise a concern through support.',
        '@ref grievance-redressal|For complaints, please refer to Grievance Redressal.'] },
      { heading: '11. Changes and discontinuation', body: [
        'We may change or discontinue a programme, a benefit or these terms. We tell affected customers about material changes through the app, [and by email or SMS where we have your contact details], before the change takes effect. [Notice period to be confirmed.]',
        'We do not take away points or benefits you have already earned, or reduce the benefits of a membership you have already paid for during its current term, except on a lawful and clearly disclosed basis, such as section 10 or a legal requirement.'] },
      { heading: '12. Support', body: [
        `For membership, rewards or referral questions, contact ${L.supportEmail} \u00b7 ${L.supportPhone} (${L.customerCareHours}).`,
        '@ref help-support|Contact Help & Support'] },
    ],
    related: ['payment-refund-policy', 'return-exchange-policy'],
  },
  {
    slug: 'grievance-redressal', title: 'Grievance Redressal', kind: 'Policy', icon: Scale,
    description: 'How to make a complaint, how it is handled and how to escalate it.',
    sections: [
      { heading: '1. Purpose', body: [
        'This is CATTERFLY\u2019s formal mechanism for customer complaints. If something has gone wrong with your order, payment, delivery, service, account or personal data and it has not been put right, you can make a complaint here.',
        'Other CATTERFLY policies point to this page for the complaint procedure.'] },
      { heading: '2. Grievance Officer', body: [
        `Name and designation: ${L.grievanceOfficer}`,
        `Email: ${L.grievanceEmail}`,
        `Phone: ${L.grievancePhone}`,
        `Customer care: ${L.supportPhone} (${L.customerCareHours})`,
        `Postal address: ${L.grievanceAddress}`,
        `Legal name: ${L.legalName}`] },
      { heading: '3. Complaint channels', body: [
        'You can complain through any of these:',
        '• in the app, through Help & Support (Submit a query);',
        `• by email to ${L.grievanceEmail};`,
        `• by telephone to ${L.supportPhone} (${L.customerCareHours});`,
        `• by post to ${L.grievanceAddress}, marked for the Grievance Officer.`,
        'For a privacy request or complaint, you can also use the Privacy Centre.',
        '[CATTERFLY to confirm that the in-app query form delivers to the support team and gives a reference before publication.]',
        '@ref help-support|Open Help & Support',
        '@ref privacy-centre|Open the Privacy Centre'] },
      { heading: '4. Complaint information', body: [
        'To help us act quickly, please give:',
        '• your name, your account or customer ID and a phone number or email;',
        '• the order ID, if your complaint is about an order;',
        '• the type of issue, such as payment, delivery, stitching, refund, membership or privacy;',
        '• a description of what happened and what you would like us to do;',
        '• how you prefer us to contact you;',
        '• photos or documents that support your complaint, if you have them.',
        'Please do not send card numbers, PINs, passwords or OTPs. We will never need them.',
        'If you are missing some of this, make the complaint anyway. We will ask for what we need.'] },
      { heading: '5. Acknowledgement', body: [
        `We give you a complaint reference and acknowledge your complaint within ${L.ackDays} of receiving it. Please quote the reference in any follow-up.`,
        'If the first channel you used does not give a reference, tell us and we will provide one.'] },
      { heading: '6. Investigation', body: [
        'We review your complaint and the records of your order, payment or request. We may ask you for more details, and we coordinate with the relevant CATTERFLY teams and, where needed, with our tailor, delivery or payment partners. We share with them only the information needed to look into it.',
        'We keep you updated, and we tell you the outcome in writing, with our reasons and any remedy or next step.'] },
      { heading: '7. Resolution timeline', body: [
        `We aim to resolve every complaint as early as we can, and within ${L.resolveDays} of receiving it, as the Consumer Protection (E-Commerce) Rules, 2020 require, subject to the rules in force at the time. [CATTERFLY to set and publish a faster target if one is feasible.]`,
        'Refunds that have been approved follow the timelines in the Payment and Refund Policy.',
        '@ref payment-refund-policy|For refund timelines, please refer to the Payment and Refund Policy.'] },
      { heading: '8. Escalation', body: [
        `If you are not satisfied with the outcome, or you have not heard from us in the time stated above, reply to us or write to ${L.grievanceEmail} asking for escalation to senior management, and quote your complaint reference. [Escalation contact and designation to be confirmed.]`,
        'We review the escalation and reply in writing.'] },
      { heading: '9. External remedies', body: [
        'You do not have to use CATTERFLY\u2019s internal process before approaching an outside authority. Your statutory consumer remedies remain available at all times, including:',
        '• the National Consumer Helpline (1915);',
        '• a competent consumer commission under the Consumer Protection Act, 2019;',
        '• for personal data matters, your rights under data protection law, including approaching the Data Protection Board where that applies. [Lawyer to confirm.]',
        'Nothing in this or any other CATTERFLY policy removes or reduces these rights.'] },
      { heading: '10. Complaint records', body: [
        'We keep a record of each complaint and its outcome. The records are stored securely, only staff who need them to handle your complaint can see them, and they are kept for [period]. You can ask for a copy of your complaint record.',
        '@ref privacy-policy|For how personal data is handled, please refer to the Privacy Policy.'] },
    ],
    related: ['payment-refund-policy', 'return-exchange-policy'],
  },
  {
    slug: 'privacy-centre', title: 'Privacy Centre', kind: 'Interactive', icon: Lock,
    description: 'Consent settings, data requests and request tracking.',
    route: '/privacy-centre',
  },
  {
    slug: 'faqs', title: 'FAQs', kind: 'Help', icon: HelpCircle,
    description: 'Short answers to common questions, with links to the controlling policy.',
    route: '/faqs', // opens the FAQ screen (src/pages/Faqs.tsx, content in src/data/faqs.ts)
  },
];

export const getPolicy = (slug: string) => POLICIES.find(p => p.slug === slug);
/** Resolve a cross-reference slug to a route ('help-support' is an app screen, not a policy) */
export const refRoute = (slug: string) => { const p = getPolicy(slug); return p ? policyRoute(p) : `/${slug}`; };
export const policyRoute = (p: PolicyDoc) => p.route ?? `/legal/${p.slug}`;
/* ------------------------------------------------------------------ */
/* Legal and Policies list: grouping, numbering, version + dates       */
/* ------------------------------------------------------------------ */

/** The order and numbering shown in Profile → Legal and Policies. */
export const POLICY_NO: Record<string, number> = {
  'terms-of-use': 1, 'privacy-policy': 2, 'customer-consent-photo-usage': 3, 'measurement-fitting-policy': 4,
  'customisation-stitching-policy': 5, 'payment-refund-policy': 6, 'cancellation-policy': 7, 'return-exchange-policy': 8,
  'shipping-delivery-policy': 9, 'membership-rewards-referral-policy': 10, 'grievance-redressal': 11, 'privacy-centre': 12, 'faqs': 13,
};

export const POLICY_GROUPS: { title: string; caption?: string; slugs: string[] }[] = [
  { title: 'Master document', slugs: ['terms-of-use'] },
  {
    title: 'Detailed customer policies',
    slugs: ['privacy-policy', 'customer-consent-photo-usage', 'measurement-fitting-policy', 'customisation-stitching-policy', 'payment-refund-policy',
      'cancellation-policy', 'return-exchange-policy', 'shipping-delivery-policy', 'membership-rewards-referral-policy', 'grievance-redressal', 'faqs'],
  },
  { title: 'Interactive feature', caption: 'Open controls', slugs: ['privacy-centre'] },
];

/**
 * Each policy has its OWN version, effective date and last-updated date, shown at the top of its page.
 * Bump `version` and `lastUpdated` for a policy when its wording changes (and tell customers in the app before it takes effect).
 * Until a policy is given its own dates, it shows the LEGAL defaults — and the placeholder check keeps flagging them.
 */
export type PolicyMeta = { version: string; effectiveDate: string; lastUpdated: string };
const POLICY_VERSIONS: Record<string, string> = {
  'terms-of-use': TERMS_VERSION,
  'privacy-policy': '1.0-draft',
  'customer-consent-photo-usage': '1.0-draft',
  'measurement-fitting-policy': '1.0-draft',
  'customisation-stitching-policy': '1.0-draft',
  'payment-refund-policy': '1.0-draft',
  'cancellation-policy': '1.0-draft',
  'return-exchange-policy': '1.0-draft',
  'shipping-delivery-policy': '1.0-draft',
  'membership-rewards-referral-policy': '1.0-draft',
  'grievance-redressal': '1.0-draft',
  'faqs': '1.0-draft',
};
/** per-policy date overrides, e.g. { 'cancellation-policy': { effectiveDate: '1 January 2027', lastUpdated: '12 December 2026' } } */
const POLICY_DATES: Record<string, Partial<Pick<PolicyMeta, 'effectiveDate' | 'lastUpdated'>>> = {};

export const getPolicyMeta = (slug: string): PolicyMeta => ({
  version: POLICY_VERSIONS[slug] ?? '1.0-draft',
  effectiveDate: POLICY_DATES[slug]?.effectiveDate ?? LEGAL.effectiveDate,
  lastUpdated: POLICY_DATES[slug]?.lastUpdated ?? LEGAL.lastUpdated,
});