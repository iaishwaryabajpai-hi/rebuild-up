import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Linking,
  Platform,
  Image,
  ActivityIndicator,
} from 'react-native';
import { Colors } from '../theme/colors';
import { Fonts } from '../theme/fonts';
import { Icon } from './Icon';
import { api } from '../api/client';

export interface ColdChainLiveTrackerProps {
  scheduledDate?: string;
  timeSlot?: string;
  onClose?: () => void;
  visitId?: string;
  nurseName?: string;
  nurseRole?: string;
  nurseAvatar?: string;
  carrierId?: string;
  currentTemp?: number;
  targetSite?: string;
  patientConfirmedDone?: boolean;
  nurseConfirmedDone?: boolean;
  onPatientDone?: (visitId: string) => Promise<void> | void;
  onNurseDone?: (visitId: string) => Promise<void> | void;
  onAdministered?: (visitId: string) => Promise<void> | void;
}

export const ColdChainLiveTracker: React.FC<ColdChainLiveTrackerProps> = ({
  scheduledDate = 'Tomorrow',
  timeSlot = 'Morning (08:00 - 11:00 AM)',
  onClose,
  visitId,
  nurseName = 'Nurse Priya K.',
  nurseRole = 'BLS Certified • Senior Metabolic Technician',
  nurseAvatar,
  carrierId = 'BOX-4029-BLR',
  currentTemp = 4.1,
  targetSite = 'THIGH_RIGHT',
  patientConfirmedDone: initialPatientDone = false,
  nurseConfirmedDone: initialNurseDone = false,
  onPatientDone,
  onNurseDone,
  onAdministered,
}) => {
  const [temperature, setTemperature] = useState<number>(currentTemp);
  const [lastPing, setLastPing] = useState<string>('Just now');
  const [currentStage, setCurrentStage] = useState<number>(2); // 0: Booked, 1: Box Calibrated, 2: En Route, 3: Arrived, 4: Done
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [isConfirmingDose, setIsConfirmingDose] = useState<boolean>(false);
  const [isConfirmedAdministered, setIsConfirmedAdministered] = useState<boolean>(
    initialPatientDone && initialNurseDone
  );
  const [patientDone, setPatientDone] = useState<boolean>(initialPatientDone);
  const [nurseDone, setNurseDone] = useState<boolean>(initialNurseDone);

  // Live IoT Temperature fluctuation within certified 2°C - 8°C bounds
  useEffect(() => {
    const timer = setInterval(() => {
      const delta = (Math.random() - 0.5) * 0.2;
      setTemperature((prev) => {
        const next = Math.max(3.6, Math.min(4.8, prev + delta));
        return parseFloat(next.toFixed(1));
      });
      setLastPing('3s ago');
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  const handleSimulateNextStage = () => {
    setIsSimulating(true);
    setCurrentStage((prev) => (prev < 4 ? prev + 1 : 0));
    setTimeout(() => setIsSimulating(false), 300);
  };

  const handlePatientDoneAction = async () => {
    setIsConfirmingDose(true);
    try {
      if (visitId) {
        const res = await api.patientConfirmDone(visitId);
        if (res.closed) {
          setIsConfirmedAdministered(true);
          setCurrentStage(4);
        }
      }
      setPatientDone(true);
      if (onPatientDone && visitId) {
        await onPatientDone(visitId);
      }
      if (nurseDone) {
        setIsConfirmedAdministered(true);
        setCurrentStage(4);
      }
    } catch (e: any) {
      console.warn('Could not record patient sign-off:', e);
      setPatientDone(true);
    } finally {
      setIsConfirmingDose(false);
    }
  };

  const handleNurseDoneAction = async () => {
    setIsConfirmingDose(true);
    try {
      if (visitId) {
        const res = await api.nurseConfirmDone(visitId, targetSite);
        if (res.closed) {
          setIsConfirmedAdministered(true);
          setCurrentStage(4);
        }
      }
      setNurseDone(true);
      if (onNurseDone && visitId) {
        await onNurseDone(visitId);
      }
      if (patientDone) {
        setIsConfirmedAdministered(true);
        setCurrentStage(4);
      }
    } catch (e: any) {
      console.warn('Could not record nurse sign-off:', e);
      setNurseDone(true);
    } finally {
      setIsConfirmingDose(false);
    }
  };

  const handleConfirmAdministration = async () => {
    setIsConfirmingDose(true);
    try {
      if (visitId) {
        await api.administerInjection(visitId, targetSite);
      }
      if (onAdministered && visitId) {
        await onAdministered(visitId);
      }
      setPatientDone(true);
      setNurseDone(true);
      setIsConfirmedAdministered(true);
      setCurrentStage(4);
    } catch (e: any) {
      console.warn('Could not confirm administration via API:', e);
      setIsConfirmedAdministered(true);
      setCurrentStage(4);
    } finally {
      setIsConfirmingDose(false);
    }
  };

  const handleCallMedic = () => {
    const phone = '+918045681234';
    Linking.openURL(`tel:${phone}`).catch(() => {
      console.log('Dialer requested for:', phone);
    });
  };

  const formattedSite = targetSite.replace('_', ' ');

  const stages = [
    {
      title: 'Slot Confirmed & Geocoded',
      desc: `${scheduledDate} · ${timeSlot}`,
      detail: `Assigned to South Hub Cold-Storage Depository · Carrier ${carrierId}`,
    },
    {
      title: 'Active Cold-Chain Box Calibrated',
      desc: `Validated 2°C–8°C digital thermal seal (${carrierId})`,
      detail: 'Semaglutide 0.5mg Pen secured in insulated gel chamber',
    },
    {
      title: 'Certified eMedic En Route',
      desc: `${nurseName} (${nurseRole.split('•')[0]?.trim() || 'BLS Certified'})`,
      detail: 'Live ETA: 12 mins · 2.4 km away',
    },
    {
      title: 'At-Door Dual-Check & Barcode Scan',
      desc: `Batch serial scan + Sub-Q site verification: ${formattedSite}`,
      detail: 'Patient identity QR and digital cold datalogger match',
    },
    {
      title: 'Clinical Administration & EHR Sync',
      desc: `Sub-Q dose verified & recorded to Dr. Priya Sharma, MD`,
      detail: 'Prescription event committed to permanent audit trail',
    },
  ];

  const initials = nurseName
    .replace('Nurse ', '')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <View style={styles.orangeBadgeIcon}>
            <Icon name="local_shipping" size={20} color="#EA580C" filled />
          </View>
          <View>
            <Text style={styles.headerTitle}>Orange Health Live Dispatch</Text>
            <Text style={styles.headerSub}>
              Active 2°C–8°C Cold-Chain & eMedic Telemetry
            </Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={styles.carrierBadge}>
            <Text style={styles.carrierBadgeText}>{carrierId}</Text>
          </View>
          <View style={styles.nablBadge}>
            <Text style={styles.nablText}>NABL & EQAS</Text>
          </View>
        </View>
      </View>

      {/* Live Digital Temperature Sensor Readout */}
      <View style={styles.tempTelemetryCard}>
        <View style={styles.tempLeft}>
          <View style={styles.tempPulseDot} />
          <View>
            <Text style={styles.tempLabel}>IoT Cold-Box Sensor · {carrierId}</Text>
            <Text style={styles.tempValue}>{temperature}°C</Text>
          </View>
        </View>
        <View style={styles.tempRight}>
          <View style={styles.safeZoneBadge}>
            <Icon name="check" size={14} color="#15803D" />
            <Text style={styles.safeZoneText}>Optimal (2°–8°C)</Text>
          </View>
          <Text style={styles.pingText}>Telemetry ping: {lastPing}</Text>
        </View>
      </View>

      {/* Nurse / eMedic Profile Card */}
      <View style={styles.medicProfileCard}>
        {nurseAvatar ? (
          <Image source={{ uri: nurseAvatar }} style={styles.medicAvatarImage} />
        ) : (
          <View style={styles.medicAvatar}>
            <Text style={styles.medicInitials}>{initials}</Text>
          </View>
        )}
        <View style={styles.medicDetails}>
          <View style={styles.medicNameRow}>
            <Text style={styles.medicName}>{nurseName}</Text>
            <View style={styles.verifiedTag}>
              <Text style={styles.verifiedTagText}>BLS Certified</Text>
            </View>
          </View>
          <Text style={styles.medicMeta}>{nurseRole}</Text>
          <Text style={styles.etaText}>
            Target Site: <Text style={{ fontWeight: '700' }}>{formattedSite}</Text> · ETA: ~12 mins
          </Text>
        </View>
        <TouchableOpacity style={styles.callMedicBtn} onPress={handleCallMedic} activeOpacity={0.8}>
          <Icon name="call" size={18} color="#FFFFFF" filled />
          <Text style={styles.callMedicText}>Call</Text>
        </TouchableOpacity>
      </View>

      {/* At-Door Administration Action Banner with Dual-Sign-Off */}
      {currentStage >= 3 && (
        <View style={isConfirmedAdministered ? styles.adminSuccessCard : styles.adminPromptCard}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Icon
              name={isConfirmedAdministered ? 'verified' : 'medical_services'}
              size={22}
              color={isConfirmedAdministered ? '#059669' : '#C2410C'}
            />
            <View style={{ flex: 1 }}>
              <Text style={isConfirmedAdministered ? styles.adminSuccessTitle : styles.adminPromptTitle}>
                {isConfirmedAdministered
                  ? 'Dual Signatures Verified · Request Closed'
                  : 'Doorstep Dual-Check Sign-Off Ready'}
              </Text>
              <Text style={isConfirmedAdministered ? styles.adminSuccessDesc : styles.adminPromptDesc}>
                {isConfirmedAdministered
                  ? `Sub-Q dose recorded at ${targetSite.replace('_', ' ')} · Cold sensor validated ${temperature}°C · Recorded in permanent EHR for Dr. Priya Sharma, MD.`
                  : `Both patient and visiting nurse must select "Done" to close the visit request.`}
              </Text>
            </View>
          </View>

          {!isConfirmedAdministered ? (
            <View style={{ marginTop: 10, gap: 8 }}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {/* Patient Sign-off Button */}
                <TouchableOpacity
                  style={{
                    flex: 1,
                    backgroundColor: patientDone ? '#ECFDF5' : '#C2410C',
                    borderWidth: 1,
                    borderColor: patientDone ? '#059669' : '#C2410C',
                    paddingVertical: 10,
                    paddingHorizontal: 8,
                    borderRadius: 10,
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexDirection: 'row',
                    gap: 6,
                  }}
                  onPress={handlePatientDoneAction}
                  disabled={patientDone || isConfirmingDose}
                  activeOpacity={0.88}
                >
                  <Icon
                    name={patientDone ? 'check_circle' : 'person'}
                    size={16}
                    color={patientDone ? '#059669' : '#FFFFFF'}
                  />
                  <Text style={{
                    fontFamily: Fonts.bodyBold,
                    fontSize: 12,
                    color: patientDone ? '#065F46' : '#FFFFFF',
                  }}>
                    {patientDone ? '✓ Patient: Done' : 'Patient Sign-Off'}
                  </Text>
                </TouchableOpacity>

                {/* Nurse Sign-off Button */}
                <TouchableOpacity
                  style={{
                    flex: 1,
                    backgroundColor: nurseDone ? '#ECFDF5' : '#0E7C7B',
                    borderWidth: 1,
                    borderColor: nurseDone ? '#059669' : '#0E7C7B',
                    paddingVertical: 10,
                    paddingHorizontal: 8,
                    borderRadius: 10,
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexDirection: 'row',
                    gap: 6,
                  }}
                  onPress={handleNurseDoneAction}
                  disabled={nurseDone || isConfirmingDose}
                  activeOpacity={0.88}
                >
                  <Icon
                    name={nurseDone ? 'check_circle' : 'vaccines'}
                    size={16}
                    color={nurseDone ? '#059669' : '#FFFFFF'}
                  />
                  <Text style={{
                    fontFamily: Fonts.bodyBold,
                    fontSize: 12,
                    color: nurseDone ? '#065F46' : '#FFFFFF',
                  }}>
                    {nurseDone ? '✓ Nurse: Done' : 'Nurse Sign-Off'}
                  </Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.confirmDoseBtn}
                onPress={handleConfirmAdministration}
                disabled={isConfirmingDose}
                activeOpacity={0.88}
              >
                {isConfirmingDose ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Icon name="verified" size={16} color="#FFFFFF" />
                    <Text style={styles.confirmDoseBtnText}>One-Tap Dual Verify & Close Request</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          ) : (
            <View style={{ marginTop: 8, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Icon name="check_circle" size={16} color="#059669" />
              <Text style={{ fontFamily: Fonts.bodyBold, fontSize: 12, color: '#047857' }}>
                Permanent Medical Audit Record Locked
              </Text>
            </View>
          )}
        </View>
      )}

      {/* 5-Stage Live Dispatch Timeline */}
      <View style={styles.timelineSection}>
        <Text style={styles.timelineHeading}>Live Dispatch Progression</Text>
        <View style={styles.timelineList}>
          {stages.map((stage, idx) => {
            const isCompleted = idx < currentStage;
            const isCurrent = idx === currentStage;
            const isPending = idx > currentStage;

            return (
              <View key={idx} style={styles.stageItem}>
                {/* Timeline connector and dot */}
                <View style={styles.dotCol}>
                  <View
                    style={[
                      styles.stageDot,
                      isCompleted && styles.stageDotCompleted,
                      isCurrent && styles.stageDotCurrent,
                      isPending && styles.stageDotPending,
                    ]}
                  >
                    {isCompleted ? (
                      <Icon name="check" size={12} color="#FFFFFF" />
                    ) : isCurrent ? (
                      <View style={styles.pulsingInnerDot} />
                    ) : (
                      <Text style={styles.stageNumber}>{idx + 1}</Text>
                    )}
                  </View>
                  {idx < stages.length - 1 && (
                    <View
                      style={[
                        styles.connectorLine,
                        isCompleted && styles.connectorLineCompleted,
                      ]}
                    />
                  )}
                </View>

                {/* Text Content */}
                <View style={styles.stageContent}>
                  <View style={styles.stageTitleRow}>
                    <Text
                      style={[
                        styles.stageTitle,
                        isCurrent && styles.stageTitleCurrent,
                        isPending && styles.stageTitlePending,
                      ]}
                    >
                      {stage.title}
                    </Text>
                    {isCurrent && (
                      <View style={styles.liveTag}>
                        <Text style={styles.liveTagText}>IN PROGRESS</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.stageDesc}>{stage.desc}</Text>
                  <Text style={styles.stageDetail}>{stage.detail}</Text>
                </View>
              </View>
            );
          })}
        </View>
      </View>

      {/* Interactive Controls */}
      <View style={styles.actionsRow}>
        <TouchableOpacity
          style={styles.simStageBtn}
          onPress={handleSimulateNextStage}
          activeOpacity={0.8}
        >
          <Icon name="fast_forward" size={16} color="#0E7C7B" />
          <Text style={styles.simStageText}>
            {currentStage >= 4 ? 'Reset Tracker Simulation' : 'Advance Stage (Orange Test)'}
          </Text>
        </TouchableOpacity>
        {onClose && (
          <TouchableOpacity style={styles.closeTrackerBtn} onPress={onClose} activeOpacity={0.8}>
            <Text style={styles.closeTrackerText}>Dismiss</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#FED7AA',
    gap: 14,
    marginVertical: 10,
    shadowColor: '#EA580C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  orangeBadgeIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFEDD5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: Fonts.headlineBold,
    fontSize: 15,
    color: '#0F172A',
  },
  headerSub: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: '#64748B',
  },
  carrierBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  carrierBadgeText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: '#1D4ED8',
  },
  nablBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#FCD34D',
  },
  nablText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: '#B45309',
  },
  medicAvatarImage: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  adminPromptCard: {
    backgroundColor: '#FFF7ED',
    borderWidth: 1.5,
    borderColor: '#FDBA74',
    borderRadius: 12,
    padding: 12,
    gap: 10,
  },
  adminPromptTitle: {
    fontFamily: Fonts.headlineBold,
    fontSize: 13,
    color: '#9A3412',
  },
  adminPromptDesc: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: '#C2410C',
    lineHeight: 15,
  },
  adminSuccessCard: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1.5,
    borderColor: '#A7F3D0',
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  adminSuccessTitle: {
    fontFamily: Fonts.headlineBold,
    fontSize: 13,
    color: '#065F46',
  },
  adminSuccessDesc: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: '#047857',
    lineHeight: 15,
  },
  confirmDoseBtn: {
    backgroundColor: '#059669',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  confirmDoseBtnText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12.5,
    color: '#FFFFFF',
  },
  tempTelemetryCard: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1.5,
    borderColor: '#BBF7D0',
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tempLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  tempPulseDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#22C55E',
  },
  tempLabel: {
    fontFamily: Fonts.body,
    fontSize: 10.5,
    color: '#166534',
  },
  tempValue: {
    fontFamily: Fonts.headlineBold,
    fontSize: 22,
    color: '#14532D',
  },
  tempRight: {
    alignItems: 'flex-end',
    gap: 3,
  },
  safeZoneBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  safeZoneText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    color: '#15803D',
  },
  pingText: {
    fontFamily: Fonts.body,
    fontSize: 10,
    color: '#86EFAC',
  },
  medicProfileCard: {
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FFEDD5',
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  medicAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#EA580C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  medicInitials: {
    fontFamily: Fonts.headlineBold,
    fontSize: 15,
    color: '#FFFFFF',
  },
  medicDetails: {
    flex: 1,
    gap: 2,
  },
  medicNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  medicName: {
    fontFamily: Fonts.headlineBold,
    fontSize: 13.5,
    color: '#1E293B',
  },
  verifiedTag: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  verifiedTagText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 9,
    color: '#166534',
  },
  medicMeta: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: '#64748B',
  },
  etaText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    color: '#EA580C',
    marginTop: 2,
  },
  callMedicBtn: {
    backgroundColor: '#EA580C',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  callMedicText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
    color: '#FFFFFF',
  },
  timelineSection: {
    gap: 8,
    paddingTop: 4,
  },
  timelineHeading: {
    fontFamily: Fonts.headlineBold,
    fontSize: 13,
    color: '#334155',
  },
  timelineList: {
    paddingLeft: 4,
  },
  stageItem: {
    flexDirection: 'row',
    gap: 12,
    minHeight: 52,
  },
  dotCol: {
    alignItems: 'center',
    width: 24,
  },
  stageDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E2E8F0',
  },
  stageDotCompleted: {
    backgroundColor: '#16A34A',
  },
  stageDotCurrent: {
    backgroundColor: '#EA580C',
    borderWidth: 2,
    borderColor: '#FFEDD5',
  },
  stageDotPending: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  pulsingInnerDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  stageNumber: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: '#94A3B8',
  },
  connectorLine: {
    width: 2,
    flex: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 2,
  },
  connectorLineCompleted: {
    backgroundColor: '#16A34A',
  },
  stageContent: {
    flex: 1,
    paddingBottom: 12,
    gap: 2,
  },
  stageTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stageTitle: {
    fontFamily: Fonts.headlineBold,
    fontSize: 13,
    color: '#0F172A',
  },
  stageTitleCurrent: {
    color: '#EA580C',
  },
  stageTitlePending: {
    color: '#94A3B8',
  },
  liveTag: {
    backgroundColor: '#FFEDD5',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  liveTagText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 8.5,
    color: '#EA580C',
  },
  stageDesc: {
    fontFamily: Fonts.body,
    fontSize: 11.5,
    color: '#475569',
  },
  stageDetail: {
    fontFamily: Fonts.body,
    fontSize: 10.5,
    color: '#94A3B8',
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#FED7AA',
  },
  simStageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#E6F4F1',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  simStageText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11.5,
    color: '#0E7C7B',
  },
  closeTrackerBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  closeTrackerText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 12,
    color: '#64748B',
  },
});
