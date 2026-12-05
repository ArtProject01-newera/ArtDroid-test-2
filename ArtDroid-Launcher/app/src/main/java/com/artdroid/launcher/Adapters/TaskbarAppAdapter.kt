package com.artdroid.launcher.Adapters

import android.view.LayoutInflater
import android.view.ViewGroup
import androidx.core.content.ContextCompat
import androidx.recyclerview.widget.DiffUtil
import androidx.recyclerview.widget.ListAdapter
import androidx.recyclerview.widget.RecyclerView
import com.artdroid.launcher.Models.AppInfo
import com.artdroid.launcher.R
import com.artdroid.launcher.databinding.ItemTaskbarAppBinding

class TaskbarAppAdapter(
    private val onAppClick: (AppInfo) -> Unit
) : ListAdapter<AppInfo, TaskbarAppAdapter.TaskbarHolder>(Diff) {

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): TaskbarHolder {
        val binding = ItemTaskbarAppBinding.inflate(
            LayoutInflater.from(parent.context),
            parent,
            false
        )
        return TaskbarHolder(binding)
    }

    override fun onBindViewHolder(holder: TaskbarHolder, position: Int) {
        holder.bind(getItem(position))
    }

    inner class TaskbarHolder(private val binding: ItemTaskbarAppBinding) :
        RecyclerView.ViewHolder(binding.root) {
        fun bind(app: AppInfo) {
            binding.ivTaskbarAppIcon.contentDescription = app.label
            binding.ivTaskbarAppIcon.setImageDrawable(
                app.icon ?: ContextCompat.getDrawable(binding.root.context, R.drawable.ic_fluent_app_default)
            )
            binding.root.setOnClickListener { onAppClick(app) }
        }
    }

    companion object Diff : DiffUtil.ItemCallback<AppInfo>() {
        override fun areItemsTheSame(oldItem: AppInfo, newItem: AppInfo): Boolean =
            oldItem.packageName == newItem.packageName

        override fun areContentsTheSame(oldItem: AppInfo, newItem: AppInfo): Boolean =
            oldItem.label == newItem.label
    }
}
