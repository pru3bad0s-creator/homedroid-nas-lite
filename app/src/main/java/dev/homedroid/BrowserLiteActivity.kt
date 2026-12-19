package dev.homedroid

import android.app.Activity
import android.os.Bundle
import android.view.ViewGroup
import android.view.inputmethod.EditorInfo
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.TextView

/** Lightweight browser shell using Android System WebView (Chromium provider); no bundled engine. */
class BrowserLiteActivity : Activity() {
    private lateinit var web: WebView
    private lateinit var address: EditText

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(12, 12, 12, 8)
        }
        val bar = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        address = EditText(this).apply {
            isSingleLine = true
            hint = "Search or enter address"
            imeOptions = EditorInfo.IME_ACTION_GO
            setSelectAllOnFocus(true)
            setOnEditorActionListener { _, action, _ ->
                if (action == EditorInfo.IME_ACTION_GO) { navigate(); true } else false
            }
        }
        bar.addView(address, LinearLayout.LayoutParams(0, -2, 1f))
        val go = TextView(this).apply {
            text = "Go"
            textSize = 16f
            setPadding(18, 14, 18, 14)
            setOnClickListener { navigate() }
        }
        bar.addView(go)
        root.addView(bar)
        web = WebView(this).apply {
            settings.javaScriptEnabled = false
            settings.domStorageEnabled = false
            settings.databaseEnabled = false
            settings.setSupportMultipleWindows(false)
            settings.javaScriptCanOpenWindowsAutomatically = false
            settings.loadsImagesAutomatically = true
            settings.blockNetworkImage = false
            settings.cacheMode = android.webkit.WebSettings.LOAD_DEFAULT
            webViewClient = WebViewClient()
            webChromeClient = WebChromeClient()
        }
        root.addView(web, LinearLayout.LayoutParams(-1, 0, 1f))
        setContentView(root)
        val initial = intent.getStringExtra("url") ?: "https://www.google.com"
        address.setText(initial)
        web.loadUrl(normalize(initial))
    }

    private fun normalize(raw: String): String {
        val value = raw.trim()
        if (value.isEmpty()) return "https://www.google.com"
        if (value.contains(' ') || (!value.contains('.') && !value.startsWith("http"))) {
            return "https://www.google.com/search?q=" + android.net.Uri.encode(value)
        }
        return if (value.startsWith("http://") || value.startsWith("https://")) value else "https://$value"
    }

    private fun navigate() {
        val url = normalize(address.text.toString())
        address.setText(url)
        web.loadUrl(url)
    }

    override fun onBackPressed() {
        if (::web.isInitialized && web.canGoBack()) web.goBack() else super.onBackPressed()
    }

    override fun onDestroy() {
        if (::web.isInitialized) {
            web.stopLoading()
            web.loadUrl("about:blank")
            web.clearHistory()
            web.removeAllViews()
            web.destroy()
        }
        super.onDestroy()
    }
}
