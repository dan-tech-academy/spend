import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/lib/theme';

/** Bar heights as a share of half the mark: the four bars of the welcome screen. */
const bars = [0.5, 0.8, 0.62, 1];

/** The Spend Pro mark: four bars on the text color, the last one at full strength. */
export function ProMark({ size }: { size: number }) {
  const theme = useTheme();
  const width = Math.round(size * 0.12);

  return (
    <View
      style={[
        styles.mark,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.3),
          paddingBottom: size * 0.25,
          gap: Math.round(size / 16),
          backgroundColor: theme.text,
        },
      ]}>
      {bars.map((h, i) => (
        <View
          key={i}
          style={{
            width,
            height: (h * size) / 2,
            borderRadius: width / 2,
            backgroundColor: theme.bg,
            opacity: i < bars.length - 1 ? 0.45 : 1,
          }}
        />
      ))}
    </View>
  );
}

/** Marks what comes with Spend Pro; on the text color, so dark mode inverts it. */
export function ProPill() {
  const theme = useTheme();
  return (
    <View style={[styles.pill, { backgroundColor: theme.text }]}>
      <Text style={[styles.pillLabel, { color: theme.bg }]}>PRO</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  mark: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', flexShrink: 0 },
  pill: { height: 20, paddingHorizontal: 7, borderRadius: 6, justifyContent: 'center', flexShrink: 0 },
  pillLabel: { fontSize: 11, lineHeight: 13, fontWeight: '700', letterSpacing: 0.6 },
});
