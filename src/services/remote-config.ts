import {
  fetchAndActivate,
  getRemoteConfig,
  getString,
  setConfigSettings,
  setDefaults,
} from '@react-native-firebase/remote-config';
import { parseDomains } from '../core/utils/email-domain';

/**
 * Feature flags from Firebase Remote Config (parameters already in the console).
 *
 * - allowed_email_domains (string): comma separated, e.g.
 *   "@espe.edu.ec,@hotmail.com". When it has domains, only emails from them
 *   (or their subdomains) can create an account. Empty → any email.
 *   Existing accounts can always sign in.
 *
 * The defaults below apply until the first successful fetch (and offline):
 * an empty list, so a fetch failure never blocks signups.
 */
const DEFAULTS = {
  allowed_email_domains: '',
};

let ready: Promise<void> | null = null;

const instance = () => getRemoteConfig();

export const remoteConfig = {
  /** Call once at startup. Safe to call again: returns the same promise. */
  init(): Promise<void> {
    if (ready) {return ready;}
    ready = (async () => {
      try {
        await setConfigSettings(instance(), {
          // In debug, read the console's latest value on every launch.
          minimumFetchIntervalMillis: __DEV__ ? 0 : 60 * 60 * 1000,
        });
        await setDefaults(instance(), DEFAULTS);
        await fetchAndActivate(instance());
      } catch (error: any) {
        // Offline or Firebase down: keep the last activated (or default) values.
        if (__DEV__) {console.warn('[remote-config]', error?.message);}
      }
    })();
    return ready;
  },

  /** Waits for init (at most `timeoutMs`), so a gate never uses a stale default on first launch. */
  async whenReady(timeoutMs = 3000): Promise<void> {
    await Promise.race([
      remoteConfig.init(),
      new Promise<void>(resolve => setTimeout(resolve, timeoutMs)),
    ]);
  },

  /** Domains allowed to sign up, without "@". Empty = any email. */
  allowedEmailDomains(): string[] {
    try {
      return parseDomains(getString(instance(), 'allowed_email_domains'));
    } catch {
      return [];
    }
  },
};
