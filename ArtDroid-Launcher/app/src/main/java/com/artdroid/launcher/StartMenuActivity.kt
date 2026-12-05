package com.artdroid.launcher

import android.content.Intent
import android.content.res.Configuration
import android.os.Bundle
import android.provider.Settings
import android.text.Editable
import android.text.TextWatcher
import android.view.View
import android.view.ViewGroup
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import androidx.recyclerview.widget.GridLayoutManager
import com.artdroid.launcher.Adapters.AppListAdapter
import com.artdroid.launcher.Models.AppCategory
import com.artdroid.launcher.Models.AppInfo
import com.artdroid.launcher.databinding.ActivityStartMenuBinding
import kotlinx.coroutines.launch

/**
 * Windows 11-inspired Start Menu overlay featuring user profile, search, pinned apps,
 * recommended/recent apps, category view, and power/system menu.
 */
class StartMenuActivity : AppCompatActivity() {

    private lateinit var binding: ActivityStartMenuBinding
    private lateinit var app: ArtDroidApplication
    private var allApps: List<AppInfo> = emptyList()
    private var showAllAppsMode = false
    private var selectedCategory: AppCategory? = null

    private lateinit var pinnedAdapter: AppListAdapter
    private lateinit var recommendedAdapter: AppListAdapter

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityStartMenuBinding.inflate(layoutInflater)
        setContentView(binding.root)

        app = application as ArtDroidApplication
        val settings = app.settingsPrefs.load()
        binding.tvStartUserName.text = settings.userProfileName
        binding.tvStartUserInitials.text = settings.userProfileName
            .split(" ")
            .mapNotNull { it.firstOrNull()?.uppercaseChar() }
            .take(2)
            .joinToString("")
            .ifEmpty { "AD" }

        CompatHelper.applySystemBarInsetsPadding(binding.startBackdrop)
        applyResponsiveCardWidth()
        setupAdapters()
        setupControls()
        loadApplications()
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        applyResponsiveCardWidth()
        val pinnedCols = CompatHelper.computeResponsiveColumns(newConfig, ResponsiveGridKind.START_PINNED)
        (binding.rvStartPinned.layoutManager as? GridLayoutManager)?.spanCount = pinnedCols
    }

    private fun applyResponsiveCardWidth() {
        val density = resources.displayMetrics.density
        val isWide = resources.configuration.screenWidthDp >= 600
        val lp = binding.startPanelCard.layoutParams
        lp.width = if (isWide) (560 * density).toInt() else ViewGroup.LayoutParams.MATCH_PARENT
        binding.startPanelCard.layoutParams = lp
    }

    private fun setupAdapters() {
        pinnedAdapter = AppListAdapter(
            isCompactGrid = true,
            onAppClick = { launchAndClose(it) },
            onAppLongClick = { showAppContextMenu(it) }
        )
        recommendedAdapter = AppListAdapter(
            isCompactGrid = false,
            onAppClick = { launchAndClose(it) },
            onAppLongClick = { showAppContextMenu(it) }
        )

        val pinnedCols = CompatHelper.computeResponsiveColumns(
            resources.configuration,
            ResponsiveGridKind.START_PINNED
        )
        binding.rvStartPinned.layoutManager = GridLayoutManager(this, pinnedCols)
        binding.rvStartPinned.adapter = pinnedAdapter

        binding.rvStartRecommended.layoutManager = GridLayoutManager(this, 2)
        binding.rvStartRecommended.adapter = recommendedAdapter
    }

    private fun setupControls() {
        binding.startBackdrop.setOnClickListener { finish() }
        binding.startPanelCard.setOnClickListener { /* Consume clicks inside panel */ }

        binding.btnAllAppsToggle.setOnClickListener {
            showAllAppsMode = !showAllAppsMode
            binding.btnAllAppsToggle.text = if (showAllAppsMode) "Back to Pinned" else "All Apps >"
            renderApps()
        }

        binding.btnCategoryFilter.setOnClickListener {
            val categories = listOf<AppCategory?>(null) + AppCategory.values().toList()
            val labels = categories.map { it?.displayName ?: "All Categories" }.toTypedArray()
            AlertDialog.Builder(this)
                .setTitle("Filter by Category")
                .setItems(labels) { _, index ->
                    selectedCategory = categories[index]
                    binding.btnCategoryFilter.text = labels[index]
                    showAllAppsMode = true
                    binding.btnAllAppsToggle.text = "Back to Pinned"
                    renderApps()
                }
                .show()
        }

        binding.btnStartSettings.setOnClickListener {
            startActivity(Intent(this, SettingsActivity::class.java))
            finish()
        }

        binding.btnStartPower.setOnClickListener {
            showPowerMenu()
        }

        binding.etStartSearch.addTextChangedListener(object : TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) = Unit
            override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) = Unit
            override fun afterTextChanged(s: Editable?) {
                renderApps()
            }
        })
    }

    private fun loadApplications() {
        lifecycleScope.launch {
            allApps = app.appRepository.getInstalledApps()
            renderApps()
        }
    }

    private fun renderApps() {
        val query = binding.etStartSearch.text?.toString()?.trim()?.lowercase().orEmpty()
        val filtered = allApps.filter { appItem ->
            val matchesQuery = query.isEmpty() || appItem.label.lowercase().contains(query) ||
                appItem.packageName.lowercase().contains(query)
            val matchesCat = selectedCategory == null || appItem.category == selectedCategory
            matchesQuery && matchesCat
        }

        if (query.isNotEmpty() || showAllAppsMode) {
            binding.tvPinnedSectionLabel.text = if (query.isNotEmpty()) {
                "Search Results (${filtered.size})"
            } else {
                selectedCategory?.displayName ?: "All Applications (${filtered.size})"
            }
            binding.tvRecommendedSectionLabel.visibility = View.GONE
            binding.rvStartRecommended.visibility = View.GONE
            pinnedAdapter.submitList(filtered)
        } else {
            binding.tvPinnedSectionLabel.text = "Pinned"
            binding.tvRecommendedSectionLabel.visibility = View.VISIBLE
            binding.rvStartRecommended.visibility = View.VISIBLE

            val pinned = filtered.filter { it.isPinnedToStart }.ifEmpty { filtered.take(8) }
            pinnedAdapter.submitList(pinned)

            val recommended = filtered
                .sortedWith(compareByDescending<AppInfo> { it.lastUsedTimestamp }.thenByDescending { it.launchCount })
                .take(6)
            recommendedAdapter.submitList(recommended)
        }
    }

    private fun launchAndClose(item: AppInfo) {
        lifecycleScope.launch {
            app.appRepository.launchApplication(item.packageName, item.activityName)
            finish()
        }
    }

    private fun showAppContextMenu(item: AppInfo) {
        val pinLabel = if (item.isPinnedToStart) "Unpin from Start" else "Pin to Start"
        val options = arrayOf("Open", pinLabel, "Pin to Desktop", "App Details")
        AlertDialog.Builder(this)
            .setTitle(item.label)
            .setItems(options) { _, which ->
                when (which) {
                    0 -> launchAndClose(item)
                    1 -> lifecycleScope.launch {
                        app.appRepository.togglePinToStart(item.packageName)
                        loadApplications()
                    }
                    2 -> lifecycleScope.launch {
                        app.appRepository.pinAppToDesktop(item)
                    }
                    3 -> app.appRepository.openAppDetails(item.packageName)
                }
            }
            .show()
    }

    private fun showPowerMenu() {
        val options = arrayOf(
            "Return to Desktop",
            "ArtDroid Settings",
            "Change Default Home Launcher",
            "Android Display & Sleep Settings",
            "Android System Power / Device Settings"
        )
        AlertDialog.Builder(this)
            .setTitle("Power & Session")
            .setItems(options) { _, idx ->
                when (idx) {
                    0 -> finish()
                    1 -> {
                        startActivity(Intent(this, SettingsActivity::class.java))
                        finish()
                    }
                    2 -> {
                        startActivity(Intent(this, MainActivity::class.java))
                        finish()
                    }
                    3 -> runCatching { startActivity(Intent(Settings.ACTION_DISPLAY_SETTINGS)) }
                    4 -> runCatching { startActivity(Intent(Settings.ACTION_SETTINGS)) }
                }
            }
            .show()
    }
}
