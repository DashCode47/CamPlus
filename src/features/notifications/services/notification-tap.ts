import notifee, { EventType } from '@notifee/react-native';
import { navigationRef } from '../../../navigation/RootNavigator';
import { productAnalytics } from '../../../services/product-analytics';
import { DigestKind, NotificationRoute } from '../domain/notification-prefs';
import { handleIncomingUrl } from '../../../services/deep-links';

/** Opens the right screen when a CamPlus notification is tapped. */
const openRoute = (route?: NotificationRoute) => {
  const nav = navigationRef.current;
  if (!nav) {return;}
  if (route === 'events') {nav.navigate('Main', { screen: 'events' });}
  // The Negocios tab is registered as 'posts' in MainTabNavigator; open its Beneficios view.
  else if (route === 'benefits' || route === 'establishments') {
    nav.navigate('Main', { screen: 'posts', params: { screen: 'BenefitsList', params: { segment: 'benefits' } } });
  }
  else if (route === 'schedule') {nav.navigate('Main', { screen: 'home', params: { screen: 'Schedule', initial: false } });}
};

const handleOpen = (data?: Record<string, unknown>) => {
  // A push shown while the app was open carries a CamPlus link: open it.
  if (typeof data?.link === 'string' && handleIncomingUrl(data.link, 'push')) {return;}
  const route = data?.route as NotificationRoute | undefined;
  const kind = (data?.kind as DigestKind | undefined) ?? (route ? undefined : 'class');
  productAnalytics.track('notification_opened', { kind: kind ?? 'other' });
  // Wait for the navigator if the app was just launched by the tap.
  const tryOpen = (attempt = 0) => {
    if (navigationRef.current?.isReady?.()) {openRoute(route);}
    else if (attempt < 20) {setTimeout(() => tryOpen(attempt + 1), 250);}
  };
  tryOpen();
};

/** Opens what a tapped notification points to: a CamPlus link or a tab (`route`). */
export const handleNotificationData = (data?: Record<string, unknown>) => handleOpen(data);

/** Call once at startup. Returns the unsubscribe function. */
export const registerNotificationTapHandler = () => {
  notifee.getInitialNotification().then(initial => {
    if (initial) {handleOpen(initial.notification.data);}
  }).catch(() => {});

  return notifee.onForegroundEvent(({ type, detail }) => {
    if (type === EventType.PRESS) {handleOpen(detail.notification?.data);}
  });
};
