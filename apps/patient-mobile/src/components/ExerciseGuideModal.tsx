import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  Image,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { Icon } from './Icon';
import { Colors } from '../theme/colors';
import { Fonts } from '../theme/fonts';
import { getExerciseMedia, ExerciseMediaDetails } from '../data/exerciseMediaLibrary';

interface ExerciseGuideModalProps {
  visible: boolean;
  exerciseName: string;
  onClose: () => void;
  onStartExercise?: () => void;
}

export const ExerciseGuideModal: React.FC<ExerciseGuideModalProps> = ({
  visible,
  exerciseName,
  onClose,
  onStartExercise,
}) => {
  const [imageLoading, setImageLoading] = useState(true);
  const media: ExerciseMediaDetails = getExerciseMedia(exerciseName);

  const handleOpenVideo = () => {
    if (media.videoUrl) {
      Linking.openURL(media.videoUrl).catch(() => {});
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.sheetContainer}>
          {/* Header Bar */}
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <View style={styles.badgeRow}>
                <View style={styles.categoryBadge}>
                  <Text style={styles.categoryBadgeText}>{media.category.toUpperCase()}</Text>
                </View>
                <View style={styles.difficultyBadge}>
                  <Text style={styles.difficultyBadgeText}>{media.difficulty}</Text>
                </View>
              </View>
              <Text style={styles.title} numberOfLines={2}>{media.name}</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.8}>
              <Icon name="close" size={20} color={Colors.onSurfaceVariant} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.scrollArea} showsVerticalScrollIndicator={false}>
            {/* Animated Looping Demonstration Card */}
            <View style={styles.animationCard}>
              <View style={styles.animOverlayBadge}>
                <View style={styles.liveDot} />
                <Text style={styles.liveText}>FORM ANIMATION</Text>
              </View>

              {imageLoading && (
                <View style={styles.loadingWrap}>
                  <ActivityIndicator size="large" color={Colors.primary} />
                  <Text style={styles.loadingText}>Loading motion reference...</Text>
                </View>
              )}

              <Image
                source={{ uri: media.animationUrl }}
                style={styles.animationImage}
                resizeMode="contain"
                onLoadStart={() => setImageLoading(true)}
                onLoadEnd={() => setImageLoading(false)}
              />

              <View style={styles.animFooterRow}>
                <View style={styles.musclesWrap}>
                  <Text style={styles.musclesLabel}>Muscles:</Text>
                  <Text style={styles.musclesValue} numberOfLines={1}>
                    {media.targetMuscles.join(' · ')}
                  </Text>
                </View>
                {media.videoUrl && (
                  <TouchableOpacity
                    style={styles.videoLinkBtn}
                    onPress={handleOpenVideo}
                    activeOpacity={0.8}
                  >
                    <Icon name="play_arrow" size={14} color="#1D4ED8" />
                    <Text style={styles.videoLinkText}>Video Demo</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* Clinical Safety & Joint-Angle Banner */}
            <View style={styles.safetyCard}>
              <View style={styles.safetyIconWrap}>
                <Icon name="verified_user" size={18} color="#15803D" />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text style={styles.safetyTitle}>Dr. Priya Sharma • Safety Protocol</Text>
                  {media.kneeAngleLimit && (
                    <View style={styles.kneeLimitPill}>
                      <Text style={styles.kneeLimitText}>{media.kneeAngleLimit}</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.safetyBody}>{media.clinicalSafetyNotes}</Text>
              </View>
            </View>

            {/* Tempo & Breathing Quick Stats */}
            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Icon name="speed" size={14} color={Colors.primary} />
                  <Text style={styles.statBoxLabel}>CADENCE / TEMPO</Text>
                </View>
                <Text style={styles.statBoxValue}>{media.tempo}</Text>
              </View>

              <View style={styles.statBox}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Icon name="air" size={14} color="#0284C7" />
                  <Text style={[styles.statBoxLabel, { color: '#0284C7' }]}>BREATHING CUE</Text>
                </View>
                <Text style={styles.statBoxValue}>{media.breathing}</Text>
              </View>
            </View>

            {/* Step-by-Step Instructions */}
            <View style={styles.sectionWrap}>
              <Text style={styles.sectionHeading}>HOW TO PERFORM WITH PROPER FORM</Text>
              <View style={styles.stepStack}>
                {media.instructions.map((step, idx) => (
                  <View key={idx} style={styles.stepRow}>
                    <View style={styles.stepNumberBadge}>
                      <Text style={styles.stepNumberText}>{idx + 1}</Text>
                    </View>
                    <Text style={styles.stepText}>{step}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Key Form Cues Checklist */}
            <View style={styles.sectionWrap}>
              <Text style={styles.sectionHeading}>CRITICAL BIOMECHANICAL CUES</Text>
              <View style={styles.cuesBox}>
                {media.formCues.map((cue, idx) => (
                  <View key={idx} style={styles.cueRow}>
                    <Icon name="check_circle" size={16} color={Colors.secondary} />
                    <Text style={styles.cueText}>{cue}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Equipment Badge */}
            <View style={styles.equipmentRow}>
              <Text style={styles.equipmentLabel}>Equipment Required:</Text>
              <View style={styles.equipmentPill}>
                <Text style={styles.equipmentPillText}>{media.equipment}</Text>
              </View>
            </View>

            <View style={{ height: 24 }} />
          </ScrollView>

          {/* Bottom Action Footer */}
          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.primaryActionBtn}
              onPress={() => {
                onClose();
                if (onStartExercise) onStartExercise();
              }}
              activeOpacity={0.88}
            >
              <Icon name="fitness_center" size={18} color="#FFFFFF" />
              <Text style={styles.primaryActionBtnText}>
                {onStartExercise ? 'Start This Exercise' : 'I Understand • Ready to Move'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '92%',
    paddingBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceContainerHighest,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  categoryBadge: {
    backgroundColor: Colors.primaryContainer,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  categoryBadgeText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    fontWeight: '700',
    color: Colors.onPrimaryContainer,
    letterSpacing: 0.5,
  },
  difficultyBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  difficultyBadgeText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    fontWeight: '600',
    color: '#1D4ED8',
  },
  title: {
    fontFamily: Fonts.headlineBold,
    fontSize: 18,
    color: Colors.onSurface,
    lineHeight: 24,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.surfaceContainerHigh,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  scrollArea: {
    paddingHorizontal: 20,
    paddingTop: 14,
  },
  animationCard: {
    backgroundColor: '#0F172A',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    position: 'relative',
    marginBottom: 14,
  },
  animOverlayBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    zIndex: 10,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#22C55E',
  },
  liveText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 9.5,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.6,
  },
  loadingWrap: {
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loadingText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: 'rgba(255,255,255,0.6)',
  },
  animationImage: {
    width: '100%',
    height: 220,
    backgroundColor: '#0F172A',
  },
  animFooterRow: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  musclesWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  musclesLabel: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    color: '#94A3B8',
  },
  musclesValue: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: '#F1F5F9',
    flex: 1,
  },
  videoLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  videoLinkText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    color: '#1D4ED8',
  },
  safetyCard: {
    backgroundColor: '#F0FDF4',
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    marginBottom: 12,
  },
  safetyIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  safetyTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
    color: '#15803D',
  },
  kneeLimitPill: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#86EFAC',
  },
  kneeLimitText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: '#166534',
  },
  safetyBody: {
    fontFamily: Fonts.body,
    fontSize: 11.5,
    color: '#166534',
    lineHeight: 16,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  statBox: {
    flex: 1,
    backgroundColor: Colors.surfaceContainerLow,
    padding: 10,
    borderRadius: 12,
    gap: 4,
    borderWidth: 1,
    borderColor: Colors.surfaceContainerHighest,
  },
  statBoxLabel: {
    fontFamily: Fonts.bodyBold,
    fontSize: 9.5,
    fontWeight: '700',
    color: Colors.primary,
    letterSpacing: 0.5,
  },
  statBoxValue: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.onSurface,
    lineHeight: 15,
  },
  sectionWrap: {
    marginBottom: 14,
  },
  sectionHeading: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10.5,
    fontWeight: '700',
    color: Colors.onSurfaceVariant,
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  stepStack: {
    gap: 8,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: Colors.surfaceContainerLow,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(114, 121, 109, 0.1)',
  },
  stepNumberBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepNumberText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    color: Colors.onPrimaryContainer,
  },
  stepText: {
    flex: 1,
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.onSurface,
    lineHeight: 17,
  },
  cuesBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
    gap: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cueText: {
    flex: 1,
    fontFamily: Fonts.body,
    fontSize: 12,
    color: '#334155',
    lineHeight: 16,
  },
  equipmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.surfaceContainerHighest,
  },
  equipmentLabel: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
    color: Colors.onSurfaceVariant,
  },
  equipmentPill: {
    backgroundColor: Colors.surfaceContainerHigh,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  equipmentPillText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11.5,
    color: Colors.onSurface,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  primaryActionBtn: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryActionBtnText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 14,
    color: '#FFFFFF',
  },
});
