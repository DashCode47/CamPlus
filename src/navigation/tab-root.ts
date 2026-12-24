import type { NavigationState, PartialState } from '@react-navigation/native';
import type { MainTabParamList } from './types';

/** First screen of each tab. */
const ROOTS: Partial<Record<keyof MainTabParamList, string>> = {
  home: 'Feed',
  events: 'EventsList',
  marketplace: 'Feed',
  posts: 'BenefitsList',
  rides: 'RidesList',
};

type TabState = { routes: { name: string; state?: NavigationState | PartialState<NavigationState> }[] };

/**
 * What takes a tab back to its first screen, or null when it is already there.
 * Forms hide the tab bar, so touching a tab never closes one half filled in.
 */
export const toTabRoot = (tabs: TabState, tab: string) => {
  const stack = tabs.routes.find(route => route.name === tab)?.state;
  const root = ROOTS[tab as keyof MainTabParamList];
  if (!root || !stack?.key) {return null;}
  // Opened straight on an inner screen (a notification): the first screen isn't underneath.
  if (stack.routes[0]?.name !== root) {
    return { type: 'RESET', payload: { index: 0, routes: [{ name: root }] }, target: stack.key };
  }
  return stack.routes.length > 1 ? { type: 'POP_TO_TOP', target: stack.key } : null;
};
