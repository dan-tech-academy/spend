import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { useColorScheme, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ReducedMotionConfig, ReduceMotion } from 'react-native-reanimated';

import { firstLaunch, Welcome } from '@/components/Welcome';
import { WidgetSync } from '@/components/WidgetSync';
import { AutoBackup } from '@/lib/auto-backup';
import { migrate } from '@/lib/db';
import { onUser } from '@/lib/firebase';
import { useReduceMotion } from '@/lib/motion';
import { identify } from '@/lib/pro';
import { useTheme } from '@/lib/theme';

// Keeps Home under a sheet opened straight from a link, such as the widget's spend://pro.
export const unstable_settings = { anchor: 'index' };

export default function RootLayout() {
  const theme = useTheme();
  const reduce = useReduceMotion();
  const [welcome, setWelcome] = useState(firstLaunch);
  useEffect(() => onUser((uid) => void identify(uid).catch(() => {})), []);
  const base = useColorScheme() === 'dark' ? DarkTheme : DefaultTheme;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: theme.bg }}>
      <ReducedMotionConfig mode={reduce ? ReduceMotion.Always : ReduceMotion.Never} />
      <SQLiteProvider databaseName="spend.db" onInit={migrate}>
        <AutoBackup />
        <WidgetSync />
        <ThemeProvider value={{ ...base, colors: { ...base.colors, background: theme.bg } }}>
          <View
            style={{ flex: 1 }}
            accessibilityElementsHidden={welcome}
            importantForAccessibility={welcome ? 'no-hide-descendants' : 'auto'}>
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.bg } }}>
              <Stack.Screen name="index" />
              <Stack.Screen
                name="expense"
                options={{
                  presentation: 'formSheet',
                  sheetAllowedDetents: [1],
                  sheetGrabberVisible: true,
                  sheetCornerRadius: 36,
                  contentStyle: { backgroundColor: theme.bg },
                }}
              />
              {/* A modal rather than a form sheet: Android form sheets cannot hold the nested stack. */}
              <Stack.Screen
                name="settings"
                options={{ presentation: 'modal', contentStyle: { backgroundColor: theme.bg } }}
              />
              <Stack.Screen
                name="pro"
                options={{
                  presentation: 'formSheet',
                  sheetAllowedDetents: 'fitToContents',
                  sheetGrabberVisible: true,
                  sheetCornerRadius: 36,
                  contentStyle: { backgroundColor: theme.bg },
                }}
              />
            </Stack>
          </View>
          {welcome && <Welcome onDone={() => setWelcome(false)} />}
          <StatusBar style="auto" />
        </ThemeProvider>
      </SQLiteProvider>
    </GestureHandlerRootView>
  );
}
