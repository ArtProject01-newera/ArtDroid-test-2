package com.artdroid.launcher

import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.os.BatteryManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.util.AttributeSet
import android.view.LayoutInflater
import android.widget.FrameLayout
import androidx.core.content.ContextCompat
import androidx.recyclerview.widget.LinearLayoutManager
import com.artdroid.launcher.Adapters.TaskbarAppAdapter
import com.artdroid.launcher.Models.AppInfo
import com.artdroid.launcher.Models.LauncherSettings
import com.artdroid.launcher.Models.TaskbarStyle
import com.artdroid.launcher.databinding.ViewTaskbarBinding
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Windows 11 centered Taskbar custom view supporting transparent/dark/light styles,
 * rounded corners, compact height, auto-hide toggle, pinned/recent apps, and system tray.
 */
class TaskbarView @JvmOverloads constructor(
    context: Context,
    attrs: AttributeSet? = null,
    defStyleAttr: Int = 0
) : FrameLayout(context, attrs, defStyleAttr) {

    private val binding = ViewTaskbarBinding.inflate(LayoutInflater.from(context), this, true)
    private val clockHandler = Handler(Looper.getMainLooper())
    private val timeFormat = SimpleDateFormat("HH:mm", Locale.getDefault())
    private val dateFormat = SimpleDateFormat("dd/MM/yy", Locale.getDefault())

    private var onStartClicked: (() -> Unit)? = null
    private var onSearchClicked: (() -> Unit)? = null
    private var onAppDrawerClicked: (() -> Unit)? = null
    private var onExplorerClicked: (() -> Unit)? = null
    private var onSettingsClicked: (() -> Unit)? = null
    private var onRecentClicked: (() -> Unit)? = null
    private var onControlCenterClicked: (() -> Unit)? = null
    private var onNotificationClicked: (() -> Unit)? = null
    private var onPinnedAppClicked: ((AppInfo) -> Unit)? = null

    private val pinnedAdapter = TaskbarAppAdapter { app ->
        onPinnedAppClicked?.invoke(app)
    }

    private val clockTick = object : Runnable {
        override fun run() {
            updateClockAndTray()
            clockHandler.postDelayed(this, 15_000L)
        }
    }

    init {
        binding.rvTaskbarApps.layoutManager =
            LinearLayoutManager(context, LinearLayoutManager.HORIZONTAL, false)
        binding.rvTaskbarApps.adapter = pinnedAdapter

        binding.btnStart.setOnClickListener { onStartClicked?.invoke() }
        binding.btnSearch.setOnClickListener { onSearchClicked?.invoke() }
        binding.btnAppDrawer.setOnClickListener { onAppDrawerClicked?.invoke() }
        binding.btnFileExplorer.setOnClickListener { onExplorerClicked?.invoke() }
        binding.btnSettingsShortcut.setOnClickListener { onSettingsClicked?.invoke() }
        binding.btnRecentApps.setOnClickListener { onRecentClicked?.invoke() }
        binding.trayQuickControls.setOnClickListener { onControlCenterClicked?.invoke() }
        binding.trayClockGroup.setOnClickListener { onNotificationClicked?.invoke() }
    }

    fun setListeners(
        onStart: () -> Unit,
        onSearch: () -> Unit,
        onAppDrawer: () -> Unit,
        onExplorer: () -> Unit,
        onSettings: () -> Unit,
        onRecent: () -> Unit,
        onControlCenter: () -> Unit,
        onNotifications: () -> Unit,
        onPinnedApp: (AppInfo) -> Unit
    ) {
        onStartClicked = onStart
        onSearchClicked = onSearch
        onAppDrawerClicked = onAppDrawer
        onExplorerClicked = onExplorer
        onSettingsClicked = onSettings
        onRecentClicked = onRecent
        onControlCenterClicked = onControlCenter
        onNotificationClicked = onNotifications
        onPinnedAppClicked = onPinnedApp
    }

    fun submitPinnedApps(apps: List<AppInfo>) {
        pinnedAdapter.submitList(apps.take(4))
    }

    fun applySettings(settings: LauncherSettings) {
        val density = resources.displayMetrics.density
        val baseColor = when (settings.taskbarStyle) {
            TaskbarStyle.LIGHT -> Color.parseColor("#F3F6FA")
            TaskbarStyle.DARK -> Color.parseColor("#181C24")
            TaskbarStyle.TRANSPARENT -> Color.parseColor("#10141C")
        }

        val alphaRatio = if (settings.taskbarStyle == TaskbarStyle.TRANSPARENT) {
            (settings.taskbarOpacityPercent.coerceIn(25, 90) / 100f) * 0.65f
        } else {
            settings.taskbarOpacityPercent.coerceIn(40, 100) / 100f
        }
        val alphaInt = (alphaRatio * 255).toInt().coerceIn(40, 255)
        val bgColor = Color.argb(
            alphaInt,
            Color.red(baseColor),
            Color.green(baseColor),
            Color.blue(baseColor)
        )

        val borderColor = if (settings.taskbarStyle == TaskbarStyle.LIGHT) {
            Color.argb(40, 15, 23, 42)
        } else {
            Color.argb(45, 255, 255, 255)
        }

        val radiusPx = if (settings.taskbarRounded) 18f * density else 0f
        val bgDrawable = GradientDrawable().apply {
            setColor(bgColor)
            cornerRadius = radiusPx
            setStroke((1f * density).toInt().coerceAtLeast(1), borderColor)
        }
        binding.taskbarContainer.background = bgDrawable

        val textColor = if (settings.taskbarStyle == TaskbarStyle.LIGHT) {
            ContextCompat.getColor(context, R.color.fluent_text_light_primary)
        } else {
            ContextCompat.getColor(context, R.color.fluent_text_dark_primary)
        }
        binding.tvTaskbarTime.setTextColor(textColor)
        binding.tvTaskbarDate.setTextColor(textColor)
        binding.tvBatteryPct.setTextColor(textColor)
        binding.ivNetworkState.setColorFilter(textColor)
        binding.ivBatteryState.setColorFilter(textColor)

        val targetHeightDp = if (settings.taskbarCompact) 48 else 58
        val params = binding.taskbarContainer.layoutParams
        params.height = (targetHeightDp * density).toInt()
        binding.taskbarContainer.layoutParams = params

        val accent = ThemeManager.parseAccentColor(settings.accentColorHex)
        binding.startAccentIndicator.setBackgroundColor(accent)
    }

    fun updateClockAndTray() {
        val now = Date()
        binding.tvTaskbarTime.text = timeFormat.format(now)
        binding.tvTaskbarDate.text = dateFormat.format(now)

        // Battery level
        val batteryIntent = context.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
        val level = batteryIntent?.getIntExtra(BatteryManager.EXTRA_LEVEL, -1) ?: -1
        val scale = batteryIntent?.getIntExtra(BatteryManager.EXTRA_SCALE, 100) ?: 100
        val pct = if (level >= 0 && scale > 0) (level * 100) / scale else 0
        binding.tvBatteryPct.text = "$pct%"

        // Network connectivity
        val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
        val online = if (cm == null) {
            false
        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            val caps = cm.getNetworkCapabilities(cm.activeNetwork)
            caps != null && (
                caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) ||
                    caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) ||
                    caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)
                )
        } else {
            @Suppress("DEPRECATION")
            cm.activeNetworkInfo?.isConnected == true
        }
        binding.ivNetworkState.alpha = if (online) 1.0f else 0.4f
    }

    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        updateClockAndTray()
        clockHandler.postDelayed(clockTick, 15_000L)
    }

    override fun onDetachedFromWindow() {
        clockHandler.removeCallbacks(clockTick)
        super.onDetachedFromWindow()
    }
}
