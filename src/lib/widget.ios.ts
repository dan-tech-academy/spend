import SpendWidget from '@/widgets/SpendWidget';

import { addDays } from './i18n';
import { loadWidgetSource, propsAt, type UpdateWidgets, type WidgetProps } from './widget-data';

/**
 * Midnights scheduled ahead. Expenses only change while the app is open, so WidgetKit can turn the
 * days over (today back to 0, the bars shifting, a new month from 0) for a week without it.
 */
const MIDNIGHTS = 7;

export const updateWidgets: UpdateWidgets = async (db) => {
  const now = new Date();
  const source = await loadWidgetSource(db);
  const dates = [now, ...Array.from({ length: MIDNIGHTS }, (_, i) => addDays(now, i + 1))];
  const entries: { date: Date; props: WidgetProps }[] = dates.map((date) => ({ date, props: propsAt(source, date) }));
  SpendWidget.updateTimeline(entries);
};
