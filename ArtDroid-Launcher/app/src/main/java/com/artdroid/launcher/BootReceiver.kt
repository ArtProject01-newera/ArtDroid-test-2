package com.artdroid.launcher

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/**
 * Ensures ArtDroid Launcher preferences and seed state are verified on device boot.
 * Android launches LauncherActivity automatically via CATEGORY_HOME when set as default Home app.
 */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent?) {
        val action = intent?.action ?: return
        if (action == Intent.ACTION_BOOT_COMPLETED || action == Intent.ACTION_LOCKED_BOOT_COMPLETED) {
            val prefs = SettingsPreferences(context)
            ThemeManager.applyTheme(prefs.load())
        }
    }
}
