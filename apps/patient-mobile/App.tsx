import React from 'react';
import {
  StyleSheet,
  View,
  StatusBar,
  Platform,
  ActivityIndicator,
  useWindowDimensions,
  Text,
  LogBox,
} from 'react-native';

LogBox.ignoreLogs([
  'SafeAreaView has been deprecated',
  '[expo-image-picker] `ImagePicker.MediaTypeOptions` have been deprecated',
]);
import {
  useFonts,
  Domine_400Regular,
  Domine_500Medium,
  Domine_600SemiBold,
  Domine_700Bold,
} from '@expo-google-fonts/domine';
import {
  HankenGrotesk_400Regular,
  HankenGrotesk_500Medium,
  HankenGrotesk_600SemiBold,
  HankenGrotesk_700Bold,
} from '@expo-google-fonts/hanken-grotesk';
import {
  PlayfairDisplay_400Regular,
  PlayfairDisplay_600SemiBold,
  PlayfairDisplay_700Bold,
} from '@expo-google-fonts/playfair-display';
import { AuthProvider } from './src/context/AuthContext';
import { NutritionProvider } from './src/context/NutritionContext';
import { RootNavigator } from './src/navigation/RootNavigator';
import { Colors } from './src/theme/colors';
import { BrandLogo } from './src/components/BrandLogo';
import { Icon } from './src/components/Icon';
import Constants from 'expo-constants';

// Inject Google Fonts link tag & Material Symbols for web preview
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  const fontId = 'google-fonts-rebuildup';
  if (!document.getElementById(fontId)) {
    const link = document.createElement('link');
    link.id = fontId;
    link.rel = 'stylesheet';
    link.href =
      'https://fonts.googleapis.com/css2?family=Domine:wght@400;500;600;700&family=Hanken+Grotesk:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,400..900;1,400..900&family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap';
    document.head.appendChild(link);

    const style = document.createElement('style');
    style.id = 'rebuildup-global-styles';
    style.textContent = `
      @keyframes pulseSlow {
        0%, 100% { opacity: 1; transform: scale(1); }
        50% { opacity: 0.4; transform: scale(0.96); }
      }
      @keyframes ping {
        75%, 100% { transform: scale(2); opacity: 0; }
      }
      .animate-ping {
        animation: ping 1.4s cubic-bezier(0, 0, 0.2, 1) infinite;
      }
      .animate-pulse {
        animation: pulseSlow 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
      }
    `;
    document.head.appendChild(style);
  }
}

export default function App() {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const isWebDesktop = Platform.OS === 'web' && windowWidth > 540;

  const [fontsLoaded] = useFonts({
    Domine_400Regular,
    Domine_500Medium,
    Domine_600SemiBold,
    Domine_700Bold,
    HankenGrotesk_400Regular,
    HankenGrotesk_500Medium,
    HankenGrotesk_600SemiBold,
    HankenGrotesk_700Bold,
    PlayfairDisplay_400Regular,
    PlayfairDisplay_600SemiBold,
    PlayfairDisplay_700Bold,
  });

  if (!fontsLoaded && Platform.OS !== 'web') {
    return (
      <View style={styles.loadingRoot}>
        <ActivityIndicator size="small" color={Colors.primary} />
      </View>
    );
  }

  // Safe area top padding for real phones (iOS notch, Android status bar, or mobile web)
  const phoneTopPadding =
    Platform.OS === 'android'
      ? (StatusBar.currentHeight || Constants.statusBarHeight || 44)
      : Platform.OS === 'ios'
      ? (Constants.statusBarHeight || 44)
      : !isWebDesktop
      ? 18
      : 0;

  const appContent = (
    <AuthProvider>
      <NutritionProvider>
        <View style={[styles.root, { paddingTop: phoneTopPadding }]}>
          <StatusBar
            barStyle="dark-content"
            backgroundColor="transparent"
            translucent={true}
          />
          <RootNavigator />
        </View>
      </NutritionProvider>
    </AuthProvider>
  );

  if (isWebDesktop) {
    return (
      <View style={styles.webContainer}>
        <View style={styles.webCard}>
          {appContent}
        </View>
      </View>
    );
  }

  return appContent;
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  loadingRoot: {
    flex: 1,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webContainer: {
    flex: 1,
    minHeight: '100vh' as any,
    backgroundColor: '#F3F4F1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  webCard: {
    width: '100%',
    maxWidth: 480,
    height: '100vh' as any,
    maxHeight: '100vh' as any,
    backgroundColor: Colors.surface,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: '#DCE3DB',
    shadowColor: '#27521E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 4,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
});
