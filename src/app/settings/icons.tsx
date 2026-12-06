import { router } from 'expo-router';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CategoryBadge, useIconSet } from '@/components/CategoryIcon';
import { PressableScale } from '@/components/PressableScale';
import { ProPill } from '@/components/ProMark';
import { Grabber, Note, PageHeader, Radio } from '@/components/Settings';
import { categories } from '@/lib/categories';
import { iconSetIds, iconSets } from '@/lib/category-sets';
import { t } from '@/lib/i18n';
import { type IconSetId, setPref } from '@/lib/prefs';
import { usePro } from '@/lib/pro';
import { useTheme } from '@/lib/theme';

/** Every set can be previewed; only Pro can pick one, and without it the default set shows as picked. */
export default function IconSets() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const pro = usePro();
  const current = useIconSet();

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          // Same frame as the Settings page this one is pushed from.
          paddingTop: (Platform.OS === 'ios' ? 0 : insets.top) + 24,
          paddingHorizontal: 20,
          paddingBottom: insets.bottom + 34,
        }}>
        <PageHeader title={t.iconSet} />
        <Text style={[styles.lead, { color: theme.dim }]}>{t.iconSetLead}</Text>
        <View style={styles.cards}>
          {iconSetIds.map((id) => (
            <SetCard key={id} id={id} selected={id === current} pro={pro} />
          ))}
        </View>
        {pro ? (
          <Note>{t.iconSetNote}</Note>
        ) : (
          <>
            <Note>{t.iconSetLocked}</Note>
            <PressableScale
              to={0.97}
              accessibilityRole="button"
              onPress={() => router.push('/pro')}
              style={[styles.unlock, { backgroundColor: theme.text }]}>
              <Text style={[styles.unlockLabel, { color: theme.bg }]}>{t.unlockPro}</Text>
            </PressableScale>
          </>
        )}
      </ScrollView>
      {Platform.OS === 'ios' && <Grabber />}
    </View>
  );
}

/** One set: its name, the selection mark or PRO, and the ten categories drawn in it. */
function SetCard({ id, selected, pro }: { id: IconSetId; selected: boolean; pro: boolean }) {
  const theme = useTheme();
  const set = iconSets[id];
  const locked = !pro && id !== 'def';
  const style = [styles.card, { backgroundColor: theme.card, borderColor: selected ? theme.text : 'transparent' }];
  const content = (
    <>
      <View style={styles.cardTop}>
        <View style={styles.cardText}>
          <Text style={[styles.cardName, { color: theme.text }]}>{set.name}</Text>
          <Text style={[styles.cardSub, { color: theme.dim }]}>{set.sub}</Text>
        </View>
        {locked ? <ProPill /> : <Radio selected={selected} />}
      </View>
      <View style={styles.chips}>
        {categories.map((c) => (
          <CategoryBadge key={c.id} id={c.id} size={28} set={id} />
        ))}
      </View>
    </>
  );

  // Without Pro the default card only shows the set in use; a tap must not overwrite the saved choice.
  if (!pro && !locked) {
    return (
      <View accessible accessibilityRole="radio" accessibilityState={{ checked: selected }} style={style}>
        {content}
      </View>
    );
  }
  return (
    <PressableScale
      to={0.98}
      accessibilityRole={locked ? 'button' : 'radio'}
      accessibilityState={locked ? undefined : { checked: selected }}
      onPress={locked ? () => router.push('/pro') : () => setPref('iconSet', id)}
      style={style}>
      {content}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  lead: { fontSize: 15, lineHeight: 20, fontWeight: '500', marginHorizontal: 6, marginBottom: 16 },
  cards: { gap: 10 },
  // The 2pt border is always there, so picking a set never shifts the content; the padding makes up for it.
  card: { borderRadius: 22, borderWidth: 2, paddingTop: 12, paddingHorizontal: 14, paddingBottom: 14 },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  cardText: { flex: 1, minWidth: 0, gap: 2 },
  cardName: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  cardSub: { fontSize: 13, lineHeight: 18, fontWeight: '500' },
  chips: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  unlock: { height: 56, marginTop: 16, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  unlockLabel: { fontSize: 17, lineHeight: 20, fontWeight: '600' },
});
