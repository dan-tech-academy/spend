import type { WidgetTaskHandlerProps } from 'react-native-android-widget';

import { ymd } from '@/lib/i18n';
import { readWidgetSource } from '@/lib/widget.android';
import { propsAt, type WidgetSource } from '@/lib/widget-data';

import { renderSpend } from './render';

/**
 * Runs headless, often with the app closed, when a widget is added or resized and every hour. It redraws
 * from the app's last read at the current time, so the day turns over without opening the app. Clicks
 * need nothing here: every tap area opens a link.
 */
export async function widgetTaskHandler({ widgetAction, widgetInfo, renderWidget }: WidgetTaskHandlerProps) {
  if (widgetAction !== 'WIDGET_ADDED' && widgetAction !== 'WIDGET_UPDATE' && widgetAction !== 'WIDGET_RESIZED') return;
  const now = new Date();
  // Until the app has run once there is no read, and nothing shows Pro: the widget stays locked.
  const locked: WidgetSource = { pro: false, month: ymd(now).slice(0, 7), monthTotal: 0, perDay: {} };
  const source = (await readWidgetSource()) ?? locked;
  renderWidget(renderSpend(widgetInfo.widgetName, propsAt(source, now), widgetInfo.width));
}
