// LOCATION: src/data/customize.ts   (REPLACE the existing file)
import type { Design } from '../types';
import { resolveCatalogUri as resolveCatalogImage } from '../lib/catalogImages';
import { generateMergedGarmentImage, GeminiRateLimitError, type ReferenceImage } from '../lib/geminiImageGen';

export interface CustomOption {
  id: string;
  name: string;
  image: string;
  description?: string;
  /**
   * Customer-facing reference code (e.g. "CF-FN-01") shown in the UI instead
   * of `name` for design/pattern catalogue items. `name` is kept regardless,
   * since it's still used internally — AI reference-image labelling, alt
   * text, and share text all read better as words than as a bare code.
   */
  refId?: string;
  /** Color swatch ids (see `data/colors.ts`) this option is available in.
   * Currently only populated for fabrics, to power the fabric color filter. */
  colorIds?: string[];
  // ---- Set only for options that come from the live Admin Material Catalogue (see lib/materialCatalogue.ts) ----
  /** Admin Material Catalogue id. */
  materialId?: string;
  /** Fabric id shared by every colour of one fabric (e.g. 'banarasi-silk'). */
  fabricId?: string;
  /** Fabric type shown to the customer (e.g. "Banarasi Silk"). */
  fabricType?: string;
  /** Colour name(s) shown to the customer. */
  colourLabel?: string;
  /** Every catalogue image, with `image` retained as the primary image. */
  images?: string[];
  /** Catalogue attributes shared by Shop Materials and Shop & Stitch. */
  fabricCategory?: string;
  printType?: string;
  mrp?: number;
  quantity?: number;
  lowStockAt?: number;
  price?: number;
  priceUnit?: string;
  availability?: 'in_stock' | 'low_stock' | 'out_of_stock';
  /** true => cannot be selected (out of stock). */
  unavailable?: boolean;
}

/** Label to show the customer for a given option: its reference code if it
 * has one, falling back to its descriptive name (e.g. fabrics, which are
 * real material names rather than pattern/design codes). */
export function displayLabel(option: CustomOption): string {
  return option.refId ?? option.name;
}

export type FabricOption = CustomOption;

export interface BlouseWorkType {
  id: string;
  name: string;
  gemColor: string;
  description: string;
  images: string[];
  fabricIds: string[];
}

export interface KurtiStep {
  key: string;
  title: string;
  subtitle: string;
  options: CustomOption[];
}

export type MeasurementMethod = 'self' | 'saved' | 'book';

export interface MeasurementOption {
  method: MeasurementMethod;
  title: string;
  description: string;
  icon: 'ruler' | 'bookmark' | 'calendar';
}

// ---------------------------------------------------------------------------
// Fabrics (shared catalogue used by both blouse and kurti flows)
// ---------------------------------------------------------------------------

// NOTE: `colorIds` below are placeholder tags (which color *families* this
// fabric is commonly available in) so the fabric color filter has real data
// to work with today. Once per-color fabric photos/materials are added,
// replace a single fabric entry here with one entry per color variant (each
// with its own `image` and a single-item `colorIds`) and the filter will
// narrow the grid down to an exact swatch match automatically — no filter
// code changes needed. ids must match a swatch in `data/colors.ts`.
export const fabricCatalogue: FabricOption[] = [
  { id: 'banarasi-silk', name: 'Banarasi Silk', image: 'Banarasi_silk_fab.png', description: 'Rich zari-woven silk, bridal classic', colorIds: ['maroon', 'gold', 'red'] },
  { id: 'brocade', name: 'Brocade', image: 'Brocade_fab.png', description: 'Raised woven pattern, regal drape', colorIds: ['gold', 'maroon', 'royal-blue'] },
  { id: 'chanderi', name: 'Chanderi', image: 'Chanderi_fab.png', description: 'Sheer, lightweight, subtle shimmer', colorIds: ['pastel', 'ivory', 'pink'] },
  { id: 'cotton', name: 'Cotton', image: 'Cotton_fab.png', description: 'Breathable everyday comfort', colorIds: ['white', 'ivory', 'blue', 'pink'] },
  { id: 'crepe', name: 'Crepe', image: 'Crepe_fab.png', description: 'Soft fall, flattering drape', colorIds: ['blush', 'pastel', 'royal-blue'] },
  { id: 'georgette', name: 'Georgette', image: 'Georgette_fab.png', description: 'Flowy and lightly textured', colorIds: ['pink', 'royal-blue', 'pastel'] },
  { id: 'heavy-silk', name: 'Heavy Silk', image: 'Heavy_silk_fab.png', description: 'Substantial weight, festive sheen', colorIds: ['maroon', 'royal-blue', 'wine'] },
  { id: 'jamdani-silk', name: 'Jamdani Silk', image: 'Jamdani_silk_fab.png', description: 'Fine hand-woven motifs', colorIds: ['ivory', 'gold'] },
  { id: 'kanjeevaram-silk', name: 'Kanjeevaram Silk', image: 'Kanjeevaram_silk_fab.png', description: 'Temple-border bridal silk', colorIds: ['maroon', 'gold', 'green'] },
  { id: 'khadi', name: 'Khadi', image: 'Khadi_fab.png', description: 'Handspun, matte, breathable', colorIds: ['white', 'brown', 'ivory'] },
  { id: 'linen', name: 'Linen', image: 'Linen_fab.png', description: 'Crisp, cool, effortless', colorIds: ['white', 'ivory', 'brown'] },
  { id: 'matte-silk', name: 'Matte Silk', image: 'Matte_Silk_fab.png', description: 'Understated sheen, smooth hand-feel', colorIds: ['royal-blue', 'wine', 'black'] },
  { id: 'organza', name: 'Organza', image: 'Organza_fab.png', description: 'Crisp sheer with body', colorIds: ['pastel', 'pink', 'ivory'] },
  { id: 'poly-crepe', name: 'Poly Crepe', image: 'Poly_Crepe_fab.png', description: 'Budget-friendly, easy drape', colorIds: ['pink', 'blue', 'pastel'] },
  { id: 'raw-silk', name: 'Raw Silk', image: 'Raw_silk_fab.png', description: 'Textured slubs, natural finish', colorIds: ['brown', 'gold', 'maroon'] },
  { id: 'satin-silk', name: 'Satin Silk', image: 'Satin_silk_fab.png', description: 'Glossy, fluid, luxe finish', colorIds: ['royal-blue', 'maroon', 'black'] },
  { id: 'sheer-net', name: 'Sheer Net', image: 'Sheer_net_fab.png', description: 'Delicate, party-ready sheer', colorIds: ['pastel', 'pink', 'ivory'] },
  { id: 'smooth-plain-silk', name: 'Smooth Plain Silk', image: 'Smooth_plain_silk_fab.png', description: 'Clean, versatile base silk', colorIds: ['ivory', 'white', 'pastel'] },
  { id: 'velvet', name: 'Velvet', image: 'Velvet_fab.png', description: 'Plush weight, deep color', colorIds: ['maroon', 'royal-blue', 'black'] },
];

function fabricById(id: string): FabricOption {
  const fabric = fabricCatalogue.find((f) => f.id === id);
  if (!fabric) throw new Error(`Unknown fabric id: ${id}`);
  return fabric;
}

// ---------------------------------------------------------------------------
// Blouse work types
// ---------------------------------------------------------------------------

export const blouseWorkTypes: BlouseWorkType[] = [
  {
    id: 'aari',
    name: 'Aari Work',
    gemColor: '#c9922e',
    description: 'Hook-needle chain stitching for dense, intricate motifs.',
    images: ['Aari_full_view.png', 'Aari_closeup_view.png', 'Aari_other_ang_view.png'],
    fabricIds: ['banarasi-silk', 'kanjeevaram-silk', 'heavy-silk', 'raw-silk', 'satin-silk'],
  },
  {
    id: 'maggam',
    name: 'Maggam Work',
    gemColor: '#8b1e3f',
    description: 'Machine-aided bridal embellishment, heavy and opulent.',
    images: ['Maggam_full_view.png', 'Maggam_closeup_view.png', 'Maggam_other_ang_view.png'],
    fabricIds: ['heavy-silk', 'kanjeevaram-silk', 'velvet', 'brocade', 'banarasi-silk'],
  },
  {
    id: 'zardosi',
    name: 'Zardosi Work',
    gemColor: '#b8860b',
    description: 'Metallic gold and silver thread embroidery, festive and regal.',
    images: ['Zardosi_full_view.png', 'Zardosi_closeup_view.png', 'Zardosi_other_ang_view.png'],
    fabricIds: ['banarasi-silk', 'brocade', 'velvet', 'heavy-silk', 'satin-silk'],
  },
  {
    id: 'mirror',
    name: 'Mirror Work',
    gemColor: '#4a6fa5',
    description: 'Reflective mirror inlay for a folk, statement finish.',
    images: ['Mirror_full_view.png', 'Mirror_closeup_view.png', 'Mirror_other_view.png'],
    fabricIds: ['cotton', 'georgette', 'khadi', 'chanderi', 'linen'],
  },
  {
    id: 'embroidery',
    name: 'Embroidery',
    gemColor: '#6b3fa0',
    description: 'Classic thread embroidery, versatile across occasions.',
    images: ['Embroidery_full_view.png', 'Embroidery_closeup_view.png', 'Embroidery_other_view.png'],
    fabricIds: ['cotton', 'chanderi', 'georgette', 'linen', 'crepe', 'khadi', 'jamdani-silk'],
  },
  {
    id: 'bead-sequin',
    name: 'Bead & Sequin',
    gemColor: '#c2185b',
    description: 'Hand-placed beads and sequins for party-ready sparkle.',
    images: ['Bead_Sequin_full_view.png', 'Bead_Sequin_closeup_view.png', 'Bead_Sequin_other_ang_view.png'],
    fabricIds: ['georgette', 'crepe', 'organza', 'sheer-net', 'poly-crepe', 'satin-silk'],
  },
  {
    id: 'patchwork',
    name: 'Patchwork',
    gemColor: '#2e7d5b',
    description: 'Contrast fabric panels stitched for a boho, casual look.',
    images: ['Patchwork_full_view.png', 'Patchwork_closeup_view.png', 'Patchwork_other_view.png'],
    fabricIds: ['cotton', 'khadi', 'linen', 'chanderi', 'jamdani-silk'],
  },
];

export function fabricsFor(workType: BlouseWorkType): FabricOption[] {
  return workType.fabricIds.map(fabricById);
}

// ---------------------------------------------------------------------------
// Kurti customization steps
// ---------------------------------------------------------------------------

export const kurtiSteps: KurtiStep[] = [
  {
    key: 'fabric',
    title: 'Choose Your Fabric',
    subtitle: 'Pick the fabric that will bring your kurti to life.',
    options: fabricCatalogue,
  },
  {
    key: 'neckline',
    title: 'Choose Your Neckline',
    subtitle: 'The neckline sets the whole tone of the kurti.',
    options: [
      { id: 'boat-neck-wide', name: 'Boat Neck (Wide)', image: 'Boat Neck 1.png', refId: 'CF-FN-01' },
      { id: 'deep-u-neck', name: 'Deep U Neck', image: 'Deep U.png', refId: 'CF-FN-02' },
      { id: 'flower-cutout-neck', name: 'Flower Cutout Neck', image: 'Flower Neck1.png', refId: 'CF-FN-03' },
      { id: 'scalloped-flower-neck', name: 'Scalloped Flower Neck', image: 'Flower Neck2.png', refId: 'CF-FN-04' },
      { id: 'scalloped-petal-neck', name: 'Scalloped Petal Neck', image: 'Flower Neck3.png', refId: 'CF-FN-05' },
      { id: 'keyhole-neck-teardrop', name: 'Keyhole Neck (Teardrop)', image: 'Key hole neck1.png', refId: 'CF-FN-06' },
      { id: 'keyhole-neck-round', name: 'Keyhole Neck (Round)', image: 'Key hole neck2.png', refId: 'CF-FN-07' },
      { id: 'keyhole-neck-petal-fringe', name: 'Keyhole Neck (Petal Fringe)', image: 'Key hole neck3.png', refId: 'CF-FN-08' },
      { id: 'keyhole-neck-leaf-cutout', name: 'Keyhole Neck (Leaf Cutout)', image: 'Key hole neck4.png', refId: 'CF-FN-09' },
      { id: 'keyhole-neck-scalloped-petal', name: 'Keyhole Neck (Scalloped Petal)', image: 'Key hole neck5.png', refId: 'CF-FN-10' },
      { id: 'keyhole-neck-petal-halo', name: 'Keyhole Neck (Petal Halo)', image: 'Key hole neck6.png', refId: 'CF-FN-11' },
      { id: 'keyhole-neck-heart', name: 'Keyhole Neck (Heart)', image: 'Key hole neck7.png', refId: 'CF-FN-12' },
      { id: 'round-neck', name: 'Round Neck', image: 'Normal Round Neck.png', refId: 'CF-FN-13' },
      { id: 'square-neck', name: 'Square Neck', image: 'Square Neck1.png', refId: 'CF-FN-14' },
      { id: 'star-neck', name: 'Star Neck', image: 'Star Neck1.png', refId: 'CF-FN-15' },
      { id: 'star-in-square-neck', name: 'Star-in-Square Neck', image: 'Star in Square.png', refId: 'CF-FN-16' },
      { id: 'deep-v-neck', name: 'Deep V-Neck', image: 'V neck 1.png', refId: 'CF-FN-17' },
      { id: 'v-neck', name: 'V-Neck', image: 'V neck.png', refId: 'CF-FN-18' },
      { id: 'wave-neck-deep-scallop', name: 'Wave Neck (Deep Scallop)', image: 'Wave Neck 2.png', refId: 'CF-FN-19' },
      { id: 'wave-neck-petal-scallop', name: 'Wave Neck (Petal Scallop)', image: 'Wave neck1.png', refId: 'CF-FN-20' },
      { id: 'floral-collar-neck', name: 'Floral Notch Collar Neck', image: 'Collar_Neck 1.png', refId: 'CF-FN-21' },
      { id: 'mandarin-collar-neck', name: 'Mandarin Collar Neck', image: 'Collar_Neck 2.png', refId: 'CF-FN-22' },
      { id: 'border-cape-yoke-neck', name: 'Border Cape Yoke Neck', image: 'Border_1.png', refId: 'CF-FN-23' },
      { id: 'border-embroidered-yoke-neck', name: 'Border Embroidered Yoke Neck', image: 'Border_2.png', refId: 'CF-FN-24' },
      { id: 'v-border-patch-neck', name: 'V-Neck with Border Patch', image: 'V_Border_Patch.png', refId: 'CF-FN-25' },
      { id: 'v-border-neck', name: 'V-Neck with Woven Border', image: 'V_Border.png', refId: 'CF-FN-26' },
      { id: 'pintuck-notch-detail', name: 'Pin-Tuck Pleat Detail with Notch', image: 'Patch_1.png', refId: 'CF-FN-27' },
      { id: 'crisscross-cutwork-detail', name: 'Criss-Cross Cutwork Detail', image: 'Patch_2.png', refId: 'CF-FN-28' },
      { id: 'petal-cutwork-halo-detail', name: 'Petal Cutwork Halo Detail', image: 'Patch_3.png', refId: 'CF-FN-29' },
      { id: 'triangle-cutwork-fringe-detail', name: 'Triangle Cutwork Fringe Detail', image: 'Patch_4.png', refId: 'CF-FN-30' },
      { id: 'scalloped-bead-trim-detail', name: 'Scalloped Bead Trim Detail', image: 'Patch_5.png', refId: 'CF-FN-31' },
      { id: 'lace-up-bead-placket-detail', name: 'Lace-Up Bead Placket Detail', image: 'Patch_6.png', refId: 'CF-FN-32' },
      { id: 'halter-sweetheart-detail', name: 'Halter Sweetheart Yoke Detail', image: 'Patch_7.png', refId: 'CF-FN-33' },
    ],
  },
  {
    key: 'sleeve',
    title: 'Choose Your Sleeve',
    subtitle: 'Pick a sleeve style to match your neckline.',
    options: [
      { id: 'petal-cuff-sleeve', name: 'Half Sleeve with Petal Cuff', image: 'Sleeve_1.png', refId: 'CF-SL-01' },
      { id: 'curved-slit-sleeve', name: 'Half Sleeve with Curved Slit', image: 'Sleeve_2.png', refId: 'CF-SL-02' },
      { id: 'lace-button-sleeve', name: '3/4th Sleeve with Lace & Button Placket', image: 'Sleeve_3.png', refId: 'CF-SL-03' },
    ],
  },
  {
    key: 'back',
    title: 'Choose Your Back Style',
    subtitle: 'A little detail at the back goes a long way.',
    options: [
      { id: 'back-knot-tie-up', name: 'Teardrop Back with Tassel Tie-Up', image: 'Back_knot.png', refId: 'CF-BK-01' },
      { id: 'back-knot-lace-up', name: 'Lace-Up Back with Tassel Tie', image: 'Back_knot1.png', refId: 'CF-BK-02' },
    ],
  },
  {
    key: 'silhouette',
    title: 'Choose Your Silhouette',
    subtitle: 'The overall shape and cut of your kurti.',
    options: [
      { id: 'front-side-slit', name: 'Front-Side Slit Angrakha Kurti', image: 'Front_Side_slit.png', refId: 'CF-SH-01' },
      { id: 'front-slit', name: 'Front Button-Placket Kurti with Slit', image: 'Front_slit.png', refId: 'CF-SH-02' },
      { id: 'both-side-tie-slit', name: 'Both-Side Tie-Up Slit Kurti', image: 'Both_Side_tie_slit.png', refId: 'CF-SH-03' },
      { id: 'side-tie-slit', name: 'Single-Side Tie-Up Slit Kurti', image: 'Side_tie_slit.png', refId: 'CF-SH-04' },
      { id: 'umbrella-cut', name: 'Umbrella Cut (Flared)', image: 'umbrella_cut.png', refId: 'CF-SH-05' },
      { id: 'straight-cut', name: 'Straight Cut', image: 'straight_cut.png', refId: 'CF-SH-06' },
      { id: '3-piece-straight-cut', name: '3-Piece Straight Cut', image: '3_piece_straight_cut.png', refId: 'CF-SH-07' },
    ],
  },
  {
    key: 'bottom',
    title: 'Choose Your Bottom Style',
    subtitle: 'Pick the pant style to pair with your kurti.',
    options: [
      { id: 'cropped-tapered-pant', name: 'Cropped Tapered Pant', image: 'Pant_1.png', refId: 'CF-PB-01' },
      { id: 'wide-leg-culotte-pant', name: 'Wide-Leg Culotte Pant', image: 'Pant_2.png', refId: 'CF-PB-02' },
      { id: 'draped-dhoti-pant', name: 'Draped Dhoti Pant with Lace Cuff', image: 'Pant_3.png', refId: 'CF-PB-03' },
    ],
  },
];

// ---------------------------------------------------------------------------
// Chudi customization steps
// A chudi set = kurta top + pant, so it reuses the kurti catalogue photos
// (pattern / neckline / back neck / sleeve / pant) under chudi wording.
// Order shown to the customer: fabric -> pattern -> neckline -> back neck -> sleeve -> pant.
// ---------------------------------------------------------------------------

function kurtiStepByKey(key: string): KurtiStep {
  const step = kurtiSteps.find((s) => s.key === key);
  if (!step) throw new Error(`Unknown kurti step: ${key}`);
  return step;
}

export const chudiSteps: KurtiStep[] = [
  { ...kurtiStepByKey('fabric'), subtitle: 'Pick the fabric that will bring your chudi set to life.' },
  { ...kurtiStepByKey('silhouette'), title: 'Choose Your Pattern', subtitle: 'The overall cut and shape of your chudi top.' },
  { ...kurtiStepByKey('neckline'), subtitle: 'The neckline sets the whole tone of your chudi.' },
  { ...kurtiStepByKey('back'), title: 'Choose Your Back Neck', subtitle: 'A little detail at the back goes a long way.' },
  { ...kurtiStepByKey('sleeve'), subtitle: 'Pick a sleeve style to match your neckline.' },
  { ...kurtiStepByKey('bottom'), title: 'Choose Your Pant', subtitle: 'Pick the pant style to pair with your chudi top.' },
];

// ---------------------------------------------------------------------------
// Measurement methods (shared by all flows)
// ---------------------------------------------------------------------------

export const measurementOptions: MeasurementOption[] = [
  {
    method: 'saved',
    title: 'Use Saved Measurements',
    description: 'Reuse a measurement profile from your account.',
    icon: 'bookmark',
  },
  {
    method: 'self',
    title: 'Self Measurement',
    description: 'Follow a guided, at-home measuring walkthrough.',
    icon: 'ruler',
  },
  {
    method: 'book',
    title: 'Book a Measurement Visit',
    description: 'Have an expert take your measurements at home.',
    icon: 'calendar',
  },
];

export function measurementOptionFor(method: MeasurementMethod | null): MeasurementOption | undefined {
  if (!method) return undefined;
  return measurementOptions.find((opt) => opt.method === method);
}

// ---------------------------------------------------------------------------
// AI preview generation — builds a set of reference images (fabric swatch,
// work-type / neckline / sleeve / etc. catalogue photos) plus a merge
// prompt describing how they should be combined, and sends them to Gemini
// ("Nano Banana", gemini-2.5-flash-image) via `generateMergedGarmentImage`
// to compose finished garment photos on a mannequin — one each for FRONT,
// BACK, and SIDE angles, so the review screen can offer a proper multi-view
// look instead of a single flat shot. Falls back to a catalogue photo per
// angle if generation fails (no API key, rate limit, network error, etc.),
// so the review screen never shows a dead end.
// ---------------------------------------------------------------------------

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export type GarmentAngle = 'front' | 'back' | 'side';

export const GARMENT_ANGLES: GarmentAngle[] = ['front', 'back', 'side'];

export interface AngleResult {
  angle: GarmentAngle;
  image: string;
  /** true if this came from the AI generation; false if we fell back to a catalogue photo. */
  isAiGenerated: boolean;
  /** present only when isAiGenerated is false, explaining why. */
  error?: string;
}

/** Multi-view AI preview result — one entry per angle, in front/back/side order. */
export interface PreviewResult {
  views: AngleResult[];
}

function describeError(err: unknown): string {
  if (err instanceof Error) return err.message;
  return 'AI generation failed.';
}

// Quality bar shared by every generated angle — pushes the model toward a
// premium boutique catalogue look rather than a flat, generic render.
const QUALITY_BAR = [
  'Style it as the single most attractive, premium boutique catalogue shot possible:',
  'flattering fit on the mannequin, crisp fabric texture and natural sheen, elegant drape,',
  'soft directional studio lighting with gentle shadow for depth, rich true-to-reference colour,',
  'hyper-realistic photographic quality, no visible face, head, or hands, no text, logo, or watermark.',
].join(' ');

const ANGLE_INSTRUCTIONS: Record<GarmentAngle, string> = {
  front: [
    'Camera angle: FRONT VIEW. The mannequin\'s chest and front torso face the camera head-on,',
    'as if the camera were directly in front of a person walking toward it.',
    'The front neckline opening, front placket, and all front detailing/embellishment must be clearly visible.',
    'Do NOT show the back of the garment: no shoulder blades, no nape of the neck, no back seam,',
    'zipper, hook, or slit should be visible in this shot.',
  ].join(' '),
  back: [
    'Camera angle: BACK VIEW. The mannequin is rotated a full 180 degrees from the front view so the',
    'camera sees only the rear of the garment — shoulder blades and the back of the neck facing the camera.',
    'The back neckline/closure and any back-specific detailing or embellishment must be clearly visible.',
    'Do NOT show the front neckline, front placket, or any front-facing detailing in this shot.',
  ].join(' '),
  side: [
    'Camera angle: SIDE PROFILE VIEW. The mannequin is rotated 90 degrees from the front view — this is',
    'neither the front nor the back. The camera sees the mannequin\'s shoulder, arm, and torso strictly in',
    'profile, with one shoulder nearest the camera and the body facing left or right across the frame.',
    'Show the profile silhouette, side seam, drape, and hemline flow. Do NOT show the front neckline',
    'straight-on and do NOT show the back straight-on — this must read as a genuine 90-degree side profile.',
  ].join(' '),
};

/**
 * Reference photos in the catalogue (e.g. a "Criss-Cross Back" style photo)
 * are themselves shot from whichever angle best shows that feature — often
 * the back. Gemini weighs what it SEES in the reference images more heavily
 * than the text instruction, so without this caveat a back-style reference
 * photo can pull every generated angle toward a back-facing pose, even the
 * one explicitly requested as "front". This line has to be repeated on
 * every call (not just assumed once) since it directly counteracts what the
 * reference images visually suggest.
 */
const REFERENCE_ANGLE_DISCLAIMER =
  'The reference photos may themselves be photographed from any angle (front, back, or a close-up detail shot) — treat them ONLY as ground truth for pattern, colour, fabric, and design detail, never for camera pose or body orientation. The camera pose for THIS image is determined solely by the camera angle instruction below, regardless of which angle any reference photo was shot from.';

/**
 * Runs `generateMergedGarmentImage` once per angle (front, back, side),
 * sequentially. The FRONT angle is generated first from the raw catalogue
 * references; once it succeeds, that generated image is fed back in as an
 * extra "ground truth" reference for the BACK and SIDE calls, with an
 * explicit instruction to reproduce its exact colour and pattern rather
 * than reinterpreting the catalogue swatches fresh each time. Without this
 * anchor, each angle is an independent generation and can drift in colour
 * or embellishment placement — the anchor is what keeps all three views
 * looking like the same garment.
 *
 * If a call fails with a quota-exhausted 429, we stop calling the API for
 * the remaining angles immediately (rather than retrying/burning time on
 * calls that are guaranteed to also fail) and fill them from the catalogue
 * fallback instead.
 */
async function generateAngleViews(
  references: ReferenceImage[],
  basePrompt: string,
  fallbackImage: string,
  onAngleComplete?: (result: AngleResult, index: number, total: number) => void,
): Promise<AngleResult[]> {
  const results: AngleResult[] = [];
  let anchorImage: string | null = null;
  let quotaExhausted = false;

  for (let i = 0; i < GARMENT_ANGLES.length; i++) {
    const angle = GARMENT_ANGLES[i];

    if (quotaExhausted) {
      const result: AngleResult = {
        angle,
        image: fallbackImage,
        isAiGenerated: false,
        error: 'Skipped — Gemini image quota is exhausted for this project (see the first angle for details).',
      };
      results.push(result);
      onAngleComplete?.(result, i, GARMENT_ANGLES.length);
      continue;
    }

    const callReferences: ReferenceImage[] = anchorImage
      ? [
          {
            url: anchorImage,
            label:
              'EXACT finished garment already generated, shown from the FRONT VIEW (ground truth) — reproduce this precise colour, fabric, and embellishment pattern exactly. This reference is a FRONT pose; rotate the camera to the angle instructed below rather than copying this pose directly.',
          },
          ...references,
        ]
      : references;

    const anchorInstruction = anchorImage
      ? 'Use the "EXACT finished garment already generated" reference image as ground truth for colour and pattern only — it was photographed from the FRONT, so for any other angle you must still rotate the camera as instructed below; do not simply reuse its front-facing pose. '
      : '';

    const prompt = [
      REFERENCE_ANGLE_DISCLAIMER,
      anchorInstruction + basePrompt,
      ANGLE_INSTRUCTIONS[angle],
      QUALITY_BAR,
    ].join(' ');

    let result: AngleResult;
    try {
      const image = await generateMergedGarmentImage(callReferences, prompt);
      result = { angle, image, isAiGenerated: true };
      if (!anchorImage) anchorImage = image; // lock the front view as the anchor for back/side
    } catch (err) {
      result = { angle, image: fallbackImage, isAiGenerated: false, error: describeError(err) };
      if (err instanceof GeminiRateLimitError && err.isQuotaExhausted) quotaExhausted = true;
    }

    results.push(result);
    onAngleComplete?.(result, i, GARMENT_ANGLES.length);
    // Small gap between calls so we don't slam the API three times in a row.
    await delay(400);
  }

  return results;
}

export async function generateBlousePreview(
  workType: BlouseWorkType,
  fabric: FabricOption,
  _measurement: MeasurementMethod | null,
  onAngleComplete?: (result: AngleResult, index: number, total: number) => void,
): Promise<PreviewResult> {
  const fallbackImage = resolveCatalogImage(workType.images[0]);

  const references: ReferenceImage[] = [
    ...workType.images.map((img, i) => ({
      url: resolveCatalogImage(img),
      label: `${workType.name} embellishment reference (${i + 1} of ${workType.images.length})`,
    })),
    {
      url: resolveCatalogImage(fabric.image),
      label: `${fabric.name} fabric swatch${fabric.description ? ` — ${fabric.description}` : ''}`,
    },
  ];

  const basePrompt = [
    'Create ONE professional e-commerce catalogue photograph of a finished saree blouse,',
    'displayed on a plain dress-form mannequin, on a clean neutral studio background, sharp detail.',
    `Reproduce the embellishment shown in the ${workType.name} reference photos EXACTLY as shown —`,
    'same motif, density, and placement, not a looser or simplified interpretation — rendered onto the',
    `${fabric.name} fabric shown in the swatch reference, so it looks authentically stitched into that`,
    'fabric as one cohesive finished garment. This is a precise visual reproduction for a customer to',
    'approve before stitching, not a loose artistic impression — the embellishment pattern must be',
    'immediately recognisable as the exact one selected. Not a collage of the references.',
    'Indian saree blouses are traditionally fitted with the embellishment carried through to the back',
    'and a back neckline/closure (hook, dori tie-up, or zip) — render that consistently across views.',
  ].join(' ');

  const views = await generateAngleViews(references, basePrompt, fallbackImage, onAngleComplete);
  return { views };
}

export async function generateKurtiPreview(
  selections: Record<string, CustomOption>,
  _measurement: MeasurementMethod | null,
  onAngleComplete?: (result: AngleResult, index: number, total: number) => void,
): Promise<PreviewResult> {
  const fallbackImage = resolveCatalogImage(
    selections['silhouette']?.image ?? selections['fabric']?.image ?? 'custom_kuthi.png',
  );

  const chosenSteps = kurtiSteps.filter((step) => selections[step.key]);

  const references: ReferenceImage[] = chosenSteps.map((step) => {
    const option = selections[step.key];
    return {
      url: resolveCatalogImage(option.image),
      label: `${step.title.replace(/^Choose Your /i, '')}: ${option.name}`,
    };
  });

  const describedChoices = chosenSteps
    .map((step) => `${step.title.replace(/^Choose Your /i, '')}: ${selections[step.key].name}`)
    .join('; ');

  const backChoice = selections['back']?.name;

  const basePrompt = [
    'Create ONE professional e-commerce catalogue photograph of a complete kurti outfit,',
    'displayed on a plain dress-form mannequin, on a clean neutral studio background, sharp detail.',
    `Reproduce each selected element EXACTLY as shown in its reference photo — same pattern, shape,`,
    `and placement, not a loosely inspired version — combined into one cohesive, well-fitted outfit: ${describedChoices}.`,
    'Blend the fabric, neckline (including any neckline detailing), sleeve, back detail, silhouette, and bottom-wear',
    'seamlessly into one finished garment — not a collage of the separate references. This is a precise',
    'visual reproduction for a customer to approve before stitching, so every selected design detail must',
    'be immediately recognisable as the exact one chosen, not a generic approximation.',
    backChoice
      ? `The back of the kurti must clearly and unmistakably show the selected "${backChoice}" back-style design.`
      : '',
  ]
    .filter(Boolean)
    .join(' ');

  const views = await generateAngleViews(references, basePrompt, fallbackImage, onAngleComplete);
  return { views };
}

/** The catalogue chudi a customer already picked (its own material) — used instead of the "Choose Your Fabric" step. */
export interface ChudiBaseMaterial {
  name: string;
  /** catalogue photo filenames of that chudi (model photo, boxed material ...) */
  images: string[];
}

export async function generateChudiPreview(
  selections: Record<string, CustomOption>,
  _measurement: MeasurementMethod | null,
  onAngleComplete?: (result: AngleResult, index: number, total: number) => void,
  baseMaterial?: ChudiBaseMaterial | null,
): Promise<PreviewResult> {
  const fallbackImage = resolveCatalogImage(
    selections['silhouette']?.image ?? selections['fabric']?.image ?? baseMaterial?.images[0] ?? 'custom_kuthi.png',
  );

  const chosenSteps = chudiSteps.filter((step) => selections[step.key]);

  const baseReferences: ReferenceImage[] = (baseMaterial?.images ?? []).filter(Boolean).map((img, i) => ({
    url: resolveCatalogImage(img),
    label: `Chosen chudi material "${baseMaterial!.name}" (${i + 1}) — use this exact fabric colour, print and texture for the whole set`,
  }));

  const references: ReferenceImage[] = [...baseReferences, ...chosenSteps.map((step) => {
    const option = selections[step.key];
    return {
      url: resolveCatalogImage(option.image),
      label: `${step.title.replace(/^Choose Your /i, '')}: ${option.name}`,
    };
  })];

  const describedChoices = [
    baseMaterial ? `Fabric: ${baseMaterial.name} (the exact material shown in the chosen-material reference photos)` : '',
    ...chosenSteps.map((step) => `${step.title.replace(/^Choose Your /i, '')}: ${selections[step.key].name}`),
  ]
    .filter(Boolean)
    .join('; ');

  const backChoice = selections['back']?.name;

  const basePrompt = [
    'Create ONE professional e-commerce catalogue photograph of a complete chudi (salwar) set —',
    'a kurta top together with its matching pant — displayed on a plain full-length dress-form mannequin,',
    'on a clean neutral studio background, sharp detail. Show the whole set from the neckline down to the pant hem.',
    `Reproduce each selected element EXACTLY as shown in its reference photo — same pattern, shape,`,
    `and placement, not a loosely inspired version — combined into one cohesive, well-fitted outfit: ${describedChoices}.`,
    'Blend the fabric, pattern (top cut), neckline (including any neckline detailing), sleeve, back neck detail,',
    'and pant seamlessly into one finished chudi set made from the chosen fabric — not a collage of the separate',
    'references. This is a precise visual reproduction for a customer to approve before stitching, so every',
    'selected design detail must be immediately recognisable as the exact one chosen, not a generic approximation.',
    backChoice
      ? `The back of the chudi top must clearly and unmistakably show the selected "${backChoice}" back neck design.`
      : '',
  ]
    .filter(Boolean)
    .join(' ');

  const views = await generateAngleViews(references, basePrompt, fallbackImage, onAngleComplete);
  return { views };
}

/** Starting prices for made-to-order designs (₹). Adjust to your real pricing. */
export const CUSTOM_BASE_PRICE = { Blouse: 1499, Kurti: 1299, Chudi: 1599 } as const;

const CUSTOM_GRADIENT = {
  Blouse: 'from-amber-200 to-rose-300',
  Kurti: 'from-violet-200 to-pink-300',
  Chudi: 'from-gold-light to-royal-light',
} as const;

/** Turns a finished customization into a normal `Design` so it can go through the cart / order flow. */
export function buildCustomDesign(
  category: 'Blouse' | 'Kurti' | 'Chudi',
  name: string,
  details: { label: string; value: string; image?: string; materialId?: string }[],
  views: AngleResult[],
): Design {
  return {
    id: `custom-${category.toLowerCase()}-${Date.now()}`,
    name,
    category,
    price: CUSTOM_BASE_PRICE[category],
    tags: ['Custom'],
    gradient: CUSTOM_GRADIENT[category],
    isCustom: true,
    customImageUri: views[0]?.image,
    customDetails: details,
    materialId: details.find((d) => d.materialId)?.materialId,
    customImages: views.map((v) => v.image).filter(Boolean),
  };
}