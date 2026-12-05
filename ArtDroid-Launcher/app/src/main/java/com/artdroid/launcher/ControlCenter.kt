package com.artdroid.launcher

import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothManager
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.media.AudioManager
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.wifi.WifiManager
import android.os.BatteryManager
import android.os.Build
import android.provider.Settings
import android.view.LayoutInflater
import android.widget.SeekBar
import com.artdroid.launcher.databinding.DialogControlCenterBinding
import com.google.android.material.bottomsheet.BottomSheetDialog

/**
 * Windows 11-inspired Control Center (Quick Settings) with real Android system status & settings shortcuts.
 * Respects Android API 21-35 permission boundaries without spoofing system toggles.
 */
object ControlCenter {

    fun show(context: Context) {
        val dialog = BottomSheetDialog(context, R.style.Theme_ArtDroidLauncher_BottomSheet)
        val binding = DialogControlCenterBinding.inflate(LayoutInflater.from(context))
        dialog.setContentView(binding.root)

        bindNetworkState(context, binding)
        bindBluetoothState(context, binding)
        bindAirplaneState(context, binding)
        bindBatteryState(context, binding)
        bindVolumeControls(context, binding)
        bindBrightnessShortcut(context, binding)

        binding.btnWifiTile.setOnClickListener {
            val intent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                Intent(Settings.Panel.ACTION_INTERNET_CONNECTIVITY)
            } else {
                Intent(Settings.ACTION_WIFI_SETTINGS)
            }
            safeLaunchSettings(context, intent)
        }

        binding.btnBluetoothTile.setOnClickListener {
            safeLaunchSettings(context, Intent(Settings.ACTION_BLUETOOTH_SETTINGS))
        }

        binding.btnAirplaneTile.setOnClickListener {
            safeLaunchSettings(context, Intent(Settings.ACTION_AIRPLANE_MODE_SETTINGS))
        }

        binding.btnSoundSettingsTile.setOnClickListener {
            val intent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                Intent(Settings.Panel.ACTION_VOLUME)
            } else {
                Intent(Settings.ACTION_SOUND_SETTINGS)
            }
            safeLaunchSettings(context, intent)
        }

        binding.btnBrightnessTile.setOnClickListener {
            safeLaunchSettings(context, Intent(Settings.ACTION_DISPLAY_SETTINGS))
        }

        binding.btnBatteryTile.setOnClickListener {
            safeLaunchSettings(context, Intent(Settings.ACTION_BATTERY_SAVER_SETTINGS))
        }

        binding.btnNetworkSettingsTile.setOnClickListener {
            safeLaunchSettings(context, Intent(Settings.ACTION_WIRELESS_SETTINGS))
        }

        binding.btnSystemSettings.setOnClickListener {
            safeLaunchSettings(context, Intent(Settings.ACTION_SETTINGS))
        }

        binding.btnArtDroidSettings.setOnClickListener {
            dialog.dismiss()
            context.startActivity(Intent(context, SettingsActivity::class.java))
        }

        dialog.show()
    }

    private fun bindNetworkState(context: Context, binding: DialogControlCenterBinding) {
        val wifiEnabled = runCatching {
            val wm = context.applicationContext.getSystemService(Context.WIFI_SERVICE) as? WifiManager
            wm?.isWifiEnabled == true
        }.getOrDefault(false)

        val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
        val connectedLabel = if (cm == null) {
            "Unavailable"
        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            val network = cm.activeNetwork
            val caps = cm.getNetworkCapabilities(network)
            when {
                caps == null -> "Offline"
                caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) -> "Wi-Fi Connected"
                caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) -> "Mobile Data"
                caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET) -> "Ethernet"
                else -> "Connected"
            }
        } else {
            @Suppress("DEPRECATION")
            val info = cm.activeNetworkInfo
            if (info?.isConnected == true) info.typeName ?: "Connected" else "Offline"
        }

        binding.tvWifiStatus.text = if (wifiEnabled) connectedLabel else "Wi-Fi Off ($connectedLabel)"
    }

    private fun bindBluetoothState(context: Context, binding: DialogControlCenterBinding) {
        val enabled = runCatching {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.JELLY_BEAN_MR2) {
                val bm = context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
                bm?.adapter?.isEnabled == true
            } else {
                @Suppress("DEPRECATION")
                BluetoothAdapter.getDefaultAdapter()?.isEnabled == true
            }
        }.getOrDefault(false)
        binding.tvBluetoothStatus.text = if (enabled) "On · Open settings" else "Off · Tap for settings"
    }

    private fun bindAirplaneState(context: Context, binding: DialogControlCenterBinding) {
        val isAirplane = Settings.Global.getInt(
            context.contentResolver,
            Settings.Global.AIRPLANE_MODE_ON,
            0
        ) != 0
        binding.tvAirplaneStatus.text = if (isAirplane) "Enabled" else "Off"
    }

    private fun bindBatteryState(context: Context, binding: DialogControlCenterBinding) {
        val batteryIntent = context.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
        val level = batteryIntent?.getIntExtra(BatteryManager.EXTRA_LEVEL, -1) ?: -1
        val scale = batteryIntent?.getIntExtra(BatteryManager.EXTRA_SCALE, 100) ?: 100
        val status = batteryIntent?.getIntExtra(BatteryManager.EXTRA_STATUS, -1) ?: -1
        val pct = if (level >= 0 && scale > 0) (level * 100) / scale else 0
        val isCharging = status == BatteryManager.BATTERY_STATUS_CHARGING ||
            status == BatteryManager.BATTERY_STATUS_FULL
        binding.tvBatterySummary.text = if (isCharging) "$pct% · Charging" else "$pct% · Battery"
    }

    private fun bindVolumeControls(context: Context, binding: DialogControlCenterBinding) {
        val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as? AudioManager ?: return
        val maxVol = audioManager.getStreamMaxVolume(AudioManager.STREAM_MUSIC).coerceAtLeast(1)
        val currentVol = audioManager.getStreamVolume(AudioManager.STREAM_MUSIC)
        binding.seekVolume.max = maxVol
        binding.seekVolume.progress = currentVol
        binding.tvVolumePercent.text = "${(currentVol * 100) / maxVol}%"

        binding.seekVolume.setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
            override fun onProgressChanged(seekBar: SeekBar?, progress: Int, fromUser: Boolean) {
                if (fromUser) {
                    runCatching {
                        audioManager.setStreamVolume(AudioManager.STREAM_MUSIC, progress, 0)
                    }
                    binding.tvVolumePercent.text = "${(progress * 100) / maxVol}%"
                }
            }

            override fun onStartTrackingTouch(seekBar: SeekBar?) = Unit
            override fun onStopTrackingTouch(seekBar: SeekBar?) = Unit
        })
    }

    private fun bindBrightnessShortcut(context: Context, binding: DialogControlCenterBinding) {
        val brightness = runCatching {
            Settings.System.getInt(context.contentResolver, Settings.System.SCREEN_BRIGHTNESS)
        }.getOrDefault(128)
        val pct = (brightness.coerceIn(0, 255) * 100) / 255
        binding.tvBrightnessSummary.text = "Current $pct% · Display settings"
    }

    private fun safeLaunchSettings(context: Context, intent: Intent) {
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        val launched = runCatching {
            context.startActivity(intent)
            true
        }.getOrDefault(false)
        if (!launched) {
            runCatching {
                context.startActivity(Intent(Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            }
        }
    }
}
