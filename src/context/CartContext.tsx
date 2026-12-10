'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { CartItem, Template, EditableFields, DesignConfig } from '@/types';
import { templatesData } from '@/data/templates';
import { trackFunnelEvent } from '@/lib/marketing/pixel';

interface ApplyCouponResult {
  success: boolean;
  error?: string;
}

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
  applyingCoupon: boolean;
  applyCoupon: (code: string) => Promise<ApplyCouponResult>;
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
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [applyingCoupon, setApplyingCoupon] = useState<boolean>(false);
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
      const savedCoupon = sessionStorage.getItem('you_are_mine_applied_coupon');
      if (savedCoupon && savedCoupon.trim()) {
        setAppliedCoupon(savedCoupon.trim().toUpperCase());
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
    setAppliedCoupon(null);
    setDiscountAmount(0);
    try {
      localStorage.setItem('you_are_mine_cart', JSON.stringify([]));
      localStorage.setItem('ink_ivory_cart', JSON.stringify([]));
      localStorage.removeItem('cardly_cart');
      sessionStorage.removeItem('you_are_mine_applied_coupon');
    } catch {}
  };

  // Fetch authoritative server-side discount quote for the primary cart item
  const fetchLiveCouponQuote = async (
    code: string,
    templateId: string
  ): Promise<{ applied: boolean; couponCode?: string; discountRupees: number; error?: string }> => {
    const res = await fetch('/api/pricing/quote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      body: JSON.stringify({ templateId, couponCode: code }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success || !data?.quote) {
      return {
        applied: false,
        discountRupees: 0,
        error: data?.error || 'Unable to validate promo code right now.',
      };
    }
    const q = data.quote;
    if (q.couponApplied && q.discountPaise > 0) {
      const disc =
        typeof q.discountRupees === 'number'
          ? q.discountRupees
          : Math.round(Number(q.discountPaise || 0) / 100);
      return {
        applied: true,
        couponCode: q.couponCode || code,
        discountRupees: disc,
      };
    }
    return {
      applied: false,
      discountRupees: 0,
      error: q.couponError || `Promo code "${code}" is invalid or not eligible for this order.`,
    };
  };

  // Re-validate an active coupon dynamically whenever cart items or prices sync
  const primaryTemplateId = cart[0]?.template?.id || '';
  const primaryTemplatePrice = cart[0]?.template?.price ?? 0;
  useEffect(() => {
    if (!isLoaded) return;
    if (!appliedCoupon || !primaryTemplateId) {
      setDiscountAmount(0);
      if (!primaryTemplateId && appliedCoupon) {
        setAppliedCoupon(null);
        try {
          sessionStorage.removeItem('you_are_mine_applied_coupon');
        } catch {}
      }
      return;
    }

    let cancelled = false;
    fetchLiveCouponQuote(appliedCoupon, primaryTemplateId)
      .then((res) => {
        if (cancelled) return;
        if (res.applied) {
          setDiscountAmount(res.discountRupees);
        } else {
          setAppliedCoupon(null);
          setDiscountAmount(0);
          try {
            sessionStorage.removeItem('you_are_mine_applied_coupon');
          } catch {}
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [isLoaded, appliedCoupon, primaryTemplateId, primaryTemplatePrice]);

  const applyCoupon = async (code: string): Promise<ApplyCouponResult> => {
    const normalized = code.trim().toUpperCase();
    if (!normalized) {
      return { success: false, error: 'Please enter a promo code.' };
    }
    const targetTemplateId = cart[0]?.template?.id;
    if (!targetTemplateId) {
      return { success: false, error: 'Add an invitation to your cart before applying a promo code.' };
    }

    setApplyingCoupon(true);
    try {
      const result = await fetchLiveCouponQuote(normalized, targetTemplateId);
      if (result.applied) {
        const finalCode = result.couponCode || normalized;
        setAppliedCoupon(finalCode);
        setDiscountAmount(result.discountRupees);
        try {
          sessionStorage.setItem('you_are_mine_applied_coupon', finalCode);
        } catch {}
        return { success: true };
      }
      return {
        success: false,
        error: result.error || `Promo code "${normalized}" is invalid or inactive.`,
      };
    } catch {
      return { success: false, error: 'Network error validating promo code. Please try again.' };
    } finally {
      setApplyingCoupon(false);
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setDiscountAmount(0);
    try {
      sessionStorage.removeItem('you_are_mine_applied_coupon');
    } catch {}
  };

  const totalRaw = cart.reduce((sum, item) => sum + item.template.price, 0);
  const discount = appliedCoupon ? Math.min(totalRaw, Math.max(0, discountAmount)) : 0;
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
        applyingCoupon,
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

