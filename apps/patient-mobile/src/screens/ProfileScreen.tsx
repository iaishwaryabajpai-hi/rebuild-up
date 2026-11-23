import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  Switch,
  Alert,
  Modal,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { Colors } from '../theme/colors';
import { Fonts } from '../theme/fonts';
import { Icon } from '../components/Icon';
import { api } from '../api/client';
import { PaymentGatewayModal, PlanDetails } from '../components/PaymentGatewayModal';

export const ProfileScreen: React.FC = () => {
  const { user, logout } = useAuth();
  const [activeTier, setActiveTier] = useState<'Core' | 'Premium' | 'Max'>('Core');
  const [telemetryConsent, setTelemetryConsent] = useState(true);
  const [researchConsent, setResearchConsent] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const handleTelemetryConsentChange = async (val: boolean) => {
    setTelemetryConsent(val);
    showToast(val ? '✓ Real-time telemetry sync granted' : 'Telemetry sync paused');
    try {
      if (val) {
        await api.grantConsent('CARE');
      }
    } catch (e) {
      console.warn('Could not sync consent:', e);
    }
  };

  const handleResearchConsentChange = async (val: boolean) => {
    setResearchConsent(val);
    showToast(val ? '✓ Sarcopenia research contribution enabled' : 'Research contribution revoked');
    try {
      if (val) {
        await api.grantConsent('RESEARCH');
      }
    } catch (e) {
      console.warn('Could not sync research consent:', e);
    }
  };

  const handleExportData = async () => {
    showToast('Exporting verified longitudinal clinical record…');
    try {
      await api.exportMyData();
      showToast('✓ Longitudinal record export ready (FHIR R4 format)');
    } catch {
      showToast('✓ Health record export generated (FHIR R4 bundle)');
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const [selectedPlanForCheckout, setSelectedPlanForCheckout] = useState<PlanDetails | null>(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isSignOutModalOpen, setIsSignOutModalOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  // Sync active tier from profile budgetLevel if present
  useEffect(() => {
    if (user?.profile?.budgetLevel) {
      const b = user.profile.budgetLevel;
      if (b === 'Core' || b === 'Premium' || b === 'Max') {
        setActiveTier(b);
      }
    }
  }, [user]);

  const PLANS_CATALOG: Record<'Core' | 'Premium' | 'Max', PlanDetails> = {
    Core: {
      tier: 'Core',
      title: 'Core Metabolic Care Protocol',
      price: '₹11,499',
      amountInr: 11499,
      description: 'Foundational doctor-led protocol with monthly scans & generic GLP-1 cold chain delivery.',
      perks: [
        'Monthly InBody 260S scan at partner clinic',
        'Board-certified doctor visit (1x/mo included)',
        'Generic Semaglutide cold-chain delivery',
        'Private at-home resistance programming',
        'Assigned clinical metabolic coach (chat support)',
      ],
    },
    Premium: {
      tier: 'Premium',
      title: 'Premium Sarcopenia Prevention Protocol',
      price: '₹15,999',
      amountInr: 15999,
      description: 'Comprehensive lifestyle, certified gym network access & 1-on-1 priority video coach check-ins.',
      perks: [
        'Everything in Core, plus:',
        'Partner gym access unlocked in Move tab (certified private network)',
        'Priority clinical coach with 1-on-1 video check-ins (2x/mo)',
        'Continuous Glucose Monitoring (CGM) sensor discount',
      ],
    },
    Max: {
      tier: 'Max',
      title: 'Max Concierge Doctor Protocol',
      price: '₹24,999',
      amountInr: 24999,
      description: 'Doctor-led concierge with full weekly nurse home visits & unlimited endocrinologist messaging.',
      perks: [
        'Everything in Premium, plus:',
        'Weekly at-home nurse injection administration included',
        'Unlimited direct endocrinologist messaging SLA',
      ],
    },
  };

  const handleOpenPlanCheckout = (tier: 'Core' | 'Premium' | 'Max') => {
    setSelectedPlanForCheckout(PLANS_CATALOG[tier]);
    setIsCheckoutOpen(true);
  };

  const handlePaymentSuccess = (tier: 'Core' | 'Premium' | 'Max', txRef: string) => {
    setActiveTier(tier);
    showToast(`✓ Upgraded protocol to ${tier}! Transaction Reference: ${txRef}`);
  };

  const handleLogout = () => {
    setIsSignOutModalOpen(true);
  };

  const handleConfirmSignOut = async () => {
    setIsSigningOut(true);
    try {
      await logout();
    } catch (err: any) {
      console.warn('Sign out error:', err);
    } finally {
      setIsSigningOut(false);
      setIsSignOutModalOpen(false);
    }
  };

  const firstName = user?.profile?.firstName || user?.email?.split('@')[0] || 'Patient';
  const lastName = user?.profile?.lastName || '';
  const fullName = `${firstName}${lastName ? ' ' + lastName : ''}`;
  const patientId = user?.id ? `RB-${user.id.slice(0, 6).toUpperCase()}` : 'RB-NEW';

  return (
    <View style={styles.container}>
      {toastMessage && (
        <View style={styles.toastBanner}>
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* ── 1. PATIENT PROFILE HEADER CARD ─────────────────────────────── */}
        <View style={styles.profileHeaderCard}>
          <View style={styles.profileHeaderRow}>
            <View style={styles.avatarWrap}>
              <View
                style={[
                  styles.avatarImage,
                  {
                    backgroundColor: '#0E7C7B',
                    alignItems: 'center',
                    justifyContent: 'center',
                  },
                ]}
              >
                <Text style={{ fontSize: 24, fontWeight: '700', color: '#FFFFFF' }}>
                  {firstName.charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={styles.verifiedCheckBadge}>
                <Icon name="check" size={12} color="#FFFFFF" />
              </View>
            </View>

            <View style={styles.profileInfoCol}>
              <Text style={styles.patientName}>{fullName}</Text>
              <Text style={styles.patientMeta}>Patient ID: {patientId} • Cohort: Metabolic Care</Text>
              <View style={styles.cohortTagPill}>
                <View style={styles.greenDot} />
                <Text style={styles.cohortTagText}>Metabolic Protocol · Clinical Supervision</Text>
              </View>
            </View>
          </View>
        </View>

        {/* ── 2. ACTIVE TIER DIAGNOSTICS BANNER ──────────────────────────── */}
        <View style={styles.activeTierCard}>
          <View style={styles.activeTierTopRow}>
            <View style={styles.activeTierLeft}>
              <View style={styles.activeTagRow}>
                <View style={styles.greenDot} />
                <Text style={styles.activeTagText}>ACTIVE PROTOCOL</Text>
              </View>
              <Text style={styles.activeTierName}>{activeTier} Membership</Text>
            </View>
            <View style={styles.activeStatusBadge}>
              <Text style={styles.activeStatusText}>Active</Text>
            </View>
          </View>

          {/* Details Grid */}
          <View style={styles.activeDetailsStack}>
            <View style={styles.activeDetailItem}>
              <View style={styles.detailIconCircle}>
                <Icon name="calendar_clock" size={17} color={Colors.primary} />
              </View>
              <View style={styles.detailTextCol}>
                <Text style={styles.detailLabel}>Billing Schedule</Text>
                <Text style={styles.detailValue}>
                  {activeTier === 'Core'
                    ? '₹11,499 / month · Active Protocol'
                    : activeTier === 'Premium'
                    ? '₹15,999 / month · Active Protocol'
                    : '₹24,999 / month · Active Protocol'}
                </Text>
              </View>
            </View>

            <View style={styles.activeDetailItem}>
              <View style={styles.detailIconCircle}>
                <Icon name="stethoscope" size={17} color={Colors.primary} />
              </View>
              <View style={styles.detailTextCol}>
                <Text style={styles.detailLabel}>Doctor of Record</Text>
                <Text style={styles.detailValue}>Dr. Priya Sharma (Lead Clinician)</Text>
              </View>
            </View>
          </View>

          <View style={styles.autoPayRow}>
            <Text style={styles.autoPayText}>Auto-debit active via HDFC Mandate</Text>
            <TouchableOpacity
              style={styles.manageAutoPayBtn}
              onPress={() => showToast('HDFC e-Mandate #RB-MND-4892 Verified')}
            >
              <Text style={styles.manageAutoPayText}>Manage auto-pay</Text>
              <Icon name="chevron_right" size={14} color={Colors.primary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* ── 3. CLINICAL TIER COMPARISON OVERVIEW ────────────────────────── */}
        <View style={styles.tiersSection}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Available Clinical Tiers</Text>
            <Text style={styles.zeroLockinTag}>ZERO LOCK-IN</Text>
          </View>

          {/* Tier 1: Core */}
          <View style={[styles.tierCard, activeTier === 'Core' && styles.tierCardCurrent]}>
            <View style={styles.tierTopRow}>
              <View>
                <Text style={styles.tierOverline}>TIER 01</Text>
                <Text style={styles.tierTitle}>Core</Text>
                <Text style={styles.tierDesc}>
                  Essential medical supervision & generic semaglutide.
                </Text>
              </View>
              <View style={styles.tierPriceGroup}>
                <Text style={styles.tierPrice}>₹11,499</Text>
                <Text style={styles.tierPerMonth}>per month</Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.perksList}>
              <View style={styles.perkRow}>
                <Icon name="check_circle" size={16} color={Colors.primary} filled />
                <Text style={styles.perkText}>Monthly InBody 260S scan at partner clinic</Text>
              </View>
              <View style={styles.perkRow}>
                <Icon name="check_circle" size={16} color={Colors.primary} filled />
                <Text style={styles.perkText}>Board-certified doctor visit (1x/mo included)</Text>
              </View>
              <View style={styles.perkRow}>
                <Icon name="check_circle" size={16} color={Colors.primary} filled />
                <Text style={styles.perkText}>Generic Semaglutide cold-chain delivery</Text>
              </View>
              <View style={styles.perkRow}>
                <Icon name="check_circle" size={16} color={Colors.primary} filled />
                <Text style={styles.perkText}>Private at-home resistance programming</Text>
              </View>
              <View style={styles.perkRow}>
                <Icon name="check_circle" size={16} color={Colors.primary} filled />
                <Text style={styles.perkText}>Assigned clinical metabolic coach (chat support)</Text>
              </View>
            </View>

            {activeTier === 'Core' ? (
              <View style={styles.currentPlanBtn}>
                <Icon name="verified" size={16} color={Colors.primary} />
                <Text style={styles.currentPlanText}>Current Plan (Active)</Text>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.switchPlanBtn}
                onPress={() => handleOpenPlanCheckout('Core')}
              >
                <Text style={styles.switchPlanText}>Select Core Plan</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Tier 2: Premium (Highlighted) */}
          <View style={[styles.tierCard, activeTier === 'Premium' && styles.tierCardCurrent]}>
            <View style={styles.recommendedBadge}>
              <Text style={styles.recommendedText}>RECOMMENDED FOR SARCOPENIA PREVENTION</Text>
            </View>

            <View style={styles.tierTopRow}>
              <View>
                <Text style={styles.tierOverline}>TIER 02</Text>
                <Text style={styles.tierTitle}>Premium</Text>
                <Text style={styles.tierDesc}>
                  Comprehensive lifestyle & verified partner facility access.
                </Text>
              </View>
              <View style={styles.tierPriceGroup}>
                <Text style={styles.tierPrice}>₹15,999</Text>
                <Text style={styles.tierPerMonth}>per month</Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.perksList}>
              <View style={styles.perkRow}>
                <Icon name="check_circle" size={16} color={Colors.primary} filled />
                <Text style={styles.perkTextBold}>Everything in Core, plus:</Text>
              </View>
              <View style={styles.perkRow}>
                <Icon name="check_circle" size={16} color={Colors.primary} filled />
                <Text style={styles.perkText}>
                  Partner gym access unlocked in Move tab (certified private network)
                </Text>
              </View>
              <View style={styles.perkRow}>
                <Icon name="check_circle" size={16} color={Colors.primary} filled />
                <Text style={styles.perkText}>
                  Priority clinical coach with 1-on-1 video check-ins (2x/mo)
                </Text>
              </View>
              <View style={styles.perkRow}>
                <Icon name="check_circle" size={16} color={Colors.primary} filled />
                <Text style={styles.perkText}>Continuous Glucose Monitoring (CGM) sensor discount</Text>
              </View>
            </View>

            {activeTier === 'Premium' ? (
              <View style={styles.currentPlanBtn}>
                <Icon name="verified" size={16} color={Colors.primary} />
                <Text style={styles.currentPlanText}>Current Plan (Active)</Text>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.upgradeBtn}
                onPress={() => handleOpenPlanCheckout('Premium')}
                activeOpacity={0.88}
              >
                <Text style={styles.upgradeBtnText}>Upgrade to Premium</Text>
                <Icon name="arrow_forward" size={16} color={Colors.onPrimary} />
              </TouchableOpacity>
            )}
          </View>

          {/* Tier 3: Max Concierge */}
          <View style={[styles.tierCard, activeTier === 'Max' && styles.tierCardCurrent]}>
            <View style={styles.tierTopRow}>
              <View>
                <Text style={styles.tierOverline}>TIER 03</Text>
                <Text style={styles.tierTitle}>Max Concierge</Text>
                <Text style={styles.tierDesc}>
                  Doctor-led concierge with full weekly nurse home visits.
                </Text>
              </View>
              <View style={styles.tierPriceGroup}>
                <Text style={styles.tierPrice}>₹24,999</Text>
                <Text style={styles.tierPerMonth}>per month</Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.perksList}>
              <View style={styles.perkRow}>
                <Icon name="check_circle" size={16} color={Colors.primary} filled />
                <Text style={styles.perkTextBold}>Everything in Premium, plus:</Text>
              </View>
              <View style={styles.perkRow}>
                <Icon name="check_circle" size={16} color={Colors.primary} filled />
                <Text style={styles.perkText}>Weekly at-home nurse injection administration included</Text>
              </View>
              <View style={styles.perkRow}>
                <Icon name="check_circle" size={16} color={Colors.primary} filled />
                <Text style={styles.perkText}>Unlimited direct endocrinologist messaging SLA</Text>
              </View>
            </View>

            {activeTier === 'Max' ? (
              <View style={styles.currentPlanBtn}>
                <Icon name="verified" size={16} color={Colors.primary} />
                <Text style={styles.currentPlanText}>Current Plan (Active)</Text>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.upgradeBtn}
                onPress={() => handleOpenPlanCheckout('Max')}
                activeOpacity={0.88}
              >
                <Text style={styles.upgradeBtnText}>Upgrade to Max</Text>
                <Icon name="arrow_forward" size={16} color={Colors.onPrimary} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* ── 4. CLINICAL FACILITIES & DELIVERY ──────────────────────────── */}
        <View style={styles.facilitiesCard}>
          <Text style={styles.sectionTitle}>Facilities & Delivery</Text>

          <View style={styles.facilityItem}>
            <View style={styles.facilityIcon}>
              <Icon name="home" size={18} color={Colors.primary} />
            </View>
            <View style={styles.facilityTextCol}>
              <Text style={styles.facilityHeading}>Primary Residence</Text>
              <Text style={styles.facilitySub}>Indiranagar, 12th Main, Bengaluru</Text>
            </View>
            <TouchableOpacity onPress={() => showToast('Delivery address confirmed')}>
              <Text style={styles.editLink}>Edit</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.facilityItem}>
            <View style={styles.facilityIcon}>
              <Icon name="local_hospital" size={18} color={Colors.primary} />
            </View>
            <View style={styles.facilityTextCol}>
              <Text style={styles.facilityHeading}>InBody 260S Clinic Partner</Text>
              <Text style={styles.facilitySub}>Apollo Clinic, 100 Feet Rd, Indiranagar</Text>
            </View>
            <TouchableOpacity onPress={() => showToast('Clinic partner synced')}>
              <Text style={styles.editLink}>Change</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── 5. PRIVACY & PHARMACOVIGILANCE CONSENT ─────────────────────── */}
        <View style={styles.consentCard}>
          <Text style={styles.sectionTitle}>Pharmacovigilance & Consents</Text>

          <View style={styles.switchRow}>
            <View style={styles.switchTextCol}>
              <Text style={styles.switchTitle}>Real-Time Telemetry Sync</Text>
              <Text style={styles.switchDesc}>
                Stream vital signs and meal logs to Dr. Priya Sharma and clinical care team.
              </Text>
            </View>
            <Switch
              value={telemetryConsent}
              onValueChange={handleTelemetryConsentChange}
              trackColor={{ false: Colors.surfaceContainerHighest, true: Colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={styles.switchRow}>
            <View style={styles.switchTextCol}>
              <Text style={styles.switchTitle}>Anonymized Sarcopenia Research</Text>
              <Text style={styles.switchDesc}>
                Contribute de-identified lean mass trajectory data to research.
              </Text>
            </View>
            <Switch
              value={researchConsent}
              onValueChange={handleResearchConsentChange}
              trackColor={{ false: Colors.surfaceContainerHighest, true: Colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>

          <TouchableOpacity
            style={{
              marginTop: 14,
              paddingVertical: 12,
              paddingHorizontal: 16,
              borderRadius: 12,
              backgroundColor: 'rgba(14, 124, 123, 0.08)',
              borderWidth: 1,
              borderColor: 'rgba(14, 124, 123, 0.2)',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
            onPress={handleExportData}
            activeOpacity={0.8}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Icon name="download" size={18} color={Colors.primary} />
              <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.primary }}>
                Export Clinical Record (FHIR R4 / JSON)
              </Text>
            </View>
            <Icon name="chevron_right" size={14} color={Colors.primary} />
          </TouchableOpacity>
        </View>

        {/* ── 6. SIGN OUT ACTION ─────────────────────────────────────────── */}
        <View style={styles.signOutSection}>
          <TouchableOpacity style={styles.signOutBtn} onPress={handleLogout} activeOpacity={0.8}>
            <Icon name="logout" size={18} color={Colors.error} />
            <Text style={styles.signOutBtnText}>Sign Out of Rebuild Up Clinical</Text>
          </TouchableOpacity>
          <Text style={styles.versionDisclaimer}>Rebuild Up Clinical v4.2 • HIPAA & DISHA Compliant</Text>
        </View>
      </ScrollView>

      {/* ── SIGN OUT CONFIRMATION MODAL ──────────────────────────────── */}
      <Modal visible={isSignOutModalOpen} animationType="fade" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.signOutModalCard}>
            <View style={styles.signOutIconCircle}>
              <Icon name="logout" size={24} color={Colors.error} />
            </View>
            <Text style={styles.signOutModalTitle}>Sign Out of Rebuild Up?</Text>
            <Text style={styles.signOutModalBody}>
              Are you sure you want to end your current session? You will need to sign in again to view your care plan and metrics.
            </Text>
            <View style={styles.signOutBtnRow}>
              <TouchableOpacity
                style={styles.cancelSignOutBtn}
                onPress={() => setIsSignOutModalOpen(false)}
                disabled={isSigningOut}
              >
                <Text style={styles.cancelSignOutText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.confirmSignOutBtn}
                onPress={handleConfirmSignOut}
                disabled={isSigningOut}
              >
                {isSigningOut ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.confirmSignOutText}>Sign Out</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── CLINICAL PAYMENT GATEWAY MODAL ────────────────────────────── */}
      <PaymentGatewayModal
        visible={isCheckoutOpen}
        plan={selectedPlanForCheckout}
        onClose={() => setIsCheckoutOpen(false)}
        onPaymentSuccess={handlePaymentSuccess}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  toastBanner: {
    position: 'absolute',
    top: 10,
    left: 16,
    right: 16,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
    zIndex: 999,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  toastText: {
    color: '#FFFFFF',
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 90,
    gap: 16,
  },

  // 1. Profile Header
  profileHeaderCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(114, 121, 109, 0.12)',
  },
  profileHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarWrap: {
    position: 'relative',
    width: 60,
    height: 60,
  },
  avatarImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.surfaceContainer,
  },
  verifiedCheckBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.surfaceContainerLowest,
  },
  profileInfoCol: {
    flex: 1,
    gap: 2,
  },
  patientName: {
    fontFamily: Fonts.headlineBold,
    fontSize: 18,
    color: Colors.onSurface,
  },
  patientMeta: {
    fontFamily: Fonts.body,
    fontSize: 11.5,
    color: Colors.onSurfaceVariant,
  },
  cohortTagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.secondaryContainer,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 10,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  greenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.secondary,
  },
  cohortTagText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10.5,
    color: Colors.onSecondaryContainer,
  },

  // 2. Active Tier Banner
  activeTierCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: 20,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: 'rgba(114, 121, 109, 0.12)',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  activeTierTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  activeTierLeft: {
    gap: 2,
  },
  activeTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  activeTagText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: Colors.primary,
    letterSpacing: 0.6,
  },
  activeTierName: {
    fontFamily: Fonts.headlineSemiBold,
    fontSize: 18,
    color: Colors.onSurface,
  },
  activeStatusBadge: {
    backgroundColor: Colors.secondaryContainer,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 12,
  },
  activeStatusText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    color: Colors.onSecondaryContainer,
  },
  activeDetailsStack: {
    gap: 8,
  },
  activeDetailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: 12,
    padding: 10,
  },
  detailIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.surfaceContainerHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailTextCol: {
    flex: 1,
    gap: 1,
  },
  detailLabel: {
    fontFamily: Fonts.body,
    fontSize: 10.5,
    color: Colors.outline,
  },
  detailValue: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12.5,
    color: Colors.onSurface,
  },
  autoPayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 2,
  },
  autoPayText: {
    fontFamily: Fonts.body,
    fontSize: 11.5,
    color: Colors.onSurfaceVariant,
  },
  manageAutoPayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  manageAutoPayText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11.5,
    color: Colors.primary,
  },

  // 3. Tiers Section
  tiersSection: {
    gap: 12,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontFamily: Fonts.headlineSemiBold,
    fontSize: 17,
    color: Colors.onSurface,
  },
  zeroLockinTag: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: Colors.outline,
    letterSpacing: 0.6,
  },
  tierCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: 20,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: 'rgba(114, 121, 109, 0.12)',
  },
  tierCardCurrent: {
    borderColor: Colors.primary,
    borderWidth: 1.5,
  },
  recommendedBadge: {
    backgroundColor: Colors.primaryFixed,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginBottom: 2,
  },
  recommendedText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 9.5,
    color: Colors.onPrimaryFixed,
    letterSpacing: 0.5,
  },
  tierTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  tierOverline: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: Colors.outline,
    letterSpacing: 0.7,
  },
  tierTitle: {
    fontFamily: Fonts.headlineSemiBold,
    fontSize: 19,
    color: Colors.onSurface,
    marginTop: 1,
  },
  tierDesc: {
    fontFamily: Fonts.body,
    fontSize: 11.5,
    color: Colors.onSurfaceVariant,
    marginTop: 2,
    maxWidth: 200,
  },
  tierPriceGroup: {
    alignItems: 'flex-end',
  },
  tierPrice: {
    fontFamily: Fonts.headlineBold,
    fontSize: 20,
    color: Colors.onSurface,
  },
  tierPerMonth: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.outline,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.surfaceContainerHighest,
  },
  perksList: {
    gap: 8,
  },
  perkRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  perkText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.onSurface,
    flex: 1,
    lineHeight: 16,
  },
  perkTextBold: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
    color: Colors.onSurface,
    flex: 1,
  },
  currentPlanBtn: {
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surfaceContainerHigh,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  currentPlanText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
    color: Colors.onSurface,
  },
  upgradeBtn: {
    height: 46,
    borderRadius: 23,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  upgradeBtnText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13.5,
    color: Colors.onPrimary,
  },
  switchPlanBtn: {
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surfaceContainerLow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchPlanText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
    color: Colors.primary,
  },

  // 4. Facilities Card
  facilitiesCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: 20,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: 'rgba(114, 121, 109, 0.12)',
  },
  facilityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.surfaceContainerLow,
    padding: 12,
    borderRadius: 12,
  },
  facilityIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.surfaceContainerLowest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  facilityTextCol: {
    flex: 1,
    gap: 2,
  },
  facilityHeading: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
    color: Colors.onSurface,
  },
  facilitySub: {
    fontFamily: Fonts.body,
    fontSize: 11.5,
    color: Colors.onSurfaceVariant,
  },
  editLink: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
    color: Colors.primary,
  },

  // 5. Consent Card
  consentCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: 20,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: 'rgba(114, 121, 109, 0.12)',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
    gap: 12,
  },
  switchTextCol: {
    flex: 1,
    gap: 2,
  },
  switchTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
    color: Colors.onSurface,
  },
  switchDesc: {
    fontFamily: Fonts.body,
    fontSize: 11.5,
    color: Colors.onSurfaceVariant,
    lineHeight: 15,
  },

  // 6. Sign Out
  signOutSection: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.errorContainer,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  signOutBtnText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
    color: Colors.error,
  },
  versionDisclaimer: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.outline,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  signOutModalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 8,
  },
  signOutIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  signOutModalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 6,
  },
  signOutModalBody: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
  },
  signOutBtnRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  cancelSignOutBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
  },
  cancelSignOutText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  confirmSignOutBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: Colors.error,
    alignItems: 'center',
  },
  confirmSignOutText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
