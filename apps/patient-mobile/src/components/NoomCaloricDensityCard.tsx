import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
} from 'react-native';
import { Colors } from '../theme/colors';
import { Fonts } from '../theme/fonts';
import { Icon } from './Icon';

interface NoomCaloricDensityCardProps {
  totalCalories: number;
  greenCalories?: number;
  yellowCalories?: number;
  orangeCalories?: number;
}

export const NoomCaloricDensityCard: React.FC<NoomCaloricDensityCardProps> = ({
  totalCalories = 1420,
  greenCalories = 640,
  yellowCalories = 520,
  orangeCalories = 260,
}) => {
  const [expanded, setExpanded] = useState(false);

  const safeTotal = Math.max(1, greenCalories + yellowCalories + orangeCalories);
  const greenPct = Math.round((greenCalories / safeTotal) * 100);
  const yellowPct = Math.round((yellowCalories / safeTotal) * 100);
  const orangePct = Math.max(0, 100 - greenPct - yellowPct);

  // GLP-1 Tolerability Index: High orange (>25%) delays gastric emptying too much
  const isHighOrange = orangePct > 25;
  const tolerabilityStatus = isHighOrange
    ? 'Watch Heavy Fats (May induce nausea)'
    : 'GLP-1 Motility Optimal (Gentle on stomach)';
  const tolerabilityColor = isHighOrange ? '#EA580C' : '#15803D';

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.headerRow}>
        <View style={styles.titleGroup}>
          <View style={styles.noomBadgeCircle}>
            <Icon name="pie_chart" size={18} color="#16A34A" filled />
          </View>
          <View>
            <Text style={styles.headerTitle}>Noom-Engineered Caloric Density</Text>
            <Text style={styles.headerSub}>
              Volumetric Food Quality & GLP-1 Gut Tolerability
            </Text>
          </View>
        </View>
        <View style={styles.protocolBadge}>
          <Text style={styles.protocolBadgeText}>Noom Med Core</Text>
        </View>
      </View>

      {/* Tri-Color Stacked Bar */}
      <View style={styles.stackedBarContainer}>
        <View style={[styles.barSegment, { width: `${greenPct}%`, backgroundColor: '#22C55E' }]} />
        <View style={[styles.barSegment, { width: `${yellowPct}%`, backgroundColor: '#EAB308' }]} />
        <View style={[styles.barSegment, { width: `${orangePct}%`, backgroundColor: '#F97316' }]} />
      </View>

      {/* Target vs Actual Legend */}
      <View style={styles.legendRow}>
        {/* Green */}
        <View style={styles.legendItem}>
          <View style={[styles.colorDot, { backgroundColor: '#22C55E' }]} />
          <View>
            <Text style={styles.legendCategory}>Green (Fill Up)</Text>
            <Text style={styles.legendValues}>
              {greenPct}% <Text style={styles.targetSub}>/ &gt;45% goal</Text>
            </Text>
          </View>
        </View>

        {/* Yellow */}
        <View style={styles.legendItem}>
          <View style={[styles.colorDot, { backgroundColor: '#EAB308' }]} />
          <View>
            <Text style={styles.legendCategory}>Yellow (Portion)</Text>
            <Text style={styles.legendValues}>
              {yellowPct}% <Text style={styles.targetSub}>/ ~35% goal</Text>
            </Text>
          </View>
        </View>

        {/* Orange */}
        <View style={styles.legendItem}>
          <View style={[styles.colorDot, { backgroundColor: '#F97316' }]} />
          <View>
            <Text style={styles.legendCategory}>Orange (Limit)</Text>
            <Text style={styles.legendValues}>
              {orangePct}% <Text style={styles.targetSub}>/ &lt;20% limit</Text>
            </Text>
          </View>
        </View>
      </View>

      {/* GLP-1 Tolerability Status Banner */}
      <View style={[styles.statusBanner, { borderColor: tolerabilityColor + '40', backgroundColor: tolerabilityColor + '10' }]}>
        <Icon name={isHighOrange ? 'warning' : 'verified'} size={16} color={tolerabilityColor} />
        <Text style={[styles.statusBannerText, { color: tolerabilityColor }]}>
          {tolerabilityStatus}
        </Text>
      </View>

      {/* Toggle Details Button */}
      <TouchableOpacity
        style={styles.expandToggleBtn}
        onPress={() => setExpanded(!expanded)}
        activeOpacity={0.7}
      >
        <Text style={styles.expandToggleText}>
          {expanded ? 'Hide Food Class Breakdown ▲' : 'View Indian Food Classifications ▼'}
        </Text>
      </TouchableOpacity>

      {/* Expanded Classifications Detail */}
      {expanded && (
        <View style={styles.expandedContent}>
          {/* Green Card */}
          <View style={[styles.colorTierCard, { borderColor: '#86EFAC', backgroundColor: '#F0FDF4' }]}>
            <View style={styles.tierHeader}>
              <View style={[styles.tierDot, { backgroundColor: '#22C55E' }]} />
              <Text style={[styles.tierTitle, { color: '#15803D' }]}>
                Green Tier (Low Density: &lt;1.0 kcal/g)
              </Text>
            </View>
            <Text style={styles.tierFoods}>
              Palak sabzi, cucumber & tomato salad, watermelon, boiled chana, vegetable dal, unsweetened buttermilk (chaas).
            </Text>
            <Text style={styles.tierBenefit}>
              ✓ High water & fiber keeps GLP-1 gastric transit comfortable without bloating.
            </Text>
          </View>

          {/* Yellow Card */}
          <View style={[styles.colorTierCard, { borderColor: '#FDE047', backgroundColor: '#FEFCE8' }]}>
            <View style={styles.tierHeader}>
              <View style={[styles.tierDot, { backgroundColor: '#EAB308' }]} />
              <Text style={[styles.tierTitle, { color: '#854D0E' }]}>
                Yellow Tier (Medium Density: 1.0–2.4 kcal/g)
              </Text>
            </View>
            <Text style={styles.tierFoods}>
              Tofu, paneer, skinless chicken breast, moong dal, whole wheat roti, boiled eggs, quinoa, low-fat curd.
            </Text>
            <Text style={styles.tierBenefit}>
              ✓ Lean protein preserves your skeletal muscle while fat melts off.
            </Text>
          </View>

          {/* Orange Card */}
          <View style={[styles.colorTierCard, { borderColor: '#FDBA74', backgroundColor: '#FFF7ED' }]}>
            <View style={styles.tierHeader}>
              <View style={[styles.tierDot, { backgroundColor: '#F97316' }]} />
              <Text style={[styles.tierTitle, { color: '#9A3412' }]}>
                Orange Tier (High Density: &gt;2.4 kcal/g)
              </Text>
            </View>
            <Text style={styles.tierFoods}>
              Desi ghee, mustard/olive oils, almonds, walnuts, fried samosas, mithai, cheese cubes.
            </Text>
            <Text style={styles.tierBenefit}>
              ⚠️ High fats delay stomach emptying an extra 2–3 hours, triggering acid reflux on GLP-1s.
            </Text>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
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
  noomBadgeCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#DCFCE7',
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
  protocolBadge: {
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  protocolBadgeText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: '#15803D',
  },
  stackedBarContainer: {
    height: 14,
    borderRadius: 7,
    backgroundColor: '#E2E8F0',
    flexDirection: 'row',
    overflow: 'hidden',
    marginTop: 4,
  },
  barSegment: {
    height: '100%',
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingTop: 4,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    flex: 1,
  },
  colorDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 2,
  },
  legendCategory: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    color: '#1E293B',
  },
  legendValues: {
    fontFamily: Fonts.headlineBold,
    fontSize: 12,
    color: '#0F172A',
    marginTop: 1,
  },
  targetSub: {
    fontFamily: Fonts.body,
    fontSize: 10,
    color: '#94A3B8',
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  statusBannerText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11.5,
  },
  expandToggleBtn: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  expandToggleText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    color: '#0E7C7B',
  },
  expandedContent: {
    gap: 8,
    paddingTop: 4,
  },
  colorTierCard: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
    gap: 4,
  },
  tierHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tierDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  tierTitle: {
    fontFamily: Fonts.headlineBold,
    fontSize: 12,
  },
  tierFoods: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: '#334155',
    lineHeight: 15,
  },
  tierBenefit: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 10.5,
    color: '#64748B',
    lineHeight: 14,
  },
});
