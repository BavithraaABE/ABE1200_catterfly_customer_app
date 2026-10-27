import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { CartItem, Design } from '../types';

interface CartState {
  selectedDesign: Design | null;
  measurementOption: 'saved' | 'book' | 'self' | null;
  serviceOption: 'doorstep' | 'self-drop' | null;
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
  updateQuantity: (designId: string, quantity: number) => void;
  clearCartItems: () => void;
}

const CartContext = createContext<CartState | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [selectedDesign, setSelectedDesign] = useState<Design | null>(null);
  const [measurementOption, setMeasurementOption] = useState<CartState['measurementOption']>(null);
  const [serviceOption, setServiceOption] = useState<CartState['serviceOption']>(null);
  const [items, setItems] = useState<CartItem[]>([]);

  const selectDesign = (d: Design) => setSelectedDesign(d);
  const clearCart = () => {
    setSelectedDesign(null);
    setMeasurementOption(null);
    setServiceOption(null);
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

  const updateQuantity = (designId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(designId);
      return;
    }
    setItems((prev) => prev.map((i) => (i.design.id === designId ? { ...i, quantity } : i)));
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
        updateQuantity,
        clearCartItems,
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
