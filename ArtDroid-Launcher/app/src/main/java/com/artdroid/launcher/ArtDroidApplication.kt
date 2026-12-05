package com.artdroid.launcher

import android.app.Application
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch

class ArtDroidApplication : Application() {

    private val applicationScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    lateinit var settingsPrefs: SettingsPreferences
        private set

    lateinit var appRepository: AppRepository
        private set

    override fun onCreate() {
        super.onCreate()
        settingsPrefs = SettingsPreferences(this)
        ThemeManager.autoDetectLowRamSettings(this, settingsPrefs)
        ThemeManager.applyTheme(settingsPrefs.load())
        appRepository = AppRepository(this)
        applicationScope.launch {
            appRepository.ensureDefaultDesktopSeed()
        }
    }

    override fun onLowMemory() {
        super.onLowMemory()
        appRepository.clearIconCache()
    }

    @Suppress("DEPRECATION")
    override fun onTrimMemory(level: Int) {
        super.onTrimMemory(level)
        if (level >= TRIM_MEMORY_RUNNING_LOW || level >= TRIM_MEMORY_BACKGROUND) {
            appRepository.clearIconCache()
        }
    }
}
