package com.artdroid.launcher.Adapters

import android.text.format.Formatter
import android.view.LayoutInflater
import android.view.ViewGroup
import androidx.core.content.ContextCompat
import androidx.recyclerview.widget.DiffUtil
import androidx.recyclerview.widget.ListAdapter
import androidx.recyclerview.widget.RecyclerView
import com.artdroid.launcher.Models.FileCategory
import com.artdroid.launcher.Models.FileItem
import com.artdroid.launcher.R
import com.artdroid.launcher.databinding.ItemFileExplorerGridBinding
import com.artdroid.launcher.databinding.ItemFileExplorerRowBinding
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class FileItemAdapter(
    private var isGridMode: Boolean,
    private val onFileClick: (FileItem) -> Unit,
    private val onFileLongClick: (FileItem) -> Unit
) : ListAdapter<FileItem, RecyclerView.ViewHolder>(Diff) {

    private val dateFormat = SimpleDateFormat("yyyy-MM-dd", Locale.getDefault())

    fun setGridMode(grid: Boolean) {
        isGridMode = grid
        notifyDataSetChanged()
    }

    override fun getItemViewType(position: Int): Int = if (isGridMode) 1 else 0

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): RecyclerView.ViewHolder {
        val inflater = LayoutInflater.from(parent.context)
        return if (viewType == 1) {
            GridHolder(ItemFileExplorerGridBinding.inflate(inflater, parent, false))
        } else {
            RowHolder(ItemFileExplorerRowBinding.inflate(inflater, parent, false))
        }
    }

    override fun onBindViewHolder(holder: RecyclerView.ViewHolder, position: Int) {
        val item = getItem(position)
        when (holder) {
            is GridHolder -> holder.bind(item)
            is RowHolder -> holder.bind(item)
        }
    }

    private fun iconResFor(item: FileItem): Int = when (item.category) {
        FileCategory.DIRECTORY -> R.drawable.ic_fluent_folder
        FileCategory.IMAGE -> R.drawable.ic_fluent_file_image
        FileCategory.VIDEO -> R.drawable.ic_fluent_file_video
        FileCategory.AUDIO -> R.drawable.ic_fluent_file_audio
        FileCategory.DOCUMENT -> R.drawable.ic_fluent_file_doc
        else -> R.drawable.ic_fluent_file_generic
    }

    inner class RowHolder(private val binding: ItemFileExplorerRowBinding) :
        RecyclerView.ViewHolder(binding.root) {
        fun bind(item: FileItem) {
            val ctx = binding.root.context
            binding.tvFileName.text = item.name
            val sizeText = if (item.isDirectory) "Folder" else Formatter.formatFileSize(ctx, item.sizeBytes)
            val dateText = if (item.lastModified > 0L) dateFormat.format(Date(item.lastModified)) else ""
            binding.tvFileMeta.text = "$sizeText · $dateText"
            binding.ivFileIcon.setImageDrawable(ContextCompat.getDrawable(ctx, iconResFor(item)))

            binding.root.setOnClickListener { onFileClick(item) }
            binding.root.setOnLongClickListener {
                onFileLongClick(item)
                true
            }
        }
    }

    inner class GridHolder(private val binding: ItemFileExplorerGridBinding) :
        RecyclerView.ViewHolder(binding.root) {
        fun bind(item: FileItem) {
            val ctx = binding.root.context
            binding.tvFileGridName.text = item.name
            binding.ivFileGridIcon.setImageDrawable(ContextCompat.getDrawable(ctx, iconResFor(item)))
            binding.root.setOnClickListener { onFileClick(item) }
            binding.root.setOnLongClickListener {
                onFileLongClick(item)
                true
            }
        }
    }

    companion object Diff : DiffUtil.ItemCallback<FileItem>() {
        override fun areItemsTheSame(oldItem: FileItem, newItem: FileItem): Boolean =
            oldItem.id == newItem.id

        override fun areContentsTheSame(oldItem: FileItem, newItem: FileItem): Boolean =
            oldItem == newItem
    }
}
