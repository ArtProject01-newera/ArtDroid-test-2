package com.artdroid.launcher

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.drawable.BitmapDrawable
import android.graphics.drawable.Drawable
import android.net.Uri
import android.widget.ImageView
import androidx.core.content.ContextCompat
import com.artdroid.launcher.Models.LauncherSettings
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.io.FileOutputStream
import android.app.WallpaperManager as SystemWallpaperManager

data class WallpaperPreset(
    val key: String,
    val title: String,
    val subtitle: String,
    val drawableResId: Int
)

/**
 * Manages ArtDroid's original Windows-inspired wallpapers, custom cropped/persisted wallpapers,
 * and low-RAM bitmap decoding.
 */
object WallpaperManager {

    val PRESETS = listOf(
        WallpaperPreset(
            key = "wallpaper_fluent_blue",
            title = "Fluent Azure Waves",
            subtitle = "Original blue layered glass backdrop",
            drawableResId = R.drawable.wallpaper_fluent_blue
        ),
        WallpaperPreset(
            key = "wallpaper_fluent_dark",
            title = "Obsidian Fold",
            subtitle = "Original deep slate & indigo dark wallpaper",
            drawableResId = R.drawable.wallpaper_fluent_dark
        ),
        WallpaperPreset(
            key = "wallpaper_fluent_minimal",
            title = "Studio Frost",
            subtitle = "Original minimalist daylight acrylic curves",
            drawableResId = R.drawable.wallpaper_fluent_minimal
        )
    )

    fun applyWallpaperToView(context: Context, imageView: ImageView, settings: LauncherSettings) {
        val customPath = settings.customWallpaperUri
        if (!customPath.isNullOrBlank()) {
            val file = File(customPath)
            if (file.exists()) {
                val bitmap = decodeSampledBitmapFromFile(
                    file.absolutePath,
                    if (settings.lowRamMode) 720 else 1280,
                    if (settings.lowRamMode) 1280 else 1920
                )
                if (bitmap != null) {
                    imageView.setImageBitmap(bitmap)
                    return
                }
            }
        }

        val preset = PRESETS.find { it.key == settings.wallpaperKey } ?: PRESETS.first()
        val drawable: Drawable? = ContextCompat.getDrawable(context, preset.drawableResId)
        imageView.setImageDrawable(drawable)
    }

    /**
     * Imports a user-picked image URI, crops it center-fit to screen aspect ratio,
     * downscales for memory safety (especially in Low RAM Mode), and persists locally.
     */
    suspend fun saveCustomWallpaperFromUri(
        context: Context,
        sourceUri: Uri,
        lowRamMode: Boolean
    ): String? = withContext(Dispatchers.IO) {
        runCatching {
            val maxDim = if (lowRamMode) 1280 else 1920
            val rawBitmap = context.contentResolver.openInputStream(sourceUri)?.use { stream ->
                BitmapFactory.decodeStream(stream)
            } ?: return@withContext null

            val cropped = centerCropToMaxDimension(rawBitmap, maxDim)
            if (cropped !== rawBitmap) {
                rawBitmap.recycle()
            }

            val dir = File(context.filesDir, "wallpapers").apply { mkdirs() }
            val outFile = File(dir, "custom_desktop_wallpaper.jpg")
            FileOutputStream(outFile).use { fos ->
                cropped.compress(Bitmap.CompressFormat.JPEG, 88, fos)
            }
            cropped.recycle()
            outFile.absolutePath
        }.getOrNull()
    }

    suspend fun applyToSystemWallpaper(context: Context, settings: LauncherSettings): Boolean =
        withContext(Dispatchers.IO) {
            runCatching {
                val sysManager = SystemWallpaperManager.getInstance(context)
                val customPath = settings.customWallpaperUri
                if (!customPath.isNullOrBlank() && File(customPath).exists()) {
                    val bmp = BitmapFactory.decodeFile(customPath) ?: return@withContext false
                    sysManager.setBitmap(bmp)
                    bmp.recycle()
                } else {
                    val preset = PRESETS.find { it.key == settings.wallpaperKey } ?: PRESETS.first()
                    val drawable = ContextCompat.getDrawable(context, preset.drawableResId)
                    if (drawable is BitmapDrawable) {
                        sysManager.setBitmap(drawable.bitmap)
                    } else {
                        sysManager.setResource(preset.drawableResId)
                    }
                }
                true
            }.getOrDefault(false)
        }

    private fun centerCropToMaxDimension(src: Bitmap, maxDim: Int): Bitmap {
        val width = src.width
        val height = src.height
        val scale = minOf(maxDim.toFloat() / width.coerceAtLeast(1), maxDim.toFloat() / height.coerceAtLeast(1), 1f)
        val targetW = (width * scale).toInt().coerceAtLeast(1)
        val targetH = (height * scale).toInt().coerceAtLeast(1)
        return Bitmap.createScaledBitmap(src, targetW, targetH, true)
    }

    private fun decodeSampledBitmapFromFile(path: String, reqWidth: Int, reqHeight: Int): Bitmap? {
        val options = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeFile(path, options)
        options.inSampleSize = calculateInSampleSize(options, reqWidth, reqHeight)
        options.inJustDecodeBounds = false
        options.inPreferredConfig = Bitmap.Config.RGB_565
        return BitmapFactory.decodeFile(path, options)
    }

    private fun calculateInSampleSize(
        options: BitmapFactory.Options,
        reqWidth: Int,
        reqHeight: Int
    ): Int {
        val (height: Int, width: Int) = options.outHeight to options.outWidth
        var inSampleSize = 1
        if (height > reqHeight || width > reqWidth) {
            val halfHeight: Int = height / 2
            val halfWidth: Int = width / 2
            while (halfHeight / inSampleSize >= reqHeight && halfWidth / inSampleSize >= reqWidth) {
                inSampleSize *= 2
            }
        }
        return inSampleSize
    }
}
