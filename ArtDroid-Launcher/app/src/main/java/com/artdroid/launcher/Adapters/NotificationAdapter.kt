package com.artdroid.launcher.Adapters

import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import androidx.recyclerview.widget.DiffUtil
import androidx.recyclerview.widget.ListAdapter
import androidx.recyclerview.widget.RecyclerView
import com.artdroid.launcher.Models.NotificationItem
import com.artdroid.launcher.databinding.ItemNotificationBinding
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class NotificationAdapter(
    private val onClear: (NotificationItem) -> Unit,
    private val onOpenApp: (NotificationItem) -> Unit
) : ListAdapter<NotificationItem, NotificationAdapter.NotifHolder>(Diff) {

    private val timeFormat = SimpleDateFormat("HH:mm", Locale.getDefault())

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): NotifHolder {
        val binding = ItemNotificationBinding.inflate(
            LayoutInflater.from(parent.context),
            parent,
            false
        )
        return NotifHolder(binding)
    }

    override fun onBindViewHolder(holder: NotifHolder, position: Int) {
        holder.bind(getItem(position))
    }

    inner class NotifHolder(private val binding: ItemNotificationBinding) :
        RecyclerView.ViewHolder(binding.root) {
        fun bind(item: NotificationItem) {
            binding.tvNotifAppName.text = "${item.appName} · ${timeFormat.format(Date(item.postTime))}"
            binding.tvNotifTitle.text = item.title
            binding.tvNotifBody.text = item.text
            binding.btnDismissNotif.visibility = if (item.isClearable) View.VISIBLE else View.GONE

            binding.btnDismissNotif.setOnClickListener { onClear(item) }
            binding.root.setOnClickListener { onOpenApp(item) }
        }
    }

    companion object Diff : DiffUtil.ItemCallback<NotificationItem>() {
        override fun areItemsTheSame(oldItem: NotificationItem, newItem: NotificationItem): Boolean =
            oldItem.key == newItem.key

        override fun areContentsTheSame(oldItem: NotificationItem, newItem: NotificationItem): Boolean =
            oldItem == newItem
    }
}
