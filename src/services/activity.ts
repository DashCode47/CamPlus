import { supabase } from '../lib/supabase';

/**
 * Marks the student as active (profiles.last_active_at), so the weekly
 * "come back" push only goes to students who stopped opening the app.
 * The database ignores calls within 6 hours; this skips the request
 * altogether within the hour.
 */
let lastSent = 0;
const MIN_GAP_MS = 60 * 60 * 1000;

export const touchLastActive = () => {
  const now = Date.now();
  if (now - lastSent < MIN_GAP_MS) {return;}
  lastSent = now;
  supabase.rpc('touch_last_active').then(({ error }) => {
    // Before the migration is applied the function does not exist: try again later.
    if (error) {lastSent = 0;}
  });
};

export const resetLastActive = () => { lastSent = 0; };
