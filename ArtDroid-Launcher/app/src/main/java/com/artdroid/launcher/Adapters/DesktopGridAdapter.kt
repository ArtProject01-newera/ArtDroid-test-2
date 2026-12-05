package com.artdroid.launcher.Adapters

import android.graphics.drawable.Drawable
import android.view.LayoutInflater
import android.view.ViewGroup
import androidx.core.content.ContextCompat
import androidx.recyclerview.widget.RecyclerView
import com.artdroid.launcher.Models.DesktopItem
import com.artdroid.launcher.Models.DesktopItemType
import com.artdroid.launcher.Models.LauncherSettings
import com.artdroid.launcher.R
import com.artdroid.launcher.databinding.ItemDesktopShortcutBinding
import java.util.Collections

class DesktopGridAdapter(
    private val iconResolver: (String) -> Drawable?,
    private val onItemClick: (DesktopItem) -> Unit,
    private val onItemLongClick: (DesktopItem) -> Unit
) : RecyclerView.Adapter<DesktopGridAdapter.DesktopViewHolder>() {

    private val items = mutableListOf<DesktopItem>()
    private var settings = LauncherSettings()

    fun submitList(newItems: List<DesktopItem>) {
        items.clear()
        items.addAll(newItems)
        notifyDataSetChanged()
    }

    fun updateSettings(newSettings: LauncherSettings) {
        settings = newSettings
        notifyDataSetChanged()
    }

    fun currentItems(): List<DesktopItem> = items.toList()

    fun moveItem(fromPos: Int, toPos: Int) {
        if (fromPos !in items.indices || toPos !in items.indices) return
        if (fromPos < toPos) {
            for (i in fromPos until toPos) {
                Collections.swap(items, i, i + 1)
            }
        } else {
            for (i in fromPos downTo toPos + 1) {
                Collections.swap(items, i, i - 1)
            }
        }
        notifyItemMoved(fromPos, toPos)
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): DesktopViewHolder {
        val binding = ItemDesktopShortcutBinding.inflate(
            LayoutInflater.from(parent.context),
            parent,
            false
        )
        return DesktopViewHolder(binding)
    }

    override fun onBindViewHolder(holder: DesktopViewHolder, position: Int) {
        holder.bind(items[position])
    }

    override fun getItemCount(): Int = items.size

    inner class DesktopViewHolder(
        private val binding: ItemDesktopShortcutBinding
    ) : RecyclerView.ViewHolder(binding.root) {

        fun bind(item: DesktopItem) {
            val ctx = binding.root.context
            val density = ctx.resources.displayMetrics.density
            val iconPx = (settings.iconSize.dpSize * density).toInt()
            val lp = binding.ivShortcutIcon.layoutParams
            lp.width = iconPx
            lp.height = iconPx
            binding.ivShortcutIcon.layoutParams = lp

            binding.tvShortcutLabel.text = item.title
            binding.tvShortcutLabel.textSize = 12f * settings.fontScale.scale

            val drawable = when (item.itemType) {
                DesktopItemType.SYSTEM_EXPLORER ->
                    ContextCompat.getDrawable(ctx, R.drawable.ic_fluent_folder_explorer)
                DesktopItemType.SYSTEM_SETTINGS ->
                    ContextCompat.getDrawable(ctx, R.drawable.ic_fluent_settings)
                DesktopItemType.FOLDER ->
                    ContextCompat.getDrawable(ctx, R.drawable.ic_fluent_folder)
                DesktopItemType.APP_SHORTCUT, DesktopItemType.WIDGET_SHORTCUT ->
                    item.packageName?.let { iconResolver(it) }
                        ?: ContextCompat.getDrawable(ctx, R.drawable.ic_fluent_app_default)
            }
            binding.ivShortcutIcon.setImageDrawable(drawable)

            binding.root.setOnClickListener { onItemClick(item) }
            binding.root.setOnLongClickListener {
                onItemLongClick(item)
                true
            }
        }
    }
}
