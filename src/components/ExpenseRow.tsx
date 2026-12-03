import * as Haptics from 'expo-haptics';
import { StyleSheet, Text, View } from 'react-native';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { FadeOut, LinearTransition } from 'react-native-reanimated';

import { category } from '@/lib/categories';
import type { Expense } from '@/lib/db';
import { formatMoney } from '@/lib/money';
import { useTheme } from '@/lib/theme';

import { Icon } from './Icon';
import { PressableScale } from './PressableScale';

type Props = { expense: Expense; onPress: () => void; onDelete: () => void };

export function ExpenseRow({ expense, onPress, onDelete }: Props) {
  const theme = useTheme();
  const cat = category(expense.category);

  return (
    <Animated.View exiting={FadeOut.duration(180)} layout={LinearTransition.springify().damping(20)}>
      <Swipeable
        friction={1.6}
        overshootRight={false}
        renderRightActions={() => (
          <PressableScale
            style={styles.action}
            onPress={() => {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
              onDelete();
            }}>
            <View style={[styles.trash, { backgroundColor: theme.danger }]}>
              <Icon ios="trash.fill" android="delete" size={18} color="#fff" />
            </View>
          </PressableScale>
        )}>
        <PressableScale to={0.98} haptic={false} onPress={onPress} style={[styles.row, { backgroundColor: theme.card }]}>
          <View style={[styles.badge, { backgroundColor: `${cat.color}22` }]}>
            <Icon ios={cat.ios} android={cat.android} size={18} color={cat.color} />
          </View>
          <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
            {expense.note || cat.name}
          </Text>
          <Text style={[styles.amount, { color: theme.text }]}>{formatMoney(expense.amount)}</Text>
        </PressableScale>
      </Swipeable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, height: 64, gap: 14 },
  badge: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontSize: 16, fontWeight: '500' },
  amount: { fontSize: 16, fontWeight: '600', fontVariant: ['tabular-nums'] },
  action: { width: 72, alignItems: 'center', justifyContent: 'center' },
  trash: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
});
