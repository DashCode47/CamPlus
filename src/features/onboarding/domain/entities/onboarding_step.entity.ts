export interface OnboardingStep {
  id: number;
  title: string;
  description: string;
  /** Sample of the app drawn above the text. */
  preview: 'schedule' | 'plans' | 'confessions';
}

export const ONBOARDING_COMPLETED_KEY = 'onboarding_completed';
