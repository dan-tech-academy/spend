import { router } from 'expo-router';
import type { AndroidSymbol } from 'expo-symbols';
import { Children, Fragment, type ReactNode } from 'react';
import { ActivityIndicator, type StyleProp, StyleSheet, Switch, Text, View, type ViewStyle } from 'react-native';
import type { SFSymbol } from 'sf-symbols-typescript';

import { t } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';

import { Icon } from './Icon';
import { PressableScale } from './PressableScale';
import { ProPill } from './ProMark';

export type Glyph = { ios: SFSymbol; android: AndroidSymbol };

/** A titled group of the Settings sheet. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View>
      <Text style={[styles.sectionTitle, { color: theme.dim }]}>{title}</Text>
      {children}
    </View>
  );
}

/** Rows on one rounded card, with an inset hairline between each pair. */
export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const theme = useTheme();
  const rows = Children.toArray(children);
  return (
    <View style={[styles.card, { backgroundColor: theme.card }, style]}>
      {rows.map((row, i) => (
        <Fragment key={i}>
          {i > 0 && <View style={[styles.separator, { backgroundColor: theme.hairline }]} />}
          {row}
        </Fragment>
      ))}
    </View>
  );
}

type RowProps = {
  icon: Glyph;
  label: string;
  sub?: string;
  /** Current choice, shown in dim text on the right. */
  value?: string;
  pro?: boolean;
  chevron?: boolean;
  toggle?: { value: boolean; onChange: (value: boolean) => void };
  danger?: boolean;
  /** Shows a spinner on the right while the row's task runs; the row stays undimmed and takes no taps. */
  busy?: boolean;
  disabled?: boolean;
  onPress?: () => void;
};

/** A Settings row; the right-hand parts are optional and can be combined. */
export function Row({ icon, label, sub, value, pro, chevron, toggle, danger, busy, disabled, onPress }: RowProps) {
  const theme = useTheme();
  const tint = danger ? theme.danger : theme.text;
  const content = (
    <>
      <View style={[styles.iconBox, { backgroundColor: theme.fill }]}>
        <Icon ios={icon.ios} android={icon.android} size={18} color={tint} />
      </View>
      <View style={styles.body}>
        <Text numberOfLines={1} style={[styles.label, { color: tint }]}>
          {label}
        </Text>
        {sub ? (
          <Text numberOfLines={1} style={[styles.sub, { color: theme.dim }]}>
            {sub}
          </Text>
        ) : null}
      </View>
      {value !== undefined || pro || chevron || toggle || busy ? (
        <View style={styles.trailing}>
          {value !== undefined && <Text style={[styles.value, { color: theme.dim }]}>{value}</Text>}
          {pro && <ProPill />}
          {busy && <ActivityIndicator color={theme.text} />}
          {chevron && <Chevron />}
          {toggle && (
            <Switch
              accessibilityLabel={label}
              value={toggle.value}
              onValueChange={toggle.onChange}
              disabled={disabled}
            />
          )}
        </View>
      ) : null}
    </>
  );
  const rowStyle = [styles.row, { height: sub ? 58 : 48 }];

  if (busy) {
    return (
      <View style={rowStyle} accessible accessibilityState={{ busy }}>
        {content}
      </View>
    );
  }
  if (!onPress) return <View style={rowStyle}>{content}</View>;
  return (
    <PressableScale
      to={0.98}
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={rowStyle}>
      {content}
    </PressableScale>
  );
}

type Tile = {
  icon: Glyph;
  label: string;
  pro?: boolean;
  /** Shows a spinner in place of the icon and label while its task runs. */
  busy?: boolean;
  disabled?: boolean;
  onPress: () => void;
};

/** Two actions of equal weight side by side, split by a vertical hairline. */
export function SplitRow({ tiles }: { tiles: [Tile, Tile] }) {
  const theme = useTheme();
  return (
    <View style={styles.split}>
      {tiles.map((tile, i) => (
        <Fragment key={tile.label}>
          {i > 0 && <View style={[styles.splitLine, { backgroundColor: theme.hairline }]} />}
          <PressableScale
            to={0.97}
            accessibilityRole="button"
            accessibilityLabel={tile.label}
            accessibilityState={{ busy: tile.busy, disabled: tile.disabled }}
            disabled={tile.disabled}
            onPress={tile.onPress}
            style={styles.tile}>
            {tile.busy ? (
              <ActivityIndicator color={theme.text} />
            ) : (
              <>
                <Icon ios={tile.icon.ios} android={tile.icon.android} size={20} color={theme.text} />
                <Text numberOfLines={1} style={[styles.tileLabel, { color: theme.text }]}>
                  {tile.label}
                </Text>
                {tile.pro && <ProPill />}
              </>
            )}
          </PressableScale>
        </Fragment>
      ))}
    </View>
  );
}

export function Chevron() {
  const theme = useTheme();
  return <Icon ios="chevron.right" android="chevron_right" size={12} color={theme.dim} />;
}

/** Dim footnote under a card. */
export function Note({ children }: { children: ReactNode }) {
  const theme = useTheme();
  return <Text style={[styles.note, { color: theme.dim }]}>{children}</Text>;
}

/** Selection mark of a choice list: a ring, or a filled disc with a tick when chosen. */
export function Radio({ selected }: { selected: boolean }) {
  const theme = useTheme();
  if (!selected) return <View style={[styles.radio, styles.radioRing, { borderColor: theme.faint }]} />;
  return (
    <View style={[styles.radio, { backgroundColor: theme.text }]}>
      <Icon ios="checkmark" android="check" size={11} color={theme.bg} />
    </View>
  );
}

/** Top of a page inside Settings: a round back button and the centered title. */
export function PageHeader({ title }: { title: string }) {
  const theme = useTheme();
  return (
    <View style={styles.pageHeader}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={t.back}
        onPress={() => router.back()}
        style={[styles.back, { backgroundColor: theme.fill }]}>
        <Icon ios="chevron.left" android="chevron_left" size={15} color={theme.text} />
      </PressableScale>
      <Text accessibilityRole="header" numberOfLines={1} style={[styles.pageTitle, { color: theme.text }]}>
        {title}
      </Text>
    </View>
  );
}

/** Drag handle drawn to match the design; the iOS page sheet has none of its own. */
export function Grabber() {
  const theme = useTheme();
  return <View style={[styles.grabber, { backgroundColor: theme.grabber }]} />;
}

const styles = StyleSheet.create({
  sectionTitle: { fontSize: 14, lineHeight: 17, fontWeight: '600', marginTop: 16, marginBottom: 8, paddingHorizontal: 6 },
  card: { borderRadius: 22, overflow: 'hidden' },
  separator: { height: 0.5, marginLeft: 58 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16 },
  iconBox: { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, minWidth: 0, gap: 1 },
  label: { fontSize: 16, lineHeight: 20, fontWeight: '500' },
  sub: { fontSize: 13, lineHeight: 17, fontWeight: '500' },
  trailing: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 0 },
  value: { fontSize: 15, lineHeight: 20, fontWeight: '500' },
  split: { flexDirection: 'row' },
  splitLine: { width: 0.5 },
  tile: {
    flex: 1,
    minWidth: 0,
    height: 48,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  tileLabel: { flexShrink: 1, fontSize: 16, lineHeight: 20, fontWeight: '500' },
  note: { fontSize: 13, lineHeight: 18, fontWeight: '500', marginTop: 8, marginHorizontal: 6 },
  radio: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  radioRing: { borderWidth: 2 },
  pageHeader: { height: 44, marginTop: -4, marginBottom: 12, justifyContent: 'center' },
  back: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  pageTitle: {
    position: 'absolute',
    left: 48,
    right: 48,
    top: 11,
    textAlign: 'center',
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600',
  },
  grabber: {
    position: 'absolute',
    top: 9,
    alignSelf: 'center',
    width: 36,
    height: 5,
    borderRadius: 2.5,
    pointerEvents: 'none',
  },
});
