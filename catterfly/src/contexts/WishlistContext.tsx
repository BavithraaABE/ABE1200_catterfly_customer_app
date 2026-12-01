// LOCATION: src/contexts/WishlistContext.tsx   (REPLACE the existing file)
// Saved designs + customer-created collections. Saved per logged-in customer on the device (AsyncStorage).
// Fully backwards compatible: items / wishlistCount / isWishlisted / toggleWishlist / removeFromWishlist / clearWishlist
// behave exactly as before, so Home, Profile and DesignDetail need no changes.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { designs as catalogueDesigns } from '../data/designs';
import type { Design } from '../types';
import { useAuth } from './AuthContext';

export const MAX_COLLECTIONS = 20;
export const MAX_COLLECTION_NAME = 30;

export interface WishlistCollection {
  id: string;
  name: string;
  createdAt: number;
}

export interface WishlistEntry {
  design: Design;
  addedAt: number;
  /** Collections this saved design belongs to (a design can be in several). */
  collectionIds: string[];
}

export type CollectionResult =
  | { ok: true; collection: WishlistCollection }
  | { ok: false; reason: 'empty' | 'duplicate' | 'limit' };

interface WishlistState {
  /** Saved designs (oldest first — same shape as before). */
  items: Design[];
  wishlistCount: number;
  /** Saved designs with their date + collection membership. */
  entries: WishlistEntry[];
  collections: WishlistCollection[];

  isWishlisted: (designId: string) => boolean;
  addToWishlist: (d: Design) => void;
  toggleWishlist: (d: Design) => void;
  removeFromWishlist: (designId: string) => void;
  clearWishlist: () => void;

  createCollection: (name: string) => CollectionResult;
  renameCollection: (id: string, name: string) => CollectionResult;
  /** Deletes the collection only — the designs stay in the wishlist. */
  deleteCollection: (id: string) => void;
  collectionIdsOf: (designId: string) => string[];
  /** Adds to the collection (saving the design to the wishlist first if needed). */
  addToCollection: (d: Design, collectionId: string) => void;
  removeFromCollection: (designId: string, collectionId: string) => void;
  toggleInCollection: (d: Design, collectionId: string) => void;
}

const WishlistContext = createContext<WishlistState | undefined>(undefined);

/* ------------------------------------------------------------------ */
/* Persistence                                                         */
/* ------------------------------------------------------------------ */

const STORAGE_PREFIX = 'catterfly:wishlist:v1:';

interface Persisted {
  v: 1;
  collections: WishlistCollection[];
  entries: { id: string; addedAt: number; collectionIds: string[]; /** only for designs not in the catalogue */ snapshot?: Design }[];
}

/** Big data-URI previews don't belong in AsyncStorage. */
function lightweight(d: Design): Design {
  const isData = (u?: string) => !!u && u.startsWith('data:');
  return {
    ...d,
    customImageUri: isData(d.customImageUri) ? undefined : d.customImageUri,
    customImages: d.customImages?.filter((u) => !isData(u)),
  };
}

function serialize(entries: WishlistEntry[], collections: WishlistCollection[]): Persisted {
  return {
    v: 1,
    collections,
    entries: entries.map((e) => ({
      id: e.design.id,
      addedAt: e.addedAt,
      collectionIds: e.collectionIds,
      // Catalogue designs are re-read fresh on load (so prices stay current); only custom ones need a copy.
      snapshot: catalogueDesigns.some((d) => d.id === e.design.id) ? undefined : lightweight(e.design),
    })),
  };
}

function hydrate(raw: string | null): { entries: WishlistEntry[]; collections: WishlistCollection[] } {
  if (!raw) return { entries: [], collections: [] };
  try {
    const p = JSON.parse(raw) as Partial<Persisted>;
    const collections = (Array.isArray(p.collections) ? p.collections : []).filter(
      (c): c is WishlistCollection => !!c && typeof c.id === 'string' && typeof c.name === 'string',
    );
    const known = new Set(collections.map((c) => c.id));
    const entries: WishlistEntry[] = [];
    for (const e of Array.isArray(p.entries) ? p.entries : []) {
      const design = catalogueDesigns.find((d) => d.id === e.id) ?? e.snapshot;
      if (!design) continue; // design was removed from the catalogue
      entries.push({
        design,
        addedAt: typeof e.addedAt === 'number' ? e.addedAt : Date.now(),
        collectionIds: (e.collectionIds ?? []).filter((id) => known.has(id)),
      });
    }
    return { entries, collections };
  } catch {
    return { entries: [], collections: [] };
  }
}

const newId = () => `c_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/* ------------------------------------------------------------------ */
/* Provider                                                            */
/* ------------------------------------------------------------------ */

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { phone } = useAuth();
  const storageKey = `${STORAGE_PREFIX}${phone ?? 'guest'}`;

  const [entries, setEntries] = useState<WishlistEntry[]>([]);
  const [collections, setCollections] = useState<WishlistCollection[]>([]);
  const [hydratedKey, setHydratedKey] = useState<string | null>(null);

  // Always-current copy, so two quick taps can't create the same collection twice.
  const collectionsRef = useRef<WishlistCollection[]>([]);
  collectionsRef.current = collections;

  // Load this customer's wishlist (and swap it when a different customer logs in).
  useEffect(() => {
    let cancelled = false;
    setEntries([]);
    setCollections([]);
    AsyncStorage.getItem(storageKey)
      .then((raw) => {
        if (cancelled) return;
        const data = hydrate(raw);
        // Keep anything the customer tapped while the saved copy was still loading.
        setEntries((prev) => [...data.entries, ...prev.filter((p) => !data.entries.some((e) => e.design.id === p.design.id))]);
        setCollections((prev) => {
          const merged = [...data.collections, ...prev.filter((p) => !data.collections.some((c) => c.id === p.id))];
          collectionsRef.current = merged;
          return merged;
        });
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setHydratedKey(storageKey);
      });
    return () => {
      cancelled = true;
    };
  }, [storageKey]);

  // Save on every change — but never before the first load for this key finished (would wipe saved data).
  useEffect(() => {
    if (hydratedKey !== storageKey) return;
    AsyncStorage.setItem(storageKey, JSON.stringify(serialize(entries, collections))).catch(() => {});
  }, [entries, collections, hydratedKey, storageKey]);

  /* ---- saved designs ---- */

  const isWishlisted = useCallback((designId: string) => entries.some((e) => e.design.id === designId), [entries]);

  const addToWishlist = useCallback((d: Design) => {
    setEntries((prev) => (prev.some((e) => e.design.id === d.id) ? prev : [...prev, { design: d, addedAt: Date.now(), collectionIds: [] }]));
  }, []);

  const toggleWishlist = useCallback((d: Design) => {
    setEntries((prev) =>
      prev.some((e) => e.design.id === d.id) ? prev.filter((e) => e.design.id !== d.id) : [...prev, { design: d, addedAt: Date.now(), collectionIds: [] }],
    );
  }, []);

  const removeFromWishlist = useCallback((designId: string) => setEntries((prev) => prev.filter((e) => e.design.id !== designId)), []);

  const clearWishlist = useCallback(() => setEntries([]), []);

  /* ---- collections ---- */

  const cleanName = (raw: string) => raw.trim().replace(/\s+/g, ' ').slice(0, MAX_COLLECTION_NAME);
  const nameTaken = (name: string, exceptId?: string) =>
    collectionsRef.current.some((c) => c.id !== exceptId && c.name.toLowerCase() === name.toLowerCase());

  const createCollection = useCallback((raw: string): CollectionResult => {
    const name = cleanName(raw);
    if (!name) return { ok: false, reason: 'empty' };
    if (nameTaken(name)) return { ok: false, reason: 'duplicate' };
    if (collectionsRef.current.length >= MAX_COLLECTIONS) return { ok: false, reason: 'limit' };
    const collection: WishlistCollection = { id: newId(), name, createdAt: Date.now() };
    collectionsRef.current = [...collectionsRef.current, collection];
    setCollections(collectionsRef.current);
    return { ok: true, collection };
  }, []);

  const renameCollection = useCallback((id: string, raw: string): CollectionResult => {
    const name = cleanName(raw);
    if (!name) return { ok: false, reason: 'empty' };
    if (nameTaken(name, id)) return { ok: false, reason: 'duplicate' };
    const existing = collectionsRef.current.find((c) => c.id === id);
    if (!existing) return { ok: false, reason: 'empty' };
    const collection = { ...existing, name };
    collectionsRef.current = collectionsRef.current.map((c) => (c.id === id ? collection : c));
    setCollections(collectionsRef.current);
    return { ok: true, collection };
  }, []);

  const deleteCollection = useCallback((id: string) => {
    collectionsRef.current = collectionsRef.current.filter((c) => c.id !== id);
    setCollections(collectionsRef.current);
    setEntries((prev) => prev.map((e) => (e.collectionIds.includes(id) ? { ...e, collectionIds: e.collectionIds.filter((x) => x !== id) } : e)));
  }, []);

  const collectionIdsOf = useCallback((designId: string) => entries.find((e) => e.design.id === designId)?.collectionIds ?? [], [entries]);

  const addToCollection = useCallback((d: Design, collectionId: string) => {
    setEntries((prev) => {
      const existing = prev.find((e) => e.design.id === d.id);
      if (!existing) return [...prev, { design: d, addedAt: Date.now(), collectionIds: [collectionId] }];
      if (existing.collectionIds.includes(collectionId)) return prev;
      return prev.map((e) => (e.design.id === d.id ? { ...e, collectionIds: [...e.collectionIds, collectionId] } : e));
    });
  }, []);

  const removeFromCollection = useCallback((designId: string, collectionId: string) => {
    setEntries((prev) => prev.map((e) => (e.design.id === designId ? { ...e, collectionIds: e.collectionIds.filter((x) => x !== collectionId) } : e)));
  }, []);

  const toggleInCollection = useCallback((d: Design, collectionId: string) => {
    setEntries((prev) => {
      const existing = prev.find((e) => e.design.id === d.id);
      if (!existing) return [...prev, { design: d, addedAt: Date.now(), collectionIds: [collectionId] }];
      const has = existing.collectionIds.includes(collectionId);
      return prev.map((e) =>
        e.design.id === d.id ? { ...e, collectionIds: has ? e.collectionIds.filter((x) => x !== collectionId) : [...e.collectionIds, collectionId] } : e,
      );
    });
  }, []);

  const items = useMemo(() => entries.map((e) => e.design), [entries]);

  const value = useMemo<WishlistState>(
    () => ({
      items,
      wishlistCount: entries.length,
      entries,
      collections,
      isWishlisted,
      addToWishlist,
      toggleWishlist,
      removeFromWishlist,
      clearWishlist,
      createCollection,
      renameCollection,
      deleteCollection,
      collectionIdsOf,
      addToCollection,
      removeFromCollection,
      toggleInCollection,
    }),
    [items, entries, collections, isWishlisted, addToWishlist, toggleWishlist, removeFromWishlist, clearWishlist, createCollection, renameCollection, deleteCollection, collectionIdsOf, addToCollection, removeFromCollection, toggleInCollection],
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used within WishlistProvider');
  return ctx;
}