import { StyleSheet, Text, View } from 'react-native';

import { decimalMark, decimals } from '@/lib/money';
import { useTheme } from '@/lib/theme';

import { Icon } from './Icon';
import { PressableScale } from './PressableScale';

const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', decimals === 0 ? '000' : '.', '0', 'back'];

export function Keypad({ onKey }: { onKey: (key: string) => void }) {
  const theme = useTheme();
  return (
    <View style={styles.grid}>
      {keys.map((key) => (
        <PressableScale
          key={key}
          to={0.86}
          style={styles.key}
          onPress={() => onKey(key)}
          onLongPress={key === 'back' ? () => onKey('clear') : undefined}>
          {key === 'back' ? (
            <Icon ios="delete.left" android="backspace" size={26} color={theme.text} />
          ) : (
            <Text style={[styles.label, { color: theme.text }]}>{key === '.' ? decimalMark : key}</Text>
          )}
        </PressableScale>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', height: 248, flexShrink: 1 },
  key: { width: '33.333%', height: '25%', alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 28, fontWeight: '500', fontVariant: ['tabular-nums'] },
});
