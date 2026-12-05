package com.artdroid.launcher

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.content.pm.ResolveInfo
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.util.LruCache
import android.graphics.drawable.Drawable
import com.artdroid.launcher.Models.AppCategory
import com.artdroid.launcher.Models.AppInfo
import com.artdroid.launcher.Models.DesktopItem
import com.artdroid.launcher.Models.DesktopItemType
import com.artdroid.launcher.Models.WidgetItem
import com.artdroid.launcher.Models.WidgetType
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/**
 * Queries real launchable Android apps via PackageManager, caches icons efficiently for low-RAM devices,
 * and coordinates Room persistence for desktop shortcuts, pinned apps, and widgets.
 */
class AppRepository(private val context: Context) {

    private val database = ArtDroidDatabase.getInstance(context)
    private val desktopDao = database.desktopItemDao()
    private val pinnedDao = database.pinnedAppDao()
    private val widgetDao = database.widgetDao()
    private val pm: PackageManager = context.packageManager

    // Memory-conscious icon cache to prevent OOM on low-RAM Android 5+ devices
    private val iconCache = LruCache<String, Drawable>(
        if (ThemeManager.isLowRamDevice(context)) 40 else 96
    )

    suspend fun getInstalledApps(forceRefreshIcons: Boolean = false): List<AppInfo> =
        withContext(Dispatchers.IO) {
            val mainIntent = Intent(Intent.ACTION_MAIN, null).apply {
                addCategory(Intent.CATEGORY_LAUNCHER)
            }

            val resolveInfos: List<ResolveInfo> = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                pm.queryIntentActivities(
                    mainIntent,
                    PackageManager.ResolveInfoFlags.of(PackageManager.MATCH_ALL.toLong())
                )
            } else {
                @Suppress("DEPRECATION")
                pm.queryIntentActivities(mainIntent, 0)
            }

            val pinnedMap = pinnedDao.getAll().associateBy { it.packageName }
            val desktopPackages = desktopDao.getAll()
                .mapNotNull { it.packageName }
                .toSet()

            val ownPackage = context.packageName
            val seenPackages = HashSet<String>()
            val apps = ArrayList<AppInfo>(resolveInfos.size)

            for (info in resolveInfos) {
                val activityInfo = info.activityInfo ?: continue
                val pkg = activityInfo.packageName ?: continue
                if (pkg == ownPackage) continue
                val key = "$pkg/${activityInfo.name}"
                if (!seenPackages.add(key)) continue

                val label = info.loadLabel(pm)?.toString()?.trim().orEmpty().ifEmpty { pkg }
                val icon = loadCachedIcon(pkg, activityInfo.applicationInfo, forceRefreshIcons)
                val pinned = pinnedMap[pkg]
                val category = resolveCategory(activityInfo.applicationInfo, pkg, label)

                apps.add(
                    AppInfo(
                        packageName = pkg,
                        activityName = activityInfo.name,
                        label = label,
                        icon = icon,
                        category = category,
                        lastUsedTimestamp = pinned?.lastUsedTimestamp ?: 0L,
                        launchCount = pinned?.launchCount ?: 0,
                        isPinnedToStart = pinned?.pinnedToStart ?: false,
                        isPinnedToTaskbar = pinned?.pinnedToTaskbar ?: false,
                        isPinnedToDesktop = desktopPackages.contains(pkg)
                    )
                )
            }

            apps.sortBy { it.label.lowercase() }
            apps
        }

    private fun loadCachedIcon(
        packageName: String,
        applicationInfo: ApplicationInfo?,
        forceRefresh: Boolean
    ): Drawable? {
        if (!forceRefresh) {
            iconCache.get(packageName)?.let { return it }
        }
        val drawable = runCatching {
            if (applicationInfo != null) pm.getApplicationIcon(applicationInfo)
            else pm.getApplicationIcon(packageName)
        }.getOrNull()
        if (drawable != null) {
            iconCache.put(packageName, drawable)
        }
        return drawable
    }

    fun getIconForPackage(packageName: String): Drawable? {
        iconCache.get(packageName)?.let { return it }
        val drawable = runCatching { pm.getApplicationIcon(packageName) }.getOrNull()
        if (drawable != null) iconCache.put(packageName, drawable)
        return drawable
    }

    private fun resolveCategory(appInfo: ApplicationInfo?, pkg: String, label: String): AppCategory {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && appInfo != null) {
            when (appInfo.category) {
                ApplicationInfo.CATEGORY_AUDIO,
                ApplicationInfo.CATEGORY_VIDEO,
                ApplicationInfo.CATEGORY_IMAGE,
                ApplicationInfo.CATEGORY_GAME -> return AppCategory.MEDIA
                ApplicationInfo.CATEGORY_SOCIAL -> return AppCategory.COMMUNICATION
                ApplicationInfo.CATEGORY_PRODUCTIVITY -> return AppCategory.PRODUCTIVITY
                ApplicationInfo.CATEGORY_NEWS,
                ApplicationInfo.CATEGORY_MAPS -> return AppCategory.INTERNET
            }
        }
        val lower = "$pkg $label".lowercase()
        return when {
            lower.contains("phone") || lower.contains("dialer") || lower.contains("messag") ||
                lower.contains("mail") || lower.contains("chat") || lower.contains("whatsapp") ||
                lower.contains("telegram") -> AppCategory.COMMUNICATION
            lower.contains("music") || lower.contains("video") || lower.contains("photo") ||
                lower.contains("gallery") || lower.contains("camera") || lower.contains("youtube") ||
                lower.contains("spotify") -> AppCategory.MEDIA
            lower.contains("docs") || lower.contains("sheet") || lower.contains("note") ||
                lower.contains("calendar") || lower.contains("office") || lower.contains("drive") ->
                AppCategory.PRODUCTIVITY
            lower.contains("chrome") || lower.contains("browser") || lower.contains("firefox") ||
                lower.contains("maps") -> AppCategory.INTERNET
            lower.contains("setting") || lower.contains("clock") || lower.contains("calc") ||
                lower.contains("file") -> AppCategory.UTILITIES
            else -> AppCategory.OTHER
        }
    }

    suspend fun launchApplication(packageName: String, activityName: String? = null): Boolean {
        val launchIntent = if (!activityName.isNullOrBlank()) {
            Intent(Intent.ACTION_MAIN).apply {
                addCategory(Intent.CATEGORY_LAUNCHER)
                component = ComponentName(packageName, activityName)
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED
            }
        } else {
            pm.getLaunchIntentForPackage(packageName)?.apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED
            }
        } ?: return false

        val started = runCatching {
            context.startActivity(launchIntent)
            true
        }.getOrDefault(false)

        if (started) {
            recordAppUsage(packageName)
        }
        return started
    }

    fun openAppDetails(packageName: String) {
        val intent = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
            data = Uri.fromParts("package", packageName, null)
            flags = Intent.FLAG_ACTIVITY_NEW_TASK
        }
        runCatching { context.startActivity(intent) }
    }

    suspend fun recordAppUsage(packageName: String) = withContext(Dispatchers.IO) {
        val existing = pinnedDao.getByPackage(packageName)
        val updated = (existing ?: PinnedAppEntity(packageName = packageName)).copy(
            lastUsedTimestamp = System.currentTimeMillis(),
            launchCount = (existing?.launchCount ?: 0) + 1
        )
        pinnedDao.upsert(updated)
    }

    suspend fun togglePinToStart(packageName: String): Boolean = withContext(Dispatchers.IO) {
        val existing = pinnedDao.getByPackage(packageName)
        val newState = !(existing?.pinnedToStart ?: false)
        val updated = (existing ?: PinnedAppEntity(packageName = packageName)).copy(pinnedToStart = newState)
        pinnedDao.upsert(updated)
        newState
    }

    suspend fun togglePinToTaskbar(packageName: String): Boolean = withContext(Dispatchers.IO) {
        val existing = pinnedDao.getByPackage(packageName)
        val newState = !(existing?.pinnedToTaskbar ?: false)
        val updated = (existing ?: PinnedAppEntity(packageName = packageName)).copy(pinnedToTaskbar = newState)
        pinnedDao.upsert(updated)
        newState
    }

    suspend fun pinAppToDesktop(app: AppInfo) = withContext(Dispatchers.IO) {
        val existing = desktopDao.getAll()
        val nextIndex = existing.size
        val col = nextIndex % 4
        val row = nextIndex / 4
        desktopDao.insert(
            DesktopItem(
                title = app.label,
                packageName = app.packageName,
                activityName = app.activityName,
                itemType = DesktopItemType.APP_SHORTCUT,
                gridX = col,
                gridY = row
            )
        )
    }

    suspend fun createDesktopFolder(title: String, childPackages: List<String> = emptyList()) =
        withContext(Dispatchers.IO) {
            val count = desktopDao.count()
            desktopDao.insert(
                DesktopItem(
                    title = title.ifBlank { "New Folder" },
                    itemType = DesktopItemType.FOLDER,
                    gridX = count % 4,
                    gridY = count / 4,
                    folderChildrenPackages = childPackages.joinToString(",")
                )
            )
        }

    suspend fun ensureDefaultDesktopSeed() = withContext(Dispatchers.IO) {
        if (desktopDao.count() == 0) {
            desktopDao.insert(
                DesktopItem(
                    title = "File Explorer",
                    itemType = DesktopItemType.SYSTEM_EXPLORER,
                    gridX = 0,
                    gridY = 0
                )
            )
            desktopDao.insert(
                DesktopItem(
                    title = "Settings",
                    itemType = DesktopItemType.SYSTEM_SETTINGS,
                    gridX = 0,
                    gridY = 1
                )
            )
            desktopDao.insert(
                DesktopItem(
                    title = "Workspace",
                    itemType = DesktopItemType.FOLDER,
                    gridX = 0,
                    gridY = 2
                )
            )
        }
        if (widgetDao.count() == 0) {
            widgetDao.insert(
                WidgetItem(
                    widgetType = WidgetType.DIGITAL_CLOCK,
                    title = "Clock",
                    positionOrder = 0
                )
            )
            widgetDao.insert(
                WidgetItem(
                    widgetType = WidgetType.BATTERY,
                    title = "Power & Battery",
                    positionOrder = 1
                )
            )
            widgetDao.insert(
                WidgetItem(
                    widgetType = WidgetType.STORAGE,
                    title = "Storage",
                    positionOrder = 2
                )
            )
            widgetDao.insert(
                WidgetItem(
                    widgetType = WidgetType.NOTES,
                    title = "Desktop Notes",
                    positionOrder = 3
                )
            )
        }
    }

    fun clearIconCache() {
        iconCache.evictAll()
    }
}
