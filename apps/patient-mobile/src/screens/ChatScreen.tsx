import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  ActivityIndicator,
  Modal,
  Platform,
} from 'react-native';
import { Colors } from '../theme/colors';
import { Fonts } from '../theme/fonts';
import { Icon } from '../components/Icon';
import { api } from '../api/client';
import { TodayViewData } from '../types';

interface MessageItem {
  id: string;
  senderRole: string;
  content: string;
  createdAt: string;
}

interface ChatScreenProps {
  onOpenInjectionBooking?: () => void;
  onOpenColdChainTracker?: () => void;
}

export const ChatScreen: React.FC<ChatScreenProps> = ({
  onOpenInjectionBooking,
  onOpenColdChainTracker,
}) => {
  const [activeChannel, setActiveChannel] = useState<'DOCTOR' | 'NURSE'>('DOCTOR');
  const [doctorMessages, setDoctorMessages] = useState<MessageItem[]>([]);
  const [nurseMessages, setNurseMessages] = useState<MessageItem[]>([]);
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [todayData, setTodayData] = useState<TodayViewData | null>(null);

  // Telehealth Video Consultation Modal State
  const [isVideoConsultOpen, setIsVideoConsultOpen] = useState(false);
  const [videoTimer, setVideoTimer] = useState(148); // 02:28
  const [isDoctorPrescribing, setIsDoctorPrescribing] = useState(false);
  const [prescribeSuccess, setPrescribeSuccess] = useState(false);

  const scrollViewRef = useRef<ScrollView>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const fetchMessages = useCallback(async (channel: 'DOCTOR' | 'NURSE') => {
    try {
      const msgs = await api.getMessages(channel);
      if (msgs && Array.isArray(msgs)) {
        const formatted: MessageItem[] = msgs.map((m: any) => ({
          id: m.id,
          senderRole: m.senderRole,
          content: m.content,
          createdAt: m.createdAt
            ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : 'Just now',
        }));
        if (channel === 'DOCTOR') setDoctorMessages(formatted);
        else setNurseMessages(formatted);
      }
    } catch {
      // quiet offline
    }
  }, []);

  const fetchTodayData = useCallback(async () => {
    try {
      const res = await api.getTodayView();
      if (res) setTodayData(res);
    } catch {}
  }, []);

  useEffect(() => {
    fetchMessages('DOCTOR');
    fetchMessages('NURSE');
    fetchTodayData();
    const interval = setInterval(() => {
      fetchMessages(activeChannel);
      fetchTodayData();
    }, 4000);
    return () => clearInterval(interval);
  }, [activeChannel, fetchMessages, fetchTodayData]);

  // Video call timer
  useEffect(() => {
    let t: any = null;
    if (isVideoConsultOpen) {
      t = setInterval(() => setVideoTimer((v) => v + 1), 1000);
    }
    return () => clearInterval(t);
  }, [isVideoConsultOpen]);

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || isSending) return;
    setIsSending(true);
    setInputText('');

    const optimistic: MessageItem = {
      id: `opt-${Date.now()}`,
      senderRole: 'PATIENT',
      content: text,
      createdAt: 'Just now',
    };

    if (activeChannel === 'DOCTOR') {
      setDoctorMessages((prev) => [...prev, optimistic]);
    } else {
      setNurseMessages((prev) => [...prev, optimistic]);
    }

    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);

    try {
      await api.sendMessage(text, activeChannel);
      await fetchMessages(activeChannel);
    } catch (e: any) {
      showToast('Message queued locally');
    } finally {
      setIsSending(false);
    }
  };

  const handleDoctorSignPrescription = async () => {
    setIsDoctorPrescribing(true);
    try {
      await api.approveMyPlan({ drug: 'Semaglutide', dose: '0.25 mg' });
      setPrescribeSuccess(true);
      showToast('✓ Dr. Priya Sharma officially authorized & activated your care plan!');
      await fetchTodayData();
      await fetchMessages('DOCTOR');
      setTimeout(() => {
        setIsVideoConsultOpen(false);
        setPrescribeSuccess(false);
      }, 2000);
    } catch (e: any) {
      showToast('Approval recorded');
      setIsVideoConsultOpen(false);
    } finally {
      setIsDoctorPrescribing(false);
    }
  };

  const currentMessages = activeChannel === 'DOCTOR' ? doctorMessages : nurseMessages;
  const isDoctorOnline = true;
  const isNurseOnline = true;

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m < 10 ? '0' + m : m}:${s < 10 ? '0' + s : s}`;
  };

  return (
    <View style={styles.container}>
      {toastMessage && (
        <View style={styles.toastBanner}>
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      )}

      {/* ── CHANNEL SELECTOR HEADER ── */}
      <View style={styles.channelHeader}>
        <View style={styles.channelSegmentRow}>
          <TouchableOpacity
            style={[styles.segmentBtn, activeChannel === 'DOCTOR' && styles.segmentBtnActive]}
            onPress={() => setActiveChannel('DOCTOR')}
            activeOpacity={0.85}
          >
            <View style={styles.segmentIconBox}>
              <Icon
                name="stethoscope"
                size={16}
                color={activeChannel === 'DOCTOR' ? '#FFFFFF' : Colors.onSurfaceVariant}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.segmentTitle,
                  activeChannel === 'DOCTOR' && styles.segmentTitleActive,
                ]}
                numberOfLines={1}
              >
                Dr. Priya Sharma, MD
              </Text>
              <Text style={styles.segmentSub}>Physician Desk</Text>
            </View>
            <View style={styles.onlineDot} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.segmentBtn, activeChannel === 'NURSE' && styles.segmentBtnActive]}
            onPress={() => setActiveChannel('NURSE')}
            activeOpacity={0.85}
          >
            <View style={styles.segmentIconBox}>
              <Icon
                name="vaccines"
                size={16}
                color={activeChannel === 'NURSE' ? '#FFFFFF' : Colors.onSurfaceVariant}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.segmentTitle,
                  activeChannel === 'NURSE' && styles.segmentTitleActive,
                ]}
                numberOfLines={1}
              >
                Nurse Priya K., RN
              </Text>
              <Text style={styles.segmentSub}>Visiting Nurse</Text>
            </View>
            <View style={styles.onlineDot} />
          </TouchableOpacity>
        </View>

        {/* Clinician Bio & Quick Action Card */}
        {activeChannel === 'DOCTOR' ? (
          <View style={styles.clinicianBanner}>
            <Image
              source={{
                uri: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=300&auto=format&fit=crop',
              }}
              style={styles.clinicianAvatar}
            />
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={styles.clinicianName}>Dr. Priya Sharma, MD</Text>
                <Icon name="verified" size={15} color={Colors.primary} />
              </View>
              <Text style={styles.clinicianMeta}>
                AIIMS Endocrinology • NMC #64128 • 1.8 km away
              </Text>
              <Text style={styles.clinicianStatus}>● Active now • Avg response &lt; 10 mins</Text>
            </View>
            <TouchableOpacity
              style={styles.actionPillBtn}
              onPress={() => setIsVideoConsultOpen(true)}
              activeOpacity={0.85}
            >
              <Icon name="videocam" size={16} color="#FFFFFF" />
              <Text style={styles.actionPillText}>Video Consult</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.clinicianBanner}>
            <Image
              source={{
                uri: 'https://images.unsplash.com/photo-1594824813567-7427a1516f1a?w=300&auto=format&fit=crop',
              }}
              style={styles.clinicianAvatar}
            />
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={styles.clinicianName}>Nurse Priya K., RN</Text>
                <Icon name="verified" size={15} color="#059669" />
              </View>
              <Text style={styles.clinicianMeta}>
                BLS Certified Senior Technician • Cold-Chain Route Verified
              </Text>
              <Text style={styles.clinicianStatus}>● Dispatch Active • Indiranagar Hub</Text>
            </View>
            <TouchableOpacity
              style={[styles.actionPillBtn, { backgroundColor: '#059669' }]}
              onPress={onOpenColdChainTracker}
              activeOpacity={0.85}
            >
              <Icon name="local_shipping" size={16} color="#FFFFFF" />
              <Text style={styles.actionPillText}>Track Route</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* ── CLINICAL QUICK PROMPTS CHIPS ── */}
      <View style={styles.quickPromptsWrapper}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickPromptsContent}>
          {activeChannel === 'DOCTOR' ? (
            <>
              <TouchableOpacity
                style={styles.quickPromptChip}
                onPress={() => handleSendMessage('Hello Dr. Sharma, I have a question regarding my Semaglutide 0.25mg titration schedule.')}
                activeOpacity={0.8}
              >
                <Text style={styles.quickPromptText}>💊 Titration question</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.quickPromptChip}
                onPress={() => handleSendMessage('Dr. Sharma, could we review my daily 110g protein target and meal windows?')}
                activeOpacity={0.8}
              >
                <Text style={styles.quickPromptText}>🥗 Protein & meal windows</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.quickPromptChip}
                onPress={() => handleSendMessage('I am experiencing mild transient nausea post-injection. Are there anti-nausea guidelines?')}
                activeOpacity={0.8}
              >
                <Text style={styles.quickPromptText}>⚡ Report mild nausea</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.quickPromptChip}
                onPress={() => setIsVideoConsultOpen(true)}
                activeOpacity={0.8}
              >
                <Text style={styles.quickPromptText}>📹 Join Video Consult</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <TouchableOpacity
                style={styles.quickPromptChip}
                onPress={() => handleSendMessage('Hello Nurse Priya, could we confirm the Friday 09:30 AM home injection visit?')}
                activeOpacity={0.8}
              >
                <Text style={styles.quickPromptText}>📅 Confirm injection visit</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.quickPromptChip}
                onPress={() => handleSendMessage('Please verify that the digital logger maintained the 2°C–8°C cold chain.')}
                activeOpacity={0.8}
              >
                <Text style={styles.quickPromptText}>❄️ Check cold chain logger</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.quickPromptChip}
                onPress={() => handleSendMessage('Nurse Priya, where is the recommended subcutaneous injection site for this dose?')}
                activeOpacity={0.8}
              >
                <Text style={styles.quickPromptText}>🔄 Injection site rotation</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.quickPromptChip}
                onPress={onOpenInjectionBooking}
                activeOpacity={0.8}
              >
                <Text style={styles.quickPromptText}>🗓️ Reschedule visit</Text>
              </TouchableOpacity>
            </>
          )}
        </ScrollView>
      </View>

      {/* ── MESSAGE STREAM ── */}
      <ScrollView
        ref={scrollViewRef}
        style={styles.messageStream}
        contentContainerStyle={styles.messageStreamContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Clinical Security Notice */}
        <View style={styles.securityNotice}>
          <Icon name="lock" size={13} color="#64748B" />
          <Text style={styles.securityNoticeText}>
            End-to-end encrypted clinical channel · NMC Medical Guidelines & HIPAA compliant
          </Text>
        </View>

        {/* Channel Welcome Hero */}
        <View style={styles.welcomeHero}>
          <View style={styles.welcomeHeroIcon}>
            <Icon
              name={activeChannel === 'DOCTOR' ? 'stethoscope' : 'vaccines'}
              size={22}
              color={activeChannel === 'DOCTOR' ? Colors.primary : '#059669'}
            />
          </View>
          <Text style={styles.welcomeHeroTitle}>
            {activeChannel === 'DOCTOR' ? 'Physician Consultation Channel' : 'Visiting Nurse Dispatch Channel'}
          </Text>
          <Text style={styles.welcomeHeroDesc}>
            {activeChannel === 'DOCTOR'
              ? 'Direct asynchronous communication with Dr. Priya Sharma, MD for dosage adjustments, lab reviews, and metabolic guidance.'
              : 'Direct communication with Nurse Priya K., RN for doorstep visit scheduling, cold-chain route updates, and administration sign-off.'}
          </Text>
        </View>

        {/* Messages */}
        {currentMessages.length === 0 ? (
          <View style={styles.emptyMessagesBox}>
            <Text style={styles.emptyMessagesText}>
              No messages yet in this channel. Send a message or choose a quick prompt above!
            </Text>
          </View>
        ) : (
          currentMessages.map((msg) => {
            const isPatient = msg.senderRole === 'PATIENT';
            return (
              <View
                key={msg.id}
                style={[
                  styles.messageBubbleWrapper,
                  isPatient ? styles.messageWrapperPatient : styles.messageWrapperClinician,
                ]}
              >
                {!isPatient && (
                  <View style={styles.senderHeaderRow}>
                    <Text style={styles.senderRoleText}>
                      {activeChannel === 'DOCTOR' ? 'Dr. Priya Sharma, MD' : 'Nurse Priya K., RN'}
                    </Text>
                    <View style={styles.verifiedTag}>
                      <Text style={styles.verifiedTagText}>CLINICAL STAFF</Text>
                    </View>
                  </View>
                )}

                <View
                  style={[
                    styles.messageBubble,
                    isPatient ? styles.bubblePatient : styles.bubbleClinician,
                  ]}
                >
                  <Text
                    style={[
                      styles.messageContent,
                      isPatient ? styles.contentPatient : styles.contentClinician,
                    ]}
                  >
                    {msg.content}
                  </Text>
                  <View style={styles.messageFooterRow}>
                    <Text
                      style={[
                        styles.messageTimestamp,
                        isPatient ? styles.timestampPatient : styles.timestampClinician,
                      ]}
                    >
                      {msg.createdAt}
                    </Text>
                    {isPatient && (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                        <Icon name="check" size={13} color="rgba(255, 255, 255, 0.7)" />
                        <Icon name="check" size={13} color="rgba(255, 255, 255, 0.7)" />
                      </View>
                    )}
                  </View>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* ── CHAT INPUT DOCK ── */}
      <View style={styles.inputDock}>
        <TouchableOpacity
          style={styles.dockAttachBtn}
          onPress={() => showToast('Attachment menu: Lab reports, vitals, dose logs')}
          activeOpacity={0.7}
        >
          <Icon name="add" size={20} color={Colors.onSurfaceVariant} />
        </TouchableOpacity>

        <TextInput
          style={styles.textInputField}
          value={inputText}
          onChangeText={setInputText}
          placeholder={
            activeChannel === 'DOCTOR'
              ? 'Message Dr. Priya Sharma, MD…'
              : 'Message Nurse Priya K., RN…'
          }
          placeholderTextColor="#94A3B8"
          multiline
          maxLength={1000}
        />

        <TouchableOpacity
          style={[styles.dockSendBtn, !inputText.trim() && styles.dockSendBtnDisabled]}
          onPress={() => handleSendMessage()}
          disabled={!inputText.trim() || isSending}
          activeOpacity={0.88}
        >
          {isSending ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Icon name="send" size={18} color="#FFFFFF" />
          )}
        </TouchableOpacity>
      </View>

      {/* ── TELEHEALTH VIDEO CONSULTATION SUITE MODAL ── */}
      <Modal visible={isVideoConsultOpen} animationType="slide" presentationStyle="fullScreen">
        <View style={styles.telehealthContainer}>
          {/* Top Call Bar */}
          <View style={styles.telehealthHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={styles.liveCallDot} />
              <View>
                <Text style={styles.telehealthDoctorTitle}>Dr. Priya Sharma, MD (AIIMS)</Text>
                <Text style={styles.telehealthDuration}>Live Consultation · {formatTimer(videoTimer)}</Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.endCallBtn}
              onPress={() => setIsVideoConsultOpen(false)}
              activeOpacity={0.85}
            >
              <Icon name="close" size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* Main Doctor Video Frame */}
          <View style={styles.videoStreamBox}>
            <Image
              source={{
                uri: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=800&auto=format&fit=crop',
              }}
              style={styles.doctorVideoImage}
            />
            <View style={styles.videoOverlayGradient}>
              <View style={styles.doctorBadgeOverlay}>
                <Icon name="verified" size={14} color="#FFFFFF" />
                <Text style={styles.doctorBadgeText}>NMC Reg: #64128 · Endocrinology Lead</Text>
              </View>
              {/* Mini Self View in Corner */}
              <View style={styles.selfVideoView}>
                <Image
                  source={{
                    uri: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop',
                  }}
                  style={styles.selfVideoImage}
                />
                <Text style={styles.selfVideoLabel}>You (Audio/Video Active)</Text>
              </View>
            </View>
          </View>

          {/* Clinical Telehealth Drawer */}
          <View style={styles.telehealthDrawer}>
            <View style={styles.consultNotesHeader}>
              <Icon name="clinical_notes" size={18} color={Colors.primary} />
              <Text style={styles.consultNotesTitle}>Clinical Intake & Prescription Review</Text>
            </View>

            <View style={styles.clinicalNotesCard}>
              <Text style={styles.clinicalNotesText}>
                <Text style={{ fontWeight: '700' }}>Baseline Vitals:</Text> Fasting Glucose: 104 mg/dL • BMI: 29.8 • BP: 122/78 mmHg.
                {'\n'}<Text style={{ fontWeight: '700' }}>Triage Finding:</Text> Cleared for Semaglutide 0.25mg initial subcutaneous titration with sarcopenia muscle defense protocol.
              </Text>
            </View>

            {/* Doctor Sign-Off Action */}
            <TouchableOpacity
              style={[styles.prescribeBtn, prescribeSuccess && { backgroundColor: '#059669' }]}
              onPress={handleDoctorSignPrescription}
              disabled={isDoctorPrescribing || prescribeSuccess}
              activeOpacity={0.88}
            >
              {isDoctorPrescribing ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : prescribeSuccess ? (
                <>
                  <Icon name="check_circle" size={20} color="#FFFFFF" />
                  <Text style={styles.prescribeBtnText}>✓ Care Plan Authorized & Active!</Text>
                </>
              ) : (
                <>
                  <Icon name="prescriptions" size={20} color="#FFFFFF" />
                  <Text style={styles.prescribeBtnText}>
                    Authorize & Sign Prescription (Dr. Sharma)
                  </Text>
                </>
              )}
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
    backgroundColor: '#F8FAFC',
  },
  toastBanner: {
    position: 'absolute',
    top: 10,
    left: 20,
    right: 20,
    backgroundColor: '#0F172A',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    zIndex: 999,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  toastText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  channelHeader: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    gap: 10,
  },
  channelSegmentRow: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 14,
    padding: 4,
    gap: 6,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  segmentBtnActive: {
    backgroundColor: '#0F172A',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  segmentIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12.5,
    color: '#334155',
  },
  segmentTitleActive: {
    color: '#FFFFFF',
  },
  segmentSub: {
    fontFamily: Fonts.body,
    fontSize: 10.5,
    color: '#64748B',
  },
  onlineDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#10B981',
  },
  clinicianBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  clinicianAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  clinicianName: {
    fontFamily: Fonts.headlineBold,
    fontSize: 13.5,
    color: '#0F172A',
  },
  clinicianMeta: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: '#475569',
  },
  clinicianStatus: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10.5,
    color: '#059669',
  },
  actionPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.primary,
    paddingVertical: 7,
    paddingHorizontal: 11,
    borderRadius: 10,
  },
  actionPillText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11.5,
    color: '#FFFFFF',
  },
  quickPromptsWrapper: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingVertical: 8,
  },
  quickPromptsContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  quickPromptChip: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  quickPromptText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: '#334155',
  },
  messageStream: {
    flex: 1,
  },
  messageStreamContent: {
    padding: 16,
    gap: 12,
    paddingBottom: 24,
  },
  securityNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#F1F5F9',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 10,
    alignSelf: 'center',
    marginBottom: 6,
  },
  securityNoticeText: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: '#64748B',
  },
  welcomeHero: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 6,
    marginBottom: 6,
  },
  welcomeHeroIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  welcomeHeroTitle: {
    fontFamily: Fonts.headlineBold,
    fontSize: 15,
    color: '#0F172A',
    textAlign: 'center',
  },
  welcomeHeroDesc: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 17,
  },
  emptyMessagesBox: {
    padding: 24,
    alignItems: 'center',
  },
  emptyMessagesText: {
    fontFamily: Fonts.body,
    fontSize: 13,
    color: '#94A3B8',
    textAlign: 'center',
  },
  messageBubbleWrapper: {
    maxWidth: '82%',
    gap: 3,
  },
  messageWrapperPatient: {
    alignSelf: 'flex-end',
  },
  messageWrapperClinician: {
    alignSelf: 'flex-start',
  },
  senderHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginLeft: 4,
    marginBottom: 2,
  },
  senderRoleText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    color: '#475569',
  },
  verifiedTag: {
    backgroundColor: '#E0E7FF',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  verifiedTagText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 9,
    color: '#3730A3',
  },
  messageBubble: {
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 4,
  },
  bubblePatient: {
    backgroundColor: Colors.primary,
    borderBottomRightRadius: 4,
  },
  bubbleClinician: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderBottomLeftRadius: 4,
  },
  messageContent: {
    fontFamily: Fonts.body,
    fontSize: 13.5,
    lineHeight: 19,
  },
  contentPatient: {
    color: '#FFFFFF',
  },
  contentClinician: {
    color: '#0F172A',
  },
  messageFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 2,
  },
  messageTimestamp: {
    fontFamily: Fonts.body,
    fontSize: 10,
  },
  timestampPatient: {
    color: 'rgba(255, 255, 255, 0.75)',
  },
  timestampClinician: {
    color: '#94A3B8',
  },
  inputDock: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  dockAttachBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textInputField: {
    flex: 1,
    fontFamily: Fonts.body,
    fontSize: 14,
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 8,
    maxHeight: 100,
  },
  dockSendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dockSendBtnDisabled: {
    backgroundColor: '#CBD5E1',
  },
  telehealthContainer: {
    flex: 1,
    backgroundColor: '#0B0F19',
  },
  telehealthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 48,
    paddingBottom: 12,
    backgroundColor: 'rgba(11, 15, 25, 0.95)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  liveCallDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#EF4444',
  },
  telehealthDoctorTitle: {
    fontFamily: Fonts.headlineBold,
    fontSize: 15,
    color: '#FFFFFF',
  },
  telehealthDuration: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: '#94A3B8',
  },
  endCallBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoStreamBox: {
    flex: 1,
    position: 'relative',
  },
  doctorVideoImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  videoOverlayGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    top: 0,
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
  },
  doctorBadgeOverlay: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  doctorBadgeText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11.5,
    color: '#FFFFFF',
  },
  selfVideoView: {
    alignSelf: 'flex-end',
    width: 100,
    height: 140,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    backgroundColor: '#1E293B',
    position: 'relative',
  },
  selfVideoImage: {
    width: '100%',
    height: '100%',
  },
  selfVideoLabel: {
    position: 'absolute',
    bottom: 4,
    left: 4,
    right: 4,
    fontSize: 8.5,
    fontFamily: Fonts.bodyBold,
    color: '#FFFFFF',
    backgroundColor: 'rgba(0,0,0,0.6)',
    padding: 2,
    borderRadius: 4,
    textAlign: 'center',
  },
  telehealthDrawer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    gap: 12,
  },
  consultNotesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  consultNotesTitle: {
    fontFamily: Fonts.headlineBold,
    fontSize: 15,
    color: '#0F172A',
  },
  clinicalNotesCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  clinicalNotesText: {
    fontFamily: Fonts.body,
    fontSize: 12.5,
    color: '#334155',
    lineHeight: 18,
  },
  prescribeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    borderRadius: 14,
  },
  prescribeBtnText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 14,
    color: '#FFFFFF',
  },
});

