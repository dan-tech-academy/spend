// Registers the app. Nothing renders until this whole file has run, so the handler below is in time.
import 'expo-router/entry';
import { Platform } from 'react-native';

// Required in this branch rather than imported: imports are hoisted, so the Android-only library would load
// on iOS too. Platform.OS is inlined in production builds, which drops the branch from the iOS bundle.
if (Platform.OS === 'android') {
  /* eslint-disable @typescript-eslint/no-require-imports */
  const { registerWidgetTaskHandler } =
    require('react-native-android-widget') as typeof import('react-native-android-widget');
  const { widgetTaskHandler } =
    require('./src/widgets/android/task-handler') as typeof import('./src/widgets/android/task-handler');
  /* eslint-enable @typescript-eslint/no-require-imports */
  registerWidgetTaskHandler(widgetTaskHandler);
}
