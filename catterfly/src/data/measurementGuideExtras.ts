// LOCATION: src/data/measurementGuideExtras.ts   (REPLACE the existing file)
import type { GarmentType } from '../types';

/**
 * Purely visual/supplementary content for the redesigned Measurement Guide.
 * This file is additive — it does NOT replace `measurementFields.ts`.
 * It maps each existing point number (field.point) + side to an (x, y)
 * position on a stylised body diagram, so the diagram can be generated
 * from data instead of shipping a compressed reference photo.
 */

export type Side = 'front' | 'back';

export interface DiagramPoint {
  /** Matches field.point from measurementFields.ts */
  point: number;
  side: Side;
  x: number;
  y: number;
}

/** viewBox used by GarmentBodyDiagram for each garment */
export const diagramViewBox: Record<GarmentType, { w: number; h: number }> = {
  top: { w: 200, h: 270 },
  blouse: { w: 200, h: 260 },
  pant: { w: 200, h: 340 },
  chudi: { w: 200, h: 400 },
};

export const diagramPoints: Record<GarmentType, DiagramPoint[]> = {
  top: [
    { point: 1, side: 'front', x: 72, y: 98 }, // Bust
    { point: 2, side: 'front', x: 85, y: 148 }, // Waist
    { point: 3, side: 'front', x: 58, y: 198 }, // Hip
    { point: 4, side: 'front', x: 100, y: 240 }, // Top length (front)
    { point: 5, side: 'front', x: 100, y: 56 }, // Front neck depth
    { point: 6, side: 'front', x: 151, y: 92 }, // Sleeve length
    { point: 7, side: 'back', x: 100, y: 50 }, // Shoulder width
    { point: 8, side: 'back', x: 130, y: 90 }, // Armhole
    { point: 9, side: 'back', x: 155, y: 74 }, // Upper arm / bicep
    { point: 10, side: 'back', x: 100, y: 74 }, // Back neck depth
    { point: 11, side: 'back', x: 146, y: 120 }, // Sleeve opening
  ],
  blouse: [
    { point: 1, side: 'front', x: 72, y: 90 }, // Bust
    { point: 2, side: 'front', x: 76, y: 112 }, // Underbust
    { point: 3, side: 'front', x: 82, y: 136 }, // Waist / blouse length
    { point: 4, side: 'front', x: 100, y: 52 }, // Front neck depth
    { point: 5, side: 'front', x: 122, y: 50 }, // Shoulder length
    { point: 6, side: 'front', x: 151, y: 100 }, // Sleeve length
    { point: 7, side: 'back', x: 68, y: 50 }, // Back shoulder width
    { point: 8, side: 'back', x: 100, y: 46 }, // Back neck depth
    { point: 9, side: 'back', x: 100, y: 140 }, // Blouse band / back length
    { point: 10, side: 'back', x: 153, y: 88 }, // Upper arm / bicep
    { point: 11, side: 'back', x: 132, y: 88 }, // Armhole (both sides)
    { point: 12, side: 'back', x: 141, y: 130 }, // Sleeve opening
  ],
  pant: [
    { point: 1, side: 'front', x: 130, y: 22 }, // Waist
    { point: 2, side: 'front', x: 144, y: 55 }, // Hip
    { point: 3, side: 'front', x: 138, y: 95 }, // Thigh
    { point: 4, side: 'front', x: 134, y: 182 }, // Knee
    { point: 5, side: 'front', x: 136, y: 316 }, // Ankle opening
    { point: 6, side: 'front', x: 148, y: 210 }, // Outseam length
    { point: 7, side: 'back', x: 100, y: 20 }, // Back waist width
    { point: 8, side: 'back', x: 100, y: 60 }, // Seat / bottom
    { point: 9, side: 'back', x: 100, y: 108 }, // Front rise
    { point: 10, side: 'back', x: 100, y: 150 }, // Back rise
    { point: 11, side: 'back', x: 92, y: 210 }, // Inseam length
    { point: 12, side: 'back', x: 100, y: 320 }, // Hem width
  ],
  chudi: [
    { point: 1, side: 'front', x: 72, y: 98 }, // Bust
    { point: 2, side: 'front', x: 78, y: 122 }, // Upper waist (below bust)
    { point: 3, side: 'front', x: 85, y: 148 }, // Waist
    { point: 4, side: 'front', x: 58, y: 198 }, // Hip / bottom
    { point: 5, side: 'front', x: 100, y: 260 }, // Chudi length (front)
    { point: 6, side: 'back', x: 150, y: 90 }, // Sleeve length
    { point: 7, side: 'back', x: 100, y: 50 }, // Shoulder width
    { point: 8, side: 'back', x: 130, y: 90 }, // Armhole
    { point: 9, side: 'back', x: 155, y: 74 }, // Upper arm / bicep
    { point: 10, side: 'back', x: 100, y: 300 }, // Chudi length (back)
    { point: 11, side: 'back', x: 100, y: 385 }, // Bottom opening
  ],
};

export const measurementTips: string[] = [
  'Use a soft, flexible measuring tape',
  'Stand straight in a relaxed position',
  "Don't pull the tape too tight — keep it snug, not tight",
  'Measure over well-fitted innerwear, not loose clothes',
  'For best accuracy, get help from someone',
];

export const extraReferences: Record<GarmentType, { title: string; note: string }[]> = {
  top: [
    { title: 'Side slit length', note: 'From the hem upwards' },
    { title: 'Neck width', note: 'Across the neckline' },
  ],
  blouse: [
    { title: 'Front neck style', note: 'From shoulder to centre front' },
    { title: 'Back neck style', note: 'Width of back neck' },
    { title: 'Sleeve cap height', note: 'Top of shoulder to underarm' },
    { title: 'Side length', note: 'From underarm down to waist' },
  ],
  pant: [
    { title: 'Front rise', note: 'From waist to crotch, front' },
    { title: 'Back rise', note: 'From waist to crotch, back' },
  ],
  chudi: [
    { title: 'Front neck depth', note: 'From shoulder' },
    { title: 'Back neck depth', note: 'From shoulder' },
  ],
};

export const easeNote = 'All measurements are used with 0.5" ease added for comfort.';

/**
 * Full "how to measure" instruction text per garment + point number,
 * carried over verbatim in meaning from the original reference charts
 * so nothing is lost when the compressed photo is replaced.
 */
export const pointInstructions: Record<GarmentType, Record<number, string>> = {
  top: {
    1: 'Measure around the fullest part of your bust.',
    2: 'Measure around your natural waistline.',
    3: 'Measure around the fullest part of your hips.',
    4: 'Measure from the highest point of the shoulder (at the neck) down to the desired length, at the front.',
    5: 'Measure from the highest point of the shoulder (near the neck) down to the desired depth.',
    6: 'Measure from the top of the shoulder down to the desired sleeve length.',
    7: 'Measure from the edge of one shoulder to the edge of the other, across the back.',
    8: 'Measure around the armhole (underarm) where the sleeve will be attached.',
    9: 'Measure around the fullest part of your upper arm.',
    10: 'Measure from the base of the neck down to the desired depth, at the back.',
    11: 'Measure around your arm at the point where the sleeve will end.',
  },
  blouse: {
    1: 'Measure around the fullest part of your bust.',
    2: 'Measure just below the bust, around the rib cage.',
    3: 'Measure around your natural waistline — where the blouse will end.',
    4: 'Measure from the highest point of the shoulder (near the neck) down to the desired depth.',
    5: 'Measure from the base of your neck to the end of your shoulder.',
    6: 'Measure from the top of your shoulder down to the desired sleeve length.',
    7: 'Measure from the edge of one shoulder to the edge of the other, across the back.',
    8: 'Measure from the base of the neck down to the desired depth.',
    9: 'Measure around the body just below the shoulder blades — where the blouse band will sit.',
    10: 'Measure around the fullest part of your upper arm.',
    11: 'Measure around the armhole (underarm) where the sleeve will be attached.',
    12: 'Measure around your arm at the point where the sleeve will end.',
  },
  pant: {
    1: 'Measure around your natural waistline — where the pant will sit.',
    2: 'Measure around the fullest part of your hips.',
    3: 'Measure around the fullest part of your thigh.',
    4: 'Measure around your knee.',
    5: 'Measure around the ankle, at the point you want the pant to end.',
    6: 'Measure from the top of the waist down to the desired length at the ankle.',
    7: 'Measure from one side of the waist to the other, across the back.',
    8: 'Measure around the fullest part of your seat.',
    9: 'Measure from the top of the waist down to the crotch seam, at the front.',
    10: 'Measure from the top of the waist down to the crotch seam, at the back.',
    11: 'Measure from the crotch seam down to the desired length at the ankle.',
    12: 'Measure the width of the bottom opening, on one side of the pant.',
  },
  chudi: {
    1: 'Measure around the fullest part of your bust.',
    2: 'Measure around the body just below the bust.',
    3: 'Measure around your natural waistline.',
    4: 'Measure around the fullest part of your hips.',
    5: 'Measure from the highest point of the shoulder (at the neck) down to the desired length.',
    6: 'Measure from the top of the shoulder down to your wrist bone.',
    7: 'Measure from the edge of one shoulder to the edge of the other.',
    8: 'Measure around the armhole (underarm) where the sleeve will be attached.',
    9: 'Measure around the fullest part of your upper arm.',
    10: 'Measure from the highest point of the shoulder (at the neck) down to the desired length, at the back.',
    11: 'Measure around the bottom opening (ghera) of the chudi.',
  },
};