import React, { useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Medication } from '../types';

interface MedicationCardProps {
  medication: Medication;
  onRecordDose?: (medicationId: string, status: 'TAKEN' | 'MISSED') => Promise<void>;
}

export const MedicationCard: React.FC<MedicationCardProps> = ({
  medication,
  onRecordDose,
}) => {
  const [isLogging, setIsLogging] = useState(false);
  const [loggedStatus, setLoggedStatus] = useState<string | null>(null);

  const rx = medication.currentPrescription;

  const handleLog = async (status: 'TAKEN' | 'MISSED') => {
    if (!onRecordDose) return;
    setIsLogging(true);
    try {
      await onRecordDose(medication.id, status);
      setLoggedStatus(status);
    } catch {
      // error handled upstream
    } finally {
      setIsLogging(false);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Text style={styles.iconText}>💊</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{medication.genericName}</Text>
          {medication.brandName && (
            <Text style={styles.brand}>Brand: {medication.brandName}</Text>
          )}
        </View>
        <View style={styles.strengthBadge}>
          <Text style={styles.strengthText}>{medication.strength}</Text>
        </View>
      </View>

      {rx && (
        <View style={styles.rxDetails}>
          <Text style={styles.sigText}>"{rx.sigText}"</Text>
          <View style={styles.metaRow}>
            <Text style={styles.metaItem}>Route: {medication.route}</Text>
            <Text style={styles.metaItem}>Form: {medication.formulation}</Text>
            <Text style={styles.metaItem}>Freq: {rx.frequency}</Text>
          </View>
        </View>
      )}

      {medication.reminders && medication.reminders.length > 0 && (
        <View style={styles.reminderRow}>
          <Text style={styles.reminderLabel}>🔔 Reminders:</Text>
          {medication.reminders.map((r, i) => (
            <View key={i} style={styles.reminderPill}>
              <Text style={styles.reminderTime}>{r.timeRule}</Text>
            </View>
          ))}
        </View>
      )}

      {onRecordDose && (
        <View style={styles.actionRow}>
          {loggedStatus ? (
            <View style={styles.loggedBadge}>
              <Text style={styles.loggedText}>
                ✓ Logged as {loggedStatus} today
              </Text>
            </View>
          ) : isLogging ? (
            <ActivityIndicator size="small" color="#06B6D4" />
          ) : (
            <>
              <TouchableOpacity
                style={styles.takeBtn}
                onPress={() => handleLog('TAKEN')}
                activeOpacity={0.7}
              >
                <Text style={styles.takeBtnText}>✓ Take Dose</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.missBtn}
                onPress={() => handleLog('MISSED')}
                activeOpacity={0.7}
              >
                <Text style={styles.missBtnText}>✕ Missed</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#131B2E',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#27375A',
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: {
    fontSize: 20,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  brand: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  strengthBadge: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#334155',
  },
  strengthText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#38BDF8',
  },
  rxDetails: {
    marginTop: 12,
    padding: 10,
    backgroundColor: '#0B0F19',
    borderRadius: 10,
  },
  sigText: {
    fontSize: 13,
    color: '#E2E8F0',
    fontStyle: 'italic',
    lineHeight: 18,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
    flexWrap: 'wrap',
  },
  metaItem: {
    fontSize: 11,
    color: '#64748B',
  },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    flexWrap: 'wrap',
  },
  reminderLabel: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '500',
  },
  reminderPill: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  reminderTime: {
    fontSize: 11,
    color: '#F59E0B',
    fontWeight: '600',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
    justifyContent: 'flex-end',
  },
  takeBtn: {
    backgroundColor: '#10B981',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  takeBtnText: {
    color: '#0B0F19',
    fontWeight: '700',
    fontSize: 12,
  },
  missBtn: {
    backgroundColor: '#1E293B',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  missBtnText: {
    color: '#EF4444',
    fontWeight: '600',
    fontSize: 12,
  },
  loggedBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  loggedText: {
    color: '#10B981',
    fontSize: 12,
    fontWeight: '600',
  },
});
