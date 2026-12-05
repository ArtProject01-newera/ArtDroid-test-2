package com.artdroid.launcher

import android.app.Notification
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Build
import android.provider.Settings
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import android.view.LayoutInflater
import android.view.View
import androidx.recyclerview.widget.LinearLayoutManager
import com.artdroid.launcher.Adapters.NotificationAdapter
import com.artdroid.launcher.Models.NotificationItem
import com.artdroid.launcher.databinding.DialogNotificationCenterBinding
import com.google.android.material.bottomsheet.BottomSheetDialog
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Android NotificationListenerService bound when the user explicitly grants Notification Access.
 */
class ArtDroidNotificationListener : NotificationListenerService() {

    override fun onListenerConnected() {
        super.onListenerConnected()
        instance = this
        refreshNotifications()
    }

    override fun onListenerDisconnected() {
        super.onListenerDisconnected()
        if (instance === this) instance = null
    }

    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        refreshNotifications()
    }

    override fun onNotificationRemoved(sbn: StatusBarNotification?) {
        refreshNotifications()
    }

    fun refreshNotifications() {
        val active = runCatching { activeNotifications }.getOrNull() ?: emptyArray()
        val pm = applicationContext.packageManager
        val mapped = active.mapNotNull { sbn ->
            val extras = sbn.notification?.extras ?: return@mapNotNull null
            val title = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString().orEmpty()
            val text = extras.getCharSequence(Notification.EXTRA_TEXT)?.toString().orEmpty()
            if (title.isBlank() && text.isBlank()) return@mapNotNull null

            val appName = runCatching {
                val appInfo = pm.getApplicationInfo(sbn.packageName, 0)
                pm.getApplicationLabel(appInfo).toString()
            }.getOrDefault(sbn.packageName)

            NotificationItem(
                key = sbn.key,
                packageName = sbn.packageName,
                appName = appName,
                title = title.ifBlank { appName },
                text = text,
                postTime = sbn.postTime,
                isClearable = sbn.isClearable
            )
        }.sortedByDescending { it.postTime }

        NotificationManager.updateNotifications(mapped)
    }

    fun clearSingle(key: String) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            runCatching { cancelNotification(key) }
        }
        refreshNotifications()
    }

    fun clearAllClearable() {
        runCatching { cancelAllNotifications() }
        refreshNotifications()
    }

    companion object {
        @Volatile
        var instance: ArtDroidNotificationListener? = null
            private set
    }
}

/**
 * Coordinates the Windows-style Notification Center panel, permission check/guide, and notification list.
 */
object NotificationManager {

    private val _notifications = MutableStateFlow<List<NotificationItem>>(emptyList())
    val notifications: StateFlow<List<NotificationItem>> = _notifications.asStateFlow()

    fun updateNotifications(items: List<NotificationItem>) {
        _notifications.value = items
    }

    fun isNotificationAccessEnabled(context: Context): Boolean {
        val enabledListeners = Settings.Secure.getString(
            context.contentResolver,
            "enabled_notification_listeners"
        ) ?: return false
        val flat = ComponentName(context, ArtDroidNotificationListener::class.java).flattenToString()
        return enabledListeners.contains(flat)
    }

    fun openNotificationAccessSettings(context: Context) {
        val intent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP_MR1) {
            Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)
        } else {
            Intent("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS")
        }.apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        runCatching { context.startActivity(intent) }
    }

    fun showPanel(context: Context) {
        val dialog = BottomSheetDialog(context, R.style.Theme_ArtDroidLauncher_BottomSheet)
        val binding = DialogNotificationCenterBinding.inflate(LayoutInflater.from(context))
        dialog.setContentView(binding.root)

        val dateFormat = SimpleDateFormat("EEEE, MMMM d", Locale.getDefault())
        binding.tvNotificationDate.text = dateFormat.format(Date())

        val hasAccess = isNotificationAccessEnabled(context)
        if (hasAccess) {
            ArtDroidNotificationListener.instance?.refreshNotifications()
            binding.cardPermissionGuide.visibility = View.GONE
            binding.btnClearAll.visibility = View.VISIBLE
        } else {
            binding.cardPermissionGuide.visibility = View.VISIBLE
            binding.btnClearAll.visibility = View.GONE
        }

        lateinit var adapter: NotificationAdapter
        adapter = NotificationAdapter(
            onClear = { item ->
                ArtDroidNotificationListener.instance?.clearSingle(item.key)
                val remaining = _notifications.value.filterNot { it.key == item.key }
                _notifications.value = remaining
                adapter.submitList(remaining)
                binding.tvEmptyNotifications.visibility =
                    if (hasAccess && remaining.isEmpty()) View.VISIBLE else View.GONE
            },
            onOpenApp = { item ->
                dialog.dismiss()
                val launch = context.packageManager.getLaunchIntentForPackage(item.packageName)
                if (launch != null) {
                    launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    runCatching { context.startActivity(launch) }
                }
            }
        )

        binding.rvNotifications.layoutManager = LinearLayoutManager(context)
        binding.rvNotifications.adapter = adapter

        val currentItems = _notifications.value
        adapter.submitList(currentItems)
        binding.tvEmptyNotifications.visibility =
            if (hasAccess && currentItems.isEmpty()) View.VISIBLE else View.GONE

        binding.btnEnableNotificationAccess.setOnClickListener {
            openNotificationAccessSettings(context)
        }

        binding.btnClearAll.setOnClickListener {
            ArtDroidNotificationListener.instance?.clearAllClearable()
            adapter.submitList(emptyList())
            binding.tvEmptyNotifications.visibility = View.VISIBLE
        }

        dialog.show()
    }
}
