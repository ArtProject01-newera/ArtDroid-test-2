package com.artdroid.launcher

import android.app.role.RoleManager
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import com.artdroid.launcher.databinding.ActivityMainBinding

/**
 * Setup & Default Home Launcher onboarding screen.
 * Uses Android's official RoleManager (API 29+) or Home Settings / Home intent chooser (API 21-28).
 */
class MainActivity : AppCompatActivity() {

    private lateinit var binding: ActivityMainBinding

    private val roleLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) {
        updateDefaultLauncherStatus()
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityMainBinding.inflate(layoutInflater)
        setContentView(binding.root)
        CompatHelper.applySystemBarInsetsPadding(binding.root)

        binding.btnSetDefaultHome.setOnClickListener {
            requestDefaultHomeLauncher()
        }

        binding.btnOpenDesktop.setOnClickListener {
            startActivity(Intent(this, DesktopActivity::class.java))
            finish()
        }

        binding.btnOpenSettings.setOnClickListener {
            startActivity(Intent(this, SettingsActivity::class.java))
        }

        binding.btnNotificationPermission.setOnClickListener {
            NotificationManager.openNotificationAccessSettings(this)
        }
    }

    override fun onResume() {
        super.onResume()
        updateDefaultLauncherStatus()
    }

    private fun updateDefaultLauncherStatus() {
        val isDefault = isArtDroidDefaultLauncher()
        binding.tvHomeStatusValue.text = if (isDefault) {
            getString(R.string.status_default_home_active)
        } else {
            getString(R.string.status_default_home_inactive)
        }
        binding.btnSetDefaultHome.text = if (isDefault) {
            getString(R.string.action_change_home_settings)
        } else {
            getString(R.string.action_set_default_home)
        }

        val notifEnabled = NotificationManager.isNotificationAccessEnabled(this)
        binding.tvNotificationStatus.text = if (notifEnabled) {
            getString(R.string.notif_access_granted)
        } else {
            getString(R.string.notif_access_needed)
        }
    }

    private fun isArtDroidDefaultLauncher(): Boolean {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val roleManager = getSystemService(RoleManager::class.java)
            if (roleManager != null && roleManager.isRoleAvailable(RoleManager.ROLE_HOME)) {
                return roleManager.isRoleHeld(RoleManager.ROLE_HOME)
            }
        }
        val homeIntent = Intent(Intent.ACTION_MAIN).apply {
            addCategory(Intent.CATEGORY_HOME)
        }
        val resolveInfo = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            packageManager.resolveActivity(
                homeIntent,
                PackageManager.ResolveInfoFlags.of(PackageManager.MATCH_DEFAULT_ONLY.toLong())
            )
        } else {
            @Suppress("DEPRECATION")
            packageManager.resolveActivity(homeIntent, PackageManager.MATCH_DEFAULT_ONLY)
        }
        return resolveInfo?.activityInfo?.packageName == packageName
    }

    private fun requestDefaultHomeLauncher() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val roleManager = getSystemService(RoleManager::class.java)
            if (roleManager != null && roleManager.isRoleAvailable(RoleManager.ROLE_HOME)) {
                if (!roleManager.isRoleHeld(RoleManager.ROLE_HOME)) {
                    val launched = runCatching {
                        roleLauncher.launch(roleManager.createRequestRoleIntent(RoleManager.ROLE_HOME))
                        true
                    }.getOrDefault(false)
                    if (launched) return
                }
            }
        }

        val homeSettingsIntent = Intent(Settings.ACTION_HOME_SETTINGS)
        if (homeSettingsIntent.resolveActivity(packageManager) != null) {
            startActivity(homeSettingsIntent)
            return
        }

        val chooserIntent = Intent(Intent.ACTION_MAIN).apply {
            addCategory(Intent.CATEGORY_HOME)
            flags = Intent.FLAG_ACTIVITY_NEW_TASK
        }
        val launched = runCatching {
            startActivity(Intent.createChooser(chooserIntent, getString(R.string.choose_home_title)))
            true
        }.getOrDefault(false)

        if (!launched) {
            Toast.makeText(this, R.string.home_settings_fallback_hint, Toast.LENGTH_LONG).show()
        }
    }
}
