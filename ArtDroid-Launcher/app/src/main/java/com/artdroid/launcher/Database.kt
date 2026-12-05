package com.artdroid.launcher

import android.content.Context
import android.content.SharedPreferences
import androidx.room.Dao
import androidx.room.Database
import androidx.room.Delete
import androidx.room.Entity
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.PrimaryKey
import androidx.room.Query
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.TypeConverter
import androidx.room.TypeConverters
import androidx.room.Update
import com.artdroid.launcher.Models.DesktopItem
import com.artdroid.launcher.Models.DesktopItemType
import com.artdroid.launcher.Models.FontScalePreset
import com.artdroid.launcher.Models.IconSizePreset
import com.artdroid.launcher.Models.LauncherSettings
import com.artdroid.launcher.Models.TaskbarStyle
import com.artdroid.launcher.Models.ThemeMode
import com.artdroid.launcher.Models.WidgetItem
import com.artdroid.launcher.Models.WidgetType
import kotlinx.coroutines.flow.Flow

@Entity(tableName = "pinned_apps")
data class PinnedAppEntity(
    @PrimaryKey
    val packageName: String,
    val pinnedToStart: Boolean = false,
    val pinnedToTaskbar: Boolean = false,
    val lastUsedTimestamp: Long = 0L,
    val launchCount: Int = 0
)

class ArtDroidConverters {
    @TypeConverter
    fun fromDesktopItemType(value: DesktopItemType): String = value.name

    @TypeConverter
    fun toDesktopItemType(value: String): DesktopItemType =
        runCatching { DesktopItemType.valueOf(value) }.getOrDefault(DesktopItemType.APP_SHORTCUT)

    @TypeConverter
    fun fromWidgetType(value: WidgetType): String = value.name

    @TypeConverter
    fun toWidgetType(value: String): WidgetType =
        runCatching { WidgetType.valueOf(value) }.getOrDefault(WidgetType.DIGITAL_CLOCK)
}

@Dao
interface DesktopItemDao {
    @Query("SELECT * FROM desktop_items ORDER BY gridY ASC, gridX ASC, id ASC")
    fun observeAll(): Flow<List<DesktopItem>>

    @Query("SELECT * FROM desktop_items ORDER BY gridY ASC, gridX ASC, id ASC")
    suspend fun getAll(): List<DesktopItem>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(item: DesktopItem): Long

    @Update
    suspend fun update(item: DesktopItem)

    @Delete
    suspend fun delete(item: DesktopItem)

    @Query("DELETE FROM desktop_items WHERE id = :itemId")
    suspend fun deleteById(itemId: Long)

    @Query("UPDATE desktop_items SET title = :newTitle WHERE id = :itemId")
    suspend fun rename(itemId: Long, newTitle: String)

    @Query("UPDATE desktop_items SET gridX = :gridX, gridY = :gridY WHERE id = :itemId")
    suspend fun updatePosition(itemId: Long, gridX: Int, gridY: Int)

    @Query("SELECT COUNT(*) FROM desktop_items")
    suspend fun count(): Int
}

@Dao
interface PinnedAppDao {
    @Query("SELECT * FROM pinned_apps")
    fun observeAll(): Flow<List<PinnedAppEntity>>

    @Query("SELECT * FROM pinned_apps")
    suspend fun getAll(): List<PinnedAppEntity>

    @Query("SELECT * FROM pinned_apps WHERE packageName = :pkg LIMIT 1")
    suspend fun getByPackage(pkg: String): PinnedAppEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(entity: PinnedAppEntity)

    @Query("DELETE FROM pinned_apps WHERE packageName = :pkg")
    suspend fun deleteByPackage(pkg: String)
}

@Dao
interface WidgetDao {
    @Query("SELECT * FROM launcher_widgets ORDER BY positionOrder ASC, id ASC")
    fun observeAll(): Flow<List<WidgetItem>>

    @Query("SELECT * FROM launcher_widgets ORDER BY positionOrder ASC, id ASC")
    suspend fun getAll(): List<WidgetItem>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(widget: WidgetItem): Long

    @Update
    suspend fun update(widget: WidgetItem)

    @Delete
    suspend fun delete(widget: WidgetItem)

    @Query("SELECT COUNT(*) FROM launcher_widgets")
    suspend fun count(): Int
}

@Database(
    entities = [DesktopItem::class, PinnedAppEntity::class, WidgetItem::class],
    version = 1,
    exportSchema = true
)
@TypeConverters(ArtDroidConverters::class)
abstract class ArtDroidDatabase : RoomDatabase() {
    abstract fun desktopItemDao(): DesktopItemDao
    abstract fun pinnedAppDao(): PinnedAppDao
    abstract fun widgetDao(): WidgetDao

    companion object {
        @Volatile
        private var INSTANCE: ArtDroidDatabase? = null

        fun getInstance(context: Context): ArtDroidDatabase {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    ArtDroidDatabase::class.java,
                    "artdroid_launcher.db"
                )
                    .fallbackToDestructiveMigration()
                    .build()
                    .also { INSTANCE = it }
            }
        }
    }
}

/**
 * SharedPreferences-backed repository for fast synchronous launcher settings access across activities.
 */
class SettingsPreferences(context: Context) {
    private val prefs: SharedPreferences =
        context.applicationContext.getSharedPreferences("artdroid_settings", Context.MODE_PRIVATE)

    fun load(): LauncherSettings {
        val themeMode = runCatching {
            ThemeMode.valueOf(prefs.getString(KEY_THEME_MODE, ThemeMode.DARK.name) ?: ThemeMode.DARK.name)
        }.getOrDefault(ThemeMode.DARK)

        val taskbarStyle = runCatching {
            TaskbarStyle.valueOf(prefs.getString(KEY_TASKBAR_STYLE, TaskbarStyle.DARK.name) ?: TaskbarStyle.DARK.name)
        }.getOrDefault(TaskbarStyle.DARK)

        val iconSize = runCatching {
            IconSizePreset.valueOf(prefs.getString(KEY_ICON_SIZE, IconSizePreset.MEDIUM.name) ?: IconSizePreset.MEDIUM.name)
        }.getOrDefault(IconSizePreset.MEDIUM)

        val fontScale = runCatching {
            FontScalePreset.valueOf(prefs.getString(KEY_FONT_SCALE, FontScalePreset.STANDARD.name) ?: FontScalePreset.STANDARD.name)
        }.getOrDefault(FontScalePreset.STANDARD)

        return LauncherSettings(
            themeMode = themeMode,
            accentColorHex = prefs.getString(KEY_ACCENT_COLOR, "#0078D4") ?: "#0078D4",
            taskbarStyle = taskbarStyle,
            taskbarRounded = prefs.getBoolean(KEY_TASKBAR_ROUNDED, true),
            taskbarCompact = prefs.getBoolean(KEY_TASKBAR_COMPACT, false),
            taskbarAutoHide = prefs.getBoolean(KEY_TASKBAR_AUTO_HIDE, false),
            taskbarOpacityPercent = prefs.getInt(KEY_TASKBAR_OPACITY, 88),
            iconSize = iconSize,
            fontScale = fontScale,
            animationsEnabled = prefs.getBoolean(KEY_ANIMATIONS, true),
            blurEffectsEnabled = prefs.getBoolean(KEY_BLUR_EFFECTS, true),
            lowRamMode = prefs.getBoolean(KEY_LOW_RAM_MODE, false),
            wallpaperKey = prefs.getString(KEY_WALLPAPER_KEY, "wallpaper_fluent_blue") ?: "wallpaper_fluent_blue",
            customWallpaperUri = prefs.getString(KEY_CUSTOM_WALLPAPER_URI, null),
            userProfileName = prefs.getString(KEY_USER_PROFILE_NAME, "ArtDroid User") ?: "ArtDroid User",
            weatherCityNote = prefs.getString(KEY_WEATHER_NOTE, "Local Conditions") ?: "Local Conditions",
            quickNoteText = prefs.getString(
                KEY_QUICK_NOTE,
                "Welcome to ArtDroid Launcher.\nTap Edit to write your desktop notes."
            ) ?: ""
        )
    }

    fun save(settings: LauncherSettings) {
        prefs.edit()
            .putString(KEY_THEME_MODE, settings.themeMode.name)
            .putString(KEY_ACCENT_COLOR, settings.accentColorHex)
            .putString(KEY_TASKBAR_STYLE, settings.taskbarStyle.name)
            .putBoolean(KEY_TASKBAR_ROUNDED, settings.taskbarRounded)
            .putBoolean(KEY_TASKBAR_COMPACT, settings.taskbarCompact)
            .putBoolean(KEY_TASKBAR_AUTO_HIDE, settings.taskbarAutoHide)
            .putInt(KEY_TASKBAR_OPACITY, settings.taskbarOpacityPercent)
            .putString(KEY_ICON_SIZE, settings.iconSize.name)
            .putString(KEY_FONT_SCALE, settings.fontScale.name)
            .putBoolean(KEY_ANIMATIONS, settings.animationsEnabled)
            .putBoolean(KEY_BLUR_EFFECTS, settings.blurEffectsEnabled)
            .putBoolean(KEY_LOW_RAM_MODE, settings.lowRamMode)
            .putString(KEY_WALLPAPER_KEY, settings.wallpaperKey)
            .putString(KEY_CUSTOM_WALLPAPER_URI, settings.customWallpaperUri)
            .putString(KEY_USER_PROFILE_NAME, settings.userProfileName)
            .putString(KEY_WEATHER_NOTE, settings.weatherCityNote)
            .putString(KEY_QUICK_NOTE, settings.quickNoteText)
            .apply()
    }

    fun update(transform: (LauncherSettings) -> LauncherSettings): LauncherSettings {
        val updated = transform(load())
        save(updated)
        return updated
    }

    fun getSafTreeUri(): String? = prefs.getString(KEY_SAF_TREE_URI, null)

    fun setSafTreeUri(uriString: String?) {
        prefs.edit().putString(KEY_SAF_TREE_URI, uriString).apply()
    }

    fun hasInitializedLowRamDefault(): Boolean = prefs.getBoolean(KEY_LOW_RAM_INITIALIZED, false)

    fun markLowRamInitialized() {
        prefs.edit().putBoolean(KEY_LOW_RAM_INITIALIZED, true).apply()
    }

    companion object {
        private const val KEY_THEME_MODE = "theme_mode"
        private const val KEY_ACCENT_COLOR = "accent_color"
        private const val KEY_TASKBAR_STYLE = "taskbar_style"
        private const val KEY_TASKBAR_ROUNDED = "taskbar_rounded"
        private const val KEY_TASKBAR_COMPACT = "taskbar_compact"
        private const val KEY_TASKBAR_AUTO_HIDE = "taskbar_auto_hide"
        private const val KEY_TASKBAR_OPACITY = "taskbar_opacity"
        private const val KEY_ICON_SIZE = "icon_size"
        private const val KEY_FONT_SCALE = "font_scale"
        private const val KEY_ANIMATIONS = "animations_enabled"
        private const val KEY_BLUR_EFFECTS = "blur_effects_enabled"
        private const val KEY_LOW_RAM_MODE = "low_ram_mode"
        private const val KEY_LOW_RAM_INITIALIZED = "low_ram_initialized"
        private const val KEY_WALLPAPER_KEY = "wallpaper_key"
        private const val KEY_CUSTOM_WALLPAPER_URI = "custom_wallpaper_uri"
        private const val KEY_USER_PROFILE_NAME = "user_profile_name"
        private const val KEY_WEATHER_NOTE = "weather_note"
        private const val KEY_QUICK_NOTE = "quick_note"
        private const val KEY_SAF_TREE_URI = "saf_tree_uri"
    }
}
