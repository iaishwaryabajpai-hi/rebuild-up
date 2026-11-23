import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { api } from '../api/client';
import { Medication } from '../types';
import { MedicationCard } from '../components/MedicationCard';
import { InjectionSiteRotationMap, InjectionSite } from '../components/InjectionSiteRotationMap';

interface MedicationsScreenProps {
  onClose?: () => void;
}

export const MedicationsScreen: React.FC<MedicationsScreenProps> = ({ onClose }) => {
  const [medications, setMedications] = useState<Medication[]>([]);
  const [adherence, setAdherence] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async (showRefreshing = false) => {
    if (showRefreshing) setIsRefreshing(true);
    else setIsLoading(true);
    setError(null);

    try {
      const [medsRes, adhRes] = await Promise.all([
        api.getMyMedications(),
        api.getMyAdherence(30).catch(() => null),
      ]);
      setMedications(medsRes);
      setAdherence(adhRes);
    } catch (err: any) {
      setError(err?.message || 'Failed to load medications');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleRecordDose = async (medicationId: string, status: 'TAKEN' | 'MISSED') => {
    try {
      await api.recordAdherence(medicationId, status, new Date().toISOString());
      // Refresh adherence after logging
      fetchData(true);
    } catch (err: any) {
      console.warn('Adherence record error:', err);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {onClose && (
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Text style={styles.closeBtnText}>✕ Close</Text>
          </TouchableOpacity>
        </View>
      )}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => fetchData(true)}
            tintColor="#06B6D4"
          />
        }
      >
        <View style={styles.header}>
          <Text style={styles.title}>Medication Regimen</Text>
          <Text style={styles.subtitle}>
            Active clinical prescriptions, titration schedule & dose adherence
          </Text>
        </View>

        {error && (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>⚠️ {error}</Text>
            <TouchableOpacity onPress={() => fetchData()} style={styles.retryBtn}>
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Adherence Summary Card */}
        <View style={styles.adherenceCard}>
          <View style={styles.adhHeader}>
            <View>
              <Text style={styles.adhTitle}>30-Day Adherence Score</Text>
              <Text style={styles.adhSub}>
                Clinician threshold for optimal metabolic efficacy is &gt;85%
              </Text>
            </View>
            <View style={styles.adhScoreBadge}>
              <Text style={styles.adhScoreText}>
                {adherence?.rate != null ? `${Math.round(adherence.rate * 100)}%` : (medications.length > 0 ? '100%' : '--')}
              </Text>
            </View>
          </View>

          <View style={styles.adhStatsRow}>
            <View style={styles.adhStat}>
              <Text style={styles.statVal}>
                {adherence?.takenCount ?? 0}
              </Text>
              <Text style={styles.statLbl}>Doses Taken</Text>
            </View>
            <View style={styles.adhDivider} />
            <View style={styles.adhStat}>
              <Text style={[styles.statVal, { color: '#F59E0B' }]}>
                {adherence?.missedCount ?? 0}
              </Text>
              <Text style={styles.statLbl}>Missed</Text>
            </View>
            <View style={styles.adhDivider} />
            <View style={styles.adhStat}>
              <Text style={[styles.statVal, { color: medications.length > 0 ? '#10B981' : '#6B7280' }]}>
                {medications.length > 0 ? 'Active' : 'Pending'}
              </Text>
              <Text style={styles.statLbl}>Status</Text>
            </View>
          </View>
        </View>

        {/* Ro-Engineered Subcutaneous Injection Site Rotation Map */}
        <InjectionSiteRotationMap
          lastUsedSite="ABDOMEN_LEFT"
          recommendedSite="THIGH_RIGHT"
          onSelectSite={(site) => {
            console.log('Rotated injection site to:', site);
          }}
        />

        {/* Prescription List */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Current Prescriptions ({medications.length})
          </Text>

          {isLoading && !isRefreshing ? (
            <ActivityIndicator size="large" color="#06B6D4" style={{ marginTop: 24 }} />
          ) : medications.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyIcon}>💊</Text>
              <Text style={styles.emptyTitle}>No Active Medications</Text>
              <Text style={styles.emptySub}>
                Your clinician hasn't prescribed any medications yet.
              </Text>
            </View>
          ) : (
            medications.map((med) => (
              <MedicationCard
                key={med.id}
                medication={med}
                onRecordDose={handleRecordDose}
              />
            ))
          )}
        </View>

        {/* Safety Disclaimer */}
        <View style={styles.disclaimerCard}>
          <Text style={styles.disclaimerTitle}>Clinical Safety Guidance</Text>
          <Text style={styles.disclaimerText}>
            Never alter your dosage without consulting Dr. Priya Sharma. If you experience persistent nausea, dizziness, or gastrointestinal discomfort, log a symptom event immediately.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B0F19',
  },
  scrollContent: {
    padding: 20,
    gap: 20,
    maxWidth: 600,
    alignSelf: 'center',
    width: '100%',
  },
  header: {
    marginBottom: 4,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#F8FAFC',
  },
  subtitle: {
    fontSize: 13,
    color: '#94A3B8',
    marginTop: 4,
  },
  errorCard: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.4)',
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  errorText: {
    color: '#EF4444',
    fontSize: 13,
    flex: 1,
  },
  retryBtn: {
    backgroundColor: '#EF4444',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  adherenceCard: {
    backgroundColor: '#131B2E',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: '#27375A',
  },
  adhHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  adhTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  adhSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 3,
    lineHeight: 16,
    maxWidth: 260,
  },
  adhScoreBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.4)',
  },
  adhScoreText: {
    fontSize: 20,
    fontWeight: '800',
    color: '#10B981',
  },
  adhStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginTop: 18,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
  },
  adhStat: {
    alignItems: 'center',
  },
  statVal: {
    fontSize: 18,
    fontWeight: '800',
    color: '#F8FAFC',
  },
  statLbl: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  adhDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#1E293B',
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F8FAFC',
    marginBottom: 4,
  },
  emptyCard: {
    backgroundColor: '#131B2E',
    padding: 32,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#27375A',
  },
  emptyIcon: {
    fontSize: 36,
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  emptySub: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 4,
    textAlign: 'center',
  },
  disclaimerCard: {
    backgroundColor: 'rgba(245, 158, 11, 0.08)',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.25)',
  },
  disclaimerTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#F59E0B',
    marginBottom: 4,
  },
  disclaimerText: {
    fontSize: 12,
    color: '#CBD5E1',
    lineHeight: 18,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  closeBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: 'rgba(16, 36, 62, 0.08)',
  },
  closeBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#10243E',
    fontFamily: 'Public Sans',
  },
});
