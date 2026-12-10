import { Storage } from './storage.service';
import { apiClient } from './api';
import { Config } from '../constants/config';

export const AuthService = {
  /**
   * Retrieves or fetches a server-signed guest token from Storage / API.
   */
  async getOrCreateGuestToken() {
    try {
      let token = await Storage.getItemAsync(Config.STORAGE_KEYS.GUEST_TOKEN);
      if (token && token.startsWith('gst_') && token.includes('.')) {
        return token;
      }
      const res = await apiClient.get('/api/user/me');
      if (res?.signedGuestToken) {
        await Storage.setItemAsync(Config.STORAGE_KEYS.GUEST_TOKEN, res.signedGuestToken);
        return res.signedGuestToken;
      }
      token = await Storage.getItemAsync(Config.STORAGE_KEYS.GUEST_TOKEN);
      return token || '';
    } catch (e) {
      return '';
    }
  },

  /**
   * Checks whether the user has completed the onboarding flow.
   */
  async isOnboardingCompleted() {
    try {
      const val = await Storage.getItemAsync(Config.STORAGE_KEYS.ONBOARDING_COMPLETED);
      return val === 'true';
    } catch (e) {
      return false;
    }
  },

  /**
   * Marks onboarding as completed.
   */
  async setOnboardingCompleted() {
    try {
      await Storage.setItemAsync(Config.STORAGE_KEYS.ONBOARDING_COMPLETED, 'true');
    } catch (e) {
      console.warn('Failed to persist onboarding status:', e);
    }
  },

  /**
   * Dispatches real DLT SMS OTP to customer's 10-digit phone number.
   */
  async sendOtp(phone, name = 'Customer') {
    const cleanedPhone = phone.replace(/\D/g, '').slice(-10);
    return await apiClient.post(
      '/api/auth/send-otp',
      {
        phone: cleanedPhone,
        name,
      },
      {
        headers: {
          'x-otp-digits': '6',
        },
      }
    );
  },

  /**
   * Verifies OTP code and binds session.
   */
  async verifyOtp(phone, otp) {
    const cleanedPhone = (phone || '').replace(/\D/g, '').slice(-10);
    try {
      const response = await apiClient.post('/api/auth/verify-otp', {
        phone: cleanedPhone,
        otp,
      });

      if (response && response.success) {
        const sessionData = {
          phone: cleanedPhone ? `+91 ${cleanedPhone}` : '',
          verifiedAt: new Date().toISOString(),
        };
        await Storage.setItemAsync(
          Config.STORAGE_KEYS.CUSTOMER_SESSION,
          JSON.stringify(sessionData)
        );
        if (response.verificationToken) {
          await Storage.setItemAsync(
            Config.STORAGE_KEYS.OTP_PROOF_TOKEN,
            response.verificationToken
          );
        }
      }
      return response;
    } catch (e) {
      throw e;
    }
  },

  /**
   * Retrieves customer profile from server.
   */
  async getProfile() {
    return await apiClient.get('/api/user/me');
  },

  /**
   * Logs out the customer and clears session storage.
   */
  async logout() {
    try {
      await Storage.deleteItemAsync(Config.STORAGE_KEYS.CUSTOMER_SESSION);
      await Storage.deleteItemAsync(Config.STORAGE_KEYS.OTP_PROOF_TOKEN);
    } catch (e) {
      console.warn('Logout cleanup notice:', e);
    }
  },
};

export default AuthService;
