// LOCATION: src/lib/shopStitchDraft.ts   (NEW file)
// Requirement 15.1 — Save and Resume for Shop & Stitch.
// While a customer is inside a Shop & Stitch flow (Chudi / Blouse / Kurti) their material, design choices, uploaded design references and
// measurement preference are saved automatically as a DRAFT (one per garment category, per logged-in customer, kept on the device with
// AsyncStorage — same pattern as lib/savedCombinations.ts). Next time they open that flow the tailoring gate offers "Resume" or "Start fresh",
// so nobody has to start again. The draft is removed once the garment is added to the cart / the order is started, or when the customer
// chooses "Start fresh".
// Only SELECTIONS are stored (ids / labels / reference-image URIs) — never the generated preview images (large data URIs).
import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../contexts/AuthContext';
import type { Design, DesignStudioSnapshot } from '../types';

const PREFIX = 'catterfly.shopStitchDraft.v1.';
/** A draft untouched for this long is dropped (selections / prices / stock would be out of date). */
export const DRAFT_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

export type DraftCategory = 'chudi' | 'kurti' | 'blouse';

export interface ShopStitchDraft {
  category: DraftCategory;
  /** ms since epoch of the last change */
  updatedAt: number;
  /** Selected material (fabric step). `materialId` = id in the live Admin Material Catalogue. */
  materialId?: string;
  materialName?: string;
  /** Chudi: step key (fabric / silhouette / neckline / back / sleeve / bottom) -> chosen option id. Blouse: { workType, fabric }. */
  selectionIds: Record<string, string>;
  /** Chudi: step keys filled with "Upload your own" (images live in `studio`) */
  uploadKeys: string[];
  /** Uploaded design references + instructions */
  studio?: DesignStudioSnapshot;
  /** measurement METHOD picked in the flow ('saved' | 'self' | 'book') — the measurements themselves stay in the Measurements section */
  measurement: string | null;
  /** where the customer stopped: a step key, 'measurement' or 'review' */
  stepKey: string;
  /** Chudi: the catalogue chudi that IS the material (when the flow was started from a catalogue design) */
  baseDesign?: Design;
  /** keeps the design-preview allowance for this draft, so resuming never resets the previews already used */
  draftKey?: string;
}

const isFresh = (d: ShopStitchDraft | null): d is ShopStitchDraft => !!d && typeof d.updatedAt === 'number' && Date.now() - d.updatedAt <= DRAFT_MAX_AGE_MS;

/** A draft only counts when something worth resuming was chosen. */
export const draftHasContent = (d: Pick<ShopStitchDraft, 'selectionIds' | 'uploadKeys' | 'measurement' | 'baseDesign'>) =>
  Object.keys(d.selectionIds).length > 0 || d.uploadKeys.length > 0 || !!d.measurement || !!d.baseDesign;

/** 0..1 — how far through the flow the customer got (for the "Resume" card). */
export const draftSummary = (d: ShopStitchDraft) => {
  const picked = Object.keys(d.selectionIds).length + d.uploadKeys.length;
  return { picked, atMeasurement: d.stepKey === 'measurement', atReview: d.stepKey === 'review' };
};

// ---- hand-over from the tailoring gate to the flow (the gate cannot pass props to the wrapped flow) -------------------------------
// The gate sets this when the customer taps "Resume"; the flow reads it synchronously when it mounts. The gate clears it on every
// fresh visit, so a flow opened any other way (Home, Designs, cart "Edit") always starts clean.
const resumeHandOver: Partial<Record<DraftCategory, ShopStitchDraft>> = {};
export const setResumeDraft = (category: DraftCategory, draft: ShopStitchDraft | null) => {
  if (draft) resumeHandOver[category] = draft;
  else delete resumeHandOver[category];
};
export const getResumeDraft = (category: DraftCategory): ShopStitchDraft | null => resumeHandOver[category] ?? null;

export function useShopStitchDraft(category: DraftCategory) {
  const { phone } = useAuth();
  const storageKey = `${PREFIX}${phone ?? 'guest'}.${category}`;
  const [draft, setDraft] = useState<ShopStitchDraft | null>(null);
  const [loaded, setLoaded] = useState(false);
  const keyRef = useRef(storageKey);
  keyRef.current = storageKey;

  const reload = useCallback(async () => {
    setLoaded(false);
    try {
      const raw = await AsyncStorage.getItem(storageKey);
      const parsed = raw ? (JSON.parse(raw) as ShopStitchDraft) : null;
      if (isFresh(parsed) && parsed.category === category && parsed.selectionIds) setDraft(parsed);
      else {
        setDraft(null);
        if (parsed) AsyncStorage.removeItem(storageKey).catch(() => {}); // expired / corrupt copy
      }
    } catch {
      setDraft(null); // unreadable copy -> behave as "no draft"
    } finally {
      setLoaded(true);
    }
  }, [storageKey, category]);

  useEffect(() => { void reload(); }, [reload]);

  /** Writes the draft (callers debounce). An empty draft is never stored. */
  const save = useCallback((d: Omit<ShopStitchDraft, 'category' | 'updatedAt'>) => {
    if (!draftHasContent(d)) return;
    const full: ShopStitchDraft = { ...d, category, updatedAt: Date.now() };
    AsyncStorage.setItem(keyRef.current, JSON.stringify(full)).catch(() => {});
    setDraft(full);
  }, [category]);

  const clear = useCallback(() => {
    setDraft(null);
    AsyncStorage.removeItem(keyRef.current).catch(() => {});
  }, []);

  return { draft, loaded, save, clear, reload };
}