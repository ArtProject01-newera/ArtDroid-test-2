package com.artdroid.launcher.Adapters

import android.view.LayoutInflater
import android.view.ViewGroup
import androidx.core.content.ContextCompat
import androidx.recyclerview.widget.DiffUtil
import androidx.recyclerview.widget.ListAdapter
import androidx.recyclerview.widget.RecyclerView
import com.artdroid.launcher.Models.AppInfo
import com.artdroid.launcher.R
import com.artdroid.launcher.databinding.ItemAppGridBinding
import com.artdroid.launcher.databinding.ItemAppRowBinding

class AppListAdapter(
    private val isCompactGrid: Boolean = true,
    private val onAppClick: (AppInfo) -> Unit,
    private val onAppLongClick: (AppInfo) -> Unit
) : ListAdapter<AppInfo, RecyclerView.ViewHolder>(DiffCallback) {

    override fun getItemViewType(position: Int): Int = if (isCompactGrid) 0 else 1

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): RecyclerView.ViewHolder {
        val inflater = LayoutInflater.from(parent.context)
        return if (viewType == 0) {
            GridHolder(ItemAppGridBinding.inflate(inflater, parent, false))
        } else {
            RowHolder(ItemAppRowBinding.inflate(inflater, parent, false))
        }
    }

    override fun onBindViewHolder(holder: RecyclerView.ViewHolder, position: Int) {
        val app = getItem(position)
        when (holder) {
            is GridHolder -> holder.bind(app)
            is RowHolder -> holder.bind(app)
        }
    }

    inner class GridHolder(private val binding: ItemAppGridBinding) :
        RecyclerView.ViewHolder(binding.root) {
        fun bind(app: AppInfo) {
            binding.tvAppLabel.text = app.label
            binding.ivAppIcon.setImageDrawable(
                app.icon ?: ContextCompat.getDrawable(binding.root.context, R.drawable.ic_fluent_app_default)
            )
            binding.root.setOnClickListener { onAppClick(app) }
            binding.root.setOnLongClickListener {
                onAppLongClick(app)
                true
            }
        }
    }

    inner class RowHolder(private val binding: ItemAppRowBinding) :
        RecyclerView.ViewHolder(binding.root) {
        fun bind(app: AppInfo) {
            binding.tvAppRowLabel.text = app.label
            binding.tvAppRowSub.text = app.category.displayName
            binding.ivAppRowIcon.setImageDrawable(
                app.icon ?: ContextCompat.getDrawable(binding.root.context, R.drawable.ic_fluent_app_default)
            )
            binding.root.setOnClickListener { onAppClick(app) }
            binding.root.setOnLongClickListener {
                onAppLongClick(app)
                true
            }
        }
    }

    companion object DiffCallback : DiffUtil.ItemCallback<AppInfo>() {
        override fun areItemsTheSame(oldItem: AppInfo, newItem: AppInfo): Boolean =
            oldItem.packageName == newItem.packageName && oldItem.activityName == newItem.activityName

        override fun areContentsTheSame(oldItem: AppInfo, newItem: AppInfo): Boolean =
            oldItem.label == newItem.label &&
                oldItem.isPinnedToStart == newItem.isPinnedToStart &&
                oldItem.isPinnedToDesktop == newItem.isPinnedToDesktop &&
                oldItem.lastUsedTimestamp == newItem.lastUsedTimestamp
    }
}
