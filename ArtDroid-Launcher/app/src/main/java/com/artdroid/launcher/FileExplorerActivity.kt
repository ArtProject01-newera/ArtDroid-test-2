package com.artdroid.launcher

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.os.Build
import android.os.Bundle
import android.text.Editable
import android.text.TextWatcher
import android.text.format.Formatter
import android.view.View
import android.widget.EditText
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.viewModels
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.recyclerview.widget.GridLayoutManager
import androidx.recyclerview.widget.LinearLayoutManager
import com.artdroid.launcher.Adapters.FileItemAdapter
import com.artdroid.launcher.Models.FileItem
import com.artdroid.launcher.ViewModels.ExplorerRoot
import com.artdroid.launcher.ViewModels.FileExplorerViewModel
import com.artdroid.launcher.databinding.ActivityFileExplorerBinding
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Windows-style File Explorer for Android using Storage Access Framework (SAF)
 * and scoped public directory navigation.
 */
class FileExplorerActivity : AppCompatActivity() {

    private lateinit var binding: ActivityFileExplorerBinding
    private val viewModel: FileExplorerViewModel by viewModels()
    private lateinit var adapter: FileItemAdapter
    private var isGridView = false

    private val openTreeLauncher = registerForActivityResult(
        ActivityResultContracts.OpenDocumentTree()
    ) { uri ->
        if (uri != null) {
            val takeFlags = Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION
            runCatching { contentResolver.takePersistableUriPermission(uri, takeFlags) }
            viewModel.setSafTreeUri(uri)
        }
    }

    private val requestLegacyPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) {
        viewModel.refreshCurrent()
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityFileExplorerBinding.inflate(layoutInflater)
        setContentView(binding.root)
        CompatHelper.applySystemBarInsetsPadding(binding.root)

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (!viewModel.navigateUp()) {
                    finish()
                }
            }
        })

        setupList()
        setupSidebarAndToolbar()
        observeViewModel()
        ensureStoragePermissionIfApplicable()
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        if (isGridView) {
            val cols = CompatHelper.computeResponsiveColumns(newConfig, ResponsiveGridKind.FILE_EXPLORER)
            (binding.rvExplorerFiles.layoutManager as? GridLayoutManager)?.spanCount = cols
        }
    }

    private fun ensureStoragePermissionIfApplicable() {
        val perms = when {
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU -> arrayOf(
                Manifest.permission.READ_MEDIA_IMAGES,
                Manifest.permission.READ_MEDIA_VIDEO,
                Manifest.permission.READ_MEDIA_AUDIO
            )
            Build.VERSION.SDK_INT in Build.VERSION_CODES.M..Build.VERSION_CODES.P -> arrayOf(
                Manifest.permission.READ_EXTERNAL_STORAGE,
                Manifest.permission.WRITE_EXTERNAL_STORAGE
            )
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.M -> arrayOf(
                Manifest.permission.READ_EXTERNAL_STORAGE
            )
            else -> emptyArray()
        }

        val missing = perms.filter {
            ContextCompat.checkSelfPermission(this, it) != PackageManager.PERMISSION_GRANTED
        }
        if (missing.isNotEmpty()) {
            requestLegacyPermissionLauncher.launch(missing.toTypedArray())
        }
    }

    private fun setupList() {
        adapter = FileItemAdapter(
            isGridMode = isGridView,
            onFileClick = { item ->
                if (item.isDirectory) {
                    viewModel.navigateInto(item)
                } else {
                    openFile(item)
                }
            },
            onFileLongClick = { item -> showFileContextMenu(item) }
        )
        applyLayoutManager()
        binding.rvExplorerFiles.adapter = adapter
    }

    private fun applyLayoutManager() {
        adapter.setGridMode(isGridView)
        binding.rvExplorerFiles.layoutManager = if (isGridView) {
            val cols = CompatHelper.computeResponsiveColumns(
                resources.configuration,
                ResponsiveGridKind.FILE_EXPLORER
            )
            GridLayoutManager(this, cols)
        } else {
            LinearLayoutManager(this)
        }
        binding.btnToggleViewMode.text = if (isGridView) "List View" else "Grid View"
    }

    private fun setupSidebarAndToolbar() {
        binding.btnExplorerClose.setOnClickListener { finish() }
        binding.btnExplorerUp.setOnClickListener { viewModel.navigateUp() }

        binding.btnToggleViewMode.setOnClickListener {
            isGridView = !isGridView
            applyLayoutManager()
        }

        binding.btnAuthorizeSaf.setOnClickListener {
            launchSafFolderPicker()
        }

        binding.btnNewFolder.setOnClickListener {
            showNewFolderDialog()
        }

        binding.navInternal.setOnClickListener { viewModel.openRoot(ExplorerRoot.INTERNAL) }
        binding.navDownloads.setOnClickListener { viewModel.openRoot(ExplorerRoot.DOWNLOADS) }
        binding.navDocuments.setOnClickListener { viewModel.openRoot(ExplorerRoot.DOCUMENTS) }
        binding.navPictures.setOnClickListener { viewModel.openRoot(ExplorerRoot.PICTURES) }
        binding.navVideos.setOnClickListener { viewModel.openRoot(ExplorerRoot.VIDEOS) }
        binding.navMusic.setOnClickListener { viewModel.openRoot(ExplorerRoot.MUSIC) }
        binding.navRecent.setOnClickListener { viewModel.openRoot(ExplorerRoot.RECENT) }
        binding.navSafFolder.setOnClickListener { viewModel.openRoot(ExplorerRoot.SAF_TREE) }

        binding.etExplorerSearch.addTextChangedListener(object : TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) = Unit
            override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) = Unit
            override fun afterTextChanged(s: Editable?) {
                viewModel.setSearchQuery(s?.toString().orEmpty())
            }
        })
    }

    private fun observeViewModel() {
        viewModel.currentPathLabel.observe(this) { path ->
            binding.tvExplorerPath.text = path
        }

        viewModel.files.observe(this) { items ->
            adapter.submitList(items)
            binding.tvExplorerItemCount.text = "${items.size} items"
            binding.tvExplorerEmpty.visibility = if (items.isEmpty()) View.VISIBLE else View.GONE
        }

        viewModel.statusMessage.observe(this) { msg ->
            if (!msg.isNullOrBlank()) {
                Toast.makeText(this, msg, Toast.LENGTH_LONG).show()
                viewModel.clearStatusMessage()
            }
        }

        viewModel.needsSafPrompt.observe(this) { needed ->
            if (needed) {
                viewModel.clearStatusMessage()
                launchSafFolderPicker()
            }
        }
    }

    private fun launchSafFolderPicker() {
        val launched = runCatching {
            openTreeLauncher.launch(null)
            true
        }.getOrDefault(false)
        if (!launched) {
            Toast.makeText(
                this,
                "Folder picker is unavailable on this Android build.",
                Toast.LENGTH_SHORT
            ).show()
        }
    }

    private fun openFile(item: FileItem) {
        val uri = item.uri
        if (uri == null) {
            Toast.makeText(this, "Cannot generate secure URI for this file", Toast.LENGTH_SHORT).show()
            return
        }
        val intent = Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(uri, item.mimeType)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        val started = runCatching {
            startActivity(Intent.createChooser(intent, "Open ${item.name}"))
            true
        }.getOrDefault(false)
        if (!started) {
            Toast.makeText(this, "No installed app can open ${item.mimeType}", Toast.LENGTH_SHORT).show()
        }
    }

    private fun showFileContextMenu(item: FileItem) {
        val options = mutableListOf("File Information")
        if (!item.isDirectory) options.add(0, "Open")
        if (item.canRename) options.add("Rename")

        AlertDialog.Builder(this)
            .setTitle(item.name)
            .setItems(options.toTypedArray()) { _, idx ->
                when (options[idx]) {
                    "Open" -> openFile(item)
                    "File Information" -> showFileInfoDialog(item)
                    "Rename" -> showRenameFileDialog(item)
                }
            }
            .show()
    }

    private fun showFileInfoDialog(item: FileItem) {
        val sizeStr = if (item.isDirectory) "Folder" else Formatter.formatFileSize(this, item.sizeBytes)
        val dateStr = SimpleDateFormat("yyyy-MM-dd HH:mm", Locale.getDefault()).format(Date(item.lastModified))
        val msg = "Name: ${item.name}\nType: ${item.mimeType}\nSize: $sizeStr\nModified: $dateStr\nLocation: ${item.pathOrUri}"
        AlertDialog.Builder(this)
            .setTitle("Properties")
            .setMessage(msg)
            .setPositiveButton("Close", null)
            .show()
    }

    private fun showNewFolderDialog() {
        val input = EditText(this).apply { hint = "Folder name" }
        AlertDialog.Builder(this)
            .setTitle("Create Folder")
            .setView(input)
            .setPositiveButton("Create") { _, _ ->
                viewModel.createFolder(input.text.toString())
            }
            .setNegativeButton("Cancel", null)
            .show()
    }

    private fun showRenameFileDialog(item: FileItem) {
        val input = EditText(this).apply {
            setText(item.name)
            setSelection(item.name.length)
        }
        AlertDialog.Builder(this)
            .setTitle("Rename")
            .setView(input)
            .setPositiveButton("Save") { _, _ ->
                viewModel.renameItem(item, input.text.toString())
            }
            .setNegativeButton("Cancel", null)
            .show()
    }
}
