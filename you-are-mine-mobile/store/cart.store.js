import { create } from 'zustand';
import { Storage } from '../services/storage.service';

const CART_STORAGE_KEY = 'yam_customer_cart';

function deduplicateItems(items) {
  if (!Array.isArray(items)) return [];
  const seen = new Set();
  const clean = [];
  for (const item of items) {
    const tplId = item?.template?.id;
    if (!tplId || seen.has(tplId)) continue;
    seen.add(tplId);
    clean.push(item);
  }
  return clean;
}

async function persistCart(items) {
  try {
    await Storage.setUnencryptedItemAsync(CART_STORAGE_KEY, JSON.stringify(items));
  } catch (e) {
    console.warn('Failed to persist cart:', e);
  }
}

export const useCartStore = create((set, get) => ({
  items: [],
  isLoaded: false,

  loadCart: async () => {
    try {
      let stored = await Storage.getUnencryptedItemAsync(CART_STORAGE_KEY);
      if (!stored) {
        // One-time migration from legacy SecureStore key
        const legacy = await Storage.getItemAsync(CART_STORAGE_KEY);
        if (legacy) {
          stored = legacy;
          await Storage.setUnencryptedItemAsync(CART_STORAGE_KEY, legacy);
          await Storage.deleteItemAsync(CART_STORAGE_KEY);
        }
      }
      if (stored) {
        const parsed = deduplicateItems(JSON.parse(stored));
        set({ items: parsed, isLoaded: true });
        return;
      }
      set({ items: [], isLoaded: true });
    } catch {
      set({ items: [], isLoaded: true });
    }
  },

  addToCart: async (template, options = {}) => {
    if (!template?.id) return;
    const current = get().items;
    const existingIdx = current.findIndex((i) => i.template?.id === template.id);

    let updated;
    if (existingIdx >= 0) {
      updated = [...current];
      updated[existingIdx] = {
        ...updated[existingIdx],
        template: { ...updated[existingIdx].template, ...template },
        draftId: options.draftId || updated[existingIdx].draftId || null,
      };
    } else {
      updated = [
        ...current,
        {
          customizedId: options.customizedId || `cart_${template.id}_${Date.now()}`,
          template,
          draftId: options.draftId || null,
          addedAt: new Date().toISOString(),
        },
      ];
    }

    set({ items: updated });
    await persistCart(updated);
  },

  removeFromCart: async (templateOrCustomizedId) => {
    const updated = get().items.filter(
      (item) =>
        item.customizedId !== templateOrCustomizedId &&
        item.template?.id !== templateOrCustomizedId
    );
    set({ items: updated });
    await persistCart(updated);
  },

  clearCart: async () => {
    set({ items: [] });
    await persistCart([]);
  },

  syncLivePrices: async (liveTemplates = []) => {
    if (!Array.isArray(liveTemplates) || liveTemplates.length === 0) return;
    const byId = new Map(liveTemplates.map((t) => [t.id, t]));
    const current = get().items;
    let changed = false;

    const updated = current.map((item) => {
      const live = byId.get(item.template?.id);
      if (!live) return item;
      if (live.price !== item.template?.price || live.title !== item.template?.title) {
        changed = true;
        return { ...item, template: { ...item.template, ...live } };
      }
      return item;
    });

    if (changed) {
      set({ items: updated });
      await persistCart(updated);
    }
  },

  isInCart: (templateId) => {
    return get().items.some((item) => item.template?.id === templateId);
  },
}));

export default useCartStore;
