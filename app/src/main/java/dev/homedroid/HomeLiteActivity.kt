package dev.homedroid

import android.app.Activity
import android.content.Intent
import android.os.Bundle
import android.view.Gravity
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView

/** Minimal built-in Home screen for TV boxes and low-memory Android devices. */
class HomeLiteActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(28, 24, 28, 24)
        }
        root.addView(TextView(this).apply {
            text = "HomeDroid Home Lite"
            textSize = 26f
            gravity = Gravity.CENTER
            setPadding(8, 12, 8, 24)
        })
        addAction(root, "HomeDroid Browser Lite") { startActivity(Intent(this, HomeDroidBrowserActivity::class.java)) }
        addAction(root, "Video Player Lite") { startActivity(Intent(this, VideoLiteActivity::class.java)) }
        addAction(root, "HomeDroid Dashboard") { startActivity(Intent(this, MainActivity::class.java)) }
        addAction(root, "Apps & Services") { startActivity(Intent(this, AppsActivity::class.java)) }
        setContentView(root)
    }

    private fun addAction(root: LinearLayout, label: String, action: () -> Unit) {
        root.addView(Button(this).apply {
            text = label
            textSize = 18f
            isAllCaps = false
            setOnClickListener { action() }
        }, LinearLayout.LayoutParams(-1, -2).apply { setMargins(0, 8, 0, 8) })
    }
}
