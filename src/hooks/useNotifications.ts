import { useEffect } from 'react';
import { registerMessageHandlers } from '../services/notificationService';

/**
 * Listens for pushes. It never asks for permission: iOS shows that prompt only
 * once, so it waits until the student knows what it is for (Setup, the first
 * class of the schedule or Notificaciones).
 */
export const useNotifications = () => {
  useEffect(() => {
    const unsubscribe = registerMessageHandlers();
    return () => unsubscribe?.();
  }, []);
};
