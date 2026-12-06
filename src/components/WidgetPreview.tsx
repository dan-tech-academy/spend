import type { ReactNode } from 'react';
import {
  type StyleProp,
  StyleSheet,
  Text,
  type TextStyle,
  useColorScheme,
  useWindowDimensions,
  View,
} from 'react-native';

import { addDays, ymd } from '@/lib/i18n';
import { currency, decimals } from '@/lib/money';
import { useTheme } from '@/lib/theme';
import { type Amount, propsAt, type WidgetProps, type WidgetSource } from '@/lib/widget-data';

import { Icon } from './Icon';

/** Pages inside Settings keep 20pt on each side. */
const PAGE_INSET = 20;
const FRAME_WIDTH = 362;
const FRAME_INSET = 18;
const SMALL = 170;
const SMALL_SHOWN = 146;
const MEDIUM_WIDTH = 364;
const MEDIUM_SCALE = (FRAME_WIDTH - FRAME_INSET * 2) / MEDIUM_WIDTH;
const FRAME_HEIGHT = FRAME_INSET * 3 + SMALL_SHOWN + SMALL * MEDIUM_SCALE;

/** The numbers of the design boards; other currencies get smaller ones that read naturally. */
const sample =
  currency === 'VND'
    ? { monthTotal: 8_527_000, week: [286_000, 206_000, 257_000, 0, 194_000, 41_000, 125_000] }
    : { monthTotal: 1284.5, week: [97.9, 70.5, 88, 0, 66.4, 14, 42.8] };

/** Fixed sample data dated around `now`, so the month, weekdays and currency follow the person's settings. */
function sampleSource(now: Date): WidgetSource {
  const minor = (value: number) => Math.round(value * 10 ** decimals);
  return {
    pro: true,
    month: ymd(now).slice(0, 7),
    monthTotal: minor(sample.monthTotal),
    perDay: Object.fromEntries(sample.week.map((value, i) => [ymd(addDays(now, i - 6)), minor(value)])),
  };
}

/**
 * Both widget sizes on a sketch of the Home Screen, drawn in React Native from sample data. It never
 * reads the database, so it shows the data state with or without Pro and on any day of the month.
 */
export function WidgetPreview() {
  const dark = useColorScheme() === 'dark';
  const { width } = useWindowDimensions();
  const now = new Date();
  const props = propsAt(sampleSource(now), now);
  // Laid out at the design's width, then shrunk as a whole on phones narrower than the design.
  const scale = Math.min(1, (width - PAGE_INSET * 2) / FRAME_WIDTH);

  // The amounts are made up, so screen readers skip them; the note below the preview describes both sizes.
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.center}>
      <Scaled width={FRAME_WIDTH} height={FRAME_HEIGHT} scale={scale}>
        <View style={[styles.frame, { backgroundColor: dark ? '#3A352E' : '#DCD6CA' }]}>
          <View style={styles.top}>
            <Scaled width={SMALL} height={SMALL} scale={SMALL_SHOWN / SMALL}>
              <SmallWidget props={props} />
            </Scaled>
            <View style={styles.apps}>
              {[0, 1, 2, 3].map((i) => (
                <View
                  key={i}
                  style={[styles.app, { backgroundColor: dark ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.55)' }]}
                />
              ))}
            </View>
          </View>
          <Scaled width={MEDIUM_WIDTH} height={SMALL} scale={MEDIUM_SCALE}>
            <MediumWidget props={props} />
          </Scaled>
        </View>
      </Scaled>
    </View>
  );
}

/** Draws its child at its design size and shrinks it from the top left corner. */
function Scaled({ width, height, scale, children }: { width: number; height: number; scale: number; children: ReactNode }) {
  return (
    <View style={{ width: width * scale, height: height * scale }}>
      <View style={{ width, height, transform: [{ scale }], transformOrigin: 'left top' }}>{children}</View>
    </View>
  );
}

function SmallWidget({ props }: { props: WidgetProps }) {
  const theme = useTheme();
  return (
    <View style={[styles.widget, styles.small, { backgroundColor: theme.card }]}>
      <Summary props={props} medium={false} />
    </View>
  );
}

function MediumWidget({ props }: { props: WidgetProps }) {
  const theme = useTheme();
  const last = props.bars.length - 1;
  return (
    <View style={[styles.widget, styles.medium, { backgroundColor: theme.card }]}>
      <Summary props={props} medium />
      <View style={styles.side}>
        <View style={[styles.plus, { backgroundColor: theme.text }]}>
          <Icon ios="plus" android="add" size={12} color={theme.bg} />
        </View>
        <View style={styles.chart}>
          <View style={styles.bars}>
            {props.bars.map((height, i) => (
              <View key={i} style={styles.slot}>
                <View
                  style={[styles.bar, { height, backgroundColor: theme.text, opacity: i === last ? 1 : 0.22 }]}
                />
              </View>
            ))}
          </View>
          <View style={styles.days}>
            {props.days.map((day, i) => (
              <Text key={i} style={[styles.day, { color: i === last ? theme.text : theme.dim }]}>
                {day}
              </Text>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}

/** The month and today, as in the left column of both sizes. */
function Summary({ props, medium }: { props: WidgetProps; medium: boolean }) {
  const theme = useTheme();
  return (
    <View style={styles.summary}>
      <Text numberOfLines={1} style={[styles.label, { color: theme.dim }]}>
        {props.month}
      </Text>
      <Money value={props.total} symbol={medium ? 17 : 15} style={[medium ? styles.totalMedium : styles.total, { color: theme.text }]} />
      <View style={styles.grow} />
      <Text numberOfLines={1} style={[styles.label, { color: theme.dim }]}>
        {props.todayLabel}
      </Text>
      <Money value={props.today} symbol={13} style={[styles.today, { color: theme.text }]} />
    </View>
  );
}

function Money({ value, symbol, style }: { value: Amount; symbol: number; style: StyleProp<TextStyle> }) {
  const sign = (part: string) => (part ? <Text style={[styles.symbol, { fontSize: symbol }]}>{part}</Text> : null);
  return (
    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={style}>
      {sign(value.lead)}
      {value.num}
      {sign(value.trail)}
    </Text>
  );
}

const styles = StyleSheet.create({
  center: { alignSelf: 'center' },
  frame: { width: FRAME_WIDTH, padding: FRAME_INSET, borderRadius: 22, gap: FRAME_INSET },
  top: { flexDirection: 'row', alignItems: 'center', gap: 24 },
  apps: { width: 56 * 2 + 28, flexDirection: 'row', flexWrap: 'wrap', rowGap: 34, columnGap: 28 },
  app: { width: 56, height: 56, borderRadius: 14 },
  widget: { height: SMALL, padding: 16, borderRadius: 22 },
  small: { width: SMALL },
  medium: { width: MEDIUM_WIDTH, flexDirection: 'row', gap: 16 },
  summary: { flex: 1, minWidth: 0 },
  label: { fontSize: 13, lineHeight: 16, fontWeight: '600' },
  total: { marginTop: 4, fontSize: 24, lineHeight: 29, fontWeight: '700', letterSpacing: -0.6, fontVariant: ['tabular-nums'] },
  totalMedium: {
    marginTop: 4,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    letterSpacing: -0.8,
    fontVariant: ['tabular-nums'],
  },
  today: { marginTop: 2, fontSize: 17, lineHeight: 22, fontWeight: '600', fontVariant: ['tabular-nums'] },
  symbol: { fontWeight: '600', letterSpacing: 0 },
  grow: { flex: 1 },
  side: { width: 148, justifyContent: 'space-between' },
  plus: { width: 30, height: 30, borderRadius: 15, alignSelf: 'flex-end', alignItems: 'center', justifyContent: 'center' },
  chart: { gap: 6 },
  bars: { height: 62, flexDirection: 'row' },
  slot: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  bar: { width: 10, borderRadius: 3 },
  days: { flexDirection: 'row' },
  day: { flex: 1, textAlign: 'center', fontSize: 11, lineHeight: 13, fontWeight: '600' },
});
