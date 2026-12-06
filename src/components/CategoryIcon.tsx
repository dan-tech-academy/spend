import { memo } from 'react';
import { StyleSheet, useColorScheme, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { category, type CategoryId } from '@/lib/categories';
import { GLYPHS } from '@/lib/category-glyphs';
import { categoryLook, type ChipSize, iconSets } from '@/lib/category-sets';
import { type IconSetId, usePrefs } from '@/lib/prefs';
import { usePro } from '@/lib/pro';
import { useTheme } from '@/lib/theme';

import { Icon } from './Icon';

/** The set in use. Without Pro it is the default one, but the choice stays saved for when Pro is back. */
export function useIconSet(): IconSetId {
  const pro = usePro();
  const { iconSet } = usePrefs();
  return pro ? iconSet : 'def';
}

/** Category colours and sizes of the set in use, or of `preview` when given. */
export function useCategoryLook(preview?: IconSetId) {
  const current = useIconSet();
  const dark = useColorScheme() === 'dark';
  const theme = useTheme();
  return categoryLook(preview ?? current, dark, theme);
}

type GlyphProps = { set: IconSetId; id: CategoryId; size: number; color: string };

/** A category icon in one set; memoized, since a long month draws many of them. */
export const CategoryGlyph = memo(function CategoryGlyph({ set, id, size, color }: GlyphProps) {
  const style = iconSets[set].glyphs;
  if (!style) {
    const { ios, android } = category(id);
    return <Icon ios={ios} android={android} size={size} color={color} />;
  }
  const { box, paths } = GLYPHS[style][id];
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${box} ${box}`}>
      {paths.map((p, i) => (
        <Path
          key={i}
          d={p.d}
          fill={p.fill ?? color}
          opacity={p.opacity}
          fillRule={p.evenOdd ? 'evenodd' : 'nonzero'}
        />
      ))}
    </Svg>
  );
});

type BadgeProps = {
  id: CategoryId;
  size: ChipSize;
  /** Shows this set instead of the one in use, as the Icon sets page does. */
  set?: IconSetId;
};

/** A round category chip with its icon, in the colours of the set. */
export const CategoryBadge = memo(function CategoryBadge({ id, size, set }: BadgeProps) {
  const look = useCategoryLook(set);
  return (
    <View style={[styles.chip, { width: size, height: size, borderRadius: size / 2, backgroundColor: look.chip(id) }]}>
      <CategoryGlyph set={look.set} id={id} size={look.size(size)} color={look.glyph(id)} />
    </View>
  );
});

const styles = StyleSheet.create({
  chip: { alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
});
