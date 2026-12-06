import Storage from 'expo-sqlite/kv-store';
import { requestWidgetUpdate } from 'react-native-android-widget';

import { renderSpend } from '@/widgets/android/render';

import { loadWidgetSource, propsAt, type UpdateWidgets, type WidgetSource } from './widget-data';

/** The widget providers in app.json. */
const NAMES = ['SpendSmall', 'SpendMedium'];
/** Where the latest read waits for the widget task handler, which often runs while the app is closed. */
const KEY = 'widgetSource';

/**
 * Saves the read first, so the task handler can redraw from it every hour and whenever a widget is added
 * or resized, then redraws every widget already placed. Without Pro the read holds no amounts.
 */
export const updateWidgets: UpdateWidgets = async (db) => {
  const source = await loadWidgetSource(db);
  await Storage.setItem(KEY, JSON.stringify(source));
  const props = propsAt(source, new Date());
  await Promise.all(
    NAMES.map((widgetName) =>
      requestWidgetUpdate({ widgetName, renderWidget: (info) => renderSpend(widgetName, props, info.width) }),
    ),
  );
};

/** The app's last read, or null before the first one or when what is stored is not one. */
export async function readWidgetSource(): Promise<WidgetSource | null> {
  const text = await Storage.getItem(KEY);
  if (text === null) return null;
  try {
    const value: unknown = JSON.parse(text);
    return isWidgetSource(value) ? value : null;
  } catch {
    return null;
  }
}

function isWidgetSource(value: unknown): value is WidgetSource {
  return (
    typeof value === 'object' &&
    value !== null &&
    'pro' in value &&
    typeof value.pro === 'boolean' &&
    'month' in value &&
    typeof value.month === 'string' &&
    'monthTotal' in value &&
    typeof value.monthTotal === 'number' &&
    'perDay' in value &&
    typeof value.perDay === 'object' &&
    value.perDay !== null &&
    Object.values(value.perDay).every((total) => typeof total === 'number')
  );
}
