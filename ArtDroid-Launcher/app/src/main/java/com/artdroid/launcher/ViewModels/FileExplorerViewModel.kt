package com.artdroid.launcher.ViewModels

import android.app.Application
import android.net.Uri
import android.os.Environment
import android.webkit.MimeTypeMap
import androidx.core.content.FileProvider
import androidx.documentfile.provider.DocumentFile
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.LiveData
import androidx.lifecycle.MutableLiveData
import androidx.lifecycle.viewModelScope
import com.artdroid.launcher.ArtDroidApplication
import com.artdroid.launcher.Models.FileCategory
import com.artdroid.launcher.Models.FileItem
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.File

enum class ExplorerRoot(val title: String) {
    INTERNAL("Internal Storage"),
    DOWNLOADS("Downloads"),
    DOCUMENTS("Documents"),
    PICTURES("Pictures"),
    VIDEOS("Videos"),
    MUSIC("Music"),
    RECENT("Recent Files"),
    SAF_TREE("Authorized Folder")
}

class FileExplorerViewModel(application: Application) : AndroidViewModel(application) {

    private val app = application as ArtDroidApplication
    private val prefs = app.settingsPrefs

    private val _files = MutableLiveData<List<FileItem>>(emptyList())
    val files: LiveData<List<FileItem>> = _files

    private val _currentPathLabel = MutableLiveData("Internal Storage")
    val currentPathLabel: LiveData<String> = _currentPathLabel

    private val _statusMessage = MutableLiveData<String?>(null)
    val statusMessage: LiveData<String?> = _statusMessage

    private val _needsSafPrompt = MutableLiveData(false)
    val needsSafPrompt: LiveData<Boolean> = _needsSafPrompt

    private var currentRoot: ExplorerRoot = ExplorerRoot.INTERNAL
    private var currentDirectory: File? = null
    private val safStack = ArrayDeque<DocumentFile>()
    private var rawItems: List<FileItem> = emptyList()
    private var searchQuery: String = ""

    init {
        openRoot(ExplorerRoot.INTERNAL)
    }

    fun getSavedSafUri(): Uri? {
        val raw = prefs.getSafTreeUri() ?: return null
        return runCatching { Uri.parse(raw) }.getOrNull()
    }

    fun setSafTreeUri(uri: Uri) {
        prefs.setSafTreeUri(uri.toString())
        openSafRoot(uri)
    }

    fun openSafRoot(uri: Uri) {
        val rootDoc = DocumentFile.fromTreeUri(app, uri)
        if (rootDoc == null || !rootDoc.canRead()) {
            _statusMessage.value = "Storage folder permission is unavailable."
            return
        }
        currentRoot = ExplorerRoot.SAF_TREE
        currentDirectory = null
        safStack.clear()
        safStack.addLast(rootDoc)
        loadCurrentSafDirectory()
    }

    fun openRoot(root: ExplorerRoot) {
        currentRoot = root
        safStack.clear()
        if (root == ExplorerRoot.SAF_TREE) {
            val saved = getSavedSafUri()
            if (saved != null) {
                openSafRoot(saved)
            } else {
                _needsSafPrompt.value = true
            }
            return
        }

        if (root == ExplorerRoot.RECENT) {
            currentDirectory = null
            _currentPathLabel.value = "Recent Files"
            loadRecentFiles()
            return
        }

        val dir = resolveStandardDirectory(root)
        currentDirectory = dir
        loadStandardDirectory(dir, root.title)
    }

    @Suppress("DEPRECATION")
    private fun resolveStandardDirectory(root: ExplorerRoot): File {
        val primary = Environment.getExternalStorageDirectory()
        return when (root) {
            ExplorerRoot.INTERNAL -> primary
            ExplorerRoot.DOWNLOADS -> Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
            ExplorerRoot.DOCUMENTS -> Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOCUMENTS)
            ExplorerRoot.PICTURES -> Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES)
            ExplorerRoot.VIDEOS -> Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_MOVIES)
            ExplorerRoot.MUSIC -> Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_MUSIC)
            else -> primary
        }
    }

    fun navigateInto(item: FileItem) {
        if (!item.isDirectory) return
        if (currentRoot == ExplorerRoot.SAF_TREE) {
            val currentDoc = safStack.lastOrNull() ?: return
            val nextDoc = currentDoc.findFile(item.name)
            if (nextDoc != null && nextDoc.isDirectory) {
                safStack.addLast(nextDoc)
                loadCurrentSafDirectory()
            }
        } else {
            val dir = File(item.pathOrUri)
            if (dir.exists() && dir.isDirectory) {
                currentDirectory = dir
                loadStandardDirectory(dir, dir.name.ifEmpty { "Internal Storage" })
            }
        }
    }

    fun navigateUp(): Boolean {
        if (currentRoot == ExplorerRoot.SAF_TREE) {
            if (safStack.size > 1) {
                safStack.removeLast()
                loadCurrentSafDirectory()
                return true
            }
            return false
        }

        val dir = currentDirectory ?: return false
        val rootDir = resolveStandardDirectory(currentRoot)
        if (dir.absolutePath != rootDir.absolutePath && dir.parentFile != null) {
            currentDirectory = dir.parentFile
            loadStandardDirectory(currentDirectory!!, currentDirectory!!.name.ifEmpty { currentRoot.title })
            return true
        }
        return false
    }

    fun setSearchQuery(query: String) {
        searchQuery = query.trim().lowercase()
        applySearch()
    }

    fun createFolder(name: String) {
        val clean = name.trim()
        if (clean.isEmpty()) return
        viewModelScope.launch(Dispatchers.IO) {
            if (currentRoot == ExplorerRoot.SAF_TREE) {
                val parent = safStack.lastOrNull()
                val created = parent?.createDirectory(clean)
                withContext(Dispatchers.Main) {
                    if (created != null) {
                        loadCurrentSafDirectory()
                    } else {
                        _statusMessage.value = "Unable to create folder in this location."
                    }
                }
            } else {
                val parent = currentDirectory
                val created = if (parent != null && parent.canWrite()) {
                    File(parent, clean).mkdir()
                } else {
                    false
                }
                withContext(Dispatchers.Main) {
                    if (created) {
                        loadStandardDirectory(parent!!, parent.name)
                    } else {
                        _statusMessage.value = "Permission required: use Authorize Folder (SAF) for write access."
                    }
                }
            }
        }
    }

    fun renameItem(item: FileItem, newName: String) {
        val clean = newName.trim()
        if (clean.isEmpty()) return
        viewModelScope.launch(Dispatchers.IO) {
            val ok = if (currentRoot == ExplorerRoot.SAF_TREE) {
                val currentDoc = safStack.lastOrNull()
                val target = currentDoc?.findFile(item.name)
                target?.renameTo(clean) == true
            } else {
                val file = File(item.pathOrUri)
                if (file.exists() && file.parentFile?.canWrite() == true) {
                    file.renameTo(File(file.parentFile, clean))
                } else {
                    false
                }
            }
            withContext(Dispatchers.Main) {
                if (ok) {
                    refreshCurrent()
                } else {
                    _statusMessage.value = "Rename not permitted here. Try using Authorize Folder (SAF)."
                }
            }
        }
    }

    fun refreshCurrent() {
        if (currentRoot == ExplorerRoot.SAF_TREE) {
            loadCurrentSafDirectory()
        } else if (currentRoot == ExplorerRoot.RECENT) {
            loadRecentFiles()
        } else {
            currentDirectory?.let { loadStandardDirectory(it, it.name.ifEmpty { currentRoot.title }) }
        }
    }

    private fun loadCurrentSafDirectory() {
        val dir = safStack.lastOrNull() ?: return
        _currentPathLabel.value = safStack.joinToString(" / ") { it.name ?: "Root" }
        viewModelScope.launch(Dispatchers.IO) {
            val list = dir.listFiles().map { doc ->
                val name = doc.name ?: "Unnamed"
                val isDir = doc.isDirectory
                val mime = doc.type ?: guessMime(name, isDir)
                FileItem(
                    id = doc.uri.toString(),
                    name = name,
                    pathOrUri = doc.uri.toString(),
                    uri = doc.uri,
                    isDirectory = isDir,
                    sizeBytes = doc.length(),
                    lastModified = doc.lastModified(),
                    mimeType = mime,
                    category = resolveCategory(name, isDir, mime),
                    canRename = doc.canWrite(),
                    canDelete = doc.canWrite()
                )
            }.sortedWith(compareByDescending<FileItem> { it.isDirectory }.thenBy { it.name.lowercase() })

            withContext(Dispatchers.Main) {
                rawItems = list
                applySearch()
            }
        }
    }

    private fun loadStandardDirectory(dir: File, label: String) {
        _currentPathLabel.value = label
        viewModelScope.launch(Dispatchers.IO) {
            val children = dir.listFiles()?.toList().orEmpty()
            val mapped = children
                .filter { !it.name.startsWith(".") }
                .map { file -> mapJavaFile(file) }
                .sortedWith(compareByDescending<FileItem> { it.isDirectory }.thenBy { it.name.lowercase() })

            withContext(Dispatchers.Main) {
                rawItems = mapped
                if (mapped.isEmpty() && !dir.canRead()) {
                    _statusMessage.value = "Grant Storage permission or tap Authorize Folder (SAF) to browse."
                }
                applySearch()
            }
        }
    }

    @Suppress("DEPRECATION")
    private fun loadRecentFiles() {
        viewModelScope.launch(Dispatchers.IO) {
            val folders = listOf(
                Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS),
                Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOCUMENTS),
                Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES)
            )
            val collected = folders.flatMap { folder ->
                folder.listFiles()?.filter { it.isFile && !it.name.startsWith(".") }.orEmpty()
            }
                .sortedByDescending { it.lastModified() }
                .take(40)
                .map { mapJavaFile(it) }

            withContext(Dispatchers.Main) {
                rawItems = collected
                applySearch()
            }
        }
    }

    private fun mapJavaFile(file: File): FileItem {
        val isDir = file.isDirectory
        val mime = guessMime(file.name, isDir)
        val uri = if (!isDir) {
            runCatching {
                FileProvider.getUriForFile(app, "${app.packageName}.fileprovider", file)
            }.getOrNull()
        } else null

        return FileItem(
            id = file.absolutePath,
            name = file.name,
            pathOrUri = file.absolutePath,
            uri = uri,
            isDirectory = isDir,
            sizeBytes = if (isDir) 0L else file.length(),
            lastModified = file.lastModified(),
            mimeType = mime,
            category = resolveCategory(file.name, isDir, mime),
            canRename = file.parentFile?.canWrite() == true,
            canDelete = file.parentFile?.canWrite() == true
        )
    }

    private fun applySearch() {
        _files.value = if (searchQuery.isEmpty()) {
            rawItems
        } else {
            rawItems.filter { it.name.lowercase().contains(searchQuery) }
        }
    }

    private fun guessMime(name: String, isDir: Boolean): String {
        if (isDir) return "vnd.android.document/directory"
        val ext = name.substringAfterLast('.', "").lowercase()
        return MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext) ?: "application/octet-stream"
    }

    private fun resolveCategory(name: String, isDir: Boolean, mime: String): FileCategory {
        if (isDir) return FileCategory.DIRECTORY
        val ext = name.substringAfterLast('.', "").lowercase()
        return when {
            mime.startsWith("image/") -> FileCategory.IMAGE
            mime.startsWith("video/") -> FileCategory.VIDEO
            mime.startsWith("audio/") -> FileCategory.AUDIO
            ext == "apk" -> FileCategory.APK
            ext in setOf("zip", "rar", "7z", "tar", "gz") -> FileCategory.ARCHIVE
            ext in setOf("pdf", "doc", "docx", "txt", "md", "csv", "xls", "xlsx", "ppt") -> FileCategory.DOCUMENT
            else -> FileCategory.OTHER
        }
    }

    fun clearStatusMessage() {
        _statusMessage.value = null
        _needsSafPrompt.value = false
    }
}
