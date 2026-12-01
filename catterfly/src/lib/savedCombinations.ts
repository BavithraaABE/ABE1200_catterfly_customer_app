// LOCATION: src/lib/savedCombinations.ts   (NEW file)
// "Save the selected combination" — a customer's chosen material + neck + sleeve + top + bottom (+ back neck) for a garment,
// kept on the device per logged-in customer (AsyncStorage, same pattern as the Wishlist). Only the SELECTIONS are stored
// (ids + labels + catalogue image names) — never the generated preview images, which are large data URIs.
import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../contexts/AuthContext';

const PREFIX = 'catterfly.savedCombinations.v1.';
const MAX_SAVED = 20;

export interface SavedCombinationItem {
  label: string;
  value: string;
  image?: string;
}

export interface SavedCombination {
  id: string;
  garment: 'Chudi';
  name: string;
  savedAt: number;
  /** step key (fabric / silhouette / neckline / back / sleeve / bottom) -> chosen option id. Uploaded-own designs are not stored. */
  selectionIds: Record<string, string>;
  items: SavedCombinationItem[];
}

/** Same choices => same signature, so saving an identical combination twice just refreshes it instead of duplicating it. */
const signatureOf = (garment: string, ids: Record<string, string>) =>
  `${garment}|${Object.keys(ids).sort().map((k) => `${k}=${ids[k]}`).join('&')}`;

export function useSavedCombinations() {
  const { phone } = useAuth();
  const storageKey = `${PREFIX}${phone ?? 'guest'}`;
  const [list, setList] = useState<SavedCombination[]>([]);
  const listRef = useRef<SavedCombination[]>([]);
  const loadedKey = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(storageKey)
      .then((raw) => {
        if (cancelled) return;
        let parsed: SavedCombination[] = [];
        try {
          const j = raw ? JSON.parse(raw) : [];
          if (Array.isArray(j)) parsed = j.filter((x) => x && typeof x.id === 'string' && x.selectionIds);
        } catch { /* corrupt copy -> start empty */ }
        listRef.current = parsed;
        setList(parsed);
      })
      .catch(() => {})
      .finally(() => { if (!cancelled) loadedKey.current = storageKey; });
    return () => { cancelled = true; };
  }, [storageKey]);

  const commit = useCallback((next: SavedCombination[]) => {
    listRef.current = next;
    setList(next);
    AsyncStorage.setItem(storageKey, JSON.stringify(next)).catch(() => {});
  }, [storageKey]);

  /** Saves the combination. Returns 'saved' (new) or 'updated' (the same choices were already saved). */
  const save = useCallback((c: Omit<SavedCombination, 'id' | 'savedAt'>): 'saved' | 'updated' => {
    const sig = signatureOf(c.garment, c.selectionIds);
    const existing = listRef.current.find((x) => signatureOf(x.garment, x.selectionIds) === sig);
    if (existing) {
      commit([{ ...existing, ...c, id: existing.id, savedAt: Date.now() }, ...listRef.current.filter((x) => x.id !== existing.id)]);
      return 'updated';
    }
    const entry: SavedCombination = { ...c, id: `combo-${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`, savedAt: Date.now() };
    commit([entry, ...listRef.current].slice(0, MAX_SAVED));
    return 'saved';
  }, [commit]);

  const remove = useCallback((id: string) => commit(listRef.current.filter((x) => x.id !== id)), [commit]);

  const isSaved = useCallback((garment: string, ids: Record<string, string>) => {
    const sig = signatureOf(garment, ids);
    return list.some((x) => signatureOf(x.garment, x.selectionIds) === sig);
  }, [list]);

  return { list, save, remove, isSaved };
}