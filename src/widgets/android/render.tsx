import type { WidgetProps } from '@/lib/widget-data';

import { SpendMedium } from './SpendMedium';
import { SpendSmall } from './SpendSmall';

/**
 * A widget by its provider name in app.json, in both themes at its real width in dp; the launcher shows
 * the one that matches the system theme.
 */
export function renderSpend(name: string, props: WidgetProps, width: number) {
  const Widget = name === 'SpendMedium' ? SpendMedium : SpendSmall;
  return {
    light: <Widget props={props} dark={false} width={width} />,
    dark: <Widget props={props} dark width={width} />,
  };
}
