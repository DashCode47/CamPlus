import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AppState, AppStateStatus } from 'react-native';
import { RootStackParamList } from './types';
import { productAnalytics } from '../services/product-analytics';
import { remoteConfig } from '../services/remote-config';
import { registerNotificationTapHandler } from '../features/notifications/services/notification-tap';
import { registerDeepLinks, setDeepLinkSession } from '../services/deep-links';
import { touchLastActive } from '../services/activity';
import { AuthNavigator } from './AuthNavigator';
import { MainTabNavigator } from './MainTabNavigator';
import { OnboardingScreen } from '../features/onboarding/presentation/screens/OnboardingScreen';
import { SetupScreen } from '../features/onboarding/presentation/screens/SetupScreen';
import { useAuth } from '../contexts/AuthContext';
import { SplashScreen } from '../features/onboarding/presentation/screens/SplashScreen';
import { useOnboardingStore } from '../features/onboarding/presentation/store/onboarding.store';

const Stack = createNativeStackNavigator<RootStackParamList>();

export const navigationRef: any = React.createRef()

// Screen names for Mixpanel (screen_view event + cohorts by feature used).
const getActiveRouteName = (state: any): string | undefined => {
  if (!state) {return undefined;}
  const route = state.routes[state.index ?? 0];
  return route.state ? getActiveRouteName(route.state) : route.name;
};

productAnalytics.init();
remoteConfig.init();

export const RootNavigator = () => {
  const lastScreen = React.useRef<string | undefined>(undefined);
  const onNavigationStateChange = (state: any) => {
    const name = getActiveRouteName(state);
    if (name && name !== lastScreen.current) {
      lastScreen.current = name;
      productAnalytics.screen(name);
    }
  };

  const { isAuthenticated, loading: authLoading } = useAuth();
  const {
    isCompleted: onboardingCompleted,
    checkOnboardingStatus
  } = useOnboardingStore();

  // Tapping a class reminder or campus notification opens the right screen.
  useEffect(() => registerNotificationTapHandler(), []);

  // Shared links (plan, event, product). They wait for a signed-in session.
  useEffect(() => registerDeepLinks(), []);
  useEffect(() => {
    if (!authLoading) {setDeepLinkSession(isAuthenticated);}
  }, [isAuthenticated, authLoading]);

  // Last activity (for re-engagement pushes): on sign-in and every return to the app.
  useEffect(() => {
    if (!isAuthenticated) {return;}
    touchLastActive();
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') {touchLastActive();}
    });
    return () => sub.remove();
  }, [isAuthenticated]);

  useEffect(() => {
    // Check on mount
    checkOnboardingStatus();

    // Listen for app state changes (when app comes to foreground)
    const subscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        checkOnboardingStatus();
      }
    });

    return () => {
      subscription.remove();
    };
  }, [checkOnboardingStatus]);

  // Navigate when authentication state changes
  useEffect(() => {
    if (!authLoading && onboardingCompleted !== null && navigationRef.current) {
      // Small delay to ensure state is fully propagated
      const timeoutId = setTimeout(() => {
        if (!navigationRef.current) return;

        if (isAuthenticated) {
          // If authenticated, navigate to Main
          navigationRef.current.reset({
            index: 0,
            routes: [{ name: 'Main' }],
          });
        } else if (!onboardingCompleted) {
          // If onboarding not completed, navigate to Onboarding
          navigationRef.current.reset({
            index: 0,
            routes: [{ name: 'Onboarding' }],
          });
        } else {
          // If not authenticated, navigate to Auth
          navigationRef.current.reset({
            index: 0,
            routes: [{ name: 'Auth' }],
          });
        }
      }, 50);

      return () => clearTimeout(timeoutId);
    }
  }, [isAuthenticated, authLoading, onboardingCompleted]);

  if (authLoading || onboardingCompleted === null) {
    return <SplashScreen />;
  }

  // Determine initial route based on onboarding and auth status
  const getInitialRouteName = (): keyof RootStackParamList => {
    if (isAuthenticated) {
      return 'Main';
    }
    if (!onboardingCompleted) {
      return 'Onboarding';
    }
    return 'Auth';
  };

  return (
    <NavigationContainer
      ref={navigationRef}
      onReady={() => onNavigationStateChange(navigationRef.current?.getRootState())}
      onStateChange={onNavigationStateChange}>
      <Stack.Navigator
        screenOptions={{ headerShown: false }}
        initialRouteName={getInitialRouteName()}>
        <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        <Stack.Screen name="Auth" component={AuthNavigator} />
        <Stack.Screen name="Main" component={MainTabNavigator} />
        <Stack.Screen
          name="Setup"
          component={SetupScreen}
          options={{ presentation: 'fullScreenModal', gestureEnabled: false }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
};