// LOCATION: src/contexts/DesignStudioContext.tsx   (REPLACE the existing file)
// CHANGE (unified cart): restore(snapshot) re-loads a cart item's uploaded references when the customer edits that item.
// Holds the reference images + instructions the customer uploads ("Upload your own design") for the order in progress, per category
// (neck / sleeve / top / bottom). At checkout `snapshot()` is frozen onto the order and CATTERFLY reviews it before final confirmation.
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { MAX_REFERENCES_PER_CATEGORY, STUDIO_CATEGORIES, studioCategory, type StudioCategoryKey } from '../data/designStudio';
import type { DesignStudioReference, DesignStudioSnapshot } from '../types';

/** 'pick' = a catalogue design is chosen in the step · 'upload' = the customer's own reference images */
export type StudioMethod = 'pick' | 'upload';

export interface StudioEntry {
  method: StudioMethod;
  references: DesignStudioReference[];
  instructions: string;
}

export interface PickedReference {
  uri: string;
  fileName?: string | null;
}

const emptyEntry = (): StudioEntry => ({ method: 'pick', references: [], instructions: '' });
const emptyAll = (): Record<StudioCategoryKey, StudioEntry> => ({ neck: emptyEntry(), sleeve: emptyEntry(), top: emptyEntry(), bottom: emptyEntry() });

interface DesignStudioState {
  entries: Record<StudioCategoryKey, StudioEntry>;
  setMethod: (key: StudioCategoryKey, method: StudioMethod) => void;
  /** returns how many photos were added (the per-category limit is enforced here) */
  addReferences: (key: StudioCategoryKey, photos: PickedReference[]) => number;
  removeReference: (key: StudioCategoryKey, id: string) => void;
  clearReferences: (key: StudioCategoryKey) => void;
  setInstructions: (key: StudioCategoryKey, text: string) => void;
  /** true when this category is set to "upload" and has at least one reference image */
  hasUpload: (key: StudioCategoryKey) => boolean;
  /** true when any category uses uploaded references (=> CATTERFLY must review before final confirmation) */
  needsReview: boolean;
  snapshot: () => DesignStudioSnapshot | undefined;
  /** replaces ALL entries with the ones saved on a cart item (used by "Edit customisation") */
  restore: (s: DesignStudioSnapshot | undefined) => void;
  reset: () => void;
}

const Ctx = createContext<DesignStudioState | undefined>(undefined);

export function DesignStudioProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState<Record<StudioCategoryKey, StudioEntry>>(emptyAll);

  const patch = useCallback((key: StudioCategoryKey, fn: (e: StudioEntry) => StudioEntry) => setEntries((prev) => ({ ...prev, [key]: fn(prev[key]) })), []);

  const setMethod = useCallback((key: StudioCategoryKey, method: StudioMethod) => patch(key, (e) => ({ ...e, method })), [patch]);

  const addReferences = useCallback((key: StudioCategoryKey, photos: PickedReference[]) => {
    let added = 0;
    setEntries((prev) => {
      const room = Math.max(0, MAX_REFERENCES_PER_CATEGORY - prev[key].references.length);
      const take = photos.slice(0, room);
      added = take.length;
      if (!take.length) return prev;
      const refs = take.map((p, i) => ({ id: `${key}-${Date.now()}-${i}`, uri: p.uri, name: p.fileName ?? `${key}-reference-${prev[key].references.length + i + 1}.jpg` }));
      return { ...prev, [key]: { ...prev[key], method: 'upload' as const, references: [...prev[key].references, ...refs] } };
    });
    return added;
  }, []);

  const removeReference = useCallback((key: StudioCategoryKey, id: string) => patch(key, (e) => ({ ...e, references: e.references.filter((r) => r.id !== id) })), [patch]);
  const clearReferences = useCallback((key: StudioCategoryKey) => patch(key, (e) => ({ ...e, references: [], instructions: '' })), [patch]);
  const setInstructions = useCallback((key: StudioCategoryKey, text: string) => patch(key, (e) => ({ ...e, instructions: text })), [patch]);

  const hasUpload = useCallback((key: StudioCategoryKey) => entries[key].method === 'upload' && entries[key].references.length > 0, [entries]);
  const needsReview = STUDIO_CATEGORIES.some((c) => hasUpload(c.key));

  const snapshot = useCallback((): DesignStudioSnapshot | undefined => {
    const selections = STUDIO_CATEGORIES.filter((c) => hasUpload(c.key)).map((c) => ({
      category: c.key,
      categoryTitle: c.title,
      method: 'upload' as const,
      references: entries[c.key].references.map((r) => ({ ...r })),
      instructions: entries[c.key].instructions.trim() || undefined,
    }));
    if (!selections.length) return undefined;
    return { selections, reviewStatus: 'pending_review', savedAt: new Date().toISOString() };
  }, [entries, hasUpload]);

  const restore = useCallback((s: DesignStudioSnapshot | undefined) => {
    const next = emptyAll();
    s?.selections.forEach((sel) => {
      if (sel.method === 'upload' && sel.references?.length) next[sel.category] = { method: 'upload', references: sel.references.map((r) => ({ ...r })), instructions: sel.instructions ?? '' };
    });
    setEntries(next);
  }, []);

  const reset = useCallback(() => setEntries(emptyAll()), []);

  const value = useMemo<DesignStudioState>(
    () => ({ entries, setMethod, addReferences, removeReference, clearReferences, setInstructions, hasUpload, needsReview, snapshot, restore, reset }),
    [entries, setMethod, addReferences, removeReference, clearReferences, setInstructions, hasUpload, needsReview, snapshot, restore, reset]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useDesignStudio() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useDesignStudio must be used within DesignStudioProvider');
  return ctx;
}

/** One-liner for an uploaded category (Order Review). */
export function summarizeUpload(key: StudioCategoryKey, e: StudioEntry): string {
  const n = e.references.length;
  return `${n} reference image${n > 1 ? 's' : ''} uploaded for ${studioCategory(key).short.toLowerCase()} · pending CATTERFLY review`;
}