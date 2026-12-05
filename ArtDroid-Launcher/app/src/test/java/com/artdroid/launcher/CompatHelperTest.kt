package com.artdroid.launcher

import org.junit.Assert.assertEquals
import org.junit.Test

class CompatHelperTest {

    @Test
    fun `desktop columns adapt across compact phones standard phones and tablets`() {
        assertEquals(
            4,
            CompatHelper.computeResponsiveColumns(320, 320, false, ResponsiveGridKind.DESKTOP)
        )
        assertEquals(
            6,
            CompatHelper.computeResponsiveColumns(411, 731, true, ResponsiveGridKind.DESKTOP)
        )
        assertEquals(
            5,
            CompatHelper.computeResponsiveColumns(600, 600, false, ResponsiveGridKind.DESKTOP)
        )
        assertEquals(
            7,
            CompatHelper.computeResponsiveColumns(600, 960, true, ResponsiveGridKind.DESKTOP)
        )
        assertEquals(
            8,
            CompatHelper.computeResponsiveColumns(800, 1280, true, ResponsiveGridKind.DESKTOP)
        )
    }

    @Test
    fun `app drawer and start menu adapt for small screens and tablets`() {
        assertEquals(
            3,
            CompatHelper.computeResponsiveColumns(320, 320, false, ResponsiveGridKind.APP_DRAWER)
        )
        assertEquals(
            4,
            CompatHelper.computeResponsiveColumns(360, 360, false, ResponsiveGridKind.START_PINNED)
        )
        assertEquals(
            6,
            CompatHelper.computeResponsiveColumns(600, 800, false, ResponsiveGridKind.START_PINNED)
        )
        assertEquals(
            2,
            CompatHelper.computeResponsiveColumns(320, 320, false, ResponsiveGridKind.FILE_EXPLORER)
        )
        assertEquals(
            4,
            CompatHelper.computeResponsiveColumns(600, 800, false, ResponsiveGridKind.FOLDER_DIALOG)
        )
    }
}
