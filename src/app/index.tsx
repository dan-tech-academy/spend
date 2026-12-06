import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInLeft,
  FadeInRight,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  ZoomIn,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedNumber } from '@/components/AnimatedNumber';
import { Avatar } from '@/components/Avatar';
import { BarChart } from '@/components/BarChart';
import { ExpenseRow } from '@/components/ExpenseRow';
import { Icon } from '@/components/Icon';
import { PressableScale } from '@/components/PressableScale';
import { Segmented } from '@/components/Segmented';
import { categories, type Category } from '@/lib/categories';
import { deleteExpense, type Expense, seed, useMonth } from '@/lib/db';
import { useUser } from '@/lib/firebase';
import { addMonths, dayLabel, daysInMonth, monthLabel, pad, t, ymd } from '@/lib/i18n';
import { formatMoney } from '@/lib/money';
import { spring, useTheme } from '@/lib/theme';

export default function Home() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const db = useSQLiteContext();
  const user = useUser();

  const [month, setMonth] = useState(() => addMonths(new Date(), 0));
  const [direction, setDirection] = useState(1);
  const [tab, setTab] = useState(0);
  const [day, setDay] = useState<number | null>(null);

  const now = new Date();
  const isCurrent = month.getFullYear() === now.getFullYear() && month.getMonth() === now.getMonth();
  const monthKey = `${month.getFullYear()}-${pad(month.getMonth() + 1)}`;
  const data = useMonth(month);

  const { total, perDay, groups } = useMemo(() => {
    const expenses = data?.expenses ?? [];
    const perDay = Array.from({ length: daysInMonth(month) }, () => 0);
    const groups: { date: string; total: number; items: Expense[] }[] = [];
    let total = 0;
    for (const e of expenses) {
      total += e.amount;
      perDay[Number(e.date.slice(8)) - 1] += e.amount;
      const last = groups[groups.length - 1];
      if (last?.date === e.date) {
        last.items.push(e);
        last.total += e.amount;
      } else {
        groups.push({ date: e.date, total: e.amount, items: [e] });
      }
    }
    return { total, perDay, groups };
  }, [data, month]);

  const shift = (n: number) => {
    setDirection(n);
    setDay(null);
    setMonth(addMonths(month, n));
  };

  const delta = data && data.previous > 0 ? Math.round(((total - data.previous) / data.previous) * 100) : null;
  const caption =
    day !== null
      ? dayLabel(`${monthKey}-${pad(day)}`)
      : delta !== null
        ? `${delta > 0 ? '+' : delta < 0 ? '−' : ''}${Math.abs(delta)}% ${t.vsLastMonth}`
        : ' ';
  const shownGroups = day === null ? groups : groups.filter((g) => g.date === `${monthKey}-${pad(day)}`);
  const shownTotal = day !== null ? perDay[day - 1] : total;
  const byCategory = useMemo(() => {
    const sums = new Map<string, number>();
    for (const g of shownGroups) for (const e of g.items) sums.set(e.category, (sums.get(e.category) ?? 0) + e.amount);
    return categories
      .map((c) => ({ category: c, total: sums.get(c.id) ?? 0 }))
      .filter((x) => x.total > 0)
      .sort((a, b) => b.total - a.total);
  }, [shownGroups]);
  const Enter = direction > 0 ? FadeInRight : FadeInLeft;

  return (
    <View style={[styles.screen, { backgroundColor: theme.bg }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 120, paddingHorizontal: 20 }}>
        <View style={styles.header}>
          <View style={styles.nav}>
            <PressableScale style={[styles.navButton, { backgroundColor: theme.fill }]} onPress={() => shift(-1)}>
              <Icon ios="chevron.left" android="chevron_left" size={15} color={theme.text} />
            </PressableScale>
            <Pressable style={styles.monthBox} onLongPress={__DEV__ ? () => seed(db) : undefined}>
              <Animated.Text
                key={monthKey}
                entering={Enter.duration(260)}
                numberOfLines={1}
                style={[styles.month, { color: theme.text }]}>
                {monthLabel(month)}
              </Animated.Text>
            </Pressable>
            <PressableScale
              disabled={isCurrent}
              style={[styles.navButton, { backgroundColor: theme.fill }]}
              onPress={() => shift(1)}>
              <Icon ios="chevron.right" android="chevron_right" size={15} color={theme.text} />
            </PressableScale>
          </View>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={t.settings}
            style={styles.navButton}
            onPress={() => router.push('/settings')}>
            <Avatar user={user} size={36} />
          </PressableScale>
        </View>

        <AnimatedNumber
          value={shownTotal}
          format={formatMoney}
          style={[styles.total, { color: theme.text }]}
        />
        <Text style={[styles.caption, { color: theme.dim }]}>{caption}</Text>

        <Animated.View key={monthKey} entering={Enter.duration(280)} style={styles.chart}>
          <BarChart values={perDay} today={isCurrent ? now.getDate() : null}
            last={isCurrent ? now.getDate() : perDay.length}
            selected={day} onSelect={setDay} />
        </Animated.View>

        <Segmented options={[t.days, t.categories]} index={tab} onChange={setTab} />

        {data && shownTotal === 0 ? (
          <Animated.Text entering={FadeIn.duration(300)} style={[styles.empty, { color: theme.dim }]}>
            {t.empty}
          </Animated.Text>
        ) : tab === 0 ? (
          <Animated.View key={`days-${monthKey}`} entering={FadeIn.duration(240)} style={styles.list}>
            {shownGroups.map((g) => (
              <Animated.View key={g.date} layout={LinearTransition.springify().damping(20)}>
                <View style={styles.groupHeader}>
                  <Text style={[styles.groupLabel, { color: theme.dim }]}>{dayLabel(g.date)}</Text>
                  <Text style={[styles.groupLabel, styles.tabular, { color: theme.dim }]}>{formatMoney(g.total)}</Text>
                </View>
                <View style={[styles.card, { backgroundColor: theme.card }]}>
                  {g.items.map((e) => (
                    <ExpenseRow
                      key={e.id}
                      expense={e}
                      onPress={() => router.push({ pathname: '/expense', params: { id: e.id } })}
                      onDelete={() => deleteExpense(db, e.id)}
                    />
                  ))}
                </View>
              </Animated.View>
            ))}
          </Animated.View>
        ) : (
          <Animated.View
            key={`cats-${monthKey}`}
            entering={FadeIn.duration(240)}
            style={[styles.card, styles.list, styles.categories, { backgroundColor: theme.card }]}>
            {byCategory.map((x, i) => (
              <CategoryRow key={x.category.id} category={x.category} total={x.total} ratio={x.total / byCategory[0].total} index={i} />
            ))}
          </Animated.View>
        )}
      </ScrollView>

      <Animated.View entering={ZoomIn.delay(200).springify().damping(16)} style={[styles.fabWrap, { bottom: insets.bottom + 16 }]}>
        <PressableScale
          to={0.9}
          accessibilityLabel="Add"
          style={[styles.fab, { backgroundColor: theme.text }]}
          onPress={() =>
            router.push({
              pathname: '/expense',
              params: day !== null ? { date: `${monthKey}-${pad(day)}` } : isCurrent ? {} : { date: ymd(month) },
            })
          }>
          <Icon ios="plus" android="add" size={26} color={theme.bg} />
        </PressableScale>
      </Animated.View>
    </View>
  );
}

function CategoryRow({ category, total, ratio, index }: { category: Category; total: number; ratio: number; index: number }) {
  const theme = useTheme();
  const width = useSharedValue(0);

  useEffect(() => {
    width.value = withDelay(index * 40, withSpring(ratio, spring));
  }, [ratio, index, width]);
  const bar = useAnimatedStyle(() => ({ width: `${Math.max(2, width.value * 100)}%` }));

  return (
    <Animated.View entering={FadeInDown.delay(index * 40).duration(260)} style={styles.categoryRow}>
      <View style={[styles.badge, { backgroundColor: `${category.color}22` }]}>
        <Icon ios={category.ios} android={category.android} size={18} color={category.color} />
      </View>
      <View style={styles.categoryBody}>
        <View style={styles.categoryLine}>
          <Text style={[styles.categoryName, { color: theme.text }]}>{category.name}</Text>
          <Text style={[styles.categoryName, styles.tabular, { color: theme.text }]}>{formatMoney(total)}</Text>
        </View>
        <View style={[styles.track, { backgroundColor: theme.fill }]}>
          <Animated.View style={[styles.trackFill, { backgroundColor: category.color }, bar]} />
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 44 },
  month: { fontSize: 20, fontWeight: '600', textAlign: 'center' },
  monthBox: { minWidth: 104, paddingHorizontal: 4, flexShrink: 1 },
  nav: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1, marginRight: 8 },
  navButton: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  total: { fontSize: 52, fontWeight: '700', letterSpacing: -1.5, marginTop: 28, fontVariant: ['tabular-nums'] },
  caption: { fontSize: 15, fontWeight: '500', marginTop: 2, height: 20 },
  chart: { marginTop: 28, marginBottom: 28 },
  list: { marginTop: 12 },
  empty: { textAlign: 'center', marginTop: 56, fontSize: 16, fontWeight: '500' },
  groupHeader: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 6, marginTop: 16, marginBottom: 8 },
  groupLabel: { fontSize: 14, fontWeight: '600' },
  tabular: { fontVariant: ['tabular-nums'] },
  card: { borderRadius: 22, overflow: 'hidden' },
  categories: { marginTop: 20, paddingVertical: 8 },
  categoryRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 14 },
  badge: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  categoryBody: { flex: 1, gap: 8 },
  categoryLine: { flexDirection: 'row', justifyContent: 'space-between' },
  categoryName: { fontSize: 16, fontWeight: '500' },
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  trackFill: { height: 6, borderRadius: 3 },
  fabWrap: { position: 'absolute', alignSelf: 'center' },
  fab: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
  },
});
