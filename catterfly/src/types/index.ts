// LOCATION: src/types/index.ts   (REPLACE the existing file - only RepFeedback and DeliveryFeedback interfaces changed)
// LOCATION: src/types/index.ts   (REPLACE the existing file)
// LOCATION: src/types/index.ts   (REPLACE the existing file completely)
export type DesignCategory = 'Blouse' | 'Kurti' | 'Lehenga' | 'Bridal';

export interface DesignImages {
  full: string;
  side: string;
  back: string;
  closeup1: string;
  closeup2: string;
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

export type GarmentType = 'blouse' | 'pant' | 'chudi';

export interface Measurement {
  id: string;
  name: string;
  updatedOn: string;
  values: Record<string, number>;
  /** Which garment this set of measurements was taken for. Older/legacy
   *  saved measurements may not have this set. */
  garment?: GarmentType;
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
  /** Customer's feedback about the representative (set once, from the feedback screen) */
  repFeedback?: RepFeedback;
  /** Delivery-agent + tailor ratings given on the Delivery Confirmation screen (set once). */
  deliveryFeedback?: DeliveryFeedback;
  /** Notes taken by the representative (pattern, fabric, ...) shown on the pay screen */
  details?: { label: string; value: string }[];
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
}

export interface User {
  name: string;
  phone: string;
  email: string;
  membership: 'Free' | 'Catterfly Plus';
  referralCode: string;
  /** Local image URI (picked from the gallery / camera) for the profile avatar. */
  avatarUrl?: string;
}