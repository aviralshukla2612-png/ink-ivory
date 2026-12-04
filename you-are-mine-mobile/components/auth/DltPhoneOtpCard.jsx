import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { CheckCircle2, KeyRound, Phone, ShieldCheck } from 'lucide-react-native';
import { Colors } from '../../constants/colors';
import { useAuthStore } from '../../store/auth.store';

/**
 * Shared TRAI DLT SMS OTP verification card used in both Checkout and Profile.
 */
export function DltPhoneOtpCard({
  title = 'Delivery & DLT SMS Verification',
  subtitle = 'Verify your mobile number via DLT SMS OTP to receive your live invitation link and access your account.',
  customerName = 'Customer',
  phone = '',
  onPhoneChange,
  verifiedPhone = '',
  onVerified,
  otpValue = '',
  onOtpChange,
  externalError = '',
  showSignOut = false,
  onSignOut,
  style,
}) {
  const { requestOtp, confirmOtp, isAuthenticated, customer } = useAuthStore();

  const storedDigits = customer?.phone ? String(customer.phone).replace(/\D/g, '').slice(-10) : '';
  const initialVerified = verifiedPhone || (isAuthenticated && storedDigits.length === 10 ? storedDigits : '');

  const [otpSent, setOtpSent] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [localError, setLocalError] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [localVerifiedPhone, setLocalVerifiedPhone] = useState(initialVerified);

  const effectiveVerifiedPhone = verifiedPhone || localVerifiedPhone;
  const cleanPhone = String(phone || '').replace(/\D/g, '').slice(-10);
  const isCurrentPhoneVerified = cleanPhone.length === 10 && effectiveVerifiedPhone === cleanPhone;

  useEffect(() => {
    if (resendTimer <= 0) return;
    const t = setTimeout(() => setResendTimer((prev) => prev - 1), 1000);
    return () => clearTimeout(t);
  }, [resendTimer]);

  const handleSendOtp = async () => {
    if (cleanPhone.length !== 10) {
      setLocalError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    setLocalError('');
    setStatusNote('');
    setSendingOtp(true);

    try {
      const res = await requestOtp(cleanPhone, customerName || 'Customer');
      if (res?.success) {
        setOtpSent(true);
        setResendTimer(30);
        setStatusNote(res.message || `OTP sent via DLT SMS to +91 ${cleanPhone}`);
      } else {
        setLocalError(res?.error || 'Could not dispatch OTP. Please try again.');
      }
    } catch (err) {
      setLocalError(err?.message || 'Failed to send DLT OTP. Please check connection.');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    const cleanOtp = String(otpValue || '').replace(/\D/g, '').slice(0, 4);
    if (cleanPhone.length !== 10) {
      setLocalError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (cleanOtp.length < 4) {
      setLocalError('Enter the 4-digit OTP code received via SMS.');
      return;
    }

    setLocalError('');
    setVerifyingOtp(true);
    try {
      const res = await confirmOtp(cleanPhone, cleanOtp);
      if (res?.success) {
        setLocalVerifiedPhone(cleanPhone);
        setStatusNote('Mobile number verified via DLT SMS.');
        if (typeof onVerified === 'function') {
          onVerified(cleanPhone);
        }
      } else {
        setLocalError(res?.error || 'Invalid OTP code. Please try again.');
      }
    } catch (err) {
      setLocalError(err?.message || 'OTP verification failed.');
    } finally {
      setVerifyingOtp(false);
    }
  };

  const displayError = externalError || localError;

  return (
    <View style={[styles.card, style]}>
      <View style={styles.headerRow}>
        <Phone size={16} color={Colors.primary} />
        <Text style={styles.title}>{title}</Text>
      </View>

      <Text style={styles.subtitle}>{subtitle}</Text>

      <View style={[styles.inputRow, displayError ? styles.inputRowError : null]}>
        <View style={styles.countryBadge}>
          <Text style={styles.countryBadgeText}>+91</Text>
        </View>
        <TextInput
          style={styles.phoneInput}
          placeholder="10-digit mobile number"
          placeholderTextColor="#A89B92"
          keyboardType="phone-pad"
          maxLength={10}
          editable={!isCurrentPhoneVerified}
          value={cleanPhone}
          onChangeText={(val) => {
            const cleaned = val.replace(/\D/g, '').slice(-10);
            if (onPhoneChange) onPhoneChange(cleaned);
            if (localError) setLocalError('');
          }}
        />
        {isCurrentPhoneVerified ? (
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.changeBtn}
            onPress={() => {
              setLocalVerifiedPhone('');
              setOtpSent(false);
              setStatusNote('');
              if (onOtpChange) onOtpChange('');
              if (onVerified) onVerified('');
            }}
            activeOpacity={0.7}
          >
            <Text style={styles.changeBtnText}>Change</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            accessibilityRole="button"
            style={[
              styles.sendOtpBtn,
              (sendingOtp || (otpSent && resendTimer > 0)) && styles.sendOtpBtnDisabled,
            ]}
            onPress={handleSendOtp}
            disabled={sendingOtp || (otpSent && resendTimer > 0)}
            activeOpacity={0.8}
          >
            {sendingOtp ? (
              <ActivityIndicator size="small" color={Colors.champagneGold} />
            ) : (
              <Text style={styles.sendOtpBtnText}>
                {otpSent ? (resendTimer > 0 ? `${resendTimer}s` : 'Resend') : 'Send OTP'}
              </Text>
            )}
          </TouchableOpacity>
        )}
      </View>

      {!isCurrentPhoneVerified && otpSent ? (
        <View style={styles.otpRow}>
          <View style={styles.otpInputWrap}>
            <KeyRound size={15} color={Colors.primary} />
            <TextInput
              style={styles.otpInput}
              placeholder="4-digit OTP"
              placeholderTextColor="#A89B92"
              keyboardType="number-pad"
              maxLength={4}
              value={otpValue}
              onChangeText={(val) => {
                const digits = val.replace(/\D/g, '').slice(0, 4);
                if (onOtpChange) onOtpChange(digits);
                if (localError) setLocalError('');
              }}
            />
          </View>

          <TouchableOpacity
            accessibilityRole="button"
            style={[styles.verifyBtn, verifyingOtp && styles.sendOtpBtnDisabled]}
            onPress={handleVerifyOtp}
            disabled={verifyingOtp}
            activeOpacity={0.8}
          >
            {verifyingOtp ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.verifyBtnText}>Verify OTP</Text>
            )}
          </TouchableOpacity>
        </View>
      ) : null}

      {displayError ? <Text style={styles.errorText}>{displayError}</Text> : null}
      {statusNote && !displayError ? <Text style={styles.statusText}>{statusNote}</Text> : null}

      <View style={styles.footerRow}>
        {isCurrentPhoneVerified ? (
          <>
            <CheckCircle2 size={15} color="#2E6B3F" />
            <Text style={styles.verifiedText}>Mobile verified via DLT SMS (+91 {cleanPhone})</Text>
            {showSignOut && typeof onSignOut === 'function' ? (
              <TouchableOpacity onPress={onSignOut} activeOpacity={0.7}>
                <Text style={styles.signOutText}>Sign Out</Text>
              </TouchableOpacity>
            ) : null}
          </>
        ) : (
          <>
            <ShieldCheck size={14} color="#2E6B3F" />
            <Text style={styles.noticeText}>
              Protected by TRAI DLT SMS verification. Link is delivered after payment.
            </Text>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  title: {
    fontFamily: 'serif',
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 17,
    marginBottom: 12,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: 12,
    backgroundColor: '#FAF7F2',
    overflow: 'hidden',
  },
  inputRowError: {
    borderColor: '#C92A2A',
  },
  countryBadge: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: '#F3ECE0',
    borderRightWidth: 1,
    borderRightColor: Colors.border,
  },
  countryBadgeText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  phoneInput: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  sendOtpBtn: {
    backgroundColor: Colors.deepBurgundy,
    paddingHorizontal: 14,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 88,
  },
  sendOtpBtnDisabled: {
    opacity: 0.6,
  },
  sendOtpBtnText: {
    color: Colors.champagneGold,
    fontSize: 12,
    fontWeight: '700',
  },
  changeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  changeBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  otpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 10,
  },
  otpInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: '#FAF7F2',
  },
  otpInput: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 4,
    color: Colors.textPrimary,
  },
  verifyBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 100,
  },
  verifyBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  errorText: {
    fontSize: 11,
    color: '#C92A2A',
    fontWeight: '600',
    marginTop: 7,
  },
  statusText: {
    fontSize: 11,
    color: '#2E6B3F',
    fontWeight: '600',
    marginTop: 7,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.divider,
  },
  noticeText: {
    fontSize: 11,
    color: '#2E6B3F',
    fontWeight: '500',
    flex: 1,
  },
  verifiedText: {
    fontSize: 11,
    color: '#2E6B3F',
    fontWeight: '700',
    flex: 1,
  },
  signOutText: {
    fontSize: 11,
    color: '#C92A2A',
    fontWeight: '700',
  },
});
