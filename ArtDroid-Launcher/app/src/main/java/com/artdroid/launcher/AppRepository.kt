package com.artdroid.launcher

import android.app.DownloadManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.content.pm.ResolveInfo
import android.net.Uri
import android.os.Build
import android.provider.AlarmClock
import android.provider.ContactsContract
import android.provider.MediaStore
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
                val icon = loadCachedIcon(key, info, activityInfo.applicationInfo, forceRefreshIcons)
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
        cacheKey: String,
        resolveInfo: ResolveInfo,
        applicationInfo: ApplicationInfo?,
        forceRefresh: Boolean
    ): Drawable? {
        if (!forceRefresh) {
            iconCache.get(cacheKey)?.let { return it }
        }
        val drawable = runCatching { resolveInfo.loadIcon(pm) }.getOrNull()
            ?: runCatching {
                if (applicationInfo != null) pm.getApplicationIcon(applicationInfo)
                else null
            }.getOrNull()
        if (drawable != null) {
            iconCache.put(cacheKey, drawable)
        }
        return drawable
    }

    fun getIconForPackage(packageName: String): Drawable? {
        iconCache.get(packageName)?.let { return it }
        val launchIntent = pm.getLaunchIntentForPackage(packageName)
        val resolveDrawable = if (launchIntent != null) {
            runCatching {
                val ri = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    pm.resolveActivity(launchIntent, PackageManager.ResolveInfoFlags.of(0))
                } else {
                    @Suppress("DEPRECATION")
                    pm.resolveActivity(launchIntent, 0)
                }
                ri?.loadIcon(pm)
            }.getOrNull()
        } else {
            null
        }
        val drawable = resolveDrawable ?: runCatching { pm.getApplicationIcon(packageName) }.getOrNull()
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

    suspend fun toggleDesktopPin(
        packageName: String,
        activityName: String,
        label: String
    ): Boolean = withContext(Dispatchers.IO) {
        val existing = desktopDao.getAll().firstOrNull { it.packageName == packageName }
        if (existing != null) {
            desktopDao.deleteById(existing.id)
            false
        } else {
            val nextIndex = desktopDao.count()
            desktopDao.insert(
                DesktopItem(
                    title = label,
                    packageName = packageName,
                    activityName = activityName,
                    itemType = DesktopItemType.APP_SHORTCUT,
                    gridX = nextIndex % 4,
                    gridY = nextIndex / 4
                )
            )
            true
        }
    }

    /**
     * Detects which core utility roles already have a native installed Android app
     * so built-in fallback apps do not duplicate existing device applications.
     */
    fun detectInstalledFunctionalRoles(apps: List<AppInfo>): Set<String> {
        val roles = HashSet<String>()

        fun hasResolvable(intent: Intent): Boolean {
            val resolved = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                pm.resolveActivity(intent, PackageManager.ResolveInfoFlags.of(PackageManager.MATCH_DEFAULT_ONLY.toLong()))
            } else {
                @Suppress("DEPRECATION")
                pm.resolveActivity(intent, PackageManager.MATCH_DEFAULT_ONLY)
            }
            val pkg = resolved?.activityInfo?.packageName
            return !pkg.isNullOrBlank() && pkg != context.packageName
        }

        if (hasResolvable(Intent(Intent.ACTION_VIEW, Uri.parse("https://example.com")))) roles.add("browser")
        if (hasResolvable(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_APP_CALCULATOR))) roles.add("calculator")
        if (hasResolvable(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_APP_CALENDAR))) roles.add("calendar")
        if (hasResolvable(Intent(AlarmClock.ACTION_SHOW_ALARMS))) roles.add("clock")
        if (hasResolvable(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_APP_GALLERY))) roles.add("gallery")
        if (hasResolvable(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_APP_MUSIC))) roles.add("music")
        if (hasResolvable(Intent(MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA))) roles.add("camera")
        if (hasResolvable(Intent(Intent.ACTION_VIEW, ContactsContract.Contacts.CONTENT_URI))) roles.add("contacts")
        if (hasResolvable(Intent(Intent.ACTION_DIAL))) roles.add("phone")
        if (hasResolvable(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_APP_MESSAGING))) roles.add("messages")
        if (hasResolvable(Intent(DownloadManager.ACTION_VIEW_DOWNLOADS))) roles.add("downloads")
        if (pm.getLaunchIntentForPackage("com.android.vending") != null) roles.add("playstore")
        if (hasResolvable(Intent(Settings.ACTION_SETTINGS))) roles.add("settings")

        for (app in apps) {
            val text = "${app.packageName} ${app.label}".lowercase()
            if (text.contains("documentsui") || text.contains("filemanager") || text.contains("file manager") || text.contains("myfiles") || app.label.equals("Files", ignoreCase = true)) {
                roles.add("file_manager")
            }
            if (text.contains("chrome") || text.contains("browser") || text.contains("firefox") || text.contains("opera") || text.contains("brave") || text.contains("edge")) {
                roles.add("browser")
            }
            if (text.contains("calc") || text.contains("kalkulator")) {
                roles.add("calculator")
            }
            if (text.contains("calendar") || text.contains("kalender")) {
                roles.add("calendar")
            }
            if (text.contains("deskclock") || text.contains("alarm") || text.contains("clock") || app.label.equals("Jam", ignoreCase = true)) {
                roles.add("clock")
            }
            if (text.contains("photos") || text.contains("gallery") || text.contains("galeri") || text.contains("album")) {
                roles.add("gallery")
            }
            if (text.contains("camera") || text.contains("kamera")) {
                roles.add("camera")
            }
            if (text.contains("music") || text.contains("musik") || text.contains("spotify") || text.contains("phonograph")) {
                roles.add("music")
            }
            if (text.contains("videoplayer") || text.contains("video player") || text.contains("vlc") || text.contains("mxtech")) {
                roles.add("video_player")
            }
            if (text.contains("keep") || text.contains("notes") || text.contains("notepad") || text.contains("catatan")) {
                roles.add("notes")
            }
            if (text.contains("contacts") || text.contains("kontak")) {
                roles.add("contacts")
            }
            if (text.contains("dialer") || app.label.equals("Phone", ignoreCase = true) || app.label.equals("Telepon", ignoreCase = true)) {
                roles.add("phone")
            }
            if (text.contains("messaging") || text.contains("mms") || app.label.equals("Messages", ignoreCase = true) || app.label.equals("Pesan", ignoreCase = true)) {
                roles.add("messages")
            }
            if (text.contains("downloads") || app.label.equals("Unduhan", ignoreCase = true)) {
                roles.add("downloads")
            }
            if (app.packageName == "com.android.vending" || text.contains("play store")) {
                roles.add("playstore")
            }
            if (app.packageName == "com.android.settings" || text.contains("settings") || app.label.equals("Setelan", ignoreCase = true)) {
                roles.add("settings")
            }
        }
        return roles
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
                    title = "File Manager",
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
