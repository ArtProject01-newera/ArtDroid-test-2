package com.artdroid.launcher.ViewModels

import android.app.Application
import android.net.Uri
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.LiveData
import androidx.lifecycle.MutableLiveData
import androidx.lifecycle.viewModelScope
import com.artdroid.launcher.ArtDroidApplication
import com.artdroid.launcher.Models.FontScalePreset
import com.artdroid.launcher.Models.IconSizePreset
import com.artdroid.launcher.Models.LauncherSettings
import com.artdroid.launcher.Models.TaskbarStyle
import com.artdroid.launcher.Models.ThemeMode
import com.artdroid.launcher.ThemeManager
import com.artdroid.launcher.WallpaperManager
import kotlinx.coroutines.launch

class SettingsViewModel(application: Application) : AndroidViewModel(application) {

    private val app = application as ArtDroidApplication
    private val prefs = app.settingsPrefs

    private val _settings = MutableLiveData(prefs.load())
    val settings: LiveData<LauncherSettings> = _settings

    private val _toastMessage = MutableLiveData<String?>(null)
    val toastMessage: LiveData<String?> = _toastMessage

    fun updateSettings(transform: (LauncherSettings) -> LauncherSettings) {
        val updated = prefs.update(transform)
        _settings.value = updated
    }

    fun setThemeMode(mode: ThemeMode) {
        updateSettings { it.copy(themeMode = mode) }
        _settings.value?.let { ThemeManager.applyTheme(it) }
    }

    fun setAccentColor(hex: String) {
        updateSettings { it.copy(accentColorHex = hex) }
    }

    fun setTaskbarStyle(style: TaskbarStyle) {
        updateSettings { it.copy(taskbarStyle = style) }
    }

    fun setTaskbarOpacity(percent: Int) {
        updateSettings { it.copy(taskbarOpacityPercent = percent.coerceIn(25, 100)) }
    }

    fun setTaskbarRounded(rounded: Boolean) {
        updateSettings { it.copy(taskbarRounded = rounded) }
    }

    fun setTaskbarCompact(compact: Boolean) {
        updateSettings { it.copy(taskbarCompact = compact) }
    }

    fun setTaskbarAutoHide(autoHide: Boolean) {
        updateSettings { it.copy(taskbarAutoHide = autoHide) }
    }

    fun setIconSize(preset: IconSizePreset) {
        updateSettings { it.copy(iconSize = preset) }
    }

    fun setFontScale(preset: FontScalePreset) {
        updateSettings { it.copy(fontScale = preset) }
    }

    fun setAnimationsEnabled(enabled: Boolean) {
        updateSettings { it.copy(animationsEnabled = enabled) }
    }

    fun setBlurEnabled(enabled: Boolean) {
        updateSettings { it.copy(blurEffectsEnabled = enabled) }
    }

    fun setLowRamMode(enabled: Boolean) {
        updateSettings {
            it.copy(
                lowRamMode = enabled,
                blurEffectsEnabled = if (enabled) false else it.blurEffectsEnabled,
                animationsEnabled = if (enabled) false else true
            )
        }
    }

    fun selectPresetWallpaper(key: String) {
        updateSettings { it.copy(wallpaperKey = key, customWallpaperUri = null) }
        _toastMessage.value = "Desktop wallpaper updated"
    }

    fun applyCustomWallpaper(uri: Uri) {
        val lowRam = _settings.value?.lowRamMode ?: false
        viewModelScope.launch {
            val savedPath = WallpaperManager.saveCustomWallpaperFromUri(app, uri, lowRam)
            if (savedPath != null) {
                updateSettings { it.copy(customWallpaperUri = savedPath) }
                _toastMessage.value = "Custom wallpaper cropped and saved"
            } else {
                _toastMessage.value = "Could not load selected image"
            }
        }
    }

    fun syncToSystemWallpaper() {
        val current = _settings.value ?: return
        viewModelScope.launch {
            val ok = WallpaperManager.applyToSystemWallpaper(app, current)
            _toastMessage.value = if (ok) {
                "Applied to Android system wallpaper"
            } else {
                "Unable to set system wallpaper"
            }
        }
    }

    fun setUserProfileName(name: String) {
        val clean = name.trim()
        if (clean.isNotEmpty()) {
            updateSettings { it.copy(userProfileName = clean) }
        }
    }

    fun clearToast() {
        _toastMessage.value = null
    }
}
