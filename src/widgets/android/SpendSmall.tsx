// Called as a plain function by the widget library, outside React; see parts.tsx.
'use no memo';

import { FlexWidget } from 'react-native-android-widget';

import { Locked, openUri, palette, type SpendProps, Summary, TOTAL_SMALL } from './parts';

const PAD = 16;

/** The small widget: a single tap area over all of it. */
export function SpendSmall({ props, dark, width }: SpendProps) {
  const colors = palette(dark);
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: openUri(props) }}
      style={{ width: 'match_parent', height: 'match_parent', padding: PAD, borderRadius: 22, backgroundColor: colors.card }}>
      {props.pro ? (
        <Summary props={props} colors={colors} total={TOTAL_SMALL} width={width - PAD * 2} />
      ) : (
        <Locked props={props} colors={colors} />
      )}
    </FlexWidget>
  );
}
