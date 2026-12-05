package com.artdroid.launcher.Adapters

import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import androidx.recyclerview.widget.RecyclerView
import com.artdroid.launcher.WallpaperManager
import com.artdroid.launcher.WallpaperPreset
import com.artdroid.launcher.databinding.ItemWallpaperPresetBinding

class WallpaperAdapter(
    private val onSelect: (WallpaperPreset) -> Unit
) : RecyclerView.Adapter<WallpaperAdapter.PresetHolder>() {

    private val presets = mutableListOf<WallpaperPreset>()
    private var selectedKey: String = ""

    fun submitList(list: List<WallpaperPreset>) {
        presets.clear()
        presets.addAll(list)
        notifyDataSetChanged()
    }

    fun setSelectedKey(key: String) {
        selectedKey = key
        notifyDataSetChanged()
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): PresetHolder {
        val binding = ItemWallpaperPresetBinding.inflate(
            LayoutInflater.from(parent.context),
            parent,
            false
        )
        return PresetHolder(binding)
    }

    override fun onBindViewHolder(holder: PresetHolder, position: Int) {
        holder.bind(presets[position])
    }

    override fun getItemCount(): Int = presets.size

    inner class PresetHolder(private val binding: ItemWallpaperPresetBinding) :
        RecyclerView.ViewHolder(binding.root) {
        fun bind(preset: WallpaperPreset) {
            val thumb = WallpaperManager.decodeSampledBitmapFromResource(
                binding.root.context,
                preset.drawableResId,
                320,
                180
            )
            if (thumb != null) {
                binding.ivWallpaperThumb.setImageBitmap(thumb)
            } else {
                binding.ivWallpaperThumb.setImageResource(preset.drawableResId)
            }
            binding.tvWallpaperTitle.text = preset.title
            binding.viewWallpaperActiveBadge.visibility =
                if (preset.key == selectedKey) View.VISIBLE else View.GONE
            binding.root.setOnClickListener { onSelect(preset) }
        }
    }
}
