import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import type { UserSnapshot } from '@/lib/firebase';
import { localeTag } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';

import { Icon } from './Icon';

type Props = { user: UserSnapshot | null; size: number };

/** First letter of the name, or of the email when there is no name. */
function initial(user: UserSnapshot) {
  const source = user.displayName?.trim() || user.email?.trim() || '';
  const first = Array.from(source)[0];
  return first ? first.toLocaleUpperCase(localeTag) : null;
}

/** The account photo, else its initial on gray, else the person icon used while signed out. */
export function Avatar({ user, size }: Props) {
  const theme = useTheme();
  // Remembers the URL that failed, so a new photo is tried again.
  const [failed, setFailed] = useState<string | null>(null);
  const round = { width: size, height: size, borderRadius: size / 2 };
  const glyph = Math.round(size * 0.42);
  const photo = user?.photoURL && user.photoURL !== failed ? user.photoURL : null;
  const letter = user ? initial(user) : null;

  if (photo) {
    return (
      <Image
        source={{ uri: photo }}
        onError={() => setFailed(photo)}
        style={[round, { backgroundColor: theme.monogram }]}
      />
    );
  }
  if (letter) {
    return (
      <View style={[round, styles.center, { backgroundColor: theme.monogram }]}>
        <Text style={[styles.letter, { fontSize: glyph }]}>{letter}</Text>
      </View>
    );
  }
  return (
    <View style={[round, styles.center, { backgroundColor: theme.fill }]}>
      <Icon ios="person.fill" android="person" size={glyph} color={theme.text} />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  letter: { color: '#FFFFFF', fontWeight: '600' },
});
