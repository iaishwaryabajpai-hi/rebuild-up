import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { Colors } from '../theme/colors';
import { Fonts } from '../theme/fonts';
import { Icon } from './Icon';

export type InjectionSite =
  | 'ABDOMEN_LEFT'
  | 'ABDOMEN_RIGHT'
  | 'THIGH_LEFT'
  | 'THIGH_RIGHT'
  | 'ARM_LEFT'
  | 'ARM_RIGHT';

interface SiteInfo {
  id: InjectionSite;
  name: string;
  zone: 'Abdomen' | 'Thigh' | 'Upper Arm';
  side: 'Left' | 'Right';
  description: string;
  absorptionRate: string;
}

export const INJECTION_SITES: SiteInfo[] = [
  {
    id: 'ABDOMEN_LEFT',
    name: 'Abdomen (Left)',
    zone: 'Abdomen',
    side: 'Left',
    description: '2 inches left of navel. Fastest GLP-1 absorption rate.',
    absorptionRate: 'Fast (98%)',
  },
  {
    id: 'ABDOMEN_RIGHT',
    name: 'Abdomen (Right)',
    zone: 'Abdomen',
    side: 'Right',
    description: '2 inches right of navel. Prevents localized bruising.',
    absorptionRate: 'Fast (98%)',
  },
  {
    id: 'THIGH_RIGHT',
    name: 'Right Thigh',
    zone: 'Thigh',
    side: 'Right',
    description: 'Front outer middle third of thigh. Reduced nausea profile.',
    absorptionRate: 'Steady (92%)',
  },
  {
    id: 'THIGH_LEFT',
    name: 'Left Thigh',
    zone: 'Thigh',
    side: 'Left',
    description: 'Front outer middle third of thigh. Recommended for titration step-up.',
    absorptionRate: 'Steady (92%)',
  },
  {
    id: 'ARM_RIGHT',
    name: 'Upper Arm (Right)',
    zone: 'Upper Arm',
    side: 'Right',
    description: 'Fleshy posterior triceps zone. Nurse or partner administration.',
    absorptionRate: 'Moderate (89%)',
  },
  {
    id: 'ARM_LEFT',
    name: 'Upper Arm (Left)',
    zone: 'Upper Arm',
    side: 'Left',
    description: 'Fleshy posterior triceps zone. Alternative rotational target.',
    absorptionRate: 'Moderate (89%)',
  },
];

interface InjectionSiteRotationMapProps {
  onSelectSite?: (site: InjectionSite) => void;
  lastUsedSite?: InjectionSite;
  recommendedSite?: InjectionSite;
}

export const InjectionSiteRotationMap: React.FC<InjectionSiteRotationMapProps> = ({
  onSelectSite,
  lastUsedSite = 'ABDOMEN_LEFT',
  recommendedSite = 'THIGH_RIGHT',
}) => {
  const [selectedSite, setSelectedSite] = useState<InjectionSite>(recommendedSite);

  const handleSelect = (siteId: InjectionSite) => {
    setSelectedSite(siteId);
    if (onSelectSite) {
      onSelectSite(siteId);
    }
  };

  const selectedInfo = INJECTION_SITES.find((s) => s.id === selectedSite);

  return (
    <View style={styles.container}>
      {/* Ro-Inspired Clinical Header */}
      <View style={styles.headerRow}>
        <View style={styles.titleGroup}>
          <View style={styles.badgeIconCircle}>
            <Icon name="healing" size={18} color="#0E7C7B" filled />
          </View>
          <View>
            <Text style={styles.headerTitle}>Ro-Engineered Site Rotation</Text>
            <Text style={styles.headerSubtitle}>
              Subcutaneous Lipohypertrophy Prevention Map
            </Text>
          </View>
        </View>
        <View style={styles.protocolBadge}>
          <Text style={styles.protocolBadgeText}>Ro Care Protocol</Text>
        </View>
      </View>

      {/* Clinical Guidance Alert */}
      <View style={styles.guidanceBanner}>
        <Icon name="info" size={16} color="#0284C7" />
        <Text style={styles.guidanceText}>
          Rotating injection sites every 7 days prevents adipose scarring and ensures 98%+ uniform peptide bioavailability.
        </Text>
      </View>

      {/* Anatomical Quadrant Grid */}
      <View style={styles.gridContainer}>
        {INJECTION_SITES.map((site) => {
          const isSelected = selectedSite === site.id;
          const isLastUsed = lastUsedSite === site.id;
          const isRecommended = recommendedSite === site.id;

          return (
            <TouchableOpacity
              key={site.id}
              style={[
                styles.siteCard,
                isSelected && styles.siteCardSelected,
                isRecommended && !isSelected && styles.siteCardRecommended,
              ]}
              onPress={() => handleSelect(site.id)}
              activeOpacity={0.8}
            >
              <View style={styles.cardHeader}>
                <View style={styles.zoneTag}>
                  <Text style={styles.zoneTagText}>{site.zone}</Text>
                </View>
                {isRecommended && (
                  <View style={styles.recommendedPill}>
                    <Text style={styles.recommendedPillText}>Next Best</Text>
                  </View>
                )}
                {isLastUsed && (
                  <View style={styles.lastUsedPill}>
                    <Text style={styles.lastUsedPillText}>Last Used</Text>
                  </View>
                )}
              </View>

              <Text style={[styles.siteName, isSelected && styles.siteNameSelected]}>
                {site.name}
              </Text>

              <View style={styles.cardFooter}>
                <Text style={styles.rateLabel}>Absorption:</Text>
                <Text style={styles.rateValue}>{site.absorptionRate}</Text>
              </View>

              {isSelected && (
                <View style={styles.selectedCheck}>
                  <Icon name="check_circle" size={16} color="#0E7C7B" filled />
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Detail Inspector Card */}
      {selectedInfo && (
        <View style={styles.detailCard}>
          <View style={styles.detailHeader}>
            <Icon name="my_location" size={16} color="#0E7C7B" />
            <Text style={styles.detailTitle}>Selected Target: {selectedInfo.name}</Text>
          </View>
          <Text style={styles.detailDesc}>{selectedInfo.description}</Text>
          <View style={styles.detailMetaRow}>
            <View style={styles.metaCol}>
              <Text style={styles.metaLabel}>Needle Angle</Text>
              <Text style={styles.metaVal}>90° (4mm Sub-Q)</Text>
            </View>
            <View style={styles.metaDivider} />
            <View style={styles.metaCol}>
              <Text style={styles.metaLabel}>Skin Pinch</Text>
              <Text style={styles.metaVal}>Gently fold 1-inch</Text>
            </View>
            <View style={styles.metaDivider} />
            <View style={styles.metaCol}>
              <Text style={styles.metaLabel}>Dwell Hold</Text>
              <Text style={styles.metaVal}>Hold 6s post-click</Text>
            </View>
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
    marginVertical: 8,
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
  badgeIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#E6F4F1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: Fonts.headlineBold,
    fontSize: 15,
    color: '#0F172A',
  },
  headerSubtitle: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: '#64748B',
  },
  protocolBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  protocolBadgeText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: '#475569',
  },
  guidanceBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#F0F9FF',
    borderWidth: 1,
    borderColor: '#BAE6FD',
    borderRadius: 10,
    padding: 10,
  },
  guidanceText: {
    flex: 1,
    fontFamily: Fonts.body,
    fontSize: 11.5,
    color: '#0369A1',
    lineHeight: 16,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  siteCard: {
    width: '48.5%',
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 10,
    gap: 6,
    position: 'relative',
  },
  siteCardSelected: {
    backgroundColor: '#E6F4F1',
    borderColor: '#0E7C7B',
  },
  siteCardRecommended: {
    borderColor: '#38BDF8',
    backgroundColor: '#F0F9FF',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  zoneTag: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  zoneTagText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 9.5,
    color: '#475569',
  },
  recommendedPill: {
    backgroundColor: '#0284C7',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  recommendedPillText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 9,
    color: '#FFFFFF',
  },
  lastUsedPill: {
    backgroundColor: '#94A3B8',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  lastUsedPillText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 9,
    color: '#FFFFFF',
  },
  siteName: {
    fontFamily: Fonts.headlineBold,
    fontSize: 13,
    color: '#1E293B',
  },
  siteNameSelected: {
    color: '#0E7C7B',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E2E8F0',
  },
  rateLabel: {
    fontFamily: Fonts.body,
    fontSize: 10,
    color: '#94A3B8',
  },
  rateValue: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: '#0E7C7B',
  },
  selectedCheck: {
    position: 'absolute',
    top: 6,
    right: 6,
  },
  detailCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    gap: 8,
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailTitle: {
    fontFamily: Fonts.headlineBold,
    fontSize: 13,
    color: '#0F172A',
  },
  detailDesc: {
    fontFamily: Fonts.body,
    fontSize: 11.5,
    color: '#475569',
    lineHeight: 16,
  },
  detailMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  metaCol: {
    alignItems: 'center',
    gap: 2,
  },
  metaLabel: {
    fontFamily: Fonts.body,
    fontSize: 9.5,
    color: '#94A3B8',
  },
  metaVal: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    color: '#0F172A',
  },
  metaDivider: {
    width: 1,
    height: 20,
    backgroundColor: '#E2E8F0',
  },
});
