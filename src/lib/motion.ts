import { useSyncExternalStore } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { usePrefs } from './prefs';

// Reanimated reads the phone's setting only once at launch, so changes are followed here.
let system: boolean | null = null;
let heard = false;
const listeners = new Set<() => void>();

function setSystem(value: boolean) {
  if (value === system) return;
  system = value;
  listeners.forEach((l) => l());
}

AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
  heard = true;
  setSystem(enabled);
});
AccessibilityInfo.isReduceMotionEnabled().then(
  (enabled) => {
    // A change event that arrived first is newer than this answer.
    if (!heard) setSystem(enabled);
  },
  () => {},
);

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The phone's own setting, followed while the app runs. */
export function useSystemReduceMotion() {
  const atLaunch = useReducedMotion();
  const live = useSyncExternalStore(subscribe, () => system);
  return live ?? atLaunch;
}

/** The user's choice when set, otherwise the phone's current setting. */
export function useReduceMotion() {
  const phone = useSystemReduceMotion();
  return usePrefs().reduceMotion ?? phone;
}
