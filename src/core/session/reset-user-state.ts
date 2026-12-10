import { useScheduleStore } from '../../features/schedule/presentation/store/schedule.store';
import { useConfessionStore } from '../../features/confessions/presentation/store/confession.store';
import { useModerationStore } from '../../features/confessions/presentation/store/moderation.store';
import { productAnalytics } from '../../services/product-analytics';
import { cancelDigestNotifications } from '../../features/notifications/services/digest-notifications';
import { clearNotificationHistory } from '../../features/notifications/data/notification-storage';
import { resetLastActive } from '../../services/activity';

/**
 * Clears everything that belongs to the signed-in student, so the next person
 * who signs in on the same phone never sees it (schedule and its reminders,
 * planned campus notifications, confession feed, moderator access,
 * analytics identity).
 *
 * Add new per-user stores here. Safe to call more than once.
 */
export const resetUserState = () => {
  useScheduleStore.getState().reset();
  useConfessionStore.getState().reset();
  useModerationStore.getState().reset();
  cancelDigestNotifications();
  clearNotificationHistory();
  productAnalytics.identify(null);
  resetLastActive();
};
