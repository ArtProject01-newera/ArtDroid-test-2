package com.artdroid.launcher

import android.app.Activity
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.res.Configuration
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.os.Build
import android.provider.Settings
import android.view.View
import androidx.core.content.ContextCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

enum class ResponsiveGridKind {
    DESKTOP,
    APP_DRAWER,
    START_PINNED,
    FILE_EXPLORER,
    FOLDER_DIALOG
}

/**
 * Central Android 5.0 (API 21) -> Android 15+ (API 35+) compatibility and responsive layout helper.
 * Provides safe API fallbacks for older OS versions and Edge-to-Edge WindowInsets handling for newer versions.
 */
object CompatHelper {

    /**
     * Pure calculation for responsive column counts across small phones (320dp+), standard phones,
     * foldables, and tablets (600dp+ / 720dp+) in portrait and landscape orientations.
     */
    fun computeResponsiveColumns(
        smallestWidthDp: Int,
        screenWidthDp: Int,
        isLandscape: Boolean,
        kind: ResponsiveGridKind
    ): Int {
        val effectiveSw = if (smallestWidthDp > 0) smallestWidthDp else screenWidthDp
        val isLargeTablet = effectiveSw >= 720
        val isTablet = effectiveSw >= 600
        val isCompactPhone = screenWidthDp in 1..359

        return when (kind) {
            ResponsiveGridKind.DESKTOP -> when {
                isLargeTablet && isLandscape -> 8
                isLargeTablet -> 6
                isTablet && isLandscape -> 7
                isTablet -> 5
                isLandscape -> 6
                isCompactPhone -> 4
                else -> 4
            }
            ResponsiveGridKind.APP_DRAWER -> when {
                isLargeTablet && isLandscape -> 8
                isLargeTablet -> 6
                isTablet && isLandscape -> 7
                isTablet -> 5
                isLandscape -> 6
                isCompactPhone -> 3
                else -> 4
            }
            ResponsiveGridKind.START_PINNED -> when {
                isTablet -> 6
                isLandscape -> 5
                else -> 4
            }
            ResponsiveGridKind.FILE_EXPLORER -> when {
                isLargeTablet -> 6
                isTablet || isLandscape -> 4
                isCompactPhone -> 2
                else -> 3
            }
            ResponsiveGridKind.FOLDER_DIALOG -> when {
                isTablet -> 4
                else -> 3
            }
        }
    }

    fun computeResponsiveColumns(config: Configuration, kind: ResponsiveGridKind): Int {
        val isLandscape = config.orientation == Configuration.ORIENTATION_LANDSCAPE
        return computeResponsiveColumns(
            smallestWidthDp = config.smallestScreenWidthDp,
            screenWidthDp = config.screenWidthDp,
            isLandscape = isLandscape,
            kind = kind
        )
    }

    fun isTablet(context: Context): Boolean {
        val cfg = context.resources.configuration
        val sw = if (cfg.smallestScreenWidthDp > 0) cfg.smallestScreenWidthDp else cfg.screenWidthDp
        return sw >= 600
    }

    /**
     * Applies system bar & display cutout insets as padding so UI never overlaps status/nav bars
     * on Android 15 (API 35) edge-to-edge while preserving compact padding on Android 5.0 (API 21).
     */
    fun applySystemBarInsetsPadding(
        targetView: View,
        applyTop: Boolean = true,
        applyBottom: Boolean = true,
        applyHorizontal: Boolean = true
    ) {
        val baseLeft = targetView.paddingLeft
        val baseTop = targetView.paddingTop
        val baseRight = targetView.paddingRight
        val baseBottom = targetView.paddingBottom

        ViewCompat.setOnApplyWindowInsetsListener(targetView) { view, windowInsets ->
            val insets = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
            )
            view.setPadding(
                if (applyHorizontal) baseLeft + insets.left else baseLeft,
                if (applyTop) baseTop + insets.top else baseTop,
                if (applyHorizontal) baseRight + insets.right else baseRight,
                if (applyBottom) baseBottom + insets.bottom else baseBottom
            )
            windowInsets
        }
        ViewCompat.requestApplyInsets(targetView)
    }

    /**
     * Registers a BroadcastReceiver safely across Android 5.0 (API 21) through Android 14+ (API 34+).
     */
    fun registerLocalReceiver(context: Context, receiver: BroadcastReceiver, filter: IntentFilter) {
        ContextCompat.registerReceiver(
            context,
            receiver,
            filter,
            ContextCompat.RECEIVER_NOT_EXPORTED
        )
    }

    /**
     * Returns Battery Saver settings Intent on API 22+, falling back to Power Usage on Android 5.0 (API 21).
     */
    fun createBatterySettingsIntent(): Intent {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP_MR1) {
            Intent(Settings.ACTION_BATTERY_SAVER_SETTINGS)
        } else {
            Intent(Intent.ACTION_POWER_USAGE_SUMMARY)
        }
    }

    /**
     * Checks active network transport on API 23+ or falls back to ConnectivityManager.activeNetworkInfo on API 21-22.
     */
    fun getNetworkStatusLabel(context: Context): Pair<Boolean, String> {
        val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
            ?: return false to "Offline"

        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            val caps = cm.getNetworkCapabilities(cm.activeNetwork)
            when {
                caps == null -> false to "Offline"
                caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) -> true to "Wi-Fi"
                caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) -> true to "Mobile Data"
                caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET) -> true to "Ethernet"
                else -> true to "Connected"
            }
        } else {
            @Suppress("DEPRECATION")
            val info = cm.activeNetworkInfo
            if (info?.isConnected == true) {
                true to (info.typeName ?: "Connected")
            } else {
                false to "Offline"
            }
        }
    }

    fun applyOpenTransition(activity: Activity, enterAnim: Int, exitAnim: Int) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            activity.overrideActivityTransition(Activity.OVERRIDE_TRANSITION_OPEN, enterAnim, exitAnim)
        } else {
            @Suppress("DEPRECATION")
            activity.overridePendingTransition(enterAnim, exitAnim)
        }
    }

    fun applyCloseTransition(activity: Activity, enterAnim: Int, exitAnim: Int) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            activity.overrideActivityTransition(Activity.OVERRIDE_TRANSITION_CLOSE, enterAnim, exitAnim)
        } else {
            @Suppress("DEPRECATION")
            activity.overridePendingTransition(enterAnim, exitAnim)
        }
    }
}
