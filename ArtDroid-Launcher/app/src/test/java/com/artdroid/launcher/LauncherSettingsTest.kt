package com.artdroid.launcher

import com.artdroid.launcher.Models.FontScalePreset
import com.artdroid.launcher.Models.IconSizePreset
import com.artdroid.launcher.Models.LauncherSettings
import com.artdroid.launcher.Models.TaskbarStyle
import com.artdroid.launcher.Models.ThemeMode
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class LauncherSettingsTest {

    @Test
    fun `default launcher settings provide safe fluent defaults`() {
        val defaults = LauncherSettings()
        assertEquals(ThemeMode.DARK, defaults.themeMode)
        assertEquals(TaskbarStyle.DARK, defaults.taskbarStyle)
        assertEquals(IconSizePreset.MEDIUM, defaults.iconSize)
        assertEquals(FontScalePreset.STANDARD, defaults.fontScale)
        assertTrue(defaults.taskbarRounded)
        assertFalse(defaults.lowRamMode)
        assertEquals("#0078D4", defaults.accentColorHex)
    }

    @Test
    fun `converters map widget and desktop item enums safely`() {
        val converters = ArtDroidConverters()
        assertEquals(
            com.artdroid.launcher.Models.DesktopItemType.APP_SHORTCUT,
            converters.toDesktopItemType("UNKNOWN_VALUE")
        )
        assertEquals(
            com.artdroid.launcher.Models.WidgetType.DIGITAL_CLOCK,
            converters.toWidgetType("INVALID_WIDGET")
        )
    }
}
