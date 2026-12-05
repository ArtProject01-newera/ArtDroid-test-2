package com.artdroid.launcher.ViewModels

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.LiveData
import androidx.lifecycle.MutableLiveData
import androidx.lifecycle.viewModelScope
import com.artdroid.launcher.ArtDroidApplication
import com.artdroid.launcher.ArtDroidDatabase
import com.artdroid.launcher.Models.AppInfo
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

enum class AppSortOrder {
    ALPHABETICAL,
    RECENTLY_USED
}

class AppDrawerViewModel(application: Application) : AndroidViewModel(application) {

    private val app = application as ArtDroidApplication
    val repository = app.appRepository
    private val desktopDao = ArtDroidDatabase.getInstance(application).desktopItemDao()

    private var allApps: List<AppInfo> = emptyList()
    private var currentQuery: String = ""
    private var currentSort: AppSortOrder = AppSortOrder.ALPHABETICAL

    private val _filteredApps = MutableLiveData<List<AppInfo>>(emptyList())
    val filteredApps: LiveData<List<AppInfo>> = _filteredApps

    private val _recentApps = MutableLiveData<List<AppInfo>>(emptyList())
    val recentApps: LiveData<List<AppInfo>> = _recentApps

    private val _isLoading = MutableLiveData(true)
    val isLoading: LiveData<Boolean> = _isLoading

    init {
        loadApps()
    }

    fun loadApps() {
        _isLoading.value = true
        viewModelScope.launch {
            allApps = repository.getInstalledApps()
            _isLoading.value = false
            applyFilterAndSort()
        }
    }

    fun setSearchQuery(query: String) {
        currentQuery = query.trim().lowercase()
        applyFilterAndSort()
    }

    fun setSortOrder(order: AppSortOrder) {
        currentSort = order
        applyFilterAndSort()
    }

    private fun applyFilterAndSort() {
        val recent = allApps
            .filter { it.lastUsedTimestamp > 0L }
            .sortedByDescending { it.lastUsedTimestamp }
            .take(6)
        _recentApps.value = recent

        val matching = if (currentQuery.isEmpty()) {
            allApps
        } else {
            allApps.filter {
                it.label.lowercase().contains(currentQuery) ||
                    it.packageName.lowercase().contains(currentQuery)
            }
        }

        _filteredApps.value = when (currentSort) {
            AppSortOrder.ALPHABETICAL -> matching.sortedBy { it.label.lowercase() }
            AppSortOrder.RECENTLY_USED -> matching.sortedWith(
                compareByDescending<AppInfo> { it.lastUsedTimestamp }.thenBy { it.label.lowercase() }
            )
        }
    }

    fun launchApp(appInfo: AppInfo) {
        viewModelScope.launch {
            repository.launchApplication(appInfo.packageName, appInfo.activityName)
            loadApps()
        }
    }

    fun pinToDesktop(appInfo: AppInfo) {
        viewModelScope.launch {
            repository.pinAppToDesktop(appInfo)
            loadApps()
        }
    }

    fun removeFromDesktop(appInfo: AppInfo) {
        viewModelScope.launch(Dispatchers.IO) {
            val existing = desktopDao.getAll().filter { it.packageName == appInfo.packageName }
            existing.forEach { desktopDao.delete(it) }
            withContext(Dispatchers.Main) {
                loadApps()
            }
        }
    }

    fun togglePinToStart(appInfo: AppInfo) {
        viewModelScope.launch {
            repository.togglePinToStart(appInfo.packageName)
            loadApps()
        }
    }

    fun togglePinToTaskbar(appInfo: AppInfo) {
        viewModelScope.launch {
            repository.togglePinToTaskbar(appInfo.packageName)
            loadApps()
        }
    }
}
