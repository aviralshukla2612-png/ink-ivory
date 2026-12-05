import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Universal Storage Wrapper
 * - Uses expo-secure-store (with Keystore error self-healing) for small secrets/tokens on Native
 * - Uses AsyncStorage for large non-secret JSON stores (cart/favorites) to avoid Android's 2048-byte SecureStore limit
 * - Uses localStorage on Web
 */
export const Storage = {
  async getItemAsync(key) {
    if (Platform.OS === 'web') {
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          return window.localStorage.getItem(key);
        }
      } catch {
        return null;
      }
      return null;
    }
    try {
      return await SecureStore.getItemAsync(key);
    } catch (e) {
      console.warn(`[Storage] SecureStore get failed for ${key}, clearing corrupted key:`, e?.message);
      try {
        await SecureStore.deleteItemAsync(key);
      } catch {
        // Ignore cleanup errors
      }
      return null;
    }
  },

  async setItemAsync(key, value) {
    if (Platform.OS === 'web') {
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.setItem(key, value);
        }
      } catch {
        // Ignore web storage errors
      }
      return;
    }
    try {
      return await SecureStore.setItemAsync(key, String(value ?? ''));
    } catch (e) {
      console.warn(`[Storage] SecureStore set failed for ${key}:`, e?.message);
    }
  },

  async deleteItemAsync(key) {
    if (Platform.OS === 'web') {
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.removeItem(key);
        }
      } catch {
        // Ignore web storage errors
      }
      return;
    }
    try {
      return await SecureStore.deleteItemAsync(key);
    } catch (e) {
      console.warn(`[Storage] SecureStore delete failed for ${key}:`, e?.message);
    }
  },

  async getUnencryptedItemAsync(key) {
    if (Platform.OS === 'web') {
      return this.getItemAsync(key);
    }
    try {
      return await AsyncStorage.getItem(key);
    } catch {
      return null;
    }
  },

  async setUnencryptedItemAsync(key, value) {
    if (Platform.OS === 'web') {
      return this.setItemAsync(key, value);
    }
    try {
      await AsyncStorage.setItem(key, String(value ?? ''));
    } catch (e) {
      console.warn(`[Storage] AsyncStorage set failed for ${key}:`, e?.message);
    }
  },

  async deleteUnencryptedItemAsync(key) {
    if (Platform.OS === 'web') {
      return this.deleteItemAsync(key);
    }
    try {
      await AsyncStorage.removeItem(key);
    } catch {
      // Ignore cleanup errors
    }
  },
};

export default Storage;
