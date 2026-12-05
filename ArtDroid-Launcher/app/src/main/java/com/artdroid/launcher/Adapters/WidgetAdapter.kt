package com.artdroid.launcher.Adapters

import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.media.AudioManager
import android.os.BatteryManager
import android.os.Environment
import android.os.StatFs
import android.os.SystemClock
import android.text.format.Formatter
import android.view.KeyEvent
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import androidx.recyclerview.widget.RecyclerView
import com.artdroid.launcher.Models.LauncherSettings
import com.artdroid.launcher.Models.WidgetItem
import com.artdroid.launcher.Models.WidgetType
import com.artdroid.launcher.databinding.ItemWidgetCardBinding
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Renders all 8 desktop widget types: Digital Clock, Calendar, Notes, Battery, Storage,
 * Weather, Music Controls, and App Shortcut Tile.
 */
class WidgetAdapter(
    private val context: Context,
    private val onConfigureNote: () -> Unit,
    private val onRemoveWidget: (WidgetItem) -> Unit,
    private val onLaunchShortcut: (String) -> Unit
) : RecyclerView.Adapter<WidgetAdapter.WidgetHolder>() {

    private val widgets = mutableListOf<WidgetItem>()
    private var settings = LauncherSettings()

    fun submitList(items: List<WidgetItem>) {
        widgets.clear()
        widgets.addAll(items)
        notifyDataSetChanged()
    }

    fun updateSettings(newSettings: LauncherSettings) {
        settings = newSettings
        notifyDataSetChanged()
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): WidgetHolder {
        val binding = ItemWidgetCardBinding.inflate(
            LayoutInflater.from(parent.context),
            parent,
            false
        )
        return WidgetHolder(binding)
    }

    override fun onBindViewHolder(holder: WidgetHolder, position: Int) {
        holder.bind(widgets[position])
    }

    override fun getItemCount(): Int = widgets.size

    inner class WidgetHolder(private val binding: ItemWidgetCardBinding) :
        RecyclerView.ViewHolder(binding.root) {

        fun bind(item: WidgetItem) {
            binding.tvWidgetHeader.text = item.title
            binding.layoutMediaActions.visibility = View.GONE
            binding.btnWidgetAction.visibility = View.GONE
            binding.root.setOnClickListener(null)
            binding.root.isClickable = false

            when (item.widgetType) {
                WidgetType.DIGITAL_CLOCK -> {
                    val now = Date()
                    binding.tvWidgetPrimary.text = SimpleDateFormat("HH:mm", Locale.getDefault()).format(now)
                    binding.tvWidgetSecondary.text = SimpleDateFormat("EEE, MMM d", Locale.getDefault()).format(now)
                }
                WidgetType.CALENDAR -> {
                    val now = Date()
                    binding.tvWidgetPrimary.text = SimpleDateFormat("d MMMM", Locale.getDefault()).format(now)
                    binding.tvWidgetSecondary.text = SimpleDateFormat("EEEE · yyyy", Locale.getDefault()).format(now)
                }
                WidgetType.NOTES -> {
                    binding.tvWidgetPrimary.text = settings.quickNoteText.ifBlank { "Tap Edit to add a note" }
                    binding.tvWidgetSecondary.text = "Saved locally"
                    binding.btnWidgetAction.visibility = View.VISIBLE
                    binding.btnWidgetAction.text = "Edit"
                    binding.btnWidgetAction.setOnClickListener { onConfigureNote() }
                }
                WidgetType.BATTERY -> {
                    val intent = context.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
                    val level = intent?.getIntExtra(BatteryManager.EXTRA_LEVEL, -1) ?: -1
                    val scale = intent?.getIntExtra(BatteryManager.EXTRA_SCALE, 100) ?: 100
                    val status = intent?.getIntExtra(BatteryManager.EXTRA_STATUS, -1) ?: -1
                    val pct = if (level >= 0 && scale > 0) (level * 100) / scale else 0
                    val charging = status == BatteryManager.BATTERY_STATUS_CHARGING ||
                        status == BatteryManager.BATTERY_STATUS_FULL
                    binding.tvWidgetPrimary.text = "$pct%"
                    binding.tvWidgetSecondary.text = if (charging) "Charging via AC/USB" else "Discharging"
                }
                WidgetType.STORAGE -> {
                    val stat = StatFs(Environment.getDataDirectory().path)
                    val free = Formatter.formatShortFileSize(context, stat.availableBytes)
                    val total = Formatter.formatShortFileSize(context, stat.totalBytes)
                    binding.tvWidgetPrimary.text = "$free free"
                    binding.tvWidgetSecondary.text = "of $total internal"
                }
                WidgetType.WEATHER -> {
                    binding.tvWidgetPrimary.text = settings.weatherCityNote
                    binding.tvWidgetSecondary.text = "System locale · Tap to open Clock/Weather"
                }
                WidgetType.MUSIC_CONTROLS -> {
                    val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as? AudioManager
                    val active = audioManager?.isMusicActive == true
                    binding.tvWidgetPrimary.text = if (active) "Media Playing" else "Media Idle"
                    binding.tvWidgetSecondary.text = "System playback controls"
                    binding.layoutMediaActions.visibility = View.VISIBLE
                    binding.btnMediaPrev.setOnClickListener { sendMediaKey(KeyEvent.KEYCODE_MEDIA_PREVIOUS) }
                    binding.btnMediaPlayPause.setOnClickListener { sendMediaKey(KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE) }
                    binding.btnMediaNext.setOnClickListener { sendMediaKey(KeyEvent.KEYCODE_MEDIA_NEXT) }
                }
                WidgetType.APP_SHORTCUT -> {
                    binding.tvWidgetPrimary.text = item.title
                    binding.tvWidgetSecondary.text = "Tap to launch shortcut"
                    binding.root.setOnClickListener {
                        if (item.customData.isNotBlank()) {
                            onLaunchShortcut(item.customData)
                        }
                    }
                }
            }

            binding.btnWidgetRemove.setOnClickListener { onRemoveWidget(item) }
        }

        private fun sendMediaKey(keyCode: Int) {
            val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as? AudioManager ?: return
            val eventTime = SystemClock.uptimeMillis()
            runCatching {
                audioManager.dispatchMediaKeyEvent(KeyEvent(eventTime, eventTime, KeyEvent.ACTION_DOWN, keyCode, 0))
                audioManager.dispatchMediaKeyEvent(KeyEvent(eventTime, eventTime, KeyEvent.ACTION_UP, keyCode, 0))
            }
        }
    }
}
