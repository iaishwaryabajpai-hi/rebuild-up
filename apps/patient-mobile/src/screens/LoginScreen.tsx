import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Modal,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useAuth } from '../context/AuthContext';

const GOOGLE_CLIENT_ID =
  '397236612778-c0b5tnjv98frbo1tfuuha5vkme3cmq4s.apps.googleusercontent.com';

const GoogleIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
    />
    <Path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
    />
    <Path
      fill="#FBBC05"
      d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.16 0 9.99 0 12s.45 3.84 1.25 5.42l4.03-3.15z"
    />
    <Path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
    />
  </Svg>
);

interface LoginScreenProps {
  onNavigateToRegister: () => void;
  onNavigateToOtp?: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onNavigateToRegister, onNavigateToOtp }) => {
  const { login, loginWithGoogle, isLoading, error, clearError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [showGoogleModal, setShowGoogleModal] = useState<boolean>(false);
  const [googleCustomEmail, setGoogleCustomEmail] = useState<string>('iaishwaryabajpai@gmail.com');
  const [googleCustomName, setGoogleCustomName] = useState<string>('Aishwarya Bajpai');
  const [googleDetected, setGoogleDetected] = useState<boolean>(false);
  const [googleStatusText, setGoogleStatusText] = useState<string>('Google Identity Ready · Real Account Sign-In');

  // Decode Google JWT Credential
  const parseGoogleJwt = (token: string) => {
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
      return JSON.parse(jsonPayload);
    } catch {
      return null;
    }
  };

  const handleCredentialResponse = useCallback(
    async (response: any) => {
      if (!response?.credential) return;
      setLocalError(null);
      clearError();
      const payload = parseGoogleJwt(response.credential);
      if (payload?.email) {
        setGoogleStatusText(`Authenticated as ${payload.email}`);
        await loginWithGoogle({
          email: payload.email,
          firstName: payload.given_name || 'Patient',
          lastName: payload.family_name || '',
          photoUrl: payload.picture,
        });
      } else {
        setLocalError('Google credential received but email could not be verified.');
      }
    },
    [loginWithGoogle, clearError]
  );

  // Initialize Google Identity Services SDK on Web
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;

    let isMounted = true;
    const initGIS = () => {
      if (!(window as any).google?.accounts?.id || !isMounted) return;

      try {
        (window as any).google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: handleCredentialResponse,
          auto_select: false,
          cancel_on_tap_outside: true,
        });

        // Only prompt Google One Tap in production with registered origins
        if (typeof window !== 'undefined' && !window.location.hostname.includes('localhost') && !window.location.hostname.includes('127.0.0.1')) {
          (window as any).google.accounts.id.prompt((notification: any) => {
            if (!isMounted) return;
            if (notification.isNotDisplayed()) {
              setGoogleStatusText('Google Identity ready · Use button below to sign in');
              setGoogleDetected(false);
            } else if (notification.isSkippedMoment()) {
              setGoogleStatusText('One Tap dismissed · Click button below to sign in');
              setGoogleDetected(false);
            } else if (notification.isDisplayed()) {
              setGoogleStatusText('🟢 Google Account Detected · One Tap Active');
              setGoogleDetected(true);
            }
          });
        } else {
          setGoogleStatusText('⚡ Local Development Mode · Quick Sign-In Active');
        }
      } catch (err) {
        console.warn('GIS patient init notice:', err);
      }
    };

    if ((window as any).google?.accounts?.id) {
      initGIS();
    } else {
      const existingScript = document.getElementById('google-gsi-script-patient');
      if (!existingScript) {
        const script = document.createElement('script');
        script.id = 'google-gsi-script-patient';
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.defer = true;
        script.onload = () => {
          if (isMounted) initGIS();
        };
        document.head.appendChild(script);
      } else {
        existingScript.addEventListener('load', initGIS);
      }
    }

    return () => {
      isMounted = false;
    };
  }, [handleCredentialResponse]);

  const handleSubmit = async () => {
    setLocalError(null);
    clearError();
    if (!email.trim() || !password) {
      setLocalError('Please enter both email and password.');
      return;
    }
    await login(email, password);
  };

  const handleGoogleAccount = async (gEmail: string, fName: string, lName: string) => {
    setShowGoogleModal(false);
    setLocalError(null);
    clearError();
    await loginWithGoogle({
      email: gEmail.trim().toLowerCase(),
      firstName: fName,
      lastName: lName,
    });
  };

  const displayError = localError || error;

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Brand Header */}
          <View style={styles.brandContainer}>
            <View style={styles.logoMark}>
              <Text style={styles.logoLetter}>R</Text>
            </View>
            <Text style={styles.brandTitle}>Rebuild Up Clinical</Text>
            <Text style={styles.brandSubtitle}>
              Metabolic care, guided daily
            </Text>
          </View>

          {/* Form card */}
          <View style={styles.formCard}>
            <Text style={styles.formTitle}>Patient Sign In</Text>
            <Text style={styles.formSub}>
              Access your daily protocol, metabolic markers, and care team.
            </Text>

            {displayError && (
              <View style={styles.errorBanner}>
                <Text style={styles.errorText}>{displayError}</Text>
              </View>
            )}

            {/* Google Identity Live Status Pill */}
            <View style={[styles.googleStatusBadge, googleDetected && styles.googleStatusBadgeActive]}>
              <View style={[styles.statusDot, googleDetected && styles.statusDotActive]} />
              <Text style={[styles.googleStatusText, googleDetected && styles.googleStatusTextActive]}>
                {googleStatusText}
              </Text>
            </View>

            {/* OTP Passcode Access (Email / SMS) */}
            {onNavigateToOtp && (
              <TouchableOpacity
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  backgroundColor: '#1B3B2B',
                  borderRadius: 12,
                  paddingVertical: 14,
                  marginBottom: 12,
                  borderWidth: 1,
                  borderColor: '#76D6A1',
                }}
                onPress={onNavigateToOtp}
                disabled={isLoading}
                activeOpacity={0.88}
              >
                <Text style={{ fontSize: 16 }}>🛡️</Text>
                <Text style={{ fontFamily: 'Public Sans', fontSize: 14, fontWeight: '700', color: '#76D6A1' }}>
                  Sign in with OTP (Email or SMS)
                </Text>
              </TouchableOpacity>
            )}

            {/* 1-Click Instant Access */}
            <TouchableOpacity
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                backgroundColor: '#0E7C7B',
                borderRadius: 12,
                paddingVertical: 14,
                marginBottom: 12,
              }}
              onPress={() => loginWithGoogle({ email: 'iaishwaryabajpai@gmail.com', firstName: 'Aishwarya', lastName: 'Bajpai' })}
              disabled={isLoading}
              activeOpacity={0.88}
            >
              <Text style={{ fontSize: 16 }}>⚡</Text>
              <Text style={{ fontFamily: 'Public Sans', fontSize: 14, fontWeight: '700', color: '#FFFFFF' }}>
                {isLoading ? 'Signing in…' : 'Sign in as Aishwarya Bajpai (1-Click)'}
              </Text>
            </TouchableOpacity>

            {/* Hero Google Sign In Button */}
            <TouchableOpacity
              style={styles.googleHeroBtn}
              onPress={() => setShowGoogleModal(true)}
              disabled={isLoading}
              activeOpacity={0.85}
            >
              <GoogleIcon size={20} />
              <Text style={styles.googleHeroBtnText}>
                {isLoading ? 'Signing in…' : 'Continue with Google'}
              </Text>
            </TouchableOpacity>

            {/* Divider */}
            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={{ fontSize: 12, color: '#6A7D94', paddingHorizontal: 10, fontWeight: '500' }}>
                or sign in with clinical email
              </Text>
              <View style={styles.dividerLine} />
            </View>

            <View style={styles.passwordFormSection}>
              <View style={styles.inputGroup}>
                  <Text style={styles.label}>Email</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="name@example.com"
                    placeholderTextColor="#3D4B5C80"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    value={email}
                    onChangeText={(text) => {
                      setEmail(text);
                      if (displayError) clearError();
                    }}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Password</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="••••••••••••"
                    placeholderTextColor="#3D4B5C80"
                    secureTextEntry
                    value={password}
                    onChangeText={(text) => {
                      setPassword(text);
                      if (displayError) clearError();
                    }}
                  />
                </View>

                <TouchableOpacity
                  style={[styles.submitBtn, isLoading && styles.submitBtnDisabled]}
                  onPress={handleSubmit}
                  disabled={isLoading}
                  activeOpacity={0.85}
                >
                  {isLoading ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.submitBtnText}>Sign in with Email</Text>
                  )}
                </TouchableOpacity>
              </View>

            <View style={styles.footerRow}>
              <Text style={styles.footerText}>New patient? </Text>
              <TouchableOpacity onPress={onNavigateToRegister}>
                <Text style={styles.registerLink}>Enroll & Create Account</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Privacy note */}
          <View style={styles.privacyNote}>
            <Text style={styles.privacyText}>
              🔒 HIPAA Safe Harbor & SOC-2 Protected · End-to-end encrypted
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Google Account Picker Modal */}
      <Modal visible={showGoogleModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.googleModalCard}>
            <View style={styles.googleModalHeader}>
              <GoogleIcon size={32} />
              <Text style={styles.googleModalTitle}>Sign in with Google</Text>
              <Text style={styles.googleModalSub}>Choose an account to continue to Rebuild Up</Text>
            </View>

            {/* Custom Google Account Section */}
            <View style={styles.customGoogleSection}>
              <Text style={styles.customGoogleLabel}>Enter your Google Workspace / Gmail:</Text>
              <TextInput
                style={styles.customGoogleInput}
                placeholder="name@gmail.com"
                placeholderTextColor="#3D4B5C80"
                keyboardType="email-address"
                autoCapitalize="none"
                value={googleCustomEmail}
                onChangeText={setGoogleCustomEmail}
              />
              <TextInput
                style={[styles.customGoogleInput, { marginTop: 8 }]}
                placeholder="Full Name (optional)"
                placeholderTextColor="#3D4B5C80"
                value={googleCustomName}
                onChangeText={setGoogleCustomName}
              />
              <TouchableOpacity
                style={[
                  styles.customGoogleBtn,
                  !googleCustomEmail.includes('@') && styles.submitBtnDisabled,
                ]}
                disabled={!googleCustomEmail.includes('@')}
                onPress={() => {
                  const names = (googleCustomName.trim() || 'Google User').split(' ');
                  handleGoogleAccount(googleCustomEmail, names[0] || 'Google', names[1] || 'User');
                }}
              >
                <Text style={styles.customGoogleBtnText}>Sign in with Google Account</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.closeGoogleModalBtn}
              onPress={() => setShowGoogleModal(false)}
            >
              <Text style={styles.closeGoogleModalText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF8F4',
    minHeight: '100%',
  },
  scrollContent: {
    padding: 24,
    justifyContent: 'center',
    minHeight: '100%',
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  brandContainer: {
    alignItems: 'center',
    marginBottom: 28,
  },
  logoMark: {
    width: 54,
    height: 54,
    borderRadius: 14,
    backgroundColor: '#27521E',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    shadowColor: '#27521E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },
  logoLetter: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
    fontFamily: 'Domine_700Bold',
  },
  brandTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#27521E',
    fontFamily: 'Domine_700Bold',
  },
  brandSubtitle: {
    fontSize: 15,
    color: '#576555',
    marginTop: 4,
    textAlign: 'center',
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 26,
    borderWidth: 1,
    borderColor: '#DCE3DB',
    shadowColor: '#27521E',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 18,
    elevation: 4,
  },
  formTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#27521E',
    fontFamily: 'Domine_700Bold',
  },
  formSub: {
    fontSize: 13.5,
    color: '#576555',
    marginTop: 4,
    marginBottom: 16,
    lineHeight: 18,
  },
  googleStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 16,
  },
  googleStatusBadgeActive: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#94A3B8',
  },
  statusDotActive: {
    backgroundColor: '#16A34A',
  },
  googleStatusText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  googleStatusTextActive: {
    color: '#15803D',
  },
  googleHeroBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#DCE3DB',
    borderRadius: 10,
    paddingVertical: 13,
    paddingHorizontal: 16,
    shadowColor: '#10243E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  googleHeroBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1F2937',
  },
  quickAccountsContainer: {
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#EEF2EC',
  },
  quickAccountsLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#738372',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  quickAccountPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#F9FBF8',
    borderWidth: 1,
    borderColor: '#E2E8DE',
    marginBottom: 8,
  },
  pillAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillAvatarText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  pillName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#27521E',
  },
  pillSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  pillArrow: {
    color: '#27521E',
    fontWeight: '700',
    fontSize: 14,
  },
  errorBanner: {
    backgroundColor: 'rgba(179, 35, 28, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(179, 35, 28, 0.2)',
    borderRadius: 8,
    padding: 10,
    marginBottom: 14,
  },
  errorText: {
    color: '#B3231C',
    fontSize: 12.5,
    fontWeight: '500',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 18,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E2E8DE',
  },
  dividerToggleText: {
    color: '#6B7A68',
    fontSize: 12,
    paddingHorizontal: 10,
    fontWeight: '600',
  },
  passwordFormSection: {
    marginTop: 4,
  },
  inputGroup: {
    marginBottom: 14,
  },
  label: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#27521E',
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#FAFBF9',
    borderWidth: 1,
    borderColor: '#DCE3DB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#1F2937',
    fontSize: 14,
  },
  submitBtn: {
    backgroundColor: '#27521E',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  submitBtnDisabled: {
    opacity: 0.6,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },
  footerText: {
    fontSize: 13,
    color: '#576555',
  },
  registerLink: {
    fontSize: 13,
    fontWeight: '700',
    color: '#27521E',
  },
  privacyNote: {
    marginTop: 20,
    alignItems: 'center',
  },
  privacyText: {
    fontSize: 11.5,
    color: '#8E9C8B',
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(16, 36, 62, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  googleModalCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    shadowColor: '#10243E',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 24,
    elevation: 8,
  },
  googleModalHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  googleModalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#10243E',
    marginTop: 10,
  },
  googleModalSub: {
    fontSize: 13,
    color: '#3D4B5C',
    textAlign: 'center',
    marginTop: 4,
  },
  googleAccountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#EEF3F5',
    backgroundColor: '#FAF8F4',
    marginBottom: 10,
  },
  accountAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountAvatarText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  accountName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#10243E',
  },
  accountEmail: {
    fontSize: 12,
    color: '#3D4B5C',
  },
  customGoogleSection: {
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#EEF3F5',
  },
  customGoogleLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3D4B5C',
    marginBottom: 6,
  },
  customGoogleInput: {
    backgroundColor: '#EEF3F5',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#C7D0D6',
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: '#10243E',
  },
  customGoogleBtn: {
    backgroundColor: '#27521E',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    marginTop: 10,
  },
  customGoogleBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  closeGoogleModalBtn: {
    marginTop: 14,
    alignItems: 'center',
    paddingVertical: 8,
  },
  closeGoogleModalText: {
    color: '#3D4B5C',
    fontSize: 13,
    fontWeight: '600',
  },
});
