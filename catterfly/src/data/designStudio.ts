// LOCATION: src/data/designStudio.ts   (REPLACE the existing file)
// "Upload your own design" support for the customisation steps (Pattern / Neckline / Sleeve / Pant).
// The catalogue designs themselves stay in data/customize.ts (same images + Design IDs) — nothing is duplicated here.
export type StudioCategoryKey = 'neck' | 'sleeve' | 'top' | 'bottom';

export interface StudioCategory {
  key: StudioCategoryKey;
  title: string;
  /** singular name used in messages ("neck design") */
  short: string;
  /** hint shown above the upload tile */
  uploadHint: string;
}

export const STUDIO_CATEGORIES: StudioCategory[] = [
  { key: 'neck', title: 'Neck Designs', short: 'Neck design', uploadHint: 'Upload a clear photo of the neckline you like (front view works best).' },
  { key: 'sleeve', title: 'Sleeve Designs', short: 'Sleeve design', uploadHint: 'Upload a photo that shows the sleeve length, cuff and edge detail.' },
  { key: 'top', title: 'Top / Kurti Designs', short: 'Top / kurti design', uploadHint: 'Upload a full-length photo so the cut, length and slit are visible.' },
  { key: 'bottom', title: 'Pant / Bottom Designs', short: 'Pant / bottom design', uploadHint: 'Upload a photo of the pant or bottom you want (include the hem / cuff).' },
];

export const studioCategory = (key: StudioCategoryKey): StudioCategory => STUDIO_CATEGORIES.find((c) => c.key === key)!;

/** Customisation step key (data/customize.ts) -> the upload category it belongs to. The back-neck step has no upload option. */
export const STEP_TO_STUDIO: Record<string, StudioCategoryKey | undefined> = {
  silhouette: 'top',
  neckline: 'neck',
  sleeve: 'sleeve',
  bottom: 'bottom',
};

export const MAX_REFERENCES_PER_CATEGORY = 4;

/** Shown wherever customers upload their own design — keep wording in one place. */
export const REFERENCE_DISCLAIMER =
  'Uploaded images are design references only. Final execution depends on fabric suitability, stitching feasibility and any additional charges.';
export const REVIEW_NOTICE = 'CATTERFLY will review your uploaded designs before final confirmation.';

/** id prefix of the placeholder option a step stores when the customer chose "Upload your own". */
export const UPLOAD_OPTION_PREFIX = 'upload-';