import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { CheckCircle2, Clock, Phone, RotateCw, ShieldCheck } from 'lucide-react-native';
import { Colors } from '../../constants/colors';
import { useAuthStore } from '../../store/auth.store';

/**
 * Shared TRAI DLT SMS OTP verification card with 4-box OTP input, live timer,
 * and Resend OTP action (matching website checkout).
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
  const [focusedIndex, setFocusedIndex] = useState(-1);

  const otpRefs = [useRef(null), useRef(null), useRef(null), useRef(null), useRef(null), useRef(null)];

  const effectiveVerifiedPhone = verifiedPhone || localVerifiedPhone;
  const cleanPhone = String(phone || '').replace(/\D/g, '').slice(-10);
  const isCurrentPhoneVerified = cleanPhone.length === 10 && effectiveVerifiedPhone === cleanPhone;

  const paddedOtp = String(otpValue || '').replace(/\D/g, '').slice(0, 6);
  const otpDigits = [0, 1, 2, 3, 4, 5].map((i) => paddedOtp[i] || '');

  useEffect(() => {
    if (resendTimer <= 0) return;
    const t = setTimeout(() => setResendTimer((prev) => prev - 1), 1000);
    return () => clearTimeout(t);
  }, [resendTimer]);

  const setJoinedDigits = (digitsArr) => {
    const joined = digitsArr.join('').slice(0, 6);
    if (onOtpChange) onOtpChange(joined);
  };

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
        setResendTimer(60);
        setStatusNote(res.message || `OTP sent via DLT SMS to +91 ${cleanPhone}`);
        setTimeout(() => {
          otpRefs[0].current?.focus();
        }, 120);
      } else {
        setLocalError(res?.error || 'Could not dispatch OTP. Please try again.');
      }
    } catch (err) {
      setLocalError(err?.message || 'Failed to send DLT OTP. Please check connection.');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleResendOtp = () => {
    if (resendTimer > 0 || sendingOtp) return;
    setJoinedDigits(['', '', '', '', '', '']);
    setLocalError('');
    handleSendOtp();
  };

  const handleBoxChange = (index, rawText) => {
    const cleaned = String(rawText || '').replace(/\D/g, '');
    if (localError) setLocalError('');

    if (!cleaned) {
      const next = [...otpDigits];
      next[index] = '';
      setJoinedDigits(next);
      return;
    }

    if (cleaned.length > 1) {
      const next = [...otpDigits];
      cleaned
        .slice(0, 6)
        .split('')
        .forEach((ch, offset) => {
          if (offset < 6) next[offset] = ch;
        });
      setJoinedDigits(next);
      const targetIdx = Math.min(cleaned.length - 1, 5);
      otpRefs[targetIdx].current?.focus();
      return;
    }

    const next = [...otpDigits];
    next[index] = cleaned;
    setJoinedDigits(next);

    if (index < 5) {
      otpRefs[index + 1].current?.focus();
    }
  };

  const handleBoxKeyPress = (index, e) => {
    if (e?.nativeEvent?.key === 'Backspace') {
      if (!otpDigits[index] && index > 0) {
        const next = [...otpDigits];
        next[index - 1] = '';
        setJoinedDigits(next);
        otpRefs[index - 1].current?.focus();
      }
    }
  };

  const handleVerifyOtp = async () => {
    const cleanOtp = paddedOtp;
    if (cleanPhone.length !== 10) {
      setLocalError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (cleanOtp.length < 6) {
      setLocalError('Please enter all 6 digits of the OTP sent via SMS.');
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
        setLocalError(res?.error || 'Incorrect OTP code. Please try again.');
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
              setResendTimer(0);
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
        <View style={styles.otpContainer}>
          <View style={styles.otpLabelRow}>
            <Text style={styles.otpLabel}>Verification Code (OTP)</Text>
            <TouchableOpacity
              onPress={() => {
                setOtpSent(false);
                setResendTimer(0);
                setJoinedDigits(['', '', '', '', '', '']);
              }}
              activeOpacity={0.7}
            >
              <Text style={styles.changeInlineText}>Edit Number</Text>
            </TouchableOpacity>
          </View>

          {/* 6-Box Individual Digit Input */}
          <View style={styles.otpBoxesRow}>
            {[0, 1, 2, 3, 4, 5].map((idx) => {
              const filled = Boolean(otpDigits[idx]);
              const isFocused = focusedIndex === idx;
              return (
                <TextInput
                  key={idx}
                  ref={otpRefs[idx]}
                  style={[
                    styles.otpBox,
                    filled && styles.otpBoxFilled,
                    isFocused && styles.otpBoxFocused,
                  ]}
                  value={otpDigits[idx]}
                  keyboardType="number-pad"
                  maxLength={6}
                  selectTextOnFocus={true}
                  onFocus={() => setFocusedIndex(idx)}
                  onBlur={() => setFocusedIndex(-1)}
                  onChangeText={(txt) => handleBoxChange(idx, txt)}
                  onKeyPress={(e) => handleBoxKeyPress(idx, e)}
                  accessibilityLabel={`OTP digit ${idx + 1}`}
                />
              );
            })}
          </View>

          {/* Full-Width Verify OTP Button */}
          <TouchableOpacity
            accessibilityRole="button"
            style={[
              styles.verifyBtnFull,
              (verifyingOtp || paddedOtp.length < 6) && styles.verifyBtnDisabled,
            ]}
            onPress={handleVerifyOtp}
            disabled={verifyingOtp || paddedOtp.length < 6}
            activeOpacity={0.85}
          >
            {verifyingOtp ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.verifyBtnText}>Verify OTP</Text>
            )}
          </TouchableOpacity>

          {/* Timer & Resend OTP Footer Row */}
          <View style={styles.resendRow}>
            <Text style={styles.resendPrompt}>Didn&apos;t receive code?</Text>
            {resendTimer > 0 ? (
              <View style={styles.timerBadge}>
                <Clock size={12} color="#8A5D18" />
                <Text style={styles.timerText}>Resend OTP in {resendTimer}s</Text>
              </View>
            ) : (
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.resendBtn}
                onPress={handleResendOtp}
                disabled={sendingOtp}
                activeOpacity={0.75}
              >
                <RotateCw size={12} color={Colors.primary} />
                <Text style={styles.resendBtnText}>Resend OTP</Text>
              </TouchableOpacity>
            )}
          </View>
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
    opacity: 0.55,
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
  otpContainer: {
    marginTop: 14,
    padding: 14,
    borderRadius: 14,
    backgroundColor: '#FAF7F2',
    borderWidth: 1,
    borderColor: '#EADEC8',
  },
  otpLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  otpLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  changeInlineText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#8A5D18',
    textDecorationLine: 'underline',
  },
  otpBoxesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 12,
  },
  otpBox: {
    width: 44,
    height: 52,
    borderRadius: 12,
    borderWidth: 1.8,
    borderColor: '#DFCEAF',
    backgroundColor: '#FFFFFF',
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  otpBoxFilled: {
    borderColor: '#8F6E3B',
    backgroundColor: '#FFFDF9',
  },
  otpBoxFocused: {
    borderColor: Colors.deepBurgundy,
    backgroundColor: '#FFFFFF',
  },
  verifyBtnFull: {
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifyBtnDisabled: {
    opacity: 0.5,
  },
  verifyBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
  },
  resendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  resendPrompt: {
    fontSize: 11.5,
    color: Colors.textSecondary,
  },
  timerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F3E8D2',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  timerText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#8A5D18',
  },
  resendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: '#F6ECEF',
    borderWidth: 1,
    borderColor: '#E6CDD5',
  },
  resendBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.primary,
  },
  errorText: {
    fontSize: 11,
    color: '#C92A2A',
    fontWeight: '600',
    marginTop: 8,
  },
  statusText: {
    fontSize: 11,
    color: '#2E6B3F',
    fontWeight: '600',
    marginTop: 8,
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
