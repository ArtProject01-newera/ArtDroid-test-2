package com.artdroid.launcher.Models

import android.graphics.drawable.Drawable

/**
 * Represents a real launchable Android application queried from PackageManager.
 */
data class AppInfo(
    val packageName: String,
    val activityName: String,
    val label: String,
    val icon: Drawable?,
    val category: AppCategory = AppCategory.OTHER,
    val lastUsedTimestamp: Long = 0L,
    val launchCount: Int = 0,
    val isPinnedToStart: Boolean = false,
    val isPinnedToTaskbar: Boolean = false,
    val isPinnedToDesktop: Boolean = false
)

enum class AppCategory(val displayName: String) {
    COMMUNICATION("Communication"),
    MEDIA("Media & Entertainment"),
    PRODUCTIVITY("Productivity"),
    UTILITIES("Utilities & System"),
    INTERNET("Internet & Social"),
    OTHER("Other Apps")
}
