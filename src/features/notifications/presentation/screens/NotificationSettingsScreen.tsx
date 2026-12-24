import React, { useCallback, useEffect, useState } from 'react';
import { Linking, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import notifee, { AuthorizationStatus } from '@notifee/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { valley } from '../../../../config/colors';
import { globalStyles } from '../../../../config/globalStyles';
import {
  DEFAULT_NOTIFICATION_PREFS,
  DigestKind,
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
import { Button } from '../../../../components/ui/Button';
import { Text } from '../../../../components/ui/Text';

interface Look { color: string; ink: string; icon: string }

const LOOKS: Record<DigestKind | 'classes', Look> = {
  classes: { color: valley.selva, ink: '#FFFFFF', icon: 'calendar-clock' },
  weekly_preview: { color: valley.cielo, ink: valley.noche, icon: 'calendar-week' },
  weekend_events: { color: valley.buganvilla, ink: valley.noche, icon: 'party-popper' },
  benefit: { color: valley.maiz, ink: valley.noche, icon: 'ticket-percent-outline' },
};

const OPTIONS: Array<{ key: keyof NotificationPrefs; look: Look; title: string; detail: string }> = [
  { key: 'classes', look: LOOKS.classes, title: 'Mis clases', detail: '15 minutos antes de cada clase' },
  { key: 'weeklyPreview', look: LOOKS.weekly_preview, title: 'Resumen de la semana', detail: 'Domingo 19:00, si tienes horario' },
  { key: 'weekendEvents', look: LOOKS.weekend_events, title: 'Planes del fin de semana', detail: 'Jueves 18:00, solo si hay eventos' },
  { key: 'benefits', look: LOOKS.benefit, title: 'Beneficios para ti', detail: 'Martes 12:30, según tus intereses' },
];

const DAYS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const clock = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

export const NotificationSettingsScreen: React.FC = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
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

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: globalStyles.getBottomSafeArea(insets) + 16 }]}
        showsVerticalScrollIndicator={false}>
        {allowed === false && (
          <View style={styles.off}>
            <MaterialCommunityIcons name="bell-off" size={120} color={valley.noche} style={styles.offIcon} />
            <Text style={styles.offTitle}>Las notificaciones están apagadas</Text>
            <Text style={styles.offText}>Actívalas para no perderte tus clases.</Text>
            <Button label="Activar" icon="bell-ring-outline" onPress={enable} style={styles.offButton} />
          </View>
        )}

        <View style={styles.options}>
          {OPTIONS.map(({ key, look, title, detail }, i) => (
            <View key={key} style={[styles.option, i > 0 && styles.divider]}>
              <LookTile look={prefs[key] ? look : offLook(look)} />
              <View style={styles.flex}>
                <Text style={styles.optionTitle}>{title}</Text>
                <Text style={styles.optionDetail}>{detail}</Text>
              </View>
              <Switch
                value={prefs[key]}
                onValueChange={value => toggle(key, value)}
                trackColor={{ true: valley.selva, false: '#C9D3CE' }}
                accessibilityLabel={title}
              />
            </View>
          ))}
        </View>
        <Text style={styles.promise}>
          Máximo {MAX_DIGESTS_PER_WEEK} avisos por semana, entre las {QUIET_END_HOUR}:00 y las {QUIET_START_HOUR}:00.
          Los recordatorios de clase no cuentan: los pediste tú.
        </Text>

        <Text style={styles.sectionTitle} accessibilityRole="header">Próximos avisos</Text>
        {upcoming.length === 0 || allowed === false ? (
          <Text style={styles.empty}>
            {allowed === false ? 'Activa las notificaciones para recibirlos.' : 'Esta semana no hay nada que valga la pena avisarte.'}
          </Text>
        ) : (
          upcoming.map(item => {
            const date = new Date(item.timestamp);
            const look = LOOKS[item.kind];
            return (
              <View key={item.id} style={styles.notice}>
                <View style={[styles.date, { backgroundColor: look.color }]}>
                  <Text style={[styles.dateDay, { color: look.ink }]}>{date.getDate()}</Text>
                  <Text style={[styles.dateText, { color: look.ink }]}>{DAYS[date.getDay()]}</Text>
                  <Text style={[styles.dateText, { color: look.ink }]}>{clock(date)}</Text>
                </View>
                <View style={styles.noticeText}>
                  <Text style={styles.noticeTitle}>{item.title}</Text>
                  <Text style={styles.noticeBody}>{item.body}</Text>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
};

/** Switched off, the tile loses its color. */
const offLook = (look: Look): Look => ({ ...look, color: '#E1E9E6', ink: '#4C5A53' });

const LookTile: React.FC<{ look: Look }> = ({ look }) => (
  <View style={[styles.tile, { backgroundColor: look.color }]}>
    <MaterialCommunityIcons name={look.icon} size={24} color={look.ink} />
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: valley.papel },
  flex: { flex: 1 },
  content: { paddingHorizontal: 20 },
  off: { backgroundColor: valley.maiz, borderRadius: 4, borderTopRightRadius: 48, padding: 18, marginBottom: 16, overflow: 'hidden' },
  offIcon: { position: 'absolute', right: -14, bottom: -22, opacity: 0.14 },
  offTitle: { fontSize: 23, lineHeight: 25, fontWeight: '800', color: valley.noche, letterSpacing: -0.3, paddingRight: 24 },
  offText: { fontSize: 16, color: valley.noche, marginTop: 6 },
  offButton: { alignSelf: 'flex-start', marginTop: 14 },
  options: { backgroundColor: '#FFFFFF', borderRadius: 4, borderTopRightRadius: 36, paddingHorizontal: 14, paddingVertical: 4 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingRight: 14 },
  divider: { borderTopWidth: 1, borderTopColor: '#E1E9E6' },
  tile: { width: 46, height: 46, borderRadius: 4, borderTopRightRadius: 18, alignItems: 'center', justifyContent: 'center' },
  optionTitle: { fontSize: 16, fontWeight: '700', color: valley.tinta },
  optionDetail: { fontSize: 14, lineHeight: 18, color: '#4C5A53', marginTop: 2 },
  promise: { fontSize: 14, lineHeight: 20, color: '#33413A', marginTop: 14 },
  sectionTitle: { fontSize: 23, fontWeight: '800', color: valley.tinta, letterSpacing: -0.2, marginTop: 28, marginBottom: 12 },
  empty: { fontSize: 16, lineHeight: 22, color: '#4C5A53' },
  notice: { flexDirection: 'row', backgroundColor: '#FFFFFF', borderRadius: 4, borderBottomRightRadius: 28, overflow: 'hidden', marginBottom: 12 },
  date: { width: 76, alignItems: 'center', justifyContent: 'center', paddingVertical: 12 },
  dateDay: { fontSize: 32, lineHeight: 34, fontWeight: '800', letterSpacing: -1 },
  dateText: { fontSize: 14, lineHeight: 18, fontWeight: '700' },
  noticeText: { flex: 1, padding: 14 },
  noticeTitle: { fontSize: 16, lineHeight: 20, fontWeight: '700', color: valley.tinta },
  noticeBody: { fontSize: 14, lineHeight: 19, color: '#33413A', marginTop: 4 },
});
