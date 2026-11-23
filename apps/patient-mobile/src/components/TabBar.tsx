import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Platform } from 'react-native';
import { Colors } from '../theme/colors';
import { Fonts } from '../theme/fonts';
import { Icon } from './Icon';

export type TabKey = 'today' | 'food' | 'move' | 'care' | 'profile' | 'health' | 'chat';

interface TabBarProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  tasksPendingCount?: number;
}

interface TabItemConfig {
  key: TabKey;
  label: string;
  iconName: string;
}

const TABS: TabItemConfig[] = [
  { key: 'today',   label: 'Today',   iconName: 'dashboard' },
  { key: 'care',    label: 'Visits',  iconName: 'medical_services' },
  { key: 'chat',    label: 'Chat',    iconName: 'chat' },
  { key: 'food',    label: 'Food',    iconName: 'restaurant' },
  { key: 'move',    label: 'Move',    iconName: 'fitness_center' },
];

export const TabBar: React.FC<TabBarProps> = ({
  activeTab,
  onSelectTab,
  tasksPendingCount = 0,
}) => {
  return (
    <View style={styles.dockWrapper}>
      <View style={styles.navBar}>
        {TABS.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tabBtn, isActive && styles.tabBtnActive]}
              onPress={() => onSelectTab(tab.key)}
              activeOpacity={0.7}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
            >
              <View style={styles.iconWrapper}>
                <Icon
                  name={tab.iconName}
                  size={21}
                  color={isActive ? Colors.primary : Colors.onSurfaceVariant}
                  filled={isActive}
                />
                {tab.key === 'today' && tasksPendingCount > 0 && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{tasksPendingCount}</Text>
                  </View>
                )}
              </View>
              <Text
                style={[
                  styles.tabLabel,
                  isActive && styles.tabLabelActive,
                ]}
                numberOfLines={1}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  dockWrapper: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(249, 249, 246, 0.96)',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(114, 121, 109, 0.2)',
    paddingBottom: Platform.OS === 'ios' ? 14 : 6,
    paddingTop: 4,
    zIndex: 50,
  },
  navBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    height: 54,
    paddingHorizontal: 8,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    gap: 2,
  },
  tabBtnActive: {
    // subtle active indicator
  },
  iconWrapper: {
    position: 'relative',
    width: 26,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 11,
    lineHeight: 14,
    color: Colors.onSurfaceVariant,
    letterSpacing: 0.2,
  },
  tabLabelActive: {
    fontFamily: Fonts.bodyBold,
    color: Colors.primary,
    fontWeight: '700',
  },
  badge: {
    position: 'absolute',
    top: -3,
    right: -7,
    backgroundColor: Colors.error,
    borderRadius: 7,
    minWidth: 14,
    height: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 8.5,
    fontWeight: '800',
  },
});
