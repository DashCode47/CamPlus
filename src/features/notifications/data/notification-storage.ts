import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_NOTIFICATION_PREFS, NotificationPrefs } from '../domain/notification-prefs';

const PREFS_KEY = 'camplus:notification_prefs';
const BENEFITS_KEY = 'camplus:notified_benefits';
/** A business is not announced again for this long. */
const BENEFIT_COOLDOWN_MS = 30 * 24 * 60 * 60 * 1000;

export const loadNotificationPrefs = async (): Promise<NotificationPrefs> => {
  try {
    const raw = await AsyncStorage.getItem(PREFS_KEY);
    return raw ? { ...DEFAULT_NOTIFICATION_PREFS, ...JSON.parse(raw) } : DEFAULT_NOTIFICATION_PREFS;
  } catch {
    return DEFAULT_NOTIFICATION_PREFS;
  }
};

export const saveNotificationPrefs = (prefs: NotificationPrefs) =>
  AsyncStorage.setItem(PREFS_KEY, JSON.stringify(prefs)).catch(() => {});

/** Benefit announcements, as { establishmentId: timestamp it fires }. */
type BenefitLog = Record<string, number>;

const loadBenefitLog = async (): Promise<BenefitLog> => {
  try {
    return JSON.parse((await AsyncStorage.getItem(BENEFITS_KEY)) || '{}');
  } catch {
    return {};
  }
};

/** Businesses whose announcement already went out in the last 30 days. */
export const recentlyNotifiedBenefits = async (now = Date.now()): Promise<string[]> => {
  const log = await loadBenefitLog();
  return Object.entries(log)
    .filter(([, firedAt]) => firedAt <= now && now - firedAt < BENEFIT_COOLDOWN_MS)
    .map(([id]) => id);
};

/**
 * Remembers which business the scheduled benefit is about. Only entries whose
 * time has passed count as sent, so rescheduling before it fires is harmless.
 */
export const logScheduledBenefit = async (establishmentId: string | undefined, firesAt: number, now = Date.now()) => {
  const log = await loadBenefitLog();
  const kept: BenefitLog = {};
  Object.entries(log).forEach(([id, at]) => {
    // Keep what was really sent and is still in cooldown; drop pending ones (replaced below).
    if (at <= now && now - at < BENEFIT_COOLDOWN_MS) {kept[id] = at;}
  });
  if (establishmentId) {kept[establishmentId] = firesAt;}
  await AsyncStorage.setItem(BENEFITS_KEY, JSON.stringify(kept)).catch(() => {});
};

export const clearNotificationHistory = () => AsyncStorage.removeItem(BENEFITS_KEY).catch(() => {});
