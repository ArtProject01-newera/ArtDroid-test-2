package com.artdroid.launcher

import android.app.ActivityManager
import android.app.KeyguardManager
import android.app.role.RoleManager
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothManager
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.drawable.BitmapDrawable
import android.graphics.drawable.Drawable
import android.media.AudioManager
import android.net.Uri
import android.net.wifi.WifiManager
import android.os.BatteryManager
import android.os.Build
import android.os.Environment
import android.os.StatFs
import android.os.SystemClock
import android.provider.MediaStore
import android.provider.Settings
import android.text.format.Formatter
import android.util.Base64
import android.util.LruCache
import android.view.KeyEvent
import android.webkit.JavascriptInterface
import com.artdroid.launcher.Models.AppCategory
import com.artdroid.launcher.Models.AppInfo
import com.artdroid.launcher.ViewModels.DesktopViewModel
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.runBlocking
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Bridge connecting ArtDroid's futuristic WebView OS UI to genuine Android OS APIs
 * across Android 5.0 (API 21) through Android 15+ (API 35).
 */
class AndroidNativeBridge(
    private val context: Context,
    private val viewModel: DesktopViewModel,
    private val onRequestSystemUnlock: () -> Unit,
    private val onOpenDefaultHome: () -> Unit,
    private val onOpenNativeExplorer: (String) -> Unit,
    private val onOpenNativeSettings: () -> Unit
) {
    private val isLowRam = ThemeManager.isLowRamDevice(context)
    private val iconBase64Cache = LruCache<String, String>(if (isLowRam) 96 else 200)
    private val dateFormat = SimpleDateFormat("MMM d, yyyy", Locale.getDefault())
    private val timeFormat = SimpleDateFormat("HH:mm", Locale.getDefault())

    @JavascriptInterface
    fun getSystemSnapshotJson(): String {
        val obj = JSONObject()
        val batteryIntent = context.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
        val level = batteryIntent?.getIntExtra(BatteryManager.EXTRA_LEVEL, -1) ?: -1
        val scale = batteryIntent?.getIntExtra(BatteryManager.EXTRA_SCALE, 100) ?: 100
        val status = batteryIntent?.getIntExtra(BatteryManager.EXTRA_STATUS, -1) ?: -1
        val pct = if (level >= 0 && scale > 0) (level * 100) / scale else 85
        val charging = status == BatteryManager.BATTERY_STATUS_CHARGING ||
            status == BatteryManager.BATTERY_STATUS_FULL

        val (netConnected, netLabel) = CompatHelper.getNetworkStatusLabel(context)
        val wifiEnabled = runCatching {
            val wm = context.applicationContext.getSystemService(Context.WIFI_SERVICE) as? WifiManager
            wm?.isWifiEnabled == true
        }.getOrDefault(netConnected)

        val btEnabled = runCatching {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.JELLY_BEAN_MR2) {
                val bm = context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
                bm?.adapter?.isEnabled == true
            } else {
                @Suppress("DEPRECATION")
                BluetoothAdapter.getDefaultAdapter()?.isEnabled == true
            }
        }.getOrDefault(false)

        val airplaneOn = runCatching {
            Settings.Global.getInt(context.contentResolver, Settings.Global.AIRPLANE_MODE_ON, 0) != 0
        }.getOrDefault(false)

        val am = context.getSystemService(Context.ACTIVITY_SERVICE) as? ActivityManager
        val memInfo = ActivityManager.MemoryInfo()
        am?.getMemoryInfo(memInfo)
        val availMb = memInfo.availMem / (1024L * 1024L)
        val totalMb = memInfo.totalMem / (1024L * 1024L)
        val isAndroidGo = am?.isLowRamDevice == true

        val dataDir = Environment.getDataDirectory()
        val statFs = runCatching { StatFs(dataDir.path) }.getOrNull()
        val freeBytes = statFs?.availableBytes ?: 0L
        val totalBytes = statFs?.totalBytes ?: 0L
        val usedBytes = (totalBytes - freeBytes).coerceAtLeast(0L)
        val storageUsedPct = if (totalBytes > 0L) ((usedBytes * 100L) / totalBytes).toInt().coerceIn(0, 100) else 40
        val freeStr = if (freeBytes > 0) Formatter.formatShortFileSize(context, freeBytes) else "N/A"
        val usedStr = if (totalBytes > 0) Formatter.formatShortFileSize(context, usedBytes) else "N/A"
        val totalStr = if (totalBytes > 0) Formatter.formatShortFileSize(context, totalBytes) else "N/A"

        val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as? AudioManager
        val maxVol = audioManager?.getStreamMaxVolume(AudioManager.STREAM_MUSIC)?.coerceAtLeast(1) ?: 15
        val curVol = audioManager?.getStreamVolume(AudioManager.STREAM_MUSIC) ?: 8
        val volumePct = ((curVol * 100) / maxVol).coerceIn(0, 100)

        val brightnessRaw = runCatching {
            Settings.System.getInt(context.contentResolver, Settings.System.SCREEN_BRIGHTNESS)
        }.getOrDefault(180)
        val brightnessPct = ((brightnessRaw.coerceIn(0, 255) * 100) / 255).coerceIn(10, 100)

        val dndOn = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            runCatching {
                val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? android.app.NotificationManager
                nm != null && nm.currentInterruptionFilter != android.app.NotificationManager.INTERRUPTION_FILTER_ALL
            }.getOrDefault(false)
        } else {
            false
        }

        val km = context.getSystemService(Context.KEYGUARD_SERVICE) as? KeyguardManager
        val deviceSecure = if (km != null) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                km.isDeviceSecure
            } else {
                @Suppress("DEPRECATION")
                km.isKeyguardSecure
            }
        } else {
            false
        }

        val localeName = Locale.getDefault().displayLanguage.ifBlank { Locale.getDefault().language }

        obj.put("model", Build.MODEL ?: "Android Device")
        obj.put("release", Build.VERSION.RELEASE ?: "15")
        obj.put("sdkInt", Build.VERSION.SDK_INT)
        obj.put("batteryPct", pct)
        obj.put("charging", charging)
        obj.put("wifiConnected", wifiEnabled && netConnected)
        obj.put("wifiLabel", netLabel)
        obj.put("bluetoothOn", btEnabled)
        obj.put("airplaneOn", airplaneOn)
        obj.put("dndOn", dndOn)
        obj.put("availRamMb", availMb)
        obj.put("totalRamMb", totalMb)
        obj.put("storageFree", freeStr)
        obj.put("storageUsed", usedStr)
        obj.put("storageTotal", totalStr)
        obj.put("storageUsedPct", storageUsedPct)
        obj.put("volumePct", volumePct)
        obj.put("brightnessPct", brightnessPct)
        obj.put("isLowRamDevice", isLowRam)
        obj.put("isAndroidGo", isAndroidGo)
        obj.put("isDefaultHome", isDefaultHomeLauncher())
        obj.put("notifAccess", NotificationManager.isNotificationAccessEnabled(context))
        obj.put("deviceSecure", deviceSecure)
        obj.put("locale", localeName)
        return obj.toString()
    }

    @JavascriptInterface
    fun getInstalledAppsJson(): String {
        val apps: List<AppInfo> = viewModel.installedApps.value
            ?.takeIf { it.isNotEmpty() }
            ?: runCatching {
                runBlocking(Dispatchers.IO) { viewModel.repository.getInstalledApps() }
            }.getOrDefault(emptyList())

        val arr = JSONArray()
        for (app in apps) {
            val item = JSONObject()
            item.put("packageName", app.packageName)
            item.put("activityName", app.activityName)
            item.put("label", app.label)
            item.put("category", mapCategoryLabel(app.category))
            item.put("lastUsedTimestamp", app.lastUsedTimestamp)
            item.put("launchCount", app.launchCount)
            item.put("isFavorite", app.isPinnedToStart)
            item.put("isPinnedToStart", app.isPinnedToStart)
            item.put("isPinnedToTaskbar", app.isPinnedToTaskbar)
            item.put("isPinnedToDesktop", app.isPinnedToDesktop)
            val cacheKey = "${app.packageName}/${app.activityName}"
            item.put("iconBase64", encodeIconBase64(cacheKey, app.icon))
            arr.put(item)
        }
        return arr.toString()
    }

    @JavascriptInterface
    fun getAppIconBase64(packageName: String): String {
        if (packageName.isBlank()) return ""
        val drawable = viewModel.repository.getIconForPackage(packageName)
        return encodeIconBase64(packageName, drawable)
    }

    @JavascriptInterface
    fun getDetectedRolesJson(): String {
        val apps: List<AppInfo> = viewModel.installedApps.value
            ?.takeIf { it.isNotEmpty() }
            ?: runCatching {
                runBlocking(Dispatchers.IO) { viewModel.repository.getInstalledApps() }
            }.getOrDefault(emptyList())
        val roles = viewModel.repository.detectInstalledFunctionalRoles(apps)
        val arr = JSONArray()
        for (r in roles) arr.put(r)
        return arr.toString()
    }

    @JavascriptInterface
    fun toggleFavoriteApp(packageName: String): Boolean {
        if (packageName.isBlank()) return false
        return runCatching {
            val res = runBlocking(Dispatchers.IO) { viewModel.repository.togglePinToStart(packageName) }
            viewModel.refreshInstalledApps()
            res
        }.getOrDefault(false)
    }

    @JavascriptInterface
    fun toggleTaskbarPin(packageName: String): Boolean {
        if (packageName.isBlank()) return false
        return runCatching {
            val res = runBlocking(Dispatchers.IO) { viewModel.repository.togglePinToTaskbar(packageName) }
            viewModel.refreshInstalledApps()
            res
        }.getOrDefault(false)
    }

    @JavascriptInterface
    fun toggleDesktopPin(packageName: String, activityName: String, label: String): Boolean {
        if (packageName.isBlank()) return false
        return runCatching {
            val res = runBlocking(Dispatchers.IO) {
                viewModel.repository.toggleDesktopPin(packageName, activityName, label)
            }
            viewModel.refreshInstalledApps()
            res
        }.getOrDefault(false)
    }

    @JavascriptInterface
    fun getNotificationsJson(): String {
        if (NotificationManager.isNotificationAccessEnabled(context)) {
            ArtDroidNotificationListener.instance?.refreshNotifications()
        }
        val list = NotificationManager.notifications.value
        val arr = JSONArray()
        for (n in list) {
            val item = JSONObject()
            item.put("key", n.key)
            item.put("packageName", n.packageName)
            item.put("appName", n.appName)
            item.put("title", n.title)
            item.put("text", n.text)
            item.put("time", timeFormat.format(Date(n.postTime)))
            item.put("clearable", n.isClearable)
            arr.put(item)
        }
        return arr.toString()
    }

    @JavascriptInterface
    fun listFilesJson(rootKey: String): String {
        val arr = JSONArray()

        if (rootKey == "apk") {
            @Suppress("DEPRECATION")
            val dirs = listOfNotNull(
                runCatching { Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS) }.getOrNull(),
                runCatching { Environment.getExternalStorageDirectory() }.getOrNull()
            )
            val apks = ArrayList<File>()
            for (d in dirs) {
                val found = runCatching { d.listFiles()?.toList() }.getOrNull().orEmpty()
                    .filter { it.isFile && it.name.lowercase(Locale.getDefault()).endsWith(".apk") }
                apks.addAll(found)
            }
            for (f in apks.distinctBy { it.absolutePath }.take(40)) {
                val obj = JSONObject()
                obj.put("name", f.name)
                obj.put("isDirectory", false)
                obj.put("sizeLabel", Formatter.formatShortFileSize(context, f.length()))
                obj.put("date", dateFormat.format(Date(f.lastModified())))
                obj.put("path", f.absolutePath)
                obj.put("mimeType", "application/vnd.android.package-archive")
                arr.put(obj)
            }
            return arr.toString()
        }

        val dir: File? = runCatching {
            @Suppress("DEPRECATION")
            when (rootKey) {
                "downloads" -> Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
                "documents" -> Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOCUMENTS)
                "pictures" -> Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES)
                "music" -> Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_MUSIC)
                "videos" -> Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_MOVIES)
                else -> Environment.getExternalStorageDirectory()
            }
        }.getOrNull()

        val children = runCatching { dir?.listFiles()?.toList() }.getOrNull().orEmpty()
        val sorted = children
            .filter { !it.name.startsWith(".") }
            .sortedWith(compareBy<File> { !it.isDirectory }.thenBy { it.name.lowercase(Locale.getDefault()) })
            .take(60)

        for (f in sorted) {
            val obj = JSONObject()
            obj.put("name", f.name)
            obj.put("isDirectory", f.isDirectory)
            obj.put(
                "sizeLabel",
                if (f.isDirectory) "Folder" else Formatter.formatShortFileSize(context, f.length())
            )
            obj.put("date", dateFormat.format(Date(f.lastModified())))
            obj.put("path", f.absolutePath)
            obj.put("mimeType", if (f.isDirectory) "Directory" else "File")
            arr.put(obj)
        }
        return arr.toString()
    }

    @JavascriptInterface
    fun listMediaFilesJson(mediaType: String): String {
        val dir = runCatching {
            @Suppress("DEPRECATION")
            when (mediaType) {
                "gallery" -> Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES)
                "music" -> Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_MUSIC)
                "video" -> Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_MOVIES)
                else -> Environment.getExternalStorageDirectory()
            }
        }.getOrNull()
        val arr = JSONArray()
        val children = runCatching { dir?.listFiles()?.toList() }.getOrNull().orEmpty()
        for (f in children.filter { it.isFile && !it.name.startsWith(".") }.take(40)) {
            val obj = JSONObject()
            obj.put("name", f.name)
            obj.put("sizeLabel", Formatter.formatShortFileSize(context, f.length()))
            obj.put("date", dateFormat.format(Date(f.lastModified())))
            arr.put(obj)
        }
        return arr.toString()
    }

    @JavascriptInterface
    fun launchPackage(packageName: String, activityName: String): Boolean {
        if (packageName.isBlank()) return false
        return runCatching {
            runBlocking {
                viewModel.repository.launchApplication(
                    packageName,
                    activityName.ifBlank { null }
                )
            }
        }.getOrDefault(false)
    }

    @JavascriptInterface
    fun launchAppRole(role: String): Boolean {
        val intent: Intent? = when (role) {
            "browser" -> Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_APP_BROWSER)
            "gallery" -> Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_APP_GALLERY)
            "music" -> Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_APP_MUSIC)
            "camera" -> Intent(MediaStore.ACTION_IMAGE_CAPTURE)
            "calculator" -> Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_APP_CALCULATOR)
            "calendar" -> Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_APP_CALENDAR)
            "messages" -> Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_APP_MESSAGING)
            "phone" -> Intent(Intent.ACTION_DIAL)
            "playstore" -> Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=${context.packageName}"))
            else -> null
        }
        if (intent == null) return false
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        return runCatching {
            context.startActivity(intent)
            true
        }.getOrDefault(false)
    }

    @JavascriptInterface
    fun openNativeFileExplorer(rootKey: String) {
        onOpenNativeExplorer(rootKey)
    }

    @JavascriptInterface
    fun openNativeSettings() {
        onOpenNativeSettings()
    }

    @JavascriptInterface
    fun openDefaultHomeSetup() {
        onOpenDefaultHome()
    }

    @JavascriptInterface
    fun openNotificationAccessSettings() {
        NotificationManager.openNotificationAccessSettings(context)
    }

    @JavascriptInterface
    fun openSystemSettings(section: String) {
        val intent = when (section) {
            "wifi" -> if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                Intent(Settings.Panel.ACTION_INTERNET_CONNECTIVITY)
            } else {
                Intent(Settings.ACTION_WIFI_SETTINGS)
            }
            "bluetooth" -> Intent(Settings.ACTION_BLUETOOTH_SETTINGS)
            "airplane" -> Intent(Settings.ACTION_AIRPLANE_MODE_SETTINGS)
            "dnd" -> if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS)
            } else {
                Intent(Settings.ACTION_SOUND_SETTINGS)
            }
            "battery" -> CompatHelper.createBatterySettingsIntent()
            "display" -> Intent(Settings.ACTION_DISPLAY_SETTINGS)
            "apps" -> Intent(Settings.ACTION_APPLICATION_SETTINGS)
            "language" -> Intent(Settings.ACTION_LOCALE_SETTINGS)
            else -> Intent(Settings.ACTION_SETTINGS)
        }.apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        val started = runCatching {
            context.startActivity(intent)
            true
        }.getOrDefault(false)
        if (!started) {
            runCatching {
                context.startActivity(
                    Intent(Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                )
            }
        }
    }

    @JavascriptInterface
    fun openAppDetails(packageName: String) {
        if (packageName.isNotBlank()) {
            viewModel.repository.openAppDetails(packageName)
        }
    }

    @JavascriptInterface
    fun openUrl(url: String) {
        val trimmed = url.trim()
        val safeUrl = if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
            trimmed
        } else {
            "https://$trimmed"
        }
        val intent = Intent(Intent.ACTION_VIEW, Uri.parse(safeUrl)).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        runCatching { context.startActivity(intent) }
    }

    @JavascriptInterface
    fun sendMediaKey(action: String) {
        val keyCode = when (action) {
            "prev" -> KeyEvent.KEYCODE_MEDIA_PREVIOUS
            "next" -> KeyEvent.KEYCODE_MEDIA_NEXT
            else -> KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE
        }
        val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as? AudioManager ?: return
        val now = SystemClock.uptimeMillis()
        runCatching {
            audioManager.dispatchMediaKeyEvent(KeyEvent(now, now, KeyEvent.ACTION_DOWN, keyCode, 0))
            audioManager.dispatchMediaKeyEvent(KeyEvent(now, now, KeyEvent.ACTION_UP, keyCode, 0))
        }
    }

    @JavascriptInterface
    fun setMediaVolume(percent: Int) {
        val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as? AudioManager ?: return
        val maxVol = audioManager.getStreamMaxVolume(AudioManager.STREAM_MUSIC).coerceAtLeast(1)
        val target = ((percent.coerceIn(0, 100) * maxVol) / 100).coerceIn(0, maxVol)
        runCatching {
            audioManager.setStreamVolume(AudioManager.STREAM_MUSIC, target, 0)
        }
    }

    @JavascriptInterface
    fun clearNotification(key: String) {
        ArtDroidNotificationListener.instance?.clearSingle(key)
    }

    @JavascriptInterface
    fun clearAllNotifications() {
        ArtDroidNotificationListener.instance?.clearAllClearable()
    }

    @JavascriptInterface
    fun requestSystemUnlock() {
        onRequestSystemUnlock()
    }

    private fun isDefaultHomeLauncher(): Boolean {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val rm = context.getSystemService(RoleManager::class.java)
            if (rm != null && rm.isRoleAvailable(RoleManager.ROLE_HOME)) {
                return rm.isRoleHeld(RoleManager.ROLE_HOME)
            }
        }
        val homeIntent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
        val resolveInfo = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            context.packageManager.resolveActivity(
                homeIntent,
                PackageManager.ResolveInfoFlags.of(PackageManager.MATCH_DEFAULT_ONLY.toLong())
            )
        } else {
            @Suppress("DEPRECATION")
            context.packageManager.resolveActivity(homeIntent, PackageManager.MATCH_DEFAULT_ONLY)
        }
        return resolveInfo?.activityInfo?.packageName == context.packageName
    }

    private fun mapCategoryLabel(category: AppCategory): String {
        return when (category) {
            AppCategory.COMMUNICATION -> "Communication"
            AppCategory.MEDIA -> "Media"
            AppCategory.PRODUCTIVITY -> "Productivity"
            AppCategory.INTERNET -> "Internet"
            AppCategory.UTILITIES -> "Utilities"
            AppCategory.OTHER -> "Other"
        }
    }

    private fun encodeIconBase64(packageName: String, drawable: Drawable?): String {
        iconBase64Cache.get(packageName)?.let { return it }
        if (drawable == null) return ""

        val sizePx = if (isLowRam) 36 else 48
        val encoded = runCatching {
            val bitmap = if (drawable is BitmapDrawable && drawable.bitmap != null) {
                Bitmap.createScaledBitmap(drawable.bitmap, sizePx, sizePx, true)
            } else {
                val bmp = Bitmap.createBitmap(sizePx, sizePx, Bitmap.Config.ARGB_8888)
                val canvas = Canvas(bmp)
                drawable.setBounds(0, 0, sizePx, sizePx)
                drawable.draw(canvas)
                bmp
            }
            val out = ByteArrayOutputStream()
            bitmap.compress(Bitmap.CompressFormat.PNG, 85, out)
            Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
        }.getOrDefault("")

        if (encoded.isNotEmpty()) {
            iconBase64Cache.put(packageName, encoded)
        }
        return encoded
    }
}
