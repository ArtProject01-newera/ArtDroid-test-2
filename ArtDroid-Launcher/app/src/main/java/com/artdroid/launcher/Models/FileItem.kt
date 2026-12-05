package com.artdroid.launcher.Models

import android.net.Uri

enum class FileCategory {
    DIRECTORY,
    IMAGE,
    VIDEO,
    AUDIO,
    DOCUMENT,
    ARCHIVE,
    APK,
    OTHER
}

/**
 * Represents a real file or directory accessed via Storage Access Framework or public media storage.
 */
data class FileItem(
    val id: String,
    val name: String,
    val pathOrUri: String,
    val uri: Uri?,
    val isDirectory: Boolean,
    val sizeBytes: Long,
    val lastModified: Long,
    val mimeType: String,
    val category: FileCategory,
    val canRename: Boolean = true,
    val canDelete: Boolean = true
)
