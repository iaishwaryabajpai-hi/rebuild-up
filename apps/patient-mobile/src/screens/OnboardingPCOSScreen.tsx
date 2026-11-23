import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Colors } from '../theme/colors';
import { Fonts } from '../theme/fonts';
import { Icon } from '../components/Icon';

interface OnboardingPCOSScreenProps {
  onContinue: (cohort: 'PCOS' | 'METABOLIC') => void;
  onBack?: () => void;
}

export const OnboardingPCOSScreen: React.FC<OnboardingPCOSScreenProps> = ({
  onContinue,
  onBack,
}) => {
  const [selectedCohort, setSelectedCohort] = useState<'PCOS' | 'METABOLIC'>('PCOS');
  const [rotterdamSignals, setRotterdamSignals] = useState<Record<string, boolean>>({
    cycles: true,
    stubbornWeight: true,
    insulinSkin: false,
    hirsutism: false,
  });

  const toggleSignal = (key: string) => {
    setRotterdamSignals((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <View style={styles.container}>
      {/* Top Step Progress Bar */}
      <View style={styles.topStepBar}>
        {onBack && (
          <TouchableOpacity style={styles.backBtn} onPress={onBack}>
            <Icon name="arrow_back" size={20} color={Colors.onSurface} />
          </TouchableOpacity>
        )}
        <View style={styles.stepProgressContainer}>
          <View style={styles.stepTrack}>
            <View style={[styles.stepFill, { width: '20%' }]} />
          </View>
          <Text style={styles.stepLabel}>Step 1 of 5 · Clinical Positioning</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* ── 1. MEDICAL POSITIONING HERO STATEMENT ──────────────────────── */}
        <View style={styles.heroSection}>
          <Text style={styles.heroStatement}>
            Medical-grade weight loss.{'\n'}Not a prescription and a prayer.
          </Text>
          <Text style={styles.heroSubhead}>
            Supervised metabolic care combining clinical GLP-1 titration, InBody 260S muscle tracking,
            and specialized PCOS medical protocols.
          </Text>
        </View>

        {/* ── 2. CLINICAL CONTEXT BANNER ─────────────────────────────────── */}
        <View style={styles.contextBanner}>
          <View style={styles.contextIconBadge}>
            <Icon name="biotech" size={20} color={Colors.primary} />
          </View>
          <View style={styles.contextTextCol}>
            <View style={styles.contextTagRow}>
              <Text style={styles.protocolVersionText}>ENDOCRINE PROTOCOL 2.4</Text>
              <View style={styles.greenDot} />
              <Text style={styles.differentialText}>Differential Intake</Text>
            </View>
            <Text style={styles.contextDesc}>
              Clinical assessment path adapts in real-time. Metabolic and hormonal markers guide
              targeted muscle preservation thresholds.
            </Text>
          </View>
        </View>

        {/* ── 3. ACQUISITION WEDGE QUESTION ──────────────────────────────── */}
        <View style={styles.questionSection}>
          <Text style={styles.questionTitle}>
            Have you been diagnosed with or do you suspect PCOS?
          </Text>
          <Text style={styles.questionSubtitle}>
            Over 45% of Indian women with PCOS remain undiagnosed. Our protocol customizes insulin
            sensitivity, androgen management, and muscle preservation targets to your hormonal
            profile.
          </Text>

          {/* Option A: PCOS Protocol (Recommended) */}
          <TouchableOpacity
            style={[
              styles.optionCard,
              selectedCohort === 'PCOS' && styles.optionCardSelected,
            ]}
            onPress={() => setSelectedCohort('PCOS')}
            activeOpacity={0.88}
          >
            <View style={styles.optionTopRow}>
              <View style={styles.optionTitleRow}>
                <View style={[styles.radioCircle, selectedCohort === 'PCOS' && styles.radioCircleActive]}>
                  {selectedCohort === 'PCOS' && <Icon name="check" size={12} color="#FFFFFF" />}
                </View>
                <Text style={styles.optionTitle}>Yes — diagnosed or suspect symptoms</Text>
              </View>
              <View style={styles.recommendedPill}>
                <Text style={styles.recommendedPillText}>RECOMMENDED</Text>
              </View>
            </View>

            <Text style={styles.optionDesc}>
              Activates Rotterdam criteria screening, cycle tracking, and gynecologist-reviewed
              metabolic ramp.
            </Text>

            {/* Dynamic Tag Cluster */}
            <View style={styles.tagCluster}>
              <View style={styles.tagPill}>
                <View style={styles.tinyPrimaryDot} />
                <Text style={styles.tagPillText}>Insulin resistance focus</Text>
              </View>
              <View style={styles.tagPill}>
                <View style={styles.tinyPrimaryDot} />
                <Text style={styles.tagPillText}>Androgen-aware nutrition</Text>
              </View>
              <View style={styles.tagPill}>
                <View style={styles.tinyPrimaryDot} />
                <Text style={styles.tagPillText}>Cycle-synced resistance</Text>
              </View>
            </View>

            {/* Rotterdam Pre-Screening Signals Checklist */}
            {selectedCohort === 'PCOS' && (
              <View style={styles.rotterdamDrawer}>
                <View style={styles.rotterdamHeaderRow}>
                  <Text style={styles.rotterdamHeading}>Rotterdam Pre-Screening Signals</Text>
                  <Text style={styles.selectApplyLabel}>Select all that apply</Text>
                </View>

                <View style={styles.rotterdamList}>
                  <TouchableOpacity
                    style={styles.signalItem}
                    onPress={() => toggleSignal('cycles')}
                    activeOpacity={0.8}
                  >
                    <View style={[styles.signalCheck, rotterdamSignals.cycles && styles.signalChecked]}>
                      {rotterdamSignals.cycles && <Icon name="check" size={11} color="#FFFFFF" />}
                    </View>
                    <Text style={styles.signalText}>
                      Irregular, prolonged, or absent menstrual cycles
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.signalItem}
                    onPress={() => toggleSignal('stubbornWeight')}
                    activeOpacity={0.8}
                  >
                    <View
                      style={[
                        styles.signalCheck,
                        rotterdamSignals.stubbornWeight && styles.signalChecked,
                      ]}
                    >
                      {rotterdamSignals.stubbornWeight && (
                        <Icon name="check" size={11} color="#FFFFFF" />
                      )}
                    </View>
                    <Text style={styles.signalText}>
                      Unexplained stubborn weight gain / difficulty losing
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.signalItem}
                    onPress={() => toggleSignal('insulinSkin')}
                    activeOpacity={0.8}
                  >
                    <View
                      style={[
                        styles.signalCheck,
                        rotterdamSignals.insulinSkin && styles.signalChecked,
                      ]}
                    >
                      {rotterdamSignals.insulinSkin && (
                        <Icon name="check" size={11} color="#FFFFFF" />
                      )}
                    </View>
                    <Text style={styles.signalText}>
                      Elevated fasting insulin or Acanthosis nigricans (skin dark patches)
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.signalItem}
                    onPress={() => toggleSignal('hirsutism')}
                    activeOpacity={0.8}
                  >
                    <View
                      style={[
                        styles.signalCheck,
                        rotterdamSignals.hirsutism && styles.signalChecked,
                      ]}
                    >
                      {rotterdamSignals.hirsutism && (
                        <Icon name="check" size={11} color="#FFFFFF" />
                      )}
                    </View>
                    <Text style={styles.signalText}>
                      Hair thinning on scalp or excess facial/body hair (hirsutism)
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </TouchableOpacity>

          {/* Option B: Standard Metabolic Care */}
          <TouchableOpacity
            style={[
              styles.optionCard,
              selectedCohort === 'METABOLIC' && styles.optionCardSelected,
            ]}
            onPress={() => setSelectedCohort('METABOLIC')}
            activeOpacity={0.88}
          >
            <View style={styles.optionTopRow}>
              <View style={styles.optionTitleRow}>
                <View
                  style={[
                    styles.radioCircle,
                    selectedCohort === 'METABOLIC' && styles.radioCircleActive,
                  ]}
                >
                  {selectedCohort === 'METABOLIC' && <Icon name="check" size={12} color="#FFFFFF" />}
                </View>
                <Text style={styles.optionTitle}>No — standard metabolic focus</Text>
              </View>
            </View>

            <Text style={styles.optionDesc}>
              General GLP-1 supervised weight loss protocol centered on visceral adipose reduction and
              sarcopenia prevention.
            </Text>
          </TouchableOpacity>
        </View>

        {/* ── 4. CONTINUE ACTION ─────────────────────────────────────────── */}
        <View style={styles.actionSection}>
          <TouchableOpacity
            style={styles.continueBtn}
            onPress={() => onContinue(selectedCohort)}
            activeOpacity={0.88}
          >
            <Text style={styles.continueBtnText}>Continue to Clinical Baseline</Text>
            <Icon name="arrow_forward" size={18} color={Colors.onPrimary} />
          </TouchableOpacity>
          <Text style={styles.confidentialNote}>
            Your medical history is encrypted and reviewed exclusively by licensed endocrinologists.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  topStepBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(114, 121, 109, 0.16)',
    backgroundColor: Colors.surfaceContainerLowest,
  },
  backBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepProgressContainer: {
    flex: 1,
    gap: 4,
  },
  stepTrack: {
    height: 4,
    backgroundColor: Colors.surfaceContainerHighest,
    borderRadius: 2,
    overflow: 'hidden',
  },
  stepFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 2,
  },
  stepLabel: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: Colors.outline,
    letterSpacing: 0.5,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
    gap: 16,
  },

  // 1. Hero
  heroSection: {
    gap: 8,
  },
  heroStatement: {
    fontFamily: Fonts.headlineBold,
    fontSize: 24,
    lineHeight: 30,
    color: Colors.onSurface,
    letterSpacing: -0.4,
  },
  heroSubhead: {
    fontFamily: Fonts.body,
    fontSize: 13,
    lineHeight: 18,
    color: Colors.onSurfaceVariant,
  },

  // 2. Context Banner
  contextBanner: {
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    gap: 10,
  },
  contextIconBadge: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: Colors.surfaceContainerHighest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contextTextCol: {
    flex: 1,
    gap: 3,
  },
  contextTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  protocolVersionText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 9.5,
    color: Colors.primary,
    letterSpacing: 0.6,
  },
  greenDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: Colors.secondary,
  },
  differentialText: {
    fontFamily: Fonts.body,
    fontSize: 10.5,
    color: Colors.outline,
  },
  contextDesc: {
    fontFamily: Fonts.body,
    fontSize: 11.5,
    lineHeight: 15,
    color: Colors.onSurfaceVariant,
  },

  // 3. Question Section
  questionSection: {
    gap: 12,
  },
  questionTitle: {
    fontFamily: Fonts.headlineSemiBold,
    fontSize: 17,
    color: Colors.onSurface,
    lineHeight: 22,
  },
  questionSubtitle: {
    fontFamily: Fonts.body,
    fontSize: 12,
    lineHeight: 16,
    color: Colors.onSurfaceVariant,
  },
  optionCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: 16,
    padding: 14,
    gap: 8,
    borderWidth: 1.5,
    borderColor: 'rgba(114, 121, 109, 0.15)',
  },
  optionCardSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.surfaceContainerLowest,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  optionTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  optionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.surfaceContainerHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleActive: {
    backgroundColor: Colors.primary,
  },
  optionTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13.5,
    color: Colors.onSurface,
    flex: 1,
  },
  recommendedPill: {
    backgroundColor: Colors.primaryContainer,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  recommendedPillText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 9,
    color: Colors.onPrimaryContainer,
    letterSpacing: 0.5,
  },
  optionDesc: {
    fontFamily: Fonts.body,
    fontSize: 12,
    lineHeight: 16,
    color: Colors.onSurfaceVariant,
    paddingLeft: 28,
  },
  tagCluster: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingLeft: 28,
  },
  tagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.surfaceContainerLow,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tinyPrimaryDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.primary,
  },
  tagPillText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 10.5,
    color: Colors.onSurfaceVariant,
  },
  rotterdamDrawer: {
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: 12,
    padding: 12,
    gap: 8,
    marginTop: 4,
    marginLeft: 28,
  },
  rotterdamHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rotterdamHeading: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10.5,
    color: Colors.primary,
    letterSpacing: 0.5,
  },
  selectApplyLabel: {
    fontFamily: Fonts.body,
    fontSize: 9.5,
    color: Colors.outline,
  },
  rotterdamList: {
    gap: 8,
  },
  signalItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  signalCheck: {
    width: 16,
    height: 16,
    borderRadius: 4,
    backgroundColor: Colors.surfaceContainerHighest,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  signalChecked: {
    backgroundColor: Colors.primary,
  },
  signalText: {
    fontFamily: Fonts.body,
    fontSize: 11.5,
    lineHeight: 15,
    color: Colors.onSurface,
    flex: 1,
  },

  // 4. Action Section
  actionSection: {
    gap: 8,
    paddingTop: 8,
  },
  continueBtn: {
    height: 48,
    backgroundColor: Colors.primary,
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 3,
  },
  continueBtnText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13.5,
    color: Colors.onPrimary,
  },
  confidentialNote: {
    fontFamily: Fonts.body,
    fontSize: 10.5,
    color: Colors.outline,
    textAlign: 'center',
  },
});
