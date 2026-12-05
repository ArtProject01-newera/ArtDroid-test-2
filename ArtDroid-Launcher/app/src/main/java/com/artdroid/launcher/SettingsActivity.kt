package com.artdroid.launcher

import android.app.ActivityManager
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.os.BatteryManager
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.StatFs
import android.provider.Settings
import android.text.format.Formatter
import android.view.View
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.SeekBar
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.viewModels
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.recyclerview.widget.LinearLayoutManager
import com.artdroid.launcher.Adapters.WallpaperAdapter
import com.artdroid.launcher.Models.FontScalePreset
import com.artdroid.launcher.Models.IconSizePreset
import com.artdroid.launcher.Models.LauncherSettings
import com.artdroid.launcher.Models.TaskbarStyle
import com.artdroid.launcher.Models.ThemeMode
import com.artdroid.launcher.ViewModels.SettingsViewModel
import com.artdroid.launcher.databinding.ActivitySettingsBinding
import java.util.Locale

enum class SettingsCategory(val title: String) {
    SYSTEM("System"),
    PERSONALIZATION("Personalization"),
    DISPLAY("Display"),
    SOUND("Sound"),
    NETWORK("Network"),
    BATTERY("Battery"),
    STORAGE("Storage"),
    APPLICATIONS("Applications"),
    LANGUAGE("Language"),
    DATE_TIME("Date & Time"),
    ABOUT("About ArtDroid")
}

/**
 * Complete ArtDroid Windows 11-inspired Settings application.
 * Covers all 11 system & personalization categories with live persistence.
 */
class SettingsActivity : AppCompatActivity() {

    private lateinit var binding: ActivitySettingsBinding
    private val viewModel: SettingsViewModel by viewModels()
    private lateinit var wallpaperAdapter: WallpaperAdapter
    private var activeCategory = SettingsCategory.PERSONALIZATION
    private var isBindingState = false

    private val pickWallpaperLauncher = registerForActivityResult(
        ActivityResultContracts.GetContent()
    ) { uri ->
        if (uri != null) {
            viewModel.applyCustomWallpaper(uri)
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivitySettingsBinding.inflate(layoutInflater)
        setContentView(binding.root)
        CompatHelper.applySystemBarInsetsPadding(binding.root)

        setupCategoryNavigation()
        setupPersonalizationControls()
        setupSystemActionButtons()
        observeViewModel()
        selectCategory(SettingsCategory.PERSONALIZATION)
    }

    private fun setupCategoryNavigation() {
        binding.btnSettingsClose.setOnClickListener { finish() }

        binding.catSystem.setOnClickListener { selectCategory(SettingsCategory.SYSTEM) }
        binding.catPersonalization.setOnClickListener { selectCategory(SettingsCategory.PERSONALIZATION) }
        binding.catDisplay.setOnClickListener { selectCategory(SettingsCategory.DISPLAY) }
        binding.catSound.setOnClickListener { selectCategory(SettingsCategory.SOUND) }
        binding.catNetwork.setOnClickListener { selectCategory(SettingsCategory.NETWORK) }
        binding.catBattery.setOnClickListener { selectCategory(SettingsCategory.BATTERY) }
        binding.catStorage.setOnClickListener { selectCategory(SettingsCategory.STORAGE) }
        binding.catApps.setOnClickListener { selectCategory(SettingsCategory.APPLICATIONS) }
        binding.catLanguage.setOnClickListener { selectCategory(SettingsCategory.LANGUAGE) }
        binding.catDateTime.setOnClickListener { selectCategory(SettingsCategory.DATE_TIME) }
        binding.catAbout.setOnClickListener { selectCategory(SettingsCategory.ABOUT) }
    }

    private fun selectCategory(category: SettingsCategory) {
        activeCategory = category
        binding.tvSettingsSectionTitle.text = category.title

        binding.panelPersonalization.visibility =
            if (category == SettingsCategory.PERSONALIZATION) View.VISIBLE else View.GONE
        binding.panelInfoDetail.visibility =
            if (category != SettingsCategory.PERSONALIZATION) View.VISIBLE else View.GONE

        if (category != SettingsCategory.PERSONALIZATION) {
            renderCategoryDetail(category)
        }
    }

    private fun setupPersonalizationControls() {
        wallpaperAdapter = WallpaperAdapter { preset ->
            viewModel.selectPresetWallpaper(preset.key)
        }
        binding.rvWallpaperGallery.layoutManager =
            LinearLayoutManager(this, LinearLayoutManager.HORIZONTAL, false)
        binding.rvWallpaperGallery.adapter = wallpaperAdapter
        wallpaperAdapter.submitList(WallpaperManager.PRESETS)

        binding.btnPickCustomWallpaper.setOnClickListener {
            runCatching { pickWallpaperLauncher.launch("image/*") }
                .onFailure {
                    Toast.makeText(this, "No image picker available on this device", Toast.LENGTH_SHORT).show()
                }
        }

        binding.btnApplySystemWallpaper.setOnClickListener {
            viewModel.syncToSystemWallpaper()
        }

        // Theme Mode
        binding.btnThemeLight.setOnClickListener { viewModel.setThemeMode(ThemeMode.LIGHT) }
        binding.btnThemeDark.setOnClickListener { viewModel.setThemeMode(ThemeMode.DARK) }
        binding.btnThemeSystem.setOnClickListener { viewModel.setThemeMode(ThemeMode.SYSTEM) }

        // Accent color swatches
        renderAccentSwatches()

        // Taskbar Style
        binding.btnTaskbarTransparent.setOnClickListener { viewModel.setTaskbarStyle(TaskbarStyle.TRANSPARENT) }
        binding.btnTaskbarDark.setOnClickListener { viewModel.setTaskbarStyle(TaskbarStyle.DARK) }
        binding.btnTaskbarLight.setOnClickListener { viewModel.setTaskbarStyle(TaskbarStyle.LIGHT) }

        binding.seekTaskbarOpacity.setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
            override fun onProgressChanged(seekBar: SeekBar?, progress: Int, fromUser: Boolean) {
                if (fromUser) {
                    val pct = progress.coerceIn(25, 100)
                    binding.tvTaskbarOpacityValue.text = "$pct%"
                    viewModel.setTaskbarOpacity(pct)
                }
            }

            override fun onStartTrackingTouch(seekBar: SeekBar?) = Unit
            override fun onStopTrackingTouch(seekBar: SeekBar?) = Unit
        })

        binding.switchTaskbarRounded.setOnCheckedChangeListener { _, checked ->
            if (!isBindingState) viewModel.setTaskbarRounded(checked)
        }
        binding.switchTaskbarCompact.setOnCheckedChangeListener { _, checked ->
            if (!isBindingState) viewModel.setTaskbarCompact(checked)
        }
        binding.switchTaskbarAutoHide.setOnCheckedChangeListener { _, checked ->
            if (!isBindingState) viewModel.setTaskbarAutoHide(checked)
        }

        // Icon size
        binding.btnIconSmall.setOnClickListener { viewModel.setIconSize(IconSizePreset.SMALL) }
        binding.btnIconMedium.setOnClickListener { viewModel.setIconSize(IconSizePreset.MEDIUM) }
        binding.btnIconLarge.setOnClickListener { viewModel.setIconSize(IconSizePreset.LARGE) }

        // Font size
        binding.btnFontCompact.setOnClickListener { viewModel.setFontScale(FontScalePreset.COMPACT) }
        binding.btnFontStandard.setOnClickListener { viewModel.setFontScale(FontScalePreset.STANDARD) }
        binding.btnFontLarge.setOnClickListener { viewModel.setFontScale(FontScalePreset.LARGE) }

        // Performance & Animations
        binding.switchAnimations.setOnCheckedChangeListener { _, checked ->
            if (!isBindingState) viewModel.setAnimationsEnabled(checked)
        }
        binding.switchBlurEffects.setOnCheckedChangeListener { _, checked ->
            if (!isBindingState) viewModel.setBlurEnabled(checked)
        }
        binding.switchLowRamMode.setOnCheckedChangeListener { _, checked ->
            if (!isBindingState) viewModel.setLowRamMode(checked)
        }

        binding.btnEditProfileName.setOnClickListener {
            val current = viewModel.settings.value?.userProfileName.orEmpty()
            val input = EditText(this).apply { setText(current) }
            AlertDialog.Builder(this)
                .setTitle("Desktop Profile Name")
                .setView(input)
                .setPositiveButton("Save") { _, _ ->
                    viewModel.setUserProfileName(input.text.toString())
                }
                .setNegativeButton("Cancel", null)
                .show()
        }
    }

    private fun renderAccentSwatches() {
        binding.layoutAccentSwatches.removeAllViews()
        val density = resources.displayMetrics.density
        val sizePx = (36 * density).toInt()
        val marginPx = (8 * density).toInt()

        ThemeManager.ACCENT_PALETTE.forEach { (hex, label) ->
            val swatch = View(this).apply {
                layoutParams = LinearLayout.LayoutParams(sizePx, sizePx).apply {
                    marginEnd = marginPx
                }
                contentDescription = label
                background = GradientDrawable().apply {
                    shape = GradientDrawable.OVAL
                    setColor(Color.parseColor(hex))
                    setStroke((2 * density).toInt(), Color.WHITE)
                }
                setOnClickListener {
                    viewModel.setAccentColor(hex)
                    Toast.makeText(this@SettingsActivity, "Accent: $label", Toast.LENGTH_SHORT).show()
                }
            }
            binding.layoutAccentSwatches.addView(swatch)
        }
    }

    private fun setupSystemActionButtons() {
        binding.btnOpenDefaultHomeSetup.setOnClickListener {
            startActivity(Intent(this, MainActivity::class.java))
        }
    }

    private fun observeViewModel() {
        viewModel.settings.observe(this) { s ->
            bindSettingsState(s)
        }
        viewModel.toastMessage.observe(this) { msg ->
            if (!msg.isNullOrBlank()) {
                Toast.makeText(this, msg, Toast.LENGTH_SHORT).show()
                viewModel.clearToast()
            }
        }
    }

    private fun bindSettingsState(s: LauncherSettings) {
        isBindingState = true
        wallpaperAdapter.setSelectedKey(if (s.customWallpaperUri == null) s.wallpaperKey else "")
        binding.seekTaskbarOpacity.progress = s.taskbarOpacityPercent
        binding.tvTaskbarOpacityValue.text = "${s.taskbarOpacityPercent}%"

        binding.switchTaskbarRounded.isChecked = s.taskbarRounded
        binding.switchTaskbarCompact.isChecked = s.taskbarCompact
        binding.switchTaskbarAutoHide.isChecked = s.taskbarAutoHide
        binding.switchAnimations.isChecked = s.animationsEnabled
        binding.switchBlurEffects.isChecked = s.blurEffectsEnabled
        binding.switchLowRamMode.isChecked = s.lowRamMode
        binding.tvProfileSummary.text = "Profile: ${s.userProfileName} · Accent ${s.accentColorHex}"
        isBindingState = false
    }

    private fun renderCategoryDetail(category: SettingsCategory) {
        when (category) {
            SettingsCategory.SYSTEM -> {
                val am = getSystemService(Context.ACTIVITY_SERVICE) as? ActivityManager
                val memInfo = ActivityManager.MemoryInfo()
                am?.getMemoryInfo(memInfo)
                val totalGb = String.format(Locale.US, "%.2f GB", memInfo.totalMem / (1024.0 * 1024.0 * 1024.0))
                val availGb = String.format(Locale.US, "%.2f GB", memInfo.availMem / (1024.0 * 1024.0 * 1024.0))
                binding.tvDetailBody.text =
                    "Device: ${Build.MANUFACTURER} ${Build.MODEL}\n" +
                    "Android OS: ${Build.VERSION.RELEASE} (API ${Build.VERSION.SDK_INT})\n" +
                    "Memory: $availGb free / $totalGb total\n" +
                    "Low RAM Optimization: ${if (viewModel.settings.value?.lowRamMode == true) "Enabled" else "Standard"}"
                configureSystemActionButton("Open Default Home & Permissions") {
                    startActivity(Intent(this, MainActivity::class.java))
                }
            }
            SettingsCategory.DISPLAY -> {
                val metrics = resources.displayMetrics
                binding.tvDetailBody.text =
                    "Resolution: ${metrics.widthPixels} x ${metrics.heightPixels} px\n" +
                    "Density: ${metrics.densityDpi} dpi\n" +
                    "Orientation: ${if (resources.configuration.orientation == 2) "Landscape" else "Portrait"}"
                configureSystemActionButton("Open Android Display Settings") {
                    safeSystemIntent(Settings.ACTION_DISPLAY_SETTINGS)
                }
            }
            SettingsCategory.SOUND -> {
                binding.tvDetailBody.text = "Manage ringtone, media volume, notifications, and Do Not Disturb preferences."
                configureSystemActionButton("Open Android Sound Settings") {
                    safeSystemIntent(Settings.ACTION_SOUND_SETTINGS)
                }
            }
            SettingsCategory.NETWORK -> {
                binding.tvDetailBody.text = "Configure Wi-Fi networks, mobile data, VPN, and airplane mode."
                configureSystemActionButton("Open Network & Internet Settings") {
                    safeSystemIntent(Settings.ACTION_WIRELESS_SETTINGS)
                }
            }
            SettingsCategory.BATTERY -> {
                val batteryIntent = registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
                val level = batteryIntent?.getIntExtra(BatteryManager.EXTRA_LEVEL, -1) ?: -1
                val scale = batteryIntent?.getIntExtra(BatteryManager.EXTRA_SCALE, 100) ?: 100
                val pct = if (level >= 0 && scale > 0) (level * 100) / scale else 0
                val temp = (batteryIntent?.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, 0) ?: 0) / 10.0
                binding.tvDetailBody.text = "Charge Level: $pct%\nTemperature: ${temp}°C"
                configureSystemActionButton("Open Battery Saver Settings") {
                    runCatching { startActivity(CompatHelper.createBatterySettingsIntent()) }
                        .onFailure { safeSystemIntent(Settings.ACTION_SETTINGS) }
                }
            }
            SettingsCategory.STORAGE -> {
                val stat = StatFs(Environment.getDataDirectory().path)
                val totalBytes = stat.totalBytes
                val freeBytes = stat.availableBytes
                val usedBytes = totalBytes - freeBytes
                binding.tvDetailBody.text =
                    "Internal Storage Used: ${Formatter.formatFileSize(this, usedBytes)}\n" +
                    "Internal Storage Free: ${Formatter.formatFileSize(this, freeBytes)}\n" +
                    "Total Capacity: ${Formatter.formatFileSize(this, totalBytes)}"
                configureSystemActionButton("Open File Explorer") {
                    startActivity(Intent(this, FileExplorerActivity::class.java))
                }
            }
            SettingsCategory.APPLICATIONS -> {
                binding.tvDetailBody.text = "Browse installed apps, manage default home role, or inspect app permissions."
                configureSystemActionButton("Open Android Apps Settings") {
                    safeSystemIntent(Settings.ACTION_APPLICATION_SETTINGS)
                }
            }
            SettingsCategory.LANGUAGE -> {
                binding.tvDetailBody.text = "Current Locale: ${Locale.getDefault().displayName}"
                configureSystemActionButton("Open Language & Input Settings") {
                    safeSystemIntent(Settings.ACTION_LOCALE_SETTINGS)
                }
            }
            SettingsCategory.DATE_TIME -> {
                binding.tvDetailBody.text = "Time Zone: ${java.util.TimeZone.getDefault().displayName}"
                configureSystemActionButton("Open Date & Time Settings") {
                    safeSystemIntent(Settings.ACTION_DATE_SETTINGS)
                }
            }
            SettingsCategory.ABOUT -> {
                binding.tvDetailBody.text =
                    "ArtDroid Launcher — Windows Edition\n" +
                    "Version: ${BuildConfig.VERSION_NAME} (Code ${BuildConfig.VERSION_CODE})\n" +
                    "Package: $packageName\n" +
                    "Developer: ArtDroid Team\n" +
                    "Slogan: YOUR PHONE. YOUR DESKTOP. YOUR WORLD.\n" +
                    "Minimum SDK: API 21 (Android 5.0) · Target SDK: 35"
                configureSystemActionButton("Configure Default Launcher") {
                    startActivity(Intent(this, MainActivity::class.java))
                }
            }
            SettingsCategory.PERSONALIZATION -> Unit
        }
    }

    private fun configureSystemActionButton(label: String, action: () -> Unit) {
        binding.btnDetailAction.text = label
        binding.btnDetailAction.setOnClickListener { action() }
    }

    private fun safeSystemIntent(action: String) {
        runCatching { startActivity(Intent(action)) }
            .onFailure {
                runCatching { startActivity(Intent(Settings.ACTION_SETTINGS)) }
            }
    }
}
