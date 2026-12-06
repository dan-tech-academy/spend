import { Stack } from 'expo-router';

import { useTheme } from '@/lib/theme';

/** Settings has pages of its own, so it is a modal with a stack inside. */
export default function SettingsLayout() {
  const theme = useTheme();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.bg } }} />;
}
