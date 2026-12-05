package com.artdroid.launcher.Models

import androidx.room.Entity
import androidx.room.PrimaryKey

enum class WidgetType(val title: String, val description: String) {
    DIGITAL_CLOCK("Digital Clock", "Windows-style desktop time & date card"),
    CALENDAR("Calendar", "Month day, weekday, and quick schedule"),
    NOTES("Quick Notes", "Persistent sticky note pad"),
    BATTERY("Battery & Power", "Charge level, health, and charging status"),
    STORAGE("Storage Monitor", "Internal storage free vs. used space"),
    WEATHER("Weather Snapshot", "Local condition & temperature note"),
    MUSIC_CONTROLS("Media Controls", "System play/pause/next media controller"),
    APP_SHORTCUT("App Shortcut Tile", "Quick launch tile for a pinned app")
}

@Entity(tableName = "launcher_widgets")
data class WidgetItem(
    @PrimaryKey(autoGenerate = true)
    val id: Long = 0L,
    val widgetType: WidgetType,
    val title: String,
    val customData: String = "",
    val positionOrder: Int = 0,
    val isEnabled: Boolean = true
)
