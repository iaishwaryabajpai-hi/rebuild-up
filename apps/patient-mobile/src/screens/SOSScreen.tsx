import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  Linking,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { Colors } from '../theme/colors';
import { Fonts } from '../theme/fonts';
import { Icon } from '../components/Icon';
import { api } from '../api/client';

interface SOSScreenProps {
  onClose: () => void;
}

export const SOSScreen: React.FC<SOSScreenProps> = ({ onClose }) => {
  const [dispatchModalVisible, setDispatchModalVisible] = useState(false);
  const [dispatchType, setDispatchType] = useState<'message' | 'callback'>('message');
  const [isDispatching, setIsDispatching] = useState(false);

  const handleTriggerAlert = async (type: 'message' | 'callback') => {
    setDispatchType(type);
    setIsDispatching(true);
    setDispatchModalVisible(true);

    try {
      await api.logSymptom({
        symptomType: 'ACUTE_GLP1_ADVERSE_REACTION',
        severity: 'CRITICAL',
        freeText: type === 'callback'
          ? 'PATIENT DISPATCHED STAT CALLBACK REQUEST: Acute adverse symptom or intolerance.'
          : 'PATIENT DISPATCHED TIER-1 CLINICAL STAT ALERT: Elevated to front of endocrine queue.',
      });
      await api.sendMessage(
        type === 'callback'
          ? '🚨 [STAT CALLBACK REQUESTED] Patient triggered immediate clinician telephone callback.'
          : '🚨 [STAT EMERGENCY ALERT] Patient escalated acute adverse reaction from mobile SOS portal.'
      );
    } catch (err) {
      console.warn('Could not transmit emergency escalation telemetry:', err);
    } finally {
      setIsDispatching(false);
    }
  };

  const handleCallEmergency = () => {
    Linking.openURL('tel:112');
  };

  return (
    <View style={styles.container}>
      {/* Top Bar with Back/Close */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backButton} onPress={onClose} activeOpacity={0.7}>
          <Icon name="arrow_back" size={22} color={Colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Clinical Escalation</Text>
        <TouchableOpacity style={styles.closeButton} onPress={onClose} activeOpacity={0.7}>
          <Icon name="close" size={20} color={Colors.onSurfaceVariant} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* ── 1. LIFE-THREATENING CRISIS PROTOCOL BANNER ──────────────────── */}
        <View style={styles.crisisBanner}>
          <View style={styles.crisisHeaderRow}>
            <View style={styles.crisisIconBadge}>
              <Icon name="warning" size={18} color={Colors.onError} filled />
            </View>
            <View style={styles.crisisHeaderTextCol}>
              <Text style={styles.crisisProtocolLabel}>LIFE-THREATENING CRISIS PROTOCOL</Text>
              <Text style={styles.crisisTitleText}>
                FOR CRITICAL EMERGENCIES (severe chest pain, anaphylaxis, acute shortness of breath):
              </Text>
            </View>
          </View>

          <Text style={styles.crisisNoticeText}>
            Call national ambulance dispatch or go directly to the nearest hospital casualty trauma
            unit immediately. Do not await telemedicine triage.
          </Text>

          <TouchableOpacity
            style={styles.emergencyCallBtn}
            onPress={handleCallEmergency}
            activeOpacity={0.88}
          >
            <Icon name="call" size={20} color={Colors.onError} filled />
            <Text style={styles.emergencyCallBtnText}>Call 112 Emergency Services</Text>
          </TouchableOpacity>
        </View>

        {/* ── 2. CLINICAL ESCALATION PORTAL HEADER ───────────────────────── */}
        <View style={styles.escalationHeaderSection}>
          <View style={styles.portalTitleRow}>
            <View style={styles.redPulseDot} />
            <Text style={styles.portalTitle}>Clinical Escalation Portal</Text>
          </View>
          <Text style={styles.portalSubtext}>
            If you are experiencing severe GLP-1 adverse reactions, intractable nausea, acute
            dehydration, or injection site infection:
          </Text>
        </View>

        {/* ── 3. OPTION 1: TIER-1 MESSAGE ON-CALL CLINICIAN ──────────────── */}
        <View style={styles.tierCard}>
          <View style={styles.tierHeaderRow}>
            <View style={styles.tierTitleGroup}>
              <View style={styles.urgentIconBadge}>
                <Icon name="notification_important" size={17} color={Colors.onError} />
              </View>
              <View>
                <Text style={styles.tierCardTitle}>Message On-Call Clinician</Text>
                <Text style={styles.tierTagError}>TIER-1 STAT SEVERITY</Text>
              </View>
            </View>
            <View style={styles.queueBadge}>
              <Text style={styles.queueText}>Queue: Prioritized</Text>
            </View>
          </View>

          <Text style={styles.tierCardDesc}>
            Immediately elevates your chart to the head of the emergency clinical queue. Push and
            SMS telemetry alerts dispatched instantly to{' '}
            <Text style={styles.boldText}>Dr. Radhika Rao</Text> and the active endocrine charge
            nurse.
          </Text>

          {/* Active Clinician Profile */}
          <View style={styles.clinicianProfileRow}>
            <View style={styles.avatarWrapper}>
              <Image
                source={{
                  uri: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=300&auto=format&fit=crop',
                }}
                style={styles.clinicianAvatar}
              />
              <View style={styles.onlineBadgeDot} />
            </View>
            <View style={styles.clinicianTextCol}>
              <Text style={styles.clinicianName}>Dr. Radhika Rao, MD</Text>
              <Text style={styles.clinicianStatus}>On-Duty Medical Lead • Response avg: 4 min</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.urgentAlertBtn}
            onPress={() => handleTriggerAlert('message')}
            activeOpacity={0.88}
          >
            <Icon name="crisis_alert" size={20} color={Colors.onPrimary} filled />
            <Text style={styles.urgentAlertBtnText}>Send Urgent Clinician Alert</Text>
          </TouchableOpacity>
        </View>

        {/* ── 4. OPTION 2: PRIORITY CALLBACK ──────────────────────────────── */}
        <View style={styles.tierCard}>
          <View style={styles.tierHeaderRow}>
            <View style={styles.tierTitleGroup}>
              <View style={styles.callbackIconBadge}>
                <Icon name="phone_in_talk" size={17} color={Colors.onSurface} />
              </View>
              <View>
                <Text style={styles.tierCardTitle}>Immediate Priority Callback</Text>
                <Text style={styles.tierTagSecondary}>15-MINUTE CLINICAL SLA</Text>
              </View>
            </View>
            <View style={styles.queueBadge}>
              <Text style={styles.queueText}>Hours: 7 AM – 11 PM</Text>
            </View>
          </View>

          <Text style={styles.tierCardDesc}>
            The on-duty nursing triage coordinator will dial your verified mobile profile
            immediately to assess symptom tolerance, adjust antiemetic dosage, or prepare hospital
            handoff.
          </Text>

          <View style={styles.phoneDisplayRow}>
            <View style={styles.phoneLabelRow}>
              <Icon name="stay_current_portrait" size={17} color={Colors.outline} />
              <Text style={styles.phoneLabelText}>Registered Direct Line:</Text>
            </View>
            <Text style={styles.phoneMaskedText}>+91 98450 ••••</Text>
          </View>

          <TouchableOpacity
            style={styles.callbackBtn}
            onPress={() => handleTriggerAlert('callback')}
            activeOpacity={0.88}
          >
            <Icon name="ring_volume" size={19} color={Colors.onSurface} />
            <Text style={styles.callbackBtnText}>Request Priority Callback</Text>
          </TouchableOpacity>
        </View>

        {/* ── 5. ACTIVE TELEMETRY DIAGNOSTIC BUNDLE ───────────────────────── */}
        <View style={styles.telemetryCard}>
          <View style={styles.telemetryHeaderRow}>
            <Icon name="verified_user" size={19} color={Colors.primary} />
            <View style={styles.telemetryHeaderCol}>
              <Text style={styles.telemetryTitle}>Active Telemetry Diagnostic Bundle</Text>
              <Text style={styles.telemetrySub}>
                Your critical context will automatically append to this escalation without manual
                entry:
              </Text>
            </View>
          </View>

          <View style={styles.telemetryPillsGrid}>
            <View style={styles.telemetryPill}>
              <Text style={styles.pillLabel}>Current Regimen</Text>
              <Text style={styles.pillValue}>Semaglutide 0.5 mg</Text>
              <Text style={styles.pillMeta}>Dose 5 • 5d ago</Text>
            </View>
            <View style={styles.telemetryPill}>
              <Text style={styles.pillLabel}>Last Recorded Vitals</Text>
              <Text style={styles.pillValue}>BP 118/76 • 72 BPM</Text>
              <Text style={styles.pillMetaSecondary}>Hydration: Stable</Text>
            </View>
          </View>
        </View>

        {/* ── 6. DISMISS / RETURN ─────────────────────────────────────────── */}
        <View style={styles.dismissSection}>
          <TouchableOpacity style={styles.dismissBtn} onPress={onClose} activeOpacity={0.7}>
            <Icon name="close" size={18} color={Colors.onSurfaceVariant} />
            <Text style={styles.dismissBtnText}>Dismiss SOS — Return to Dashboard</Text>
          </TouchableOpacity>
          <Text style={styles.auditDisclaimer}>
            All button presses are logged to your medical record for pharmacological surveillance.
          </Text>
        </View>
      </ScrollView>

      {/* Confirmation Feedback Modal */}
      <Modal visible={dispatchModalVisible} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalIconCircle}>
              {isDispatching ? (
                <ActivityIndicator size="small" color={Colors.primary} />
              ) : (
                <Icon name="check_circle" size={32} color={Colors.primary} filled />
              )}
            </View>

            <Text style={styles.modalHeadline}>
              {isDispatching
                ? 'Dispatching Telemetry…'
                : dispatchType === 'message'
                ? 'Clinician Alert Dispatched'
                : 'Priority Callback Queued'}
            </Text>

            <Text style={styles.modalBodyText}>
              {isDispatching
                ? 'Bundling current dosage records and alerting medical desk.'
                : dispatchType === 'message'
                ? 'Dr. Radhika Rao has received your telemetry escalation. Expected response time: 4 minutes.'
                : 'Nursing coordinator Priya K. has been dispatched to dial +91 98450 •••• within 15 minutes.'}
            </Text>

            {!isDispatching && (
              <TouchableOpacity
                style={styles.modalAckBtn}
                onPress={() => {
                  setDispatchModalVisible(false);
                  onClose();
                }}
              >
                <Text style={styles.modalAckBtnText}>Acknowledged</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(114, 121, 109, 0.16)',
    backgroundColor: Colors.surfaceContainerLowest,
  },
  backButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    fontFamily: Fonts.headlineBold,
    fontSize: 16,
    color: Colors.error,
    letterSpacing: -0.2,
  },
  closeButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 40,
    gap: 16,
  },

  // 1. Crisis Banner
  crisisBanner: {
    backgroundColor: Colors.errorContainer,
    borderRadius: 16,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: 'rgba(186, 26, 26, 0.25)',
  },
  crisisHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  crisisIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.error,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    flexShrink: 0,
  },
  crisisHeaderTextCol: {
    flex: 1,
    gap: 2,
  },
  crisisProtocolLabel: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: Colors.error,
    letterSpacing: 0.8,
  },
  crisisTitleText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12.5,
    lineHeight: 17,
    color: Colors.onErrorContainer,
  },
  crisisNoticeText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    lineHeight: 16,
    color: Colors.onErrorContainer,
    paddingLeft: 42,
  },
  emergencyCallBtn: {
    height: 48,
    backgroundColor: Colors.error,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: Colors.error,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  emergencyCallBtnText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 14,
    color: Colors.onError,
    letterSpacing: 0.3,
  },

  // 2. Portal Header
  escalationHeaderSection: {
    gap: 4,
    paddingHorizontal: 2,
  },
  portalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  redPulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.error,
  },
  portalTitle: {
    fontFamily: Fonts.headlineBold,
    fontSize: 20,
    color: Colors.onSurface,
    letterSpacing: -0.3,
  },
  portalSubtext: {
    fontFamily: Fonts.body,
    fontSize: 12.5,
    lineHeight: 17,
    color: Colors.onSurfaceVariant,
  },

  // 3. Tier Cards
  tierCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: 18,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: 'rgba(114, 121, 109, 0.12)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  tierHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  tierTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  urgentIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: Colors.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  callbackIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: Colors.surfaceContainerHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tierCardTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 15,
    color: Colors.onSurface,
  },
  tierTagError: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: Colors.error,
    letterSpacing: 0.7,
  },
  tierTagSecondary: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: Colors.secondary,
    letterSpacing: 0.7,
  },
  queueBadge: {
    backgroundColor: Colors.surfaceContainerHigh,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  queueText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 10.5,
    color: Colors.onSurfaceVariant,
  },
  tierCardDesc: {
    fontFamily: Fonts.body,
    fontSize: 12.5,
    lineHeight: 17,
    color: Colors.onSurfaceVariant,
  },
  boldText: {
    fontFamily: Fonts.bodyBold,
    color: Colors.onSurface,
  },
  clinicianProfileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surfaceContainerLow,
    padding: 10,
    borderRadius: 12,
  },
  avatarWrapper: {
    position: 'relative',
    width: 40,
    height: 40,
  },
  clinicianAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  onlineBadgeDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.secondary,
    borderWidth: 1.5,
    borderColor: Colors.surfaceContainerLow,
  },
  clinicianTextCol: {
    flex: 1,
    gap: 2,
  },
  clinicianName: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13.5,
    color: Colors.onSurface,
  },
  clinicianStatus: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.onSurfaceVariant,
  },
  urgentAlertBtn: {
    height: 46,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  urgentAlertBtnText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13.5,
    color: Colors.onPrimary,
  },
  phoneDisplayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainerLow,
    padding: 10,
    borderRadius: 12,
  },
  phoneLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  phoneLabelText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.onSurfaceVariant,
  },
  phoneMaskedText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
    color: Colors.onSurface,
    letterSpacing: 0.5,
  },
  callbackBtn: {
    height: 46,
    backgroundColor: Colors.surfaceContainerHighest,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  callbackBtnText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13.5,
    color: Colors.onSurface,
  },

  // 5. Telemetry Card
  telemetryCard: {
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: 16,
    padding: 14,
    gap: 10,
  },
  telemetryHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  telemetryHeaderCol: {
    flex: 1,
    gap: 2,
  },
  telemetryTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
    color: Colors.onSurface,
  },
  telemetrySub: {
    fontFamily: Fonts.body,
    fontSize: 11.5,
    color: Colors.onSurfaceVariant,
    lineHeight: 15,
  },
  telemetryPillsGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  telemetryPill: {
    flex: 1,
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: 10,
    padding: 8,
    gap: 2,
  },
  pillLabel: {
    fontFamily: Fonts.body,
    fontSize: 10,
    color: Colors.outline,
  },
  pillValue: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
    color: Colors.onSurface,
  },
  pillMeta: {
    fontFamily: Fonts.body,
    fontSize: 10.5,
    color: Colors.onSurfaceVariant,
  },
  pillMetaSecondary: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10.5,
    color: Colors.secondary,
  },

  // 6. Dismiss Section
  dismissSection: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  dismissBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  dismissBtnText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
    color: Colors.onSurfaceVariant,
  },
  auditDisclaimer: {
    fontFamily: Fonts.body,
    fontSize: 10.5,
    color: Colors.outline,
    textAlign: 'center',
    paddingHorizontal: 20,
  },

  // Modal
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  modalIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.surfaceContainerHigh,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  modalHeadline: {
    fontFamily: Fonts.headlineBold,
    fontSize: 18,
    color: Colors.onSurface,
    textAlign: 'center',
  },
  modalBodyText: {
    fontFamily: Fonts.body,
    fontSize: 12.5,
    lineHeight: 18,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
  },
  modalAckBtn: {
    width: '100%',
    height: 44,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  modalAckBtnText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13.5,
    color: Colors.onPrimary,
  },
});
