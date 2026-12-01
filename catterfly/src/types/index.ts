// LOCATION: src/types/index.ts   (REPLACE the existing file)
// CHANGE (criterion 16 · unified cart): NEW Design.measurementRef + MeasurementRef — each cart item keeps its own confirmed measurement profile.
// CHANGE (Order confirmation): NEW OrderConfirmation type + Order.confirmation (verified payment ref, links to every material / measurement / design ID, integrity checksum) and CheckoutOrderSummary.orderId.
// EARLIER (Checkout order summary): NEW CheckoutOrderSummary type + Order.checkoutSummary (one consolidated, frozen record of everything the order was placed with).
export type DesignCategory = 'Chudi' | 'Blouse' | 'Kurti' | 'Lehenga' | 'Bridal';

export interface DesignImages {
  full: string;
  // Only `full` is required — Chudi catalogue designs have just 2 photos (model view + boxed material).
  side?: string;
  back?: string;
  closeup1?: string;
  closeup2?: string;
}

export interface Design {
  id: string;
  name: string;
  category: DesignCategory;
  price: number;
  tags: string[];
  trending?: boolean;
  aiPick?: boolean;
  gradient: string;
  images?: DesignImages;
  /** Brand line on the catalogue card (defaults to "Catterfly"). */
  brand?: string;
  /** Strike-through price on the catalogue card; the discount % is worked out from it. */
  mrp?: number;
  /** Star rating shown on the catalogue card (omit to hide). */
  rating?: number;
  /** true for a Design created from the Material Catalogue by "BUY MATERIAL" (unstitched fabric only). */
  isMaterialPurchase?: boolean;
  /** When the design was added (ms since epoch) — drives "New Arrivals". Falls back to the id number (higher = newer). */
  addedAt?: number;
  /** Units sold — drives "Best Selling". Falls back to trending / rating when missing. */
  soldCount?: number;
  /** Fabric family for Chudi materials: 'Cotton' | 'Cotton Silk' | 'Linen' (drives the sub-category chips). */
  fabricType?: string;
  /** Color swatch ids (see `data/colors.ts`) this design is available in /
   * predominantly shown in — powers the color filter on the Designs page. */
  colorIds?: string[];
  /** Set for designs the customer built in the Custom Blouse / Custom Kurti flow. */
  isCustom?: boolean;
  /** Generated preview image (URI / data URI) for a custom design. */
  customImageUri?: string;
  /** Choices the customer made (work type, fabric, measurement ...). `materialId` marks the Admin material the customer chose. */
  customDetails?: { label: string; value: string; /** catalogue image filename of the chosen option */ image?: string; materialId?: string }[];
  /** Admin Material Catalogue id of the fabric chosen in a custom design — re-checked against live stock before payment. */
  materialId?: string;

  // ---- Catalogue attributes (power the filters + the Design Details screen; same data Representatives use) ----
  /** Customer/Representative-facing Design ID, e.g. "CF-BL-001". */
  designCode?: string;
  /** Plain-language garment this design is for, e.g. "Saree Blouse". */
  suitableGarment?: string;
  neck?: string;
  sleeve?: string;
  occasions?: string[];
  /** Style tags, e.g. "Traditional", "Modern", "Embroidered". */
  style?: string[];
  /** Recommended fabric ids (match `fabricId` in the Material Catalogue). */
  recommendedFabricIds?: string[];
  /** Customisable options offered for this design, e.g. "Neckline", "Sleeve length". */
  availableOptions?: string[];
  /** All generated preview views (front / back / side). */
  customImages?: string[];
  /** Unified cart: the garment customisation of THIS item (so it can be shown, edited and ordered on its own). Absent on material-only items. */
  customSelection?: CustomSelection;
  /** Unified cart: uploaded-reference choices frozen on THIS item (the live Design Studio state is shared, so it can't be trusted per item). */
  designStudio?: DesignStudioSnapshot;
  /** Unified cart: the measurement profile the customer confirmed for THIS item (so two garments in one cart never share one profile by accident). Absent on material-only items. */
  measurementRef?: MeasurementRef;
}

/** Pointer to the Customer Measurement Profile confirmed for one cart item. The frozen values are still copied onto the order at payment. */
export interface MeasurementRef {
  profileId: string;
  name: string;
  /** profile version at the moment the customer confirmed it — a newer version must be re-confirmed */
  version: number;
  source?: 'self' | 'representative' | 'video_call';
  /** ISO time the customer confirmed it */
  confirmedAt: string;
}

/** What a customer chose for one Material + Stitching cart item. */
export interface CustomSelection {
  garment: 'Chudi';
  /** customisation step key (fabric / silhouette / neckline / back / sleeve / bottom) -> chosen option id. Uploaded-own steps are not listed. */
  selectionIds: Record<string, string>;
  /** step keys filled with "Upload your own" (their images live in Design.designStudio) */
  uploadKeys: string[];
  /** measurement method picked in the customisation flow ('saved' | 'self' | 'book') */
  measurement: string | null;
  measurementTitle?: string;
  /** the catalogue chudi the customer started from, when that chudi IS the material */
  baseDesign?: Design;
  /** design-preview allowance key, so editing the item doesn't reset the preview count */
  draftKey?: string;
  /** the displayed components: material, neck, back neck, sleeve, top, bottom */
  parts: { key: string; label: string; value: string; image?: string; materialId?: string }[];
  /** optional extra instructions typed on the Final Customisation Review screen */
  customerNotes?: string;
  /** ISO time the customer confirmed the Final Customisation Review */
  reviewConfirmedAt?: string;
}

export interface Address {
  id: string;
  label: string;
  /** Full one-line address (kept for screens that still show a single line). */
  line1: string;
  city: string;
  pincode: string;
  isDefault?: boolean;
  /** Structured fields (set by the new address form; older saved addresses only have line1). */
  doorNo?: string;
  building?: string;
  street?: string;
  area?: string;
  state?: string;
  landmark?: string;
  instructions?: string;
}

/** Measurement categories shown to the customer:
 *  top = Top, chudi = Chudi / Salwar, blouse = Blouse, pant = Bottom Wear.
 *  (the 'pant' key is kept so measurements saved earlier still load). */
export type GarmentType = 'top' | 'chudi' | 'blouse' | 'pant';

export type Gender = 'Female' | 'Male' | 'Other' | 'Prefer not to say';

export type BodyShapeCategory = 'Hourglass' | 'Pear / Triangle' | 'Apple / Round' | 'Rectangle' | 'Inverted Triangle' | 'Not applicable';

export interface BodyShapeProfile {
  category: BodyShapeCategory;
  estimatedCategory?: Exclude<BodyShapeCategory, 'Not applicable'>;
  status: 'ai_suggested' | 'customer_confirmed' | 'customer_corrected' | 'not_applicable';
  generatedAt: string;
  reviewedAt?: string;
  sourceMeasurementIds: string[];
  method: 'measurement_heuristic_v1';
  /** Values used for this estimate only; never used as tailoring/order measurements. */
  inputValues?: { bust: number; waist: number; hip: number };
}

/** A date the customer wants us to remember (anniversary, a family birthday ...). Date is stored as DD/MM/YYYY. */
export interface SpecialDate {
  id: string;
  label: string;
  date: string;
}

/** Customer's review state of a measurement set. Representative submissions start as 'pending_review'. */
export type MeasurementApprovalStatus = 'pending_review' | 'approved' | 'rejected';

/** Immutable snapshot of an earlier version of a measurement set (kept in Measurement.history). */
export interface MeasurementVersion {
  version: number;
  values: Record<string, number>;
  source: 'self' | 'representative' | 'video_call';
  measurementDate: string;
  lastUpdatedAt: string;
  representativeId?: string;
  representativeName?: string;
  approvalStatus: MeasurementApprovalStatus;
}

export interface Measurement {
  id: string;
  name: string;
  updatedOn: string;
  values: Record<string, number>;
  /** Which garment this set of measurements was taken for. Older/legacy
   *  saved measurements may not have this set. */
  garment?: GarmentType;
  /** How this measurement entered the customer account: self-entered, Representative visit, or Video Call Assistance. */
  source?: 'self' | 'representative' | 'video_call';
  /** Customer account that owns this measurement. */
  customerId?: string;
  /** Representative ID supplied by the representative system, when available. */
  representativeId?: string;
  /** Representative name supplied by the representative system, when available. */
  representativeName?: string;
  /** ISO timestamp when the measurements were taken. */
  measurementDate?: string;
  /** ISO timestamp from the representative system. */
  submittedAt?: string;
  /** Current version number (starts at 1, +1 on every edit / approved Representative update). */
  version?: number;
  /** Previous versions, newest first. */
  history?: MeasurementVersion[];
  /** Representative submissions wait for the customer's approval; self-entered ones are 'approved'. */
  approvalStatus?: MeasurementApprovalStatus;
}

/** Immutable copy of the measurements the customer approved for one specific order. */
export interface OrderMeasurementSnapshot {
  garment: GarmentType;
  profileId: string;
  profileName: string;
  source: 'self' | 'representative' | 'video_call';
  measuredAt: string;
  confirmedAt: string;
  values: Record<string, number>;
  /** Version of the profile at the moment the customer confirmed it for this order. */
  version?: number;
  /** Customer account the profile belonged to. */
  customerId?: string;
  /** Representative / support person who recorded it (when the source is not 'self'). */
  recordedBy?: string;
}

export type OrderStage =
  | 'Confirmed'
  | 'Measurement'
  | 'Cutting'
  | 'Stitching'
  | 'Quality Check'
  | 'Ready for Delivery'
  | 'Out for Delivery'
  | 'Delivered';

export type PaymentStatus = 'pending' | 'paid';

/**
 * Customer feedback about the representative who did the doorstep visit.
 * Only `rating` is required; every other field is optional (undefined = customer skipped it).
 */
export interface RepFeedback {
  rating: number;         // overall experience 1-5 (required)
  behaviour?: number;     // 1-5
  measurement?: number;   // 1-5 (measurement experience)
  designHelp?: number;    // 1-5 (design / material assistance)
  liked?: string;         // "What did you like?"
  submittedAt: number;
}

/**
 * Customer's ratings after delivery, kept as two separate sections. All ratings are 1-5 and OPTIONAL
 * (undefined = skipped); `overall` is the average of the ratings that were given.
 *  - `agent`  = Delivery feedback  (delivery partner)
 *  - `tailor` = Tailoring feedback (what the Tailor app should read)
 */
export interface DeliveryFeedback {
  agent: { experience?: number; punctuality?: number; behaviour?: number; overall?: number; comment?: string };
  tailor: { fit?: number; stitching?: number; finishing?: number; designMatch?: number; overall?: number; comment?: string };
  submittedAt: number;
}

/** How the order was placed: a ready design from the catalogue, a design the customer customised, or one placed by a representative after a doorstep visit. */
export type OrderType = 'Standard' | 'Custom' | 'Doorstep';

/** Customer's rating + written review for a delivered order. */
export interface OrderReview {
  rating: number; // 1-5
  comment?: string;
  submittedAt: number;
}

/**
 * Written ONCE when a verified payment turns into a confirmed order, then frozen. It ties everything the order was placed with to the Order ID,
 * so Admin / Representative / Tailor apps read the same facts and a later profile or preference change can never alter them.
 */
export interface OrderConfirmation {
  orderId: string;
  confirmedAt: string;
  /** gateway payment reference that was verified (demo mode: a DEMO- reference) */
  paymentReference?: string;
  verifiedBy: 'gateway' | 'demo';
  /** every ID this order is linked to */
  links: {
    customerId: string;
    cartId: string;
    materialIds: string[];
    designIds: string[];
    referenceIds: string[];
    measurementProfileId?: string;
    measurementProfileVersion?: number;
    representativeBookingId?: string;
    videoTicketId?: string;
  };
  /** fingerprint of the frozen order content — lets you detect that a saved order was altered (not a security control; the server is the source of truth) */
  checksum: string;
  schemaVersion: 1;
}

export interface Order {
  id: string;
  designName: string;
  category: DesignCategory;
  amount: number;
  stage: OrderStage;
  /** date each step was reached, shown on the tracking timeline */
  stageDates?: Partial<Record<OrderStage, string>>;
  placedOn: string;
  expectedDelivery: string;
  /** undefined is treated as already paid (old orders) */
  paymentStatus?: PaymentStatus;
  paymentMethod?: string;
  paidOn?: string;
  /** 'representative' = placed from the representative app after the doorstep visit */
  source?: 'app' | 'representative';
  repName?: string;
  /** Frozen measurement values confirmed at checkout; never read dynamically from the customer profile. */
  measurementSnapshot?: OrderMeasurementSnapshot;
  /** True when the customer bought the unstitched material only (no measurements / stitching). */
  materialOnly?: boolean;
  /** Delivery address chosen at checkout for a material-only order (frozen at order time). */
  deliveryAddress?: { label: string; line: string; city: string; pincode: string; instructions?: string };
  /** Set for orders built in the Custom Blouse / Custom Kurti flow (used by the "Order type" filter). */
  isCustom?: boolean;
  /** Customer's rating & review of the delivered outfit (My Orders → Ratings & Reviews). */
  review?: OrderReview;
  /** Customer's feedback about the representative (set once, from the feedback screen) */
  repFeedback?: RepFeedback;
  /** Delivery-agent + tailor ratings given on the Delivery Confirmation screen (set once). */
  deliveryFeedback?: DeliveryFeedback;
  /** Notes taken by the representative (pattern, fabric, ...) shown on the pay screen */
  details?: { label: string; value: string }[];
  /** Design Studio choices (neck / sleeve / top / bottom) saved against this order; uploaded references are reviewed by CATTERFLY. */
  designStudio?: DesignStudioSnapshot;
  /** One consolidated, frozen record of the whole checkout (IDs, items, measurement + assistance, design references, charges, benefits, address, payment). */
  checkoutSummary?: CheckoutOrderSummary;
  /** Verified-payment confirmation record + links to every material / measurement / design ID (frozen once the order is confirmed). */
  confirmation?: OrderConfirmation;
  /** CATTERFLY Essentials / Signature benefits that applied when the order was placed (set automatically by OrderContext). */
  planBenefits?: {
    plan: 'essentials' | 'signature';
    /** reward-point multiplier for this order (1 = none) */
    pointsMultiplier: number;
    /** Signature: tailoring team should put this order first in the queue */
    priorityTailoring: boolean;
    priorityRepresentative: boolean;
  };
}

/** Design Studio — one reference image the customer uploaded (Option B). */
export interface DesignStudioReference { id: string; name: string; uri: string }

/** Design Studio — the design chosen for one category (neck / sleeve / top / bottom), either from the catalogue or as uploaded references. */
export interface DesignStudioSelection {
  category: 'neck' | 'sleeve' | 'top' | 'bottom';
  categoryTitle: string;
  method: 'catalogue' | 'upload';
  /** Option A: catalogue Design ID (e.g. "CF-FN-06"), name and catalogue image filename */
  designId?: string;
  designName?: string;
  image?: string;
  /** Option B: reference images + optional instructions */
  references?: DesignStudioReference[];
  instructions?: string;
}

/** Frozen copy of the Design Studio choices saved against an order. `pending_review` = CATTERFLY must review the uploads before final confirmation. */
export interface DesignStudioSnapshot {
  selections: DesignStudioSelection[];
  reviewStatus: 'not_required' | 'pending_review' | 'approved' | 'changes_requested';
  savedAt: string;
  /** Admin's note when the review asks for changes (fabric suitability / stitching feasibility / extra charge). */
  reviewNote?: string;
  additionalCharge?: number;
}

export interface CartItem {
  design: Design;
  quantity: number;
}

export interface Notification {
  id: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
  type: 'order' | 'offer' | 'system';
  /** Optional screen to open when the notification is tapped, e.g. '/pay/CT20931' */
  link?: string;
  /** Translation keys (see LanguageContext) so the text follows the selected language. title/body stay as an English fallback. */
  titleKey?: string;
  bodyKey?: string;
  /** Values for {placeholders} in the body translation, e.g. { id: 'CT20931', amount: '1,899' } */
  params?: Record<string, string | number>;
  /** Translation key for the time label, e.g. 'notifJustNow' */
  timeKey?: string;
  timeParams?: Record<string, string | number>;
}

export interface Offer {
  id: string;
  title: string;
  description: string;
  code: string;
  applied?: boolean;
  /** Flash offers are time-limited: they show a countdown and stop working at `expiresAt` (epoch ms). */
  flash?: boolean;
  expiresAt?: number;
}

export interface User {
  name: string;
  phone: string;
  email: string;
  membership: 'Free' | 'Catterfly Plus';
  referralCode: string;
  /** Unique, read-only customer ID (e.g. CF-483920). Generated once, never edited by the customer. */
  customerId: string;
  gender?: Gender;
  /** Date of birth as DD/MM/YYYY */
  dateOfBirth?: string;
  /** Other special dates (anniversary, birthdays of family, ...) */
  specialDates?: SpecialDate[];
  /** Body details, kept in cm / kg */
  heightCm?: number;
  weightKg?: number;
  /** Optional body-shape suggestion; kept separate from tailoring measurements. */
  bodyShapeProfile?: BodyShapeProfile;
  /** Local image URI (picked from the gallery / camera) for the profile avatar. */
  avatarUrl?: string;
}

/** How the measurements for an order were provided ('none' = material-only order, no measurements). */
export type MeasurementAssistMethod = 'none' | 'self' | 'representative' | 'video_call';

type BookingStatusLite = 'pending' | 'approved' | 'rejected';

/**
 * The single order summary built at checkout. Everything the Representative app, Admin, Tailor app and Payments backend need
 * is in here, so they all read the SAME values (nothing is re-derived later from live, editable state).
 */
export interface CheckoutOrderSummary {
  customerId: string;
  /** ID of the cart this order was paid from (stable until the cart is emptied). */
  cartId: string;
  /** the confirmed Order ID — filled in when payment is verified and the order is created */
  orderId?: string;
  /** false when the design was ordered directly instead of from the cart */
  fromCart: boolean;
  createdAt: string;
  orderType: 'material_only' | 'material_and_stitching';
  items: {
    designId: string;
    designName: string;
    category: string;
    garment?: string;
    materialIds: string[];
    unitPrice: number;
    quantity: number;
    lineAmount: number;
  }[];
  measurement: {
    method: MeasurementAssistMethod;
    profileId?: string;
    profileName?: string;
    profileVersion?: number;
    /** frozen copy the customer confirmed (same content as Order.measurementSnapshot) */
    snapshot?: OrderMeasurementSnapshot;
  };
  /** Doorstep representative appointment — only when the method is 'representative'. */
  representativeBooking?: {
    bookingId: string;
    status: BookingStatusLite;
    date: string;
    timeSlot: string;
    address?: string;
    pincode?: string;
    contactNumber?: string;
  };
  /** Video Call Assistance support ticket — only when the method is 'video_call'. */
  videoAssistance?: {
    ticketId: string;
    bookingId: string;
    status: BookingStatusLite;
    preferredDate?: string;
    preferredSlot?: string;
    scheduledDate?: string;
    scheduledSlot?: string;
    meetingLink?: string;
    note?: string;
  };
  design: {
    /** every design / option ID chosen: the main design, catalogue picks from the design steps, and the customisation options */
    selectedDesignIds: string[];
    /** uploaded reference images (app URIs; upload them to your storage and replace with URLs) */
    references: { category: string; id: string; name: string; uri: string }[];
    reviewStatus?: DesignStudioSnapshot['reviewStatus'];
  };
  /** Everything the customer typed for the tailor (final-review notes + per-step upload instructions). */
  stitchingInstructions: { source: string; text: string }[];
  charges: {
    itemsAmount: number;
    tailoring: number;
    delivery: number;
    representativeVisit: number;
    /** GST already inside the total (information only) */
    taxIncluded: number;
    /** extra charge CATTERFLY adds after reviewing uploaded designs — NOT part of the amount paid now */
    additionalChargePending: number;
  };
  discounts: {
    coupon?: { code: string; amount: number };
    voucher?: { code: string; amount: number };
    memberDiscount: { percent: number; amount: number };
    creditsUsed: number;
    totalSaved: number;
  };
  membership: {
    tier: string;
    memberDiscountPercent: number;
    freeDelivery: boolean;
    plan: 'essentials' | 'signature';
    pointsMultiplier: number;
    priorityTailoring: boolean;
    priorityRepresentative: boolean;
    pointsToEarn: number;
  };
  deliveryAddress?: { id: string; label: string; line: string; city: string; pincode: string; instructions?: string };
  payment: {
    /** e.g. "UPI", "Credit / Debit Card + CATTERFLY Credits" */
    method: string;
    /** masked reference only (•••• 4242, name@••••) — never a full card number / VPA */
    instrument?: string;
    creditsUsed: number;
    amountPaid: number;
    currency: 'INR';
    status: 'pending' | 'paid';
    paidAt?: string;
  };
  /** Total after every saving and charge — the amount charged. */
  finalPayable: number;
}