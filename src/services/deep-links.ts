import { Linking, Share } from 'react-native';
import Config from 'react-native-config';
import { navigationRef } from '../navigation/RootNavigator';
import { productAnalytics } from './product-analytics';
import {
  DEFAULT_LINKS_DOMAIN,
  LinkTarget,
  buildLink,
  parseLink,
} from '../core/utils/deep-link';

/**
 * Opens shared links (plans, events, products) inside the app.
 *
 * A link can arrive before the student is signed in (cold start from WhatsApp)
 * or before the navigator exists. It is kept as "pending" and opened as soon
 * as RootNavigator reports a signed-in session with Main on screen.
 */

const domain = (() => {
  try {
    return Config?.LINKS_DOMAIN || DEFAULT_LINKS_DOMAIN;
  } catch {
    return DEFAULT_LINKS_DOMAIN;
  }
})();

export const LINKS_DOMAIN = domain;

let pending: LinkTarget | null = null;
let signedIn = false;

const open = (target: LinkTarget) => {
  const nav = navigationRef.current;
  if (!nav) {return;}
  // `initial: false` keeps the tab's list under the detail, so "back" works.
  if (target.kind === 'plan') {
    nav.navigate('Main', {
      screen: 'events',
      params: { screen: 'EventsList', params: { tab: 'planes', planId: target.id } },
    });
  } else if (target.kind === 'event') {
    nav.navigate('Main', {
      screen: 'events',
      params: { screen: 'EventDetail', params: { eventId: target.id }, initial: false },
    });
  } else if (target.kind === 'product') {
    nav.navigate('Main', {
      screen: 'marketplace',
      params: { screen: 'PostDetails', params: { productId: target.id }, initial: false },
    });
  }
};

const flush = (attempt = 0) => {
  if (!pending || !signedIn) {return;}
  if (!navigationRef.current?.isReady?.()) {
    if (attempt < 20) {setTimeout(() => flush(attempt + 1), 250);}
    return;
  }
  const target = pending;
  pending = null;
  open(target);
};

/** Any URL the app receives (link tap, notification). Unknown URLs are ignored. */
export const handleIncomingUrl = (url: string | null | undefined, source: 'link' | 'push' = 'link') => {
  const target = parseLink(url, [domain]);
  if (!target) {return false;}
  productAnalytics.track('link_opened', { kind: target.kind, source, signed_in: signedIn });
  pending = target;
  flush();
  return true;
};

/**
 * RootNavigator calls this whenever the session changes. A pending link opens
 * right after Main is shown (the reset to Main runs first, hence the delay).
 */
export const setDeepLinkSession = (isSignedIn: boolean) => {
  signedIn = isSignedIn;
  if (isSignedIn) {setTimeout(() => flush(), 400);}
};

/** Call once at startup. Returns the unsubscribe function. */
export const registerDeepLinks = () => {
  Linking.getInitialURL().then(url => handleIncomingUrl(url)).catch(() => {});
  const sub = Linking.addEventListener('url', ({ url }) => handleIncomingUrl(url));
  return () => sub.remove();
};

export const linkFor = (target: LinkTarget) => buildLink(target, domain);

/** System share sheet with the text and the link on its own line (WhatsApp shows a preview). */
export const shareLink = (target: LinkTarget, text: string) => {
  const url = linkFor(target);
  productAnalytics.track('link_shared', { kind: target.kind });
  return Share.share({ message: `${text}\n${url}` }).catch(() => {});
};
