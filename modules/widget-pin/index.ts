import { NativeModule, requireOptionalNativeModule } from 'expo';

declare class WidgetPinModule extends NativeModule {
  isSupported(): boolean;
}

// Only Android has the native side; it is also missing from builds made before it was added.
const native = requireOptionalNativeModule<WidgetPinModule>('WidgetPin');

/**
 * Whether the launcher can show the system prompt that adds a widget. The default launcher can change while
 * the app is away, so callers ask again whenever it comes back.
 */
export function isSupported(): boolean {
  return native?.isSupported() ?? false;
}
