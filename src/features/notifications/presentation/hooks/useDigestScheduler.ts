import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useAuthStore } from '../../../auth/presentation/store/auth.store';
import { useScheduleStore } from '../../../schedule/presentation/store/schedule.store';
import { syncDigestNotifications } from '../../services/digest-notifications';

/**
 * Keeps the week's campus notifications up to date: when the student opens
 * the app, comes back to it, changes interests or edits the schedule.
 * Mount once, on the Home screen.
 */
export const useDigestScheduler = () => {
  const user = useAuthStore(state => state.user);
  const classes = useScheduleStore(state => state.classes);
  const interestsKey = (user?.interests ?? []).join('|');

  useEffect(() => {
    if (!user?.id) {return;}
    // Small delay: let the Home screen load first, and group quick schedule edits.
    const timer = setTimeout(() => syncDigestNotifications(useAuthStore.getState().user), 1500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, interestsKey, classes]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') {syncDigestNotifications(useAuthStore.getState().user);}
    });
    return () => subscription.remove();
  }, []);
};
