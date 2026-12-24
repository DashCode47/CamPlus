import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Switch,
  ScrollView,
  Linking,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import notifee, { AuthorizationStatus } from '@notifee/react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../../../../config/colors';
import {
  DEFAULT_NOTIFICATION_PREFS,
  MAX_DIGESTS_PER_WEEK,
  NotificationPrefs,
  PlannedNotification,
  QUIET_END_HOUR,
  QUIET_START_HOUR,
} from '../../domain/notification-prefs';
import { loadNotificationPrefs, saveNotificationPrefs } from '../../data/notification-storage';
import { syncDigestNotifications } from '../../services/digest-notifications';
import { syncClassReminders } from '../../../schedule/utils/class-reminders';
import { useScheduleStore } from '../../../schedule/presentation/store/schedule.store';
import { useAuthStore } from '../../../auth/presentation/store/auth.store';
import { requestNotificationPermission } from '../../../../services/notificationService';
import { productAnalytics } from '../../../../services/product-analytics';
import { ScreenHeader } from '../../../../components/ScreenHeader';
import { Text } from '../../../../components/ui/Text';

const OPTIONS: Array<{ key: keyof NotificationPrefs; icon: string; title: string; detail: string }> = [
  { key: 'classes', icon: 'calendar-clock', title: 'Mis clases', detail: '15 minutos antes de cada clase' },
  { key: 'weeklyPreview', icon: 'calendar-week', title: 'Resumen de la semana', detail: 'Domingo 19:00 · si tienes horario' },
  { key: 'weekendEvents', icon: 'party-popper', title: 'Planes del fin de semana', detail: 'Jueves 18:00 · solo si hay eventos' },
  { key: 'benefits', icon: 'ticket-percent-outline', title: 'Beneficios para ti', detail: 'Martes 12:30 · según tus intereses' },
];

const DAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const when = (timestamp: number) => {
  const d = new Date(timestamp);
  return `${DAYS[d.getDay()]} ${d.getDate()} · ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export const NotificationSettingsScreen: React.FC = () => {
  const navigation = useNavigation();
  const [prefs, setPrefs] = useState<NotificationPrefs>(DEFAULT_NOTIFICATION_PREFS);
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [upcoming, setUpcoming] = useState<PlannedNotification[]>([]);

  const replan = useCallback(async () => {
    setUpcoming(await syncDigestNotifications(useAuthStore.getState().user));
  }, []);

  useFocusEffect(
    useCallback(() => {
      notifee.getNotificationSettings().then(s => setAllowed(s.authorizationStatus >= AuthorizationStatus.AUTHORIZED));
      replan();
    }, [replan]),
  );

  useEffect(() => {
    loadNotificationPrefs().then(setPrefs);
  }, []);

  const toggle = async (key: keyof NotificationPrefs, value: boolean) => {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    await saveNotificationPrefs(next);
    productAnalytics.track('notification_pref_changed', { type: key, enabled: value });
    if (key === 'classes') {await syncClassReminders(useScheduleStore.getState().classes);}
    else {await replan();}
  };

  const enable = async () => {
    const granted = await requestNotificationPermission().catch(() => false);
    if (granted) {
      setAllowed(true);
      await syncClassReminders(useScheduleStore.getState().classes);
      await replan();
    } else {
      // Already denied once: iOS only lets the student change it in Settings.
      Linking.openSettings();
    }
  };

  return (
    <View style={styles.container}>
      <ScreenHeader title="Notificaciones" caption="Solo lo útil, nunca spam" onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {allowed === false && (
          <TouchableOpacity style={styles.permissionCard} onPress={enable} activeOpacity={0.85}>
            <MaterialCommunityIcons name="bell-off-outline" size={22} color="#B54708" />
            <View style={styles.flex}>
              <Text style={styles.permissionTitle}>Las notificaciones están apagadas</Text>
              <Text style={styles.permissionText}>Toca para activarlas y no perderte tus clases.</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={22} color="#B54708" />
          </TouchableOpacity>
        )}

        <View style={styles.card}>
          {OPTIONS.map((option, index) => (
            <View key={option.key} style={[styles.row, index > 0 && styles.rowBorder]}>
              <View style={styles.rowIcon}>
                <MaterialCommunityIcons name={option.icon} size={20} color={colors.primary} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.rowTitle}>{option.title}</Text>
                <Text style={styles.rowDetail}>{option.detail}</Text>
              </View>
              <Switch
                value={prefs[option.key]}
                onValueChange={value => toggle(option.key, value)}
                trackColor={{ true: colors.primary, false: '#D5D9D7' }}
                accessibilityLabel={option.title}
              />
            </View>
          ))}
        </View>

        <View style={styles.promise}>
          <MaterialCommunityIcons name="shield-check-outline" size={18} color={colors.primary} />
          <Text style={styles.promiseText}>
            Máximo {MAX_DIGESTS_PER_WEEK} avisos por semana, entre las {QUIET_END_HOUR}:00 y las {QUIET_START_HOUR}:00.
            Los recordatorios de clase no cuentan: los pediste tú.
          </Text>
        </View>

        <Text style={styles.sectionTitle}>Próximos avisos</Text>
        {upcoming.length === 0 ? (
          <Text style={styles.empty}>
            {allowed === false ? 'Activa las notificaciones para recibirlos.' : 'Esta semana no hay nada que valga la pena avisarte.'}
          </Text>
        ) : (
          upcoming.map(item => (
            <View key={item.id} style={styles.upcoming}>
              <Text style={styles.upcomingWhen}>{when(item.timestamp)}</Text>
              <Text style={styles.upcomingTitle}>{item.title}</Text>
              <Text style={styles.upcomingBody}>{item.body}</Text>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7F6' },
  flex: { flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 140 },

  permissionCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16,
    backgroundColor: '#FFF4E5', marginBottom: 14,
  },
  permissionTitle: { fontSize: 14, fontWeight: '700', color: '#B54708' },
  permissionText: { fontSize: 12, color: '#B54708', marginTop: 2 },

  card: { backgroundColor: '#FFFFFF', borderRadius: 20, paddingHorizontal: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  rowBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#E3E6E4' },
  rowIcon: {
    width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
    backgroundColor: `${colors.primary}14`,
  },
  rowTitle: { fontSize: 15, fontWeight: '600', color: colors.primaryDark },
  rowDetail: { fontSize: 12, color: '#6B6F6C', marginTop: 2 },

  promise: { flexDirection: 'row', gap: 8, paddingHorizontal: 4, marginTop: 14, marginBottom: 26 },
  promiseText: { flex: 1, fontSize: 12, lineHeight: 17, color: '#4F5551' },

  sectionTitle: { fontSize: 17, fontWeight: '800', color: colors.primaryDark, marginBottom: 10 },
  empty: { fontSize: 13, color: '#6B6F6C' },
  upcoming: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 14, marginBottom: 10 },
  upcomingWhen: { fontSize: 11, fontWeight: '700', color: colors.primary, letterSpacing: 0.4, textTransform: 'uppercase' },
  upcomingTitle: { fontSize: 14, fontWeight: '700', color: colors.primaryDark, marginTop: 4 },
  upcomingBody: { fontSize: 13, color: '#4F5551', marginTop: 2 },
});
