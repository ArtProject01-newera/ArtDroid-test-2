package com.artdroid.launcher.ViewModels

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.LiveData
import androidx.lifecycle.MutableLiveData
import androidx.lifecycle.asLiveData
import androidx.lifecycle.viewModelScope
import com.artdroid.launcher.ArtDroidApplication
import com.artdroid.launcher.ArtDroidDatabase
import com.artdroid.launcher.Models.AppInfo
import com.artdroid.launcher.Models.DesktopItem
import com.artdroid.launcher.Models.LauncherSettings
import com.artdroid.launcher.Models.WidgetItem
import com.artdroid.launcher.Models.WidgetType
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

class DesktopViewModel(application: Application) : AndroidViewModel(application) {

    private val app = application as ArtDroidApplication
    private val db = ArtDroidDatabase.getInstance(application)
    private val desktopDao = db.desktopItemDao()
    private val widgetDao = db.widgetDao()
    val repository = app.appRepository
    val settingsPrefs = app.settingsPrefs

    val desktopItems: LiveData<List<DesktopItem>> = desktopDao.observeAll().asLiveData()
    val widgets: LiveData<List<WidgetItem>> = widgetDao.observeAll().asLiveData()

    private val _installedApps = MutableLiveData<List<AppInfo>>(emptyList())
    val installedApps: LiveData<List<AppInfo>> = _installedApps

    private val _settings = MutableLiveData(settingsPrefs.load())
    val settings: LiveData<LauncherSettings> = _settings

    init {
        refreshInstalledApps()
    }

    fun reloadSettings() {
        _settings.value = settingsPrefs.load()
    }

    fun refreshInstalledApps() {
        viewModelScope.launch {
            _installedApps.value = repository.getInstalledApps()
        }
    }

    fun launchApp(packageName: String, activityName: String? = null) {
        viewModelScope.launch {
            repository.launchApplication(packageName, activityName)
            _installedApps.value = repository.getInstalledApps()
        }
    }

    fun renameDesktopItem(item: DesktopItem, newTitle: String) {
        val clean = newTitle.trim()
        if (clean.isEmpty()) return
        viewModelScope.launch(Dispatchers.IO) {
            desktopDao.rename(item.id, clean)
        }
    }

    fun removeDesktopItem(item: DesktopItem) {
        viewModelScope.launch(Dispatchers.IO) {
            desktopDao.deleteById(item.id)
        }
    }

    fun updateDesktopOrder(reordered: List<DesktopItem>, columns: Int) {
        viewModelScope.launch(Dispatchers.IO) {
            reordered.forEachIndexed { index, item ->
                val x = index % columns.coerceAtLeast(1)
                val y = index / columns.coerceAtLeast(1)
                if (item.gridX != x || item.gridY != y) {
                    desktopDao.updatePosition(item.id, x, y)
                }
            }
        }
    }

    fun createFolder(title: String, childPackages: List<String> = emptyList()) {
        viewModelScope.launch {
            repository.createDesktopFolder(title, childPackages)
        }
    }

    fun addAppToFolder(folder: DesktopItem, packageName: String) {
        viewModelScope.launch(Dispatchers.IO) {
            val current = folder.getChildPackagesList().toMutableList()
            if (!current.contains(packageName)) {
                current.add(packageName)
                desktopDao.update(folder.copy(folderChildrenPackages = current.joinToString(",")))
            }
        }
    }

    fun addWidget(type: WidgetType, title: String = type.title, customData: String = "") {
        viewModelScope.launch(Dispatchers.IO) {
            val count = widgetDao.count()
            widgetDao.insert(
                WidgetItem(
                    widgetType = type,
                    title = title,
                    customData = customData,
                    positionOrder = count
                )
            )
        }
    }

    fun removeWidget(widget: WidgetItem) {
        viewModelScope.launch(Dispatchers.IO) {
            widgetDao.delete(widget)
        }
    }

    fun updateQuickNote(noteText: String) {
        val updated = settingsPrefs.update { it.copy(quickNoteText = noteText) }
        _settings.value = updated
    }
}
