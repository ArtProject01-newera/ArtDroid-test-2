package com.artdroid.launcher

import android.annotation.SuppressLint
import android.app.Activity
import android.app.ActivityManager
import android.app.KeyguardManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.res.Configuration
import android.graphics.Color
import android.os.BatteryManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.EditText
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.viewModels
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.recyclerview.widget.GridLayoutManager
import androidx.recyclerview.widget.ItemTouchHelper
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.RecyclerView
import com.artdroid.launcher.Adapters.AppListAdapter
import com.artdroid.launcher.Adapters.DesktopGridAdapter
import com.artdroid.launcher.Adapters.WidgetAdapter
import com.artdroid.launcher.Models.AppInfo
import com.artdroid.launcher.Models.DesktopItem
import com.artdroid.launcher.Models.DesktopItemType
import com.artdroid.launcher.Models.LauncherSettings
import com.artdroid.launcher.Models.WidgetItem
import com.artdroid.launcher.Models.WidgetType
import com.artdroid.launcher.ViewModels.DesktopViewModel
import com.artdroid.launcher.databinding.ActivityDesktopBinding
import com.artdroid.launcher.databinding.DialogFolderBinding
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Primary Windows 11-inspired Android Desktop Workspace.
 * Supports responsive grid (portrait, landscape, tablet), drag-and-drop shortcut reordering,
 * long-press context menu, folders, desktop clock/battery/network header, widgets, and taskbar.
 */
class DesktopActivity : AppCompatActivity() {

    private lateinit var binding: ActivityDesktopBinding
    private val viewModel: DesktopViewModel by viewModels()

    private lateinit var desktopAdapter: DesktopGridAdapter
    private lateinit var widgetAdapter: WidgetAdapter
    private var currentGridColumns = 4
    private var isTaskbarHidden = false
    private var isWebOsReady = false
    private lateinit var nativeBridge: AndroidNativeBridge

    private val confirmCredentialLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        if (result.resultCode == Activity.RESULT_OK) {
            binding.webDesktopOs.evaluateJavascript(
                "if(window.onArtDroidSystemUnlocked){window.onArtDroidSystemUnlocked();}",
                null
            )
        }
    }

    private val handler = Handler(Looper.getMainLooper())
    private val timeFormatter = SimpleDateFormat("HH:mm", Locale.getDefault())
    private val dateFormatter = SimpleDateFormat("EEEE, MMMM d", Locale.getDefault())

    private val statusTick = object : Runnable {
        override fun run() {
            updateDesktopStatusStrip()
            syncWebDesktopOs()
            handler.postDelayed(this, 15_000L)
        }
    }

    private val batteryReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            updateDesktopStatusStrip()
            binding.taskbarView.updateClockAndTray()
            syncWebDesktopOs()
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityDesktopBinding.inflate(layoutInflater)
        setContentView(binding.root)

        // Disable back navigation leaving the launcher when acting as Home screen
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (binding.webDesktopOs.visibility == View.VISIBLE && isWebOsReady) {
                    binding.webDesktopOs.evaluateJavascript(
                        "if(window.onArtDroidBackPressed){window.onArtDroidBackPressed();}",
                        null
                    )
                    return
                }
                if (isTaskbarHidden) {
                    toggleTaskbarVisibility(false)
                }
            }
        })

        setupEdgeToEdgeInsets()
        setupDesktopGrid()
        setupWidgetsRail()
        setupTaskbar()
        setupDesktopActions()
        setupDesktopOsWebView()
        observeViewModel()
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun setupDesktopOsWebView() {
        val bridge = AndroidNativeBridge(
            context = this,
            viewModel = viewModel,
            onRequestSystemUnlock = { runOnUiThread { requestAndroidCredentialUnlock() } },
            onOpenDefaultHome = {
                runOnUiThread { startActivity(Intent(this, MainActivity::class.java)) }
            },
            onOpenNativeExplorer = {
                runOnUiThread { startActivity(Intent(this, FileExplorerActivity::class.java)) }
            },
            onOpenNativeSettings = {
                runOnUiThread { startActivity(Intent(this, SettingsActivity::class.java)) }
            }
        )
        nativeBridge = bridge

        runCatching {
            val webView = binding.webDesktopOs
            webView.setBackgroundColor(Color.BLACK)
            webView.overScrollMode = View.OVER_SCROLL_NEVER
            with(webView.settings) {
                javaScriptEnabled = true
                domStorageEnabled = true
                allowFileAccess = true
                useWideViewPort = true
                loadWithOverviewMode = true
                setSupportZoom(false)
                builtInZoomControls = false
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                    mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
                }
            }
            webView.webViewClient = object : WebViewClient() {
                override fun onPageFinished(view: WebView?, url: String?) {
                    super.onPageFinished(view, url)
                    isWebOsReady = true
                    syncWebDesktopOs()
                }
            }
            webView.setDownloadListener { url, _, contentDisposition, mimeType, _ ->
                val fileName = android.webkit.URLUtil.guessFileName(url, contentDisposition, mimeType)
                val ok = HyperDroidSystemManager(this).enqueueDownload(url, fileName)
                Toast.makeText(
                    this,
                    if (ok) "Downloading $fileName..." else "Unable to start download",
                    Toast.LENGTH_SHORT
                ).show()
            }
            webView.addJavascriptInterface(bridge, "ArtDroidBridge")
            webView.loadUrl("file:///android_asset/artdroid_os/index.html")
        }.onFailure {
            isWebOsReady = false
            binding.webDesktopOs.visibility = View.GONE
        }
    }

    private fun requestAndroidCredentialUnlock() {
        val km = getSystemService(Context.KEYGUARD_SERVICE) as? KeyguardManager
        val isSecure = if (km != null) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) km.isDeviceSecure
            else @Suppress("DEPRECATION") km.isKeyguardSecure
        } else {
            false
        }

        if (isSecure && km != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            @Suppress("DEPRECATION")
            val intent = km.createConfirmDeviceCredentialIntent(
                getString(R.string.app_name),
                "Verify your device lock to unlock ArtDroid Desktop"
            )
            if (intent != null) {
                val launched = runCatching {
                    confirmCredentialLauncher.launch(intent)
                    true
                }.getOrDefault(false)
                if (launched) return
            }
        }

        binding.webDesktopOs.evaluateJavascript(
            "if(window.onArtDroidSystemUnlocked){window.onArtDroidSystemUnlocked();}",
            null
        )
    }

    private fun syncWebDesktopOs() {
        if (!isWebOsReady || binding.webDesktopOs.visibility != View.VISIBLE) return
        binding.webDesktopOs.evaluateJavascript(
            "if(window.onArtDroidNativeSync){window.onArtDroidNativeSync();}",
            null
        )
    }

    private fun setupEdgeToEdgeInsets() {
        val density = resources.displayMetrics.density
        val baseTopMargin = (10 * density).toInt()
        val baseBottomMargin = (12 * density).toInt()
        val baseSideMargin = (10 * density).toInt()

        ViewCompat.setOnApplyWindowInsetsListener(binding.desktopCanvas) { _, windowInsets ->
            val insets = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
            )
            (binding.desktopTopBar.layoutParams as? ViewGroup.MarginLayoutParams)?.let { lp ->
                lp.topMargin = baseTopMargin + insets.top
                lp.leftMargin = (14 * density).toInt() + insets.left
                lp.rightMargin = (14 * density).toInt() + insets.right
                binding.desktopTopBar.layoutParams = lp
            }
            (binding.taskbarView.layoutParams as? ViewGroup.MarginLayoutParams)?.let { lp ->
                lp.bottomMargin = baseBottomMargin + insets.bottom
                lp.leftMargin = baseSideMargin + insets.left
                lp.rightMargin = baseSideMargin + insets.right
                binding.taskbarView.layoutParams = lp
            }
            (binding.btnShowHiddenTaskbar.layoutParams as? ViewGroup.MarginLayoutParams)?.let { lp ->
                lp.bottomMargin = baseBottomMargin + insets.bottom
                binding.btnShowHiddenTaskbar.layoutParams = lp
            }
            binding.webDesktopOs.setPadding(
                insets.left,
                insets.top,
                insets.right,
                insets.bottom
            )
            windowInsets
        }
        ViewCompat.requestApplyInsets(binding.desktopCanvas)
    }

    override fun onResume() {
        super.onResume()
        viewModel.reloadSettings()
        viewModel.refreshInstalledApps()
        CompatHelper.registerLocalReceiver(
            this,
            batteryReceiver,
            IntentFilter(Intent.ACTION_BATTERY_CHANGED)
        )
        handler.post(statusTick)
        syncWebDesktopOs()
    }

    override fun onPause() {
        super.onPause()
        handler.removeCallbacks(statusTick)
        runCatching { unregisterReceiver(batteryReceiver) }
    }

    override fun onDestroy() {
        runCatching {
            binding.webDesktopOs.removeJavascriptInterface("ArtDroidBridge")
            binding.webDesktopOs.destroy()
        }
        super.onDestroy()
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        currentGridColumns = computeGridColumns()
        (binding.rvDesktopIcons.layoutManager as? GridLayoutManager)?.spanCount = currentGridColumns
        binding.taskbarView.applyResponsiveSizing()
    }

    private fun computeGridColumns(): Int =
        CompatHelper.computeResponsiveColumns(resources.configuration, ResponsiveGridKind.DESKTOP)

    private fun setupDesktopGrid() {
        currentGridColumns = computeGridColumns()
        desktopAdapter = DesktopGridAdapter(
            iconResolver = { pkg -> viewModel.repository.getIconForPackage(pkg) },
            onItemClick = { item -> handleDesktopItemClick(item) },
            onItemLongClick = { item -> showDesktopItemContextMenu(item) }
        )

        val gridLayoutManager = GridLayoutManager(this, currentGridColumns)
        binding.rvDesktopIcons.layoutManager = gridLayoutManager
        binding.rvDesktopIcons.adapter = desktopAdapter
        binding.rvDesktopIcons.setHasFixedSize(false)

        val touchHelper = ItemTouchHelper(object : ItemTouchHelper.SimpleCallback(
            ItemTouchHelper.UP or ItemTouchHelper.DOWN or ItemTouchHelper.LEFT or ItemTouchHelper.RIGHT,
            0
        ) {
            override fun onMove(
                recyclerView: RecyclerView,
                viewHolder: RecyclerView.ViewHolder,
                target: RecyclerView.ViewHolder
            ): Boolean {
                val from = viewHolder.bindingAdapterPosition
                val to = target.bindingAdapterPosition
                desktopAdapter.moveItem(from, to)
                return true
            }

            override fun onSwiped(viewHolder: RecyclerView.ViewHolder, direction: Int) = Unit

            override fun clearView(recyclerView: RecyclerView, viewHolder: RecyclerView.ViewHolder) {
                super.clearView(recyclerView, viewHolder)
                viewModel.updateDesktopOrder(desktopAdapter.currentItems(), currentGridColumns)
            }
        })
        touchHelper.attachToRecyclerView(binding.rvDesktopIcons)

        binding.desktopCanvas.setOnLongClickListener {
            showDesktopBackgroundMenu()
            true
        }
    }

    private fun setupWidgetsRail() {
        widgetAdapter = WidgetAdapter(
            context = this,
            onConfigureNote = { showQuickNoteDialog() },
            onRemoveWidget = { widget -> viewModel.removeWidget(widget) },
            onLaunchShortcut = { pkg -> viewModel.launchApp(pkg) }
        )
        binding.rvDesktopWidgets.layoutManager =
            LinearLayoutManager(this, LinearLayoutManager.HORIZONTAL, false)
        binding.rvDesktopWidgets.adapter = widgetAdapter
    }

    private fun setupTaskbar() {
        binding.taskbarView.setListeners(
            onStart = {
                startActivity(Intent(this, StartMenuActivity::class.java))
                if (viewModel.settings.value?.animationsEnabled == true) {
                    CompatHelper.applyOpenTransition(this, R.anim.slide_up_in, R.anim.fade_out)
                }
            },
            onSearch = {
                startActivity(
                    Intent(this, AppDrawerActivity::class.java).putExtra(
                        AppDrawerActivity.EXTRA_FOCUS_SEARCH,
                        true
                    )
                )
            },
            onAppDrawer = {
                startActivity(Intent(this, AppDrawerActivity::class.java))
            },
            onExplorer = {
                startActivity(Intent(this, FileExplorerActivity::class.java))
            },
            onSettings = {
                startActivity(Intent(this, SettingsActivity::class.java))
            },
            onRecent = {
                showRecentAppsQuickSwitcher()
            },
            onControlCenter = {
                ControlCenter.show(this)
            },
            onNotifications = {
                NotificationManager.showPanel(this)
            },
            onPinnedApp = { app ->
                viewModel.launchApp(app.packageName, app.activityName)
            }
        )

        binding.btnShowHiddenTaskbar.setOnClickListener {
            toggleTaskbarVisibility(false)
        }
    }

    private fun setupDesktopActions() {
        binding.btnAddWidget.setOnClickListener { showAddWidgetDialog() }
        binding.btnDesktopOptions.setOnClickListener { showDesktopBackgroundMenu() }
    }

    private fun observeViewModel() {
        viewModel.desktopItems.observe(this) { items ->
            desktopAdapter.submitList(items)
        }

        viewModel.widgets.observe(this) { widgets ->
            widgetAdapter.submitList(widgets.filter { it.isEnabled })
        }

        viewModel.installedApps.observe(this) { apps ->
            val taskbarPinned = apps.filter { it.isPinnedToTaskbar }
            val fallbackRecent = if (taskbarPinned.isNotEmpty()) taskbarPinned
            else apps.filter { it.lastUsedTimestamp > 0L }.sortedByDescending { it.lastUsedTimestamp }
            binding.taskbarView.submitPinnedApps(fallbackRecent)
            syncWebDesktopOs()
        }

        viewModel.settings.observe(this) { settings ->
            applyLauncherSettings(settings)
        }
    }

    private fun applyLauncherSettings(settings: LauncherSettings) {
        WallpaperManager.applyWallpaperToView(this, binding.ivDesktopWallpaper, settings)
        binding.taskbarView.applySettings(settings)
        desktopAdapter.updateSettings(settings)
        widgetAdapter.updateSettings(settings)

        if (settings.taskbarAutoHide) {
            toggleTaskbarVisibility(true)
        } else {
            toggleTaskbarVisibility(false)
        }
    }

    private fun toggleTaskbarVisibility(hide: Boolean) {
        isTaskbarHidden = hide
        binding.taskbarView.visibility = if (hide) View.GONE else View.VISIBLE
        binding.btnShowHiddenTaskbar.visibility = if (hide) View.VISIBLE else View.GONE
    }

    private fun handleDesktopItemClick(item: DesktopItem) {
        when (item.itemType) {
            DesktopItemType.SYSTEM_EXPLORER ->
                startActivity(Intent(this, FileExplorerActivity::class.java))
            DesktopItemType.SYSTEM_SETTINGS ->
                startActivity(Intent(this, SettingsActivity::class.java))
            DesktopItemType.FOLDER ->
                showFolderDialog(item)
            DesktopItemType.APP_SHORTCUT, DesktopItemType.WIDGET_SHORTCUT -> {
                val pkg = item.packageName ?: return
                viewModel.launchApp(pkg, item.activityName)
            }
        }
    }

    private fun showDesktopItemContextMenu(item: DesktopItem) {
        val options = mutableListOf("Open", "Rename shortcut")
        if (item.itemType == DesktopItemType.FOLDER) {
            options.add("Add app to folder")
        }
        options.add("Remove from desktop")
        if (!item.packageName.isNullOrBlank()) {
            options.add("App info")
        }

        AlertDialog.Builder(this)
            .setTitle(item.title)
            .setItems(options.toTypedArray()) { _, which ->
                when (options[which]) {
                    "Open" -> handleDesktopItemClick(item)
                    "Rename shortcut" -> showRenameDialog(item)
                    "Add app to folder" -> showPickAppForFolderDialog(item)
                    "Remove from desktop" -> viewModel.removeDesktopItem(item)
                    "App info" -> item.packageName?.let { viewModel.repository.openAppDetails(it) }
                }
            }
            .show()
    }

    private fun showDesktopBackgroundMenu() {
        val options = arrayOf(
            "Create Desktop Folder",
            "Add App Shortcut to Desktop",
            "Add Desktop Widget",
            "Change Wallpaper & Personalize",
            "Set ArtDroid as Default Home",
            "System Settings"
        )
        AlertDialog.Builder(this)
            .setTitle("Desktop Options")
            .setItems(options) { _, which ->
                when (which) {
                    0 -> showCreateFolderDialog()
                    1 -> startActivity(Intent(this, AppDrawerActivity::class.java))
                    2 -> showAddWidgetDialog()
                    3 -> startActivity(Intent(this, SettingsActivity::class.java))
                    4 -> startActivity(Intent(this, MainActivity::class.java))
                    5 -> runCatching { startActivity(Intent(Settings.ACTION_SETTINGS)) }
                }
            }
            .show()
    }

    private fun showRenameDialog(item: DesktopItem) {
        val input = EditText(this).apply {
            setText(item.title)
            setSelection(item.title.length)
        }
        AlertDialog.Builder(this)
            .setTitle("Rename Shortcut")
            .setView(input)
            .setPositiveButton("Save") { _, _ ->
                viewModel.renameDesktopItem(item, input.text.toString())
            }
            .setNegativeButton("Cancel", null)
            .show()
    }

    private fun showCreateFolderDialog() {
        val input = EditText(this).apply {
            hint = "Folder name (e.g. Work, Media)"
        }
        AlertDialog.Builder(this)
            .setTitle("New Desktop Folder")
            .setView(input)
            .setPositiveButton("Create") { _, _ ->
                viewModel.createFolder(input.text.toString().ifBlank { "New Folder" })
            }
            .setNegativeButton("Cancel", null)
            .show()
    }

    private fun showFolderDialog(folder: DesktopItem) {
        val dialogBinding = DialogFolderBinding.inflate(LayoutInflater.from(this))
        val dialog = AlertDialog.Builder(this)
            .setView(dialogBinding.root)
            .create()

        dialogBinding.tvFolderTitle.text = folder.title
        val childPackages = folder.getChildPackagesList().toSet()
        val allApps = viewModel.installedApps.value.orEmpty()
        val folderApps = allApps.filter { childPackages.contains(it.packageName) }

        val adapter = AppListAdapter(
            isCompactGrid = true,
            onAppClick = { app ->
                dialog.dismiss()
                viewModel.launchApp(app.packageName, app.activityName)
            },
            onAppLongClick = { app ->
                viewModel.repository.openAppDetails(app.packageName)
            }
        )
        val folderColumns = CompatHelper.computeResponsiveColumns(
            resources.configuration,
            ResponsiveGridKind.FOLDER_DIALOG
        )
        dialogBinding.rvFolderApps.layoutManager = GridLayoutManager(this, folderColumns)
        dialogBinding.rvFolderApps.adapter = adapter
        adapter.submitList(folderApps)

        dialogBinding.tvFolderEmpty.visibility = if (folderApps.isEmpty()) View.VISIBLE else View.GONE
        dialogBinding.btnFolderAddApp.setOnClickListener {
            dialog.dismiss()
            showPickAppForFolderDialog(folder)
        }
        dialogBinding.btnFolderClose.setOnClickListener { dialog.dismiss() }

        dialog.show()
    }

    private fun showPickAppForFolderDialog(folder: DesktopItem) {
        val apps = viewModel.installedApps.value.orEmpty()
        if (apps.isEmpty()) {
            Toast.makeText(this, "Loading installed apps...", Toast.LENGTH_SHORT).show()
            return
        }
        val names = apps.map { it.label }.toTypedArray()
        AlertDialog.Builder(this)
            .setTitle("Add App to ${folder.title}")
            .setItems(names) { _, idx ->
                viewModel.addAppToFolder(folder, apps[idx].packageName)
            }
            .show()
    }

    private fun showAddWidgetDialog() {
        val types = WidgetType.values()
        val labels = types.map { "${it.title} — ${it.description}" }.toTypedArray()
        AlertDialog.Builder(this)
            .setTitle("Add Desktop Widget")
            .setItems(labels) { _, idx ->
                val selected = types[idx]
                if (selected == WidgetType.APP_SHORTCUT) {
                    val apps = viewModel.installedApps.value.orEmpty()
                    if (apps.isNotEmpty()) {
                        val appNames = apps.map { it.label }.toTypedArray()
                        AlertDialog.Builder(this)
                            .setTitle("Select App for Widget")
                            .setItems(appNames) { _, appIdx ->
                                val app = apps[appIdx]
                                viewModel.addWidget(selected, app.label, app.packageName)
                            }
                            .show()
                    }
                } else {
                    viewModel.addWidget(selected)
                }
            }
            .show()
    }

    private fun showQuickNoteDialog() {
        val current = viewModel.settings.value?.quickNoteText.orEmpty()
        val input = EditText(this).apply {
            setText(current)
            minLines = 3
        }
        AlertDialog.Builder(this)
            .setTitle("Desktop Notes")
            .setView(input)
            .setPositiveButton("Save") { _, _ ->
                viewModel.updateQuickNote(input.text.toString())
            }
            .setNegativeButton("Cancel", null)
            .show()
    }

    private fun showRecentAppsQuickSwitcher() {
        val recent = viewModel.installedApps.value.orEmpty()
            .filter { it.lastUsedTimestamp > 0L }
            .sortedByDescending { it.lastUsedTimestamp }
            .take(8)
        if (recent.isEmpty()) {
            startActivity(Intent(this, AppDrawerActivity::class.java))
            return
        }
        val labels = recent.map { it.label }.toTypedArray()
        AlertDialog.Builder(this)
            .setTitle("Recent Applications")
            .setItems(labels) { _, idx ->
                val app = recent[idx]
                viewModel.launchApp(app.packageName, app.activityName)
            }
            .setNeutralButton("All Apps") { _, _ ->
                startActivity(Intent(this, AppDrawerActivity::class.java))
            }
            .show()
    }

    private fun updateDesktopStatusStrip() {
        val now = Date()
        binding.tvDesktopClock.text = timeFormatter.format(now)
        binding.tvDesktopDate.text = dateFormatter.format(now)

        val batteryIntent = registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
        val level = batteryIntent?.getIntExtra(BatteryManager.EXTRA_LEVEL, -1) ?: -1
        val scale = batteryIntent?.getIntExtra(BatteryManager.EXTRA_SCALE, 100) ?: 100
        val status = batteryIntent?.getIntExtra(BatteryManager.EXTRA_STATUS, -1) ?: -1
        val pct = if (level >= 0 && scale > 0) (level * 100) / scale else 0
        val charging = status == BatteryManager.BATTERY_STATUS_CHARGING ||
            status == BatteryManager.BATTERY_STATUS_FULL
        binding.tvDesktopBattery.text = if (charging) "Battery $pct% (Charging)" else "Battery $pct%"

        val (_, netText) = CompatHelper.getNetworkStatusLabel(this)

        val am = getSystemService(Context.ACTIVITY_SERVICE) as? ActivityManager
        val memInfo = ActivityManager.MemoryInfo()
        am?.getMemoryInfo(memInfo)
        val availMb = (memInfo.availMem / (1024L * 1024L))
        binding.tvDesktopNetwork.text = "$netText · ${availMb}MB free"
    }
}
