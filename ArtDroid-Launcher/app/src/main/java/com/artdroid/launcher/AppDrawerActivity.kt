package com.artdroid.launcher

import android.content.res.Configuration
import android.os.Bundle
import android.text.Editable
import android.text.TextWatcher
import android.view.View
import android.widget.Toast
import androidx.activity.viewModels
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.recyclerview.widget.GridLayoutManager
import androidx.recyclerview.widget.LinearLayoutManager
import com.artdroid.launcher.Adapters.AppListAdapter
import com.artdroid.launcher.Models.AppInfo
import com.artdroid.launcher.ViewModels.AppDrawerViewModel
import com.artdroid.launcher.ViewModels.AppSortOrder
import com.artdroid.launcher.databinding.ActivityAppDrawerBinding

/**
 * Full Application Drawer backed by Android PackageManager.
 * Supports search, A-Z / Recently used sorting, recently used strip, pinning to Desktop/Start/Taskbar,
 * removing desktop shortcuts, and opening Android App Details.
 */
class AppDrawerActivity : AppCompatActivity() {

    private lateinit var binding: ActivityAppDrawerBinding
    private val viewModel: AppDrawerViewModel by viewModels()

    private lateinit var allAppsAdapter: AppListAdapter
    private lateinit var recentAppsAdapter: AppListAdapter

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityAppDrawerBinding.inflate(layoutInflater)
        setContentView(binding.root)
        CompatHelper.applySystemBarInsetsPadding(binding.root)

        setupRecyclerViews()
        setupControls()
        observeViewModel()

        if (intent.getBooleanExtra(EXTRA_FOCUS_SEARCH, false)) {
            binding.etDrawerSearch.requestFocus()
        }
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        val span = CompatHelper.computeResponsiveColumns(newConfig, ResponsiveGridKind.APP_DRAWER)
        (binding.rvDrawerAllApps.layoutManager as? GridLayoutManager)?.spanCount = span
    }

    private fun setupRecyclerViews() {
        val span = CompatHelper.computeResponsiveColumns(
            resources.configuration,
            ResponsiveGridKind.APP_DRAWER
        )

        allAppsAdapter = AppListAdapter(
            isCompactGrid = true,
            onAppClick = { app ->
                viewModel.launchApp(app)
                finish()
            },
            onAppLongClick = { app -> showAppActionsDialog(app) }
        )

        recentAppsAdapter = AppListAdapter(
            isCompactGrid = true,
            onAppClick = { app ->
                viewModel.launchApp(app)
                finish()
            },
            onAppLongClick = { app -> showAppActionsDialog(app) }
        )

        binding.rvDrawerAllApps.layoutManager = GridLayoutManager(this, span)
        binding.rvDrawerAllApps.adapter = allAppsAdapter

        binding.rvDrawerRecent.layoutManager =
            LinearLayoutManager(this, LinearLayoutManager.HORIZONTAL, false)
        binding.rvDrawerRecent.adapter = recentAppsAdapter
    }

    private fun setupControls() {
        binding.btnDrawerBack.setOnClickListener { finish() }

        binding.btnSortAZ.setOnClickListener {
            viewModel.setSortOrder(AppSortOrder.ALPHABETICAL)
            binding.btnSortAZ.isSelected = true
            binding.btnSortRecent.isSelected = false
        }

        binding.btnSortRecent.setOnClickListener {
            viewModel.setSortOrder(AppSortOrder.RECENTLY_USED)
            binding.btnSortAZ.isSelected = false
            binding.btnSortRecent.isSelected = true
        }

        binding.etDrawerSearch.addTextChangedListener(object : TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) = Unit
            override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) = Unit
            override fun afterTextChanged(s: Editable?) {
                viewModel.setSearchQuery(s?.toString().orEmpty())
            }
        })
    }

    private fun observeViewModel() {
        viewModel.isLoading.observe(this) { loading ->
            binding.progressDrawer.visibility = if (loading) View.VISIBLE else View.GONE
        }

        viewModel.recentApps.observe(this) { recent ->
            val hasRecent = recent.isNotEmpty()
            binding.sectionRecentHeader.visibility = if (hasRecent) View.VISIBLE else View.GONE
            binding.rvDrawerRecent.visibility = if (hasRecent) View.VISIBLE else View.GONE
            recentAppsAdapter.submitList(recent)
        }

        viewModel.filteredApps.observe(this) { apps ->
            allAppsAdapter.submitList(apps)
            binding.tvDrawerCount.text = "${apps.size} installed apps"
            binding.tvDrawerEmpty.visibility = if (apps.isEmpty()) View.VISIBLE else View.GONE
        }
    }

    private fun showAppActionsDialog(app: AppInfo) {
        val desktopLabel = if (app.isPinnedToDesktop) "Remove from Desktop" else "Pin to Desktop"
        val startLabel = if (app.isPinnedToStart) "Unpin from Start Menu" else "Pin to Start Menu"
        val taskbarLabel = if (app.isPinnedToTaskbar) "Unpin from Taskbar" else "Pin to Taskbar"

        val actions = arrayOf(
            "Open Application",
            desktopLabel,
            startLabel,
            taskbarLabel,
            "Application Details"
        )

        AlertDialog.Builder(this)
            .setTitle(app.label)
            .setItems(actions) { _, which ->
                when (which) {
                    0 -> {
                        viewModel.launchApp(app)
                        finish()
                    }
                    1 -> {
                        if (app.isPinnedToDesktop) {
                            viewModel.removeFromDesktop(app)
                            Toast.makeText(this, "Removed ${app.label} from Desktop", Toast.LENGTH_SHORT).show()
                        } else {
                            viewModel.pinToDesktop(app)
                            Toast.makeText(this, "Pinned ${app.label} to Desktop", Toast.LENGTH_SHORT).show()
                        }
                    }
                    2 -> {
                        viewModel.togglePinToStart(app)
                        Toast.makeText(this, "Updated Start Menu pin", Toast.LENGTH_SHORT).show()
                    }
                    3 -> {
                        viewModel.togglePinToTaskbar(app)
                        Toast.makeText(this, "Updated Taskbar pin", Toast.LENGTH_SHORT).show()
                    }
                    4 -> viewModel.repository.openAppDetails(app.packageName)
                }
            }
            .show()
    }

    companion object {
        const val EXTRA_FOCUS_SEARCH = "extra_focus_search"
    }
}
