package app.hadibakima.isletme.widget

import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class WidgetBridgeModule(
  reactContext: ReactApplicationContext,
) : ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "HadiBakimaWidget"

  @ReactMethod
  fun setTodaySnapshot(json: String) {
    TodayWidgetProvider.saveSnapshot(reactApplicationContext, json)
  }

  @ReactMethod
  fun clear() {
    TodayWidgetProvider.clearSnapshot(reactApplicationContext)
  }
}
