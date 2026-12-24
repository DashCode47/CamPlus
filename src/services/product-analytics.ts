import { AppState, AppStateStatus } from 'react-native';
import Config from 'react-native-config';
import { Mixpanel } from 'mixpanel-react-native';

/**
 * Product analytics (Mixpanel) for retention cohorts.
 *
 * Mixpanel's Retention report uses `app_open` (sent at launch and every time
 * the app comes back to the foreground) as the "came back" event, and these
 * events say WHAT brings students back, so each cohort can be split by
 * "added classes", "posted a confession", etc.
 *
 * Privacy: the distinct id is the Supabase UUID (no name or email), and no
 * free text (confession content, search terms) is ever sent. IP-based
 * geolocation is the only location data, and it is city level.
 *
 * Debug builds do not send anything, so test sessions never pollute the
 * cohorts. Set ANALYTICS_IN_DEV to true to see events in Mixpanel's
 * Events view while developing (better: point MIXPANEL_TOKEN to a separate
 * test project while doing it).
 */
const ANALYTICS_IN_DEV = false;
const TOKEN = (() => {
  try {
    return Config?.MIXPANEL_TOKEN ?? '';
  } catch {
    return '';
  }
})();
const enabled = (!__DEV__ || ANALYTICS_IN_DEV) && !!TOKEN;

/** Events the retention report is segmented by. Names: snake_case. */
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
  | 'home_confessions'
  // Notifications
  | 'notification_opened'
  | 'notification_pref_changed'
  // Content opened (forwarded from the sponsor engagement tracker)
  | 'content_open'
  | 'content_contact'
  // Deep links (growth loop: a shared link brought someone in)
  | 'link_shared'
  | 'link_opened'
  // Registration gate (institutional email flag)
  | 'signup_blocked_domain';

type Params = Record<string, string | number | boolean | undefined>;

const clean = (params?: Params) => {
  if (!params) {return undefined;}
  const out: Record<string, string | number | boolean> = {};
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined) {out[key] = value;}
  });
  return out;
};

let mixpanel: Mixpanel | null = null;
let lastIdentity: string | null | undefined;

const run = (fn: (mp: Mixpanel) => unknown, label?: string) => {
  if (!enabled || !mixpanel) {
    // In debug, show what WOULD be sent so wiring can be checked in Metro.
    if (__DEV__ && label) {console.log('[product-analytics]', label);}
    return;
  }
  try {
    const result = fn(mixpanel);
    if (result instanceof Promise) {
      result.catch(error => {
        if (__DEV__) {console.warn('[product-analytics]', error?.message);}
      });
    }
  } catch (error: any) {
    if (__DEV__) {console.warn('[product-analytics]', error?.message);}
  }
};

let appState: AppStateStatus = AppState.currentState;

export const productAnalytics = {
  init() {
    if (mixpanel || !enabled) {return;}
    // trackAutomaticEvents = false: we send our own app_open, so Mixpanel's
    // automatic "$ae_session" events do not double count.
    mixpanel = new Mixpanel(TOKEN, false);
    mixpanel.init().then(() => {
      run(mp => mp.track('app_open', { cold_start: true }));
    }).catch(() => { mixpanel = null; });

    AppState.addEventListener('change', next => {
      if (appState.match(/inactive|background/) && next === 'active') {
        run(mp => mp.track('app_open', { cold_start: false }));
      }
      // Send queued events before the OS may kill the app.
      if (next === 'background') {run(mp => mp.flush());}
      appState = next;
    });
  },

  track(name: ProductEvent, params?: Params) {
    run(mp => mp.track(name, clean(params)), `${name} ${JSON.stringify(clean(params) ?? {})}`);
  },

  screen(screenName: string) {
    run(mp => mp.track('screen_view', { screen: screenName }), `screen ${screenName}`);
  },

  login(method: 'email' = 'email') {
    run(mp => mp.track('login', { method }));
  },

  signUp(method: 'email' = 'email') {
    run(mp => mp.track('sign_up', { method }));
  },

  /** Links events to the signed-in student (Supabase UUID only) and sets cohort dimensions. */
  identify(user: { id: string; career?: string; interests?: string[] } | null) {
    // The profile is fetched several times at startup; send only real changes.
    const key = user ? `${user.id}|${user.career}|${user.interests?.length ?? 0}` : null;
    if (key === lastIdentity) {return;}
    lastIdentity = key;
    if (!user) {
      // Sign out: forget the student, the next one starts with a fresh id.
      run(mp => mp.reset(), 'reset');
      return;
    }
    const career = (user.career || 'sin_carrera').slice(0, 60);
    const interestsCount = user.interests?.length ?? 0;
    run(mp => mp.identify(user.id), `user ${career}`);
    // Super properties travel with every event, so any report can be split by them.
    run(mp => mp.registerSuperProperties({ career, interests_count: interestsCount }));
    run(mp => mp.getPeople().set({ career, interests_count: interestsCount }));
  },

  /** Cohort dimension: does the student use the class schedule? */
  setHasSchedule(hasSchedule: boolean) {
    run(mp => mp.registerSuperProperties({ has_schedule: hasSchedule }));
    run(mp => mp.getPeople().set({ has_schedule: hasSchedule }));
  },
};
