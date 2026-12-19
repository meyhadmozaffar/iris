import Constants from 'expo-constants';

/** Shown in Settings. Comes from app.json so there is one place to bump it. */
export const APP_VERSION = Constants.expoConfig?.version ?? '0.1.0';

/**
 * Where beta testers send feedback. Leave empty to rely on TestFlight's own
 * feedback (testers take a screenshot, or use "Send Beta Feedback" in TestFlight).
 */
export const FEEDBACK_URL = '';
