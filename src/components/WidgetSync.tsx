import { useSQLiteContext } from 'expo-sqlite';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { subscribeExpenses } from '@/lib/db';
import { subscribePro } from '@/lib/pro';
import { updateWidgets } from '@/lib/widget';

/** Long enough to fold a burst of writes, such as sample data or a restore, into one update. */
const DEBOUNCE_MS = 300;

/**
 * Refreshes the Home Screen widget at launch, after every expense change, when Pro flips and when the
 * app comes back, since the date may have moved meanwhile. Renders nothing; it needs SQLiteProvider above it.
 */
export function WidgetSync() {
  const db = useSQLiteContext();

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    // Updates run one after another, so an older read can never land after a newer one.
    let queue = Promise.resolve();

    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        queue = queue
          .then(() => updateWidgets(db))
          .catch((e: unknown) => {
            // The widget simply keeps its last content; the next change tries again.
            if (__DEV__) console.warn('Widget update failed', e);
          });
      }, DEBOUNCE_MS);
    };

    schedule();
    const offExpenses = subscribeExpenses(schedule);
    const offPro = subscribePro(schedule);
    // 'inactive' is skipped: iOS also reports it for the app switcher and incoming calls.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') schedule();
    });
    return () => {
      clearTimeout(timer);
      offExpenses();
      offPro();
      subscription.remove();
    };
  }, [db]);

  return null;
}
