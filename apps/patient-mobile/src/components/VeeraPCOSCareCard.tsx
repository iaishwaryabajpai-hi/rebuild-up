import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Modal,
} from 'react-native';
import { Colors } from '../theme/colors';
import { Fonts } from '../theme/fonts';
import { Icon } from './Icon';

interface VeeraPCOSCareCardProps {
  onOpenAssessment?: () => void;
  onOpenDoctorChat?: () => void;
}

export const VeeraPCOSCareCard: React.FC<VeeraPCOSCareCardProps> = ({
  onOpenAssessment,
  onOpenDoctorChat,
}) => {
  const [showPillarsModal, setShowPillarsModal] = useState(false);
  const [selectedPillar, setSelectedPillar] = useState<number>(0);

  const pillars = [
    {
      title: 'Pillar 1: Ovulatory Dysfunction',
      badge: 'Menstrual Cycle',
      desc: 'Infrequent periods (cycles > 35 days) or anovulation, leading to irregular progesterone surges.',
      protocol: 'Continuous cycle tracking + low-dose progestin or cyclical micro-dosing as prescribed.',
      marker: 'Cycle Length & Flow Log',
    },
    {
      title: 'Pillar 2: Hyperandrogenism',
      badge: 'Androgen Excess',
      desc: 'Clinical signs including hirsutism (Ferriman-Gallwey scale), cystic jawline acne, or elevated Free Testosterone/DHEAS.',
      protocol: 'Anti-androgenic botanicals (Spearmint) + Spironolactone under physician supervision.',
      marker: 'Free Testosterone & DHEAS',
    },
    {
      title: 'Pillar 3: Polycystic Ovarian Morphology',
      badge: 'Ultrasound',
      desc: 'High-resolution pelvi-abdominal ultrasound showing ≥20 follicles per ovary or ovarian volume ≥10 mL.',
      protocol: 'Pelvic ultrasound upload with automatic follicular count extraction into EHR.',
      marker: 'PCOM Ultrasound Report',
    },
    {
      title: 'Metabolic Pillar: Insulin Resistance',
      badge: 'Metabolic Core',
      desc: 'Hyperinsulinemia drives ovarian theca cells to overproduce androgens, stalling weight loss.',
      protocol: 'Inositol 40:1 (Myo to D-Chiro) + GLP-1 receptor agonist titration for insulin sensitization.',
      marker: 'Fasting Insulin & HOMA-IR',
    },
  ];

  return (
    <View style={styles.container}>
      {/* Veera Health Protocol Header */}
      <View style={styles.headerRow}>
        <View style={styles.titleGroup}>
          <View style={styles.veeraBadgeCircle}>
            <Icon name="female" size={20} color="#BE185D" filled />
          </View>
          <View>
            <Text style={styles.headerTitle}>Veera Health PCOS Desk</Text>
            <Text style={styles.headerSub}>
              Rotterdam 3-Pillar Diagnostic & Inositol Protocol
            </Text>
          </View>
        </View>
        <View style={styles.veeraPill}>
          <Text style={styles.veeraPillText}>Veera Care</Text>
        </View>
      </View>

      {/* Rotterdam Criteria Status Strip */}
      <View style={styles.rotterdamStrip}>
        <View style={styles.stripLeft}>
          <Text style={styles.stripTitle}>Rotterdam Consensus Standard</Text>
          <Text style={styles.stripSub}>2 of 3 clinical pillars met = Confirmed PCOS Phenotype</Text>
        </View>
        <TouchableOpacity
          style={styles.reviewBtn}
          onPress={() => setShowPillarsModal(true)}
          activeOpacity={0.8}
        >
          <Text style={styles.reviewBtnText}>Review 3 Pillars →</Text>
        </TouchableOpacity>
      </View>

      {/* Multidisciplinary 4-Expert Care Team Badges */}
      <View style={styles.careDeskRow}>
        <View style={styles.deskMember}>
          <Text style={styles.deskEmoji}>👩‍⚕️</Text>
          <Text style={styles.deskRole}>Gynecologist</Text>
          <Text style={styles.deskFocus}>Cycles & Ovulation</Text>
        </View>
        <View style={styles.deskDivider} />
        <View style={styles.deskMember}>
          <Text style={styles.deskEmoji}>🩺</Text>
          <Text style={styles.deskRole}>Endocrinologist</Text>
          <Text style={styles.deskFocus}>Insulin & HOMA-IR</Text>
        </View>
        <View style={styles.deskDivider} />
        <View style={styles.deskMember}>
          <Text style={styles.deskEmoji}>🥗</Text>
          <Text style={styles.deskRole}>Nutritionist</Text>
          <Text style={styles.deskFocus}>Anti-inflammatory</Text>
        </View>
        <View style={styles.deskDivider} />
        <View style={styles.deskMember}>
          <Text style={styles.deskEmoji}>🧘‍♀️</Text>
          <Text style={styles.deskRole}>Mind Coach</Text>
          <Text style={styles.deskFocus}>Cortisol & Sleep</Text>
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.actionsRow}>
        <TouchableOpacity
          style={styles.takeAssessmentBtn}
          onPress={onOpenAssessment}
          activeOpacity={0.88}
        >
          <Icon name="fact_check" size={16} color="#FFFFFF" filled />
          <Text style={styles.takeAssessmentText}>Take Rotterdam Evaluation</Text>
        </TouchableOpacity>
        {onOpenDoctorChat && (
          <TouchableOpacity
            style={styles.askGynBtn}
            onPress={onOpenDoctorChat}
            activeOpacity={0.8}
          >
            <Icon name="chat" size={16} color="#BE185D" />
            <Text style={styles.askGynText}>PCOS Desk</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Rotterdam 3-Pillar Modal */}
      <Modal visible={showPillarsModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Icon name="clinical_notes" size={20} color="#BE185D" filled />
                <Text style={styles.modalTitle}>Rotterdam Clinical Criteria</Text>
              </View>
              <TouchableOpacity onPress={() => setShowPillarsModal(false)}>
                <Text style={styles.modalCloseText}>✕</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSubtitle}>
              International Rotterdam consensus diagnostic framework utilized by Veera Health endocrinologists:
            </Text>

            {/* Pillar Selector Tabs */}
            <View style={styles.pillarTabs}>
              {pillars.map((p, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={[styles.pillarTab, selectedPillar === idx && styles.pillarTabActive]}
                  onPress={() => setSelectedPillar(idx)}
                >
                  <Text style={[styles.pillarTabText, selectedPillar === idx && styles.pillarTabTextActive]}>
                    Pillar {idx + 1}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Active Pillar Card */}
            <View style={styles.activePillarCard}>
              <View style={styles.pillarBadgeRow}>
                <Text style={styles.pillarBadgeText}>{pillars[selectedPillar].badge}</Text>
                <Text style={styles.pillarMarkerText}>Biomarker: {pillars[selectedPillar].marker}</Text>
              </View>
              <Text style={styles.activePillarHeading}>{pillars[selectedPillar].title}</Text>
              <Text style={styles.activePillarDesc}>{pillars[selectedPillar].desc}</Text>
              <View style={styles.protocolBox}>
                <Text style={styles.protocolTitle}>Rebuild Up × Veera Clinical Action:</Text>
                <Text style={styles.protocolText}>{pillars[selectedPillar].protocol}</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.modalActionBtn}
              onPress={() => {
                setShowPillarsModal(false);
                if (onOpenAssessment) onOpenAssessment();
              }}
              activeOpacity={0.88}
            >
              <Text style={styles.modalActionBtnText}>Start My Assessment Now →</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#FCE7F3',
    gap: 12,
    marginVertical: 6,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  veeraBadgeCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FDF2F8',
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
  veeraPill: {
    backgroundColor: '#FCE7F3',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#FBCFE8',
  },
  veeraPillText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: '#BE185D',
  },
  rotterdamStrip: {
    backgroundColor: '#FFF1F2',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FECDD3',
    padding: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stripLeft: {
    flex: 1,
    gap: 2,
  },
  stripTitle: {
    fontFamily: Fonts.headlineBold,
    fontSize: 12,
    color: '#9F1239',
  },
  stripSub: {
    fontFamily: Fonts.body,
    fontSize: 10.5,
    color: '#BE123C',
  },
  reviewBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  reviewBtnText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    color: '#9F1239',
  },
  careDeskRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  deskMember: {
    alignItems: 'center',
    flex: 1,
    gap: 2,
  },
  deskEmoji: {
    fontSize: 18,
  },
  deskRole: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10.5,
    color: '#1E293B',
    marginTop: 2,
  },
  deskFocus: {
    fontFamily: Fonts.body,
    fontSize: 9,
    color: '#64748B',
    textAlign: 'center',
  },
  deskDivider: {
    width: 1,
    height: 28,
    backgroundColor: '#E2E8F0',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 4,
  },
  takeAssessmentBtn: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    backgroundColor: '#BE185D',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  takeAssessmentText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12.5,
    color: '#FFFFFF',
  },
  askGynBtn: {
    paddingHorizontal: 14,
    height: 42,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#BE185D',
    backgroundColor: '#FFF1F2',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  askGynText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
    color: '#BE185D',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    gap: 14,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontFamily: Fonts.headlineBold,
    fontSize: 16,
    color: '#0F172A',
  },
  modalCloseText: {
    fontSize: 18,
    color: '#64748B',
    padding: 4,
  },
  modalSubtitle: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: '#64748B',
    lineHeight: 16,
  },
  pillarTabs: {
    flexDirection: 'row',
    gap: 6,
  },
  pillarTab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
  },
  pillarTabActive: {
    backgroundColor: '#BE185D',
  },
  pillarTabText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    color: '#475569',
  },
  pillarTabTextActive: {
    color: '#FFFFFF',
  },
  activePillarCard: {
    backgroundColor: '#FDF2F8',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#FCE7F3',
    gap: 8,
  },
  pillarBadgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pillarBadgeText: {
    backgroundColor: '#FBCFE8',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: '#9D174D',
  },
  pillarMarkerText: {
    fontFamily: Fonts.body,
    fontSize: 10.5,
    color: '#64748B',
  },
  activePillarHeading: {
    fontFamily: Fonts.headlineBold,
    fontSize: 14,
    color: '#831843',
  },
  activePillarDesc: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: '#334155',
    lineHeight: 17,
  },
  protocolBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 10,
    borderLeftWidth: 3,
    borderLeftColor: '#BE185D',
    gap: 2,
  },
  protocolTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    color: '#BE185D',
  },
  protocolText: {
    fontFamily: Fonts.body,
    fontSize: 11.5,
    color: '#475569',
    lineHeight: 16,
  },
  modalActionBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: '#BE185D',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  modalActionBtnText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 14,
    color: '#FFFFFF',
  },
});
