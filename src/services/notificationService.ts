import messaging from '@react-native-firebase/messaging';
import notifee, { AndroidImportance } from '@notifee/react-native';
import { PermissionsAndroid, Platform } from 'react-native';
import { supabase } from '../lib/supabase';
import { handleNotificationData } from '../features/notifications/services/notification-tap';

const stringData = (data?: Record<string, unknown>): Record<string, string> | undefined => {
  if (!data) return undefined;
  const out: Record<string, string> = {};
  Object.entries(data).forEach(([k, v]) => { if (typeof v === 'string') out[k] = v; });
  return out;
};

/**
 * What happened, so the send-push function can check it and write the
 * notification. The app never sends the text itself: that would let anyone
 * push any message to any student.
 */
export type PushEvent =
  | { type: 'plan_joined' | 'plan_request' | 'plan_cancelled'; planId: string }
  | { type: 'plan_accepted' | 'plan_rejected' | 'plan_removed'; planId: string; userId: string }
  | { type: 'trip_request' | 'trip_cancelled' | 'trip_updated'; tripId: string }
  | { type: 'trip_accepted' | 'trip_rejected'; tripId: string; userId: string }
  | { type: 'confession_reported' };

/** Fire and forget: a failed push never blocks the action that caused it. */
export async function notifyPush(event: PushEvent): Promise<void> {
  try {
    const { error } = await supabase.functions.invoke('send-push', { body: event });
    if (error && __DEV__) console.warn('send-push:', error.message);
  } catch (e: any) {
    if (__DEV__) console.warn('send-push:', e?.message);
  }
}

// Solicitar permisos. Solo desde una pantalla que explique para qué: iOS pregunta una sola vez.
export async function requestNotificationPermission(): Promise<boolean> {
  // Android 13+ requiere permiso explícito (POST_NOTIFICATIONS)
  if (Platform.OS === 'android' && Platform.Version >= 33) {
    const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
    return result === PermissionsAndroid.RESULTS.GRANTED;
  }
  const authStatus = await messaging().requestPermission();
  return (
    authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
    authStatus === messaging.AuthorizationStatus.PROVISIONAL
  );
}

// Obtener el FCM token del dispositivo
export async function getFCMToken(): Promise<string | null> {
  try {
    const token = await messaging().getToken();
    return token;
  } catch (error) {
    console.error('Error getting FCM token:', error);
    return null;
  }
}

// Guardar el FCM token en Supabase asociado al usuario
export async function saveUserFCMToken(userId: string): Promise<void> {
  const token = await getFCMToken();
  if (!token) return;

  const { error } = await supabase
    .from('user_push_tokens')
    .upsert(
      { user_id: userId, token, platform: Platform.OS },
      { onConflict: 'user_id,token' },
    );

  if (error) {
    console.error('Error saving FCM token:', error);
  }
}

// Mostrar notificación local (para cuando la app está en foreground).
// `data.link` (un enlace de CamPlus) se abre al tocarla (ver notification-tap).
export async function displayLocalNotification(title: string, body: string, data?: Record<string, string>) {
  const channelId = await notifee.createChannel({
    id: 'default',
    name: 'Default Channel',
    importance: AndroidImportance.HIGH,
  });

  await notifee.displayNotification({
    title,
    body,
    data,
    android: { channelId, pressAction: { id: 'default' } },
  });
}

// Registrar listeners de mensajes
export function registerMessageHandlers() {
  // App en foreground
  const unsubscribeForeground = messaging().onMessage(async remoteMessage => {
    const { title, body } = remoteMessage.notification ?? {};
    if (title && body) {
      await displayLocalNotification(title, body, stringData(remoteMessage.data));
    }
  });

  // App abierta desde una push (background → foreground): abre su enlace o pestaña.
  const unsubscribeOpened = messaging().onNotificationOpenedApp(remoteMessage => {
    handleNotificationData(stringData(remoteMessage.data) ?? { kind: 'push' });
  });

  // App lanzada desde una push (estaba cerrada).
  messaging().getInitialNotification().then(remoteMessage => {
    if (remoteMessage) {handleNotificationData(stringData(remoteMessage.data) ?? { kind: 'push' });}
  }).catch(() => {});

  return () => {
    unsubscribeForeground();
    unsubscribeOpened();
  };
}
