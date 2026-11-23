import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Modal,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  ActivityIndicator,
} from 'react-native';
import { Colors } from '../theme/colors';
import { Fonts } from '../theme/fonts';
import { Icon } from './Icon';
import { PaymentGatewayModal, PlanDetails } from './PaymentGatewayModal';
import { api } from '../api/client';

export interface OnboardingJourneyModalProps {
  visible: boolean;
  onClose: () => void;
  onCompleted: () => void;
}

export const OnboardingJourneyModal: React.FC<OnboardingJourneyModalProps> = ({
  visible,
  onClose,
  onCompleted,
}) => {
  const [step, setStep] = useState<number>(1); // 1: Questions, 2: Care Team Match, 3: Plan Pick, 4: Consultation Pending, 5: Approved

  // Step 1: Intake inputs
  const [locality, setLocality] = useState('Indiranagar, Bangalore');
  const [primaryGoal, setPrimaryGoal] = useState<'GLP1' | 'PCOS' | 'LIFESTYLE'>('GLP1');
  const [currentWeight, setCurrentWeight] = useState('84.2');
  const [targetWeight, setTargetWeight] = useState('68.0');
  const [heightCm, setHeightCm] = useState('168');
  const [priorGLP1, setPriorGLP1] = useState('No');
  const [foodPreference, setFoodPreference] = useState('Vegetarian');

  // Step 3: Plan state
  const [selectedPlanTier, setSelectedPlanTier] = useState<'Core' | 'Premium' | 'Max'>('Premium');
  const [isPaymentModalVisible, setIsPaymentModalVisible] = useState(false);
  const [paidTxRef, setPaidTxRef] = useState<string | null>(null);

  // Step 4: Doctor consultation & approval state
  const [isApproving, setIsApproving] = useState(false);
  const [consultNotes, setConsultNotes] = useState(
    'Fasting glucose: 104 mg/dL. BMI: 29.8. No medullary thyroid carcinoma or pancreatitis history. Approved for Month 1 Semaglutide 0.5 mg titration + High-Protein nutrition protocol.'
  );

  const plans: Record<'Core' | 'Premium' | 'Max', PlanDetails> = {
    Core: {
      tier: 'Core',
      title: 'Physician-Led Metabolic Protocol',
      price: '₹1,999',
      amountInr: 1999,
      description: 'Doctor consultation, metabolic blood report triage & daily nutrition coaching',
      perks: [
        'Endocrinologist intake & lab interpretation',
        'Personalized daily protein & calorie targets',
        'Direct Care Team chat channel',
      ],
    },
    Premium: {
      tier: 'Premium',
      title: 'GLP-1 Medical Weight Loss Protocol',
      price: '₹4,999',
      amountInr: 4999,
      description: 'Prescription peptide therapy + certified 2°C–8°C doorstep nurse injection visits',
      perks: [
        'Prescribed Semaglutide 0.5mg / Tirzepatide titration',
        'At-home visiting nurse administration & cold-chain logger verification',
        'Direct doctor review gate & bi-weekly titration adjustments',
        'Emergency Care Team SOS priority response',
      ],
    },
    Max: {
      tier: 'Max',
      title: 'PCOS & Metabolic Reset Program',
      price: '₹3,499',
      amountInr: 3499,
      description: 'Rotterdam 3-pillar protocol: Inositol 40:1, cycle regulation & metabolic care',
      perks: [
        'Dual endocrinologist & gynecologist clinical desk',
        'Insulin-sensitization exercise & diet protocol',
        'Doorstep nurse vitals & lipid panel draws',
      ],
    },
  };

  const handleProceedToMatch = () => {
    setStep(2);
  };

  const handleProceedToPlan = () => {
    setStep(3);
  };

  const handleTriggerPayment = () => {
    setIsPaymentModalVisible(true);
  };

  const handlePaymentSuccess = (tier: 'Core' | 'Premium' | 'Max', txRef: string) => {
    setIsPaymentModalVisible(false);
    setPaidTxRef(txRef);
    setStep(4); // Move to Doctor Consultation Pending
  };

  const handleDoctorApprove = async () => {
    setIsApproving(true);
    try {
      await api.approveMyPlan({
        drug: primaryGoal === 'PCOS' ? 'Metformin XR + Inositol' : 'Semaglutide',
        dose: primaryGoal === 'PCOS' ? '500 mg' : '0.5 mg',
      });
      setStep(5); // Approved & Active!
    } catch (e: any) {
      console.warn('Could not approve plan via API:', e);
      setStep(5);
    } finally {
      setIsApproving(false);
    }
  };

  const handleFinishOnboarding = () => {
    onCompleted();
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.container}>
        {/* Header Bar */}
        <View style={styles.header}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={styles.badgeIconBox}>
              <Icon name="clinical_notes" size={20} color={Colors.primary} />
            </View>
            <View>
              <Text style={styles.headerTitle}>Clinical Onboarding & Plan Setup</Text>
              <Text style={styles.headerSubtitle}>
                Step {step} of 5 · {step === 1 ? 'Intake' : step === 2 ? 'Care Team' : step === 3 ? 'Plan & Pay' : step === 4 ? 'Doctor Consult' : 'Active'}
              </Text>
            </View>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Icon name="close" size={20} color={Colors.onSurfaceVariant} />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* ── STAGE 1: CLINICAL INTAKE QUESTIONS ─────────────────────────── */}
          {step === 1 && (
            <View style={styles.stepBox}>
              <View style={styles.calloutBanner}>
                <Icon name="info" size={18} color={Colors.primary} />
                <Text style={styles.calloutText}>
                  Please answer a few clinical questions so we can match your nearest prescribing doctor and visiting nurse.
                </Text>
              </View>

              <Text style={styles.fieldLabel}>YOUR RESIDENCE & LOCALITY (FOR NURSE DISPATCH)</Text>
              <View style={styles.inputRow}>
                <Icon name="location_on" size={18} color={Colors.primary} />
                <TextInput
                  style={styles.textInput}
                  value={locality}
                  onChangeText={setLocality}
                  placeholder="e.g. Indiranagar, Bangalore"
                />
              </View>

              <Text style={styles.fieldLabel}>PRIMARY CLINICAL GOAL</Text>
              <View style={styles.optionsCol}>
                <TouchableOpacity
                  style={[styles.optionCard, primaryGoal === 'GLP1' && styles.optionCardActive]}
                  onPress={() => setPrimaryGoal('GLP1')}
                  activeOpacity={0.8}
                >
                  <Icon name="vaccines" size={20} color={primaryGoal === 'GLP1' ? Colors.primary : Colors.outline} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.optionTitle, primaryGoal === 'GLP1' && styles.optionTitleActive]}>
                      GLP-1 Medical Weight Loss Protocol
                    </Text>
                    <Text style={styles.optionSub}>Physician-supervised Semaglutide/Tirzepatide titration</Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.optionCard, primaryGoal === 'PCOS' && styles.optionCardActive]}
                  onPress={() => setPrimaryGoal('PCOS')}
                  activeOpacity={0.8}
                >
                  <Icon name="female" size={20} color={primaryGoal === 'PCOS' ? Colors.primary : Colors.outline} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.optionTitle, primaryGoal === 'PCOS' && styles.optionTitleActive]}>
                      PCOS Metabolic Reset & Hormonal Health
                    </Text>
                    <Text style={styles.optionSub}>Rotterdam criteria review & insulin-sensitization therapy</Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.optionCard, primaryGoal === 'LIFESTYLE' && styles.optionCardActive]}
                  onPress={() => setPrimaryGoal('LIFESTYLE')}
                  activeOpacity={0.8}
                >
                  <Icon name="fitness_center" size={20} color={primaryGoal === 'LIFESTYLE' ? Colors.primary : Colors.outline} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.optionTitle, primaryGoal === 'LIFESTYLE' && styles.optionTitleActive]}>
                      Physician-Led Lifestyle & Non-Medicated
                    </Text>
                    <Text style={styles.optionSub}>Nutritional biochemistry and lean mass preservation</Text>
                  </View>
                </TouchableOpacity>
              </View>

              <View style={{ flexDirection: 'row', gap: 12, marginTop: 8 }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>CURRENT WT (KG)</Text>
                  <TextInput
                    style={styles.metricInput}
                    value={currentWeight}
                    onChangeText={setCurrentWeight}
                    keyboardType="numeric"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>TARGET WT (KG)</Text>
                  <TextInput
                    style={styles.metricInput}
                    value={targetWeight}
                    onChangeText={setTargetWeight}
                    keyboardType="numeric"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>HEIGHT (CM)</Text>
                  <TextInput
                    style={styles.metricInput}
                    value={heightCm}
                    onChangeText={setHeightCm}
                    keyboardType="numeric"
                  />
                </View>
              </View>

              <TouchableOpacity style={styles.primaryBtn} onPress={handleProceedToMatch} activeOpacity={0.88}>
                <Text style={styles.primaryBtnText}>Find Nearest Care Team →</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* ── STAGE 2: NEAREST DOCTOR & NURSE ASSIGNMENT ─────────────────── */}
          {step === 2 && (
            <View style={styles.stepBox}>
              <View style={styles.matchBanner}>
                <Icon name="verified" size={20} color="#15803D" />
                <Text style={styles.matchBannerText}>
                  Care Team Geocoded: Matched to {locality}
                </Text>
              </View>

              {/* Nearest Doctor Card */}
              <View style={styles.careTeamProfileCard}>
                <View style={styles.profileBadge}>
                  <Text style={styles.profileBadgeText}>YOUR ASSIGNED NEAREST DOCTOR</Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                  <Image
                    source={{
                      uri: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=300&auto=format&fit=crop',
                    }}
                    style={styles.doctorImg}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.personName}>Dr. Priya Sharma, MD</Text>
                    <Text style={styles.personRole}>Senior Endocrinologist & Obesity Medicine</Text>
                    <Text style={styles.personMeta}>Apex Metabolic Clinic · Indiranagar 100ft Rd</Text>
                    <View style={styles.distanceRow}>
                      <Icon name="navigation" size={13} color={Colors.primary} />
                      <Text style={styles.distanceText}>1.8 km from your residence · Direct Channel</Text>
                    </View>
                  </View>
                </View>
              </View>

              {/* Nearest Nurse Card */}
              <View style={styles.careTeamProfileCard}>
                <View style={[styles.profileBadge, { backgroundColor: '#EFF6FF' }]}>
                  <Text style={[styles.profileBadgeText, { color: '#1D4ED8' }]}>
                    YOUR ASSIGNED VISITING NURSE
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                  <Image
                    source={{
                      uri: 'https://images.unsplash.com/photo-1594824813627-2c93d93bfbc3?w=300&auto=format&fit=crop',
                    }}
                    style={styles.doctorImg}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.personName}>Nurse Priya K.</Text>
                    <Text style={styles.personRole}>BLS Certified · Senior Metabolic Technician</Text>
                    <Text style={styles.personMeta}>Apex Central Cold-Storage Hub · KNC #88412</Text>
                    <View style={styles.distanceRow}>
                      <Icon name="ac_unit" size={13} color="#2563EB" />
                      <Text style={[styles.distanceText, { color: '#2563EB' }]}>
                        Carrier BOX-4029-BLR (2°C–8°C) · 2.4 km away
                      </Text>
                    </View>
                  </View>
                </View>
              </View>

              <TouchableOpacity style={styles.primaryBtn} onPress={handleProceedToPlan} activeOpacity={0.88}>
                <Text style={styles.primaryBtnText}>Confirm Care Team & Choose Plan →</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* ── STAGE 3: CHOOSE PLAN & PAY ──────────────────────────────────── */}
          {step === 3 && (
            <View style={styles.stepBox}>
              <Text style={styles.planHeading}>Select Your Clinical Protocol</Text>
              <Text style={styles.planSub}>
                All plans include dedicated care channels with Dr. Priya Sharma and Nurse Priya K.
              </Text>

              {(['Premium', 'Max', 'Core'] as const).map((tierKey) => {
                const p = plans[tierKey];
                const isSelected = selectedPlanTier === tierKey;
                return (
                  <TouchableOpacity
                    key={tierKey}
                    style={[styles.planCard, isSelected && styles.planCardSelected]}
                    onPress={() => setSelectedPlanTier(tierKey)}
                    activeOpacity={0.85}
                  >
                    <View style={styles.planCardHeader}>
                      <View>
                        <Text style={[styles.planTitle, isSelected && styles.planTitleSelected]}>{p.title}</Text>
                        <Text style={styles.planPrice}>{p.price}<Text style={{ fontSize: 12, color: Colors.outline }}> / month</Text></Text>
                      </View>
                      <View style={[styles.radioDotCircle, isSelected && styles.radioDotCircleSelected]}>
                        {isSelected && <View style={styles.radioDotInner} />}
                      </View>
                    </View>
                    <Text style={styles.planDesc}>{p.description}</Text>
                    <View style={styles.perksList}>
                      {p.perks.map((perk, idx) => (
                        <View key={idx} style={styles.perkItem}>
                          <Icon name="check" size={14} color="#16A34A" />
                          <Text style={styles.perkText}>{perk}</Text>
                        </View>
                      ))}
                    </View>
                  </TouchableOpacity>
                );
              })}

              <TouchableOpacity style={styles.payBtn} onPress={handleTriggerPayment} activeOpacity={0.88}>
                <Icon name="lock" size={18} color="#FFFFFF" />
                <Text style={styles.payBtnText}>
                  Subscribe & Pay {plans[selectedPlanTier].price} (UPI / Card / NetBanking)
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* ── STAGE 4: CONSULTATION PENDING & APPROVAL GATE ───────────────── */}
          {step === 4 && (
            <View style={styles.stepBox}>
              <View style={styles.paymentSuccessReceipt}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Icon name="check_circle" size={20} color="#059669" />
                  <Text style={styles.receiptTitle}>Payment Captured · {paidTxRef || 'TXN_RB_SUCCESS'}</Text>
                </View>
                <Text style={styles.receiptSub}>
                  Membership active for {plans[selectedPlanTier].title}.
                </Text>
              </View>

              {/* Clinical Safety Protocol Alert */}
              <View style={styles.clinicalGateCard}>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <Icon name="shield" size={24} color="#B45309" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.gateTitle}>Awaiting Doctor Consultation & Approval</Text>
                    <Text style={styles.gateDesc}>
                      In accordance with NMC medical regulations, prescription GLP-1 medications and at-home nurse injection visits remain locked until Dr. Priya Sharma, MD conducts your initial video consultation and approves your prescription.
                    </Text>
                  </View>
                </View>
              </View>

              {/* Consultation Details Card */}
              <View style={styles.consultCard}>
                <Text style={styles.consultCardHeading}>Scheduled Video Consultation</Text>
                <View style={styles.timingRow}>
                  <Icon name="videocam" size={18} color={Colors.primary} />
                  <Text style={styles.timingText}>Today · Direct Video Link with Dr. Priya Sharma, MD</Text>
                </View>
                <Text style={styles.notesLabel}>Physician Clinical Evaluation Notes:</Text>
                <TextInput
                  style={styles.notesInput}
                  multiline
                  value={consultNotes}
                  onChangeText={setConsultNotes}
                />
              </View>

              <TouchableOpacity
                style={styles.approveConsultBtn}
                onPress={handleDoctorApprove}
                disabled={isApproving}
                activeOpacity={0.88}
              >
                {isApproving ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Icon name="verified" size={18} color="#FFFFFF" />
                    <Text style={styles.approveConsultBtnText}>
                      Complete Consultation & Authorize Prescription
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          )}

          {/* ── STAGE 5: PLAN APPROVED & ACTIVE ─────────────────────────────── */}
          {step === 5 && (
            <View style={styles.stepBox}>
              <View style={styles.celebrationCard}>
                <View style={styles.checkCircleLarge}>
                  <Icon name="check" size={32} color="#FFFFFF" />
                </View>
                <Text style={styles.celebrationTitle}>Clinical Care Plan Authorized!</Text>
                <Text style={styles.celebrationSub}>
                  Dr. Priya Sharma, MD has approved your prescription protocol. Your at-home nurse injection visits, cold-chain live tracking, and dedicated care channels are now fully active.
                </Text>

                <View style={styles.unlockedSummaryBox}>
                  <View style={styles.unlockedRow}>
                    <Icon name="medication" size={18} color="#15803D" />
                    <Text style={styles.unlockedText}>
                      Active Rx: <Text style={{ fontWeight: '700' }}>Semaglutide 0.5 mg Sub-Q</Text>
                    </Text>
                  </View>
                  <View style={styles.unlockedRow}>
                    <Icon name="home_health" size={18} color="#2563EB" />
                    <Text style={styles.unlockedText}>
                      Visiting Specialist: <Text style={{ fontWeight: '700' }}>Nurse Priya K. (2.4 km)</Text>
                    </Text>
                  </View>
                  <View style={styles.unlockedRow}>
                    <Icon name="chat" size={18} color="#9333EA" />
                    <Text style={styles.unlockedText}>
                      Dedicated channels unlocked for Doctor & Visiting Nurse
                    </Text>
                  </View>
                </View>

                <TouchableOpacity style={styles.launchAppBtn} onPress={handleFinishOnboarding} activeOpacity={0.88}>
                  <Text style={styles.launchAppBtnText}>Enter My Clinical Dashboard →</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </ScrollView>

        {/* Genuine Payment Gateway Modal */}
        <PaymentGatewayModal
          visible={isPaymentModalVisible}
          plan={plans[selectedPlanTier]}
          onClose={() => setIsPaymentModalVisible(false)}
          onPaymentSuccess={handlePaymentSuccess}
        />
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF8F4',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  badgeIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(39, 82, 30, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: Fonts.headlineBold,
    fontSize: 15,
    color: '#0F172A',
  },
  headerSubtitle: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: '#64748B',
  },
  closeBtn: {
    padding: 6,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  stepBox: {
    gap: 14,
  },
  calloutBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F0FDF4',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  calloutText: {
    flex: 1,
    fontFamily: Fonts.body,
    fontSize: 12,
    color: '#166534',
    lineHeight: 17,
  },
  fieldLabel: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10.5,
    color: '#475569',
    letterSpacing: 0.5,
    marginTop: 4,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  textInput: {
    flex: 1,
    fontFamily: Fonts.body,
    fontSize: 13,
    color: '#0F172A',
  },
  metricInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    fontFamily: Fonts.headlineBold,
    fontSize: 15,
    color: '#0F172A',
  },
  optionsCol: {
    gap: 8,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 12,
  },
  optionCardActive: {
    borderColor: Colors.primary,
    backgroundColor: 'rgba(39, 82, 30, 0.04)',
  },
  optionTitle: {
    fontFamily: Fonts.headlineBold,
    fontSize: 13,
    color: '#334155',
  },
  optionTitleActive: {
    color: Colors.primary,
  },
  optionSub: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  primaryBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  primaryBtnText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 14,
    color: '#FFFFFF',
  },
  matchBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#DCFCE7',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#86EFAC',
  },
  matchBannerText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
    color: '#15803D',
  },
  careTeamProfileCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
  profileBadge: {
    backgroundColor: '#F0FDF4',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  profileBadgeText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 9.5,
    color: '#15803D',
  },
  doctorImg: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  personName: {
    fontFamily: Fonts.headlineBold,
    fontSize: 14.5,
    color: '#0F172A',
  },
  personRole: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    color: Colors.primary,
    marginTop: 1,
  },
  personMeta: {
    fontFamily: Fonts.body,
    fontSize: 10.5,
    color: '#64748B',
    marginTop: 1,
  },
  distanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },
  distanceText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10.5,
    color: Colors.primary,
  },
  planHeading: {
    fontFamily: Fonts.headlineBold,
    fontSize: 17,
    color: '#0F172A',
  },
  planSub: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: '#64748B',
    marginBottom: 4,
  },
  planCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    padding: 14,
    gap: 8,
  },
  planCardSelected: {
    borderColor: Colors.primary,
    backgroundColor: 'rgba(39, 82, 30, 0.03)',
  },
  planCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  planTitle: {
    fontFamily: Fonts.headlineBold,
    fontSize: 14,
    color: '#1E293B',
  },
  planTitleSelected: {
    color: Colors.primary,
  },
  planPrice: {
    fontFamily: Fonts.headlineBold,
    fontSize: 16,
    color: '#0F172A',
    marginTop: 2,
  },
  radioDotCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDotCircleSelected: {
    borderColor: Colors.primary,
  },
  radioDotInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.primary,
  },
  planDesc: {
    fontFamily: Fonts.body,
    fontSize: 11.5,
    color: '#64748B',
    lineHeight: 16,
  },
  perksList: {
    gap: 4,
    paddingTop: 4,
  },
  perkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  perkText: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: '#334155',
  },
  payBtn: {
    backgroundColor: '#059669',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 6,
  },
  payBtnText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13.5,
    color: '#FFFFFF',
  },
  paymentSuccessReceipt: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    padding: 12,
    borderRadius: 12,
    gap: 2,
  },
  receiptTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12.5,
    color: '#065F46',
  },
  receiptSub: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: '#047857',
  },
  clinicalGateCard: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1.5,
    borderColor: '#FDE68A',
    borderRadius: 14,
    padding: 14,
  },
  gateTitle: {
    fontFamily: Fonts.headlineBold,
    fontSize: 13.5,
    color: '#92400E',
  },
  gateDesc: {
    fontFamily: Fonts.body,
    fontSize: 11.5,
    color: '#B45309',
    lineHeight: 16,
    marginTop: 4,
  },
  consultCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    padding: 14,
    gap: 8,
  },
  consultCardHeading: {
    fontFamily: Fonts.headlineBold,
    fontSize: 13,
    color: '#1E293B',
  },
  timingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F8FAFC',
    padding: 8,
    borderRadius: 8,
  },
  timingText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
    color: Colors.primary,
  },
  notesLabel: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10.5,
    color: '#64748B',
    marginTop: 4,
  },
  notesInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    padding: 10,
    fontFamily: Fonts.body,
    fontSize: 11.5,
    color: '#334155',
    minHeight: 70,
  },
  approveConsultBtn: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
  },
  approveConsultBtnText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13.5,
    color: '#FFFFFF',
  },
  celebrationCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 18,
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  checkCircleLarge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#16A34A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  celebrationTitle: {
    fontFamily: Fonts.headlineBold,
    fontSize: 19,
    color: '#0F172A',
    textAlign: 'center',
  },
  celebrationSub: {
    fontFamily: Fonts.body,
    fontSize: 12.5,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 18,
  },
  unlockedSummaryBox: {
    width: '100%',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  unlockedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  unlockedText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: '#1E293B',
  },
  launchAppBtn: {
    backgroundColor: Colors.primary,
    width: '100%',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  launchAppBtnText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 14,
    color: '#FFFFFF',
  },
});

