package com.artdroid.launcher.Models

enum class TaskbarStyle {
    TRANSPARENT,
    DARK,
    LIGHT
}

enum class ThemeMode {
    SYSTEM,
    LIGHT,
    DARK
}

enum class IconSizePreset(val dpSize: Int, val label: String) {
    SMALL(44, "Small"),
    MEDIUM(54, "Medium"),
    LARGE(66, "Large")
}

enum class FontScalePreset(val scale: Float, val label: String) {
    COMPACT(0.90f, "Compact"),
    STANDARD(1.00f, "Standard"),
    LARGE(1.15f, "Large")
}

data class LauncherSettings(
    val themeMode: ThemeMode = ThemeMode.DARK,
    val accentColorHex: String = "#0078D4",
    val taskbarStyle: TaskbarStyle = TaskbarStyle.DARK,
    val taskbarRounded: Boolean = true,
    val taskbarCompact: Boolean = false,
    val taskbarAutoHide: Boolean = false,
    val taskbarOpacityPercent: Int = 88,
    val iconSize: IconSizePreset = IconSizePreset.MEDIUM,
    val fontScale: FontScalePreset = FontScalePreset.STANDARD,
    val animationsEnabled: Boolean = true,
    val blurEffectsEnabled: Boolean = true,
    val lowRamMode: Boolean = false,
    val wallpaperKey: String = "wallpaper_fluent_blue",
    val customWallpaperUri: String? = null,
    val userProfileName: String = "ArtDroid User",
    val weatherCityNote: String = "Local Conditions",
    val quickNoteText: String = "Welcome to ArtDroid Launcher.\nTap Edit to write your desktop notes."
)
