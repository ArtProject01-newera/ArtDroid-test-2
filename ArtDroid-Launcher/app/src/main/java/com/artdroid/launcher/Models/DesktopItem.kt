package com.artdroid.launcher.Models

import androidx.room.Entity
import androidx.room.PrimaryKey

enum class DesktopItemType {
    APP_SHORTCUT,
    FOLDER,
    SYSTEM_EXPLORER,
    SYSTEM_SETTINGS,
    WIDGET_SHORTCUT
}

/**
 * Persisted desktop shortcut or folder stored in Room database.
 */
@Entity(tableName = "desktop_items")
data class DesktopItem(
    @PrimaryKey(autoGenerate = true)
    val id: Long = 0L,
    val title: String,
    val packageName: String? = null,
    val activityName: String? = null,
    val itemType: DesktopItemType = DesktopItemType.APP_SHORTCUT,
    val gridX: Int = 0,
    val gridY: Int = 0,
    val folderChildrenPackages: String = "",
    val createdAt: Long = System.currentTimeMillis()
) {
    fun getChildPackagesList(): List<String> =
        if (folderChildrenPackages.isBlank()) emptyList()
        else folderChildrenPackages.split(",").map { it.trim() }.filter { it.isNotEmpty() }
}
