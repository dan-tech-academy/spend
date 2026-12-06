package expo.modules.widgetpin

import android.appwidget.AppWidgetManager
import android.os.Build
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class WidgetPinModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("WidgetPin")

    // requestPinWidget only reports false after the fact, so the app asks first and hides the button.
    // Pin requests exist from Android 8; before that, and without a context, nothing can be pinned.
    Function("isSupported") {
      val context = appContext.reactContext
      context != null &&
        Build.VERSION.SDK_INT >= Build.VERSION_CODES.O &&
        AppWidgetManager.getInstance(context).isRequestPinAppWidgetSupported()
    }
  }
}
