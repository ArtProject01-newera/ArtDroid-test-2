package com.artdroid.launcher

import android.app.ActivityManager
import android.content.Context
import android.graphics.Color
import android.os.Build
import androidx.appcompat.app.AppCompatDelegate
import com.artdroid.launcher.Models.LauncherSettings
import com.artdroid.launcher.Models.ThemeMode

/**
 * Manages Windows 11 Fluent light/dark themes, accent colors, and Low RAM performance flags.
 */
object ThemeManager {

    val ACCENT_PALETTE = listOf(
        "#0078D4" to "Fluent Blue",
        "#0063B1" to "Sapphire",
        "#0F7B0F" to "Emerald",
        "#744DA9" to "Iris Violet",
        "#C42B1C" to "Crimson",
        "#CA5010" to "Amber Copper",
        "#038387" to "Teal Slate"
    )

    fun applyTheme(settings: LauncherSettings) {
        val nightMode = when (settings.themeMode) {
            ThemeMode.LIGHT -> AppCompatDelegate.MODE_NIGHT_NO
            ThemeMode.DARK -> AppCompatDelegate.MODE_NIGHT_YES
            ThemeMode.SYSTEM -> AppCompatDelegate.MODE_NIGHT_FOLLOW_SYSTEM
        }
        AppCompatDelegate.setDefaultNightMode(nightMode)
    }

    fun parseAccentColor(hex: String): Int {
        return runCatching { Color.parseColor(hex) }.getOrDefault(Color.parseColor("#0078D4"))
    }

    fun isLowRamDevice(context: Context): Boolean {
        val activityManager = context.getSystemService(Context.ACTIVITY_SERVICE) as? ActivityManager
            ?: return false
        if (activityManager.isLowRamDevice) return true
        val memInfo = ActivityManager.MemoryInfo()
        activityManager.getMemoryInfo(memInfo)
        val totalRamGb = memInfo.totalMem / (1024.0 * 1024.0 * 1024.0)
        return totalRamGb <= 3.1
    }

    fun autoDetectLowRamSettings(context: Context, prefs: SettingsPreferences) {
        if (prefs.hasInitializedLowRamDefault()) return
        prefs.markLowRamInitialized()

        val activityManager = context.getSystemService(Context.ACTIVITY_SERVICE) as? ActivityManager
        val isAndroidGoOrVeryLowRam = activityManager?.isLowRamDevice == true
        if (isLowRamDevice(context)) {
            prefs.update {
                it.copy(
                    lowRamMode = true,
                    blurEffectsEnabled = false,
                    animationsEnabled = !isAndroidGoOrVeryLowRam
                )
            }
        }
    }

    fun supportsDynamicWindowBlur(): Boolean {
        return Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
    }
}
