// LOCATION: src/lib/privacy.ts   (NEW file)
// Privacy Centre ENGINE (no React in here):
//  * the consent PURPOSES — each one is separate, never bundled, never pre-ticked, with its exact wording + version
//  * an append-only CONSENT LEDGER (every grant / decline / withdrawal is a new event) and the "current state" derived from it
//  * privacy REQUESTS (access / correction / erasure / account deletion / grievance) with an auditable status trail
//  * the (optional) server calls — Supabase RPCs, see supabase/privacy_centre_setup.sql. Without the Supabase keys the
//    Privacy Centre works in DEVICE-ONLY mode: everything is recorded on the phone and queued, and the app says so plainly.
//
// DRAFT wording for Indian operations — the consent texts below must be reviewed by an Indian lawyer before publication.
// The DPDP Act / Rules commence in stages; this file is written so each right can be switched on as its provision commences
// (see PRIVACY_RIGHTS_IN_FORCE) without changing any screen.
import { LEGAL, TERMS_VERSION, getPolicyMeta } from '../data/legalPolicies';

/* ------------------------------------------------------------------ */
/* Versions + switches                                                 */
/* ------------------------------------------------------------------ */

// one source of truth: the version shown on each policy page (data/legalPolicies.ts → getPolicyMeta)
export const PRIVACY_POLICY_VERSION = getPolicyMeta('privacy-policy').version;
export const CONSENT_POLICY_VERSION = getPolicyMeta('customer-consent-photo-usage').version;
export { TERMS_VERSION };

/**
 * CATTERFLY's legal checklist (src/data/legalPolicies.ts) says image use for AI DEVELOPMENT must stay switched off until the
 * technical + legal handling of withdrawal has been assessed. The customer's choice is still recorded (default off), but
 * while this is false the screen tells the customer plainly that the use has not started.
 */
export const AI_DEVELOPMENT_USE_ACTIVE = false;

/** Turn a right on here as the matching DPDP provision commences. A right that is off is still shown, but the screen says it will open later. */
export const PRIVACY_RIGHTS_IN_FORCE = {
  access: true,
  correction: true,
  erasure: true,
  grievance: true,
  nomination: false, // right to nominate someone to act for the customer — shown as "coming soon"
} as const;

const SERVER_URL = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').replace(/\/$/, '');
const SERVER_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';
export const IS_LIVE_PRIVACY = !!(SERVER_URL && SERVER_KEY);

/* ------------------------------------------------------------------ */
/* Consent purposes                                                    */
/* ------------------------------------------------------------------ */

export type ConsentPurposeId = 'service_photo_design' | 'service_photo_profile' | 'ai_development' | 'promo_images';

export interface ConsentPurpose {
  id: ConsentPurposeId;
  /** 'service' = needed only for the photo feature the customer chose; 'optional' = never needed for any order or service */
  kind: 'service' | 'optional';
  title: string;
  /** one line: why we ask */
  purpose: string;
  /** what the customer is agreeing to, word for word — this exact text is stored with every choice */
  wording: string;
  /** shown when the customer says no or withdraws: what changes — and, just as important, what does NOT change */
  ifDeclined: string;
  /** bump when the wording changes: customers who agreed to an older wording are shown as pending again */
  version: string;
  /** who can see the image / what happens to it, in short */
  usedBy: string;
}

export const CONSENT_PURPOSES: ConsentPurpose[] = [
  {
    id: 'service_photo_design',
    kind: 'service',
    title: 'Design reference photographs',
    purpose: 'Comparing your chosen design with a reference you upload, and giving AI-assisted design suggestions you ask for.',
    wording:
      'I agree that CATTERFLY may use the design-reference photographs I upload only to compare them with my selected design and to give me AI-assisted design suggestions. The image may be processed by an AI service provider acting for CATTERFLY. This is not consent for AI development or promotional use.',
    ifDeclined:
      'You will not be able to upload design-reference photographs or use photo-based suggestions. Buying fabric, choosing catalogue designs and stitching continue as normal.',
    version: 'SVC-PHOTO-DESIGN-v1.0-draft',
    usedBy: 'Authorised CATTERFLY staff and the AI service provider that analyses the image for you.',
  },
  {
    id: 'service_photo_profile',
    kind: 'service',
    title: 'Profile photograph',
    purpose: 'Showing your picture on your CATTERFLY profile.',
    wording: 'I agree that CATTERFLY may store the profile photograph I choose and show it on my own profile. It is not used for any other purpose.',
    ifDeclined: 'Your profile will show your initial instead of a photo. Nothing else changes.',
    version: 'SVC-PHOTO-PROFILE-v1.0-draft',
    usedBy: 'Shown to you in the app.',
  },
  {
    id: 'ai_development',
    kind: 'optional',
    title: 'AI development (optional)',
    purpose: 'Letting CATTERFLY use your images to develop or improve future AI models.',
    wording:
      'I agree that CATTERFLY may use my images to develop and improve AI models. I understand this is optional, separate from my orders, and that I can withdraw at any time. I understand that withdrawal applies from then on and may not remove the influence of an image already used to train a model.',
    ifDeclined: 'Nothing changes. Your images are used only for what you asked for, and you keep full access to buying fabric, design suggestions and stitching.',
    version: 'OPT-AI-DEV-v1.0-draft',
    usedBy: 'Not in use today. If it starts, only authorised CATTERFLY personnel working on AI development.',
  },
  {
    id: 'promo_images',
    kind: 'optional',
    title: 'Promotional and public use (optional)',
    purpose: 'Letting CATTERFLY show your images in advertisements, social media, catalogues or public campaigns.',
    wording:
      'I agree that CATTERFLY may use my images in advertisements, social media, catalogues and public campaigns. I understand this is optional, separate from my orders, and that I can withdraw at any time.',
    ifDeclined: 'Nothing changes. Your images will never be used in advertising or publicly, and your orders and account are unaffected.',
    version: 'OPT-PROMO-v1.0-draft',
    usedBy: 'CATTERFLY marketing, and the public places the campaign appears in.',
  },
];

export const getPurpose = (id: ConsentPurposeId) => CONSENT_PURPOSES.find((p) => p.id === id) as ConsentPurpose;

/* ------------------------------------------------------------------ */
/* Consent ledger                                                      */
/* ------------------------------------------------------------------ */

export type ConsentChoice = 'granted' | 'declined' | 'withdrawn';

/** One row of the audit trail. Rows are only ever ADDED — a withdrawal is a new row, the original grant stays. */
export interface ConsentEvent {
  id: string;
  customerId: string;
  purposeId: ConsentPurposeId;
  /** wording version shown to the customer, plus the exact text (so the record stays true if the wording is later changed) */
  purposeVersion: string;
  wording: string;
  policyVersion: string;
  choice: ConsentChoice;
  /** ISO 8601 — when the choice was made */
  at: string;
  /** ISO 8601 — set on a 'withdrawn' row: when consent was withdrawn */
  withdrawnAt?: string;
  /** the grant this withdrawal ends */
  withdrawsEventId?: string;
  /** image / upload reference this choice is about (absent = the general choice for the purpose) */
  referenceId?: string;
  /** where the choice was made, e.g. 'privacy-centre' */
  source: string;
  /** false until the server has the row (device-only mode: stays false) */
  synced: boolean;
}

export type ConsentStatus = 'active' | 'withdrawn' | 'declined' | 'pending';

export interface ConsentState {
  purposeId: ConsentPurposeId;
  status: ConsentStatus;
  /** the row that decided the status (undefined while pending and never answered) */
  event?: ConsentEvent;
  /** consent was given for an older wording — the customer is asked again */
  wordingChanged: boolean;
}

const sameScope = (e: ConsentEvent, purposeId: ConsentPurposeId, referenceId?: string) =>
  e.purposeId === purposeId && (e.referenceId ?? '') === (referenceId ?? '');

/** The current state of one purpose (and, optionally, one image) from the ledger. Nothing is ever 'active' unless the customer said so. */
export function consentState(events: ConsentEvent[], purposeId: ConsentPurposeId, referenceId?: string): ConsentState {
  const latest = events
    .filter((e) => sameScope(e, purposeId, referenceId))
    .sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id))
    .pop();
  if (!latest) return { purposeId, status: 'pending', wordingChanged: false };
  if (latest.choice === 'withdrawn') return { purposeId, status: 'withdrawn', event: latest, wordingChanged: false };
  if (latest.choice === 'declined') return { purposeId, status: 'declined', event: latest, wordingChanged: false };
  if (latest.purposeVersion !== getPurpose(purposeId).version) return { purposeId, status: 'pending', event: latest, wordingChanged: true };
  return { purposeId, status: 'active', event: latest, wordingChanged: false };
}

/** Per-image choices for a purpose (only images the customer has made a separate choice about). */
export function referencedStates(events: ConsentEvent[], purposeId: ConsentPurposeId): ConsentState[] {
  const refs = Array.from(new Set(events.filter((e) => e.purposeId === purposeId && e.referenceId).map((e) => e.referenceId as string)));
  return refs.map((r) => consentState(events, purposeId, r));
}

/** True only while the customer's consent for this purpose is active. Call this before using a photograph for the purpose. */
export const hasConsent = (events: ConsentEvent[], purposeId: ConsentPurposeId, referenceId?: string) =>
  consentState(events, purposeId, referenceId).status === 'active';

let seq = 0;
const rand = (n: number) => Array.from({ length: n }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
export const newId = (prefix: string) => `${prefix}-${Date.now().toString(36).toUpperCase()}${(seq++ % 36).toString(36).toUpperCase()}${rand(3)}`;

export function makeConsentEvent(args: {
  customerId: string;
  purposeId: ConsentPurposeId;
  choice: ConsentChoice;
  referenceId?: string;
  withdrawsEventId?: string;
  source?: string;
  now?: Date;
}): ConsentEvent {
  const p = getPurpose(args.purposeId);
  const at = (args.now ?? new Date()).toISOString();
  return {
    id: newId('CSE'),
    customerId: args.customerId,
    purposeId: args.purposeId,
    purposeVersion: p.version,
    wording: p.wording,
    policyVersion: CONSENT_POLICY_VERSION,
    choice: args.choice,
    at,
    withdrawnAt: args.choice === 'withdrawn' ? at : undefined,
    withdrawsEventId: args.withdrawsEventId,
    referenceId: args.referenceId,
    source: args.source ?? 'privacy-centre',
    synced: false,
  };
}

/* ------------------------------------------------------------------ */
/* Requests                                                            */
/* ------------------------------------------------------------------ */

export type RequestType = 'access' | 'correction' | 'erasure' | 'account_deletion' | 'grievance';
export type RequestStatus = 'submitted' | 'acknowledged' | 'in_review' | 'completed' | 'partly_completed' | 'declined';

export const REQUEST_TYPE_LABEL: Record<RequestType, string> = {
  access: 'Access my data',
  correction: 'Correct my data',
  erasure: 'Erase my data',
  account_deletion: 'Delete my account',
  grievance: 'Privacy grievance',
};

export const STATUS_LABEL: Record<RequestStatus, string> = {
  submitted: 'Submitted',
  acknowledged: 'Acknowledged',
  in_review: 'In review',
  completed: 'Completed',
  partly_completed: 'Partly completed',
  declined: 'Declined',
};

export const isOpenStatus = (s: RequestStatus) => s === 'submitted' || s === 'acknowledged' || s === 'in_review';

export const DATA_CATEGORIES = [
  { id: 'profile', label: 'Profile and contact details' },
  { id: 'addresses', label: 'Saved addresses' },
  { id: 'measurements', label: 'Measurements' },
  { id: 'photographs', label: 'Photographs and images' },
  { id: 'orders', label: 'Orders and payment references' },
  { id: 'appointments', label: 'Appointments and visit records' },
  { id: 'support', label: 'Support and grievance records' },
  { id: 'consents', label: 'Consent records' },
] as const;
export type DataCategoryId = (typeof DATA_CATEGORIES)[number]['id'];

/** One row of a request's audit trail. Added by the customer's phone ('customer'), the server ('system') or the privacy team ('privacy-team'). */
export interface RequestEvent {
  status: RequestStatus;
  at: string;
  by: 'customer' | 'system' | 'privacy-team';
  note?: string;
}

export interface PrivacyRequest {
  /** the request ID the customer quotes, e.g. PRV-LX3K9A2QF */
  id: string;
  customerId: string;
  type: RequestType;
  status: RequestStatus;
  submittedAt: string;
  categories: DataCategoryId[];
  /** what the customer wrote */
  details: string;
  /** grievance about, or escalating, another request */
  relatedRequestId?: string;
  /** the privacy team's reply (shown to the customer) */
  response?: { text: string; at: string };
  events: RequestEvent[];
  /** account_deletion only: what the customer acknowledged before submitting */
  acknowledgements?: string[];
  /** false until the privacy team's system has it */
  synced: boolean;
}

export function makeRequest(args: {
  customerId: string;
  type: RequestType;
  details: string;
  categories?: DataCategoryId[];
  relatedRequestId?: string;
  acknowledgements?: string[];
  now?: Date;
}): PrivacyRequest {
  const at = (args.now ?? new Date()).toISOString();
  return {
    id: newId(args.type === 'grievance' ? 'GRV' : 'PRV'),
    customerId: args.customerId,
    type: args.type,
    status: 'submitted',
    submittedAt: at,
    categories: args.categories ?? [],
    details: args.details.trim(),
    relatedRequestId: args.relatedRequestId,
    acknowledgements: args.acknowledgements,
    events: [{ status: 'submitted', at, by: 'customer' }],
    synced: false,
  };
}

/** Merges the server's copy of a request into the phone's copy: the server wins on status / response / trail, the phone keeps what the server never sees. */
export function mergeRequest(local: PrivacyRequest | undefined, remote: PrivacyRequest): PrivacyRequest {
  if (!local) return { ...remote, synced: true };
  return { ...local, ...remote, categories: remote.categories?.length ? remote.categories : local.categories, synced: true };
}

/* ------------------------------------------------------------------ */
/* Account deletion: what goes, what stays                             */
/* ------------------------------------------------------------------ */

export const DELETION_REMOVED = [
  'Your login and profile (name, phone, email, profile photo)',
  'Saved addresses and saved measurements',
  'Saved cards, UPI IDs and wallets (these are only gateway tokens)',
  'Wishlist, cart and saved designs',
  'Your referral code, reward points, coupons and CATTERFLY Credits balance — these cannot be recovered afterwards',
  'Your membership benefits',
];

export const DELETION_RETAINED = [
  'Order records and invoices, including GST and accounting records',
  'Payment transaction references and refund records',
  'Records needed to handle a dispute, a warranty or consumer claim, or to prevent fraud',
  'Your consent and privacy-request records, as proof of what you agreed to and when',
  'Complaint and grievance records',
];

export const DELETION_ACKS = [
  { id: 'consequences', text: 'I understand that closing my account removes my login, profile, saved details, rewards, coupons and CATTERFLY Credits, and that this cannot be undone.' },
  { id: 'retention', text: 'I understand that CATTERFLY must keep some records (such as orders, invoices and payment references) for the period the law requires, even after my account is closed, and that these are not used for marketing.' },
];

/* ------------------------------------------------------------------ */
/* Server calls (live mode)                                            */
/* ------------------------------------------------------------------ */

export class PrivacyApiError extends Error {
  constructor(message: string, public definitive = false) {
    super(message);
  }
}

async function rpc<T>(fn: string, body: Record<string, unknown>): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${SERVER_URL}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { apikey: SERVER_KEY, Authorization: `Bearer ${SERVER_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new PrivacyApiError('No connection. Please try again.', false);
  }
  if (!res.ok) throw new PrivacyApiError('Something went wrong. Please try again.', res.status >= 400 && res.status < 500 && res.status !== 429 && res.status !== 404);
  return (await res.json()) as T;
}

interface RequestRow {
  id: string;
  customer_id: string;
  type: RequestType;
  status: RequestStatus;
  submitted_at: string;
  categories: DataCategoryId[] | null;
  details: string | null;
  related_request_id: string | null;
  response_text: string | null;
  responded_at: string | null;
  events: RequestEvent[] | null;
}

const fromRow = (r: RequestRow): PrivacyRequest => ({
  id: r.id,
  customerId: r.customer_id,
  type: r.type,
  status: r.status,
  submittedAt: r.submitted_at,
  categories: r.categories ?? [],
  details: r.details ?? '',
  relatedRequestId: r.related_request_id ?? undefined,
  response: r.response_text ? { text: r.response_text, at: r.responded_at ?? r.submitted_at } : undefined,
  events: r.events ?? [],
  synced: true,
});

export const privacyApi = {
  live: IS_LIVE_PRIVACY,

  /** Idempotent: the same event id can be sent again after a dropped connection. */
  async recordConsent(e: ConsentEvent): Promise<void> {
    await rpc('record_consent_event', {
      p_id: e.id,
      p_customer_id: e.customerId,
      p_purpose_id: e.purposeId,
      p_purpose_version: e.purposeVersion,
      p_wording: e.wording,
      p_policy_version: e.policyVersion,
      p_choice: e.choice,
      p_at: e.at,
      p_withdrawn_at: e.withdrawnAt ?? null,
      p_withdraws_event_id: e.withdrawsEventId ?? null,
      p_reference_id: e.referenceId ?? null,
      p_source: e.source,
    });
  },

  /** Idempotent. The request is routed to the privacy team's queue, where its status is changed (and every change recorded) by an authorised user. */
  async submitRequest(r: PrivacyRequest): Promise<PrivacyRequest> {
    const rows = await rpc<RequestRow[]>('submit_privacy_request', {
      p_id: r.id,
      p_customer_id: r.customerId,
      p_type: r.type,
      p_submitted_at: r.submittedAt,
      p_categories: r.categories,
      p_details: r.details,
      p_related_request_id: r.relatedRequestId ?? null,
      p_acknowledgements: r.acknowledgements ?? null,
    });
    return fromRow(rows[0]);
  },

  /** The customer's own requests with their current status, response and trail. */
  async myRequests(customerId: string): Promise<PrivacyRequest[]> {
    return (await rpc<RequestRow[]>('my_privacy_requests', { p_customer_id: customerId })).map(fromRow);
  },
};

/* ------------------------------------------------------------------ */
/* Small helpers for the screens                                       */
/* ------------------------------------------------------------------ */

export const isPlaceholder = (v: string) => v.trim().startsWith('[');

/** The address privacy mail goes to: the published privacy contact, or customer care until the privacy contact is filled in. */
export const privacyMailTo = () => (isPlaceholder(LEGAL.privacyEmail) ? LEGAL.supportEmail : LEGAL.privacyEmail);

export function formatWhen(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
}

export function formatDay(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}