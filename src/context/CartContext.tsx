'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { CartItem, Template, EditableFields, DesignConfig } from '@/types';
import { templatesData } from '@/data/templates';
import { trackFunnelEvent } from '@/lib/marketing/pixel';

interface CartContextType {
  cart: CartItem[];
  addToCart: (
    template: Template,
    customization?: EditableFields,
    designConfig?: DesignConfig,
    draftId?: string,
    customizedId?: string
  ) => void;
  removeFromCart: (customizedId: string) => void;
  updateItemDraftId: (customizedId: string | undefined, draftId: string, templateId?: string) => void;
  clearCart: () => void;
  totalPrice: number;
  totalItems: number;
  discount: number;
  appliedCoupon: string | null;
  applyCoupon: (code: string) => boolean;
  removeCoupon: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

// Collapses duplicate items of the same template into 1
const deduplicateCart = (items: CartItem[]): CartItem[] => {
  const seenTemplateIds = new Set<string>();
  const result: CartItem[] = [];

  for (const item of items) {
    if (!item?.template?.id) continue;
    // Filter out dummy seeds
    if (item.customizedId === 'cart-init-1' || item.customizedId === 'cart-init-2') continue;

    if (!seenTemplateIds.has(item.template.id)) {
      seenTemplateIds.add(item.template.id);
      result.push({ ...item, quantity: 1 });
    }
  }
  return result;
};

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [isLoaded, setIsLoaded] = useState<boolean>(false);

  useEffect(() => {
    try {
      const saved =
        localStorage.getItem('you_are_mine_cart') ||
        localStorage.getItem('ink_ivory_cart') ||
        localStorage.getItem('cardly_cart');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const clean = deduplicateCart(parsed);
          setCart(clean);
          localStorage.setItem('you_are_mine_cart', JSON.stringify(clean));
          localStorage.setItem('ink_ivory_cart', JSON.stringify(clean));
        }
      }
    } catch {
      // fallback
    } finally {
      setIsLoaded(true);
    }

    // Live Sync: Fetch real-time admin-managed prices from /api/templates
    fetch('/api/templates', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.data)) {
          const liveTemplates: Template[] = data.data;
          const priceMap = new Map<string, Template>();
          liveTemplates.forEach((t) => {
            priceMap.set(t.id, t);
            priceMap.set(t.slug, t);
            if (t.liveDemoUrl) priceMap.set(t.liveDemoUrl, t);
          });

          // Sync active cart items with real-time admin prices & titles
          setCart((prev) =>
            prev.map((item) => {
              const live =
                priceMap.get(item.template.id) ||
                priceMap.get(item.template.slug) ||
                (item.template.liveDemoUrl && priceMap.get(item.template.liveDemoUrl));
              if (live && live.price !== undefined && live.price !== item.template.price) {
                return {
                  ...item,
                  template: {
                    ...item.template,
                    price: live.price,
                    title: live.title || item.template.title,
                    isFree: live.price === 0,
                  },
                };
              }
              return item;
            })
          );
        }
      })
      .catch((err) => console.error('CartContext templates sync error:', err));
  }, []);

  // Sync to localStorage whenever cart changes (including when emptied!)
  useEffect(() => {
    if (!isLoaded) return;
    try {
      localStorage.setItem('you_are_mine_cart', JSON.stringify(cart));
      localStorage.setItem('ink_ivory_cart', JSON.stringify(cart));
      localStorage.removeItem('cardly_cart');
    } catch {}
  }, [cart, isLoaded]);

  const addToCart = (
    template: Template,
    customization?: EditableFields,
    designConfig?: DesignConfig,
    draftId?: string,
    customizedId?: string
  ) => {
    setCart((prev) => {
      // Find if this item already exists in the cart (by customizedId, draftId, or template.id)
      const existingIndex = prev.findIndex(
        (item) =>
          (customizedId && item.customizedId === customizedId) ||
          (draftId && item.draftId && item.draftId === draftId) ||
          item.template.id === template.id
      );

      let nextCart: CartItem[];

      if (existingIndex >= 0) {
        // Update existing item in-place!
        const existing = prev[existingIndex];
        const updatedItem: CartItem = {
          ...existing,
          template,
          customization: customization || template.defaultFields,
          designConfig: designConfig || template.designConfig,
          draftId: draftId || existing.draftId,
          quantity: 1,
        };
        nextCart = [...prev];
        nextCart[existingIndex] = updatedItem;
      } else {
        // Add new unique item to cart
        const newItem: CartItem = {
          template,
          customization: customization || template.defaultFields,
          designConfig: designConfig || template.designConfig,
          customizedId:
            customizedId || `cart-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          quantity: 1,
          draftId,
        };
        nextCart = [...prev, newItem];
      }

      try {
        localStorage.setItem('you_are_mine_cart', JSON.stringify(nextCart));
        localStorage.setItem('ink_ivory_cart', JSON.stringify(nextCart));
      } catch {}
      return nextCart;
    });

    trackFunnelEvent({
      eventName: 'AddToCart',
      contentIds: [template.id],
      contentName: template.title,
      contentCategory: template.occasion,
      value: Number(template.price ?? 299),
      currency: 'INR',
    });
  };

  const removeFromCart = (customizedId: string) => {
    setCart((prev) => {
      const nextCart = prev.filter((item) => item.customizedId !== customizedId);
      try {
        localStorage.setItem('you_are_mine_cart', JSON.stringify(nextCart));
        localStorage.setItem('ink_ivory_cart', JSON.stringify(nextCart));
      } catch {}
      return nextCart;
    });
  };

  const updateItemDraftId = (customizedId: string | undefined, draftId: string, templateId?: string) => {
    if (!draftId) return;
    setCart((prev) => {
      const nextCart = prev.map((item) =>
        (customizedId && item.customizedId === customizedId) ||
        (!customizedId && templateId && item.template.id === templateId)
          ? { ...item, draftId }
          : item
      );
      try {
        localStorage.setItem('you_are_mine_cart', JSON.stringify(nextCart));
        localStorage.setItem('ink_ivory_cart', JSON.stringify(nextCart));
      } catch {}
      return nextCart;
    });
  };

  const clearCart = () => {
    setCart([]);
    try {
      localStorage.setItem('you_are_mine_cart', JSON.stringify([]));
      localStorage.setItem('ink_ivory_cart', JSON.stringify([]));
      localStorage.removeItem('cardly_cart');
    } catch {}
  };

  const applyCoupon = (code: string) => {
    const normalized = code.trim().toUpperCase();
    if (normalized === 'INK10' || normalized === 'INKIVORY10' || normalized === 'IVORY10' || normalized === 'CARDLY10' || normalized === 'WELCOME10') {
      setAppliedCoupon(normalized);
      setDiscountPercent(10);
      return true;
    }
    if (normalized === 'WEDDING20' || normalized === 'SAVE20') {
      setAppliedCoupon(normalized);
      setDiscountPercent(20);
      return true;
    }
    return false;
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setDiscountPercent(0);
  };

  const totalRaw = cart.reduce((sum, item) => sum + item.template.price, 0);
  const discount = Math.round((totalRaw * discountPercent) / 100);
  const totalPrice = Math.max(0, totalRaw - discount);
  const totalItems = cart.length;

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateItemDraftId,
        clearCart,
        totalPrice,
        totalItems,
        discount,
        appliedCoupon,
        applyCoupon,
        removeCoupon,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within a CartProvider');
  return context;
};

