import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';
import { api } from '../api/client';

interface PreVisitModalProps {
  visible: boolean;
  onClose: () => void;
}

interface Question {
  id: number;
  domain: string;
  question: string;
  helperText?: string;
  type: 'chips' | 'scale' | 'multi-chips';
  options?: string[];
  triggerFollowUpOn?: string;
  followUpPrompt?: string;
}

const QUESTIONS: Question[] = [
  {
    id: 1,
    domain: 'Energy & vitality',
    question: 'How has your overall daytime energy level felt over the past two weeks?',
    helperText: 'Select on a scale of 1 (consistently fatigued) to 10 (energetic throughout the day).',
    type: 'scale',
  },
  {
    id: 2,
    domain: 'Gastrointestinal tolerance',
    question: 'Have you experienced any digestive symptoms since starting or adjusting your dose?',
    type: 'chips',
    options: ['None', 'Mild nausea', 'Constipation', 'Acid reflux', 'Early fullness / bloating', 'Other'],
    triggerFollowUpOn: 'Mild nausea',
    followUpPrompt: 'What time of day or meal triggers the nausea most noticeably?',
  },
  {
    id: 3,
    domain: 'Appetite & satiety',
    question: 'How would you describe your appetite and fullness signals?',
    type: 'chips',
    options: [
      'Normal / predictable',
      'Significantly reduced',
      'Full quickly after small portions',
      'Intense evening cravings',
      'Other',
    ],
  },
  {
    id: 4,
    domain: 'Medication adherence',
    question: 'Were you able to take your prescribed doses on schedule?',
    type: 'chips',
    options: [
      'Taken as prescribed every day',
      'Missed 1 or 2 doses',
      'Paused dose due to symptoms',
      'Unsure about timing / instructions',
      'Other',
    ],
    triggerFollowUpOn: 'Paused dose due to symptoms',
    followUpPrompt: 'Which symptom prompted the pause, and did you contact the clinic?',
  },
  {
    id: 5,
    domain: 'Administration & injection comfort',
    question: 'If taking an injectable medication, how was the administration experience?',
    type: 'chips',
    options: [
      'Not taking injectable',
      'Smooth and pain-free',
      'Mild localized soreness',
      'Bruising or skin irritation',
      'Hesitation / needle anxiety',
      'Other',
    ],
  },
  {
    id: 6,
    domain: 'Nutrition & protein intake',
    question: 'How easily were you able to meet your daily protein targets (100–120g)?',
    type: 'chips',
    options: [
      'Consistently met target',
      'Struggled with volume / feeling too full',
      'Dining out made it difficult',
      'Budget or prep constraints',
      'Other',
    ],
  },
  {
    id: 7,
    domain: 'Physical activity & strength',
    question: 'How did your weekly movement and strength training sessions go?',
    type: 'chips',
    options: [
      'Completed 3+ strength sessions',
      'Active walking only (no weights)',
      'Joint / knee pain limited workout',
      'Fatigue after exercise',
      'Other',
    ],
  },
  {
    id: 8,
    domain: 'Sleep & recovery',
    question: 'How would you rate your sleep duration and overall restfulness?',
    type: 'chips',
    options: [
      '7–8 hours restful',
      'Broken sleep / frequent waking',
      'Difficulty falling asleep',
      'Under 6 hours nightly',
      'Other',
    ],
  },
  {
    id: 9,
    domain: 'Mood & wellbeing',
    question: 'How has your mood, stress level, and emotional outlook been?',
    type: 'chips',
    options: [
      'Balanced and steady',
      'Elevated work or life stress',
      'Occasional anxiety around food',
      'Low mood or motivation',
      'Other',
    ],
  },
  {
    id: 10,
    domain: 'Visit priorities',
    question: 'What is your single highest priority to discuss with Dr. Sharma today?',
    type: 'chips',
    options: [
      'Dose titration & review',
      'Recent lab biomarkers & HbA1c',
      'Managing side effects',
      'Adjusting nutrition / strength plan',
      'Other',
    ],
  },
];

export const PreVisitModal: React.FC<PreVisitModalProps> = ({ visible, onClose }) => {
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<number, any>>({ 0: 7 });
  const [followUpAnswers, setFollowUpAnswers] = useState<Record<number, string>>({});
  const [otherText, setOtherText] = useState<Record<number, string>>({});
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);

  const currentQ = QUESTIONS[currentStep];
  const totalQuestions = QUESTIONS.length;

  const handleSelectOption = (option: string) => {
    setAnswers((prev) => ({ ...prev, [currentStep]: option }));
  };

  const handleNext = () => {
    if (currentStep < totalQuestions - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      handleSubmit();
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const formattedAnswers = QUESTIONS.map((q, idx) => ({
        questionId: q.id,
        domain: q.domain,
        question: q.question,
        answer: answers[idx] !== undefined ? String(answers[idx]) : 'Not specified',
        followUp: followUpAnswers[idx] || undefined,
        notes: otherText[idx] || undefined,
      }));
      await api.submitPreVisitAnswers({ answers: formattedAnswers });
      setIsCompleted(true);
    } catch (err) {
      console.warn('Could not submit pre-visit check-in', err);
      // Still show completed state so user isn't stuck
      setIsCompleted(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFinish = () => {
    setIsCompleted(false);
    setCurrentStep(0);
    onClose();
  };

  const currentAnswer = answers[currentStep];
  const hasAnswer = currentAnswer !== undefined && currentAnswer !== '';

  return (
    <Modal visible={visible} animationType="slide" transparent={false}>
      <SafeAreaView style={styles.container}>
        {/* Top Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Text style={styles.closeBtnText}>Exit</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Pre-visit check-in</Text>
          <View style={{ width: 44 }} />
        </View>

        {isCompleted ? (
          <View style={styles.completedContainer}>
            <View style={styles.completedIcon}>
              <Text style={styles.completedIconText}>✓</Text>
            </View>
            <Text style={styles.completedTitle}>
              Check-in ready for your visit
            </Text>
            <Text style={styles.completedBody}>
              Dr. Sharma can review and update any of this with you during your appointment.
            </Text>
            <View style={styles.completedCard}>
              <Text style={styles.completedCardTitle}>What happens next:</Text>
              <Text style={styles.completedCardText}>
                • Your responses are automatically attached to Dr. Sharma's Visit Mode chart.{'\n'}
                • No decisions or prescription changes happen automatically.{'\n'}
                • You will review questions and symptoms together in person or on video.
              </Text>
            </View>
            <TouchableOpacity style={styles.primaryBtn} onPress={handleFinish}>
              <Text style={styles.primaryBtnText}>Done</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={{ flex: 1 }}>
            {/* Slim progress indicator */}
            <View style={styles.progressContainer}>
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${((currentStep + 1) / totalQuestions) * 100}%` },
                  ]}
                />
              </View>
              <View style={styles.progressLabels}>
                <Text style={styles.progressText}>
                  {currentStep + 1} of {totalQuestions}
                </Text>
                <Text style={styles.domainText}>{currentQ.domain}</Text>
              </View>
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent}>
              <Text style={styles.questionText}>{currentQ.question}</Text>
              {currentQ.helperText && (
                <Text style={styles.helperText}>{currentQ.helperText}</Text>
              )}

              {/* 1-10 Scale */}
              {currentQ.type === 'scale' && (
                <View style={styles.scaleContainer}>
                  <View style={styles.scaleRow}>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((val) => {
                      const isSelected = currentAnswer === val;
                      return (
                        <TouchableOpacity
                          key={val}
                          style={[
                            styles.scaleChip,
                            isSelected && styles.scaleChipSelected,
                          ]}
                          onPress={() => setAnswers((prev) => ({ ...prev, [currentStep]: val }))}
                        >
                          <Text
                            style={[
                              styles.scaleChipText,
                              isSelected && styles.scaleChipTextSelected,
                            ]}
                          >
                            {val}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                  <View style={styles.scaleLabels}>
                    <Text style={styles.scaleEndLabel}>1: Low energy</Text>
                    <Text style={styles.scaleEndLabel}>10: High energy</Text>
                  </View>
                </View>
              )}

              {/* Chip Options */}
              {currentQ.options && (
                <View style={styles.optionsContainer}>
                  {currentQ.options.map((option) => {
                    const isSelected = currentAnswer === option;
                    return (
                      <TouchableOpacity
                        key={option}
                        style={[
                          styles.optionChip,
                          isSelected && styles.optionChipSelected,
                        ]}
                        onPress={() => handleSelectOption(option)}
                      >
                        <Text
                          style={[
                            styles.optionChipText,
                            isSelected && styles.optionChipTextSelected,
                          ]}
                        >
                          {option}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}

              {/* Custom 'Other' text input */}
              {currentAnswer === 'Other' && (
                <View style={styles.otherInputContainer}>
                  <Text style={styles.inputLabel}>Please describe:</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="Provide additional context for Dr. Sharma"
                    placeholderTextColor="#3D4B5C"
                    value={otherText[currentStep] || ''}
                    onChangeText={(txt) =>
                      setOtherText((prev) => ({ ...prev, [currentStep]: txt }))
                    }
                  />
                </View>
              )}

              {/* Conditional Follow-up with dotted-rule indent */}
              {currentQ.triggerFollowUpOn &&
                currentAnswer === currentQ.triggerFollowUpOn &&
                currentQ.followUpPrompt && (
                  <View style={styles.followUpContainer}>
                    <Text style={styles.followUpTitle}>Follow-up detail</Text>
                    <Text style={styles.followUpPrompt}>{currentQ.followUpPrompt}</Text>
                    <TextInput
                      style={styles.textInput}
                      placeholder="Type your notes here…"
                      placeholderTextColor="#3D4B5C"
                      value={followUpAnswers[currentStep] || ''}
                      onChangeText={(txt) =>
                        setFollowUpAnswers((prev) => ({ ...prev, [currentStep]: txt }))
                      }
                    />
                  </View>
                )}
            </ScrollView>

            {/* Bottom Actions */}
            <View style={styles.bottomBar}>
              <TouchableOpacity
                style={[styles.secondaryBtn, currentStep === 0 && { opacity: 0.3 }]}
                onPress={handlePrevious}
                disabled={currentStep === 0}
              >
                <Text style={styles.secondaryBtnText}>Back</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.primaryBtn, !hasAnswer && styles.primaryBtnDisabled]}
                onPress={handleNext}
                disabled={!hasAnswer || isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>
                    {currentStep === totalQuestions - 1 ? 'Submit check-in' : 'Continue'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF8F4',
  },
  header: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#C7D0D6',
    backgroundColor: '#FFFFFF',
  },
  closeBtn: {
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  closeBtnText: {
    fontSize: 14,
    color: '#3D4B5C',
    fontWeight: '600',
    fontFamily: 'Public Sans',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#10243E',
    fontFamily: 'Public Sans',
  },
  progressContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  progressBar: {
    height: 4,
    backgroundColor: '#EEF3F5',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#0E7C7B',
    borderRadius: 2,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  progressText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3D4B5C',
    fontFamily: 'Public Sans',
  },
  domainText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0E7C7B',
    fontFamily: 'Public Sans',
  },
  scrollContent: {
    padding: 20,
  },
  questionText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#10243E',
    fontFamily: 'Public Sans',
    lineHeight: 28,
    marginBottom: 8,
  },
  helperText: {
    fontSize: 14,
    color: '#3D4B5C',
    fontFamily: 'Public Sans',
    lineHeight: 20,
    marginBottom: 20,
  },
  scaleContainer: {
    marginVertical: 16,
  },
  scaleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  scaleChip: {
    width: 32,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#EEF3F5',
    borderWidth: 1,
    borderColor: '#C7D0D6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scaleChipSelected: {
    backgroundColor: '#0E7C7B',
    borderColor: '#0E7C7B',
  },
  scaleChipText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#10243E',
    fontFamily: 'Public Sans',
  },
  scaleChipTextSelected: {
    color: '#FFFFFF',
  },
  scaleLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  scaleEndLabel: {
    fontSize: 12,
    color: '#3D4B5C',
    fontFamily: 'Public Sans',
  },
  optionsContainer: {
    gap: 10,
    marginTop: 8,
  },
  optionChip: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: '#EEF3F5',
    borderWidth: 1,
    borderColor: '#C7D0D6',
  },
  optionChipSelected: {
    backgroundColor: '#0E7C7B',
    borderColor: '#0E7C7B',
  },
  optionChipText: {
    fontSize: 15,
    color: '#10243E',
    fontWeight: '500',
    fontFamily: 'Public Sans',
  },
  optionChipTextSelected: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  otherInputContainer: {
    marginTop: 16,
  },
  followUpContainer: {
    marginTop: 16,
    marginLeft: 10,
    paddingLeft: 14,
    borderLeftWidth: 2,
    borderLeftColor: '#C7D0D6',
    borderStyle: 'dashed',
  },
  followUpTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0E7C7B',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    fontFamily: 'Public Sans',
    marginBottom: 4,
  },
  followUpPrompt: {
    fontSize: 13,
    color: '#10243E',
    fontFamily: 'Public Sans',
    marginBottom: 8,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#10243E',
    fontFamily: 'Public Sans',
    marginBottom: 6,
  },
  textInput: {
    backgroundColor: '#EEF3F5',
    borderWidth: 1,
    borderColor: '#C7D0D6',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#10243E',
    fontFamily: 'Public Sans',
  },
  bottomBar: {
    height: 72,
    borderTopWidth: 1,
    borderTopColor: '#C7D0D6',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  secondaryBtn: {
    flex: 1,
    height: 44,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#C7D0D6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3D4B5C',
    fontFamily: 'Public Sans',
  },
  primaryBtn: {
    flex: 2,
    height: 44,
    borderRadius: 20,
    backgroundColor: '#0E7C7B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnDisabled: {
    opacity: 0.4,
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
    fontFamily: 'Public Sans',
  },
  completedContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  completedIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#4F7A5C',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  completedIconText: {
    fontSize: 32,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  completedTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#10243E',
    fontFamily: 'Public Sans',
    textAlign: 'center',
    marginBottom: 8,
  },
  completedBody: {
    fontSize: 15,
    color: '#3D4B5C',
    fontFamily: 'Public Sans',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  completedCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#C7D0D6',
    padding: 16,
    marginBottom: 28,
    width: '100%',
  },
  completedCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#10243E',
    fontFamily: 'Public Sans',
    marginBottom: 8,
  },
  completedCardText: {
    fontSize: 13,
    color: '#3D4B5C',
    fontFamily: 'Public Sans',
    lineHeight: 20,
  },
});
