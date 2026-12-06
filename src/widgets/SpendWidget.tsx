import { Circle, HStack, Image, Link, RoundedRectangle, Spacer, Text, VStack, ZStack } from '@expo/ui/swift-ui';
import {
  containerBackground,
  font,
  foregroundStyle,
  frame,
  kerning,
  lineLimit,
  lineSpacing,
  minimumScaleFactor,
  type ModifierConfig,
  monospacedDigit,
  opacity,
  padding,
  privacySensitive,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

type Amount = { lead: string; num: string; trail: string };

/**
 * The shape of WidgetProps in src/lib/widget-data.ts. The iOS build bundles this file on its own and
 * empties every other import, so it cannot import that type; widget.ios.ts checks one against the other.
 */
type Props = {
  pro: boolean;
  month: string;
  total: Amount;
  today: Amount;
  empty: boolean;
  bars: number[];
  days: string[];
  todayLabel: string;
  unlock: string;
};

/**
 * Runs in the widget's own JavaScript runtime: no hooks, no imports, and nothing declared outside this
 * function exists there. So the colors and helpers live inside it, and every string and bar height
 * comes ready-made in the props.
 */
const SpendWidget = (props: Props, environment: WidgetEnvironment) => {
  'widget';
  // The colors of theme.ts.
  const dark = environment.colorScheme === 'dark';
  const card = dark ? '#1C1C1E' : '#FFFFFF';
  const text = dark ? '#FFFFFF' : '#0B0B0C';
  const dim = dark ? '#8E8E93' : '#8A8A8E';
  const fill = dark ? '#2C2C2E' : '#EBEBF0';
  const bg = dark ? '#000000' : '#F5F5F7';

  const medium = environment.widgetFamily === 'systemMedium';
  const locked = !props.pro;
  const last = props.bars.length - 1;
  // WidgetKit's default content margins already give the 16pt padding of the design.
  const stretch = frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'topLeading' });
  // The widget has a single widgetURL; only the + of the medium size opens something else.
  const root = [containerBackground(card, 'widget'), widgetURL(locked ? 'spend://pro' : 'spend://')];

  // A one-line label held to the design's line height.
  const label = (value: string, size: number, height: number, color: string) => (
    <Text modifiers={[font({ size, weight: 'semibold' }), foregroundStyle(color), lineLimit(1), frame({ height })]}>
      {value}
    </Text>
  );

  // Digits keep one width and a long amount shrinks rather than being cut; a locked phone hides it.
  const money = (
    value: Amount,
    size: number,
    height: number,
    weight: 'bold' | 'semibold',
    tracking: number,
    symbol: number,
    top: number,
  ) => {
    const sign = (part: string) =>
      part ? <Text modifiers={[font({ size: symbol, weight: 'semibold' })]}>{part}</Text> : null;
    return (
      <Text
        modifiers={[
          font({ size, weight }),
          kerning(tracking),
          monospacedDigit(),
          foregroundStyle(props.empty ? dim : text),
          lineLimit(1),
          minimumScaleFactor(0.6),
          frame({ height }),
          padding({ top }),
          privacySensitive(),
        ]}>
        {sign(value.lead)}
        <Text>{value.num}</Text>
        {sign(value.trail)}
      </Text>
    );
  };

  const column = (modifiers: ModifierConfig[]) =>
    locked ? (
      <VStack alignment="leading" spacing={0} modifiers={[stretch, ...modifiers]}>
        <ZStack modifiers={[frame({ width: 32, height: 32 })]}>
          <Circle modifiers={[foregroundStyle(fill)]} />
          <Image systemName="lock.fill" size={17} color={text} />
        </ZStack>
        <Spacer />
        {label('Spend Pro', 15, 20, text)}
        {/* Empty in the props built into the app, which cannot know the phone's language. */}
        {props.unlock ? (
          <Text
            modifiers={[
              font({ size: 13, weight: 'medium' }),
              foregroundStyle(dim),
              lineSpacing(1.5),
              padding({ top: 2 }),
            ]}>
            {props.unlock}
          </Text>
        ) : null}
      </VStack>
    ) : (
      <VStack alignment="leading" spacing={0} modifiers={[stretch, ...modifiers]}>
        {label(props.month, 13, 16, dim)}
        {medium ? money(props.total, 28, 34, 'bold', -0.8, 17, 4) : money(props.total, 24, 29, 'bold', -0.6, 15, 4)}
        <Spacer />
        {label(props.todayLabel, 13, 16, dim)}
        {money(props.today, 17, 22, 'semibold', 0, 13, 2)}
      </VStack>
    );

  if (!medium) return column(root);

  // Today is the last bar and label. Locked, the bars are faint shapes that stand for no data.
  const chart = (
    <VStack spacing={6} modifiers={locked ? [] : [privacySensitive()]}>
      <HStack alignment="bottom" spacing={0} modifiers={[frame({ height: 62 })]}>
        {props.bars.map((height, i) => (
          <RoundedRectangle
            key={i}
            cornerRadius={3}
            modifiers={[
              foregroundStyle(text),
              opacity(locked ? 0.12 : i === last ? 1 : 0.22),
              frame({ width: 10, height }),
              frame({ maxWidth: Infinity }),
            ]}
          />
        ))}
      </HStack>
      <HStack spacing={0}>
        {props.days.map((day, i) => (
          <Text
            key={i}
            modifiers={[
              font({ size: 11, weight: 'semibold' }),
              foregroundStyle(!locked && i === last ? text : dim),
              lineLimit(1),
              frame({ height: 13 }),
              frame({ maxWidth: Infinity, alignment: 'center' }),
            ]}>
            {day}
          </Text>
        ))}
      </HStack>
    </VStack>
  );

  return (
    <HStack alignment="top" spacing={16} modifiers={root}>
      {column([])}
      <VStack alignment="trailing" spacing={0} modifiers={[frame({ width: 148 }), frame({ maxHeight: Infinity })]}>
        {locked ? null : (
          <Link destination="spend://expense">
            <ZStack modifiers={[frame({ width: 30, height: 30 })]}>
              <Circle modifiers={[foregroundStyle(text)]} />
              <Image systemName="plus" modifiers={[font({ size: 12, weight: 'bold' }), foregroundStyle(bg)]} />
            </ZStack>
          </Link>
        )}
        <Spacer />
        {chart}
      </VStack>
    </HStack>
  );
};

/**
 * Shown before the app first runs, such as when someone without Pro adds the widget from the gallery.
 * The build embeds it, so it cannot follow the phone's language: its only words are the brand name.
 */
const initialProps: Props = {
  pro: false,
  month: '',
  total: { lead: '', num: '', trail: '' },
  today: { lead: '', num: '', trail: '' },
  empty: true,
  // The locked shapes of widget-data.ts.
  bars: [62, 45.8, 56.1, 4, 43.3, 12.3, 29.3],
  days: ['', '', '', '', '', '', ''],
  todayLabel: '',
  unlock: '',
};

export default createWidget('SpendWidget', SpendWidget, initialProps);
