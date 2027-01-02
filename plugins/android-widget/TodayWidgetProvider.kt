package app.hadibakima.isletme.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.view.View
import android.widget.RemoteViews
import app.hadibakima.isletme.R
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class TodayWidgetProvider : AppWidgetProvider() {

  override fun onUpdate(
    context: Context,
    appWidgetManager: AppWidgetManager,
    appWidgetIds: IntArray,
  ) {
    for (widgetId in appWidgetIds) {
      updateWidget(context, appWidgetManager, widgetId)
    }
  }

  companion object {
    private const val PREFS_NAME = "hadibakima_widget"
    private const val KEY_SNAPSHOT = "today_snapshot"

    fun saveSnapshot(context: Context, json: String) {
      context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        .edit()
        .putString(KEY_SNAPSHOT, json)
        .apply()
      updateAll(context)
    }

    fun clearSnapshot(context: Context) {
      context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        .edit()
        .remove(KEY_SNAPSHOT)
        .apply()
      updateAll(context)
    }

    fun updateAll(context: Context) {
      val manager = AppWidgetManager.getInstance(context)
      val component = ComponentName(context, TodayWidgetProvider::class.java)
      val ids = manager.getAppWidgetIds(component)
      if (ids.isEmpty()) return
      for (id in ids) {
        updateWidget(context, manager, id)
      }
    }

    private fun updateWidget(
      context: Context,
      manager: AppWidgetManager,
      widgetId: Int,
    ) {
      val views = RemoteViews(context.packageName, R.layout.widget_today)

      // Dokununca doğrudan Bugün sekmesine aç
      val openIntent = Intent(Intent.ACTION_VIEW, Uri.parse("hadibakima://today")).apply {
        setPackage(context.packageName)
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
      }
      val pendingIntent = PendingIntent.getActivity(
        context,
        widgetId,
        openIntent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
      )
      views.setOnClickPendingIntent(R.id.widget_root, pendingIntent)

      val raw = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        .getString(KEY_SNAPSHOT, null)

      if (raw.isNullOrBlank()) {
        bindLoggedOut(views)
      } else {
        try {
          val obj = JSONObject(raw)
          if (!obj.optBoolean("signedIn", false)) {
            bindLoggedOut(views)
          } else {
            bindSnapshot(views, obj)
          }
        } catch (_: Exception) {
          bindLoggedOut(views)
        }
      }

      manager.updateAppWidget(widgetId, views)
    }

    private fun bindLoggedOut(views: RemoteViews) {
      views.setTextViewText(R.id.widget_business, "HADİBAKIMA")
      views.setViewVisibility(R.id.widget_pending, View.GONE)
      views.setViewVisibility(R.id.widget_time_row, View.GONE)
      views.setTextViewText(R.id.widget_title, "Oturum açın")
      views.setTextViewText(R.id.widget_subtitle, "Bugünkü randevuları görmek için uygulamayı açın")
      views.setTextViewText(R.id.widget_remaining, "Bugün özetini görmek için dokun")
      views.setTextViewText(R.id.widget_updated, "")
    }

    private fun bindSnapshot(views: RemoteViews, obj: JSONObject) {
      val businessName = obj.optString("businessName", "HadiBakıma").ifBlank { "HadiBakıma" }
      val date = obj.optString("date", "")
      val remaining = obj.optInt("remainingCount", 0)
      val total = obj.optInt("totalCount", 0)
      val pending = obj.optInt("pendingCount", 0)
      val closedToday = obj.optBoolean("closedToday", false)
      val updatedAt = obj.optString("updatedAt", "")

      views.setTextViewText(R.id.widget_business, businessName.uppercase(Locale("tr", "TR")))

      if (pending > 0) {
        views.setViewVisibility(R.id.widget_pending, View.VISIBLE)
        views.setTextViewText(R.id.widget_pending, "$pending istek")
      } else {
        views.setViewVisibility(R.id.widget_pending, View.GONE)
      }

      val todayStr = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())
      if (date.isNotBlank() && date != todayStr) {
        views.setViewVisibility(R.id.widget_time_row, View.GONE)
        views.setTextViewText(R.id.widget_title, "Yeni gün hazır")
        views.setTextViewText(R.id.widget_subtitle, "Bugünkü randevuları yenilemek için dokun")
        views.setTextViewText(R.id.widget_remaining, "Bugün ekranını aç")
        views.setTextViewText(R.id.widget_updated, "")
        return
      }

      val next = obj.optJSONObject("next")
      if (next != null) {
        val time = next.optString("time", "")
        val customerName = next.optString("customerName", "Müşteri").ifBlank { "Müşteri" }
        val serviceSummary = next.optString("serviceSummary", "Randevu")
        val inProgress = next.optBoolean("inProgress", false)
        val minutes = next.optInt("minutes", 0)

        views.setViewVisibility(R.id.widget_time_row, View.VISIBLE)
        views.setTextViewText(R.id.widget_time, time)
        val statusText = when {
          inProgress && minutes > 0 -> "Şimdi · $minutes dk kaldı"
          inProgress -> "Şimdi"
          minutes in 1..180 -> "$minutes dk sonra"
          else -> "Sıradaki"
        }
        views.setTextViewText(R.id.widget_status, statusText)
        views.setTextViewText(R.id.widget_title, customerName)
        views.setTextViewText(R.id.widget_subtitle, serviceSummary)
      } else {
        views.setViewVisibility(R.id.widget_time_row, View.GONE)
        when {
          closedToday -> {
            views.setTextViewText(R.id.widget_title, "Bugün kapalı")
            views.setTextViewText(R.id.widget_subtitle, "Takvimi görmek için dokun")
          }
          total > 0 && remaining == 0 -> {
            views.setTextViewText(R.id.widget_title, "Bugün tamamlandı")
            views.setTextViewText(R.id.widget_subtitle, "Toplam $total randevu tamamlandı")
          }
          else -> {
            views.setTextViewText(R.id.widget_title, "Sıradaki randevu yok")
            views.setTextViewText(R.id.widget_subtitle, "Yeni randevu eklemek için dokun")
          }
        }
      }

      val remainingLabel = when {
        remaining > 0 -> "Bugün kalan: $remaining"
        total > 0 -> "Bugün kalan: 0 · Tamamlandı"
        else -> "Bugün randevu yok"
      }
      views.setTextViewText(R.id.widget_remaining, remainingLabel)
      views.setTextViewText(R.id.widget_updated, if (updatedAt.isNotBlank()) updatedAt else "")
    }
  }
}
