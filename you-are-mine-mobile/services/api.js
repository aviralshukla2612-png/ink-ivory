import axios from 'axios';
import { Storage } from './storage.service';
import { Config } from '../constants/config';

// Create Centralized Axios instance
export const apiClient = axios.create({
  baseURL: Config.API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

let pendingGuestTokenPromise = null;

function isSignedGuestToken(token) {
  return typeof token === 'string' && token.startsWith('gst_') && token.includes('.');
}

async function fetchServerSignedGuestToken() {
  if (!pendingGuestTokenPromise) {
    pendingGuestTokenPromise = axios
      .get(`${Config.API_BASE_URL}/api/user/me`, {
        timeout: 10000,
        headers: {
          Accept: 'application/json',
          'x-platform': 'mobile-expo',
        },
      })
      .then(async (res) => {
        const signed =
          res?.data?.signedGuestToken ||
          res?.headers?.['x-guest-token'] ||
          '';
        if (isSignedGuestToken(signed)) {
          await Storage.setItemAsync(Config.STORAGE_KEYS.GUEST_TOKEN, signed);
          return signed;
        }
        return null;
      })
      .catch(() => null)
      .finally(() => {
        pendingGuestTokenPromise = null;
      });
  }
  return pendingGuestTokenPromise;
}

function isPublicReadRequest(config) {
  const method = String(config?.method || 'get').toLowerCase();
  const url = String(config?.url || '');
  if (method !== 'get') return false;
  return (
    url.startsWith('/api/templates') ||
    url.startsWith('/api/music') ||
    url.startsWith('/api/app/config') ||
    url.startsWith('/api/pricing/quote')
  );
}

// Request Interceptor: Attach server-signed x-guest-token and x-platform headers
apiClient.interceptors.request.use(
  async (config) => {
    try {
      let guestToken = await Storage.getItemAsync(Config.STORAGE_KEYS.GUEST_TOKEN);
      if (!isSignedGuestToken(guestToken) && !isPublicReadRequest(config)) {
        const fetched = await fetchServerSignedGuestToken();
        if (fetched) guestToken = fetched;
      }
      if (isSignedGuestToken(guestToken)) {
        config.headers['x-guest-token'] = guestToken;
      }
      config.headers['x-platform'] = 'mobile-expo';
    } catch (e) {
      console.warn('Storage error in request interceptor:', e);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Persist refreshed signed guest tokens and normalize errors
apiClient.interceptors.response.use(
  async (response) => {
    try {
      const refreshedToken =
        response?.headers?.['x-guest-token'] ||
        response?.data?.signedGuestToken;
      if (isSignedGuestToken(refreshedToken)) {
        await Storage.setItemAsync(Config.STORAGE_KEYS.GUEST_TOKEN, refreshedToken);
      }
    } catch {
      // Ignore storage persistence errors
    }
    return response.data;
  },
  (error) => {
    const errorMsg =
      error.response?.data?.error ||
      error.response?.data?.message ||
      error.message ||
      'An unexpected error occurred';
    return Promise.reject(new Error(errorMsg));
  }
);

export default apiClient;
