import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CategoryGlyph, useCategoryLook } from '@/components/CategoryIcon';
import { Icon } from '@/components/Icon';
import { Keypad } from '@/components/Keypad';
import { PressableScale } from '@/components/PressableScale';
import { categories } from '@/lib/categories';
import { deleteExpense, getExpense, saveExpense } from '@/lib/db';
import { haptic } from '@/lib/haptics';
import { addDays, dayLabel, parseYmd, t, ymd } from '@/lib/i18n';
import { currencySymbol, entryToMinor, formatEntry, minorToEntry, pressKey } from '@/lib/money';
import { spring, useTheme } from '@/lib/theme';

export default function ExpenseSheet() {
  const theme = useTheme();
  const look = useCategoryLook();
  const insets = useSafeAreaInsets();
  const db = useSQLiteContext();
  const params = useLocalSearchParams<{ id?: string; date?: string }>();
  const [existing] = useState(() => (params.id ? getExpense(db, Number(params.id)) : null));

  const today = ymd(new Date());
  const [entry, setEntry] = useState(existing ? minorToEntry(existing.amount) : '');
  const [categoryId, setCategoryId] = useState(existing?.category ?? categories[0].id);
  const [note, setNote] = useState(existing?.note ?? '');
  const [date, setDate] = useState(existing?.date ?? (params.date && params.date < today ? params.date : today));

  const amount = entryToMinor(entry);
  const bump = useSharedValue(1);
  const amountStyle = useAnimatedStyle(() => ({ transform: [{ scale: bump.value }] }));

  const onKey = (key: string) => {
    const next = key === 'clear' ? '' : pressKey(entry, key);
    if (next === entry) {
      haptic.warning();
      return;
    }
    setEntry(next);
    bump.set(withSequence(withTiming(1.06, { duration: 70 }), withSpring(1, spring)));
  };

  const save = async () => {
    await saveExpense(db, { id: existing?.id, amount, category: categoryId, note: note.trim(), date });
    haptic.success();
    router.back();
  };

  const remove = async () => {
    if (!existing) return;
    router.back();
    await deleteExpense(db, existing.id);
  };

  return (
    <View style={[styles.sheet, { backgroundColor: theme.bg, paddingBottom: insets.bottom + 12 }]}>
      <View style={styles.top}>
        <View style={styles.side} />
        <View style={styles.date}>
          <PressableScale hitSlop={12} onPress={() => setDate(ymd(addDays(parseYmd(date), -1)))}>
            <Icon ios="chevron.left" android="chevron_left" size={14} color={theme.dim} />
          </PressableScale>
          <Text style={[styles.dateLabel, { color: theme.text }]}>{dayLabel(date)}</Text>
          <PressableScale
            hitSlop={12}
            disabled={date >= today}
            onPress={() => setDate(ymd(addDays(parseYmd(date), 1)))}>
            <Icon ios="chevron.right" android="chevron_right" size={14} color={theme.dim} />
          </PressableScale>
        </View>
        <View style={styles.side}>
          {existing && (
            <PressableScale hitSlop={12} accessibilityLabel="Delete" onPress={remove}>
              <Icon ios="trash" android="delete" size={20} color={theme.danger} />
            </PressableScale>
          )}
        </View>
      </View>

      <View style={styles.amountWrap}>
        <Animated.Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={[styles.amount, { color: amount > 0 ? theme.text : theme.faint }, amountStyle]}>
          {formatEntry(entry)}
          <Text style={styles.symbol}> {currencySymbol}</Text>
        </Animated.Text>
      </View>

      <View style={styles.categories}>
        {categories.map((c) => {
          const active = c.id === categoryId;
          const paint = look.pick(c.id, active);
          return (
            <PressableScale key={c.id} style={styles.category} onPress={() => setCategoryId(c.id)}>
              <View style={[styles.categoryIcon, { backgroundColor: paint.bg }]}>
                <CategoryGlyph set={look.set} id={c.id} size={look.size(52)} color={paint.fg} />
              </View>
              <Text style={[styles.categoryName, { color: active ? theme.text : theme.dim }]} numberOfLines={1}>
                {c.name}
              </Text>
            </PressableScale>
          );
        })}
      </View>

      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder={t.note}
        placeholderTextColor={theme.dim}
        returnKeyType="done"
        maxLength={60}
        style={[styles.note, { backgroundColor: theme.fill, color: theme.text }]}
      />

      <Keypad onKey={onKey} />

      <PressableScale
        to={0.97}
        haptic={false}
        disabled={amount <= 0}
        onPress={save}
        style={[styles.save, { backgroundColor: theme.text }]}>
        <Text style={[styles.saveLabel, { color: theme.bg }]}>{t.save}</Text>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, paddingTop: 28 },
  top: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 24, height: 36 },
  side: { width: 40, alignItems: 'flex-end' },
  date: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16 },
  dateLabel: { fontSize: 16, fontWeight: '600', minWidth: 96, textAlign: 'center' },
  amountWrap: { flex: 1, minHeight: 64, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  amount: { fontSize: 60, fontWeight: '700', letterSpacing: -1.5, fontVariant: ['tabular-nums'] },
  symbol: { fontSize: 30, fontWeight: '600', letterSpacing: 0 },
  categories: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12, rowGap: 14 },
  category: { width: '20%', alignItems: 'center', gap: 6 },
  categoryIcon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  categoryName: { fontSize: 12, fontWeight: '500' },
  note: { marginHorizontal: 20, marginTop: 20, marginBottom: 8, height: 48, borderRadius: 16, paddingHorizontal: 16, fontSize: 16 },
  save: { marginHorizontal: 20, marginTop: 8, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  saveLabel: { fontSize: 17, fontWeight: '600' },
});
