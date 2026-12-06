// Called as a plain function by the widget library, outside React; see parts.tsx.
'use no memo';

import { FlexWidget } from 'react-native-android-widget';

import { Chart, Locked, openUri, palette, Plus, type SpendProps, Summary, TOTAL_MEDIUM } from './parts';

/** The design's 16 at the edges and between the columns, and the chart column's 148. */
const PAD = 16;
const HALF = PAD / 2;
const SIDE = 148;

/**
 * The medium widget. Its three tap areas sit side by side, never nested: the left column and the chart
 * open the app, the + adds an expense. Each area takes in the padding around it, so most of the widget
 * answers a tap; the left column is the width left over by the chart column.
 */
export function SpendMedium({ props, dark, width }: SpendProps) {
  const colors = palette(dark);
  const open = { clickAction: 'OPEN_URI', clickActionData: { uri: openUri(props) } };
  return (
    <FlexWidget
      style={{
        width: 'match_parent',
        height: 'match_parent',
        flexDirection: 'row',
        borderRadius: 22,
        backgroundColor: colors.card,
      }}>
      <FlexWidget
        {...open}
        style={{ flex: 1, width: 0, height: 'match_parent', paddingVertical: PAD, paddingLeft: PAD, paddingRight: HALF }}>
        {props.pro ? (
          <Summary props={props} colors={colors} total={TOTAL_MEDIUM} width={width - SIDE - PAD * 3} />
        ) : (
          <Locked props={props} colors={colors} />
        )}
      </FlexWidget>
      <FlexWidget style={{ width: SIDE + HALF + PAD, height: 'match_parent' }}>
        {/* Locked, there is no + and the chart column holds the bars alone. */}
        {props.pro ? (
          <FlexWidget
            style={{
              width: 'match_parent',
              flexDirection: 'row',
              justifyContent: 'flex-end',
              paddingTop: HALF,
              paddingRight: HALF,
            }}>
            {/* Padded so the target is larger than the 30 circle, which stays 16 from the edges. */}
            <FlexWidget
              clickAction="OPEN_URI"
              clickActionData={{ uri: 'spend://expense' }}
              style={{ padding: HALF, borderRadius: 15 + HALF }}>
              <Plus colors={colors} />
            </FlexWidget>
          </FlexWidget>
        ) : null}
        <FlexWidget
          {...open}
          style={{
            flex: 1,
            width: 'match_parent',
            justifyContent: 'flex-end',
            paddingLeft: HALF,
            paddingRight: PAD,
            paddingBottom: PAD,
          }}>
          <Chart props={props} colors={colors} />
        </FlexWidget>
      </FlexWidget>
    </FlexWidget>
  );
}
