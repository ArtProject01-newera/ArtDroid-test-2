package com.artdroid.launcher

import android.content.Intent
import android.os.Bundle
import androidx.appcompat.app.AppCompatActivity

/**
 * Real Android Home Launcher entry point registered for MAIN + HOME + DEFAULT intent filters.
 * Routes immediately to DesktopActivity with zero flicker so pressing Home restores the Windows 11 desktop.
 */
class LauncherActivity : AppCompatActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        openDesktop()
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        openDesktop()
    }

    private fun openDesktop() {
        val desktopIntent = Intent(this, DesktopActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_REORDER_TO_FRONT or Intent.FLAG_ACTIVITY_SINGLE_TOP
        }
        startActivity(desktopIntent)
        CompatHelper.applyOpenTransition(this, 0, 0)
        finish()
    }
}
