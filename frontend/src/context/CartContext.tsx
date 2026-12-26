import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { syncGuestCart } from '../api/client';
import type { CartItem } from '../types';

const CART_STORAGE_KEY = 'he_guest_cart_v1';

interface CartContextValue {
  items: CartItem[];
  totalItems: number;
  subtotal: number;
  addItem: (item: CartItem) => void;
  updateQuantity: (productId: number, variantId: number, quantity: number, sleeveType?: string) => void;
  removeItem: (productId: number, variantId: number, sleeveType?: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

function loadStoredCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>(() => loadStoredCart());
  const skipSyncRef = useRef(true);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }

    if (skipSyncRef.current) {
      skipSyncRef.current = false;
      return;
    }

    syncGuestCart(
      items.map((i) => ({
        productId: i.productId,
        variantId: i.variantId,
        size: i.size,
        colour: i.colour,
        sleeveType: i.sleeveType,
        fabricType: i.fabricType,
        quantity: i.quantity,
      }))
    ).catch(() => {
      // Offline / test fallback: keep localStorage cart intact
    });
  }, [items]);

  const addItem = (incoming: CartItem) => {
    setItems((prev) => {
      const idx = prev.findIndex(
        (item) =>
          item.productId === incoming.productId &&
          item.variantId === incoming.variantId &&
          (item.sleeveType || '') === (incoming.sleeveType || '')
      );
      if (idx >= 0) {
        const updated = [...prev];
        const nextQty = updated[idx].quantity + incoming.quantity;
        updated[idx] = {
          ...updated[idx],
          imageUrl: incoming.imageUrl ?? updated[idx].imageUrl,
          quantity: incoming.maxStock > 0 ? Math.min(nextQty, incoming.maxStock) : nextQty,
        };
        return updated;
      }
      return [...prev, incoming];
    });
  };

  const updateQuantity = (productId: number, variantId: number, quantity: number, sleeveType?: string) => {
    setItems((prev) =>
      prev
        .map((item) => {
          if (
            item.productId !== productId ||
            item.variantId !== variantId ||
            (sleeveType !== undefined && (item.sleeveType || '') !== (sleeveType || ''))
          ) {
            return item;
          }
          const clamped = Math.max(1, quantity);
          return {
            ...item,
            quantity: item.maxStock > 0 ? Math.min(clamped, item.maxStock) : clamped,
          };
        })
    );
  };

  const removeItem = (productId: number, variantId: number, sleeveType?: string) => {
    setItems((prev) =>
      prev.filter(
        (item) =>
          !(
            item.productId === productId &&
            item.variantId === variantId &&
            (sleeveType === undefined || (item.sleeveType || '') === (sleeveType || ''))
          )
      )
    );
  };

  const clearCart = () => {
    setItems([]);
  };

  const totalItems = useMemo(() => items.reduce((sum, i) => sum + i.quantity, 0), [items]);
  const subtotal = useMemo(() => items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0), [items]);

  const value = useMemo(
    () => ({ items, totalItems, subtotal, addItem, updateQuantity, removeItem, clearCart }),
    [items, totalItems, subtotal]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
