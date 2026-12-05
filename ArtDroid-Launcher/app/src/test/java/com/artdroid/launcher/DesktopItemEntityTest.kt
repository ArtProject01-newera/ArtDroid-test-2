package com.artdroid.launcher

import com.artdroid.launcher.Models.DesktopItem
import com.artdroid.launcher.Models.DesktopItemType
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class DesktopItemEntityTest {

    @Test
    fun `folder child packages split trims blanks and preserves order`() {
        val folder = DesktopItem(
            id = 1L,
            title = "Work",
            itemType = DesktopItemType.FOLDER,
            folderChildrenPackages = "com.example.docs, , com.example.mail , com.example.notes"
        )
        assertEquals(
            listOf("com.example.docs", "com.example.mail", "com.example.notes"),
            folder.getChildPackagesList()
        )
    }

    @Test
    fun `empty folder child packages returns empty list`() {
        val folder = DesktopItem(
            id = 2L,
            title = "Empty",
            itemType = DesktopItemType.FOLDER,
            folderChildrenPackages = ""
        )
        assertTrue(folder.getChildPackagesList().isEmpty())
    }
}
