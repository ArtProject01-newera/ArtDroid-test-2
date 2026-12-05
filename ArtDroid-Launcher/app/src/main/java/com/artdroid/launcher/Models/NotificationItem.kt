package com.artdroid.launcher.Models

/**
 * Represents an active Android notification captured via NotificationListenerService.
 */
data class NotificationItem(
    val key: String,
    val packageName: String,
    val appName: String,
    val title: String,
    val text: String,
    val postTime: Long,
    val isClearable: Boolean
)
