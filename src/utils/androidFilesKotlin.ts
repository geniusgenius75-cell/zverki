import type { CycleConfig } from './linkGenerator';
import type { ProjectFile } from './androidFilesGradle';

function escapeKotlin(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

export function getKotlinCoreFiles(config: CycleConfig): ProjectFile[] {
  const safeBaseUrl = escapeKotlin(config.baseUrl.trim());
  const safeCampaign = escapeKotlin(config.utmCampaign.trim());
  const safeContent = escapeKotlin(config.utmContent.trim());
  const safeMedium = escapeKotlin(config.utmMedium.trim());
  const safePackage = escapeKotlin(config.targetPackage.trim() || 'ru.beru.android');
  const safeInterval = Math.max(2, Math.min(300, Math.round(config.intervalSeconds || 8)));
  const safeMax = Math.max(0, Math.min(10000, Math.round(config.maxIterations || 0)));

  return [
    {
      path: 'app/src/main/java/ru/zverki/app/LinkGenerator.kt',
      label: 'LinkGenerator.kt',
      language: 'kotlin',
      description: 'Генерация уникальных UUID v4 без повторов',
      content: `package ru.zverki.app

import android.net.Uri
import java.util.UUID

data class PetLinkConfig(
    val baseUrl: String = "${safeBaseUrl}",
    val utmCampaign: String = "${safeCampaign}",
    val utmContent: String = "${safeContent}",
    val utmMedium: String = "${safeMedium}",
    val intervalSeconds: Int = ${safeInterval},
    val maxIterations: Int = ${safeMax},
    val targetPackage: String = "${safePackage}",
    val browserFallback: Boolean = ${config.openInBrowserFallback ? 'true' : 'false'},
    val keepScreenOn: Boolean = ${config.keepScreenOn ? 'true' : 'false'}
)

data class PetLinkEntry(
    val petCode: String,
    val url: String,
    val iteration: Int,
    val timestampMs: Long
)

object LinkGenerator {
    private const val EXAMPLE_CODE = "4cb723d2-fba8-4815-95f4-686297202d11"

    fun generateUniqueCode(existingCodes: Set<String>): String {
        repeat(100) {
            val candidate = UUID.randomUUID().toString().lowercase()
            if (candidate != EXAMPLE_CODE && candidate !in existingCodes) {
                return candidate
            }
        }
        error("Не удалось подобрать уникальный идентификатор")
    }

    fun buildUrl(petCode: String, config: PetLinkConfig): String {
        val cleanBase = config.baseUrl.trim().trimEnd('/')
        val builder = Uri.parse(cleanBase).buildUpon()
            .appendQueryParameter("pet_code", petCode.lowercase())
        if (config.utmCampaign.isNotBlank()) {
            builder.appendQueryParameter("utm_campaign", config.utmCampaign.trim())
        }
        if (config.utmContent.isNotBlank()) {
            builder.appendQueryParameter("utm_content", config.utmContent.trim())
        }
        if (config.utmMedium.isNotBlank()) {
            builder.appendQueryParameter("utm_medium", config.utmMedium.trim())
        }
        return builder.build().toString()
    }
}
`,
    },
    {
      path: 'app/src/main/java/ru/zverki/app/CyclePreferences.kt',
      label: 'CyclePreferences.kt',
      language: 'kotlin',
      description: 'Хранение настроек и использованных кодов в SharedPreferences',
      content: `package ru.zverki.app

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

class CyclePreferences(context: Context) {
    private val prefs = context.getSharedPreferences("zverki_prefs", Context.MODE_PRIVATE)

    fun loadConfig(): PetLinkConfig {
        val defaults = PetLinkConfig()
        return PetLinkConfig(
            baseUrl = prefs.getString(KEY_BASE_URL, defaults.baseUrl) ?: defaults.baseUrl,
            utmCampaign = prefs.getString(KEY_CAMPAIGN, defaults.utmCampaign) ?: defaults.utmCampaign,
            utmContent = prefs.getString(KEY_CONTENT, defaults.utmContent) ?: defaults.utmContent,
            utmMedium = prefs.getString(KEY_MEDIUM, defaults.utmMedium) ?: defaults.utmMedium,
            intervalSeconds = prefs.getInt(KEY_INTERVAL, defaults.intervalSeconds),
            maxIterations = prefs.getInt(KEY_MAX_ITERATIONS, defaults.maxIterations),
            targetPackage = prefs.getString(KEY_PACKAGE, defaults.targetPackage) ?: defaults.targetPackage,
            browserFallback = prefs.getBoolean(KEY_BROWSER_FALLBACK, defaults.browserFallback),
            keepScreenOn = prefs.getBoolean(KEY_KEEP_SCREEN_ON, defaults.keepScreenOn)
        )
    }

    fun saveConfig(config: PetLinkConfig) {
        prefs.edit()
            .putString(KEY_BASE_URL, config.baseUrl)
            .putString(KEY_CAMPAIGN, config.utmCampaign)
            .putString(KEY_CONTENT, config.utmContent)
            .putString(KEY_MEDIUM, config.utmMedium)
            .putInt(KEY_INTERVAL, config.intervalSeconds)
            .putInt(KEY_MAX_ITERATIONS, config.maxIterations)
            .putString(KEY_PACKAGE, config.targetPackage)
            .putBoolean(KEY_BROWSER_FALLBACK, config.browserFallback)
            .putBoolean(KEY_KEEP_SCREEN_ON, config.keepScreenOn)
            .apply()
    }

    fun loadUsedCodes(): MutableSet<String> {
        val saved = prefs.getStringSet(KEY_USED_CODES, emptySet()) ?: emptySet()
        return saved.toMutableSet()
    }

    fun loadHistory(): List<PetLinkEntry> {
        val raw = prefs.getString(KEY_HISTORY, "[]") ?: "[]"
        return try {
            val array = JSONArray(raw)
            buildList {
                for (i in 0 until array.length()) {
                    val obj = array.getJSONObject(i)
                    add(
                        PetLinkEntry(
                            petCode = obj.getString("petCode"),
                            url = obj.getString("url"),
                            iteration = obj.getInt("iteration"),
                            timestampMs = obj.getLong("timestampMs")
                        )
                    )
                }
            }
        } catch (_: Exception) {
            emptyList()
        }
    }

    fun appendEntry(entry: PetLinkEntry, usedCodes: Set<String>, currentHistory: List<PetLinkEntry>) {
        val updated = (listOf(entry) + currentHistory).take(200)
        val array = JSONArray()
        updated.forEach { item ->
            array.put(
                JSONObject()
                    .put("petCode", item.petCode)
                    .put("url", item.url)
                    .put("iteration", item.iteration)
                    .put("timestampMs", item.timestampMs)
            )
        }
        prefs.edit()
            .putStringSet(KEY_USED_CODES, usedCodes.toSet())
            .putString(KEY_HISTORY, array.toString())
            .apply()
    }

    fun clearHistory() {
        prefs.edit()
            .remove(KEY_USED_CODES)
            .remove(KEY_HISTORY)
            .apply()
    }

    private companion object {
        const val KEY_BASE_URL = "base_url"
        const val KEY_CAMPAIGN = "utm_campaign"
        const val KEY_CONTENT = "utm_content"
        const val KEY_MEDIUM = "utm_medium"
        const val KEY_INTERVAL = "interval_seconds"
        const val KEY_MAX_ITERATIONS = "max_iterations"
        const val KEY_PACKAGE = "target_package"
        const val KEY_BROWSER_FALLBACK = "browser_fallback"
        const val KEY_KEEP_SCREEN_ON = "keep_screen_on"
        const val KEY_USED_CODES = "used_codes"
        const val KEY_HISTORY = "history_json"
    }
}
`,
    },
    {
      path: 'app/src/main/java/ru/zverki/app/TimerNotificationService.kt',
      label: 'TimerNotificationService.kt',
      language: 'kotlin',
      description: 'Уведомление с прогрессом цикла и кнопками управления',
      content: `package ru.zverki.app

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat

class TimerNotificationService : Service() {

    override fun onCreate() {
        super.onCreate()
        createChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_STOP -> {
                stopForeground(STOP_FOREGROUND_REMOVE)
                stopSelf()
                return START_NOT_STICKY
            }
            ACTION_OPEN_URL -> {
                val url = intent.getStringExtra(EXTRA_URL)
                val targetPackage = intent.getStringExtra(EXTRA_PACKAGE).orEmpty()
                if (!url.isNullOrBlank()) {
                    openLink(this, url, targetPackage, browserFallback = true)
                }
            }
            else -> {
                val count = intent?.getIntExtra(EXTRA_COUNT, 0) ?: 0
                val secondsLeft = intent?.getIntExtra(EXTRA_SECONDS_LEFT, 0) ?: 0
                val latestUrl = intent?.getStringExtra(EXTRA_URL).orEmpty()
                val targetPackage = intent?.getStringExtra(EXTRA_PACKAGE).orEmpty()
                startForeground(
                    NOTIFICATION_ID,
                    buildNotification(count, secondsLeft, latestUrl, targetPackage)
                )
            }
        }
        return START_NOT_STICKY
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private fun createChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                getString(R.string.channel_name),
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = getString(R.string.channel_desc)
            }
            getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
        }
    }

    private fun buildNotification(
        count: Int,
        secondsLeft: Int,
        latestUrl: String,
        targetPackage: String
    ): Notification {
        val openAppIntent = PendingIntent.getActivity(
            this,
            0,
            Intent(this, MainActivity::class.java),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )

        val stopIntent = PendingIntent.getService(
            this,
            1,
            Intent(this, TimerNotificationService::class.java).apply { action = ACTION_STOP },
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )

        val builder = NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle("Зверьки · Цикл активен")
            .setContentText("Ссылок: $count · Следующая через $secondsLeft с")
            .setContentIntent(openAppIntent)
            .setOngoing(true)
            .addAction(0, getString(R.string.action_stop), stopIntent)

        if (latestUrl.isNotBlank()) {
            val nextIntent = PendingIntent.getService(
                this,
                2,
                Intent(this, TimerNotificationService::class.java).apply {
                    action = ACTION_OPEN_URL
                    putExtra(EXTRA_URL, latestUrl)
                    putExtra(EXTRA_PACKAGE, targetPackage)
                },
                PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
            )
            builder.addAction(0, getString(R.string.action_next), nextIntent)
        }

        return builder.build()
    }

    companion object {
        const val CHANNEL_ID = "zverki_cycle_channel"
        const val NOTIFICATION_ID = 1042
        const val ACTION_STOP = "ru.zverki.app.ACTION_STOP"
        const val ACTION_OPEN_URL = "ru.zverki.app.ACTION_OPEN_URL"
        const val EXTRA_COUNT = "count"
        const val EXTRA_SECONDS_LEFT = "seconds_left"
        const val EXTRA_URL = "latest_url"
        const val EXTRA_PACKAGE = "target_package"

        fun openLink(
            context: Context,
            url: String,
            targetPackage: String,
            browserFallback: Boolean
        ) {
            val uri = Uri.parse(url)
            if (targetPackage.isNotBlank()) {
                val appIntent = Intent(Intent.ACTION_VIEW, uri).apply {
                    setPackage(targetPackage)
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                if (appIntent.resolveActivity(context.packageManager) != null) {
                    context.startActivity(appIntent)
                    return
                }
            }
            if (browserFallback || targetPackage.isBlank()) {
                val fallback = Intent(Intent.ACTION_VIEW, uri).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                if (fallback.resolveActivity(context.packageManager) != null) {
                    context.startActivity(fallback)
                }
            }
        }
    }
}
`,
    },
    {
      path: 'app/src/main/java/ru/zverki/app/ui/theme/Theme.kt',
      label: 'Theme.kt',
      language: 'kotlin',
      description: 'Цветовая палитра Material 3 в оттенках приложения',
      content: `package ru.zverki.app.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val BrandViolet = Color(0xFF7321D9)
val BrandVioletDark = Color(0xFF5B18B0)
val BrandVioletSoft = Color(0xFFF2EBFC)
val CanvasBg = Color(0xFFF6F5F9)
val SurfaceWhite = Color(0xFFFFFFFF)
val InkPrimary = Color(0xFF171421)
val InkMuted = Color(0xFF6B6679)
val Hairline = Color(0xFFE7E4EE)

private val ZverkiColors = lightColorScheme(
    primary = BrandViolet,
    onPrimary = Color.White,
    primaryContainer = BrandVioletSoft,
    onPrimaryContainer = BrandVioletDark,
    background = CanvasBg,
    onBackground = InkPrimary,
    surface = SurfaceWhite,
    onSurface = InkPrimary,
    surfaceVariant = Color(0xFFEFECF5),
    onSurfaceVariant = InkMuted,
    outline = Hairline
)

@Composable
fun ZverkiTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = ZverkiColors,
        content = content
    )
}
`,
    },
  ];
}
