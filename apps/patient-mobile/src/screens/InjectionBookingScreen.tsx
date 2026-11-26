import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  Modal,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { api } from '../api/client';
import { Colors } from '../theme/colors';
import { Fonts } from '../theme/fonts';
import { Icon } from '../components/Icon';
import { ColdChainLiveTracker } from '../components/ColdChainLiveTracker';
import { InjectionSiteRotationMap, InjectionSite } from '../components/InjectionSiteRotationMap';
import { TodayViewData } from '../types';

interface InjectionBookingScreenProps {
  onClose: () => void;
  onBookingConfirmed?: () => void;
}

export const InjectionBookingScreen: React.FC<InjectionBookingScreenProps> = ({
  onClose,
  onBookingConfirmed,
}) => {
  const [todayData, setTodayData] = useState<TodayViewData | null>(null);
  const [address, setAddress] = useState('Indiranagar, 12th Main, Bengaluru');
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const [createdVisitId, setCreatedVisitId] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    api.getTodayView().then((data) => {
      if (mounted && data) setTodayData(data);
    }).catch((e) => console.warn('Could not load today view in booking screen:', e));
    return () => { mounted = false; };
  }, []);

  const bookingDays = [0, 1, 2, 3].map((offset) => {
    const d = new Date(Date.now() + offset * 86400000);
    return {
      index: offset,
      dateObj: d,
      weekday: d.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase(),
      dayNum: d.getDate(),
      month: d.toLocaleDateString('en-US', { month: 'short' }),
      tag: offset === 0 ? 'Today' : offset === 1 ? 'Optimal' : 'Window',
    };
  });
  const [selectedDayIndex, setSelectedDayIndex] = useState(1);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<'morning' | 'afternoon' | 'evening'>('morning');
  const [selectedSite, setSelectedSite] = useState<InjectionSite>('THIGH_RIGHT');
  const [showColdChainTracker, setShowColdChainTracker] = useState(false);
  const [isBooking, setIsBooking] = useState(false);
  const [isBooked, setIsBooked] = useState(false);
  const [bookingError,setBookingError]=useState('');
  const [isNurseApproved, setIsNurseApproved] = useState(false);
  const [isApprovingNurse, setIsApprovingNurse] = useState(false);

  const activeMed = todayData?.medications?.[0];
  const rxTitle = activeMed
    ? `${activeMed.genericName || 'Semaglutide'} ${activeMed.strength || '0.5 mg'}`
    : 'Semaglutide 0.5 mg';
  const doseNumber = (todayData?.todayMedicationEvents?.length || 0) + 1;
  const docName = todayData?.upcomingVisit?.doctorName || 'Dr. Priya Sharma, MD';

  const allocatedNurse = {
    name: 'Nurse Priya K.',
    role: 'BLS Certified • Senior Metabolic Technician',
    avatar: 'https://images.unsplash.com/photo-1594824813627-2c93d93bfbc3?w=300&auto=format&fit=crop',
    carrierId: 'BOX-4029-BLR',
    regNumber: 'KNC Reg #88412 • 7+ Yrs Experience',
  };

  const timeSlotLabel =
    selectedTimeSlot === 'morning'
      ? 'Morning (08:30 - 10:00 AM)'
      : selectedTimeSlot === 'afternoon'
        ? 'Afternoon (02:00 - 03:30 PM)'
        : 'Evening (06:00 - 07:30 PM)';

  const handleConfirmBooking = async () => {
    setIsBooking(true);
    try {
      const scheduledDate = bookingDays[selectedDayIndex].dateObj;
      const res = await api.scheduleVisit({
        date: scheduledDate.toISOString(),
        timeSlot: timeSlotLabel,
        type: 'INJECTION_NURSE_VISIT',
        notes: `At-Home Nurse GLP-1 Titration Dose (${selectedTimeSlot}) on ${scheduledDate.toDateString()} · Target Site: ${selectedSite} · Address: ${address}`,
        targetSite: selectedSite,
        dispatchStatus: 'REQUESTED',
      } as any);
      const visitId = res?.visit?.id || res?.id || null;
      if (!visitId) throw new Error('The visit request was not confirmed.');
      setCreatedVisitId(visitId);
      setShowColdChainTracker(true);
      setIsBooked(true);
      if (onBookingConfirmed) onBookingConfirmed();
    } catch (err) {
      setBookingError((err as Error).message || 'Could not submit the visit request.');
    } finally {
      setIsBooking(false);
    }
  };

  const handleNurseApproveVisit = async () => {
    if (!createdVisitId)return;
    setIsApprovingNurse(true);
    try {
      const today=await api.getTodayView();
      const approved=today.upcomingVisit?.id===createdVisitId && ['APPROVED','COMPLETED'].includes(today.upcomingVisit?.dispatchStatus || '');
      setIsNurseApproved(approved);setBookingError(approved?'':'Awaiting clinical approval.');
    } catch { setBookingError('Could not refresh visit status.');
    } finally {
      setIsApprovingNurse(false);
    }
  };

  return (
    <View style={styles.container}>
      {!!bookingError && <Text accessibilityRole="alert">{bookingError}</Text>}
      {/* Top App Bar with Close */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.iconBtn} onPress={onClose} activeOpacity={0.7}>
          <Icon name="arrow_back" size={22} color={Colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>At-Home Nurse Visit</Text>
        <TouchableOpacity style={styles.iconBtn} onPress={onClose} activeOpacity={0.7}>
          <Icon name="close" size={20} color={Colors.onSurfaceVariant} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* ── RX & TITRATION STATUS CARD ─────────────────────────────────── */}
        <View style={styles.rxCard}>
          <View style={styles.rxHeaderRow}>
            <View style={styles.rxIconTitleRow}>
              <View style={styles.vaccineIconCircle}>
                <Icon name="vaccines" size={20} color={Colors.primary} filled />
              </View>
              <View>
                <Text style={styles.rxOverline}>ACTIVE CLINICAL RX</Text>
                <Text style={styles.rxTitle}>{rxTitle}</Text>
              </View>
            </View>
            <View style={styles.verifiedBadge}>
              <View style={styles.verifiedDot} />
              <Text style={styles.verifiedText}>Verified</Text>
            </View>
          </View>

          {/* Regimen Progress Well */}
          <View style={styles.regimenWell}>
            <View style={styles.regimenTextRow}>
              <Text style={styles.regimenLabel}>Regimen Progress</Text>
              <Text style={styles.regimenDose}>Dose {doseNumber} of 24</Text>
            </View>
            <View style={styles.regimenTrack}>
              <View style={[styles.regimenFill, { width: `${Math.min(100, Math.round((doseNumber / 24) * 100))}%` }]} />
            </View>
            <View style={styles.regimenMetaRow}>
              <Text style={styles.regimenStep}>{doseNumber <= 4 ? 'Month 1 Ramp' : doseNumber <= 8 ? 'Month 2 Titration Step' : 'Maintenance Protocol'}</Text>
              <Text style={styles.regimenDoc}>{docName}</Text>
            </View>
          </View>

          <View style={styles.targetWindowRow}>
            <View style={styles.targetWindowLeft}>
              <Icon name="event_available" size={17} color={Colors.primary} />
              <Text style={styles.targetWindowLabel}>Target Window:</Text>
            </View>
            <Text style={styles.targetWindowDates}>
              {bookingDays[0].month} {bookingDays[0].dayNum} – {bookingDays[3].month} {bookingDays[3].dayNum}, {bookingDays[0].dateObj.getFullYear()}
            </Text>
          </View>
        </View>

        {/* ── STEP 1: SELECT ADMINISTRATION SLOT ─────────────────────────── */}
        <View style={styles.stepSection}>
          <View style={styles.stepHeaderRow}>
            <View style={styles.stepTitleGroup}>
              <View style={styles.stepNumberBadge}>
                <Text style={styles.stepNumberText}>1</Text>
              </View>
              <Text style={styles.stepTitle}>Select Administration Slot</Text>
            </View>
            <View style={styles.nextDueBadge}>
              <View style={styles.nextDueDot} />
              <Text style={styles.nextDueText}>Next Due Dose</Text>
            </View>
          </View>

          {/* Mini Calendar Strip */}
          <View style={styles.calendarStrip}>
            {bookingDays.map((d) => (
              <TouchableOpacity
                key={d.index}
                style={[styles.calendarDay, selectedDayIndex === d.index && styles.calendarDayActive]}
                onPress={() => setSelectedDayIndex(d.index)}
                activeOpacity={0.8}
              >
                <Text style={[styles.calDayName, selectedDayIndex === d.index && styles.calDayNameActive]}>
                  {d.weekday}
                </Text>
                <Text style={[styles.calDayNum, selectedDayIndex === d.index && styles.calDayNumActive]}>
                  {d.dayNum}
                </Text>
                <Text style={[styles.calDayTag, selectedDayIndex === d.index && styles.calDayTagActive]}>
                  {d.tag}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Time Slots */}
          <View style={styles.slotOptionsCol}>
            {/* Morning Slot */}
            <TouchableOpacity
              style={[styles.slotItem, selectedTimeSlot === 'morning' && styles.slotItemActive]}
              onPress={() => setSelectedTimeSlot('morning')}
              activeOpacity={0.8}
            >
              <View style={styles.slotLeft}>
                <View style={[styles.radioCircle, selectedTimeSlot === 'morning' && styles.radioCircleActive]}>
                  {selectedTimeSlot === 'morning' && <View style={styles.radioDot} />}
                </View>
                <View>
                  <Text style={styles.slotName}>Morning 08:30 – 10:00 AM</Text>
                  <Text style={styles.slotDescSecondary}>Recommended • Fasting vitals captured</Text>
                </View>
              </View>
              <Icon name="wb_twilight" size={20} color={Colors.primary} />
            </TouchableOpacity>

            {/* Afternoon Slot */}
            <TouchableOpacity
              style={[styles.slotItem, selectedTimeSlot === 'afternoon' && styles.slotItemActive]}
              onPress={() => setSelectedTimeSlot('afternoon')}
              activeOpacity={0.8}
            >
              <View style={styles.slotLeft}>
                <View style={[styles.radioCircle, selectedTimeSlot === 'afternoon' && styles.radioCircleActive]}>
                  {selectedTimeSlot === 'afternoon' && <View style={styles.radioDot} />}
                </View>
                <View>
                  <Text style={styles.slotName}>Afternoon 02:00 – 03:30 PM</Text>
                  <Text style={styles.slotDesc}>Standard appointment window</Text>
                </View>
              </View>
              <Icon name="sunny" size={20} color={Colors.outline} />
            </TouchableOpacity>

            {/* Evening Slot */}
            <TouchableOpacity
              style={[styles.slotItem, selectedTimeSlot === 'evening' && styles.slotItemActive]}
              onPress={() => setSelectedTimeSlot('evening')}
              activeOpacity={0.8}
            >
              <View style={styles.slotLeft}>
                <View style={[styles.radioCircle, selectedTimeSlot === 'evening' && styles.radioCircleActive]}>
                  {selectedTimeSlot === 'evening' && <View style={styles.radioDot} />}
                </View>
                <View>
                  <Text style={styles.slotName}>Evening 06:00 – 07:30 PM</Text>
                  <Text style={styles.slotDesc}>Post-work clinical visit</Text>
                </View>
              </View>
              <Icon name="bedtime" size={20} color={Colors.outline} />
            </TouchableOpacity>
          </View>
        </View>

        {/* ── STEP 2: RESIDENCE & COLD-CHAIN ─────────────────────────────── */}
        <View style={styles.stepSection}>
          <View style={styles.stepHeaderRow}>
            <View style={styles.stepTitleGroup}>
              <View style={styles.stepNumberBadge}>
                <Text style={styles.stepNumberText}>2</Text>
              </View>
              <Text style={styles.stepTitle}>Residence & Cold-Chain</Text>
            </View>
          </View>

          <View style={styles.cardBase}>
            <View style={styles.addressPreviewRow}>
              <View style={styles.addressLeftGroup}>
                <View style={styles.locationIconBadge}>
                  <Icon name="location_on" size={18} color={Colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.residenceTitle}>Delivery & Administration Residence</Text>
                  {isEditingAddress ? (
                    <TextInput
                      style={{
                        fontFamily: Fonts.body,
                        fontSize: 13,
                        color: Colors.onSurface,
                        borderBottomWidth: 1,
                        borderBottomColor: Colors.primary,
                        paddingVertical: 2,
                        marginVertical: 2,
                      }}
                      value={address}
                      onChangeText={setAddress}
                      placeholder="Enter flat / door / street name"
                      autoFocus
                    />
                  ) : (
                    <Text style={styles.residenceAddress}>{address}</Text>
                  )}
                  <View style={styles.radiusPill}>
                    <Icon name="verified" size={13} color={Colors.secondary} />
                    <Text style={styles.radiusText}>Inside Certified Rapid Delivery Radius</Text>
                  </View>
                </View>
              </View>
              <TouchableOpacity style={styles.editBtn} onPress={() => setIsEditingAddress((prev) => !prev)}>
                <Text style={styles.editBtnText}>{isEditingAddress ? 'Save' : 'Edit'}</Text>
              </TouchableOpacity>
            </View>

            {/* Cold Chain Tile */}
            <View style={styles.coldChainBox}>
              <View style={styles.tempIconBadge}>
                <Icon name="ac_unit" size={20} color={Colors.onTertiaryFixed} />
              </View>
              <View style={styles.coldChainContent}>
                <View style={styles.coldChainTop}>
                  <Text style={styles.coldChainTitle}>Cold-Chain Assured ({allocatedNurse.carrierId})</Text>
                  <Text style={styles.coldChainTemp}>4.1°C VERIFIED</Text>
                </View>
                <Text style={styles.coldChainDesc}>
                  Hospital-grade transport at 2°C–8°C with digital datalogger verified on doorstep.
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* ── STEP 3: ASSIGNED CLINICAL SPECIALIST ───────────────────────── */}
        <View style={styles.stepSection}>
          <View style={styles.stepHeaderRow}>
            <View style={styles.stepTitleGroup}>
              <View style={styles.stepNumberBadge}>
                <Text style={styles.stepNumberText}>3</Text>
              </View>
              <Text style={styles.stepTitle}>Assigned Clinical Specialist</Text>
            </View>
            <View style={styles.dispatchReadyBadge}>
              <Icon name="shield" size={13} color={Colors.primary} />
              <Text style={styles.dispatchReadyText}>Dispatch Ready</Text>
            </View>
          </View>

          <View style={styles.cardBase}>
            <View style={styles.nurseProfileRow}>
              <Image
                source={{
                  uri: allocatedNurse.avatar,
                }}
                style={styles.nurseAvatar}
              />
              <View style={styles.nurseInfoCol}>
                <View style={styles.nurseNameRow}>
                  <Text style={styles.nurseName}>{allocatedNurse.name}</Text>
                  <View style={styles.degreePill}>
                    <Text style={styles.degreePillText}>BLS Certified</Text>
                  </View>
                </View>
                <Text style={styles.nurseMeta}>{allocatedNurse.regNumber}</Text>
                <View style={styles.badgesInline}>
                  <View style={styles.nurseTrustPill}>
                    <Icon name="check_circle" size={12} color={Colors.secondary} filled />
                    <Text style={styles.nurseTrustText}>Immunized</Text>
                  </View>
                  <Text style={styles.dotSeparator}>•</Text>
                  <View style={styles.nurseTrustPill}>
                    <Icon name="badge" size={12} color={Colors.secondary} filled />
                    <Text style={styles.nurseTrustText}>Metabolic Certified</Text>
                  </View>
                </View>
              </View>
            </View>

            <View style={styles.gearBox}>
              <Icon name="medical_information" size={18} color={Colors.primary} />
              <Text style={styles.gearText}>
                Arrives with sterile disposal kit, sanitization gear, and digital pen reader.
              </Text>
            </View>
          </View>
        </View>

        {/* ── STEP 4: STANDARD VISIT PROTOCOL ────────────────────────────── */}
        <View style={styles.stepSection}>
          <View style={styles.stepHeaderRow}>
            <View style={styles.stepTitleGroup}>
              <View style={styles.stepNumberBadge}>
                <Text style={styles.stepNumberText}>4</Text>
              </View>
              <Text style={styles.stepTitle}>Standard Visit Protocol</Text>
            </View>
          </View>

          <View style={styles.cardBase}>
            <View style={styles.protocolStepRow}>
              <View style={styles.stepNumCircle}>
                <Text style={styles.stepNumDigits}>01</Text>
              </View>
              <View style={styles.protocolStepTextCol}>
                <Text style={styles.protocolStepHeading}>Identity & Rx Dual-Scan</Text>
                <Text style={styles.protocolStepDesc}>
                  Doorstep digital verification of patient QR code and medication batch serial
                  numbers.
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.protocolStepRow}>
              <View style={styles.stepNumCircle}>
                <Text style={styles.stepNumDigits}>02</Text>
              </View>
              <View style={styles.protocolStepTextCol}>
                <Text style={styles.protocolStepHeading}>Pre-Dose Vitals Triage</Text>
                <Text style={styles.protocolStepDesc}>
                  Calibrated Blood Pressure & Resting Pulse logged into your endocrinology chart.
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.protocolStepRow}>
              <View style={styles.stepNumCircle}>
                <Text style={styles.stepNumDigits}>03</Text>
              </View>
              <View style={styles.protocolStepTextCol}>
                <Text style={styles.protocolStepHeading}>Sterile Administration</Text>
                <Text style={styles.protocolStepDesc}>
                  Subcutaneous injection targeting alternating anatomical sites to avoid
                  lipohypertrophy.
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.protocolStepRow}>
              <View style={styles.stepNumCircle}>
                <Text style={styles.stepNumDigits}>04</Text>
              </View>
              <View style={styles.protocolStepTextCol}>
                <Text style={styles.protocolStepHeading}>Audit Trail & Signature</Text>
                <Text style={styles.protocolStepDesc}>
                  Instant in-app dose log signed into your permanent medical audit record for Dr.
                  Rao.
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* ── RO-ENGINEERED INJECTION SITE ROTATION (PREVENT LIPOHYPERTROPHY) ── */}
        <InjectionSiteRotationMap
          lastUsedSite="ABDOMEN_LEFT"
          recommendedSite="THIGH_RIGHT"
          onSelectSite={(site) => setSelectedSite(site)}
        />

        {/* ── ORANGE HEALTH LIVE COLD-CHAIN & EMEDIC TELEMETRY TRACKER ──────── */}
        {(showColdChainTracker || isBooked) ? (
          <ColdChainLiveTracker
            visitId={createdVisitId || todayData?.upcomingVisit?.id}
            scheduledDate={`${bookingDays[selectedDayIndex].weekday}, ${bookingDays[selectedDayIndex].month} ${bookingDays[selectedDayIndex].dayNum}`}
            timeSlot={timeSlotLabel}
            nurseName={allocatedNurse.name}
            nurseRole={allocatedNurse.role}
            nurseAvatar={allocatedNurse.avatar}
            carrierId={allocatedNurse.carrierId}
            currentTemp={4.1}
            targetSite={selectedSite}
            onAdministered={async () => {
              if (onBookingConfirmed) onBookingConfirmed();
            }}
            onClose={() => setShowColdChainTracker(false)}
          />
        ) : (
          <TouchableOpacity
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              backgroundColor: '#FFF7ED',
              borderWidth: 1,
              borderColor: '#FED7AA',
              borderRadius: 12,
              paddingVertical: 10,
              paddingHorizontal: 14,
              marginVertical: 4,
            }}
            onPress={() => setShowColdChainTracker(true)}
            activeOpacity={0.8}
          >
            <Icon name="sensors" size={18} color="#EA580C" />
            <Text style={{ fontFamily: Fonts.bodyBold, fontSize: 12, color: '#C2410C' }}>
              View Orange Health 2°C–8°C Cold-Chain Telemetry Demo
            </Text>
          </TouchableOpacity>
        )}

        {/* ── CONFIRM BUTTON & FOOTER ────────────────────────────────────── */}
        <View style={styles.actionFooterSection}>
          {isBooked ? (
            <View style={{ gap: 12 }}>
              {!isNurseApproved ? (
                <View
                  style={{
                    backgroundColor: '#FFFBEB',
                    borderWidth: 1,
                    borderColor: '#FDE68A',
                    borderRadius: 14,
                    padding: 16,
                    gap: 8,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Icon name="schedule" size={20} color="#D97706" />
                    <Text style={{ fontFamily: Fonts.bodyBold, fontSize: 15, color: '#92400E' }}>
                      Nurse Visit Request Raised!
                    </Text>
                  </View>
                  <Text style={{ fontFamily: Fonts.body, fontSize: 13, color: '#B45309', lineHeight: 18 }}>
                    You requested an at-home injection visit for {bookingDays[selectedDayIndex].weekday}, {bookingDays[selectedDayIndex].month} {bookingDays[selectedDayIndex].dayNum} ({timeSlotLabel}). Your care team will review the request.
                  </Text>

                  <TouchableOpacity
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: '#D97706',
                      paddingVertical: 12,
                      paddingHorizontal: 16,
                      borderRadius: 12,
                      marginTop: 4,
                      gap: 8,
                    }}
                    onPress={handleNurseApproveVisit}
                    disabled={isApprovingNurse}
                    activeOpacity={0.88}
                  >
                    {isApprovingNurse ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <>
                        <Icon name="check_circle" size={18} color="#FFFFFF" />
                        <Text style={{ fontFamily: Fonts.bodyBold, fontSize: 14, color: '#FFFFFF' }}>
                          Refresh approval status
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              ) : (
                <View
                  style={{
                    backgroundColor: '#ECFDF5',
                    borderWidth: 1,
                    borderColor: '#A7F3D0',
                    borderRadius: 14,
                    padding: 16,
                    gap: 6,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Icon name="check_circle" size={20} color="#059669" />
                    <Text style={{ fontFamily: Fonts.bodyBold, fontSize: 15, color: '#065F46' }}>
                      Nurse Visit Confirmed & Dispatched!
                    </Text>
                  </View>
                  <Text style={{ fontFamily: Fonts.body, fontSize: 13, color: '#047857', lineHeight: 18 }}>
                    Nurse Priya K. (Senior Metabolic Specialist) assigned for {bookingDays[selectedDayIndex].weekday}, {bookingDays[selectedDayIndex].month} {bookingDays[selectedDayIndex].dayNum} ({timeSlotLabel}). Target site: {selectedSite.replace('_', ' ')}. Cold-chain carrier BOX-4029-BLR at 4.1°C validated.
                  </Text>
                </View>
              )}

              <TouchableOpacity
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: Colors.primary,
                  paddingVertical: 14,
                  paddingHorizontal: 20,
                  borderRadius: 14,
                  gap: 8,
                }}
                onPress={() => {
                  if (onBookingConfirmed) onBookingConfirmed();
                  onClose();
                }}
                activeOpacity={0.88}
              >
                <Icon name="home_health" size={18} color="#FFFFFF" />
                <Text style={{ fontFamily: Fonts.bodyBold, fontSize: 15, color: '#FFFFFF' }}>
                  Return to Care Hub & Track
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.confirmBookingBtn}
              onPress={handleConfirmBooking}
              disabled={isBooking}
              activeOpacity={0.88}
            >
              {isBooking ? (
                <ActivityIndicator size="small" color={Colors.onPrimary} />
              ) : (
                <>
                  <Icon name="calendar_today" size={18} color={Colors.onPrimary} />
                  <Text style={styles.confirmBookingBtnText}>
                    Raise Request for Nurse Visit • ₹0 (Included)
                  </Text>
                </>
              )}
            </TouchableOpacity>
          )}

          <View style={styles.footnoteGroup}>
            <Text style={styles.rescheduleNotice}>
              Need urgent rescheduling?{' '}
              <Text style={styles.rescheduleLink} onPress={onClose}>
                Contact clinical dispatch →
              </Text>
            </Text>
            <Text style={styles.guaranteeText}>
              Care Protocol Guaranteed • Certified Pharmacovigilance
            </Text>
          </View>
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
  iconBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    fontFamily: Fonts.headlineBold,
    fontSize: 16,
    color: Colors.primary,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 40,
    gap: 18,
  },

  // Rx Card
  rxCard: {
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: 18,
    padding: 16,
    gap: 12,
  },
  rxHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rxIconTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  vaccineIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.surfaceContainerLowest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rxOverline: {
    fontFamily: Fonts.bodyBold,
    fontSize: 9.5,
    color: Colors.onSurfaceVariant,
    letterSpacing: 0.6,
  },
  rxTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 15,
    color: Colors.onSurface,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.surfaceContainerHighest,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  verifiedDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.secondary,
  },
  verifiedText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: Colors.primary,
  },
  regimenWell: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: 12,
    padding: 12,
    gap: 6,
  },
  regimenTextRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  regimenLabel: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.onSurfaceVariant,
  },
  regimenDose: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
    color: Colors.primary,
  },
  regimenTrack: {
    height: 6,
    backgroundColor: Colors.surfaceContainerHighest,
    borderRadius: 3,
    overflow: 'hidden',
  },
  regimenFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 3,
  },
  regimenMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 2,
  },
  regimenStep: {
    fontFamily: Fonts.body,
    fontSize: 10.5,
    color: Colors.outline,
  },
  regimenDoc: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 10.5,
    color: Colors.onSurfaceVariant,
  },
  targetWindowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 2,
  },
  targetWindowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  targetWindowLabel: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.onSurfaceVariant,
  },
  targetWindowDates: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
    color: Colors.onSurface,
  },

  // Steps
  stepSection: {
    gap: 10,
  },
  stepHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stepTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepNumberBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    color: Colors.onPrimary,
  },
  stepTitle: {
    fontFamily: Fonts.headlineSemiBold,
    fontSize: 15,
    color: Colors.onSurface,
  },
  nextDueBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  nextDueDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.secondary,
  },
  nextDueText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    color: Colors.secondary,
  },
  dispatchReadyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dispatchReadyText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    color: Colors.primary,
  },
  calendarStrip: {
    flexDirection: 'row',
    gap: 8,
  },
  calendarDay: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: Colors.surfaceContainerLowest,
    alignItems: 'center',
    gap: 2,
    borderWidth: 1,
    borderColor: 'rgba(114, 121, 109, 0.12)',
  },
  calendarDayActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  calDayName: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: Colors.onSurfaceVariant,
  },
  calDayNameActive: {
    color: Colors.primaryFixed,
  },
  calDayNum: {
    fontFamily: Fonts.headlineBold,
    fontSize: 17,
    color: Colors.onSurface,
  },
  calDayNumActive: {
    color: Colors.onPrimary,
  },
  calDayTag: {
    fontFamily: Fonts.body,
    fontSize: 10,
    color: Colors.outline,
  },
  calDayTagActive: {
    color: Colors.primaryFixedDim,
    fontFamily: Fonts.bodyBold,
  },
  slotOptionsCol: {
    gap: 8,
    marginTop: 2,
  },
  slotItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainerLowest,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(114, 121, 109, 0.1)',
  },
  slotItemActive: {
    backgroundColor: Colors.surfaceContainerLow,
    borderColor: 'rgba(39, 82, 30, 0.3)',
  },
  slotLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Colors.surfaceContainerHighest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary,
  },
  radioDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.surfaceContainerLowest,
  },
  slotName: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
    color: Colors.onSurface,
  },
  slotDescSecondary: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.secondary,
    marginTop: 1,
  },
  slotDesc: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.onSurfaceVariant,
    marginTop: 1,
  },

  // Cards
  cardBase: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: 16,
    padding: 14,
    gap: 12,
    borderWidth: 1,
    borderColor: 'rgba(114, 121, 109, 0.12)',
  },
  addressPreviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  addressLeftGroup: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    flex: 1,
  },
  locationIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: Colors.surfaceContainerLow,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  residenceTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13.5,
    color: Colors.onSurface,
  },
  residenceAddress: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.onSurfaceVariant,
    marginTop: 1,
  },
  radiusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },
  radiusText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 10.5,
    color: Colors.secondary,
  },
  editBtn: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  editBtnText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
    color: Colors.primary,
  },
  coldChainBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: 12,
    padding: 10,
  },
  tempIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: Colors.tertiaryFixed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coldChainContent: {
    flex: 1,
    gap: 2,
  },
  coldChainTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  coldChainTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12.5,
    color: Colors.onSurface,
  },
  coldChainTemp: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    color: Colors.primary,
  },
  coldChainDesc: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.onSurfaceVariant,
    lineHeight: 14,
  },

  // Nurse Profile
  nurseProfileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  nurseAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.surfaceContainer,
  },
  nurseInfoCol: {
    flex: 1,
    gap: 2,
  },
  nurseNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  nurseName: {
    fontFamily: Fonts.headlineSemiBold,
    fontSize: 15,
    color: Colors.onSurface,
  },
  degreePill: {
    backgroundColor: Colors.surfaceContainerHigh,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  degreePillText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 9.5,
    color: Colors.primary,
  },
  nurseMeta: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.onSurfaceVariant,
  },
  badgesInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  nurseTrustPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  nurseTrustText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 10.5,
    color: Colors.secondary,
  },
  dotSeparator: {
    color: Colors.outline,
    fontSize: 10,
  },
  gearBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: 10,
    padding: 10,
  },
  gearText: {
    fontFamily: Fonts.body,
    fontSize: 11.5,
    color: Colors.onSurfaceVariant,
    flex: 1,
    lineHeight: 15,
  },

  // Protocol Steps
  protocolStepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  stepNumCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.surfaceContainerLow,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepNumDigits: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    color: Colors.primary,
  },
  protocolStepTextCol: {
    flex: 1,
    gap: 2,
  },
  protocolStepHeading: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
    color: Colors.onSurface,
  },
  protocolStepDesc: {
    fontFamily: Fonts.body,
    fontSize: 11.5,
    lineHeight: 15,
    color: Colors.onSurfaceVariant,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.surfaceContainerHighest,
  },

  // Footer Actions
  actionFooterSection: {
    gap: 10,
    paddingTop: 8,
  },
  confirmBookingBtn: {
    height: 50,
    borderRadius: 25,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  confirmBookingBtnDone: {
    backgroundColor: Colors.secondary,
  },
  confirmBookingBtnText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 14,
    color: Colors.onPrimary,
  },
  footnoteGroup: {
    alignItems: 'center',
    gap: 4,
  },
  rescheduleNotice: {
    fontFamily: Fonts.body,
    fontSize: 11.5,
    color: Colors.onSurfaceVariant,
  },
  rescheduleLink: {
    fontFamily: Fonts.bodyBold,
    color: Colors.primary,
  },
  guaranteeText: {
    fontFamily: Fonts.body,
    fontSize: 10.5,
    color: Colors.outline,
  },
});
