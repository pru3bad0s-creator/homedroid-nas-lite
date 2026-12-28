package dev.homedroid

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.view.View
import android.widget.FrameLayout
import android.widget.MediaController
import android.widget.TextView
import android.widget.VideoView

/** Uses Android's platform decoder/player; no bundled codec or background service. */
class VideoLiteActivity : Activity() {
    private lateinit var player: VideoView
    private lateinit var message: TextView

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val root = FrameLayout(this)
        player = VideoView(this)
        root.addView(player, FrameLayout.LayoutParams(-1, -1))
        message = TextView(this).apply {
            text = "Choose a video to play"
            textSize = 18f
            setPadding(24, 24, 24, 24)
            setOnClickListener { pickVideo() }
        }
        root.addView(message)
        setContentView(root)
        player.setMediaController(MediaController(this))
        player.setOnPreparedListener { message.visibility = View.GONE; it.start() }
        player.setOnErrorListener { _, _, _ ->
            message.text = "This format cannot be played by the Android decoder. Tap to choose another video."
            message.visibility = View.VISIBLE
            true
        }
        val uri = intent.data
        if (uri != null) play(uri) else pickVideo()
    }

    private fun pickVideo() {
        val pick = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "video/*"
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        startActivityForResult(pick, 41)
    }

    private fun play(uri: Uri) {
        message.visibility = View.VISIBLE
        message.text = "Loading video…"
        player.setVideoURI(uri)
    }

    @Deprecated("Deprecated in Android API; retained for platform compatibility")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == 41 && resultCode == RESULT_OK) data?.data?.let(::play)
    }

    override fun onStop() {
        if (::player.isInitialized) player.pause()
        super.onStop()
    }

    override fun onDestroy() {
        if (::player.isInitialized) player.stopPlayback()
        super.onDestroy()
    }
}
