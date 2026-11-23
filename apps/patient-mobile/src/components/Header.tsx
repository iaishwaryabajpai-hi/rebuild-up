import React from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { Colors } from '../theme/colors';
import { Fonts } from '../theme/fonts';
import { BrandLogo } from './BrandLogo';
import { Icon } from './Icon';

interface HeaderProps {
  subtitle?: string;
  onOpenSOS?: () => void;
  onOpenNotifications?: () => void;
  onOpenProfile?: () => void;
}

/**
 * Top App Bar matching Stitch Gen-2 specification.
 * Fixed at top with Phoenix Logo, Rebuild Up wordmark, current view subtitle,
 * animated SOS emergency escalation button, notifications, and profile avatar.
 */
export const Header: React.FC<HeaderProps> = ({
  subtitle = 'Today',
  onOpenSOS,
  onOpenNotifications,
  onOpenProfile,
}) => {
  return (
    <View style={styles.headerRoot}>
      <View style={styles.contentRow}>
        {/* Brand Logo & Screen Subtitle */}
        <View style={styles.brandContainer}>
          <BrandLogo size={28} />
          <View style={styles.titleColumn}>
            <Text style={styles.brandTitle}>Rebuild Up Clinical</Text>
            <Text style={styles.screenSubtitle}>{subtitle}</Text>
          </View>
        </View>

        {/* Action Controls */}
        <View style={styles.actionsContainer}>
          {/* Urgent Clinical SOS Emergency Escalation Button */}
          <TouchableOpacity
            style={styles.sosButton}
            onPress={onOpenSOS}
            activeOpacity={0.8}
            accessibilityLabel="Urgent Clinical Support / Emergency Consultation"
          >
            <View style={styles.pulsingDotWrapper}>
              <View style={styles.pulsingDotPing} />
              <View style={styles.pulsingDotCore} />
            </View>
            <Text style={styles.sosText}>SOS</Text>
          </TouchableOpacity>

          {/* Notifications */}
          <TouchableOpacity
            style={styles.iconButton}
            onPress={onOpenNotifications}
            activeOpacity={0.7}
            accessibilityLabel="Notifications"
          >
            <Icon name="notifications" size={21} color={Colors.onSurfaceVariant} />
          </TouchableOpacity>

          {/* Profile Avatar */}
          <TouchableOpacity
            style={styles.avatarButton}
            onPress={onOpenProfile}
            activeOpacity={0.8}
            accessibilityLabel="Profile"
          >
            <Icon name="person" size={17} color={Colors.onPrimary} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  headerRoot: {
    width: '100%',
    backgroundColor: '#FAF8F4',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(114, 121, 109, 0.16)',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    zIndex: 50,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flex: 1,
    minWidth: 0,
  },
  titleColumn: {
    flexDirection: 'column',
    justifyContent: 'center',
  },
  brandTitle: {
    fontFamily: Fonts.headlineBold,
    fontSize: 18,
    lineHeight: 20,
    color: Colors.primary,
    letterSpacing: -0.4,
  },
  screenSubtitle: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 10,
    lineHeight: 12,
    color: Colors.outline,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginTop: 1,
  },
  actionsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  sosButton: {
    height: 30,
    paddingHorizontal: 9,
    borderRadius: 15,
    backgroundColor: Colors.errorContainer,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: 'rgba(186, 26, 26, 0.2)',
    shadowColor: Colors.error,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 2,
  },
  pulsingDotWrapper: {
    position: 'relative',
    width: 8,
    height: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulsingDotPing: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.error,
    opacity: 0.45,
  },
  pulsingDotCore: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.error,
  },
  sosText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    fontWeight: '700',
    color: Colors.error,
    letterSpacing: 0.7,
  },
  iconButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
