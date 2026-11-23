import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';

type Method = 'email' | 'phone';

interface AuthScreenProps {
  onSuccess?: () => void;
  onSwitchToPassword?: () => void;
}

export default function AuthScreen({ onSuccess, onSwitchToPassword }: AuthScreenProps) {
  const { loginWithOtpSession } = useAuth();
  const [method, setMethod] = useState<Method>('email');
  const [identifier, setIdentifier] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const timerRef = useRef<any>(null);

  useEffect(() => {
    if (cooldown > 0) {
      timerRef.current = setTimeout(() => setCooldown((c) => c - 1), 1000);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [cooldown]);

  const normalizedIdentifier = identifier.trim();

  const sendOTP = async () => {
    setErrorMessage(null);
    setStatusMessage(null);

    if (!normalizedIdentifier) {
      setErrorMessage(
        method === 'email' ? 'Please enter your email address' : 'Please enter your mobile number'
      );
      return;
    }

    if (method === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedIdentifier)) {
      setErrorMessage('Please enter a valid email address (e.g., patient@example.com)');
      return;
    }

    const phone = normalizedIdentifier.replace(/[\s()-]/g, '');
    if (method === 'phone') {
      const formattedPhone = phone.startsWith('+') ? phone : `+91${phone}`;
      if (!/^\+[1-9]\d{9,14}$/.test(formattedPhone)) {
        setErrorMessage('Enter valid 10-digit mobile number or international format (+919876543210)');
        return;
      }
    }

    setLoading(true);
    try {
      const targetPhone = phone.startsWith('+') ? phone : `+91${phone}`;
      const { error } = await supabase.auth.signInWithOtp(
        method === 'email'
          ? {
              email: normalizedIdentifier.toLowerCase(),
              options: { shouldCreateUser: true },
            }
          : {
              phone: targetPhone,
              options: { shouldCreateUser: true },
            }
      );

      if (error) throw error;

      setOtpSent(true);
      setCooldown(30);
      setStatusMessage(
        method === 'email'
          ? `6-digit verification code sent to ${normalizedIdentifier.toLowerCase()}`
          : `6-digit SMS verification code sent to ${targetPhone}`
      );
    } catch (error: any) {
      setErrorMessage(error.message || 'Unable to dispatch verification code. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  const verifyOTP = async () => {
    setErrorMessage(null);
    if (!/^\d{6}$/.test(otp.trim())) {
      setErrorMessage('Please enter the complete 6-digit verification code');
      return;
    }

    setLoading(true);
    try {
      const phone = normalizedIdentifier.replace(/[\s()-]/g, '');
      const targetPhone = phone.startsWith('+') ? phone : `+91${phone}`;

      const { data, error } = await supabase.auth.verifyOtp(
        method === 'email'
          ? {
              email: normalizedIdentifier.toLowerCase(),
              token: otp.trim(),
              type: 'email',
            }
          : {
              phone: targetPhone,
              token: otp.trim(),
              type: 'sms',
            }
      );

      if (error) throw error;
      if (!data.session) throw new Error('Authentication session could not be established.');

      // Sync into AuthContext
      if (loginWithOtpSession) {
        await loginWithOtpSession(data.session);
      }

      setOtp('');
      setStatusMessage('Verification successful. Welcome to Rebuild Up.');
      if (onSuccess) onSuccess();
    } catch (error: any) {
      setErrorMessage(error.message || 'Verification failed. Please check the code.');
    } finally {
      setLoading(false);
    }
  };

  const changeMethod = (next: Method) => {
    if (loading) return;
    setMethod(next);
    setIdentifier('');
    setOtp('');
    setOtpSent(false);
    setErrorMessage(null);
    setStatusMessage(null);
    setCooldown(0);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.keyboardContainer}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          {/* Brand Header */}
          <View style={styles.headerRow}>
            <View style={styles.badgePill}>
              <Text style={styles.badgeText}>CLINICAL ACCESS</Text>
            </View>
            {onSwitchToPassword && (
              <TouchableOpacity onPress={onSwitchToPassword} style={styles.altLinkBtn}>
                <Text style={styles.altLinkText}>Password login</Text>
              </TouchableOpacity>
            )}
          </View>

          <Text style={styles.brand}>REBUILD UP</Text>
          <Text style={styles.heading}>Your health journey starts here.</Text>
          <Text style={styles.subtitle}>
            Sign in securely using a verified one-time passcode. No password needed.
          </Text>

          {/* Authentication Channel Tabs */}
          <View style={styles.tabs}>
            <TouchableOpacity
              style={[styles.tab, method === 'email' && styles.activeTab]}
              onPress={() => changeMethod('email')}
              disabled={loading}
            >
              <Text style={[styles.tabText, method === 'email' && styles.activeTabText]}>
                Email OTP (Instant)
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, method === 'phone' && styles.activeTab]}
              onPress={() => changeMethod('phone')}
              disabled={loading}
            >
              <Text style={[styles.tabText, method === 'phone' && styles.activeTabText]}>
                Mobile SMS (+91)
              </Text>
            </TouchableOpacity>
          </View>

          {/* Status Notices */}
          {errorMessage && (
            <View style={styles.errorBanner}>
              <Text style={styles.errorBannerText}>{errorMessage}</Text>
            </View>
          )}

          {statusMessage && (
            <View style={styles.successBanner}>
              <Text style={styles.successBannerText}>{statusMessage}</Text>
            </View>
          )}

          {/* Step 1: Destination Identifier */}
          <Text style={styles.label}>
            {method === 'email' ? 'Registered Email Address' : 'Indian Mobile Number'}
          </Text>
          <TextInput
            style={[styles.input, otpSent && styles.inputDisabled]}
            placeholder={method === 'email' ? 'patient@example.com' : '+91 98765 43210'}
            placeholderTextColor="#68736B"
            value={identifier}
            onChangeText={(t) => {
              setIdentifier(t);
              setErrorMessage(null);
            }}
            keyboardType={method === 'email' ? 'email-address' : 'phone-pad'}
            autoCapitalize="none"
            editable={!otpSent && !loading}
          />

          {/* Step 2: 6-Digit OTP */}
          {otpSent && (
            <View style={styles.otpBlock}>
              <View style={styles.otpHeaderRow}>
                <Text style={styles.label}>6-Digit Verification Code</Text>
                <TouchableOpacity
                  onPress={() => {
                    setOtpSent(false);
                    setOtp('');
                  }}
                  disabled={loading}
                >
                  <Text style={styles.changeContactText}>Change {method}</Text>
                </TouchableOpacity>
              </View>
              <TextInput
                style={styles.otpInput}
                placeholder="• • • • • •"
                placeholderTextColor="#68736B"
                value={otp}
                onChangeText={(val) => {
                  const cleaned = val.replace(/\D/g, '').slice(0, 6);
                  setOtp(cleaned);
                  setErrorMessage(null);
                }}
                keyboardType="number-pad"
                maxLength={6}
                autoFocus
              />
            </View>
          )}

          {/* Action Button */}
          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            disabled={loading}
            onPress={otpSent ? verifyOTP : sendOTP}
          >
            {loading ? (
              <ActivityIndicator color="#0E4334" />
            ) : (
              <Text style={styles.buttonText}>
                {otpSent ? 'Verify Code & Sign In' : 'Send Verification Code'}
              </Text>
            )}
          </TouchableOpacity>

          {/* Resend Cooldown */}
          {otpSent && (
            <View style={styles.resendContainer}>
              {cooldown > 0 ? (
                <Text style={styles.cooldownText}>Resend code in {cooldown}s</Text>
              ) : (
                <TouchableOpacity onPress={sendOTP} disabled={loading}>
                  <Text style={styles.resendText}>Didn't receive code? Resend OTP</Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Security Assurance */}
          <View style={styles.footerRow}>
            <Text style={styles.footerText}>
              256-bit encrypted medical identity · Cloudflare D1 protected
            </Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardContainer: {
    flex: 1,
    backgroundColor: '#0A0E0C',
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#0A0E0C',
  },
  card: {
    backgroundColor: '#121915',
    borderRadius: 20,
    padding: 28,
    borderWidth: 1,
    borderColor: '#1D2A23',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 24,
    elevation: 8,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  badgePill: {
    backgroundColor: 'rgba(118, 214, 161, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(118, 214, 161, 0.3)',
  },
  badgeText: {
    color: '#76D6A1',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  altLinkBtn: {
    paddingVertical: 4,
  },
  altLinkText: {
    color: '#A0B2A6',
    fontSize: 13,
    textDecorationLine: 'underline',
  },
  brand: {
    color: '#76D6A1',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 3,
    marginBottom: 6,
  },
  heading: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  subtitle: {
    color: '#9EAEA2',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 24,
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#1A241F',
    borderRadius: 12,
    padding: 4,
    marginBottom: 20,
    gap: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  activeTab: {
    backgroundColor: '#27521E',
  },
  tabText: {
    color: '#8A998E',
    fontSize: 13,
    fontWeight: '600',
  },
  activeTabText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  errorBanner: {
    backgroundColor: 'rgba(186, 26, 26, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(186, 26, 26, 0.4)',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  errorBannerText: {
    color: '#FFB4AB',
    fontSize: 13,
    lineHeight: 18,
  },
  successBanner: {
    backgroundColor: 'rgba(39, 82, 30, 0.3)',
    borderWidth: 1,
    borderColor: 'rgba(118, 214, 161, 0.4)',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  successBannerText: {
    color: '#BDF0AB',
    fontSize: 13,
    lineHeight: 18,
  },
  label: {
    color: '#E0E7E2',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 4,
  },
  input: {
    backgroundColor: '#1A241F',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#26342D',
    marginBottom: 16,
  },
  inputDisabled: {
    opacity: 0.6,
    backgroundColor: '#141C18',
  },
  otpBlock: {
    marginTop: 8,
  },
  otpHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  changeContactText: {
    color: '#76D6A1',
    fontSize: 12,
    fontWeight: '600',
  },
  otpInput: {
    backgroundColor: '#1A241F',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 22,
    color: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#76D6A1',
    textAlign: 'center',
    letterSpacing: 8,
    fontWeight: '700',
    marginBottom: 16,
  },
  button: {
    backgroundColor: '#76D6A1',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
    shadowColor: '#76D6A1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 4,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#0A2617',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  resendContainer: {
    alignItems: 'center',
    marginTop: 18,
  },
  cooldownText: {
    color: '#7D8D82',
    fontSize: 13,
  },
  resendText: {
    color: '#76D6A1',
    fontSize: 13,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  footerRow: {
    marginTop: 28,
    borderTopWidth: 1,
    borderTopColor: '#1A241F',
    paddingTop: 16,
    alignItems: 'center',
  },
  footerText: {
    color: '#657469',
    fontSize: 11,
    textAlign: 'center',
    letterSpacing: 0.2,
  },
});
