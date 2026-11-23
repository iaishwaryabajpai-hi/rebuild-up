import React, { useState } from 'react';
import { StyleSheet, View, ActivityIndicator, Text, Modal } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { LoginScreen } from '../screens/LoginScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import AuthScreen from '../features/auth/AuthScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { NutritionScreen } from '../screens/NutritionScreen';
import { MoveScreen } from '../screens/MoveScreen';
import { VitalsScreen } from '../screens/VitalsScreen';
import { CareScreen } from '../screens/CareScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { SOSScreen } from '../screens/SOSScreen';
import { InjectionBookingScreen } from '../screens/InjectionBookingScreen';
import { CarePlanScreen } from '../screens/CarePlanScreen';
import { PreVisitModal } from '../screens/PreVisitModal';
import { MedicationsScreen } from '../screens/MedicationsScreen';
import { OnboardingPCOSScreen } from '../screens/OnboardingPCOSScreen';
import { OnboardingJourneyModal } from '../components/OnboardingJourneyModal';
import { ChatScreen } from '../screens/ChatScreen';
import { ColdChainLiveTracker } from '../components/ColdChainLiveTracker';
import { Header } from '../components/Header';
import { TabBar, TabKey } from '../components/TabBar';
import { Colors } from '../theme/colors';
import { api } from '../api/client';

export const RootNavigator: React.FC = () => {
  const { isAuthenticated, isLoading, user } = useAuth();
  const [authScreen, setAuthScreen] = useState<'otp' | 'login' | 'register'>('otp');
  const [activeTab, setActiveTab] = useState<TabKey>('today');
  const [isPreVisitOpen, setIsPreVisitOpen] = useState<boolean>(false);
  const [isCarePlanOpen, setIsCarePlanOpen] = useState<boolean>(false);
  const [isInjectionBookingOpen, setIsInjectionBookingOpen] = useState<boolean>(false);
  const [isColdChainTrackerOpen, setIsColdChainTrackerOpen] = useState<boolean>(false);
  const [isMedicationsOpen, setIsMedicationsOpen] = useState<boolean>(false);
  const [isSOSOpen, setIsSOSOpen] = useState<boolean>(false);
  const [isOnboardingPCOSOpen, setIsOnboardingPCOSOpen] = useState<boolean>(false);
  const [isOnboardingJourneyOpen, setIsOnboardingJourneyOpen] = useState<boolean>(false);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading…</Text>
      </View>
    );
  }

  // If not logged in: Show Auth Flow
  if (!isAuthenticated) {
    if (authScreen === 'register') {
      return <RegisterScreen onNavigateToLogin={() => setAuthScreen('login')} />;
    }
    if (authScreen === 'otp') {
      return (
        <AuthScreen
          onSwitchToPassword={() => setAuthScreen('login')}
          onSuccess={() => {}}
        />
      );
    }
    return (
      <LoginScreen
        onNavigateToRegister={() => setAuthScreen('register')}
        onNavigateToOtp={() => setAuthScreen('otp')}
      />
    );
  }

  // SOS Emergency Screen (Full screen stack, no bottom nav)
  if (isSOSOpen) {
    return <SOSScreen onClose={() => setIsSOSOpen(false)} />;
  }

  // Medications Regimen Screen (Full screen stack)
  if (isMedicationsOpen) {
    return <MedicationsScreen onClose={() => setIsMedicationsOpen(false)} />;
  }

  // Care Plan Protocol Screen (Full screen modal)
  if (isCarePlanOpen) {
    return <CarePlanScreen onClose={() => setIsCarePlanOpen(false)} />;
  }

  // Injection Booking Screen (Full screen stack)
  if (isInjectionBookingOpen) {
    return (
      <InjectionBookingScreen
        onClose={() => setIsInjectionBookingOpen(false)}
        onBookingConfirmed={() => setIsInjectionBookingOpen(false)}
      />
    );
  }

  // PCOS Onboarding Screen
  if (isOnboardingPCOSOpen) {
    return (
      <OnboardingPCOSScreen
        onContinue={async (cohort) => {
          try {
            await api.updateMyProfile({ dietType: cohort === 'PCOS' ? 'PCOS_INSULIN_RESISTANT' : 'METABOLIC_RESET' });
          } catch {}
          setIsOnboardingPCOSOpen(false);
        }}
        onBack={() => setIsOnboardingPCOSOpen(false)}
      />
    );
  }

  // Active Subtitle for Header
  const getSubtitle = () => {
    switch (activeTab) {
      case 'today':
        return 'Today';
      case 'care':
        return 'Visits & Injections';
      case 'chat':
        return 'Care Team Chat';
      case 'food':
        return 'Food & Nutrition';
      case 'move':
        return 'Move & Kinetics';
      case 'profile':
        return 'Profile';
      case 'health':
        return 'Health Vitals';
      default:
        return 'Today';
    }
  };

  // If authenticated: Show Main Tab Navigator
  const renderScreen = () => {
    switch (activeTab) {
      case 'today':
        return (
          <HomeScreen
            onOpenPreVisit={() => setIsPreVisitOpen(true)}
            onOpenCarePlan={() => setIsCarePlanOpen(true)}
            onOpenMedications={() => setIsMedicationsOpen(true)}
            onOpenInjectionBooking={() => setIsInjectionBookingOpen(true)}
            onOpenPCOS={() => setIsOnboardingPCOSOpen(true)}
            onOpenOnboarding={() => setIsOnboardingJourneyOpen(true)}
            onNavigateToTab={(tab) => setActiveTab(tab)}
          />
        );
      case 'care':
        return (
          <CareScreen
            onOpenPreVisit={() => setIsPreVisitOpen(true)}
            onOpenCarePlan={() => setIsCarePlanOpen(true)}
            onOpenInjectionBooking={() => setIsInjectionBookingOpen(true)}
            onOpenSOS={() => setIsSOSOpen(true)}
            onOpenPCOS={() => setIsOnboardingPCOSOpen(true)}
            onOpenOnboarding={() => setIsOnboardingJourneyOpen(true)}
          />
        );
      case 'chat':
        return (
          <ChatScreen
            onOpenInjectionBooking={() => setIsInjectionBookingOpen(true)}
            onOpenColdChainTracker={() => setIsColdChainTrackerOpen(true)}
          />
        );
      case 'food':
        return <NutritionScreen onOpenOnboarding={() => setIsOnboardingJourneyOpen(true)} />;
      case 'move':
        return <MoveScreen onOpenOnboarding={() => setIsOnboardingJourneyOpen(true)} />;
      case 'health':
        return <VitalsScreen />;
      case 'profile':
        return <ProfileScreen />;
      default:
        return (
          <HomeScreen
            onOpenPreVisit={() => setIsPreVisitOpen(true)}
            onOpenCarePlan={() => setIsCarePlanOpen(true)}
            onOpenMedications={() => setIsMedicationsOpen(true)}
            onOpenInjectionBooking={() => setIsInjectionBookingOpen(true)}
            onOpenPCOS={() => setIsOnboardingPCOSOpen(true)}
            onOpenOnboarding={() => setIsOnboardingJourneyOpen(true)}
            onNavigateToTab={(tab) => setActiveTab(tab)}
          />
        );
    }
  };

  return (
    <View style={styles.appContainer}>
      {/* Top Persistent App Bar */}
      <Header
        subtitle={getSubtitle()}
        onOpenSOS={() => setIsSOSOpen(true)}
        onOpenProfile={() => setActiveTab('profile')}
      />

      {/* Main Screen Body */}
      <View style={styles.screenContainer}>{renderScreen()}</View>

      {/* Pre-Visit 10-Domain Clinical Intake Modal */}
      <PreVisitModal
        visible={isPreVisitOpen}
        onClose={() => setIsPreVisitOpen(false)}
      />

      {/* Complete Onboarding Journey Modal: Intake -> Nearest Care Team -> Choose Plan & Pay -> Doctor Consult Approval Gate */}
      <OnboardingJourneyModal
        visible={isOnboardingJourneyOpen}
        onClose={() => setIsOnboardingJourneyOpen(false)}
        onCompleted={() => setIsOnboardingJourneyOpen(false)}
      />

      {/* Doorstep Nurse Cold Chain Live Route Tracker */}
      {isColdChainTrackerOpen && (
        <Modal
          visible={isColdChainTrackerOpen}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => setIsColdChainTrackerOpen(false)}
        >
          <ColdChainLiveTracker
            onClose={() => setIsColdChainTrackerOpen(false)}
          />
        </Modal>
      )}

      {/* Bottom Navigation Dock */}
      <TabBar activeTab={activeTab} onSelectTab={setActiveTab} />
    </View>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    color: Colors.onSurfaceVariant,
    fontSize: 14,
  },
  appContainer: {
    flex: 1,
    backgroundColor: Colors.surface,
    width: '100%',
    height: '100%',
  },
  screenContainer: {
    flex: 1,
  },
});
