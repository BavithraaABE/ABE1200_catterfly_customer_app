// LOCATION: src/data/measurementFields.ts   (REPLACE the existing file)
import type { GarmentType } from '../types';
import type { ImageSourcePropType } from 'react-native';
import { VIDEOS } from '../lib/imageMap';
import { resolveCatalogImage } from '../lib/catalogImages';

// Bundled-asset lookups. Missing files (the web project referenced some clips /
// thumbnails that were never committed) resolve to undefined and the UI falls back.
const videoAsset = (name: string): number | undefined => VIDEOS[name];
const imageAsset = (name: string): ImageSourcePropType | undefined => resolveCatalogImage(name);

export type { GarmentType };

export interface GarmentFieldDef {
  /** Unique key within this garment's field list (used as the values{} key). */
  key: string;
  /** Point number, matching the numbered callout on the reference guide image. */
  point: number;
  label: string;
  hint: string;
  shortLabel: string;
  unit: string;
  /** Which view of the reference photo this point is called out on. */
  side: 'front' | 'back';
  /** Optional ~9-10s how-to-measure clip for this point. Falls back to the
   *  SVG body diagram (GarmentBodyDiagram) when not set. */
  video?: number;
}

export interface GarmentInfo {
  type: GarmentType;
  title: string;
  subtitle: string;
  /** Path to the full reference guide image (Catterfly measurement chart). */
  guideImage?: ImageSourcePropType;
  /** Front-view thumbnail — used on the garment-picker card, guide card, and for front-side points. */
  thumbnail?: ImageSourcePropType;
  /** Back-view thumbnail — used as the step illustration for back-side points. */
  thumbnailBack?: ImageSourcePropType;
}

// ---------------------------------------------------------------------------
// BLOUSE (LADIES) — 12 measurement points, matching the Catterfly blouse
// measurement guide reference chart.
// ---------------------------------------------------------------------------
export const blouseFields: GarmentFieldDef[] = [
  {
    key: 'bust', point: 1, label: 'Bust (in)', shortLabel: 'Bust', unit: 'in',
    hint: 'Measure around the fullest part of your bust.', side: 'front',
    video: videoAsset('bust_front.mp4'),
  },
  {
    key: 'underbust', point: 2, label: 'Underbust (in)', shortLabel: 'Underbust', unit: 'in',
    hint: 'Measure just below the bust, around the rib cage.', side: 'front',
    video: videoAsset('underbust_front.mp4'),
  },
  {
    key: 'waist', point: 3, label: 'Waist / Blouse Length (in)', shortLabel: 'Waist', unit: 'in',
    hint: 'Measure around your natural waistline, where the blouse will end.', side: 'front',
    video: videoAsset('waist_front.mp4'),
  },
  {
    key: 'frontNeckDepth', point: 4, label: 'Front Neck Depth (in)', shortLabel: 'Front Neck', unit: 'in',
    hint: 'Measure from the highest point of the shoulder (near neck) down to the desired depth.', side: 'front',
    video: videoAsset('front_neck_depth_front.mp4'),
  },
  {
    key: 'shoulderLength', point: 5, label: 'Shoulder Length (in)', shortLabel: 'Shoulder', unit: 'in',
    hint: 'Measure from the base of your neck to the end of your shoulder.', side: 'front',
    video: videoAsset('shoulder_length_front.mp4'),
  },
  {
    key: 'sleeveLength', point: 6, label: 'Sleeve Length (in)', shortLabel: 'Sleeve', unit: 'in',
    hint: 'Measure from the top of your shoulder down to the desired sleeve length.', side: 'front',
    video: videoAsset('sleeve_length_front.mp4'),
  },
  {
    key: 'backShoulderWidth', point: 7, label: 'Back Shoulder Width (in)', shortLabel: 'Back Shoulder', unit: 'in',
    hint: 'Measure from the edge of one shoulder to the edge of the other, across the back.', side: 'back',
    video: videoAsset('back_shoulder_width_back.mp4'),
  },
  {
    key: 'backNeckDepth', point: 8, label: 'Back Neck Depth (in)', shortLabel: 'Back Neck', unit: 'in',
    hint: 'Measure from the base of the neck down to the desired depth.', side: 'back',
    video: videoAsset('back_neck_depth_back.mp4'),
  },
  {
    key: 'blouseBand', point: 9, label: 'Blouse Band / Back Length (in)', shortLabel: 'Back Length', unit: 'in',
    hint: 'Measure around the body just below the shoulder blades, where the blouse band will sit.', side: 'back',
    video: videoAsset('blouse_band_back.mp4'),
  },
  {
    key: 'upperArm', point: 10, label: 'Upper Arm / Bicep (in)', shortLabel: 'Upper Arm', unit: 'in',
    hint: 'Measure around the fullest part of your upper arm.', side: 'back',
    video: videoAsset('upper_arm_back.mp4'),
  },
  {
    key: 'armhole', point: 11, label: 'Armhole (in)', shortLabel: 'Armhole', unit: 'in',
    hint: 'Measure around the armhole (underarm) where the sleeve will be attached.', side: 'back',
    video: videoAsset('armhole_back.mp4'),
  },
  {
    key: 'sleeveOpening', point: 12, label: 'Sleeve Opening (in)', shortLabel: 'Sleeve Opening', unit: 'in',
    hint: 'Measure around your arm at the point where the sleeve will end.', side: 'back',
    video: videoAsset('sleeve_opening_back.mp4'),
  },
];

// ---------------------------------------------------------------------------
// PANT (LADIES) — 12 measurement points.
// ---------------------------------------------------------------------------
export const pantFields: GarmentFieldDef[] = [
  { key: 'waist', point: 1, label: 'Waist (in)', shortLabel: 'Waist', unit: 'in', hint: 'Measure around your natural waistline, where the pant will sit.' , side: 'front' },
  { key: 'hip', point: 2, label: 'Hip (in)', shortLabel: 'Hip', unit: 'in', hint: 'Measure around the fullest part of your hips.' , side: 'front' },
  { key: 'thigh', point: 3, label: 'Thigh (in)', shortLabel: 'Thigh', unit: 'in', hint: 'Measure around the fullest part of your thigh.' , side: 'front' },
  { key: 'knee', point: 4, label: 'Knee (in)', shortLabel: 'Knee', unit: 'in', hint: 'Measure around your knee.' , side: 'front' },
  { key: 'ankleOpening', point: 5, label: 'Ankle Opening (in)', shortLabel: 'Ankle', unit: 'in', hint: 'Measure around the ankle, where you want the pant to end.' , side: 'front' },
  { key: 'outseamLength', point: 6, label: 'Outseam Length (in)', shortLabel: 'Outseam', unit: 'in', hint: 'Measure from the top of the waist down to the desired length at the ankle.' , side: 'front' },
  { key: 'backWaistWidth', point: 7, label: 'Back Waist Width (in)', shortLabel: 'Back Waist', unit: 'in', hint: 'Measure from one side of the waist to the other, across the back.' , side: 'back' },
  { key: 'seat', point: 8, label: 'Seat / Bottom (in)', shortLabel: 'Seat', unit: 'in', hint: 'Measure around the fullest part of your seat.' , side: 'back' },
  { key: 'frontRise', point: 9, label: 'Front Rise (in)', shortLabel: 'Front Rise', unit: 'in', hint: 'Measure from the top of the waist down to the crotch seam, at the front.' , side: 'back' },
  { key: 'backRise', point: 10, label: 'Back Rise (in)', shortLabel: 'Back Rise', unit: 'in', hint: 'Measure from the top of the waist down to the crotch seam, at the back.' , side: 'back' },
  { key: 'inseamLength', point: 11, label: 'Inseam Length (in)', shortLabel: 'Inseam', unit: 'in', hint: 'Measure from the crotch seam down to the desired length at the ankle.' , side: 'back' },
  { key: 'hemWidth', point: 12, label: 'Hem Width (in)', shortLabel: 'Hem Width', unit: 'in', hint: 'Measure the width of the bottom opening (one side) of the pant.' , side: 'back' },
];

// ---------------------------------------------------------------------------
// CHUDI (LADIES) — 11 measurement points.
// ---------------------------------------------------------------------------
export const chudiFields: GarmentFieldDef[] = [
  { key: 'bust', point: 1, label: 'Bust (in)', shortLabel: 'Bust', unit: 'in', hint: 'Measure around the fullest part of your bust.' , side: 'front' },
  { key: 'upperWaist', point: 2, label: 'Upper Waist / Below Bust (in)', shortLabel: 'Upper Waist', unit: 'in', hint: 'Measure around the body just below the bust.' , side: 'front' },
  { key: 'waist', point: 3, label: 'Waist (in)', shortLabel: 'Waist', unit: 'in', hint: 'Measure around your natural waistline.' , side: 'front' },
  { key: 'hip', point: 4, label: 'Hip / Bottom (in)', shortLabel: 'Hip', unit: 'in', hint: 'Measure around the fullest part of your hips.' , side: 'front' },
  { key: 'chudiLengthFront', point: 5, label: 'Chudi Length — Front (in)', shortLabel: 'Length (Front)', unit: 'in', hint: 'Measure from the highest point of shoulder (at neck) down to the desired length.' , side: 'front' },
  { key: 'sleeveLength', point: 6, label: 'Sleeve Length (in)', shortLabel: 'Sleeve', unit: 'in', hint: 'Measure from the top of the shoulder down to your wrist bone.' , side: 'front' },
  { key: 'shoulderWidth', point: 7, label: 'Shoulder Width (in)', shortLabel: 'Shoulder', unit: 'in', hint: 'Measure from the edge of one shoulder to the edge of the other.' , side: 'back' },
  { key: 'armhole', point: 8, label: 'Armhole (in)', shortLabel: 'Armhole', unit: 'in', hint: 'Measure around the armhole (underarm) where the sleeve will be attached.' , side: 'back' },
  { key: 'upperArm', point: 9, label: 'Upper Arm / Bicep (in)', shortLabel: 'Upper Arm', unit: 'in', hint: 'Measure around the fullest part of your upper arm.' , side: 'back' },
  { key: 'chudiLengthBack', point: 10, label: 'Chudi Length — Back (in)', shortLabel: 'Length (Back)', unit: 'in', hint: 'Measure from the highest point of shoulder (at neck) down to the desired length.' , side: 'back' },
  { key: 'bottomOpening', point: 11, label: 'Bottom Opening (in)', shortLabel: 'Bottom Opening', unit: 'in', hint: 'Measure around the bottom opening (ghera) of the chudi.' , side: 'back' },
];

// ---------------------------------------------------------------------------
// TOP (LADIES) — 11 measurement points (kurti / top / shirt style upper garment).
// ---------------------------------------------------------------------------
export const topFields: GarmentFieldDef[] = [
  { key: 'bust', point: 1, label: 'Bust (in)', shortLabel: 'Bust', unit: 'in', hint: 'Measure around the fullest part of your bust.', side: 'front' },
  { key: 'waist', point: 2, label: 'Waist (in)', shortLabel: 'Waist', unit: 'in', hint: 'Measure around your natural waistline.', side: 'front' },
  { key: 'hip', point: 3, label: 'Hip (in)', shortLabel: 'Hip', unit: 'in', hint: 'Measure around the fullest part of your hips.', side: 'front' },
  { key: 'topLengthFront', point: 4, label: 'Top Length — Front (in)', shortLabel: 'Length (Front)', unit: 'in', hint: 'Measure from the highest point of the shoulder (at the neck) down to the desired length.', side: 'front' },
  { key: 'frontNeckDepth', point: 5, label: 'Front Neck Depth (in)', shortLabel: 'Front Neck', unit: 'in', hint: 'Measure from the highest point of the shoulder (near the neck) down to the desired depth.', side: 'front' },
  { key: 'sleeveLength', point: 6, label: 'Sleeve Length (in)', shortLabel: 'Sleeve', unit: 'in', hint: 'Measure from the top of the shoulder down to the desired sleeve length.', side: 'front' },
  { key: 'shoulderWidth', point: 7, label: 'Shoulder Width (in)', shortLabel: 'Shoulder', unit: 'in', hint: 'Measure from the edge of one shoulder to the edge of the other, across the back.', side: 'back' },
  { key: 'armhole', point: 8, label: 'Armhole (in)', shortLabel: 'Armhole', unit: 'in', hint: 'Measure around the armhole (underarm) where the sleeve will be attached.', side: 'back' },
  { key: 'upperArm', point: 9, label: 'Upper Arm / Bicep (in)', shortLabel: 'Upper Arm', unit: 'in', hint: 'Measure around the fullest part of your upper arm.', side: 'back' },
  { key: 'backNeckDepth', point: 10, label: 'Back Neck Depth (in)', shortLabel: 'Back Neck', unit: 'in', hint: 'Measure from the base of the neck down to the desired depth.', side: 'back' },
  { key: 'sleeveOpening', point: 11, label: 'Sleeve Opening (in)', shortLabel: 'Sleeve Opening', unit: 'in', hint: 'Measure around your arm at the point where the sleeve will end.', side: 'back' },
];

export const fieldsByGarment: Record<GarmentType, GarmentFieldDef[]> = {
  top: topFields,
  chudi: chudiFields,
  blouse: blouseFields,
  pant: pantFields,
};

/** Order the categories are shown everywhere (profile, pickers, saved list): Top, Chudi / Salwar, Blouse, Bottom Wear. */
export const GARMENT_ORDER: GarmentType[] = ['top', 'chudi', 'blouse', 'pant'];

export const garmentInfo: Record<GarmentType, GarmentInfo> = {
  top: {
    type: 'top',
    title: 'Top',
    subtitle: '11-point guide · bust, waist, length, sleeve & more',
    guideImage: imageAsset('guide_top_full.jpg'),
    thumbnail: imageAsset('thumb_top_front.jpg'),
    thumbnailBack: imageAsset('thumb_top_back.jpg'),
  },
  blouse: {
    type: 'blouse',
    title: 'Blouse',
    subtitle: '12-point guide · bust, neck, sleeve & more',
    guideImage: imageAsset('guide_blouse_full.jpg'),
    thumbnail: imageAsset('thumb_blouse_front.jpg'),
    thumbnailBack: imageAsset('thumb_blouse_back.jpg'),
  },
  pant: {
    type: 'pant',
    title: 'Bottom Wear',
    subtitle: '12-point guide · waist, hip, rise & length',
    guideImage: imageAsset('guide_pant_full.jpg'),
    thumbnail: imageAsset('thumb_pant_front.jpg'),
    thumbnailBack: imageAsset('thumb_pant_back.jpg'),
  },
  chudi: {
    type: 'chudi',
    title: 'Chudi / Salwar',
    subtitle: '11-point guide · bust, waist, length & more',
    guideImage: imageAsset('guide_chudi_full.jpg'),
    thumbnail: imageAsset('thumb_chudi_front.jpg'),
    thumbnailBack: imageAsset('thumb_chudi_back.jpg'),
  },
};

// ---------------------------------------------------------------------------
// Legacy generic field list — kept only so measurements saved before garment
// types existed (e.g. the seeded sample profile) still render correctly.
// ---------------------------------------------------------------------------
export const legacyFields: GarmentFieldDef[] = [
  { key: 'neck', point: 1, label: 'Neck (in)', shortLabel: 'Neck', unit: 'in', hint: 'Wrap the tape around the base of your neck, where a collar would sit.' , side: 'front' },
  { key: 'shoulder', point: 2, label: 'Shoulder (in)', shortLabel: 'Shoulder', unit: 'in', hint: 'Measure straight across your back from one shoulder tip to the other.' , side: 'front' },
  { key: 'bust', point: 3, label: 'Bust (in)', shortLabel: 'Bust', unit: 'in', hint: 'Wrap the tape around the fullest part of your bust, keeping it level across your back.' , side: 'front' },
  { key: 'armhole', point: 4, label: 'Armhole (in)', shortLabel: 'Armhole', unit: 'in', hint: 'Measure around your armpit, from the shoulder seam under the arm and back up.' , side: 'front' },
  { key: 'waist', point: 5, label: 'Waist (in)', shortLabel: 'Waist', unit: 'in', hint: 'Measure around your natural waistline, just above your belly button.' , side: 'front' },
  { key: 'hip', point: 6, label: 'Hip (in)', shortLabel: 'Hip', unit: 'in', hint: 'Measure around the fullest part of your hips, about 8" below your waist.' , side: 'front' },
  { key: 'sleeveLength', point: 7, label: 'Sleeve Length (in)', shortLabel: 'Sleeve', unit: 'in', hint: 'Measure from the shoulder tip down to your desired sleeve end.' , side: 'back' },
  { key: 'length', point: 8, label: 'Length (in)', shortLabel: 'Length', unit: 'in', hint: 'Measure from the shoulder point straight down to where you want the garment to end.' , side: 'back' },
];

// Standard reference size chart (women's Indian ethnic-wear sizing, inches).
// Shown to help customers cross-check a self-measured number against a
// typical size band before they save it.
export interface SizeChartRow {
  size: string;
  bust: string;
  waist: string;
  hip: string;
}

export const standardSizeChart: SizeChartRow[] = [
  { size: 'XS', bust: '32', waist: '26', hip: '35' },
  { size: 'S', bust: '34', waist: '28', hip: '37' },
  { size: 'M', bust: '36', waist: '30', hip: '39' },
  { size: 'L', bust: '38', waist: '32', hip: '41' },
  { size: 'XL', bust: '40', waist: '34', hip: '43' },
  { size: 'XXL', bust: '42', waist: '36', hip: '45' },
  { size: '3XL', bust: '44', waist: '38', hip: '47' },
];