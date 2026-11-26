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
import { TodayViewData, CarePlanVersion } from '../types';

interface CarePlanScreenProps {
  onClose?: () => void;
}

export const CarePlanScreen: React.FC<CarePlanScreenProps> = ({ onClose }) => {
  const [data, setData] = useState<TodayViewData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchCarePlan = useCallback(async (showRefreshing = false) => {
    if (showRefreshing) setIsRefreshing(true);
    else setIsLoading(true);
    setError(null);

    try {
      const res = await api.getTodayView();
      setData(res);
    } catch (err: any) {
      setError(err?.message || 'Failed to load care plan');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchCarePlan();
  }, [fetchCarePlan]);

  const version: CarePlanVersion | null | undefined = data?.activeCarePlan?.currentVersion;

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
            onRefresh={() => fetchCarePlan(true)}
            tintColor="#06B6D4"
          />
        }
      >
        <View style={styles.header}>
          <Text style={styles.title}>Clinical Protocol</Text>
          <Text style={styles.subtitle}>
            Prescribed Metabolic Restoration Care Plan & Target Trajectories
          </Text>
        </View>

        {error && (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>⚠️ {error}</Text>
            <TouchableOpacity onPress={() => fetchCarePlan()} style={styles.retryBtn}>
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Plan Status Banner */}
        <View style={styles.planCard}>
          <View style={styles.planCardHeader}>
            <View style={[styles.activePill, !data?.activeCarePlan && { backgroundColor: 'rgba(245, 158, 11, 0.15)' }]}>
              <Text style={[styles.activePillText, !data?.activeCarePlan && { color: '#F59E0B' }]}>
                {data?.activeCarePlan ? '● ACTIVE PROTOCOL' : '● PROTOCOL PENDING'}
              </Text>
            </View>
            <Text style={styles.versionText}>
              {data?.activeCarePlan ? `Version ${version?.versionNumber || '1.0'}` : 'Pending'}
            </Text>
          </View>

          <Text style={styles.planName}>
            {data?.activeCarePlan ? (version?.constraints.find(c => c.type === 'Program')?.description || 'Comprehensive Metabolic Care Plan') : 'Awaiting Care Plan Formulation'}
          </Text>
          <Text style={styles.planSub}>
            Supervised by Dr. Priya Sharma, MD (Apex Metabolic Care)
          </Text>

          <View style={styles.planDatesRow}>
            <View style={styles.dateBlock}>
              <Text style={styles.dateLabel}>NEXT CLINICAL REVIEW</Text>
              <Text style={styles.dateValue}>
                {version?.nextVisitAt
                  ? new Date(version.nextVisitAt).toLocaleDateString()
                  : data?.activeCarePlan ? 'In 2 weeks' : 'Pending Intake'}
              </Text>
            </View>
            <View style={styles.dateBlock}>
              <Text style={styles.dateLabel}>STATUS</Text>
              <Text style={[styles.dateValue, { color: data?.activeCarePlan ? '#10B981' : '#F59E0B' }]}>
                {data?.activeCarePlan ? (version?.status || 'ACTIVE') : 'PENDING'}
              </Text>
            </View>
          </View>
        </View>

        {/* Biomarker Goals */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Biomarker & Clinical Goals</Text>
          {version?.goals && version.goals.length > 0 ? (
            version.goals.map((g) => (
              <View key={g.id} style={styles.goalCard}>
                <View style={styles.goalHeader}>
                  <Text style={styles.goalMetric}>{g.metric}</Text>
                  <View style={styles.freqBadge}>
                    <Text style={styles.freqText}>{g.frequency}</Text>
                  </View>
                </View>
                <View style={styles.targetRow}>
                  <Text style={styles.targetLabel}>Target:</Text>
                  <Text style={styles.targetVal}>
                    {g.targetValue} {g.targetUnit}
                  </Text>
                </View>
                <Text style={styles.sourceText}>Origin: {g.source}</Text>
              </View>
            ))
          ) : (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                {data?.activeCarePlan
                  ? 'No specific biomarker goals recorded in this version.'
                  : 'Your clinical team is currently formulating your personalized metabolic biomarker targets.'}
              </Text>
            </View>
          )}
        </View>

        {/* Dietary & Lifestyle Constraints */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your prescribed care plan</Text>
          {version?.constraints && version.constraints.length > 0 ? (
            version.constraints.map((c) => (
              <View key={c.id} style={styles.constraintCard}>
                <View style={styles.constraintTypeRow}>
                  <View style={styles.constraintBadge}>
                    <Text style={styles.constraintBadgeText}>
                      {c.type.toUpperCase()}
                    </Text>
                  </View>
                  <Text style={styles.constraintSource}>By {c.source}</Text>
                </View>
                <Text style={styles.constraintDesc}>{c.description}</Text>
              </View>
            ))
          ) : (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                {data?.activeCarePlan
                  ? 'No special dietary constraints specified.'
                  : 'Dietary and lifestyle directives will appear once finalized by your physician and dietitian.'}
              </Text>
            </View>
          )}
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
  planCard: {
    backgroundColor: '#131B2E',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#27375A',
  },
  planCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  activePill: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.4)',
  },
  activePillText: {
    color: '#10B981',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  versionText: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '600',
  },
  planName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#F8FAFC',
  },
  planSub: {
    fontSize: 13,
    color: '#94A3B8',
    marginTop: 4,
    lineHeight: 18,
  },
  planDatesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 18,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
  },
  dateBlock: {
    gap: 4,
  },
  dateLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.5,
  },
  dateValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  goalCard: {
    backgroundColor: '#131B2E',
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#27375A',
  },
  goalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  goalMetric: {
    fontSize: 15,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  freqBadge: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  freqText: {
    fontSize: 11,
    color: '#06B6D4',
    fontWeight: '700',
  },
  targetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  targetLabel: {
    fontSize: 13,
    color: '#94A3B8',
  },
  targetVal: {
    fontSize: 16,
    fontWeight: '800',
    color: '#10B981',
  },
  sourceText: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 6,
  },
  constraintCard: {
    backgroundColor: '#131B2E',
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#27375A',
  },
  constraintTypeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  constraintBadge: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  constraintBadgeText: {
    color: '#F59E0B',
    fontSize: 10,
    fontWeight: '800',
  },
  constraintSource: {
    fontSize: 11,
    color: '#64748B',
  },
  constraintDesc: {
    fontSize: 13,
    color: '#E2E8F0',
    lineHeight: 19,
  },
  emptyCard: {
    backgroundColor: '#131B2E',
    padding: 20,
    borderRadius: 14,
    alignItems: 'center',
  },
  emptyText: {
    color: '#64748B',
    fontSize: 13,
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
