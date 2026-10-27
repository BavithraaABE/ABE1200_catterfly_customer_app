import { createContext, useContext, useState, type ReactNode } from 'react';
import type { Design } from '../types';

interface WishlistState {
  items: Design[];
  wishlistCount: number;
  isWishlisted: (designId: string) => boolean;
  toggleWishlist: (d: Design) => void;
  removeFromWishlist: (designId: string) => void;
  clearWishlist: () => void;
}

const WishlistContext = createContext<WishlistState | undefined>(undefined);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Design[]>([]);

  const isWishlisted = (designId: string) => items.some((d) => d.id === designId);

  const toggleWishlist = (d: Design) => {
    setItems((prev) => (prev.some((i) => i.id === d.id) ? prev.filter((i) => i.id !== d.id) : [...prev, d]));
  };

  const removeFromWishlist = (designId: string) => setItems((prev) => prev.filter((d) => d.id !== designId));

  const clearWishlist = () => setItems([]);

  return (
    <WishlistContext.Provider
      value={{ items, wishlistCount: items.length, isWishlisted, toggleWishlist, removeFromWishlist, clearWishlist }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used within WishlistProvider');
  return ctx;
}
