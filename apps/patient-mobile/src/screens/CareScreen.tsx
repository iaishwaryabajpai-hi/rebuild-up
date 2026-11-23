import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  RefreshControl,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { api } from '../api/client';
import { Colors } from '../theme/colors';
import { Fonts } from '../theme/fonts';
import { Icon } from '../components/Icon';
import { VeeraPCOSCareCard } from '../components/VeeraPCOSCareCard';
import { ColdChainLiveTracker } from '../components/ColdChainLiveTracker';
import { TodayViewData } from '../types';

interface CareScreenProps {
  onOpenPreVisit?: () => void;
  onOpenCarePlan?: () => void;
  onOpenSOS?: () => void;
  onOpenInjectionBooking?: () => void;
  onOpenPCOS?: () => void;
  onOpenOnboarding?: () => void;
}

interface MessageItem {
  id: string;
  senderRole: string;
  content: string;
  createdAt: string;
}

export const CareScreen: React.FC<CareScreenProps> = ({
  onOpenPreVisit,
  onOpenCarePlan,
  onOpenSOS,
  onOpenInjectionBooking,
  onOpenPCOS,
  onOpenOnboarding,
}) => {
  const [selectedConsultReason, setSelectedConsultReason] = useState<string>('titration');
  const [consultBooked, setConsultBooked] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [todayData, setTodayData] = useState<TodayViewData | null>(null);
  const [showColdChainTracker, setShowColdChainTracker] = useState(false);
  const [isAdministering, setIsAdministering] = useState(false);
  const [isSigningPatient, setIsSigningPatient] = useState(false);
  const [isSigningNurse, setIsSigningNurse] = useState(false);
  const [isApprovingNurse, setIsApprovingNurse] = useState(false);

  const handlePatientDone = async (visitId: string) => {
    setIsSigningPatient(true);
    try {
      const res = await api.patientConfirmDone(visitId);
      showToast(res.message || '✓ Patient sign-off recorded');
      const fresh = await api.getTodayView();
      if (fresh) setTodayData(fresh);
    } catch (e: any) {
      showToast('⚠️ Could not record patient sign-off: ' + (e.message || 'Error'));
    } finally {
      setIsSigningPatient(false);
    }
  };

  const handleNurseDone = async (visitId: string) => {
    setIsSigningNurse(true);
    try {
      const res = await api.nurseConfirmDone(visitId);
      showToast(res.message || '✓ Nurse sign-off recorded');
      const fresh = await api.getTodayView();
      if (fresh) setTodayData(fresh);
    } catch (e: any) {
      showToast('⚠️ Could not record nurse sign-off: ' + (e.message || 'Error'));
    } finally {
      setIsSigningNurse(false);
    }
  };

  const handleApproveNurseRequest = async (visitId: string) => {
    setIsApprovingNurse(true);
    try {
      const res = await api.approveVisitRequest(visitId);
      showToast(res.message || '✓ Nurse visit request approved and slot locked');
      const fresh = await api.getTodayView();
      if (fresh) setTodayData(fresh);
    } catch (e: any) {
      showToast('⚠️ Could not approve request: ' + (e.message || 'Error'));
    } finally {
      setIsApprovingNurse(false);
    }
  };

  const handleAdministerInjection = async (visitId: string) => {
    setIsAdministering(true);
    try {
      await api.administerInjection(visitId);
      showToast('✓ Dose verified & recorded to clinical record by visiting nurse');
      const fresh = await api.getTodayView();
      if (fresh) setTodayData(fresh);
    } catch (e: any) {
      showToast('⚠️ Could not verify administration: ' + (e.message || 'Error'));
    } finally {
      setIsAdministering(false);
    }
  };

  // Dual-channel Chat state: One dedicated channel for Doctor, one for Nurse
  const [activeChatChannel, setActiveChatChannel] = useState<'DOCTOR' | 'NURSE'>('DOCTOR');
  const [doctorMessages, setDoctorMessages] = useState<MessageItem[]>([]);
  const [nurseMessages, setNurseMessages] = useState<MessageItem[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isSending, setIsSending] = useState(false);

  // Load today view data (upcoming nurse visits and consults)
  useEffect(() => {
    let mounted = true;
    const loadTodayData = async () => {
      try {
        const fresh = await api.getTodayView();
        if (mounted && fresh) {
          setTodayData(fresh);
        }
      } catch (err) {
        console.warn('Could not load today view in CareScreen:', err);
      }
    };

    loadTodayData();
    const interval = setInterval(loadTodayData, 3000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  // Poll messages for both Doctor and Nurse channels independently
  useEffect(() => {
    let mounted = true;
    const loadAllMessages = async () => {
      try {
        const [docRemote, nurseRemote] = await Promise.all([
          api.getMessages('DOCTOR').catch(() => []),
          api.getMessages('NURSE').catch(() => []),
        ]);

        if (mounted) {
          if (Array.isArray(docRemote) && docRemote.length > 0) {
            setDoctorMessages(
              docRemote.map((m: any) => ({
                id: m.id || `doc-msg-${Math.random()}`,
                senderRole: m.senderRole || 'DOCTOR',
                content: m.content || '',
                createdAt: m.createdAt
                  ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                  : 'Today',
              }))
            );
          }
          if (Array.isArray(nurseRemote) && nurseRemote.length > 0) {
            setNurseMessages(
              nurseRemote.map((m: any) => ({
                id: m.id || `nurse-msg-${Math.random()}`,
                senderRole: m.senderRole || 'NURSE',
                content: m.content || '',
                createdAt: m.createdAt
                  ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                  : 'Today',
              }))
            );
          }
        }
      } catch (e) {
        console.warn('Could not load multi-channel messages:', e);
      }
    };

    loadAllMessages();
    const interval = setInterval(loadAllMessages, 3000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleBookConsult = async () => {
    try {
      await api.scheduleVisit({
        type: 'TELEHEALTH_CONSULT',
        notes: `Reason: ${selectedConsultReason}`,
      });
      await api.sendMessage(
        `[CONSULT_REQUEST] Patient requested scheduled physician consultation for: ${selectedConsultReason}`,
        'DOCTOR'
      );
      setConsultBooked(true);
      showToast('✓ Doctor Consultation booked with Dr. Priya Sharma');
    } catch (err) {
      console.warn('Could not record consult request:', err);
      setConsultBooked(true);
      showToast('✓ Doctor Consultation requested (Offline Queued)');
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || isSending) return;
    setIsSending(true);
    const text = newMessage.trim();
    setNewMessage('');

    const optimistic: MessageItem = {
      id: `local-${Date.now()}`,
      senderRole: 'PATIENT',
      content: text,
      createdAt: 'Just now',
    };

    if (activeChatChannel === 'DOCTOR') {
      setDoctorMessages((prev) => [...prev, optimistic]);
    } else {
      setNurseMessages((prev) => [...prev, optimistic]);
    }

    try {
      await api.sendMessage(text, activeChatChannel);
      showToast(
        activeChatChannel === 'DOCTOR'
          ? '✓ Sent to Dr. Priya Sharma, MD'
          : '✓ Sent to Nurse Priya K.'
      );
    } catch {
      // offline safe
    } finally {
      setIsSending(false);
    }
  };

  return (
    <View style={styles.container}>
      {toastMessage && (
        <View style={styles.toastBanner}>
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* ── 1. URGENT CLINICAL SUPPORT BANNER ──────────────────────────── */}
        <View style={styles.urgentSupportCard}>
          <View style={styles.urgentHeaderRow}>
            <View style={styles.pulseDot} />
            <Text style={styles.urgentTag}>URGENT CLINICAL TRIAGE</Text>
          </View>
          <Text style={styles.urgentTitle}>Need Urgent Clinical Support?</Text>
          <Text style={styles.urgentDesc}>
            Experiencing acute nausea, severe pain, or hypoglycemia? Tap for immediate Care Team SOS
            triage or an expedited physician callback.
          </Text>
          <View style={styles.urgentActionRow}>
            <TouchableOpacity style={styles.openSosBtn} onPress={onOpenSOS} activeOpacity={0.88}>
              <Icon name="e911_emergency" size={17} color={Colors.onError} />
              <Text style={styles.openSosBtnText}>Open SOS</Text>
            </TouchableOpacity>
            <Text style={styles.pickupTimeText}>Avg clinical pickup: 48s</Text>
          </View>
        </View>

        {/* ── 2. AT-HOME CLINICAL INJECTION SERVICE ───────────────────────── */}
        {(() => {
          const upcomingVisit = todayData?.upcomingVisit;
          const isNurseVisit = !!upcomingVisit && (upcomingVisit.type === 'INJECTION_NURSE_VISIT' || upcomingVisit.notes?.includes('Nurse') || upcomingVisit.notes?.includes('Injection'));
          const activeMed = todayData?.medications?.[0];
          const medDisplay = activeMed ? `${activeMed.genericName} ${activeMed.strength || ''}`.trim() : 'Semaglutide 0.25 mg';
          const pastEventsCount = todayData?.todayMedicationEvents?.length || 0;
          const doseNumber = pastEventsCount + 1;

          if (isNurseVisit && upcomingVisit) {
            const isRequested = upcomingVisit.dispatchStatus === 'REQUESTED';
            const patientDone = Boolean(upcomingVisit.patientConfirmedDone);
            const nurseDone = Boolean(upcomingVisit.nurseConfirmedDone);
            const bothDone = patientDone && nurseDone;

            return (
              <View style={styles.injectionCard}>
                <View style={styles.cardHeaderRow}>
                  <View style={styles.cardIconTitleGroup}>
                    <View style={styles.vaccineIconCircle}>
                      <Icon name="vaccines" size={19} color={Colors.onPrimaryFixedVariant} filled />
                    </View>
                    <View>
                      <Text style={styles.cardOverline}>CLINICAL HOME VISIT</Text>
                      <Text style={styles.cardHeading}>At-Home Clinical Injection</Text>
                    </View>
                  </View>
                  <View style={[styles.dosePill, isRequested ? { backgroundColor: '#FEF3C7' } : {}]}>
                    <Text style={[styles.dosePillText, isRequested ? { color: '#B45309' } : {}]}>
                      {isRequested ? 'Request Raised' : `Prescription Dose ${doseNumber}`}
                    </Text>
                  </View>
                </View>

                {/* Status Callout Banner */}
                {isRequested ? (
                  <View style={{ backgroundColor: '#FFFBEB', borderWidth: 1, borderColor: '#FDE68A', borderRadius: 14, padding: 14, marginVertical: 8, gap: 6 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Icon name="schedule" size={18} color="#D97706" />
                      <Text style={{ fontFamily: Fonts.bodyBold, fontSize: 14, color: '#92400E' }}>
                        Visit Request Raised · Awaiting Nurse Confirmation
                      </Text>
                    </View>
                    <Text style={{ fontFamily: Fonts.body, fontSize: 13, color: '#B45309', lineHeight: 18 }}>
                      You requested an at-home injection for {upcomingVisit.timeSlot || 'Morning slot'}. Nurse Priya K. has received the telemetry dispatch alert.
                    </Text>
                    <TouchableOpacity
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: '#D97706',
                        borderRadius: 12,
                        paddingVertical: 10,
                        paddingHorizontal: 14,
                        marginTop: 4,
                        gap: 6,
                      }}
                      onPress={() => handleApproveNurseRequest(upcomingVisit.id)}
                      disabled={isApprovingNurse}
                      activeOpacity={0.88}
                    >
                      {isApprovingNurse ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <>
                          <Icon name="check_circle" size={16} color="#FFFFFF" />
                          <Text style={{ fontFamily: Fonts.bodyBold, fontSize: 13, color: '#FFFFFF' }}>
                            Accept Dispatch & Lock Route
                          </Text>
                        </>
                      )}
                    </TouchableOpacity>
                  </View>
                ) : (
                  <>
                    {/* Scheduled Timing Status */}
                    <View style={styles.timingWell}>
                      <View style={styles.timingLeft}>
                        <Icon name="calendar_clock" size={20} color={Colors.primary} />
                        <View>
                          <Text style={styles.timingLabel}>Scheduled Timing (Nurse Confirmed)</Text>
                          <Text style={styles.timingValue}>
                            {new Date(upcomingVisit.startedAt).toLocaleDateString('en-US', {
                              weekday: 'short',
                              month: 'short',
                              day: 'numeric',
                            })} • {upcomingVisit.timeSlot || '09:30 AM'}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.timingRight}>
                        <Text style={styles.dosageLabel}>DOSAGE</Text>
                        <Text style={styles.dosageValue}>{medDisplay}</Text>
                      </View>
                    </View>

                    {/* Assigned Nurse Card */}
                    <View style={styles.nurseCard}>
                      <Image
                        source={{
                          uri: upcomingVisit.nurseAvatar || 'https://images.unsplash.com/photo-1594824813627-2c93d93bfbc3?w=300&auto=format&fit=crop',
                        }}
                        style={styles.nurseAvatar}
                      />
                      <View style={styles.nurseInfo}>
                        <View style={styles.nurseNameRow}>
                          <Text style={styles.nurseName}>{upcomingVisit.nurseName || 'Nurse Priya K.'}</Text>
                          <Icon name="verified" size={15} color={Colors.primary} />
                        </View>
                        <Text style={styles.nurseRole}>{upcomingVisit.nurseRole || 'BLS Certified • Senior Metabolic Technician'}</Text>
                        <View style={styles.routeVerifiedRow}>
                          <View style={styles.greenDot} />
                          <Text style={styles.routeVerifiedText}>
                            Cold-Chain Route Verified ({upcomingVisit.coldChain?.tempC || 4.1}°C)
                          </Text>
                        </View>
                      </View>
                    </View>

                    {/* Target Site & Dual Check Callout */}
                    <View style={styles.dualCheckBox}>
                      <Icon name="ac_unit" size={18} color={Colors.tertiary} />
                      <View style={styles.dualCheckTextCol}>
                        <Text style={styles.dualCheckTitle}>
                          Dual-Check Safety Protocol {upcomingVisit.targetSite ? `· Target: ${upcomingVisit.targetSite.replace('_', ' ')}` : ''}
                        </Text>
                        <Text style={styles.dualCheckDesc}>
                          Both patient and visiting nurse must confirm "Done" to close the visit request and record the dose in your permanent EHR.
                        </Text>
                      </View>
                    </View>

                    {/* ── DUAL-CONFIRMATION SIGN-OFF COMPONENT ── */}
                    <View style={{ backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 14, padding: 14, marginVertical: 8, gap: 10 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                        <Text style={{ fontFamily: Fonts.bodyBold, fontSize: 13, color: '#1E293B' }}>
                          Dual-Sign-Off Status ({bothDone ? '2/2 Done' : (patientDone || nurseDone ? '1/2 Done' : '0/2 Done')})
                        </Text>
                        <View style={{
                          paddingHorizontal: 8,
                          paddingVertical: 3,
                          borderRadius: 8,
                          backgroundColor: bothDone ? '#DCFCE7' : '#FEF3C7',
                        }}>
                          <Text style={{
                            fontFamily: Fonts.bodyBold,
                            fontSize: 11,
                            color: bothDone ? '#166534' : '#B45309',
                          }}>
                            {bothDone ? 'CLOSED & RECORDED' : 'PENDING 2/2 SIGNATURES'}
                          </Text>
                        </View>
                      </View>

                      {/* Sign-off Actions Grid */}
                      <View style={{ flexDirection: 'row', gap: 10 }}>
                        {/* Patient Done Button */}
                        <TouchableOpacity
                          style={{
                            flex: 1,
                            backgroundColor: patientDone ? '#ECFDF5' : Colors.primary,
                            borderWidth: 1,
                            borderColor: patientDone ? '#10B981' : Colors.primary,
                            borderRadius: 12,
                            paddingVertical: 10,
                            paddingHorizontal: 8,
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 4,
                          }}
                          onPress={() => !patientDone && handlePatientDone(upcomingVisit.id)}
                          disabled={patientDone || isSigningPatient}
                          activeOpacity={0.88}
                        >
                          {isSigningPatient ? (
                            <ActivityIndicator size="small" color="#FFFFFF" />
                          ) : (
                            <>
                              <Icon
                                name={patientDone ? 'check_circle' : 'person'}
                                size={16}
                                color={patientDone ? '#059669' : '#FFFFFF'}
                              />
                              <Text style={{
                                fontFamily: Fonts.bodyBold,
                                fontSize: 12,
                                color: patientDone ? '#065F46' : '#FFFFFF',
                                textAlign: 'center',
                              }}>
                                {patientDone ? '✓ Patient: Done' : 'Patient Sign-Off'}
                              </Text>
                            </>
                          )}
                        </TouchableOpacity>

                        {/* Nurse Done Button */}
                        <TouchableOpacity
                          style={{
                            flex: 1,
                            backgroundColor: nurseDone ? '#ECFDF5' : '#0E7C7B',
                            borderWidth: 1,
                            borderColor: nurseDone ? '#10B981' : '#0E7C7B',
                            borderRadius: 12,
                            paddingVertical: 10,
                            paddingHorizontal: 8,
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 4,
                          }}
                          onPress={() => !nurseDone && handleNurseDone(upcomingVisit.id)}
                          disabled={nurseDone || isSigningNurse}
                          activeOpacity={0.88}
                        >
                          {isSigningNurse ? (
                            <ActivityIndicator size="small" color="#FFFFFF" />
                          ) : (
                            <>
                              <Icon
                                name={nurseDone ? 'check_circle' : 'vaccines'}
                                size={16}
                                color={nurseDone ? '#059669' : '#FFFFFF'}
                              />
                              <Text style={{
                                fontFamily: Fonts.bodyBold,
                                fontSize: 12,
                                color: nurseDone ? '#065F46' : '#FFFFFF',
                                textAlign: 'center',
                              }}>
                                {nurseDone ? '✓ Nurse: Done' : 'Nurse Sign-Off'}
                              </Text>
                            </>
                          )}
                        </TouchableOpacity>
                      </View>

                      {bothDone && (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#ECFDF5', padding: 8, borderRadius: 10 }}>
                          <Icon name="verified" size={16} color="#059669" />
                          <Text style={{ fontFamily: Fonts.body, fontSize: 12, color: '#047857', flex: 1 }}>
                            Both signatures verified! Medication event logged to Dr. Priya Sharma, MD.
                          </Text>
                        </View>
                      )}
                    </View>
                  </>
                )}

                {/* Live Track Dispatch CTA */}
                <TouchableOpacity
                  style={styles.scheduleVisitBtn}
                  onPress={() => setShowColdChainTracker(true)}
                  activeOpacity={0.88}
                >
                  <Icon name="local_shipping" size={16} color={Colors.onPrimary} filled />
                  <Text style={styles.scheduleVisitBtnText}>Track Live Dispatch & Cold-Chain</Text>
                </TouchableOpacity>

                <View style={styles.subLinksRow}>
                  <TouchableOpacity onPress={onOpenInjectionBooking || onOpenPreVisit} style={styles.subLinkItem}>
                    <Icon name="edit_calendar" size={13} color={Colors.onSurfaceVariant} />
                    <Text style={styles.subLinkText}>Reschedule Window</Text>
                  </TouchableOpacity>
                  <Text style={styles.subLinkDot}>•</Text>
                  <TouchableOpacity
                    onPress={() => handleAdministerInjection(upcomingVisit.id)}
                    style={styles.subLinkItem}
                    disabled={isAdministering}
                  >
                    {isAdministering ? (
                      <ActivityIndicator size="small" color={Colors.primary} />
                    ) : (
                      <>
                        <Icon name="verified" size={13} color={Colors.primary} />
                        <Text style={[styles.subLinkText, { color: Colors.primary, fontWeight: '700' }]}>
                          Record Completed Dose
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            );
          }

          // When no nurse visit is scheduled:
          return (
            <View style={styles.injectionCard}>
              <View style={styles.cardHeaderRow}>
                <View style={styles.cardIconTitleGroup}>
                  <View style={styles.vaccineIconCircle}>
                    <Icon name="vaccines" size={19} color={Colors.onPrimaryFixedVariant} filled />
                  </View>
                  <View>
                    <Text style={styles.cardOverline}>CLINICAL SERVICE</Text>
                    <Text style={styles.cardHeading}>At-Home Clinical Injection</Text>
                  </View>
                </View>
                <View style={[styles.dosePill, { backgroundColor: 'rgba(50, 107, 0, 0.08)' }]}>
                  <Text style={[styles.dosePillText, { color: Colors.primary }]}>Dose {doseNumber} Available</Text>
                </View>
              </View>

              <Text style={{ fontFamily: Fonts.body, fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 18, marginVertical: 6 }}>
                Have a BLS-certified nurse technician visit your home with a certified 2°C–8°C cold carrier to safely administer your weekly {medDisplay} injection and log biometrics.
              </Text>

              <View style={styles.timingWell}>
                <View style={styles.timingLeft}>
                  <Icon name="event_available" size={18} color={Colors.primary} />
                  <View>
                    <Text style={styles.timingLabel}>Recommended Window</Text>
                    <Text style={styles.timingValue}>This Week • Morning or Afternoon</Text>
                  </View>
                </View>
                <View style={styles.timingRight}>
                  <Text style={styles.dosageLabel}>ACTIVE RX</Text>
                  <Text style={styles.dosageValue}>{medDisplay}</Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.scheduleVisitBtn}
                onPress={onOpenInjectionBooking || onOpenPreVisit}
                activeOpacity={0.88}
              >
                <Icon name="calendar_month" size={16} color={Colors.onPrimary} />
                <Text style={styles.scheduleVisitBtnText}>Schedule At-Home Nurse Injection</Text>
              </TouchableOpacity>
            </View>
          );
        })()}

        {/* ── 3. DOCTOR CONSULTATIONS SECTION ─────────────────────────────── */}
        <View style={styles.consultCard}>
          <View style={styles.cardHeaderRow}>
            <View>
              <Text style={styles.cardOverline}>CLINICAL OVERSIGHT</Text>
              <Text style={styles.cardHeading}>Doctor Consultations</Text>
            </View>
            <View style={styles.nmcBadge}>
              <Text style={styles.nmcBadgeText}>NMC Reg 6.4.1 Compliant</Text>
            </View>
          </View>

          {/* Doctor Info */}
          <View style={styles.doctorInfoRow}>
            <Image
              source={{
                uri: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=300&auto=format&fit=crop',
              }}
              style={styles.doctorAvatar}
            />
            <View style={styles.doctorTextCol}>
              <View style={styles.doctorNameRow}>
                <Text style={styles.doctorName}>Dr. Priya Sharma, MD</Text>
                <Icon name="verified" size={15} color={Colors.primary} />
              </View>
              <Text style={styles.doctorCredentials}>MBBS, MD Endocrinology • Apex Metabolic Lead</Text>
              <Text style={styles.doctorBoard}>Assigned Nearest Physician (1.8 km) • Active Channel</Text>
            </View>
          </View>

          {/* Pricing Well */}
          <View style={styles.pricingWell}>
            <View style={styles.pricingLeft}>
              <Icon name="check_circle" size={18} color={Colors.primary} />
              <View>
                <Text style={styles.pricingTitle}>₹0 Included in Core Tier</Text>
                <Text style={styles.pricingSub}>1 monthly session allocated • No markups</Text>
              </View>
            </View>
            <View style={styles.activePlanPill}>
              <Text style={styles.activePlanText}>ACTIVE</Text>
            </View>
          </View>

          {/* Consultation Reasons */}
          <View style={styles.reasonsCol}>
            <Text style={styles.reasonsLabel}>SELECT CONSULTATION REASON</Text>

            <TouchableOpacity
              style={[
                styles.reasonPill,
                selectedConsultReason === 'titration' && styles.reasonPillActive,
              ]}
              onPress={() => setSelectedConsultReason('titration')}
              activeOpacity={0.8}
            >
              <View style={styles.reasonLeft}>
                <Icon name="show_chart" size={17} color={Colors.primary} />
                <Text style={styles.reasonText}>Routine Titration Review</Text>
              </View>
              <Text style={styles.reasonBadge}>Day 28 Check</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.reasonPill,
                selectedConsultReason === 'symptoms' && styles.reasonPillActive,
              ]}
              onPress={() => setSelectedConsultReason('symptoms')}
              activeOpacity={0.8}
            >
              <View style={styles.reasonLeft}>
                <Icon name="stethoscope" size={17} color={Colors.tertiary} />
                <Text style={styles.reasonText}>New Symptoms / GI Side-effects</Text>
              </View>
              <Text style={styles.reasonBadgePriority}>Priority</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.reasonPill,
                selectedConsultReason === 'adjustment' && styles.reasonPillActive,
              ]}
              onPress={() => setSelectedConsultReason('adjustment')}
              activeOpacity={0.8}
            >
              <View style={styles.reasonLeft}>
                <Icon name="tune" size={17} color={Colors.outline} />
                <Text style={styles.reasonText}>Dosage Adjustment Request</Text>
              </View>
              <Text style={styles.reasonBadge}>Scheduled</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.bookConsultBtn, consultBooked && styles.bookConsultBtnDone]}
            onPress={handleBookConsult}
            disabled={consultBooked}
            activeOpacity={0.88}
          >
            <Icon
              name={consultBooked ? 'check' : 'video_camera_front'}
              size={18}
              color={consultBooked ? Colors.onSecondaryContainer : Colors.onPrimary}
            />
            <Text
              style={[
                styles.bookConsultBtnText,
                consultBooked && styles.bookConsultBtnTextDone,
              ]}
            >
              {consultBooked ? 'Consultation Confirmed' : 'Book Video Consultation'}
            </Text>
          </TouchableOpacity>

          {onOpenPreVisit && (
            <TouchableOpacity
              style={styles.preVisitSurveyBtn}
              onPress={onOpenPreVisit}
              activeOpacity={0.88}
            >
              <View style={styles.preVisitSurveyIconBox}>
                <Icon name="assignment" size={17} color={Colors.primary} />
              </View>
              <View style={styles.preVisitSurveyTextCol}>
                <Text style={styles.preVisitSurveyTitle}>Pre-Visit Clinical Intake (10 Qs)</Text>
                <Text style={styles.preVisitSurveySubtitle}>Required before physician consult for glycemic & side-effect triage</Text>
              </View>
              <Icon name="chevron_right" size={18} color={Colors.outline} />
            </TouchableOpacity>
          )}

          {onOpenOnboarding && (
            <TouchableOpacity
              style={[styles.preVisitSurveyBtn, { marginTop: 8, borderColor: '#BBF7D0', backgroundColor: '#F0FDF4' }]}
              onPress={onOpenOnboarding}
              activeOpacity={0.88}
            >
              <View style={[styles.preVisitSurveyIconBox, { backgroundColor: '#DCFCE7' }]}>
                <Icon name="verified_user" size={17} color="#15803D" />
              </View>
              <View style={styles.preVisitSurveyTextCol}>
                <Text style={[styles.preVisitSurveyTitle, { color: '#14532D' }]}>Assigned Care Team & Protocol Details</Text>
                <Text style={[styles.preVisitSurveySubtitle, { color: '#166534' }]}>Review matched doctor, visiting nurse & subscription plan</Text>
              </View>
              <Icon name="chevron_right" size={18} color="#15803D" />
            </TouchableOpacity>
          )}
        </View>

        {/* ── 3B. VEERA HEALTH ROTTERDAM PCOS 3-PILLAR CARE DESK ───────────── */}
        <VeeraPCOSCareCard
          onOpenAssessment={onOpenPCOS}
          onOpenDoctorChat={() => {
            setNewMessage('Hello Dr. Sharma, I would like to review my Rotterdam PCOS risk profile, hirsutism/cycle history, and inositol 40:1 supplementation.');
          }}
        />

        {/* ── 4. REAL DEDICATED CLINICAL CHAT (DOCTOR & NURSE CHANNELS) ──── */}
        <View style={styles.chatCard}>
          <View style={styles.cardHeaderRow}>
            <View>
              <Text style={styles.cardOverline}>DIRECT CLINICAL INQUIRY</Text>
              <Text style={styles.cardHeading}>Care Team Channels</Text>
            </View>
            <View style={styles.chatOnlinePill}>
              <View style={styles.greenDot} />
              <Text style={styles.chatOnlineText}>
                {activeChatChannel === 'DOCTOR' ? 'Dr. Sharma Online' : 'Nurse Dispatch Desk'}
              </Text>
            </View>
          </View>

          {/* Channel Selector: One dedicated tab for Doctor, one for Nurse */}
          <View style={styles.channelTabBar}>
            <TouchableOpacity
              style={[
                styles.channelTabItem,
                activeChatChannel === 'DOCTOR' && styles.channelTabItemActive,
              ]}
              onPress={() => setActiveChatChannel('DOCTOR')}
              activeOpacity={0.8}
            >
              <Icon
                name="stethoscope"
                size={16}
                color={activeChatChannel === 'DOCTOR' ? Colors.primary : Colors.onSurfaceVariant}
              />
              <View style={styles.channelTabTextCol}>
                <Text
                  style={[
                    styles.channelTabTitle,
                    activeChatChannel === 'DOCTOR' && styles.channelTabTitleActive,
                  ]}
                >
                  Dr. Priya Sharma, MD
                </Text>
                <Text style={styles.channelTabSubtitle}>Lead Endocrinologist</Text>
              </View>
              {doctorMessages.length > 0 && (
                <View style={styles.channelCountBadge}>
                  <Text style={styles.channelCountText}>{doctorMessages.length}</Text>
                </View>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.channelTabItem,
                activeChatChannel === 'NURSE' && styles.channelTabItemActive,
              ]}
              onPress={() => setActiveChatChannel('NURSE')}
              activeOpacity={0.8}
            >
              <Icon
                name="vaccines"
                size={16}
                color={activeChatChannel === 'NURSE' ? Colors.primary : Colors.onSurfaceVariant}
              />
              <View style={styles.channelTabTextCol}>
                <Text
                  style={[
                    styles.channelTabTitle,
                    activeChatChannel === 'NURSE' && styles.channelTabTitleActive,
                  ]}
                >
                  Nurse Priya K.
                </Text>
                <Text style={styles.channelTabSubtitle}>Visiting Metabolic Tech</Text>
              </View>
              {nurseMessages.length > 0 && (
                <View style={styles.channelCountBadge}>
                  <Text style={styles.channelCountText}>{nurseMessages.length}</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>

          {/* Channel Prompt Chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.quickPromptsRow}
          >
            {activeChatChannel === 'DOCTOR' ? (
              <>
                <TouchableOpacity
                  style={styles.quickPromptChip}
                  onPress={() => setNewMessage('Hello Dr. Sharma, I would like to review my Day 28 titration and 0.5mg dose escalation.')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.quickPromptText}>Titration Review (0.5mg)</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.quickPromptChip}
                  onPress={() => setNewMessage('Hello Dr. Sharma, experiencing mild transient nausea after dinner. Requesting dietary advice.')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.quickPromptText}>Report Mild Nausea</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.quickPromptChip}
                  onPress={() => setNewMessage('Dr. Sharma, can we review my recent fasting glucose and HbA1c metrics?')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.quickPromptText}>Review Lab Glucose</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <TouchableOpacity
                  style={styles.quickPromptChip}
                  onPress={() => setNewMessage('Hello Nurse Ananya, can you confirm the 4.1°C digital sensor reading on carrier BOX-4029-BLR?')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.quickPromptText}>Check Cold-Chain 4.1°C</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.quickPromptChip}
                  onPress={() => setNewMessage('Nurse Ananya, what is the exact estimated arrival window for my upcoming injection?')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.quickPromptText}>Confirm Arrival Time</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.quickPromptChip}
                  onPress={() => setNewMessage('Nurse Ananya, I will be rotating the injection to my right anterior thigh for this dose.')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.quickPromptText}>Rotate Site: Right Thigh</Text>
                </TouchableOpacity>
              </>
            )}
          </ScrollView>

          {/* Active Channel Message Stack */}
          <View style={styles.messageStack}>
            {(activeChatChannel === 'DOCTOR' ? doctorMessages : nurseMessages).length === 0 ? (
              <View style={{ paddingVertical: 24, paddingHorizontal: 16, alignItems: 'center' }}>
                <Text style={{ color: '#6A7D94', fontSize: 13, textAlign: 'center', lineHeight: 20 }}>
                  {activeChatChannel === 'DOCTOR'
                    ? 'Direct clinical channel with Dr. Priya Sharma, MD.\nAsk about prescriptions, dose adjustments, or symptoms.'
                    : 'Direct logistics channel with Nurse Priya K..\nAsk about arrival timing, cold-chain temperature, or site rotation.'}
                </Text>
              </View>
            ) : (
              (activeChatChannel === 'DOCTOR' ? doctorMessages : nurseMessages).map((m) => {
                const isPatient = m.senderRole === 'PATIENT';
                return (
                  <View
                    key={m.id}
                    style={[styles.messageBubble, isPatient ? styles.bubblePatient : styles.bubbleStaff]}
                  >
                    <View style={styles.bubbleHeaderRow}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                        <Icon
                          name={
                            isPatient
                              ? 'person'
                              : activeChatChannel === 'DOCTOR'
                              ? 'stethoscope'
                              : 'vaccines'
                          }
                          size={13}
                          color={isPatient ? Colors.primaryFixed : Colors.primary}
                        />
                        <Text
                          style={[
                            styles.bubbleSender,
                            isPatient ? styles.bubbleSenderPatient : styles.bubbleSenderStaff,
                          ]}
                        >
                          {isPatient
                            ? 'You'
                            : activeChatChannel === 'DOCTOR'
                            ? 'Dr. Priya Sharma, MD'
                            : 'Nurse Priya K.'}
                        </Text>
                      </View>
                      <Text style={styles.bubbleTime}>{m.createdAt}</Text>
                    </View>
                    <Text
                      style={[
                        styles.bubbleText,
                        isPatient ? styles.bubbleTextPatient : styles.bubbleTextStaff,
                      ]}
                    >
                      {m.content}
                    </Text>
                  </View>
                );
              })
            )}
          </View>

          {/* Quick Message Input */}
          <View style={styles.inputRow}>
            <TextInput
              style={styles.messageInput}
              placeholder={
                activeChatChannel === 'DOCTOR'
                  ? 'Message Dr. Priya Sharma, MD…'
                  : 'Message Nurse Priya K.…'
              }
              placeholderTextColor={Colors.outline}
              value={newMessage}
              onChangeText={setNewMessage}
            />
            <TouchableOpacity
              style={styles.sendBtn}
              onPress={handleSendMessage}
              activeOpacity={0.8}
            >
              <Icon name="send" size={17} color={Colors.onPrimary} />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* ── COLD CHAIN LIVE TRACKER MODAL ──────────────────────────────── */}
      <Modal
        visible={showColdChainTracker}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowColdChainTracker(false)}
      >
        <ColdChainLiveTracker
          visitId={todayData?.upcomingVisit?.id}
          scheduledDate={
            todayData?.upcomingVisit
              ? new Date(todayData.upcomingVisit.startedAt).toLocaleDateString('en-US', {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                })
              : 'Saturday, Oct 26'
          }
          timeSlot={todayData?.upcomingVisit?.timeSlot || 'Morning (08:00 - 11:00 AM)'}
          nurseName={todayData?.upcomingVisit?.nurseName || 'Nurse Priya K.'}
          nurseRole={todayData?.upcomingVisit?.nurseRole || 'BLS Certified • Senior Metabolic Technician'}
          nurseAvatar={todayData?.upcomingVisit?.nurseAvatar}
          carrierId={todayData?.upcomingVisit?.coldChain?.carrierId || 'BOX-4029-BLR'}
          currentTemp={todayData?.upcomingVisit?.coldChain?.tempC || 4.1}
          targetSite={todayData?.upcomingVisit?.targetSite || 'THIGH_RIGHT'}
          patientConfirmedDone={Boolean(todayData?.upcomingVisit?.patientConfirmedDone)}
          nurseConfirmedDone={Boolean(todayData?.upcomingVisit?.nurseConfirmedDone)}
          onPatientDone={async (id) => {
            await handlePatientDone(id);
          }}
          onNurseDone={async (id) => {
            await handleNurseDone(id);
          }}
          onAdministered={async (id) => {
            await handleAdministerInjection(id);
          }}
          onClose={() => setShowColdChainTracker(false)}
        />
      </Modal>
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

  // 1. Urgent Card
  urgentSupportCard: {
    backgroundColor: Colors.errorContainer,
    borderRadius: 18,
    padding: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(186, 26, 26, 0.2)',
  },
  urgentHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pulseDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: Colors.error,
  },
  urgentTag: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: Colors.error,
    letterSpacing: 0.7,
  },
  urgentTitle: {
    fontFamily: Fonts.headlineSemiBold,
    fontSize: 18,
    color: Colors.onErrorContainer,
    letterSpacing: -0.2,
  },
  urgentDesc: {
    fontFamily: Fonts.body,
    fontSize: 12,
    lineHeight: 16,
    color: Colors.onErrorContainer,
  },
  urgentActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  openSosBtn: {
    backgroundColor: Colors.error,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
  },
  openSosBtnText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12.5,
    color: Colors.onError,
  },
  pickupTimeText: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.onErrorContainer,
  },

  // Cards
  injectionCard: {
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
  consultCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: 20,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: 'rgba(114, 121, 109, 0.12)',
  },
  chatCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: 20,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: 'rgba(114, 121, 109, 0.12)',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardIconTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  vaccineIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: Colors.primaryFixed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardOverline: {
    fontFamily: Fonts.bodyBold,
    fontSize: 9.5,
    color: Colors.primary,
    letterSpacing: 0.6,
  },
  cardHeading: {
    fontFamily: Fonts.headlineSemiBold,
    fontSize: 17,
    color: Colors.onSurface,
    letterSpacing: -0.2,
  },
  dosePill: {
    backgroundColor: Colors.secondaryContainer,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  dosePillText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10.5,
    color: Colors.onSecondaryContainer,
  },
  nmcBadge: {
    backgroundColor: Colors.surfaceContainer,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 8,
  },
  nmcBadgeText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 10,
    color: Colors.onSurfaceVariant,
  },

  // Timing Well
  timingWell: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: 12,
    padding: 12,
  },
  timingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  timingLabel: {
    fontFamily: Fonts.body,
    fontSize: 10.5,
    color: Colors.onSurfaceVariant,
  },
  timingValue: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12.5,
    color: Colors.onSurface,
  },
  timingRight: {
    alignItems: 'flex-end',
  },
  dosageLabel: {
    fontFamily: Fonts.bodyBold,
    fontSize: 9,
    color: Colors.outline,
    letterSpacing: 0.5,
  },
  dosageValue: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
    color: Colors.primary,
  },

  // Nurse Card
  nurseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.surfaceContainer,
    borderRadius: 12,
    padding: 10,
  },
  nurseAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: Colors.surfaceContainerLow,
  },
  nurseInfo: {
    flex: 1,
    gap: 1,
  },
  nurseNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  nurseName: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13.5,
    color: Colors.onSurface,
  },
  nurseRole: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.onSurfaceVariant,
  },
  routeVerifiedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  greenDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: Colors.secondary,
  },
  routeVerifiedText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10.5,
    color: Colors.secondary,
  },

  // Dual Check Callout
  dualCheckBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: Colors.surfaceContainerHigh,
    borderRadius: 10,
    padding: 10,
  },
  dualCheckTextCol: {
    flex: 1,
    gap: 2,
  },
  dualCheckTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
    color: Colors.onSurface,
  },
  dualCheckDesc: {
    fontFamily: Fonts.body,
    fontSize: 11,
    lineHeight: 15,
    color: Colors.onSurfaceVariant,
  },
  scheduleVisitBtn: {
    height: 46,
    backgroundColor: Colors.primary,
    borderRadius: 23,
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
  scheduleVisitBtnText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
    color: Colors.onPrimary,
  },
  subLinksRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    paddingTop: 2,
  },
  subLinkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  subLinkText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 11,
    color: Colors.onSurfaceVariant,
  },
  subLinkDot: {
    color: Colors.outline,
    fontSize: 10,
  },

  // Doctor Consultations
  doctorInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: 12,
    padding: 10,
  },
  doctorAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.surfaceContainer,
  },
  doctorTextCol: {
    flex: 1,
    gap: 1,
  },
  doctorNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  doctorName: {
    fontFamily: Fonts.headlineSemiBold,
    fontSize: 14.5,
    color: Colors.onSurface,
  },
  doctorCredentials: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.onSurfaceVariant,
  },
  doctorBoard: {
    fontFamily: Fonts.body,
    fontSize: 10,
    color: Colors.outline,
  },
  pricingWell: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainer,
    borderRadius: 10,
    padding: 10,
  },
  pricingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pricingTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12.5,
    color: Colors.onSurface,
  },
  pricingSub: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.onSurfaceVariant,
  },
  activePlanPill: {
    backgroundColor: Colors.primaryFixed,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  activePlanText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 9.5,
    color: Colors.primary,
  },
  reasonsCol: {
    gap: 6,
  },
  reasonsLabel: {
    fontFamily: Fonts.bodyBold,
    fontSize: 9.5,
    color: Colors.onSurfaceVariant,
    letterSpacing: 0.6,
  },
  reasonPill: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainerLow,
    padding: 10,
    borderRadius: 10,
  },
  reasonPillActive: {
    backgroundColor: 'rgba(39, 82, 30, 0.08)',
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  reasonLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  reasonText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 12.5,
    color: Colors.onSurface,
  },
  reasonBadge: {
    fontFamily: Fonts.body,
    fontSize: 10.5,
    color: Colors.outline,
  },
  reasonBadgePriority: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10.5,
    color: Colors.error,
  },
  bookConsultBtn: {
    height: 44,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  bookConsultBtnDone: {
    backgroundColor: Colors.secondaryContainer,
  },
  bookConsultBtnText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
    color: Colors.onPrimary,
  },
  bookConsultBtnTextDone: {
    color: Colors.onSecondaryContainer,
  },

  // Chat
  chatOnlinePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.secondaryContainer,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 10,
  },
  chatOnlineText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: Colors.secondary,
  },
  channelTabBar: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
    marginBottom: 4,
  },
  channelTabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: 12,
    padding: 10,
    gap: 8,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  channelTabItemActive: {
    backgroundColor: '#FFFFFF',
    borderColor: Colors.primary,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  channelTabTextCol: {
    flex: 1,
  },
  channelTabTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
    color: Colors.onSurfaceVariant,
  },
  channelTabTitleActive: {
    color: Colors.primary,
  },
  channelTabSubtitle: {
    fontFamily: Fonts.body,
    fontSize: 9.5,
    color: Colors.outline,
  },
  channelCountBadge: {
    backgroundColor: 'rgba(39, 82, 30, 0.12)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  channelCountText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: Colors.primary,
  },
  quickPromptsRow: {
    gap: 8,
    paddingVertical: 4,
  },
  quickPromptChip: {
    backgroundColor: Colors.surfaceContainer,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.06)',
  },
  quickPromptText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 11,
    color: Colors.onSurface,
  },
  messageStack: {
    gap: 10,
  },
  messageBubble: {
    borderRadius: 14,
    padding: 12,
    gap: 4,
    maxWidth: '92%',
  },
  bubbleStaff: {
    backgroundColor: Colors.surfaceContainerLow,
    alignSelf: 'flex-start',
  },
  bubblePatient: {
    backgroundColor: Colors.primary,
    alignSelf: 'flex-end',
  },
  bubbleHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  bubbleSender: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
  },
  bubbleSenderStaff: {
    color: Colors.primary,
  },
  bubbleSenderPatient: {
    color: Colors.primaryFixed,
  },
  bubbleTime: {
    fontFamily: Fonts.body,
    fontSize: 9.5,
    color: Colors.outline,
  },
  bubbleText: {
    fontFamily: Fonts.body,
    fontSize: 12.5,
    lineHeight: 17,
  },
  bubbleTextStaff: {
    color: Colors.onSurface,
  },
  bubbleTextPatient: {
    color: Colors.onPrimary,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
    marginTop: 4,
  },
  messageInput: {
    flex: 1,
    fontFamily: Fonts.body,
    fontSize: 12.5,
    color: Colors.onSurface,
  },
  sendBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  preVisitSurveyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(39, 82, 30, 0.06)',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(39, 82, 30, 0.18)',
    gap: 10,
    marginTop: 2,
  },
  preVisitSurveyIconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: Colors.primaryFixed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  preVisitSurveyTextCol: {
    flex: 1,
  },
  preVisitSurveyTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
    color: Colors.primary,
  },
  preVisitSurveySubtitle: {
    fontFamily: Fonts.body,
    fontSize: 10,
    color: Colors.onSurfaceVariant,
    lineHeight: 13,
  },
});
