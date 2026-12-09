import {
  getAnalytics,
  logEvent,
  logScreenView,
  setAnalyticsCollectionEnabled,
  setUserId,
  setUserProperties,
} from '@react-native-firebase/analytics';

/**
 * Product analytics (Firebase / Google Analytics 4) for retention cohorts.
 *
 * GA4 builds the day 1 / 7 / 30 retention report by itself from `first_open`
 * and app use; these events say WHAT brings students back, so each cohort can
 * be split by "added classes", "posted a confession", etc.
 *
 * Privacy: the user id is the Supabase UUID (no name or email), and no
 * free text (confession content, search terms) is ever sent.
 *
 * Debug builds do not send anything, so test sessions never pollute the
 * cohorts. Set ANALYTICS_IN_DEV to true (and launch with -FIRDebugEnabled)
 * to see events in Firebase DebugView.
 */
const ANALYTICS_IN_DEV = false;
const enabled = !__DEV__ || ANALYTICS_IN_DEV;

const instance = () => getAnalytics();

const safe = (fn: () => Promise<unknown>, label?: string) => {
  if (!enabled) {
    // In debug, show what WOULD be sent so wiring can be checked in Metro.
    if (__DEV__ && label) {console.log('[product-analytics]', label);}
    return;
  }
  fn().catch(error => {
    if (__DEV__) {console.warn('[product-analytics]', error?.message);}
  });
};

/** Events the retention report is segmented by. Names: snake_case, ≤ 40 chars. */
export type ProductEvent =
  // Activation
  | 'onboarding_step'
  | 'onboarding_complete'
  // Mi día / horario
  | 'class_added'
  | 'my_day_open_schedule'
  // Confesiones
  | 'confession_posted'
  | 'confession_blocked'
  | 'confession_liked'
  | 'confession_reported'
  | 'confession_moderated'
  // Home
  | 'home_shortcut'
  // Notifications
  | 'notification_opened'
  | 'notification_pref_changed'
  // Content opened (forwarded from the sponsor engagement tracker)
  | 'content_open'
  | 'content_contact';

type Params = Record<string, string | number | boolean | undefined>;

const clean = (params?: Params) => {
  if (!params) {return undefined;}
  const out: Record<string, string | number> = {};
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined) {return;}
    // GA4 has no boolean type; strings keep reports readable.
    out[key] = typeof value === 'boolean' ? (value ? 'yes' : 'no') : value;
  });
  return out;
};

let lastIdentity: string | null | undefined;

export const productAnalytics = {
  init() {
    getAnalytics(); // make sure the native module is ready
    setAnalyticsCollectionEnabled(instance(), enabled).catch(() => {});
  },

  track(name: ProductEvent, params?: Params) {
    safe(() => logEvent(instance(), name as string, clean(params)), `${name} ${JSON.stringify(clean(params) ?? {})}`);
  },

  screen(screenName: string) {
    safe(() => logScreenView(instance(), { screen_name: screenName, screen_class: screenName }), `screen ${screenName}`);
  },

  login(method: 'email' = 'email') {
    safe(() => logEvent(instance(), 'login', { method }));
  },

  signUp(method: 'email' = 'email') {
    safe(() => logEvent(instance(), 'sign_up', { method }));
  },

  /** Links events to the signed-in student (Supabase UUID only) and sets cohort dimensions. */
  identify(user: { id: string; career?: string; interests?: string[] } | null) {
    // The profile is fetched several times at startup; send only real changes.
    const key = user ? `${user.id}|${user.career}|${user.interests?.length ?? 0}` : null;
    if (key === lastIdentity) {return;}
    lastIdentity = key;
    if (!user) {
      safe(() => setUserId(instance(), null));
      return;
    }
    safe(() => setUserId(instance(), user.id), `user ${user.career ?? ''}`);
    safe(() =>
      setUserProperties(instance(), {
        career: (user.career || 'sin_carrera').slice(0, 36),
        interests_count: String(user.interests?.length ?? 0),
      }),
    );
  },

  /** Cohort dimension: does the student use the class schedule? */
  setHasSchedule(hasSchedule: boolean) {
    safe(() => setUserProperties(instance(), { has_schedule: hasSchedule ? 'yes' : 'no' }));
  },
};
