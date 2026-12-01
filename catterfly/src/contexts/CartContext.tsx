// LOCATION: src/contexts/CartContext.tsx   (REPLACE the existing file)
// CHANGE (criterion 16 · unified cart): setItemMeasurement() — each cart item keeps the measurement profile the customer confirmed for it.
// CHANGE (Checkout order summary): the cart now has a stable Cart ID (cartId, e.g. CART-20261201-K7Q2X). It stays the same while the cart has items
//         and a new one is issued once the cart has been emptied, so every order can say which cart it was paid from.
// CHANGE (unified cart): replaceItem() swaps a cart line for its edited version (same position, same quantity).
// EARLIER: added orderMode ('material' | 'stitch') + setOrderMode.
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { CartItem, Design, MeasurementRef } from '../types';

interface CartState {
  selectedDesign: Design | null;
  measurementOption: 'saved' | 'book' | 'self' | null;
  serviceOption: 'doorstep' | 'self-drop' | null;
  /** 'material' = unstitched fabric only (skips measurements) · 'stitch' = Made-to-Measure Atelier (goes to measurements) */
  orderMode: 'material' | 'stitch' | null;
  setOrderMode: (m: CartState['orderMode']) => void;
  selectDesign: (d: Design) => void;
  setMeasurementOption: (o: CartState['measurementOption']) => void;
  setServiceOption: (o: CartState['serviceOption']) => void;
  clearCart: () => void;

  // Shopping cart (items added via "Add to Cart")
  items: CartItem[];
  cartCount: number;
  cartTotal: number;
  isInCart: (designId: string) => boolean;
  addToCart: (d: Design, quantity?: number) => void;
  removeFromCart: (designId: string) => void;
  /** Replaces one cart line with an edited design (keeps its position and quantity). */
  replaceItem: (oldDesignId: string, d: Design) => void;
  updateQuantity: (designId: string, quantity: number) => void;
  /** Binds (or clears, with null) the confirmed measurement profile of ONE item — on the cart line AND on the item being ordered. */
  setItemMeasurement: (designId: string, ref: MeasurementRef | null) => void;
  clearCartItems: () => void;
  /** Stable ID of the current cart (a new one is issued after the cart has been emptied). */
  cartId: string;
}

const CartContext = createContext<CartState | undefined>(undefined);

/** Unique cart reference, e.g. CART-20261201-K7Q2X. Replace with the ID issued by your backend once carts are stored server-side. */
function makeCartId() {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  return `CART-${ymd}-${Math.random().toString(36).slice(2, 7).toUpperCase().padEnd(5, '0')}`;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [selectedDesign, setSelectedDesign] = useState<Design | null>(null);
  const [measurementOption, setMeasurementOption] = useState<CartState['measurementOption']>(null);
  const [serviceOption, setServiceOption] = useState<CartState['serviceOption']>(null);
  const [orderMode, setOrderMode] = useState<CartState['orderMode']>(null);
  const [items, setItems] = useState<CartItem[]>([]);
  const [cartId, setCartId] = useState<string>(makeCartId);
  const hadItems = useRef(false);

  // a cart that was emptied (paid for / cleared) gets a fresh cart ID
  useEffect(() => {
    if (items.length > 0) hadItems.current = true;
    else if (hadItems.current) {
      hadItems.current = false;
      setCartId(makeCartId());
    }
  }, [items.length]);

  const selectDesign = (d: Design) => {
    setSelectedDesign(d);
    setOrderMode(null); // a newly chosen design starts the material / stitching choice again
  };
  const clearCart = () => {
    setSelectedDesign(null);
    setMeasurementOption(null);
    setServiceOption(null);
    setOrderMode(null);
  };

  const isInCart = (designId: string) => items.some((i) => i.design.id === designId);

  const addToCart: CartState['addToCart'] = (d, quantity = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.design.id === d.id);
      if (existing) {
        return prev.map((i) => (i.design.id === d.id ? { ...i, quantity: i.quantity + quantity } : i));
      }
      return [...prev, { design: d, quantity }];
    });
  };

  const removeFromCart = (designId: string) => setItems((prev) => prev.filter((i) => i.design.id !== designId));

  const replaceItem: CartState['replaceItem'] = (oldId, d) =>
    // an edited item keeps the measurement profile the customer already confirmed for it
    setItems((prev) => (prev.some((i) => i.design.id === oldId) ? prev.map((i) => (i.design.id === oldId ? { ...i, design: d.measurementRef || !i.design.measurementRef ? d : { ...d, measurementRef: i.design.measurementRef } } : i)) : [...prev, { design: d, quantity: 1 }]));

  const updateQuantity = (designId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(designId);
      return;
    }
    setItems((prev) => prev.map((i) => (i.design.id === designId ? { ...i, quantity } : i)));
  };

  const setItemMeasurement: CartState['setItemMeasurement'] = (designId, ref) => {
    const apply = (d: Design): Design => {
      if (d.id !== designId) return d;
      if (ref) return { ...d, measurementRef: ref };
      const { measurementRef: _drop, ...rest } = d;
      return rest as Design;
    };
    setItems((prev) => prev.map((i) => (i.design.id === designId ? { ...i, design: apply(i.design) } : i)));
    setSelectedDesign((cur) => (cur && cur.id === designId ? apply(cur) : cur));
  };

  const clearCartItems = () => setItems([]);

  const cartCount = useMemo(() => items.reduce((sum, i) => sum + i.quantity, 0), [items]);
  const cartTotal = useMemo(() => items.reduce((sum, i) => sum + i.quantity * i.design.price, 0), [items]);

  return (
    <CartContext.Provider
      value={{
        selectedDesign,
        measurementOption,
        serviceOption,
        orderMode,
        setOrderMode,
        selectDesign,
        setMeasurementOption,
        setServiceOption,
        clearCart,
        items,
        cartCount,
        cartTotal,
        isInCart,
        addToCart,
        removeFromCart,
        replaceItem,
        updateQuantity,
        setItemMeasurement,
        clearCartItems,
        cartId,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}