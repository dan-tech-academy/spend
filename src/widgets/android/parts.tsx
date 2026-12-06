// The widget library calls these components as plain functions while it builds the picture, outside
// React, so the React Compiler must not give them hooks.
'use no memo';

import { type ColorProp, FlexWidget, SvgWidget, TextWidget } from 'react-native-android-widget';

import type { Amount, WidgetProps } from '@/lib/widget-data';

/** What both sizes take: the props for this moment, the system theme and the widget's real width in dp. */
export type SpendProps = { props: WidgetProps; dark: boolean; width: number };

/** The colors of theme.ts. Widgets have no opacity, so the faded bars carry it in their color. */
export type Palette = {
  card: ColorProp;
  text: ColorProp;
  dim: ColorProp;
  fill: ColorProp;
  bg: ColorProp;
  /** Bars before today. */
  past: ColorProp;
  /** Bars of the locked widget. */
  shape: ColorProp;
};

const light: Palette = {
  card: '#FFFFFF',
  text: '#0B0B0C',
  dim: '#8A8A8E',
  fill: '#EBEBF0',
  bg: '#F5F5F7',
  past: 'rgba(11, 11, 12, 0.22)',
  shape: 'rgba(11, 11, 12, 0.12)',
};

const dark: Palette = {
  card: '#1C1C1E',
  text: '#FFFFFF',
  dim: '#8E8E93',
  fill: '#2C2C2E',
  bg: '#000000',
  past: 'rgba(255, 255, 255, 0.22)',
  shape: 'rgba(255, 255, 255, 0.12)',
};

export function palette(isDark: boolean) {
  return isDark ? dark : light;
}

/** Where the content opens: the app, or the Spend Pro sheet while locked. */
export function openUri(props: WidgetProps) {
  return props.pro ? 'spend://' : 'spend://pro';
}

// Material Symbols Rounded, weight 600 (lock filled), in their 960-unit grid.
const LOCK =
  'M246.78-62.48q-43.72 0-74.86-31.14-31.14-31.13-31.14-74.86v-386.43q0-43.73 31.14-74.87 31.14-31.13 74.86-31.13h24.74v-63.61q0-87.52 60.76-148.85T480-934.7q86.96 0 147.72 61.33 60.76 61.33 60.76 148.85v63.61h24.74q43.72 0 74.86 31.13 31.14 31.14 31.14 74.87v386.43q0 43.73-31.14 74.86-31.14 31.14-74.86 31.14H246.78ZM536.5-305.2q23.5-23.5 23.5-56.5t-23.5-56.5Q513-441.7 480-441.7t-56.5 23.5Q400-394.7 400-361.7t23.5 56.5q23.5 23.5 56.5 23.5t56.5-23.5ZM377.52-660.91h204.96v-63.61q0-43.41-29.63-73.79Q523.22-828.7 480-828.7t-72.85 30.39q-29.63 30.38-29.63 73.79v63.61Z';
const PLUS =
  'M427-427H233.78q-22.08 0-37.54-15.46-15.46-15.45-15.46-37.54t15.46-37.54Q211.7-533 233.78-533H427v-193.22q0-22.08 15.46-37.54 15.45-15.46 37.54-15.46t37.54 15.46Q533-748.3 533-726.22V-533h193.22q22.08 0 37.54 15.46 15.46 15.45 15.46 37.54t-15.46 37.54Q748.3-427 726.22-427H533v193.22q0 22.08-15.46 37.54-15.45 15.46-37.54 15.46t-37.54-15.46Q427-211.7 427-233.78V-427Z';

function icon(path: string, color: ColorProp) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 -960 960 960"><path fill="${color}" d="${path}"/></svg>`;
}

type Look = { size: number; height: number; weight: '500' | '600' | '700' };

const LABEL: Look = { size: 13, height: 16, weight: '600' };
const DAY: Look = { size: 11, height: 13, weight: '600' };
const BRAND: Look = { size: 15, height: 20, weight: '600' };

/**
 * One line at the design's fixed size: like the iOS widget, it ignores the system font size, which the
 * fixed layout could not hold.
 */
function Line({ text, look, color, top = 0 }: { text: string; look: Look; color: ColorProp; top?: number }) {
  return (
    <TextWidget
      text={text}
      maxLines={1}
      truncate="END"
      allowFontScaling={false}
      style={{ marginTop: top, fontSize: look.size, lineHeight: look.height, fontWeight: look.weight, color }}
    />
  );
}

/** Takes the free height of a column. */
function Spacer() {
  return <FlexWidget style={{ flex: 1 }} />;
}

type MoneyLook = Look & { weight: '600' | '700'; tracking: number; symbol: number };

export const TOTAL_SMALL: MoneyLook = { size: 24, height: 29, weight: '700', tracking: -0.6, symbol: 15 };
export const TOTAL_MEDIUM: MoneyLook = { size: 28, height: 34, weight: '700', tracking: -0.8, symbol: 17 };
const TODAY: MoneyLook = { size: 17, height: 22, weight: '600', tracking: 0, symbol: 13 };

/** As on iOS, a long amount shrinks down to this much rather than being cut. */
const MIN_SCALE = 0.6;

/**
 * Rough width in em of text in the system font. The widget is a picture drawn without measuring text, so the
 * shrink is worked out beforehand: digits are tabular, separators and spaces narrow, anything else errs wide.
 */
function ems(text: string) {
  let sum = 0;
  for (const char of text) sum += /\d/.test(char) ? 0.58 : /[\s.,'’]/.test(char) ? 0.28 : 0.62;
  return sum;
}

/** An amount on one line within `width` dp, with its currency symbol smaller on the same baseline. */
function Money({ value, look, width, color, top }: { value: Amount; look: MoneyLook; width: number; color: ColorProp; top: number }) {
  const natural = ems(value.num) * look.size + value.num.length * look.tracking + ems(value.lead + value.trail) * look.symbol;
  const scale = natural > 0 ? Math.min(1, Math.max(MIN_SCALE, width / natural)) : 1;
  const sign = (part: string) =>
    part ? (
      <TextWidget
        text={part}
        allowFontScaling={false}
        style={{ fontSize: look.symbol * scale, fontWeight: '600', color }}
      />
    ) : null;
  // Bottom gravity in a row also lines the texts up on their baselines.
  return (
    <FlexWidget style={{ marginTop: top, flexDirection: 'row', alignItems: 'flex-end' }}>
      {sign(value.lead)}
      <TextWidget
        text={value.num}
        maxLines={1}
        truncate="END"
        allowFontScaling={false}
        style={{
          fontSize: look.size * scale,
          lineHeight: look.height * scale,
          fontWeight: look.weight,
          letterSpacing: look.tracking * scale,
          color,
        }}
      />
      {sign(value.trail)}
    </FlexWidget>
  );
}

/** The month and today, the left column of both sizes; `width` is the column's own. */
export function Summary({ props, colors, total, width }: { props: WidgetProps; colors: Palette; total: MoneyLook; width: number }) {
  const amount = props.empty ? colors.dim : colors.text;
  return (
    <FlexWidget style={{ width: 'match_parent', height: 'match_parent' }}>
      <Line text={props.month} look={LABEL} color={colors.dim} />
      <Money value={props.total} look={total} width={width} color={amount} top={4} />
      <Spacer />
      <Line text={props.todayLabel} look={LABEL} color={colors.dim} />
      <Money value={props.today} look={TODAY} width={width} color={amount} top={2} />
    </FlexWidget>
  );
}

/** The left column without Pro: no amounts, only the lock and what unlocks it. */
export function Locked({ props, colors }: { props: WidgetProps; colors: Palette }) {
  return (
    <FlexWidget style={{ width: 'match_parent', height: 'match_parent' }}>
      <FlexWidget
        style={{
          width: 32,
          height: 32,
          borderRadius: 16,
          backgroundColor: colors.fill,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <SvgWidget svg={icon(LOCK, colors.text)} style={{ width: 17, height: 17 }} />
      </FlexWidget>
      <Spacer />
      <Line text="Spend Pro" look={BRAND} color={colors.text} />
      {props.unlock ? (
        <TextWidget
          text={props.unlock}
          maxLines={3}
          truncate="END"
          allowFontScaling={false}
          style={{ marginTop: 2, fontSize: 13, lineHeight: 17, fontWeight: '500', color: colors.dim }}
        />
      ) : null}
    </FlexWidget>
  );
}

/** The round + of the medium size. */
export function Plus({ colors }: { colors: Palette }) {
  return (
    <FlexWidget
      style={{
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: colors.text,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <SvgWidget svg={icon(PLUS, colors.bg)} style={{ width: 16, height: 16 }} />
    </FlexWidget>
  );
}

/** The last 7 days, today last. Locked, the bars are faint shapes that stand for no data. */
export function Chart({ props, colors }: { props: WidgetProps; colors: Palette }) {
  const last = props.bars.length - 1;
  const bar = (i: number) => (!props.pro ? colors.shape : i === last ? colors.text : colors.past);
  // Each day is one slot of equal width holding its bar and label, so the two always line up.
  return (
    <FlexWidget style={{ width: 'match_parent', flexDirection: 'row' }}>
      {props.bars.map((height, i) => (
        <FlexWidget key={i} style={{ flex: 1, width: 0, alignItems: 'center' }}>
          <FlexWidget style={{ height: 62, justifyContent: 'flex-end' }}>
            <FlexWidget style={{ width: 10, height, borderRadius: 3, backgroundColor: bar(i) }} />
          </FlexWidget>
          <Line text={props.days[i]} look={DAY} color={props.pro && i === last ? colors.text : colors.dim} top={6} />
        </FlexWidget>
      ))}
    </FlexWidget>
  );
}
