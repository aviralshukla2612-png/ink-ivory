import { create } from 'zustand';
import { Storage } from '../services/storage.service';

const FAVORITES_STORAGE_KEY = 'yam_customer_favorites';

export const useFavoritesStore = create((set, get) => ({
  favorites: [],
  isLoaded: false,

  /**
   * Hydrates favorites from AsyncStorage (with one-time SecureStore migration) on launch.
   */
  loadFavorites: async () => {
    try {
      let stored = await Storage.getUnencryptedItemAsync(FAVORITES_STORAGE_KEY);
      if (!stored) {
        const legacy = await Storage.getItemAsync(FAVORITES_STORAGE_KEY);
        if (legacy) {
          stored = legacy;
          await Storage.setUnencryptedItemAsync(FAVORITES_STORAGE_KEY, legacy);
          await Storage.deleteItemAsync(FAVORITES_STORAGE_KEY);
        }
      }
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          set({ favorites: parsed, isLoaded: true });
          return;
        }
      }
      set({ favorites: [], isLoaded: true });
    } catch (e) {
      set({ favorites: [], isLoaded: true });
    }
  },

  /**
   * Toggles favorite status for a given template ID.
   */
  toggleFavorite: async (templateId) => {
    const current = get().favorites;
    const exists = current.includes(templateId);
    const updated = exists
      ? current.filter((id) => id !== templateId)
      : [...current, templateId];

    set({ favorites: updated });
    try {
      await Storage.setUnencryptedItemAsync(FAVORITES_STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.warn('Failed to persist favorites:', e);
    }
  },

  /**
   * Checks if a template is favorited.
   */
  isFavorite: (templateId) => {
    return get().favorites.includes(templateId);
  },
}));

export default useFavoritesStore;
