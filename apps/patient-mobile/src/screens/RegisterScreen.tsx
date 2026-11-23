import React, { useState } from 'react';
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

interface RegisterScreenProps {
  onNavigateToLogin: () => void;
}

export const RegisterScreen: React.FC<RegisterScreenProps> = ({ onNavigateToLogin }) => {
  const { register, loginWithGoogle, isLoading, error, clearError } = useAuth();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setLocalError(null);
    clearError();

    if (!firstName.trim() || !lastName.trim()) {
      setLocalError('Please enter both your first and last name.');
      return;
    }
    if (!email.trim()) {
      setLocalError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setLocalError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setLocalError('Passwords do not match.');
      return;
    }

    await register(firstName, lastName, email, password);
  };

  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [googleModalEmail, setGoogleModalEmail] = useState('');
  const [googleModalFirst, setGoogleModalFirst] = useState('');
  const [googleModalLast, setGoogleModalLast] = useState('');

  const handleGoogleSignUp = async (gEmail: string, gFirst: string, gLast: string) => {
    setShowGoogleModal(false);
    setLocalError(null);
    clearError();
    if (!gEmail.trim() || !gEmail.includes('@')) {
      setLocalError('Please enter a valid Google email address.');
      return;
    }
    await loginWithGoogle({
      email: gEmail.trim().toLowerCase(),
      firstName: gFirst.trim() || firstName.trim() || 'Patient',
      lastName: gLast.trim() || lastName.trim() || '',
    });
  };

  const handleGoogleBtnPress = () => {
    if (email.trim().includes('@')) {
      handleGoogleSignUp(email, firstName, lastName);
    } else {
      setGoogleModalEmail(email);
      setGoogleModalFirst(firstName);
      setGoogleModalLast(lastName);
      setShowGoogleModal(true);
    }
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
            <View style={styles.logoBadge}>
              <Text style={styles.logoLetter}>R</Text>
            </View>
            <Text style={styles.brandTitle}>Rebuild Up Clinical</Text>
            <Text style={styles.brandSubtitle}>
              New Patient Onboarding & Protocol Enrollment
            </Text>
          </View>

          {/* Form Card */}
          <View style={styles.formCard}>
            <Text style={styles.formTitle}>Create Patient Account</Text>
            <Text style={styles.formSub}>
              Set up your profile to start receiving your customized clinical care plan.
            </Text>

            {/* Google One-Tap Register */}
            <TouchableOpacity
              style={styles.googleHeroBtn}
              onPress={handleGoogleBtnPress}
              disabled={isLoading}
              activeOpacity={0.85}
            >
              <GoogleIcon size={20} />
              <Text style={styles.googleHeroBtnText}>
                {isLoading ? 'Creating account…' : 'Sign up with Google'}
              </Text>
            </TouchableOpacity>

            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or continue with email</Text>
              <View style={styles.dividerLine} />
            </View>

            {displayError && (
              <View style={styles.errorBanner}>
                <Text style={styles.errorText}>⚠️ {displayError}</Text>
              </View>
            )}

            <View style={styles.row}>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.label}>First Name</Text>
                <TextInput
                  style={styles.input}
                  placeholder="First name"
                  placeholderTextColor="#3D4B5C80"
                  value={firstName}
                  onChangeText={(text) => {
                    setFirstName(text);
                    if (displayError) clearError();
                  }}
                />
              </View>

              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.label}>Last Name</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Last name"
                  placeholderTextColor="#3D4B5C80"
                  value={lastName}
                  onChangeText={(text) => {
                    setLastName(text);
                    if (displayError) clearError();
                  }}
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email Address</Text>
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
              <Text style={styles.label}>Password (8+ chars)</Text>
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

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Confirm Password</Text>
              <TextInput
                style={styles.input}
                placeholder="••••••••••••"
                placeholderTextColor="#3D4B5C80"
                secureTextEntry
                value={confirmPassword}
                onChangeText={(text) => {
                  setConfirmPassword(text);
                  if (displayError) clearError();
                }}
              />
            </View>

            <TouchableOpacity
              style={[styles.submitBtn, isLoading && styles.submitBtnDisabled]}
              onPress={handleSubmit}
              disabled={isLoading}
              activeOpacity={0.8}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitBtnText}>Complete Registration</Text>
              )}
            </TouchableOpacity>

            <View style={styles.footerRow}>
              <Text style={styles.footerText}>Already have an account? </Text>
              <TouchableOpacity onPress={onNavigateToLogin}>
                <Text style={styles.loginLink}>Sign In</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Google Account Registration Modal */}
      <Modal visible={showGoogleModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.googleModalCard}>
            <View style={styles.googleModalHeader}>
              <GoogleIcon size={32} />
              <Text style={styles.googleModalTitle}>Sign up with Google</Text>
              <Text style={styles.googleModalSub}>
                Enter your Google Workspace or Gmail to create your patient profile
              </Text>
            </View>

            <View style={styles.customGoogleSection}>
              <Text style={styles.customGoogleLabel}>Google Email Address:</Text>
              <TextInput
                style={styles.customGoogleInput}
                placeholder="name@gmail.com"
                placeholderTextColor="#3D4B5C80"
                keyboardType="email-address"
                autoCapitalize="none"
                value={googleModalEmail}
                onChangeText={setGoogleModalEmail}
              />
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                <TextInput
                  style={[styles.customGoogleInput, { flex: 1 }]}
                  placeholder="First Name"
                  placeholderTextColor="#3D4B5C80"
                  value={googleModalFirst}
                  onChangeText={setGoogleModalFirst}
                />
                <TextInput
                  style={[styles.customGoogleInput, { flex: 1 }]}
                  placeholder="Last Name"
                  placeholderTextColor="#3D4B5C80"
                  value={googleModalLast}
                  onChangeText={setGoogleModalLast}
                />
              </View>
              <TouchableOpacity
                style={[
                  styles.customGoogleBtn,
                  !googleModalEmail.includes('@') && styles.submitBtnDisabled,
                ]}
                disabled={!googleModalEmail.includes('@') || isLoading}
                onPress={() => handleGoogleSignUp(googleModalEmail, googleModalFirst, googleModalLast)}
              >
                <Text style={styles.customGoogleBtnText}>Continue with Google</Text>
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
    maxWidth: 440,
    alignSelf: 'center',
    width: '100%',
  },
  brandContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logoBadge: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#0E7C7B',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  logoLetter: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  brandTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#10243E',
    letterSpacing: -0.5,
    fontFamily: 'Fraunces',
  },
  brandSubtitle: {
    fontSize: 13,
    color: '#3D4B5C',
    marginTop: 4,
    textAlign: 'center',
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: '#C7D0D6',
    shadowColor: '#10243E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  formTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#10243E',
  },
  formSub: {
    fontSize: 13,
    color: '#3D4B5C',
    marginTop: 4,
    marginBottom: 16,
    lineHeight: 18,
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
    marginBottom: 16,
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
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#C7D0D6',
  },
  dividerText: {
    color: '#3D4B5C',
    fontSize: 12,
    paddingHorizontal: 10,
  },
  errorBanner: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    borderRadius: 8,
    padding: 10,
    marginBottom: 14,
  },
  errorText: {
    color: '#DC2626',
    fontSize: 13,
    fontWeight: '600',
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  inputGroup: {
    marginBottom: 12,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: '#10243E',
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#EEF3F5',
    borderWidth: 1,
    borderColor: '#C7D0D6',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: '#10243E',
    fontSize: 14,
  },
  submitBtn: {
    backgroundColor: '#0E7C7B',
    borderRadius: 20,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  submitBtnDisabled: {
    opacity: 0.6,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 18,
  },
  footerText: {
    fontSize: 13,
    color: '#3D4B5C',
  },
  loginLink: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0E7C7B',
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
    marginBottom: 16,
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
    lineHeight: 18,
  },
  customGoogleSection: {
    marginTop: 8,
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
    paddingVertical: 9,
    fontSize: 13,
    color: '#10243E',
  },
  customGoogleBtn: {
    backgroundColor: '#0E7C7B',
    borderRadius: 8,
    paddingVertical: 11,
    alignItems: 'center',
    marginTop: 14,
  },
  customGoogleBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  closeGoogleModalBtn: {
    marginTop: 14,
    alignItems: 'center',
    paddingVertical: 6,
  },
  closeGoogleModalText: {
    color: '#3D4B5C',
    fontSize: 13,
    fontWeight: '600',
  },
});
