import * as Haptics from 'expo-haptics';

import { getPrefs } from './prefs';

/** Feedback is a nicety, so a failed call is ignored. */
function play(feedback: () => Promise<void>) {
  if (!getPrefs().haptics) return;
  feedback().catch(() => {});
}

/** Every haptic in the app goes through here, so the Haptic feedback switch silences all of them. */
export const haptic = {
  tap: () => play(Haptics.selectionAsync),
  success: () => play(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  warning: () => play(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
  error: () => play(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
  impact: () => play(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
};
